// ============================================================
// 日常动作：不再套通用动作库，按每个人自己的骨架现算。
//   · 先量出 rest 姿势下每根骨头的位置和朝向（角色坐标系：+z 前、+y 上、+x 角色的左手边）
//   · 每一帧算一份「姿势」：胯的位置、脊柱和头的角度、两只脚踩在哪、两只手腕放在哪
//   · 腿和手臂用两节 IK 去够，所以不管谁的身材，脚都踩实、手都放在该放的地方
//   · 走路的步幅跟真实移动速度走，不滑步
// 几个姿势之间直接插值，切换不会跳。
// ============================================================
import * as THREE from 'three';

const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), qt = () => new THREE.Quaternion();
const X = v3(1, 0, 0), Y = v3(0, 1, 0), Z = v3(0, 0, 1);
const D2R = Math.PI / 180, sm = (t: number) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
/** 不重复的慢噪声，-1…1 */
const wob = (t: number, k: number) => Math.sin(t * .73 + k * 2.1) * .5 + Math.sin(t * 1.31 + k * 5.3) * .32 + Math.sin(t * 2.17 + k * 1.7) * .18;

export interface Style {
  /** 两脚之间留多宽（到中线的距离，米） */ gap: number; /** 脚尖朝内几度 */ toe: number; /** 手臂离身体多开（度），衣服厚的人大一点 */ open: number;
  /** 平时手放哪：side 垂着、front 交叠在身前、back 背在身后、hold 一手扶着另一只手肘 */ rest: ('side' | 'front' | 'back' | 'hold')[]; /** 小动作的频率 */ lively: number; /** 走路时上身的起伏 */ bounce: number;
  /** 身前交叠时手离身体多远 */ front: number; /** 坐着时手放腿上的高度微调 */ lap?: number; lapz?: number; back?: number; /** 走路摆臂幅度 */ swing?: number; /** 会做哪些小动作（见 fidget） */ fid?: number[];
}
/** 一只手臂：手腕相对肩膀的位置（单位 = 整条手臂长，x 朝外）、手肘朝向、手指方向、弯手指 */
interface Arm { p: THREE.Vector3; e: THREE.Vector3; h: THREE.Vector3; c: number; /** 掌心转多少（弧度） */ t: number; /** 剪刀手：食指中指伸直分开，别的收起来 */ v: number }
interface Leg { /** 脚踝目标，角色坐标 */ p: THREE.Vector3; /** 脚掌俯仰（踮脚为正） */ pit: number; yaw: number; knee: number }
class Pose {
  hip = v3(); hipR = v3(); sp = v3(); hd = v3(); sh = [0, 0]; arm: Arm[] = [0, 1].map(() => ({ p: v3(.1, -.95, .1), e: v3(.3, 0, -1), h: v3(0, -1, .1), c: .35, t: 0, v: 0 })); leg: Leg[] = [0, 1].map(() => ({ p: v3(), pit: 0, yaw: 0, knee: 0 }));
  copy(o: Pose) { return this.mix(o, 1); }
  mix(o: Pose, k: number) { this.hip.lerp(o.hip, k); this.hipR.lerp(o.hipR, k); this.sp.lerp(o.sp, k); this.hd.lerp(o.hd, k); for (const i of [0, 1]) { this.sh[i] += (o.sh[i] - this.sh[i]) * k; const a = this.arm[i], b = o.arm[i]; a.p.lerp(b.p, k); a.e.lerp(b.e, k); a.h.lerp(b.h, k); a.c += (b.c - a.c) * k; a.t += (b.t - a.t) * k; a.v += (b.v - a.v) * k; const l = this.leg[i], m = o.leg[i]; l.p.lerp(m.p, k); l.pit += (m.pit - l.pit) * k; l.yaw += (m.yaw - l.yaw) * k; l.knee += (m.knee - l.knee) * k; } return this; }
}
interface B { o: THREE.Object3D; q: THREE.Quaternion; p: THREE.Vector3; pq: THREE.Quaternion; par: string | null; D: THREE.Quaternion; w: THREE.Vector3 }
const SP = ['spine_01', 'spine_02', 'spine_03'], SIDE = ['l', 'r'] as const;
/** 一次性动作各多长（秒） */
const DUR: Record<string, number> = { Interact: .75, PickUp_Table: .9, Chest_Open: 1.05, Yes: 1.1, Idle_No_Loop: 1.3, Consume: 1.7, Sitting_Enter: .7, Sitting_Exit: .7, Wave: 1.6, Bow: 1.5, Cheer: 1.4 };
const SITS = /^Sitting_(Idle|Talking)_Loop$|^Sitting_Enter$/, SQUAT = /Crouch|Kneeling/;

export class Motion {
  private b: Record<string, B> = {}; private order: string[] = []; private hipPar = new THREE.Matrix4(); private fingers: { o: THREE.Object3D; r: THREE.Quaternion; ax: THREE.Vector3; s: number; k: number; /** 剪刀手时弯多少 */ vk: number; /** 分开的转轴和角度（只有根节） */ sx: THREE.Vector3; sa: number }[] = [];
  private La = 1; private Lu = 1; private Lt = 1; private Ls = 1; ankle = .09; private foot = .1; private hipY = .9; private legX = .07;
  private cur = new Pose(); private want = new Pose(); private tmp = new Pose(); private t = Math.random() * 50; private ph = 0; private v = 0; private last = v3(1e9); private wLoco = 0; private wRun = 0;
  clip = 'Idle_Loop'; private one = ''; private oneT = 0; private done: (() => void) | null = null; private hold = false; private fade = 0; private fadeT = 0; private from = new Pose(); private fresh = true;
  private stance = 0; private stT = 3; private side = 1; private fid = -1; private fidT = 0; private nextFid = 4; private speed = 1; private look = v3(); /** 眼睛和头朝哪看（角色坐标的左右、上下弧度） */ aim: { yaw: number; pit: number } | null = null; /** 椅面离脚底多高，不填就按小腿长 */ seat: number | null = null; /** 没有真实移动时假装在走（预览用） */ fake = 0;
  /** 手要去的地方（角色坐标，米）：k 是多大程度听它的。牌桌上拿牌、伸手、撑桌子都靠它 */ goal: { p: THREE.Vector3; h: THREE.Vector3; e: THREE.Vector3; c: number; t: number; k: number }[] | null = null;
  /** 每帧能改一把姿势 */ extra: ((p: Pose, dt: number) => void) | null = null;

