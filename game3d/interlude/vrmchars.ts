// ============================================================
// 间章的小室：用 VRoid 官方样例模型（AvatarSample，可改可再分发、不需署名）拼出来。
//  - A 的身体 / 奶油色开衫 + J 的长直发和猫耳（染橘色）+ Y 的百褶裙（染焦糖色）+ S 的光腿贴图
//  （豆沙用的是 psplive 官方模型，见 cast.ts）
// 换头发：把源模型的头发网格重新绑到目标骨架上（人形骨骼按名字对应，头发的摆动骨骼整串搬过去），
// 摆动（spring bone）照样由源模型的管理器驱动，碰撞体也搬到目标骨架。
// ============================================================
import * as THREE from 'three';
import { again } from '../../core/net';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { VRM, VRMLoaderPlugin, VRMUtils, VRMExpression, VRMExpressionMorphTargetBind, VRMSpringBoneCollider, VRMSpringBoneColliderShapeCapsule } from '@pixiv/three-vrm';

const loader = new GLTFLoader();
loader.register(p => new VRMLoaderPlugin(p));

export async function loadVRM(url: string): Promise<VRM> {
  const g = await again(() => loader.loadAsync(url));
  const vrm = g.userData.vrm as VRM;
  VRMUtils.removeUnnecessaryVertices(g.scene);
  vrm.scene.traverse(o => { o.frustumCulled = false; });
  return vrm;
}

/** 所有网格。VRoid 的合并网格在 three 里是一个 SkinnedMesh + 材质数组（每个 primitive 一组） */
const meshes = (root: THREE.Object3D) => {
  const out: THREE.Mesh[] = [];
  root.traverse(o => { if ((o as THREE.Mesh).isMesh) out.push(o as THREE.Mesh); });
  return out;
};
const nameOf = (m: THREE.Material) => (m.name || '').replace(' (Instance)', '');
const matsOf = (m: THREE.Mesh) => (Array.isArray(m.material) ? m.material : [m.material]) as THREE.Material[];
/** 对满足条件的每个材质调用 cb */
function eachMat(root: THREE.Object3D, test: (name: string) => boolean, cb: (mat: THREE.Material, mesh: THREE.Mesh, i: number) => void) {
  for (const m of meshes(root)) matsOf(m).forEach((mat, i) => { if (test(nameOf(mat))) cb(mat, m, i); });
}

export function hideByMaterial(vrm: VRM, test: (name: string) => boolean) {
  eachMat(vrm.scene, test, mat => { mat.visible = false; });
}

// ---------- 贴图改色 ----------
type PixFn = (r: number, g: number, b: number, a: number, u: number, v: number) => [number, number, number] | [number, number, number, number];
/** 按原贴图记：原贴图没人用了，改过色的也跟着回收 */
const recolored = new WeakMap<THREE.Texture, Map<string, THREE.Texture>>();
function recolorTex(tex: THREE.Texture, key: string, fn: PixFn): THREE.Texture {
  let had = recolored.get(tex); if (!had) recolored.set(tex, had = new Map());
  const hit = had.get(key); if (hit) return hit;
  const img = tex.image as CanvasImageSource & { width: number; height: number };
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const ctx = c.getContext('2d')!; ctx.drawImage(img, 0, 0);
  const d = ctx.getImageData(0, 0, c.width, c.height), p = d.data;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
    const i = (y * c.width + x) * 4;
    const o = fn(p[i], p[i + 1], p[i + 2], p[i + 3], x / c.width, y / c.height);
    p[i] = o[0]; p[i + 1] = o[1]; p[i + 2] = o[2]; if (o.length > 3) p[i + 3] = o[3]!;
  }
  ctx.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.flipY = tex.flipY; t.colorSpace = tex.colorSpace; t.wrapS = tex.wrapS; t.wrapT = tex.wrapT;
  t.minFilter = tex.minFilter; t.magFilter = tex.magFilter; t.anisotropy = 4;
  had.set(key, t); return t;
}

