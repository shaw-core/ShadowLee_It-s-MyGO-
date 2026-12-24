// ============================================================
// 间章场景：一户建 + 街道
// 模型来自 Comicaroid（Sketchfab @yuuuusukeeee），CC BY 4.0：
//   House_[1F interior] / House_[exterior] / Street_[town]
// 原模型是给漫画画背景用的灰模。一楼的墙、地板、家具在 Blender 里用 Cycles 烘了一张光照贴图
// （tools/interlude/bake_home.py：傍晚的太阳 + 天光 + 屋里暖灯，第二套 UV），网页里只贴图不算光：
// 人景分离——场景是写实的烘焙光影，角色用自己的卡通光（home.ts 里的灯只照角色和少数道具）。
// 没烘的（面数太多的家电、街道、二楼）还是卡通材质。所有网格合成一张碰撞网格（three-mesh-bvh）。
// 房子在 Blender 里已经放进街道上的一块空地（tools 见 docs/INTERLUDE_DESIGN.md）。
// ============================================================
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MeshBVH } from 'three-mesh-bvh';
import { buildBedroom } from './bedroom';
import { gradient, woodFloor, grass, canvasTex } from './props';

const BASE = import.meta.env.BASE_URL + 'interlude/home/';
/** 一楼地板的高度（世界坐标 y） */
export const FLOOR = 1.12;

// 材质名 → 颜色（暖一点的日系动画背景色）
const PALETTE: Record<string, number> = {
  'color-white': 0xf4efe6, 'plastic-white': 0xfafafa, 'color-lightGrey': 0xe6e0d6, 'color-Grey': 0xbdb5aa,
  'color-darkGrey': 0x5c5866, 'color-black': 0x3a3640, 'color-brown': 0x8f5f3e, 'color-brown2': 0xa8744c, 'color-green': 0x7fae5e,
  'metal-Grey': 0xb8bdc4, 'metal-DarkGrey': 0x6a6e76, 'metal': 0xc4c8ce, 'metal-mirror': 0xdce8f2, 'mirror': 0xdce8f2,
  'material': 0xe2d4bc, 'color-grey': 0xbdb5aa,
  // 街道
  'C-Grey': 0xc2bcb4, 'C-beige': 0xeadcc0, 'C-darkGrey': 0x6e6a74, 'C-lightGrey': 0xdcd6cc, 'M-Grey': 0xa0a6ae, 'M-darkGrey': 0x5e626a,
  'Site_Mat': 0x55545c, 'color_brown': 0x8f5f3e, 'color_middle-grey': 0x8e8a86, 'color_yellow': 0xeec466, 'galvanize_gate': 0xa4aab0,
  'HMI-_3P14': 0x7a7680, 'Emissive': 0xfff1c8,
};
const GLASS = /glass|window|Window/;

export interface HomeScene { root: THREE.Group; bvh: MeshBVH; collider: THREE.Mesh; }
/** 场景分区：家里（只有房子）、外面（街道 + 房子外观）、二楼（单独的房间）——用到哪个才加载哪个 */
export type AreaId = 'house' | 'street' | 'up';
const AREA_FILES: Record<AreaId, string[]> = { house: ['house.glb'], street: ['town.glb', 'house.glb'], up: [] };   // 二楼是程序化搭的卧室（bedroom.ts），不再加载 upstairs.glb
/** 二楼房间在世界里的位置（离一楼很远，互不干扰） */
export const UP_ORIGIN = new THREE.Vector3(60, 0, 0);

