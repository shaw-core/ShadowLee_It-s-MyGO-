// 周边店买回家的大件：霓虹灯、星空投影灯、彩球灯、巨型 Kimo熊、绕着餐桌跑的小火车，还有鱼缸里的小城堡和气泡石。
// 买了就自动摆好；能开能关，开关记在存档里。
import * as THREE from 'three';
import { V, type World } from './main';
import { GOOD } from './texts';
import { loadToys, toy } from './toys';
import { outdoor, saveOutdoor } from '../outdoor/state';
import { synthNoise, synthTone } from '../../../core/audio';

const own = (id: string) => !!outdoor().bag?.[id]; const isOn = (id: string) => !outdoor().off?.includes(id);
const flip = (id: string) => { const o = outdoor(), L = (o.off ??= []), i = L.indexOf(id); if (i >= 0) L.splice(i, 1); else L.push(id); saveOutdoor(); return i >= 0; };

/** 打在墙上、天花板上的光点：从 o 往外射线，碰到哪就在哪贴一个小亮片 */
export class Dots {
  im: THREE.InstancedMesh; mat: THREE.MeshBasicMaterial; dirs: THREE.Vector3[]; private i = 0; private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private ray = new THREE.Ray(); private Z = V(0, 0, 1); private z0 = new THREE.Matrix4().makeScale(0, 0, 0);
  constructor(public w: World, public o: THREE.Vector3, dirs: THREE.Vector3[], private size: (i: number) => number, col: (i: number) => THREE.Color, geo: THREE.BufferGeometry) { this.dirs = dirs; this.mat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }); this.im = new THREE.InstancedMesh(geo, this.mat, dirs.length); this.im.frustumCulled = false; dirs.forEach((_, i) => { this.im.setColorAt(i, col(i)); this.im.setMatrixAt(i, this.z0); }); }
  /** 重算 n 个（yaw 是整盏灯转了多少） */
  step(n: number, yaw: number) { const A = this.w.A!; for (let k = 0; k < n; k++) { const i = this.i = (this.i + 1) % this.dirs.length; this.ray.origin.copy(this.o); this.ray.direction.copy(this.dirs[i]).applyAxisAngle(this.w.stage.scene.up, yaw); let h = A.bvh?.raycastFirst(this.ray, THREE.DoubleSide) ?? null; const c = A.ceil?.raycastFirst(this.ray, THREE.DoubleSide); if (c && (!h || c.distance < h.distance)) h = c; if (!h || h.distance > 14 || !h.face) { this.im.setMatrixAt(i, this.z0); continue; } const N = h.face.normal.clone(); if (N.dot(this.ray.direction) > 0) N.negate(); this.q.setFromUnitVectors(this.Z, N); const s = this.size(i) * (.6 + h.distance * .16); this.m.compose(h.point.clone().addScaledVector(N, .018), this.q, V(s, s, s)); this.im.setMatrixAt(i, this.m); } this.im.instanceMatrix.needsUpdate = true; }
}
export function initGoods(w: World) {
  const TC = V(11.7, 0, -2.3), TR = 1.5, KIMO = V(9.35, 0, -.98), R = Math.random; let root: THREE.Object3D | null = null, sig = ''; const G: Record<string, THREE.Object3D> = {}; let star: Dots | null = null, disco: Dots | null = null, th = 0, tv = 0, spin = 0, squish = 0, bub: { m: THREE.InstancedMesh; p: number[][] } | null = null, puffT = 0;
  const lampAt = V(7.5, 1.36, -2.52), ballAt = V(9.3, 3.7, -2.1);
  /** 从 y0 往下找到第一个看得见的面 */
  const drop = (x: number, z: number, y0: number, up = false) => { const r = new THREE.Raycaster(V(x, y0, z), V(0, up ? 1 : -1, 0), 0, 8); const h = r.intersectObjects(w.A!.statics, false)[0]; return h ? h.point.y : null; };
  async function build() {
    if (w.area !== 'house') return; const has = ['home:neon', 'home:star', 'home:disco', 'home:kimo', 'home:train', 'tank:castle', 'tank:bubble'].filter(own); const s = has.join(); if (root === w.A!.root && s === sig) return; await loadToys(); if (w.area !== 'house') return; for (const k of Object.keys(G)) { G[k].removeFromParent(); delete G[k]; } star = disco = null; bub = null; root = w.A!.root; sig = s; const T = (k: string) => toy(k, () => w.A); const add = (id: string, g: THREE.Object3D) => { G[id] = g; root!.add(g); return g; };
    for (const id of has) {
      if (id === 'home:neon') { const g = add(id, T('neon')); g.position.set(2.9, 2.12, -1.75); g.rotation.y = Math.PI / 2; const h = new THREE.Raycaster(V(4.4, 2.12, -1.75), V(-1, 0, 0), 0, 3).intersectObjects(w.A!.statics, false)[0]; if (h) g.position.x = h.point.x + .004; }
      if (id === 'home:star') { const g = add(id, T('starlamp')); lampAt.y = drop(lampAt.x, lampAt.z, 2.2) ?? 1.36; g.position.copy(lampAt); g.rotation.y = Math.PI / 2; const n = 260, dirs = Array.from({ length: n }, (_, i) => { const y = .02 + .98 * ((i + .5) / n), f = i * 2.39996 + R() * .3, r = Math.sqrt(1 - y * y); return V(Math.sin(f) * r, y, Math.cos(f) * r); }); const c = [0xfff2c0, 0xc8deff, 0xffffff, 0xffd8ec].map(x => new THREE.Color(x)); const sz = Array.from({ length: n }, () => .012 + R() ** 3 * .05); star = new Dots(w, lampAt.clone().add(V(0, .13, 0)), dirs, i => sz[i], i => c[i % 4].clone().multiplyScalar(1.4), starGeo()); star.step(n, 0); const q = new THREE.Group(); q.add(star.im); add('star*', q); }
      if (id === 'home:disco') { const y = drop(ballAt.x, ballAt.z, 2.2, true); const g = add(id, T('disco')); ballAt.y = y ? Math.min(3.9, y - 1.2) : 3.7; g.position.copy(ballAt); if (y) { const L = y - ballAt.y - .2; if (L > 1.5) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.007, .007, L - 1.45, 8), new THREE.MeshLambertMaterial({ color: 0xc8ccd8 })); m.position.y = 1.7 + (L - 1.45) / 2; g.add(m); } } const n = 90, dirs = Array.from({ length: n }, (_, i) => { const yy = 1 - 2 * (i + .5) / n, f = i * 2.39996, r = Math.sqrt(1 - yy * yy); return V(Math.sin(f) * r, yy, Math.cos(f) * r); }); const c = [0xff6ab4, 0x6ad0ff, 0xffd45a, 0x9a7aff, 0x6af0b0].map(x => new THREE.Color(x)); disco = new Dots(w, ballAt.clone(), dirs, () => .075, i => c[i % 5].clone().multiplyScalar(1.1), new THREE.PlaneGeometry(1.2, .9)); const q = new THREE.Group(); q.add(disco.im); add('disco*', q); }
      if (id === 'home:kimo') { const g = add(id, T('bigkimo')); g.position.copy(KIMO); g.rotation.y = Math.PI * 1.08; }
      if (id === 'home:train') { const g = add(id, T('track')); g.position.copy(TC); g.position.y = .004; ['loco', 'wagon0', 'wagon1'].forEach((k, i) => add('t' + i, T(k))); }
      if (id === 'tank:castle') { const g = add(id, T('castle')); g.position.set(7.5, (drop(7.62, -1.3, 1.1) ?? .74) - .006, -1.3); g.rotation.y = Math.PI / 2 - .15; }
      if (id === 'tank:bubble') { const g = add(id, T('bubbler')); g.position.set(7.52, (drop(7.62, -2.3, 1.1) ?? .74) - .004, -2.3); const m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: 0xe8fbff, transparent: true, opacity: .55, depthWrite: false }), 26); m.frustumCulled = false; bub = { m, p: Array.from({ length: 26 }, () => [R() * .02 - .01, R() * .5, R() * .02 - .01, .003 + R() * .006, R() * 6]) }; const q = new THREE.Group(); q.position.copy(g.position); q.add(m); add('bub*', q); }
    }
    lay();
  }
  /** 小火车按弧长排在轨道上 */
  const lay = () => { ['t0', 't1', 't2'].forEach((k, i) => { const g = G[k]; if (!g) return; const a = th - i * (.205 / TR); g.position.set(TC.x + Math.sin(a) * TR, .018, TC.z + Math.cos(a) * TR); g.rotation.y = a + Math.PI / 2; }); };
  w.onEnter(id => { if (id === 'house') void build(); }); const m = new THREE.Matrix4(), dark = () => ({ morning: .2, day: .12, dusk: .4, night: 1, rain: .6, festival: 1 } as Record<string, number>)[outdoor().mode] ?? .6;
  w.tick('house', dt => {
    if (sig === '' && !Object.keys(outdoor().bag ?? {}).some(k => /^(home|tank):/.test(k))) return; if (G['home:kimo']) { w.player.pushers.push({ x: KIMO.x, y: 0, z: KIMO.z, r: .4 }); if (squish > 0) { squish = Math.max(0, squish - dt); const k = Math.sin(squish * 14) * squish * .16; G['home:kimo'].scale.set(1 + k, 1 - k * 1.2, 1 + k); } }
    if (G.t0) { const want = isOn('home:train') ? .55 : 0; tv += (want - tv) * Math.min(1, dt * 1.5); const near = Math.abs(Math.hypot(w.me.x - TC.x, w.me.z - TC.z) - TR) < .32 && Math.abs(Math.atan2(Math.sin(Math.atan2(w.me.x - TC.x, w.me.z - TC.z) - th - .3), Math.cos(Math.atan2(w.me.x - TC.x, w.me.z - TC.z) - th - .3))) < .34 && w.me.y < .6; if (near && tv > .1) { tv *= Math.exp(-dt * 12); if ((puffT -= dt) < 0) { puffT = 2.2; synthTone(980, .12, 'square', .03, 900); synthTone(1230, .12, 'square', .025, 1130); } } if (tv > .01) { th += tv / TR * dt; lay(); } }
    if (star) { const k = isOn('home:star') ? dark() : 0; star.mat.opacity += (k * .95 - star.mat.opacity) * Math.min(1, dt * 2.5); star.im.visible = star.mat.opacity > .01; }
    if (disco) { const on = isOn('home:disco'), k = on ? dark() : 0; disco.mat.opacity += (k * .5 - disco.mat.opacity) * Math.min(1, dt * 2.5); disco.im.visible = disco.mat.opacity > .01; if (on) { spin += dt * .5; G['home:disco'].rotation.y = spin; if (disco.im.visible) disco.step(45, spin); } }
    if (bub) { bub.p.forEach((q, i) => { q[1] += dt * (.1 + q[3] * 9); if (q[1] > .5) { q[1] = 0; q[0] = R() * .02 - .01; } const s = q[3] * (.6 + q[1]); m.makeScale(s, s, s); m.setPosition(q[0] + Math.sin(q[1] * 14 + q[4]) * .012, .03 + q[1], q[2] + Math.cos(q[1] * 11 + q[4]) * .01); bub!.m.setMatrixAt(i, m); }); bub.m.instanceMatrix.needsUpdate = true; }
  });
  let hug = 0; const at = (p: THREE.Vector3, k: string) => () => w.area === 'house' && G[k] ? p : null;
  w.inter('house', at(KIMO, 'home:kimo'), .95, 'panda', () => { w.face(KIMO); w.oneShot('Interact', .9); squish = 1.2; synthNoise(.16, .05, 500, 1); synthTone(330, .12, 'sine', .04, 220); w.card(GOOD.kimo[hug++ % GOOD.kimo.length]); }, () => true, 1.1, '抱一抱');
  w.inter('house', at(V(TC.x - TR, 0, TC.z + .55), 'home:train'), .6, 'play', () => { const on = flip('home:train'); w.reach(); if (on) for (const t of [0, .22]) { synthTone(880, t ? .3 : .14, 'square', .035, undefined, t); synthTone(1108, t ? .3 : .14, 'square', .03, undefined, t); } w.card(on ? GOOD.trainOn : GOOD.trainOff); }, () => true, .5, () => isOn('home:train') ? '停下小火车' : '开动小火车');
  w.inter('house', at(V(8.15, 0, -2.75), 'home:star'), .55, 'star', () => { w.face(lampAt); const on = flip('home:star'); w.reach(); synthTone(on ? 1318 : 660, .08, 'sine', .05); w.card(on ? GOOD.starOn : GOOD.starOff); }, () => true, 1.5, () => isOn('home:star') ? '关掉星空灯' : '打开星空灯');
  w.inter('house', at(V(9.3, 0, -2.45), 'home:disco'), .5, 'light', () => { const on = flip('home:disco'); w.reach(); synthTone(on ? 988 : 494, .08, 'square', .035); w.card(on ? GOOD.discoOn : GOOD.discoOff); }, () => true, 1.7, () => isOn('home:disco') ? '关掉彩球灯' : '打开彩球灯');
  if (import.meta.env.DEV) (window as any).__goods = { G, build, get star() { return star; }, get disco() { return disco; } };
  return { build };
}
/** 四角星的小亮片 */
function starGeo() { const s = new THREE.Shape(); for (let i = 0; i < 8; i++) { const r = i % 2 ? .3 : 1, a = i / 8 * Math.PI * 2; if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(r, 0); } return new THREE.ShapeGeometry(s); }
