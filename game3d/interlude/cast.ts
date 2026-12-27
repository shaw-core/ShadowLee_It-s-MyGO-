// ============================================================
// 间章的两位主角：加载、统一画风、动作、表情、摆动。
//  - 豆沙：psplive 官方 3D 模型「熊猫大墨镜」李豆沙（模型制作 MoyerWind），Blender 转成 GLB。
//  - 小室：VRoid 官方样例拼出来的（见 vrmchars.ts）。
// 几个人用同一套卡通着色（toonify）；动作按各自的骨架现算（见 motion.ts）。
// ============================================================
import type { Who } from './people';
import { again, grab } from '../../core/net';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {
  VRM, VRMSpringBoneManager, VRMSpringBoneJoint, VRMSpringBoneCollider, VRMSpringBoneColliderShapeSphere,
} from '@pixiv/three-vrm';
import { UE_TO_DOUSHA } from './retarget';
import { Motion, type Style } from './motion';
import { buildShitsu, makeBlinker, updateLap } from './vrmchars';
import { charMaterial, newCharLight, type CharLight } from './gfx/toon';

const BASE = import.meta.env.BASE_URL + 'interlude/';
const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

// ---------- 统一画风：角色着色（见 gfx/toon.ts） ----------
function isFace(mesh: THREE.Mesh) {
  if (mesh.morphTargetDictionary && Object.keys(mesh.morphTargetDictionary).length) return true;
  const ms = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  return ms.some(m => /face|eye|brow|mouth|顔|目|眉|口|頬/i.test(m.name)) || /face|head|顔/i.test(mesh.name);
}
/** 脸部网格里只有这些材质按「脸」处理（豆沙整个人是一个网格） */
const FACE_MAT = /脸|眼白|口腔|瞳|眉|睫|Face|FACE|Eye|EYE|Brow|Mouth/;
function toonifyTree(root: THREE.Object3D, light: CharLight) {
  root.traverse(o => {
    const mesh = o as THREE.Mesh; if (!mesh.isMesh) return; const face = isFace(mesh);
    mesh.frustumCulled = false;
    const conv = (mat: THREE.Material) => {
      if (/Outline/.test(mat.name) || !mat.visible) { const h = mat.clone(); h.visible = false; return h; } // 不描黑边
      return charMaterial(mat, light, { face: face && FACE_MAT.test(mat.name) });
    };
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(conv) : conv(mesh.material);
  });
}

/** UE 骨骼名 → VRoid（VRM）骨骼名 */
export const UE_TO_VROID: Record<string, string> = {
  pelvis: 'J_Bip_C_Hips', spine_01: 'J_Bip_C_Spine', spine_02: 'J_Bip_C_Chest', spine_03: 'J_Bip_C_UpperChest',
  neck_01: 'J_Bip_C_Neck', Head: 'J_Bip_C_Head',
};
for (const s of ['l', 'r'] as const) {
  const S = s.toUpperCase();
  Object.assign(UE_TO_VROID, {
    [`clavicle_${s}`]: `J_Bip_${S}_Shoulder`, [`upperarm_${s}`]: `J_Bip_${S}_UpperArm`, [`lowerarm_${s}`]: `J_Bip_${S}_LowerArm`, [`hand_${s}`]: `J_Bip_${S}_Hand`,
    [`thigh_${s}`]: `J_Bip_${S}_UpperLeg`, [`calf_${s}`]: `J_Bip_${S}_LowerLeg`, [`foot_${s}`]: `J_Bip_${S}_Foot`, [`ball_${s}`]: `J_Bip_${S}_ToeBase`,
  });
  for (let i = 1; i <= 3; i++) {
    UE_TO_VROID[`thumb_0${i}_${s}`] = `J_Bip_${S}_Thumb${i}`;
    for (const [ue, vr] of [['index', 'Index'], ['middle', 'Middle'], ['ring', 'Ring'], ['pinky', 'Little']]) UE_TO_VROID[`${ue}_0${i}_${s}`] = `J_Bip_${S}_${vr}${i}`;
  }
}