/** 给某些材质的主贴图、阴影贴图、阴影色一起改色 */
export function recolor(vrm: VRM, test: (name: string) => boolean, key: string, fn: PixFn, shade?: THREE.ColorRepresentation) {
  eachMat(vrm.scene, test, m => {
    const mat = m as any;
    for (const slot of ['map', 'shadeMultiplyTexture']) {
      const t = mat[slot] as THREE.Texture | null;
      if (t && t.image) mat[slot] = recolorTex(t, key, fn);
    }
    if (shade !== undefined && mat.shadeColorFactor) mat.shadeColorFactor.set(shade);
    mat.needsUpdate = true;
  });
}

const lum = (r: number, g: number, b: number) => (0.299 * r + 0.587 * g + 0.114 * b) / 255;
const clamp = (x: number) => Math.max(0, Math.min(255, x));
/** 把颜色换成目标色，保留原贴图的明暗（亮部偏向 hi，暗部偏向 lo） */
const tint = (lo: [number, number, number], hi: [number, number, number], gamma = 1) =>
  (r: number, g: number, b: number): [number, number, number] => {
    const t = Math.pow(lum(r, g, b), gamma);
    return [clamp(lo[0] + (hi[0] - lo[0]) * t), clamp(lo[1] + (hi[1] - lo[1]) * t), clamp(lo[2] + (hi[2] - lo[2]) * t)];
  };


/** 从另一个模型的同一块贴图（VRoid 身体 UV 通用）里拷一部分区域过来，按两边的平均肤色做颜色匹配 */
export function patchFrom(dst: VRM, src: VRM, matTest: (n: string) => boolean, region: (u: number, v: number) => boolean, sample: (u: number, v: number) => boolean) {
  let srcTex: THREE.Texture | null = null;
  eachMat(src.scene, matTest, m => { srcTex = srcTex ?? (m as any).map; });
  if (!srcTex) return;
  const read = (t: THREE.Texture) => {
    const img = t.image as CanvasImageSource & { width: number; height: number };
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const ctx = c.getContext('2d')!; ctx.drawImage(img, 0, 0);
    return ctx.getImageData(0, 0, c.width, c.height);
  };
  const sd = read(srcTex);
  let dTex: THREE.Texture | null = null;
  eachMat(dst.scene, matTest, m => { dTex = dTex ?? (m as any).map; });
  if (!dTex) return;
  const dd = read(dTex);
  const mean = (d: ImageData) => {
    const a = [0, 0, 0]; let n = 0;
    for (let y = 0; y < d.height; y += 4) for (let x = 0; x < d.width; x += 4) {
      if (!sample(x / d.width, y / d.height)) continue;
      const i = (y * d.width + x) * 4; if (d.data[i + 3] < 200) continue;
      a[0] += d.data[i]; a[1] += d.data[i + 1]; a[2] += d.data[i + 2]; n++;
    }
    return a.map(v => v / Math.max(1, n));
  };
  const ms = mean(sd), md = mean(dd), gain = md.map((v, i) => v / Math.max(1, ms[i]));
  recolor(dst, matTest, 'patch' + src.scene.uuid, (r, g, b, a, u, v) => {
    if (!region(u, v)) return [r, g, b];
    const x = Math.min(sd.width - 1, Math.floor(u * sd.width)), y = Math.min(sd.height - 1, Math.floor(v * sd.height));
    const i = (y * sd.width + x) * 4;
    return [clamp(sd.data[i] * gain[0]), clamp(sd.data[i + 1] * gain[1]), clamp(sd.data[i + 2] * gain[2]), sd.data[i + 3]];
  });
}


/** 调整搬过来的衣服网格的顶点（rest pose / 绑定空间），只动匹配材质那几组用到的顶点 */
export function reshape(meshesIn: THREE.Mesh[], test: (n: string) => boolean, fn: (p: THREE.Vector3) => void) {
  for (const m of meshesIn) {
    const geo = m.geometry.clone(); m.geometry = geo;
    const mats = matsOf(m), pos = geo.attributes.position as THREE.BufferAttribute, idx = geo.index;
    const touched = new Set<number>();
    for (const g of geo.groups) {
      const mat = mats[g.materialIndex ?? 0]; if (!mat || !test(nameOf(mat))) continue;
      for (let i = g.start; i < g.start + g.count; i++) touched.add(idx ? idx.getX(i) : i);
    }
    const v = new THREE.Vector3();
    for (const i of touched) { v.fromBufferAttribute(pos, i); fn(v); pos.setXYZ(i, v.x, v.y, v.z); }
    pos.needsUpdate = true; geo.computeVertexNormals();
  }
}

