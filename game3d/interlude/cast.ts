// ============================================================
// 间章的两位主角：加载、统一画风、动作、表情、摆动。
//  - 豆沙：psplive 官方 3D 模型「熊猫大墨镜」李豆沙（模型制作 MoyerWind），Blender 转成 GLB。
//  - 小室：VRoid 官方样例拼出来的（见 vrmchars.ts）。
// 两人用同一套卡通着色（toonify），动作都来自 Quaternius Universal Animation Library（CC0），
// 通过 Retargeter 实时套到各自的骨骼上。
// ============================================================
import * as THREE from 'three';
import { ActorLight } from './actorLight';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  VRM, VRMSpringBoneManager, VRMSpringBoneJoint, VRMSpringBoneCollider, VRMSpringBoneColliderShapeSphere,
} from '@pixiv/three-vrm';
import { Retargeter, UE_TO_DOUSHA } from './retarget';
import { buildShitsu, makeBlinker, updateLap } from './vrmchars';

const BASE = import.meta.env.BASE_URL + 'interlude/';
const gltf = new GLTFLoader();

// ---------- 统一画风：卡通着色 ----------
let gradient: THREE.DataTexture | null = null;
/** 64 级的线性色阶（不是三段硬切）：暗部偏暖紫，明暗交界处有一条泛红的透光带（像皮肤的次表面散射） */
function toonGradient() {
  if (gradient) return gradient;
  const N = 64, d = new Uint8Array(N * 4);
  const shade = [0.60, 0.58, 0.75], sss = [1.0, 0.86, 0.82];
  const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1);                       // dot(N,L) * 0.5 + 0.5
    const lit = ss(0.44, 0.56, t), band = Math.exp(-(((t - 0.5) / 0.06) ** 2)) * 0.3;
    for (let c = 0; c < 3; c++) {
      const v = shade[c] + (1 - shade[c]) * lit;
      d[i * 4 + c] = Math.round(255 * Math.min(1, v * (1 - band) + v * sss[c] * band + (c === 0 ? band * 0.04 : 0)));
    }
    d[i * 4 + 3] = 255;
  }
  gradient = new THREE.DataTexture(d, N, 1, THREE.RGBAFormat);
  gradient.minFilter = gradient.magFilter = THREE.LinearFilter; gradient.needsUpdate = true;
  return gradient;
}
/** 角色保留原色阶。光源方向在世界空间中取样，转动镜头不会改变衣服受光的一侧。 */
function toonify(src: THREE.Material, light: ActorLight, face: boolean) {
  const s = src as any;
  const m = new THREE.MeshToonMaterial({
    name: src.name, map: s.map ?? null, color: s.color ? s.color.clone() : new THREE.Color(1, 1, 1),
    gradientMap: toonGradient(), side: THREE.DoubleSide, alphaTest: 0.45, transparent: false,
  });
  if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
  m.onBeforeCompile = sh => {
    sh.uniforms.uKeyDir = { value: light.direction };
    sh.uniforms.uKeyColor = { value: light.key };
    sh.uniforms.uGround = { value: light.bounce };
    sh.uniforms.uShade = { value: light.shade };
    sh.uniforms.uFace = { value: face ? 1 : 0 };
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform vec3 uKeyDir, uKeyColor, uGround, uShade;
        uniform float uFace;`)
      .replace('#include <gradientmap_pars_fragment>', THREE.ShaderChunk.gradientmap_pars_fragment.replace('texture2D( gradientMap, coord ).r', 'texture2D( gradientMap, coord ).rgb'))
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin
        .replaceAll('.shadowIntensity,', '.shadowIntensity * .64,'))
      .replace('#include <opaque_fragment>', `
        vec3 n = inverseTransformDirection(normal, viewMatrix);
        float facing = clamp(dot(normal, normalize(vViewPosition)), 0., 1.);
        float key = smoothstep(-.15, .8, dot(n, uKeyDir));
        float rim = pow(1. - facing, 3.);
        // 下半球保留地面的反射色。面部沿视线少量补光，保护眼睛和肤色。
        vec3 diffuseBounce = uGround * (.53 - .42 * n.y) + uKeyColor * (.16 * key + .07 * uFace * facing);
        outgoingLight *= mix(vec3(1.), uShade, .22 + .78 * uFace);
        outgoingLight += diffuseColor.rgb * diffuseBounce;
        outgoingLight += uKeyColor * rim * (.024 + .35 * key) / (1. + .48 * outgoingLight);
        #include <opaque_fragment>
      `);
  };
  m.customProgramCacheKey = () => 'actorLocalLight';
  return m;
}
function isFace(mesh: THREE.Mesh) {
  // 豆沙的 24 个材质组共用一套表情键。按材质辨认五官，避免衣服、头发也跳过树影。
  const ms = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  return ms.some(m => /face|eye|brow|mouth|顔|目|眉|口|頬|脸颊|眼白|瞳孔|睫毛/i.test(m.name)) || /face|head|顔/i.test(mesh.name);
}
function toonifyTree(root: THREE.Object3D, light: ActorLight) {
  root.traverse(o => {
    const mesh = o as THREE.Mesh; if (!mesh.isMesh) return;
    // 脸不接收阴影：刘海、鼻子投在脸上的黑块很难看
    const face = isFace(mesh);
    mesh.castShadow = true; mesh.receiveShadow = !face; mesh.frustumCulled = false;
    const conv = (mat: THREE.Material) => {
      if (/Outline/.test(mat.name) || !mat.visible) { const h = mat.clone(); h.visible = false; return h; } // 不描黑边
      return toonify(mat, light, face);
    };
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(conv) : conv(mesh.material);
  });
}

// ---------- 动作库 ----------
interface AnimLib { scene: THREE.Object3D; clips: THREE.AnimationClip[]; }
let libPromise: Promise<AnimLib> | null = null;
export function loadAnimLib() {
  libPromise ??= (async () => {
    const [a, b] = await Promise.all([gltf.loadAsync(BASE + 'anim1.glb'), gltf.loadAsync(BASE + 'anim2.glb')]);
    return { scene: a.scene, clips: [...a.animations, ...b.animations] };
  })();
  return libPromise;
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
  | 'Sitting_Idle_Loop' | 'Sitting_Exit' | 'Sitting_Talking_Loop' | 'Fixing_Kneeling' | 'Dance_Loop' | 'Crouch_Idle_Loop'
  | 'Walk_Carry_Loop' | 'Yes' | 'Idle_No_Loop' | 'Chest_Open' | 'Idle_FoldArms_Loop' | 'Consume';

export class Actor {
  /** 放进场景、可以移动/旋转的外层 */
  readonly object = new THREE.Group();
  readonly light = new ActorLight();
  private src: THREE.Object3D;
  private mixer: THREE.AnimationMixer;
  private actions = new Map<string, THREE.AnimationAction>();
  current = '';
  private onceDone: (() => void) | null = null;
  private retarget!: Retargeter;
  springs: VRMSpringBoneManager | null = null;
  extraUpdate: ((dt: number) => void)[] = [];
  face: Record<string, number> = {};
  private faceMeshes: THREE.Mesh[] = [];

  constructor(public body: THREE.Object3D, lib: AnimLib, map: Record<string, string>, keep: Record<string, number> = {}) {
    toonifyTree(body, this.light);
    this.src = lib.scene.clone(true);
    this.src.visible = false;
    this.object.add(body, this.src);
    this.mixer = new THREE.AnimationMixer(this.src);
    for (const c of lib.clips) this.actions.set(c.name, this.mixer.clipAction(c));
    // rest：源摆成 A_TPose 第一帧，目标保持自己的 rest
    const tpose = this.actions.get('A_TPose');
    if (tpose) { tpose.play(); this.mixer.setTime(0); }
    this.retarget = new Retargeter(this.src, body, map, keep);
    tpose?.stop();
    this.mixer.addEventListener('finished', () => { const f = this.onceDone; this.onceDone = null; f?.(); });
  }

  /** 播动作。loop=false 时播完回调 done（并停在最后一帧） */
  play(name: Clip, { fade = 0.25, loop = true, speed = 1, done }: { fade?: number; loop?: boolean; speed?: number; done?: () => void } = {}) {
    if (this.current === name && loop) return;
    const next = this.actions.get(name); if (!next) return;
    const prev = this.actions.get(this.current);
    next.reset(); next.setEffectiveTimeScale(speed); next.setEffectiveWeight(1);
    next.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity); next.clampWhenFinished = !loop;
    next.play();
    if (prev && prev !== next) prev.crossFadeTo(next, fade, false);
    this.current = name; this.onceDone = done ?? null;
  }

  setFaceMeshes(meshes: THREE.Mesh[]) { this.faceMeshes = meshes; }
  applyFace(extra: Record<string, number> = {}) {
    for (const m of this.faceMeshes) {
      const dict = m.morphTargetDictionary, inf = m.morphTargetInfluences; if (!dict || !inf) continue;
      inf.fill(0);
      for (const [k, v] of Object.entries({ ...this.face, ...extra })) { const i = dict[k]; if (i !== undefined) inf[i] = Math.max(inf[i], v); }
    }
  }

  update(dt: number) {
    this.light.update?.(dt);
    this.mixer.update(dt);
    this.retarget.apply();
    this.body.updateMatrixWorld(true);
    for (const f of this.extraUpdate) f(dt);
    this.springs?.update(dt);
  }
  /** 瞬移之后调用：摆动骨骼回到初始状态 */
  settle() { this.object.updateMatrixWorld(true); this.springs?.reset(); }
}

// ---------- 豆沙 ----------
/** 豆沙的摆动骨骼：头发、辫子、呆毛、围巾、外套下摆、裙摆 */
function doushaSprings(root: THREE.Object3D) {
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
  const head = [sphere('Head', 0.085, [0, 0.07, -0.01])].filter(Boolean) as VRMSpringBoneCollider[];
  const legs = [
    sphere('Hips', 0.09, [0, -0.04, 0]),
    sphere('Left leg', 0.065, [0, -0.12, 0]), sphere('Right leg', 0.065, [0, -0.12, 0]),
    sphere('Left leg', 0.055, [0, -0.28, 0]), sphere('Right leg', 0.055, [0, -0.28, 0]),
  ].filter(Boolean) as VRMSpringBoneCollider[];
  const off = (globalThis as any).__nocoll;
  const G = (c: VRMSpringBoneCollider[]) => off ? [] : [{ colliders: c }];
  const rules: [RegExp, Partial<{ stiffness: number; gravityPower: number; dragForce: number; hitRadius: number }>, ReturnType<typeof G>][] = [
    [/^长Hair|^后|Hair_0\d_[LR]|^编Hair/, { stiffness: 2.4, gravityPower: 0.18, dragForce: 0.75, hitRadius: 0.015 }, []], // 发根本来就在头的碰撞球里，加了会被整片顶开
    [/^FrontHair|^呆Strand/, { stiffness: 4, gravityPower: 0.0, dragForce: 0.7, hitRadius: 0.008 }, []],
    [/^Scarf/, { stiffness: 2.2, gravityPower: 0.06, dragForce: 0.7, hitRadius: 0.02 }, []],
    [/^Outside套/, { stiffness: 4.5, gravityPower: 0.1, dragForce: 0.8, hitRadius: 0.02 }, G(legs)],
    [/^Inside裙/, { stiffness: 4.0, gravityPower: 0.08, dragForce: 0.8, hitRadius: 0.02 }, G(legs)],
  ];
  let n = 0;
  root.traverse(o => {
    const rule = rules.find(([re]) => re.test(o.name)); if (!rule) return;
    const child = o.children.find(c => rules.some(([re]) => re.test(c.name))) ?? null;
    const setting = { gravityDir: new THREE.Vector3(0, -1, 0), ...rule[1] };
    mgr.addJoint(new VRMSpringBoneJoint(o, child, setting, rule[2])); n++;
  });
  mgr.setInitState();
  return { mgr, n };
}

export async function loadDousha(): Promise<Actor> {
  const [g, lib] = await Promise.all([gltf.loadAsync(BASE + 'dousha.glb'), loadAnimLib()]);
  const body = g.scene;
  // 上臂留一点张开：外套是滑肩款，毛领搭在上臂上
  const actor = new Actor(body, lib, UE_TO_DOUSHA, { upperarm_l: 0.12, upperarm_r: 0.12 });
  const { mgr } = doushaSprings(body);
  if (!(globalThis as any).__nospring) actor.springs = mgr;
  const faces: THREE.Mesh[] = [];
  body.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && m.morphTargetDictionary?.['まばたき'] !== undefined) faces.push(m); });
  actor.setFaceMeshes(faces);
  actor.face = { Fcl_MTH_Joy: 0.45, Fcl_EYE_Surprised: 0.15 };
  // 眨眼
  let t = 0, next = 2.5, ph = -1;
  actor.extraUpdate.push(dt => {
    t += dt; if (ph < 0 && t > next) ph = 0;
    let blink = 0;
    if (ph >= 0) { ph += dt / 0.15; blink = ph < 1 ? Math.sin(ph * Math.PI) : 0; if (ph >= 1) { ph = -1; t = 0; next = 2.5 + Math.random() * 3; } }
    actor.applyFace(blink ? { まばたき: blink, Fcl_EYE_Surprised: 0 } : {});
  });
  actor.play('Idle_Loop', { fade: 0 });
  return actor;
}

// ---------- 小室 ----------
export async function loadShitsu(): Promise<Actor> {
  const [c, lib] = await Promise.all([buildShitsu(BASE, { base: 'shitsu_base.vrm', hair: 'shitsu_hair.vrm', skirt: 'shitsu_skirt.vrm', legs: 'skin_legs.vrm' }), loadAnimLib()]);
  const vrm: VRM = c.vrm;
  vrm.humanoid.autoUpdateHumanBones = false; // 动作直接写原始骨骼
  // VRM 的原始骨骼里，人形骨骼在 rest 下保持原样；先把 normalized 的放松姿势撤掉
  vrm.humanoid.resetRawPose();
  const actor = new Actor(vrm.scene, lib, UE_TO_VROID);
  (actor as any).char = c;
  const blink = makeBlinker(vrm);
  actor.extraUpdate.push(dt => {
    blink(dt);
    vrm.expressionManager?.update();
    vrm.springBoneManager?.update(dt);
    updateLap(vrm);
    for (const e of c.extra) e.springBoneManager?.update(dt);
  });
  actor.play('Idle_Loop', { fade: 0 });
  return actor;
}