  constructor(private obj: THREE.Object3D, body: THREE.Object3D, map: Record<string, string>, public st: Style) {
    const find = (n: string) => body.getObjectByName(n) ?? body.getObjectByName(n.replace(/ /g, '_')); obj.updateMatrixWorld(true); const inv = obj.matrixWorld.clone().invert(), oq = obj.getWorldQuaternion(qt()).invert(); const names = new Map<THREE.Object3D, string>();
    for (const [k, n] of Object.entries(map)) { const o = find(n); if (o) names.set(o, k); }
    const depth = (o: THREE.Object3D) => { let d = 0; for (let p = o.parent; p; p = p.parent) d++; return d; };
    for (const [o, k] of [...names].sort((a, b) => depth(a[0]) - depth(b[0]))) { let par: string | null = null; for (let p = o.parent; p; p = p.parent) { const n = names.get(p); if (n) { par = n; break; } } this.b[k] = { o, q: oq.clone().multiply(o.getWorldQuaternion(qt())), p: o.getWorldPosition(v3()).applyMatrix4(inv), pq: oq.clone().multiply(o.parent!.getWorldQuaternion(qt())), par, D: qt(), w: v3() }; if (!/thumb|index|middle|ring|pinky/.test(k)) this.order.push(k); }
    const b = this.b, d = (a: string, c: string) => b[a].p.distanceTo(b[c].p); this.Lu = d('upperarm_l', 'lowerarm_l'); this.La = this.Lu + d('lowerarm_l', 'hand_l'); this.Lt = d('thigh_l', 'calf_l'); this.Ls = d('calf_l', 'foot_l'); this.ankle = b.foot_l.p.y; this.foot = Math.max(.06, b.ball_l ? b.ball_l.p.z - b.foot_l.p.z : .09); this.hipY = b.pelvis.p.y; this.legX = b.thigh_l.p.x; this.hipPar.copy(inv).multiply(b.pelvis.o.parent!.matrixWorld).invert();
    // 手指：往掌心方向弯。rest 时掌心朝下
    for (const s of SIDE) for (const f of ['thumb', 'index', 'middle', 'ring', 'pinky']) for (let i = 1; i <= 3; i++) { const e = b[`${f}_0${i}_${s}`]; if (!e) continue; const nx = b[`${f}_0${i + 1}_${s}`] ?? null, pv = b[`${f}_0${i - 1}_${s}`] ?? null; const dir = (nx ? nx.p.clone().sub(e.p) : pv ? e.p.clone().sub(pv.p) : v3(s === 'l' ? 1 : -1, -.5, 0)).normalize(); const palm = f === 'thumb' ? v3(0, -.5, -.9).normalize() : v3(0, -1, 0); const ax = dir.clone().cross(palm).normalize().applyQuaternion(e.pq.clone().invert()); this.fingers.push({ o: e.o, r: e.o.quaternion.clone(), ax, s: s === 'l' ? 0 : 1, k: f === 'thumb' ? .35 : f === 'pinky' ? 1.15 : f === 'index' ? .85 : 1, vk: f === 'index' || f === 'middle' ? .02 : f === 'thumb' ? .8 : 1.45, sx: palm.clone().applyQuaternion(e.pq.clone().invert()), sa: i > 1 ? 0 : (f === 'index' ? 1 : f === 'middle' ? -1 : 0) * (s === 'l' ? 1 : -1) * .2 }); }
    this.stance = Math.floor(Math.random() * st.rest.length);
  }

  // ======================================================== 播放
  play(c: string, o: { fade?: number; loop?: boolean; speed?: number; done?: () => void } = {}) {
    const loop = o.loop ?? true, isOne = !loop || c in DUR; if (!isOne && this.clip === c && !this.one) return; this.speed = o.speed ?? 1; this.from.copy(this.cur); this.fade = this.fresh ? 0 : Math.max(0, o.fade ?? .25); this.fadeT = 0;
    if (isOne) { this.one = c; this.oneT = 0; this.done = o.done ?? null; this.hold = !loop; if (c === 'Sitting_Enter') this.clip = 'Sitting_Idle_Loop'; if (c === 'Sitting_Exit') this.clip = 'Idle_Loop'; } else { this.one = ''; this.done = null; this.clip = c; }
  }
  get hipBone() { return this.b.pelvis.o; } /** 大腿、小腿多长 */ get thigh() { return this.Lt; } get shin() { return this.Ls; }
  /** 下一次播放直接到位，不过渡 */
  cut() { this.fresh = true; this.last.x = 1e9; }

  update(dt: number) {
    dt = Math.min(dt, .1); this.t += dt; const w = this.want; const p = this.obj.position; if (dt > 0) { const m = this.last.x < 1e8 ? Math.hypot(p.x - this.last.x, p.z - this.last.z) / dt : 0; const sp = this.fake || (m < 9 ? m : 0); this.v += (sp - this.v) * Math.min(1, dt * 14); this.last.copy(p); }
    this.base(w, dt); if (this.one) { const D = DUR[this.one] ?? .8; this.oneT += dt * (this.one in DUR ? 1 : this.speed); this.gesture(w, this.one, clamp(this.oneT / D, 0, 1)); if (this.oneT >= D) { const f = this.done; this.done = null; if (!this.hold || f || this.oneT > D + .02) { this.from.copy(this.cur); this.fade = .22; this.fadeT = 0; this.one = ''; } f?.(); } }
    this.extra?.(w, dt);
    if (this.fade > 0 && this.fadeT < this.fade) { this.fadeT += dt; this.cur.copy(this.from).mix(w, sm(this.fadeT / this.fade)); } else this.cur.copy(w); this.fresh = false; this.apply(this.cur);
  }