// ---------- 演员 ----------
export type Clip = 'Idle_Loop' | 'Idle_Talking_Loop' | 'Walk_Loop' | 'Jog_Fwd_Loop' | 'Interact' | 'PickUp_Table' | 'Sitting_Enter'
  | 'Sitting_Idle_Loop' | 'Sitting_Exit' | 'Sitting_Talking_Loop' | 'Seiza_Loop' | 'Lie_Loop' | 'Hammock_Loop' | 'Fixing_Kneeling' | 'Dance_Loop' | 'Crouch_Idle_Loop'
  | 'Walk_Carry_Loop' | 'Yes' | 'Idle_No_Loop' | 'Chest_Open' | 'Idle_FoldArms_Loop' | 'Consume' | 'Wave' | 'Bow' | 'Cheer' | 'Pose_Peace' | 'Pose_Peace2' | 'Pose_Paws' | 'Pose_Cheek' | 'Pose_Heart' | 'Pose_Point' | 'Pose_Hug';

const _q = new THREE.Quaternion();
/** 每个人的仪态：豆沙蹦蹦跳跳、小室文静、薰活泼爱背着手 */
export const STYLE: Record<Who | 'xiaodou', Style> = {
  dousha: { gap: .038, toe: 8, open: 19, rest: ['side'], lively: 1.2, bounce: 1.2, front: .19, swing: .5, lapz: .4 },
  shitsu: { gap: .036, toe: 3, open: 8, rest: ['front', 'hold', 'side'], lively: .7, bounce: .8, front: .135, lap: .018, lapz: .52 },
  kaoru: { gap: .038, toe: 6, open: 15, rest: ['back', 'side', 'front'], lively: 1.3, bounce: 1.1, front: .18 },
  // 院长端着、秋凛子规矩、南町站没站相、病院坂灵飘忽
  ludis: { gap: .034, toe: 5, open: 9, rest: ['hold', 'front', 'back'], lively: .6, bounce: .7, front: .16 },
  rinco: { gap: .034, toe: 2, open: 7, rest: ['front', 'hold'], lively: .75, bounce: .85, front: .15 },
  nanting: { gap: .04, toe: 7, open: 14, rest: ['side', 'back', 'hold'], lively: 1, bounce: 1, front: .17 },
  xiaodou: { gap: .05, toe: 5, open: 13, rest: ['side'], lively: .3, bounce: .5, front: .15, fid: [2] },
  ling: { gap: .034, toe: 3, open: 8, rest: ['side', 'front'], lively: .45, bounce: .6, front: .15 },
};
export class Actor {
  /** 放进场景、可以移动/旋转的外层 */
  readonly object = new THREE.Group();
  light: CharLight = newCharLight(); headBone: THREE.Object3D | null = null;
  current = '';
  motion: Motion;
  springs: VRMSpringBoneManager | null = null;
  extraUpdate: ((dt: number) => void)[] = [];
  face: Record<string, number> = {};
  private faceMeshes: THREE.Mesh[] = [];

  constructor(public body: THREE.Object3D, map: Record<string, string>, style: Style) { this.object.add(body); this.motion = new Motion(this.object, body, map, style); }

  /** 播动作。loop=false 时播完回调 done */
  play(name: Clip, o: { fade?: number; loop?: boolean; speed?: number; done?: () => void } = {}) { if (!/^Sit|^Seiza/.test(name)) this.light.uSeat.value.w = 0; if (this.current === name && (o.loop ?? true)) return; this.current = name; this.motion.play(name, o); }

  setFaceMeshes(meshes: THREE.Mesh[]) { this.faceMeshes = meshes; }
  applyFace(extra: Record<string, number> = {}) {
    for (const m of this.faceMeshes) {
      const dict = m.morphTargetDictionary, inf = m.morphTargetInfluences; if (!dict || !inf) continue;
      inf.fill(0);
      for (const [k, v] of Object.entries({ ...this.face, ...extra })) { const i = dict[k]; if (i !== undefined) inf[i] = Math.max(inf[i], v); }
    }
  }