/** 客厅 → 玄关的门板（世界坐标，一楼地面 y≈1.12）：x 8.28~9.12、z≈-6.0；门轴在东边（x≈9.1），往玄关里（-z）开 */
const HALL_DOOR = { min: new THREE.Vector3(8.26, 1.12 - 0.08, -6.16), max: new THREE.Vector3(9.14, 1.12 + 2.2, -5.84), hinge: new THREE.Vector3(9.1, 0, -6.0), open: -Math.PI * 0.47 };
function openHallDoor(scene: THREE.Object3D) {
  const targets: THREE.Mesh[] = [];
  scene.traverse(o => { if ((o as THREE.Mesh).isMesh) targets.push(o as THREE.Mesh); });
  const pivot = new THREE.Group(); pivot.position.copy(HALL_DOOR.hinge); scene.add(pivot); pivot.updateMatrixWorld(true);
  const box = new THREE.Box3(HALL_DOOR.min, HALL_DOOR.max), v = new THREE.Vector3();
  let moved = 0;
  for (const mesh of targets) {
    const src = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry;
    const pos = src.attributes.position, n = pos.count;
    const inDoor: boolean[] = []; let any = false;
    for (let t = 0; t < n; t += 3) {
      let all = true;
      for (let k = 0; k < 3 && all; k++) { v.fromBufferAttribute(pos, t + k).applyMatrix4(mesh.matrixWorld); if (!box.containsPoint(v)) all = false; }
      inDoor.push(all); if (all) any = true;
    }
    if (!any) continue;
    // 按三角形拆成两份几何（属性一律转成浮点，量化/归一化的也正确还原）
    const split = (keep: boolean) => {
      const g = new THREE.BufferGeometry();
      for (const [name, attr] of Object.entries(src.attributes)) {
        const a = attr as THREE.BufferAttribute, sz = a.itemSize, out: number[] = [];
        for (let t = 0; t < n; t += 3) if (inDoor[t / 3] === keep) for (let k = 0; k < 3; k++) {
          const i = t + k; out.push(a.getX(i)); if (sz > 1) out.push(a.getY(i)); if (sz > 2) out.push(a.getZ(i)); if (sz > 3) out.push(a.getW(i));
        }
        g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(out), sz));
      }
      return g;
    };
    const door = new THREE.Mesh(split(true), mesh.material); door.name = mesh.name + '_hallDoor';
    door.matrixAutoUpdate = true; mesh.matrixWorld.decompose(door.position, door.quaternion, door.scale);
    // 转到门轴的局部坐标下
    const inv = pivot.matrixWorld.clone().invert();
    door.applyMatrix4(inv); pivot.add(door);
    mesh.geometry = split(false);
    moved += door.geometry.attributes.position.count / 3;
  }
  pivot.rotation.y = HALL_DOOR.open;
  if (import.meta.env.DEV) console.log('[home] hall door triangles moved:', moved);
}