/** 眼睛改色时保留高光（接近白色、不怎么饱和的像素不动），眼睛才有神 */
const keepHighlight = (fn: (r: number, g: number, b: number) => [number, number, number]) =>
  (r: number, g: number, b: number): [number, number, number] => {
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    if (mn > 200 && mx - mn < 40) return [r, g, b];
    return fn(r, g, b);
  };

// ---------- 换头发 / 配件 ----------
const isShared = (name: string) => name.startsWith('J_Bip') || name === 'Root' || name.startsWith('J_Adj');

/** 脸部皮肤（Face_00_SKIN 那一组三角形）在 rest pose 下的包围盒，用来对齐两个模型的头 */
function faceBox(vrm: VRM): THREE.Box3 {
  const box = new THREE.Box3(), v = new THREE.Vector3();
  for (const m of meshes(vrm.scene)) {
    const mats = matsOf(m), geo = m.geometry;
    const pos = geo.attributes.position, idx = geo.index;
    const groups = geo.groups.length ? geo.groups : [{ start: 0, count: idx ? idx.count : pos.count, materialIndex: 0 }];
    for (const g of groups) {
      const mat = mats[g.materialIndex ?? 0];
      if (!mat || !nameOf(mat).includes('Face_00_SKIN')) continue;
      for (let i = g.start; i < g.start + g.count; i++) box.expandByPoint(v.fromBufferAttribute(pos, idx ? idx.getX(i) : i));
    }
  }
  return box;
}

/**
 * 把 src 里材质名满足 test 的网格搬到 dst 身上。
 * 两个模型都要在 rest pose 下调用（加载完立刻调用）。
 */