  /** 躺下来的时候，长发顺着背往脚那边铺，不直直地垂穿床面 */
  private flat = false; private hairG: { s: any; p: number }[] | null = null;
  private lay() {
    const on = this.motion.clip === 'Lie_Loop' || this.motion.clip === 'Hammock_Loop'; if (!on && !this.flat) return; this.flat = on; if (!this.springs) return;
    this.hairG ??= [...this.springs.joints].filter(j => /hair|发|tail/i.test(j.bone.name) && !/front|呆|ahoge/i.test(j.bone.name)).map(j => ({ s: j.settings, p: j.settings.gravityPower })); const y = this.object.rotation.y;
    for (const h of this.hairG) { h.s.gravityPower = on ? 2.6 : h.p; if (on) h.s.gravityDir.set(Math.sin(y) * .94, this.motion.clip === 'Lie_Loop' ? -.2 : -.34, Math.cos(y) * .94); else h.s.gravityDir.set(0, -1, 0); }
  }
  update(dt: number) {
    this.motion.update(dt); this.lay();
    this.body.updateMatrixWorld(true);
    for (const f of this.extraUpdate) f(dt);
    if (this.springs) { const n = Math.max(1, Math.ceil(dt * 45)); for (let i = 0; i < n; i++) this.springs.update(dt / n); } this.aimHead();
  }
  /** 头的位置和朝向（脸部着色用） */
  private aimHead() { const h = this.headBone; if (!h) return; h.getWorldPosition(this.light.uHead.value); this.light.uHead.value.y += .07; const f = this.light.uFwd.value.set(0, 0, 1).applyQuaternion(this.object.quaternion); if (this.restQ) { h.getWorldQuaternion(_q).multiply(this.restQ); f.set(0, 0, 1).applyQuaternion(_q); this.light.uUp.value.set(0, 1, 0).applyQuaternion(_q); } }
  restQ: THREE.Quaternion | null = null;
  /** 在 rest 姿势下记录：头骨局部坐标 → 角色坐标 */
  captureHead() { const h = this.headBone; if (!h) return; this.object.updateMatrixWorld(true); this.restQ = h.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(this.object.getWorldQuaternion(new THREE.Quaternion())); }
  /** 瞬移之后调用：摆动骨骼回到初始状态 */
  settle() { this.motion.update(0); this.object.updateMatrixWorld(true); this.springs?.reset(); this.onSettle?.(); }
  onSettle: (() => void) | null = null;
}

// ---------- 豆沙 ----------
type Rule = [RegExp, Partial<{ stiffness: number; gravityPower: number; dragForce: number; hitRadius: number }>, boolean];
// 发根本来就在头的碰撞球里，加头部碰撞会被整片顶开，所以头发不撞头
const DOUSHA_RULES: Rule[] = [
  [/^长Hair|^后|Hair_0\d_[LR]|^编Hair/, { stiffness: 2.4, gravityPower: 0.18, dragForce: 0.75, hitRadius: 0.015 }, false],
  [/^FrontHair|^呆Strand/, { stiffness: 4, gravityPower: 0.0, dragForce: 0.7, hitRadius: 0.008 }, false],
  [/^Scarf/, { stiffness: 2.2, gravityPower: 0.06, dragForce: 0.7, hitRadius: 0.02 }, false],
  [/^Outside套/, { stiffness: 4.5, gravityPower: 0.1, dragForce: 0.8, hitRadius: 0.02 }, true],
  [/^Inside裙/, { stiffness: 4.0, gravityPower: 0.08, dragForce: 0.8, hitRadius: 0.02 }, true],
];
/** 海月薰：刘海、呆毛、帽子上的星星挂坠和长飘带、领结、外袍 */
const KAORU_RULES: Rule[] = [
  [/^FrontHair/, { stiffness: 4, gravityPower: 0, dragForce: 0.7, hitRadius: 0.008 }, false],
  [/^帽饰_/, { stiffness: 1.2, gravityPower: 0.35, dragForce: 0.5, hitRadius: 0.01 }, false],
  [/^帽饰2_/, { stiffness: 1.6, gravityPower: 0.14, dragForce: 0.62, hitRadius: 0.01 }, false],
  [/^丝带/, { stiffness: 3.2, gravityPower: 0.05, dragForce: 0.7, hitRadius: 0.008 }, false],
  [/^AAAA_/, { stiffness: 3.4, gravityPower: 0.12, dragForce: 0.75, hitRadius: 0.03 }, true],
  [/^袍丝带/, { stiffness: 1.8, gravityPower: 0.14, dragForce: 0.65, hitRadius: 0.01 }, false],
];
/** 摆动骨骼：[骨骼名, 软硬, 要不要撞腿] */
function springs(root: THREE.Object3D, RULES: Rule[]) {
  const mgr = new VRMSpringBoneManager();
  const get = (n: string) => root.getObjectByName(n) ?? root.getObjectByName(n.replace(/ /g, '_'));
  // 碰撞球的偏移按世界方向给（rest 姿势下），再换成骨骼局部坐标：这个模型的骨骼带着 Blender 的 roll，局部轴不是世界轴
  root.updateMatrixWorld(true);
  const sphere = (bone: string, r: number, off: [number, number, number]) => {
    const b = get(bone); if (!b) return null;
    const w = b.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(...off));
    const local = b.worldToLocal(w.clone());
    const c = new VRMSpringBoneCollider(new VRMSpringBoneColliderShapeSphere({ offset: local, radius: r }));
    b.add(c); return c;
  };
  // 碰撞分组：头发只撞头（头发贴着身体垂下来，身体的球会把它整片顶开）；外套、裙摆撞腿和胯
  const legs = [
    sphere('Hips', 0.09, [0, -0.04, 0]),
    sphere('Left leg', 0.065, [0, -0.12, 0]), sphere('Right leg', 0.065, [0, -0.12, 0]),
    sphere('Left leg', 0.055, [0, -0.28, 0]), sphere('Right leg', 0.055, [0, -0.28, 0]),
  ].filter(Boolean) as VRMSpringBoneCollider[];
  const off = (globalThis as any).__nocoll;
  const G = (c: VRMSpringBoneCollider[]) => off ? [] : [{ colliders: c }];
  const rules = RULES.map(r => [r[0], r[1], r[2] ? G(legs) : []] as const);
  let n = 0;
  root.traverse(o => {
    const rule = rules.find(([re]) => re.test(o.name)); if (!rule) return;
    const child = o.children.find(c => rule[0].test(c.name)) ?? o.children.find(c => rules.some(([re]) => re.test(c.name))) ?? null;
    const setting = { gravityDir: new THREE.Vector3(0, -1, 0), ...rule[1] };
    mgr.addJoint(new VRMSpringBoneJoint(o, child, setting, rule[2])); n++;
  });
  mgr.setInitState();
  return { mgr, n };
}