  // ======================================================== 各种姿势
  private arms(w: Pose, kind: string, t: number) {
    const s = this.st, La = this.La, b = this.b, op = s.open * D2R; const at = (i: number, x: number, y: number, z: number) => { const sh = b['upperarm_' + SIDE[i]].p; w.arm[i].p.set((x - Math.abs(sh.x)) / La, (y - sh.y) / La, (z - sh.z) / La); };
    for (const i of [0, 1]) { const a = w.arm[i], q = wob(t * .6, i * 3 + 1); a.v = 0; a.p.set(Math.sin(op) * .97 + .01 * q, -Math.cos(op) * .955, .13 + .02 * q); a.e.set(.55, 0, -1); a.h.set(-.1, -1, .22); a.c = .42 + .05 * q; a.t = .15; }
    const hy = this.hipY, fz = s.front; if (kind === 'front') { for (const i of [0, 1]) { at(i, i ? .012 : .03, hy - .035 + (i ? .012 : -.012), fz + (i ? .034 : 0)); const a = w.arm[i]; a.e.set(1, -.15, -.35); a.h.set(-.86, -.5, .1); a.c = .3; a.t = .5; } }
    else if (kind === 'back') { for (const i of [0, 1]) { at(i, .035, hy + .07 + (i ? .02 : 0), -(s.back ?? .16) - (i ? .03 : 0)); const a = w.arm[i]; a.e.set(1, 0, -.5); a.h.set(-.8, -.5, .1); a.c = .4; a.t = -.6; } }
    else if (kind === 'hold') { at(0, .13, hy - .06, .09); w.arm[0].h.set(-.12, -1, .2); at(1, -.06, hy + .17, fz + .005); const a = w.arm[1]; a.e.set(.8, -.6, -.2); a.h.set(-1, .05, .1); a.c = .45; a.t = .3; }
  }
  private stand(w: Pose, dt: number) {
    const s = this.st, t = this.t, br = Math.sin(t * 1.55); this.stT -= dt * (.7 + s.lively * .5); if (this.stT <= 0) { this.stT = 6 + Math.random() * 6; this.side = -this.side; this.stance = (this.stance + 1 + Math.floor(Math.random() * Math.max(1, s.rest.length - 1))) % s.rest.length; }
    this.sideK += (this.side - this.sideK) * Math.min(1, dt * 2.2); const k = this.sideK;
    w.hip.set(k * .016 + wob(t * .5, 1) * .004, -.012 + br * .0015, 0); w.hipR.set(0, k * 2.4 * D2R, -k * 2.4 * D2R); w.sp.set(.5 * D2R + br * .9 * D2R, -k * 2 * D2R + wob(t * .4, 4) * 1.4 * D2R, k * 3.0 * D2R); w.hd.set(1.5 * D2R + wob(t * .5, 7) * 1.6 * D2R, wob(t * .33, 9) * 5 * D2R, -k * 2.6 * D2R + wob(t * .37, 3) * 1.5 * D2R); w.sh[0] = w.sh[1] = br * .004;
    for (const i of [0, 1]) { const l = w.leg[i], sg = i ? -1 : 1, free = sm((1 - sg * k) / 2); l.p.set(sg * s.gap + (free * sg * .006), this.ankle + free * .012, -.012 + free * .034); l.yaw = -sg * s.toe * D2R * (1 + free * .8); l.pit = free * 8 * D2R; l.knee = free * .5; }
  }
  private sideK = 1; private armK: Pose = new Pose(); private armOn = false;
  private base(w: Pose, dt: number) {
    const s = this.st, c = this.clip, t = this.t;
    this.lie = false; if (SITS.test(c) || c === 'Sitting_Idle_Loop') { this.sitting(w, /Talking/.test(c)); this.wLoco = 0; return; }
    if (c === 'Seiza_Loop') { this.seiza(w); this.wLoco = 0; return; }
    this.lie = c === 'Lie_Loop' || c === 'Hammock_Loop'; if (this.lie) { this.lying(w, c === 'Hammock_Loop'); this.wLoco = 0; return; }
    if (SQUAT.test(c)) { this.squat(w, /Fixing/.test(c)); this.wLoco = 0; return; }
    if (c === 'Dance_Loop') { this.dance(w); return; }
    this.stand(w, dt);
    // 手：几种放法之间慢慢换
    const kind = /FoldArms/.test(c) ? 'hold' : /Talking|Carry/.test(c) ? 'side' : s.rest[this.stance]; this.arms(this.tmp, kind, t); if (!this.armOn) { this.armOn = true; for (const i of [0, 1]) this.setArm(this.armK, this.tmp, i, 1); } for (const i of [0, 1]) { this.setArm(this.armK, this.tmp, i, 1 - Math.exp(-dt * 3.2)); this.setArm(w, this.armK, i, 1); }
    if (c.startsWith('Pose_')) { this.snapPose(w, c); this.wLoco = 0; return; }
    if (/Idle_Talking/.test(c)) this.talk(w, t); else if (c === 'Idle_Loop') this.fidget(w, dt);
    // 走和跑
    const v = this.v, on = clamp((v - .12) / .7, 0, 1); this.wLoco += (on - this.wLoco) * Math.min(1, dt * 12); const rk = clamp((v - 2.05) / .8, 0, 1); this.wRun += (rk - this.wRun) * Math.min(1, dt * 8); if (this.wLoco > .004) { const g = this.gait; g.copy(w); this.walk(g, dt, Math.max(v, .35)); w.mix(g, sm(this.wLoco)); }
    if (/Carry/.test(c)) for (const i of [0, 1]) { const a = w.arm[i], sg = i ? 1 : -1; a.p.set(-.13, -.44 + sg * .004, .56); a.e.set(.9, -.8, -.3); a.h.set(-.55, .05, .9); a.c = .35; a.t = .9; }
  }
  private gait = new Pose();
  private setArm(d: Pose, s: Pose, i: number, k: number) { const a = d.arm[i], b = s.arm[i]; a.p.lerp(b.p, k); a.e.lerp(b.e, k); a.h.lerp(b.h, k); a.c += (b.c - a.c) * k; a.t += (b.t - a.t) * k; a.v += (b.v - a.v) * k; }
  private walk(w: Pose, dt: number, v: number) {
    const s = this.st, L = this.Lt + this.Ls, r = this.wRun, step = L * (.31 + .17 * Math.min(v, 1.8) + r * .26), duty = .6 - r * .2; this.ph = (this.ph + dt * v / (2 * step)) % 1; const P = this.ph, w2 = P * Math.PI * 2, bob = Math.cos(w2 * 2 + .3);
    w.hip.set(Math.sin(w2 + .25) * -.012 * (1 - r * .5), -L * (.022 + r * .045) - bob * (.009 + r * .02) * s.bounce, r * .02); w.hipR.set(r * 5 * D2R, Math.cos(w2) * (5 + r * 3) * D2R, Math.sin(w2 + .2) * (2.6 - r) * D2R); w.sp.set((1.5 + r * 5) * D2R, -Math.cos(w2) * (8 + r * 5) * D2R, -Math.sin(w2 + .2) * 2.8 * D2R); w.hd.set((-1.5 - r * 6) * D2R + bob * .8 * D2R, Math.cos(w2) * 3 * D2R, Math.sin(w2) * 1.2 * D2R); w.sh[0] = w.sh[1] = r * .01;
    for (const i of [0, 1]) {
      const l = w.leg[i], sg = i ? -1 : 1, f = (P + i * .5) % 1, half = step * duty; let z: number, y = 0, pit: number; const lift = .05 + r * .085;
      if (f < duty) { const u = f / duty; z = half * (1 - 2 * u); pit = u < .16 ? -(1 - u / .16) * (15 - r * 13) * D2R : u > .6 ? sm((u - .6) / .4) * (34 + r * 10) * D2R : 0; }
      else { const u = (f - duty) / (1 - duty), e = sm(u); z = -half + 2 * half * e; y = Math.sin(Math.PI * Math.pow(u, .8)) * lift; pit = ((34 + r * 10) * (1 - sm(u * 1.5)) + r * 22 * Math.sin(Math.PI * u) - (15 - r * 13) * sm((u - .6) / .4)) * D2R; }
      const up = pit > 0 ? Math.sin(pit) * this.foot : 0; l.p.set(sg * Math.max(.022, s.gap * (.62 - r * .15)), this.ankle + y + up, z + (pit > 0 ? (1 - Math.cos(pit)) * this.foot : 0) - .01); l.pit = pit; l.yaw = -sg * s.toe * .35 * D2R; l.knee = .15;
      // 手臂和对侧的腿一起摆；跑的时候小臂收在身侧
      const a = w.arm[i], sw = -Math.cos(w2 + (i ? Math.PI : 0) - .2), ang = (sw * (15 + r * 20) * (s.swing ?? 1) + 5) * D2R, op = (s.open + 1.5 + r * 7) * D2R, len = .95 - r * .27; a.p.set(Math.sin(op) * len - r * .05, -Math.cos(op) * Math.cos(ang) * len + r * .06, Math.sin(ang) * len + .05 + r * .19); a.e.set(.42 + r * .5, 0, -1); a.h.set(.16 * (1 - r) - r * .28, -1 + r * .95, .3 + r * .8 + sw * .12); a.c = .4 + r * .45; a.t = .1 + r * .35;
    }
  }
  /** 站着时偶尔的小动作：拨头发、歪头看看、踮一下脚、低头整理衣服 */
  private fidget(w: Pose, dt: number) {
    if (this.wLoco > .1) { this.fid = -1; this.nextFid = 2.5; return; } if (this.fid < 0) { if ((this.nextFid -= dt * this.st.lively) < 0) { const L = this.st.fid ?? [0, 1, 2, 3]; this.fid = L[Math.floor(Math.random() * L.length)]; this.fidT = 0; } return; }
    const D = [2.6, 2.8, 1.5, 2.4][this.fid]; this.fidT += dt; const u = this.fidT / D, e = sm(u * 4) * sm((1 - u) * 4); if (u >= 1) { this.fid = -1; this.nextFid = 4 + Math.random() * 6; return; } const i = this.side > 0 ? 1 : 0, sg = i ? -1 : 1, a = w.arm[i];
    if (this.fid === 0) { const q = Math.sin(clamp((u - .28) / .4, 0, 1) * Math.PI); this.reachHead(a, i, e, .115 + q * .03, .02 - q * .09, .055 - q * .05); w.hd.z += -sg * 6 * D2R * e; w.hd.y += sg * 6 * D2R * e; w.hd.x += 3 * D2R * e; }
    else if (this.fid === 1) { const q = sm(clamp(u * 3, 0, 1)) - 2 * sm(clamp((u - .45) * 4, 0, 1)) + sm(clamp((u - .78) * 5, 0, 1)); w.hd.y += q * 26 * D2R; w.sp.y += q * 6 * D2R; w.hd.z += q * 4 * D2R; }
    else if (this.fid === 2) { const q = Math.abs(Math.sin(u * Math.PI * 2)) * sm((1 - u) * 5); for (const l of w.leg) { l.pit = q * 24 * D2R; l.p.y = this.ankle + Math.sin(l.pit) * this.foot; l.p.z = 0; } w.hip.y += Math.sin(q * 24 * D2R) * this.foot; w.sh[0] += q * .008; w.sh[1] += q * .008; }
    else { w.hd.x += 17 * D2R * e; w.sp.x += 3 * D2R * e; for (const j of [0, 1]) { const m = w.arm[j]; const y = -.72 - .04 * Math.sin(u * 22 + j); m.p.lerp(_a.set(-.03, y, .27), e); m.h.lerp(_b.set(-.6, -.75, .15), e); m.c += .3 * e; } }
  }
  /** 拍照姿势（大头贴、合照）：都是站着，只动上半身 */
  private snapPose(w: Pose, c: string) {
    const [A, B] = w.arm, at = (a: Arm, i: number, x: number, y: number, z: number, hx: number, hy: number, hz: number, cu: number, tw: number, v = 0) => { this.reachHead(a, i, 1, x, y, z); a.h.set(hx, hy, hz); a.c = cu; a.t = tw; a.v = v; }, t = this.t;
    w.hd.y = wob(t * .3, 9) * 2 * D2R;
    if (c === 'Pose_Hug') { at(B, 1, .1, -.425, .245, -.95, .22, .0, .65, .5); B.e.set(.7, -1, -.2); w.hd.z = wob(t * .35, 3) * 7 * D2R + 4 * D2R; w.hd.x = 2 * D2R; return; }
    if (c === 'Pose_Peace') { at(A, 0, .232, -.1, .13, .16, 1, .05, .3, 1.35, 1); w.hd.z = -9 * D2R; w.sp.z = -3 * D2R; }
    else if (c === 'Pose_Peace2') { for (const i of [0, 1]) at(w.arm[i], i, .165, -.03, .12, -.35, 1, .05, .3, 1.35, 1); w.hd.x = 2 * D2R; }
    else if (c === 'Pose_Paws') { for (const i of [0, 1]) { at(w.arm[i], i, .135, -.15 + (i ? .035 : 0) + Math.sin(t * 3 + i * 3) * .006, .16, -.1, .75, .7, 1.25, 1.2); w.arm[i].e.set(.7, -1, .1); } w.hd.z = 10 * D2R; w.sp.z = 3 * D2R; }
    else if (c === 'Pose_Cheek') { for (const i of [0, 1]) { at(w.arm[i], i, .118, -.175, .075, -.12, 1, -.12, .45, .7); w.arm[i].e.set(.7, -1, .3); } w.hd.x = 3 * D2R; }
    else if (c === 'Pose_Heart') { for (const i of [0, 1]) { at(w.arm[i], i, .062, -.265, .2, -.72, .55, .3, .95, .9); w.arm[i].e.set(1, -.35, -.1); } w.hd.z = 5 * D2R; w.hd.x = 3 * D2R; }
    else if (c === 'Pose_Point') { at(A, 0, .1, -.2, .24, -.1, .5, 1, .9, 1.2); B.p.set(.34, -.62, .02); B.e.set(1, .1, -.4); B.h.set(-.85, -.4, .1); B.c = .6; w.sp.x = 6 * D2R; w.hd.z = 7 * D2R; }
  }
  /** 手抬到头边（相对头骨的外、上、前） */
  private reachHead(a: Arm, i: number, k: number, x: number, y: number, z: number) { const h = this.b.Head.p, s = this.b['upperarm_' + SIDE[i]].p, L = this.La; a.p.lerp(_a.set((x - Math.abs(s.x)) / L, (h.y + .07 + y - s.y) / L, (h.z + z - s.z) / L), k); a.e.lerp(_b.set(.9, -.75, .25), k); a.h.lerp(_c.set(-.35, .85, -.1), k); a.c += (.38 - a.c) * k; a.t += (.2 - a.t) * k; }
  private talk(w: Pose, t: number) { const g = sm((wob(t * .9, 2) + .25) * 1.6), n = wob(t * 2.2, 6); w.hd.x += (wob(t * 1.7, 5) * 3.2 + 1) * D2R; w.hd.y += wob(t * .8, 8) * 5 * D2R; w.hd.z += wob(t * .9, 1) * 4 * D2R; const i = this.side > 0 ? 1 : 0, a = w.arm[i]; a.p.lerp(_a.set(-.12 + n * .06, -.30 + n * .05, .50), g); a.e.lerp(_b.set(.75, -1, -.2), g); a.h.lerp(_c.set(-.25 + n * .25, .75, .55), g); a.c += (.3 - a.c) * g; a.t += (.4 - a.t) * g; }
  private sitting(w: Pose, talk: boolean) {
    const s = this.st, t = this.t, br = Math.sin(t * 1.5), h = this.seat ?? (this.ankle + this.Ls * .99), k = Math.sin(t * .23) > 0 ? 1 : -1; this.sideK += (k - this.sideK) * .02; const q = this.sideK; const drop = this.b.thigh_l.p.y - this.hipY; // 大腿根比胯骨低多少
    w.hip.set(0, h - drop - this.hipY + .058, 0); w.hipR.set(-3 * D2R, q * 2 * D2R, 0); w.sp.set(3.5 * D2R + br * .8 * D2R, -q * 3 * D2R, wob(t * .4, 2) * 1.2 * D2R); w.hd.set(2 * D2R + wob(t * .5, 6) * 2 * D2R, wob(t * .35, 9) * 7 * D2R, wob(t * .3, 3) * 3 * D2R); w.sh[0] = w.sh[1] = br * .003;
    const fy = Math.max(this.ankle, h - this.Ls * .985), ha = fy > this.ankle + .004; for (const i of [0, 1]) { const l = w.leg[i], sg = i ? -1 : 1; l.p.set(sg * s.gap * .8 + q * .035, fy + (sg * q > 0 ? 0 : .012), this.Lt * .93 - (ha ? .03 : .045) - (sg * q > 0 ? 0 : .02)); l.yaw = -sg * s.toe * .6 * D2R; l.pit = ha ? 24 * D2R : sg * q > 0 ? 0 : 9 * D2R; l.knee = .55; }
    const y = h + .085 + (s.lap ?? 0); for (const i of [0, 1]) { const sh = this.b['upperarm_' + SIDE[i]].p, a = w.arm[i]; a.p.set((.052 - Math.abs(sh.x)) / this.La, (y - sh.y - w.hip.y * 1 + 0) / this.La, (this.Lt * (s.lapz ?? .56) - sh.z) / this.La); a.e.set(.75, -.2, -.8); a.h.set(-.45, -.22, .85); a.c = .22; a.t = .75; } if (talk) this.talk(w, t);
  }
  /** 跪坐：小腿平贴着坐垫往后收，坐在脚跟上，手放腿面 */
  private seiza(w: Pose) {
    const t = this.t, br = Math.sin(t * 1.5), th = this.b.thigh_l.p, drop = th.y - this.hipY, H = .2; w.hip.set(0, H - drop - this.hipY, 0); w.hipR.set(-2 * D2R, 0, 0); w.sp.set(2.5 * D2R + br * .8 * D2R, wob(t * .4, 1) * D2R, wob(t * .4, 2) * D2R); w.hd.set(3 * D2R + wob(t * .5, 6) * 2 * D2R, wob(t * .33, 9) * 7 * D2R, wob(t * .3, 3) * 2.5 * D2R); w.sh[0] = w.sh[1] = br * .003;
    for (const i of [0, 1]) { const l = w.leg[i], sg = i ? -1 : 1; l.p.set(sg * .062, .056, th.z - .03); l.pit = 136 * D2R; l.yaw = sg * 5 * D2R; l.knee = .1; }
    for (const i of [0, 1]) { const sh = this.b['upperarm_' + SIDE[i]].p, a = w.arm[i]; a.p.set((.045 - Math.abs(sh.x)) / this.La, (H + .075 - sh.y - w.hip.y) / this.La, (this.Lt * .5 - sh.z) / this.La); a.e.set(.8, -.2, -.7); a.h.set(-.5, -.3, .8); a.c = .2; a.t = .7; }
  }
  private lie = false;
  /** 躺着：背贴着面（seat 是面的高度），头朝身后、脚朝身前，手搭在肚子上；吊床里上身抬起来一些，腿顺着布兜 */
  private lying(w: Pose, sling: boolean) {
    const t = this.t, br = Math.sin(t * 1.15), h = this.seat ?? .4, L = this.Lt + this.Ls, back = sling ? 62 : 88, th = this.b.thigh_l.p; w.hip.set(0, h + (sling ? .15 : .085) - this.hipY, 0); w.hipR.set(-back * D2R, 0, 0); w.sp.set((sling ? 17 : 3) * D2R + br * 1.1 * D2R, 0, wob(t * .2, 2) * 1.5 * D2R); w.hd.set((sling ? 20 : 9) * D2R + br * .5 * D2R, wob(t * .16, 9) * 9 * D2R, wob(t * .2, 4) * 4 * D2R); w.sh[0] = w.sh[1] = br * .003;
    for (const i of [0, 1]) { const l = w.leg[i], sg = i ? -1 : 1, up = i ? .0 : .045; l.p.set(sg * (this.st.gap * .7 + .008), h + (sling ? .2 : .055) + (sling ? 0 : up * .2), th.z + L * (sling ? .95 : .985 - up)); l.pit = (sling ? -52 : -68) * D2R; l.yaw = -sg * 9 * D2R; l.knee = .2; }
    for (const i of [0, 1]) { const b = this.b, sh = b['upperarm_' + SIDE[i]].p, a = w.arm[i]; a.p.set(((i ? .02 : .035) - Math.abs(sh.x)) / this.La, (this.hipY + (i ? .15 : .1) - sh.y) / this.La, (this.st.front + (i ? .025 : -.005) + br * .004 - sh.z) / this.La); a.e.set(1, -.25, -.5); a.h.set(-.92, -.3, .05); a.c = .28; a.t = .5; }
  }
  private squat(w: Pose, work: boolean) { const t = this.t, s = this.st, L = this.Lt; w.hip.set(0, -this.hipY + this.ankle + this.Ls * .52 + .05, -.1); w.hipR.set(16 * D2R, 0, 0); w.sp.set(17 * D2R, 0, wob(t * .4, 2) * D2R); w.hd.set((work ? -8 : -20) * D2R, wob(t * .4, 8) * 8 * D2R, wob(t * .3, 3) * 5 * D2R); w.sh[0] = w.sh[1] = .004; for (const i of [0, 1]) { const l = w.leg[i], sg = i ? -1 : 1; l.pit = 26 * D2R; l.p.set(sg * s.gap * .9, this.ankle + Math.sin(l.pit) * this.foot, .02 - i * .03); l.yaw = -sg * 3 * D2R; l.knee = .25; const a = w.arm[i]; a.p.set(-.2, -.56, .62); a.e.set(1, -.5, 0); a.h.set(-.95, -.1, .3); a.c = .35; a.t = .5; } if (work) { const a = w.arm[1]; a.p.set(-.12 + Math.sin(t * 9) * .03, -.62 + Math.sin(t * 9 + 1) * .04, .78); a.h.set(-.2, -.5, .8); a.c = .7; } void L; }
  private dance(w: Pose) { const t = this.t * this.speed, b = t * 2.1 * Math.PI, s1 = Math.sin(b / 2), hop = Math.abs(Math.sin(b / 2)); this.stand(w, 0); w.hip.set(s1 * .045, -.035 + hop * .03, 0); w.hipR.set(0, s1 * 10 * D2R, -s1 * 5 * D2R); w.sp.set(0, -s1 * 9 * D2R, s1 * 7 * D2R); w.hd.set(0, s1 * 7 * D2R, -s1 * 9 * D2R); for (const i of [0, 1]) { const sg = i ? -1 : 1, l = w.leg[i], fr = clamp(-s1 * sg, 0, 1); l.p.set(sg * (this.st.gap + .02), this.ankle + fr * .05, fr * .05); l.pit = fr * 26 * D2R; l.yaw = -sg * 5 * D2R; const a = w.arm[i], u = Math.sin(b / 2 + (i ? Math.PI : 0)); a.p.set(.06 + u * .04, -.18 + u * .2, .46); a.e.set(1, -.6, -.1); a.h.set(-.35, .9, .25); a.c = 1.05; a.t = .3; } }
  private gesture(w: Pose, c: string, u: number) {
    const e = sm(u * 3.4) * sm((1 - u) * 3), i = 1, a = w.arm[i];
    if (c === 'Interact') { a.p.lerp(_a.set(-.1, -.2, .74), e); a.e.lerp(_b.set(.7, -1, -.3), e); a.h.lerp(_c.set(-.12, .16, 1), e); a.c += (.2 - a.c) * e; w.sp.x += 4 * D2R * e; w.sp.y += 7 * D2R * e; w.hd.x += 4 * D2R * e; }
    else if (c === 'PickUp_Table' || c === 'Chest_Open') { const low = c === 'Chest_Open' ? .16 : 0; for (const j of [0, 1]) { const m = w.arm[j]; m.p.lerp(_a.set(-.1, -.4 - low, .62), e); m.e.lerp(_b.set(.8, -.8, -.3), e); m.h.lerp(_c.set(-.3, -.15, .95), e); m.t += (.8 - m.t) * e; } w.sp.x += (9 + low * 60) * D2R * e; w.hd.x += 10 * D2R * e; w.hip.z -= .02 * e; }
    else if (c === 'Consume') { const q = sm(u * 3) * sm((1 - u) * 3.4); this.reachHead(a, i, q, .045, -.165, .125); a.h.lerp(_c.set(-.5, .85, -.12), q); a.c += (.75 - a.c) * q; w.hd.x += (4 + Math.sin(u * 26) * 1.5) * D2R * q; }
    else if (c === 'Yes') { w.hd.x += (1 - Math.cos(u * Math.PI * 4)) * 7 * D2R; w.sp.x += e * 1.5 * D2R; }
    else if (c === 'Idle_No_Loop') { w.hd.y += Math.sin(u * Math.PI * 5) * 15 * D2R * sm((1 - u) * 3); w.hd.x += 4 * D2R * e; }
    else if (c === 'Wave') { this.reachHead(a, i, e, .2 + Math.sin(u * 30) * .04, .03, .1); a.h.lerp(_c.set(Math.sin(u * 30) * .45, 1, .1), e); a.c += (.1 - a.c) * e; w.hd.z -= 6 * D2R * e; }
    else if (c === 'Bow') { this.arms(this.tmp, 'front', this.t); for (const j of [0, 1]) this.setArm(w, this.tmp, j, sm(u * 5) * sm((1 - u) * 5)); w.sp.x += 26 * D2R * e; w.hipR.x += 12 * D2R * e; w.hip.z -= .05 * e; w.hd.x += 9 * D2R * e; }
    else if (c === 'Cheer') { const h = Math.abs(Math.sin(u * Math.PI * 2)); for (const j of [0, 1]) { const m = w.arm[j]; this.reachHead(m, j, e, .17, .12 + h * .05, .06); m.c += (1.2 - m.c) * e; } w.hip.y += h * .025 * e; for (const l of w.leg) { l.pit = h * 22 * D2R * e; l.p.y = this.ankle + Math.sin(l.pit) * this.foot + h * .008; } }
  }