// ---------------- 街道：没有 UV 的白模加上「盒式投影」UV 和细噪点贴图，草坪/路面的侧面换成挡土墙 ----------------
/** 墙面灰泥：很淡的颗粒和斑驳，乘在原来的颜色上（白模不再是一块平涂的颜色） */
let plasterT: THREE.Texture | null = null;
const plaster = () => plasterT ??= canvasTex(256, 256, c => {
  c.fillStyle = '#f2f2f2'; c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 160; i++) { const g = 220 + Math.random() * 35; c.fillStyle = `rgba(${g},${g},${g},0.35)`; c.beginPath(); c.arc(Math.random() * 256, Math.random() * 256, 6 + Math.random() * 22, 0, 7); c.fill(); }
  for (let i = 0; i < 5000; i++) { const g = 190 + Math.random() * 65; c.fillStyle = `rgba(${g},${g},${g},0.5)`; c.fillRect(Math.random() * 256, Math.random() * 256, 1, 1); }
}, [1, 1]);
/** 挡土墙：混凝土砌块 */
let retainT: THREE.Texture | null = null;
const retain = () => retainT ??= canvasTex(256, 256, c => {
  c.fillStyle = '#b9b2a8'; c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3000; i++) { const g = 150 + Math.random() * 70; c.fillStyle = `rgba(${g},${g - 4},${g - 10},0.35)`; c.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); }
  c.strokeStyle = 'rgba(90,84,78,0.55)'; c.lineWidth = 3;
  for (let y = 0; y <= 256; y += 64) { c.beginPath(); c.moveTo(0, y); c.lineTo(256, y); c.stroke(); }
  for (let y = 0; y < 256; y += 64) for (let x = (y / 64) % 2 ? 64 : 0; x < 256; x += 128) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 64); c.stroke(); }
}, [1, 1]);
/** 世界坐标的盒式投影 UV（按每个三角形的朝向选投影面），scale = 每米贴图重复几次；返回非索引几何 */
function boxUV(mesh: THREE.Mesh, scale: number) {
  const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
  const p = g.attributes.position, n = p.count, uv = new Float32Array(n * 2);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), nr = new THREE.Vector3();
  for (let t = 0; t < n; t += 3) {
    a.fromBufferAttribute(p, t).applyMatrix4(mesh.matrixWorld); b.fromBufferAttribute(p, t + 1).applyMatrix4(mesh.matrixWorld); c.fromBufferAttribute(p, t + 2).applyMatrix4(mesh.matrixWorld);
    nr.subVectors(b, a).cross(c.clone().sub(a)); const ax = Math.abs(nr.x), ay = Math.abs(nr.y), az = Math.abs(nr.z);
    [a, b, c].forEach((v, k) => {
      const [u, w] = ay >= ax && ay >= az ? [v.x, v.z] : ax >= az ? [v.z, v.y] : [v.x, v.y];
      uv[(t + k) * 2] = u * scale; uv[(t + k) * 2 + 1] = w * scale;
    });
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
/** 把朝向接近竖直的三角形拆出来（草坪、路面块的侧面），返回 [水平部分, 竖直部分]（都是非索引、带盒式 UV） */
function splitVertical(mesh: THREE.Mesh, scale: number): [THREE.BufferGeometry, THREE.BufferGeometry | null] {
  const g = boxUV(mesh, scale), p = g.attributes.position, n = p.count;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), nr = new THREE.Vector3();
  const vert: boolean[] = []; let any = false;
  for (let t = 0; t < n; t += 3) {
    a.fromBufferAttribute(p, t).applyMatrix4(mesh.matrixWorld); b.fromBufferAttribute(p, t + 1).applyMatrix4(mesh.matrixWorld); c.fromBufferAttribute(p, t + 2).applyMatrix4(mesh.matrixWorld);
    nr.subVectors(b, a).cross(c.clone().sub(a)).normalize(); const v = Math.abs(nr.y) < 0.5; vert.push(v); if (v) any = true;
  }
  if (!any) return [g, null];
  const pick = (want: boolean) => {
    const out = new THREE.BufferGeometry();
    for (const [name, attr] of Object.entries(g.attributes)) {
      const at = attr as THREE.BufferAttribute, sz = at.itemSize, arr: number[] = [];
      for (let t = 0; t < n; t += 3) if (vert[t / 3] === want) for (let k = 0; k < 3; k++) { const i = t + k; arr.push(at.getX(i)); if (sz > 1) arr.push(at.getY(i)); if (sz > 2) arr.push(at.getZ(i)); if (sz > 3) arr.push(at.getW(i)); }
      out.setAttribute(name, new THREE.BufferAttribute(new Float32Array(arr), sz));
    }
    return out;
  };
  return [pick(false), pick(true)];
}