export function transplant(src: VRM, dst: VRM, test: (name: string) => boolean, headOffset?: THREE.Matrix4) {
  src.scene.updateMatrixWorld(true); dst.scene.updateMatrixWorld(true);
  // 头部对齐：按两边脸的大小统一缩放，再按脸中心对齐（在头骨的局部空间里）
  const sHead = src.humanoid.getRawBoneNode('head')!.getWorldPosition(new THREE.Vector3());
  const dHead = dst.humanoid.getRawBoneNode('head')!.getWorldPosition(new THREE.Vector3());
  const sb = faceBox(src), db = faceBox(dst);
  const ss = sb.getSize(new THREE.Vector3()), ds = db.getSize(new THREE.Vector3());
  const k = sb.isEmpty() || db.isEmpty() ? 1 : (ds.x / ss.x + ds.y / ss.y) / 2; // 源文件裁掉了脸时不做对齐
  const sc = sb.isEmpty() || db.isEmpty() ? new THREE.Vector3() : sb.getCenter(new THREE.Vector3()).sub(sHead);
  const dc = sb.isEmpty() || db.isEmpty() ? new THREE.Vector3() : db.getCenter(new THREE.Vector3()).sub(dHead);
  const fit = new THREE.Matrix4().makeTranslation(dc.x, dc.y, dc.z)
    .multiply(new THREE.Matrix4().makeScale(k, k, k))
    .multiply(new THREE.Matrix4().makeTranslation(-sc.x, -sc.y, -sc.z));
  if (headOffset) fit.premultiply(headOffset);
  const dstBones = new Map<string, THREE.Object3D>();
  dst.scene.traverse(o => { if (isShared(o.name)) dstBones.set(o.name, o); });
  const moved = new Set<THREE.Object3D>();
  // 源模型里不属于人形骨骼、但父节点是人形骨骼的子树（头发摆动骨骼、耳朵骨骼等）整串搬到目标骨架
  const moveChain = (b: THREE.Object3D) => {
    let top = b;
    while (top.parent && !isShared(top.parent.name) && top.parent !== src.scene) top = top.parent;
    if (moved.has(top) || !top.parent || !isShared(top.parent.name)) return;
    const host = dstBones.get(top.parent.name); if (!host) return;
    const pos = top.position.clone(), q = top.quaternion.clone(), s = top.scale.clone();
    host.add(top); top.position.copy(pos); top.quaternion.copy(q); top.scale.copy(s);
    if (host.name === 'J_Bip_C_Head') { top.position.applyMatrix4(fit); top.scale.multiplyScalar(k); }
    moved.add(top);
  };
  const out: THREE.SkinnedMesh[] = [];
  const hidden = new THREE.MeshBasicMaterial({ visible: false });
  for (const m of meshes(src.scene)) {
    const sm = m as THREE.SkinnedMesh;
    if (!sm.isSkinnedMesh) continue;
    const mats = matsOf(sm);
    if (!mats.some(x => test(nameOf(x)))) continue;
    const sk = sm.skeleton;
    const inv = sk.boneInverses.map(x => x.clone());
    const bones = sk.bones.map((b, i) => {
      if (isShared(b.name) && dstBones.has(b.name)) {
        if (b.name === 'J_Bip_C_Head') inv[i].premultiply(fit);
        return dstBones.get(b.name) as THREE.Bone;
      }
      moveChain(b); return b;
    });
    // 只带走匹配的那几组材质，其他组换成不可见材质
    const newMats = mats.map(x => {
      if (!test(nameOf(x))) return hidden;
      const c = x.clone(); c.visible = true; return c;
    });
    const nm = new THREE.SkinnedMesh(sm.geometry, Array.isArray(sm.material) ? newMats : newMats[0]);
    nm.name = sm.name + '_moved'; nm.frustumCulled = false;
    nm.morphTargetInfluences = sm.morphTargetInfluences; nm.morphTargetDictionary = sm.morphTargetDictionary;
    dst.scene.add(nm);
    nm.bind(new THREE.Skeleton(bones, inv), sm.bindMatrix.clone());
    out.push(nm);
  }
  // 碰撞体（头、身体的球）搬到目标的同名骨骼上，摆动骨骼才会撞到新身体
  const sbm = src.springBoneManager;
  if (sbm) {
    for (const c of sbm.colliders) {
      const p = c.parent; if (!p || !isShared(p.name)) continue;
      const host = dstBones.get(p.name); if (!host) continue;
      const pos = c.position.clone(), q = c.quaternion.clone();
      host.add(c); c.position.copy(pos); c.quaternion.copy(q);
    }
    dst.scene.updateMatrixWorld(true);
    sbm.setInitState();
  }
  return out;
}


/** 收窄身体：把胯骨在左右、前后方向缩小，躯干和衣服跟着变窄；
 *  腿、脖子、肩膀反向放大回来，保证四肢和头不变形（VRoid 骨骼在 rest pose 下都没有旋转，所以不会产生斜切） */
export function slimTorso(vrm: VRM, k: number) {
  const hips = vrm.humanoid.getRawBoneNode('hips'); if (!hips) return;
  hips.scale.set(k, 1, k);
  const torso = new Set(['J_Bip_C_Hips', 'J_Bip_C_Spine', 'J_Bip_C_Chest', 'J_Bip_C_UpperChest']);
  const fix = (o: THREE.Object3D) => {
    for (const c of o.children) {
      if (torso.has(c.name)) { fix(c); continue; }
      if (/^J_Bip_(C_Neck|[LR]_UpperLeg|[LR]_Shoulder)$/.test(c.name)) c.scale.set(1 / k, 1, 1 / k);
    }
  };
  fix(hips);
}


// ---------- 表情 ----------
/**
 * 用 VRoid 脸上的 Fcl_* 形态键拼一个自定义表情，注册成 VRM 表情（这样不会被表情系统每帧清掉）。
 * 例：{ Fcl_MTH_Joy: 0.6, Fcl_EYE_Surprised: 0.25 }
 */
export function defineFace(vrm: VRM, name: string, morphs: Record<string, number>) {
  const em = vrm.expressionManager; if (!em) return;
  const expr = new VRMExpression(name);
  vrm.scene.traverse(o => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || !m.morphTargetDictionary) return;
    for (const [k, w] of Object.entries(morphs)) {
      const idx = m.morphTargetDictionary[k];
      if (idx !== undefined) expr.addBind(new VRMExpressionMorphTargetBind({ primitives: [m], index: idx, weight: w }));
    }
  });
  vrm.scene.add(expr);
  em.registerExpression(expr);
}