  // ======================================================== 姿势 → 骨头
  private apply(P: Pose) {
    const b = this.b; for (const k of this.order) { const e = b[k]; e.D.copy(e.par ? b[e.par].D : _id); const loc = () => { if (e.par) e.w.copy(e.p).sub(b[e.par].p).applyQuaternion(b[e.par].D).add(b[e.par].w); }; loc();
      if (k === 'pelvis') { e.w.copy(e.p).add(P.hip); eul(e.D, P.hipR); }
      else if (SP.includes(k)) e.D.multiply(eul(_q, _v.copy(P.sp).multiplyScalar(1 / 3)));
      else if (k === 'neck_01' || k === 'Head') { const a = this.aim; _v.copy(P.hd); if (a) { _v.y += a.yaw; _v.x += a.pit; } e.D.multiply(eul(_q, _v.multiplyScalar(k === 'Head' ? .58 : .42))); }
      else if (k.startsWith('clavicle')) { const i = k.endsWith('r') ? 1 : 0; e.w.y += P.sh[i]; const up = clamp((P.arm[i].p.y + .15) * .5, 0, .35); if (up > 0) e.D.multiply(_q.setFromAxisAngle(Z, (i ? -1 : 1) * up)); }
      else if (/^(upperarm|lowerarm|hand)_/.test(k)) { const i = k.endsWith('r') ? 1 : 0; if (k.startsWith('upperarm')) this.arm(P, i); else { const n = this.sol[i]; e.D.copy(k.startsWith('hand') ? n.h : n.l); loc(); } }
      else if (/^(thigh|calf|foot)_/.test(k)) { const i = k.endsWith('r') ? 1 : 0; if (k.startsWith('thigh')) this.leg(P, i); else { const n = this.lol[i]; e.D.copy(k.startsWith('foot') ? n.h : n.l); loc(); } }
      else if (k.startsWith('ball')) { const l = P.leg[k.endsWith('r') ? 1 : 0]; if (l.pit > .02 && l.pit < 1.6) e.D.multiply(_q.setFromAxisAngle(X, -Math.min(l.pit, .7) * .9)); }
      // 角色坐标 → 骨头自己的局部旋转
      const pq = _q.copy(e.par ? b[e.par].D : _id).multiply(e.pq).invert(); e.o.quaternion.copy(pq).multiply(e.D).multiply(e.q); }
    b.pelvis.o.position.copy(b.pelvis.w).applyMatrix4(this.hipPar);
    for (const f of this.fingers) { const g = this.goal?.[f.s], c0 = P.arm[f.s].c, c = g ? c0 + (g.c - c0) * g.k : c0; const vv = P.arm[f.s].v; f.o.quaternion.copy(_q.setFromAxisAngle(f.ax, c * f.k * (1 - vv) + f.vk * vv)); if (vv > .01 && f.sa) f.o.quaternion.multiply(_q.setFromAxisAngle(f.sx, f.sa * vv)); f.o.quaternion.multiply(f.r); }
  }
  private sol = [0, 1].map(() => ({ l: qt(), h: qt() })); private lol = [0, 1].map(() => ({ l: qt(), h: qt() }));
  private arm(P: Pose, i: number) {
    const s = SIDE[i], sg = i ? -1 : 1, b = this.b, U = b['upperarm_' + s], F = b['lowerarm_' + s], H = b['hand_' + s], M = b['middle_01_' + s], A = P.arm[i], T = b[SP.find(k => k === 'spine_03' && b[k]) ?? 'spine_02'].D; const base = _q3.copy(U.D); // 继承锁骨
    _d.set(A.p.x * sg, A.p.y, A.p.z).applyQuaternion(T).multiplyScalar(this.La); _e.set(A.e.x * sg, A.e.y, A.e.z).applyQuaternion(T); const G = this.goal?.[i], tw = G ? A.t + (G.t - A.t) * G.k : A.t; if (G && G.k > 0) { _d.lerp(_g.copy(G.p).sub(U.w), G.k); _e.lerp(_g.set(G.e.x * sg, G.e.y, G.e.z), G.k); } const r1 = _r1.copy(F.p).sub(U.p), r2 = _r2.copy(H.p).sub(F.p), l1 = r1.length(), l2 = r2.length(); two(l1, l2, _d, _e, _m); aim(U.D, base, r1, _m); const fd = _f.copy(_d).sub(_m); aim(this.sol[i].l, U.D, r2, fd); const ax = _n.copy(fd).normalize(); this.sol[i].l.premultiply(_q.setFromAxisAngle(ax, -sg * tw * .5)); _h.set(A.h.x * sg, A.h.y, A.h.z).applyQuaternion(T).normalize(); if (G && G.k > 0) _h.lerp(_g.set(G.h.x * sg, G.h.y, G.h.z), G.k).normalize(); const r3 = _r3.copy(M ? M.p : H.p).sub(H.p); if (r3.lengthSq() < 1e-8) r3.copy(r2);
    // 手腕最多折 65°
    const dot = clamp(_h.dot(ax), -1, 1), ang = Math.acos(dot); if (ang > 1.13) _h.lerp(ax, 1 - 1.13 / ang).normalize(); aim(this.sol[i].h, this.sol[i].l, r3, _h); this.sol[i].h.premultiply(_q.setFromAxisAngle(_h, -sg * tw * .5));
  }
  private leg(P: Pose, i: number) {
    const s = SIDE[i], sg = i ? -1 : 1, b = this.b, U = b['thigh_' + s], F = b['calf_' + s], H = b['foot_' + s], L = P.leg[i], base = _q3.copy(U.D); _d.copy(L.p).sub(U.w); _e.set(-sg * L.knee * .35, this.lie ? 1 : 0, this.lie ? 0 : 1); const r1 = _r1.copy(F.p).sub(U.p), r2 = _r2.copy(H.p).sub(F.p); two(r1.length(), r2.length(), _d, _e, _m); aim(U.D, base, r1, _m); U.D.premultiply(_q.setFromAxisAngle(_n.copy(_m).normalize(), -L.yaw * .55)); aim(this.lol[i].l, U.D, r2, _f.copy(_d).sub(_m)); this.lol[i].h.setFromAxisAngle(Y, L.yaw).multiply(_q.setFromAxisAngle(X, L.pit)); void H; void this.legX; void this.hold;
  }
}
const _g = v3(), _id = qt(), _q = qt(), _q2 = qt(), _q3 = qt(), _v = v3(), _a = v3(), _b = v3(), _c = v3(), _d = v3(), _e = v3(), _f = v3(), _m = v3(), _n = v3(), _h = v3(), _r1 = v3(), _r2 = v3(), _r3 = v3(), _u = v3(), _w = v3(), _eu = new THREE.Euler();
const eul = (q: THREE.Quaternion, r: THREE.Vector3) => q.setFromEuler(_eu.set(r.x, r.y, r.z, 'YXZ'));
/** out = 把 base 坐标里的 rest 方向 r 转到 to 的世界旋转 */
function aim(out: THREE.Quaternion, base: THREE.Quaternion, r: THREE.Vector3, to: THREE.Vector3) { _u.copy(r).normalize().applyQuaternion(base); _w.copy(to).normalize(); _q2.setFromUnitVectors(_u, _w); const bb = _q4.copy(base); out.copy(_q2).multiply(bb); }
const _q4 = qt();
/** 两节骨头够到 d（会把 d 收进够得着的范围），m = 中间关节的位置，pole = 往哪弯 */
function two(a: number, c: number, d: THREE.Vector3, pole: THREE.Vector3, m: THREE.Vector3) { let l = d.length(); const mx = (a + c) * .9985, mn = Math.abs(a - c) + .02; if (l > mx) { d.multiplyScalar(mx / l); l = mx; } else if (l < mn) { d.multiplyScalar(mn / Math.max(l, 1e-5)); l = mn; } const x = (a * a - c * c + l * l) / (2 * l), y = Math.sqrt(Math.max(0, a * a - x * x)); _u.copy(d).normalize(); m.copy(pole).addScaledVector(_u, -pole.dot(_u)); if (m.lengthSq() < 1e-8) m.set(0, 0, 1); m.normalize().multiplyScalar(y).addScaledVector(_u, x); }