function blinker(actor: Actor, rest: Record<string, number> = {}) {
  let t = 0, next = 2.5, ph = -1;
  actor.extraUpdate.push(dt => {
    t += dt; if (ph < 0 && t > next) ph = 0;
    let blink = 0;
    if (ph >= 0) { ph += dt / 0.15; blink = ph < 1 ? Math.sin(ph * Math.PI) : 0; if (ph >= 1) { ph = -1; t = 0; next = 2.5 + Math.random() * 3; } }
    actor.applyFace(blink ? { まばたき: blink, ...rest } : {});
  });
}
const faceMeshes = (body: THREE.Object3D) => { const f: THREE.Mesh[] = []; body.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && m.morphTargetDictionary?.['まばたき'] !== undefined) f.push(m); }); return f; };
export async function loadDousha(): Promise<Actor> {
  const g = await again(() => gltf.loadAsync(BASE + 'dousha.glb'));
  const body = g.scene;
  const light = newCharLight(); toonifyTree(body, light);
  // 上臂留一点张开：外套是滑肩款，毛领搭在上臂上
  const actor = new Actor(body, UE_TO_DOUSHA, STYLE.dousha);
  actor.light = light; actor.headBone = body.getObjectByName('Head') ?? null; actor.captureHead();
  const { mgr } = springs(body, DOUSHA_RULES);
  if (!(globalThis as any).__nospring) actor.springs = mgr;
  actor.setFaceMeshes(faceMeshes(body));
  actor.face = { Fcl_MTH_Joy: 0.45, Fcl_EYE_Surprised: 0.15 };
  blinker(actor, { Fcl_EYE_Surprised: 0 });
  actor.play('Idle_Loop', { fade: 0 });
  return actor;
}