/** 自动眨眼：每 2.5~5 秒眨一次，偶尔连眨两下 */
export function makeBlinker(vrm: VRM) {
  let t = 0, next = 3.5, phase = -1, twice = false;
  return (dt: number) => {
    t += dt;
    if (phase < 0 && t > next) { phase = 0; twice = Math.random() < 0.2; }
    if (phase >= 0) {
      phase += dt / 0.14;
      const w = phase < 1 ? Math.sin(phase * Math.PI) : 0;
      vrm.expressionManager?.setValue('blink', w);
      if (phase >= 1) {
        if (twice) { twice = false; phase = 0; return; }
        phase = -1; t = 0; next = 2.5 + Math.random() * 2.5;
      }
    }
  };
}

// ---------- 姿势 ----------
/** VRoid 是 T/A 字站姿，放下手臂变成自然站立 */
export let ARM = 1;
export let FACE_OVERRIDE: Record<string, number> | null = null;
export const setFaceOverride = (f: Record<string, number> | null) => { FACE_OVERRIDE = f; };
export const setArm = (v: number) => { ARM = v; };
export function relaxPose(vrm: VRM, arm = 1.3) {
  const h = vrm.humanoid;
  const set = (n: any, x: number, y: number, z: number) => h.getNormalizedBoneNode(n)?.rotation.set(x, y, z);
  set('leftUpperArm', 0, 0, -arm * ARM); set('rightUpperArm', 0, 0, arm * ARM);
  set('leftLowerArm', 0, -0.25, 0); set('rightLowerArm', 0, 0.25, 0);
  set('leftHand', 0, 0, -0.1); set('rightHand', 0, 0, 0.1);
}

export interface Character { vrm: VRM; extra: VRM[]; update(dt: number): void; /** 摆放（瞬移）之后调用：摆动骨骼回到初始状态再空跑一会儿，避免头发被甩飞 */ settle(): void; }
const character = (vrm: VRM, extra: VRM[], face?: string): Character => {
  const blink = makeBlinker(vrm);
  if (face) vrm.expressionManager?.setValue(face, 1);
  const c: Character = {
    vrm, extra,
    update(dt) { blink(dt); lapUpdaters.get(vrm)?.(); vrm.update(dt); for (const e of extra) e.springBoneManager?.update(dt); },
    settle() {
      vrm.update(0); vrm.scene.updateMatrixWorld(true);
      vrm.springBoneManager?.reset(); for (const e of extra) e.springBoneManager?.reset();
      for (let i = 0; i < 120; i++) c.update(1 / 60);
    },
  };
  c.settle();
  return c;
};

/** 见 buildShitsu：裙子前片的权重从胯骨 / 腰转到左右前片摆动骨骼 */
function reweightSkirtFront(m: THREE.SkinnedMesh) {
  const bones = m.skeleton.bones, idx = (n: string) => bones.findIndex(b => b.name === n);
  const L = idx('J_Sec_L_SkirtFront_01'), R = idx('J_Sec_R_SkirtFront_01'), H = idx('J_Bip_C_Hips'), Sp = idx('J_Bip_C_Spine');
  if (L < 0 || R < 0) return;
  const g = m.geometry, P = g.attributes.position, SI = g.attributes.skinIndex as THREE.BufferAttribute, SW = g.attributes.skinWeight as THREE.BufferAttribute;
  const mats = Array.isArray(m.material) ? m.material : [m.material];
  const verts = new Set<number>();
  for (const gr of g.groups) {
    const mat = mats[gr.materialIndex ?? 0]; if (!mat || !mat.visible || !/Bottoms/.test(mat.name)) continue;
    for (let i = gr.start; i < gr.start + gr.count; i++) verts.add(g.index ? g.index.getX(i) : i);
  }
  for (const v of verts) {
    const x = P.getX(v), y = P.getY(v), z = P.getZ(v);
    if (z < 0.0) continue;
    const t = THREE.MathUtils.smoothstep(0.87 - y, 0.0, 0.07) * THREE.MathUtils.smoothstep(z, -0.01, 0.03) * THREE.MathUtils.smoothstep(0.2 - Math.abs(x), 0, 0.06);
    if (t <= 0) continue;
    const inf: [number, number][] = [];
    for (let k = 0; k < 4; k++) inf.push([SI.getComponent(v, k), SW.getComponent(v, k)]);
    let moved = 0;
    for (const e of inf) if (e[0] === H || e[0] === Sp) { const d = e[1] * t; e[1] -= d; moved += d; }
    if (moved <= 0) continue;
    const fL = THREE.MathUtils.clamp(0.5 + x / 0.08, 0, 1);
    const add = (b: number, w: number) => {
      const e = inf.find(q => q[0] === b && q[1] > 0) ?? inf.find(q => q[1] <= 1e-4) ?? inf.reduce((a, q) => (q[1] < a[1] ? q : a));
      if (e[0] !== b) { moved += e[1] * 0; e[0] = b; e[1] = 0; }
      e[1] += w;
    };
    add(L, moved * fL); add(R, moved * (1 - fL));
    const sum = inf.reduce((a, q) => a + q[1], 0) || 1;
    inf.forEach((q, k) => { SI.setComponent(v, k, q[0]); SW.setComponent(v, k, q[1] / sum); });
  }
  SI.needsUpdate = SW.needsUpdate = true;
}