export function loadHome() { return loadArea('house'); }
/** 烘焙贴图存的是 sRGB 编码的「光照 ÷ RANGE」（见 tools/interlude/encode_lightmap.py） */
const LM_RANGE = 2.0;
/** 整体曝光：烘焙是物理亮度，屋里比屋外暗很多，这里拉到动画背景的亮度 */
export const LM_EXPOSURE = 0.72;
let lmTex: Promise<THREE.Texture> | null = null;
function lightmap() {
  lmTex ??= new THREE.TextureLoader().loadAsync(BASE + 'house_lm.webp').then(t => {
    t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  });
  return lmTex;
}
export async function loadArea(id: AreaId): Promise<HomeScene> {
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  const parts = await Promise.all(AREA_FILES[id].map(f => loader.loadAsync(BASE + f)));
  const lm = AREA_FILES[id].includes('house.glb') ? await lightmap() : null;
  const root = new THREE.Group();
  parts.forEach((g, i) => { if (AREA_FILES[id][i] === 'house.glb') g.scene.userData.house = true; root.add(g.scene); });
  if (id === 'up') {
    root.position.copy(UP_ORIGIN);
    // 豆沙的卧室：自己带家具、材质和灯
    root.add((await buildBedroom()).root);
  }
  root.updateMatrixWorld(true);
  // 模型里客厅通往玄关（大门、楼梯）的那扇门是关着的，而且是碰撞墙：把门板拆出来、绕门轴转开，客厅和玄关才连得上
  parts.forEach((g, i) => { if (AREA_FILES[id][i] === 'house.glb') openHallDoor(g.scene); });
  root.updateMatrixWorld(true);
  const mats = new Map<string, THREE.Material>();
  const glass = new THREE.MeshBasicMaterial({ color: 0xcfe6f2, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide });
  const floorTex = woodFloor([1, 1]); floorTex.repeat.set(0.45, 0.45);
  // 烘焙过的地板：第一套 UV 是 lightmap，木纹走第二套（按世界坐标生成）
  const floorTexLm = floorTex.clone(); floorTexLm.channel = 1; floorTexLm.needsUpdate = true;
  const grassTex = grass(); grassTex.repeat.set(0.35, 0.35);
  const asphalt = canvasTex(256, 256, c => {
    c.fillStyle = '#55545c'; c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1800; i++) { c.fillStyle = `rgba(${Math.random() < 0.5 ? 255 : 0},${Math.random() < 0.5 ? 255 : 0},255,0.05)`; c.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); }
  }, [1, 1]);
  const baked = new Map<string, THREE.Material>();
  const bakedFor = (name: string) => {
    if (baked.has(name)) return baked.get(name)!;
    const m = new THREE.MeshBasicMaterial({ color: PALETTE[name] ?? 0xcfc8be, lightMap: lm, lightMapIntensity: LM_RANGE * Math.PI * LM_EXPOSURE });
    if (name === 'floor-wood') Object.assign(m, { map: floorTexLm, color: new THREE.Color(0xffffff), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    // 消除烘焙 UV 接缝处的死黑像素渗色：在 MeshBasicMaterial 的 aomap_fragment 处（紧跟 lightMap 采样、乘漫反射色之前）
    // 给线性空间的间接漫反射抬起柔和的傍晚暖紫暗部底限（0.11 线性 ≈ sRGB 0.37，只托住死黑缝隙，不冲淡正常 Cycles 阴影）
    m.onBeforeCompile = sh => {
      sh.fragmentShader = sh.fragmentShader.replace(
        '#include <aomap_fragment>',
        `#ifdef USE_LIGHTMAP
          reflectedLight.indirectDiffuse = max( reflectedLight.indirectDiffuse, vec3( 0.11, 0.10, 0.13 ) );
        #endif
        #include <aomap_fragment>`,
      );
    };
    m.customProgramCacheKey = () => 'bakedLmFloor';
    baked.set(name, m); return m;
  };
  const toonFor = (name: string) => {
    const key = id === 'street' && name === 'color-white' ? 'street-white' : name;
    if (mats.has(key)) return mats.get(key)!;
    let m: THREE.Material;
    if (GLASS.test(name)) m = glass;
    else if (name === 'floor-wood') m = new THREE.MeshToonMaterial({ map: floorTex, gradientMap: gradient(), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    else if (name === 'Site_Mat') m = new THREE.MeshToonMaterial({ map: asphalt, gradientMap: gradient() });
    else if (name === 'color-green') m = new THREE.MeshToonMaterial({ map: grassTex, color: 0xdfe6d6, gradientMap: gradient() });
    else if (name === 'Emissive') m = new THREE.MeshBasicMaterial({ color: PALETTE.Emissive });
    else if (key === 'street-white') m = new THREE.MeshToonMaterial({ color: 0xe6dfd4, gradientMap: gradient() });
    else m = new THREE.MeshToonMaterial({ color: PALETTE[name] ?? 0xcfc8be, gradientMap: gradient() });
    mats.set(key, m); return m;
  };
  const geos: THREE.BufferGeometry[] = [];
  const extra: [THREE.Object3D, THREE.Object3D][] = [];
  root.traverse(o => {
    const mesh = o as THREE.Mesh; if (!mesh.isMesh) return;
    if (mesh.userData.keepMat) {
      // 卧室：材质自带；碰撞照常（标了 noCollide 的地毯、串灯、窗外天空这些不挡人）
      if (mesh.userData.noCollide) return;
      const p = mesh.geometry.attributes.position, wp = new Float32Array(p.count * 3), v = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld); wp[i * 3] = v.x; wp[i * 3 + 1] = v.y; wp[i * 3 + 2] = v.z; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(wp, 3));
      if (mesh.geometry.index) g.setIndex(mesh.geometry.index.clone());
      geos.push(g.index ? g.toNonIndexed() : g); return;
    }
    let inHouse = false; for (let q: THREE.Object3D | null = mesh; q; q = q.parent) if (q.userData.house) { inHouse = true; break; }
    const isBaked = !!lm && inHouse && !!mesh.geometry.attributes.uv;
    const src = mesh.material as THREE.Material;
    const name = (src.name || 'none').replace(/\.\d+$/, '');
    // 街道白模：盒式 UV + 灰泥噪点；草坪和路面块的侧面拆成挡土墙
    let wallPart: THREE.BufferGeometry | null = null;
    if (id === 'street' && !isBaked && !GLASS.test(name) && name !== 'Emissive') {
      if (name === 'color-green' || name === 'Site_Mat') {
        const [h, v] = splitVertical(mesh, 0.5); mesh.geometry = h; wallPart = v;
      } else mesh.geometry = boxUV(mesh, 0.35);
    }
    // 木地板和柏油路没有 UV：按世界坐标的 xz 生成
    // 位置是量化存储的（KHR_mesh_quantization），先读成浮点世界坐标
    const p = mesh.geometry.attributes.position, wp = new Float32Array(p.count * 3), v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld); wp[i * 3] = v.x; wp[i * 3 + 1] = v.y; wp[i * 3 + 2] = v.z; }
    if (name === 'floor-wood' || (!isBaked && (name === 'Site_Mat' || name === 'color-green'))) {
      const uv = new Float32Array(p.count * 2);
      for (let i = 0; i < p.count; i++) { uv[i * 2] = wp[i * 3]; uv[i * 2 + 1] = wp[i * 3 + 2]; }
      mesh.geometry.setAttribute(isBaked ? 'uv1' : 'uv', new THREE.BufferAttribute(uv, 2));
    }
    const isGlass = GLASS.test(name);
    mesh.material = isBaked && !isGlass ? bakedFor(name) : toonFor(name);
    mesh.castShadow = !isGlass; mesh.receiveShadow = true;
    if (id === 'street' && !isBaked && !isGlass && name !== 'Emissive' && name !== 'color-green' && name !== 'Site_Mat') {
      const k = 'tex:' + name;
      if (!mats.has(k)) { const m0 = mesh.material as THREE.MeshToonMaterial; const m1 = m0.clone(); m1.map = plaster(); mats.set(k, m1); }
      mesh.material = mats.get(k)!;
    }
    if (wallPart) {
      const wm = new THREE.Mesh(wallPart, mats.get('retain') ?? (mats.set('retain', new THREE.MeshToonMaterial({ map: retain(), gradientMap: gradient() })), mats.get('retain')!));
      wm.castShadow = wm.receiveShadow = true; wm.matrixAutoUpdate = false; wm.matrix.copy(mesh.matrix); wm.userData.keepMat = true; wm.userData.noCollide = true;
      extra.push([mesh.parent!, wm]);
      // 侧面的碰撞照样要算
      const p2 = wallPart.attributes.position, w2 = new Float32Array(p2.count * 3), v2 = new THREE.Vector3();
      for (let i = 0; i < p2.count; i++) { v2.fromBufferAttribute(p2, i).applyMatrix4(mesh.matrixWorld); w2[i * 3] = v2.x; w2[i * 3 + 1] = v2.y; w2[i * 3 + 2] = v2.z; }
      const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.BufferAttribute(w2, 3)); geos.push(g2);
    }
    // 碰撞：玻璃也算墙（走不出窗户）
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(wp, 3));
    if (mesh.geometry.index) g.setIndex(mesh.geometry.index.clone());
    geos.push(g.index ? g.toNonIndexed() : g);
  });
  for (const [par, o] of extra) par.add(o);
  if (id === 'street') {
    // 地面兜底：模型里路边有不少没铺地面的缝，以前直接露出底下的蓝色背景；现在垫一层水泥砖地
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshToonMaterial({ map: (() => { const t = retain().clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(200, 200); t.needsUpdate = true; return t; })(), color: 0xd8d2c8, gradientMap: gradient() }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.03; ground.receiveShadow = true; root.add(ground);
    const gp = new THREE.BufferGeometry(); gp.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-200, -0.03, -200, -200, -0.03, 200, 200, -0.03, 200, -200, -0.03, -200, 200, -0.03, 200, 200, -0.03, -200]), 3)); geos.push(gp);
  }
  const merged = BufferGeometryUtils.mergeGeometries(geos, false)!;
  const bvh = new MeshBVH(merged);
  merged.boundsTree = bvh as any;
  const collider = new THREE.Mesh(merged, new THREE.MeshBasicMaterial({ visible: false }));
  return { root, bvh, collider };
}