// ---------- 海月薰 ----------
/** 模型制作：婷_TiNg-（海月薰kaoru / psplive）。没有二次分发授权，文件不在仓库里：本地有就加载，没有返回 null */
export async function loadKaoru(): Promise<Actor | null> {
  const url = BASE + 'kaoru.glb'; const r = await fetch(url).catch(() => null); if (!r?.ok) return null; const buf = await r.arrayBuffer(); if (new DataView(buf).getUint32(0, true) !== 0x46546c67) return null; // 开发服务器找不到文件时会给首页
  const g = await gltf.parseAsync(buf, BASE); const body = g.scene, light = newCharLight(); toonifyTree(body, light);
  const actor = new Actor(body, UE_TO_DOUSHA, STYLE.kaoru); actor.light = light; actor.headBone = body.getObjectByName('Head') ?? null; actor.captureHead();
  actor.springs = springs(body, KAORU_RULES).mgr; actor.setFaceMeshes(faceMeshes(body)); actor.face = { 口角上げ: .4 }; blinker(actor); actor.play('Idle_Loop', { fade: 0 }); return actor;
}

// ---------- 替身 ----------
/** 公开版的替身（tools/studio/people.py 生成，正常比例）：骨架是 VRoid 的，头发、衣摆、飘带是 S_ 开头的摆动骨骼 */
const ALT_RULES: Rule[] = [
  [/^S_ahoge/, { stiffness: 5, gravityPower: 0, dragForce: 0.6, hitRadius: 0.005 }, false],
  [/^S_tail|^S_hair/, { stiffness: 1.5, gravityPower: 0.16, dragForce: 0.6, hitRadius: 0.012 }, false],
  [/^S_charm/, { stiffness: 1.2, gravityPower: 0.35, dragForce: 0.5, hitRadius: 0.008 }, false],
  [/^S_sash/, { stiffness: 1.8, gravityPower: 0.14, dragForce: 0.65, hitRadius: 0.012 }, true],
  [/^S_coat|^S_skirt/, { stiffness: 3.4, gravityPower: 0.12, dragForce: 0.75, hitRadius: 0.03 }, true],
];
export async function loadAlt(file: string, style: Style): Promise<Actor> {
  const buf = await grab(BASE + file).then(r => r.arrayBuffer()); if (new DataView(buf).getUint32(0, true) !== 0x46546c67) throw new Error('没有 ' + file); // 开发服务器找不到文件时会给首页
  const g = await gltf.parseAsync(buf, BASE), body = g.scene, light = newCharLight(); toonifyTree(body, light); const mmd = !!body.getObjectByName('Hips');
  const actor = new Actor(body, mmd ? UE_TO_DOUSHA : UE_TO_VROID, style); actor.light = light; actor.headBone = body.getObjectByName(mmd ? 'Head' : 'J_Bip_C_Head') ?? null; actor.captureHead();
  actor.springs = springs(body, ALT_RULES).mgr; actor.setFaceMeshes(faceMeshes(body)); actor.face = { 口角上げ: .5 }; blinker(actor); actor.play('Idle_Loop', { fade: 0 }); return actor;
}

// ---------- 小室 ----------
export async function loadShitsu(): Promise<Actor> {
  const c = await buildShitsu(BASE, { base: 'shitsu_base.vrm', hair: 'shitsu_hair.vrm', skirt: 'shitsu_skirt.vrm', legs: 'skin_legs.vrm' });
  const vrm: VRM = c.vrm;
  vrm.humanoid.autoUpdateHumanBones = false; // 动作直接写原始骨骼
  // VRM 的原始骨骼里，人形骨骼在 rest 下保持原样；先把 normalized 的放松姿势撤掉
  vrm.humanoid.resetRawPose();
  const light = newCharLight(); toonifyTree(vrm.scene, light);
  const actor = new Actor(vrm.scene, UE_TO_VROID, STYLE.shitsu);
  (actor as any).char = c; actor.light = light; actor.headBone = vrm.humanoid.getRawBoneNode('head'); actor.captureHead();
  const blink = makeBlinker(vrm);
  actor.extraUpdate.push(dt => {
    blink(dt);
    vrm.expressionManager?.update();
    swing(dt);
  });
  // 掉帧时拆成小步算，头发和裙子不会被甩起来
  const swing = (dt: number) => { const n = Math.max(1, Math.ceil(dt * 45)); for (let i = 0; i < n; i++) { vrm.springBoneManager?.update(dt / n); if (!i) updateLap(vrm); for (const e of c.extra) e.springBoneManager?.update(dt / n); } };
  actor.onSettle = () => { vrm.springBoneManager?.reset(); for (const e of c.extra) e.springBoneManager?.reset(); for (let i = 0; i < 24; i++) swing(1 / 60); };
  actor.play('Idle_Loop', { fade: 0 });
  return actor;
}