// ---------- 小室 ----------
const HAIR = (n: string) => n.includes('_HAIR');
const THIGH_R = 0.082;
/** 每帧要更新的膝盖胶囊（buildShitsu 注册，character().update 里调用） */
const LONG = 0.6; // 坐下时前片往膝盖方向拉长多少，盖住大腿
const LAP = 0.14; // 坐下时前片根部往腿上收多少（再多腿面会穿出来）
const lapUpdaters = new WeakMap<VRM, () => void>();
export const updateLap = (vrm: VRM) => lapUpdaters.get(vrm)?.();
export interface ShitsuFiles { base: string; hair: string; skirt: string; legs: string; }
const SAMPLE_FILES: ShitsuFiles = { base: 'AvatarSample_A.vrm', hair: 'AvatarSample_J.vrm', skirt: 'AvatarSample_Y.vrm', legs: 'AvatarSample_S.vrm' };
export async function buildShitsu(base: string, files: ShitsuFiles = SAMPLE_FILES): Promise<Character> {
  const [body, longSrc] = await Promise.all([loadVRM(base + files.base), loadVRM(base + files.hair)]);
  // 长发和猫耳都来自 J（黑长直公主切 + 原生猫耳），染成橘色
  hideByMaterial(body, HAIR);
  transplant(longSrc, body, n => HAIR(n) || n.includes('CatEar'));
  // 长发原本按 J 的身材摆好了，A 的胸口比 J 宽，身体上的碰撞球会把发束顶到一边卡住；
  // 所以长发只保留头部的碰撞，其他靠头发自身的回弹保持形状
  for (const j of longSrc.springBoneManager?.joints ?? []) {
    j.colliderGroups = j.colliderGroups
      .map(g => ({ ...g, colliders: g.colliders.filter(c => c.parent?.name === 'J_Bip_C_Head') }))
      .filter(g => g.colliders.length > 0);
    // J 的长发原本 gravity 为 0、只靠回弹撑住形状；换到 A 身上、手臂一动，两侧的发束会翘成「翅膀」。
    // 加一点往下的重力、稍微软一点，让发束垂下来贴着肩背
    if (/Hair/.test(j.bone.name)) { j.settings.gravityPower = 0.35; j.settings.gravityDir.set(0, -1, 0); j.settings.stiffness *= 0.55; j.settings.dragForce = 0.55; }
  }
  const orange = tint([150, 60, 20], [255, 180, 110], 0.85);
  recolor(body, n => HAIR(n), 'ssHair', orange, 0xd07a50);
  // 猫耳：外侧和头发同一种橘色，内侧（原贴图里偏亮的那块）浅粉
  recolor(body, n => n.includes('CatEar'), 'ssCatEar', (r, g, b, a, _u, v) => {
    const l = lum(r, g, b);
    const o = tint([150, 62, 24], [255, 168, 100], 0.7)(r, g, b);
    if (v < 0.57 && a > 0 && l > 0.3) {
      const k = Math.min(1, (l - 0.3) / 0.25);
      return [o[0] + (250 - o[0]) * k, o[1] + (196 - o[1]) * k, o[2] + (188 - o[2]) * k];
    }
    return o;
  }, 0xd88a5c);
  recolor(body, n => n.includes('EyeIris'), 'ssEye', keepHighlight(tint([90, 45, 15], [240, 175, 90], 1.1)));
  // 去掉黑丝：腿部那两列贴图换成 S 的光腿（按肤色匹配）
  const legSrc = await loadVRM(base + files.legs);
  // 接缝在 u=0.238 / 0.762，往外多换一点，缩小显示时才不会渗出黑丝的颜色
  const LEG = (u: number, v: number) => v > 0.6 ? u < 0.25 || u > 0.75 : v > 0.49 && (u < 0.2395 || u > 0.7605);
  // 指甲：A 原本画了蓝色美甲，手指尖那两列也换成 S 的素指甲
  const NAIL = (u: number, v: number) => v > 0.785 && ((u > 0.308 && u < 0.378) || (u > 0.622 && u < 0.692));
  patchFrom(body, legSrc, n => n.includes('Body_00_SKIN'), (u, v) => LEG(u, v) || NAIL(u, v), (u, v) => (u < 0.2 || u > 0.8) && v > 0.05 && v < 0.4);
  // 内搭：A 原本画的是黑色蕾丝吊带。改成学生气的白色圆领打底衫 + 藏青小领结
  recolor(body, n => n.includes('Body_00_SKIN'), 'ssBlouse', (r, g, b, a, u, v) => {
    const l = lum(r, g, b);
    const torso = u > 0.236 && u < 0.764 && v < 0.455, shoulder = (u < 0.236 || u > 0.764) && v < 0.09;
    // 胯部原来是黑丝裤袜的上沿：改成藏青色的安全短裤（坐下时裙子里看到的是短裤）
    if (u > 0.236 && u < 0.764 && v >= 0.455 && v < 0.6 && a > 0 && lum(r, g, b) < 0.45) {
      const k = 0.75 + lum(r, g, b) * 0.6;
      return [38 * k, 48 * k, 86 * k];
    }
    if (!(torso || shoulder) || a === 0) return [r, g, b];
    const neck = 0.122 + 0.3 * (u - 0.5) ** 2;           // 圆领线
    const chest = torso && u > 0.34 && u < 0.66 && v > neck; // 原来露出来的胸口也盖上
    if (l >= 0.42 && !chest) return [r, g, b];
    // 领结
    const dx = (u - 0.5) / 0.032, dy = (v - (neck + 0.03)) / 0.022;
    if ((Math.abs(dx) < 1 && Math.abs(dy) < 0.15 + 0.55 * Math.abs(dx)) || (Math.abs(dx) < 0.28 && Math.abs(dy) < 0.4)) {
      const k = Math.abs(dx) < 0.28 ? 0.8 : 1 - 0.25 * Math.abs(dx);
      return [45 * k + 10, 58 * k + 10, 107 * k + 10];
    }
    if (chest && Math.abs(v - neck) < 0.004) return [214, 210, 204]; // 领口缝线
    const k = Math.min(1, 0.84 + (chest && l >= 0.42 ? 0.16 : l * 0.45));
    return [250 * k, 248 * k, 243 * k];
  });
  // 下半身：A 的短裤换成 Y 的格子百褶 JK 裙（保留原来的格子花纹）
  const skirtSrc = await loadVRM(base + files.skirt);
  hideByMaterial(body, n => n.includes('Bottoms'));
  const skirt = transplant(skirtSrc, body, n => n.includes('001_03_Bottoms'));
  // 裙腰收进开衫里面：开衫下摆以上的部分往中轴收，往下渐变回原样，避免裙子从开衫前面穿出来
  recolor(body, n => n.includes('001_03_Bottoms'), 'ssSkirt', tint([80, 42, 20], [222, 158, 98], 0.9), 0x8a5a3a);
  reshape(skirt, n => n.includes('001_03_Bottoms'), p => {
    const t = THREE.MathUtils.smoothstep(p.y, 0.72, 0.8);
    const k = 1 - 0.13 * t;
    p.x *= k; p.z = 0.004 + (p.z - 0.004) * k;
  });
  // 裙子前片中间原本主要绑在胯骨上（不会动），坐下时会垂在两腿之间露出来；
  // 把前片下半部分的权重逐渐转给左右前片的摆动骨骼，让整片跟着被大腿顶起来
  for (const m of skirt) reweightSkirtFront(m);
  // 大腿碰撞胶囊：坐下、抬腿时裙摆盖在大腿上面，不会被腿穿过去
  const thigh: VRMSpringBoneCollider[] = [];
  for (const side of ['L', 'R']) {
    const up = body.scene.getObjectByName(`J_Bip_${side}_UpperLeg`), low = body.scene.getObjectByName(`J_Bip_${side}_LowerLeg`);
    if (!up || !low) continue;
    const shape = new VRMSpringBoneColliderShapeCapsule({ offset: new THREE.Vector3(0, -0.02, 0), tail: low.position.clone().multiplyScalar(0.9), radius: THIGH_R });
    const col = new VRMSpringBoneCollider(shape); up.add(col); thigh.push(col);
  }
  // 两条大腿中段之间再连一根胶囊（每帧更新两端）：坐下时裙子前片整片铺在腿上，中间不会垂下去
  const lu = body.scene.getObjectByName('J_Bip_L_UpperLeg'), ru = body.scene.getObjectByName('J_Bip_R_UpperLeg');
  const lk = body.scene.getObjectByName('J_Bip_L_LowerLeg'), rk = body.scene.getObjectByName('J_Bip_R_LowerLeg');
  if (lu && ru && lk && rk) {
    const lap = new VRMSpringBoneColliderShapeCapsule({ offset: lk.position.clone().multiplyScalar(0.4), tail: new THREE.Vector3(), radius: 0.0001 });
    const col = new VRMSpringBoneCollider(lap); lu.add(col); thigh.push(col);
    const a1 = new THREE.Vector3(), a2 = new THREE.Vector3(), hp = new THREE.Vector3(), kp = new THREE.Vector3();
    const hip = body.scene.getObjectByName('J_Bip_C_Hips')!;
    // 前片的根挂在大腿骨上、离腿有一掌远：站着是自然的蓬度，坐下就成了浮在腿上的伞，所以坐下时把根往腿上收
    const front: { o: THREE.Object3D; p: THREE.Vector3 }[] = []; body.scene.traverse(o => { if (/_SkirtFront_01$/.test(o.name)) front.push({ o, p: o.position.clone() }); }); let lapK = 0;
    lapUpdaters.set(body, () => {
      // 右腿中段换算到左大腿的局部坐标
      rk.getWorldPosition(a1); ru.getWorldPosition(a2); a2.lerp(a1, 0.4); lu.worldToLocal(a2); lap.tail.copy(a2);
      // 只在坐着（膝盖抬到快和胯一样高）时起作用，走路时不顶裙子
      hip.getWorldPosition(hp); lk.getWorldPosition(kp);
      const sit = THREE.MathUtils.smoothstep(kp.y - hp.y, -0.26, -0.12); lap.radius = sit > 0.4 ? 0.085 : 0.0001; lapK += (sit - lapK) * 0.15;
      for (const { o, p } of front) { o.position.set(p.x, p.y, p.z * (1 - LAP * lapK)); o.scale.y = 1 + LONG * lapK; }
    });
  }
  const thighGroup = { colliders: thigh, name: 'ssThigh' };
  for (const j of skirtSrc.springBoneManager?.joints ?? []) if (/Skirt/.test(j.bone.name)) j.colliderGroups = [...j.colliderGroups, thighGroup];
  relaxPose(body, 1.15); // 裙摆比较蓬，手臂稍微张开一点，手不插进裙子
  // 表情：小室温柔一点，微笑、眼神放松但不耷拉
  defineFace(body, 'ssDefault', FACE_OVERRIDE ?? { Fcl_MTH_Fun: 0.4, Fcl_EYE_Surprised: 0.15, Fcl_BRW_Joy: 0.45 });
  return character(body, [longSrc, skirtSrc], 'ssDefault');
}
