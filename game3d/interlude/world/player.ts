// 走路和镜头：胶囊推开墙和家具，脚下用射线找地面（楼梯、台阶、坡都能走），弹簧臂镜头跟在身后。
import * as THREE from 'three';
import type { World } from './main';
import { U } from '../gfx/env';

const R = .24, HEAD = 1.55, STEP = .33;
const FEET = [[.13, 0], [-.13, 0], [0, .13], [0, -.13]] as const;
const ARM = [[0, 0], [.16, .1], [-.16, .1], [.16, -.1], [-.16, -.1]] as const;
const FAR = 999, V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const DOWN = new THREE.Vector3(0, -1, 0);
/** 镜头设置，单独存一份。turn 拖动时转多快，dist 离人多远，follow 走路时镜头自己转到身后（默认不转，容易晕） */
export const CAM0 = { turn: 1, dist: 3.1, follow: false }; const CAMKEY = 'shadowlee.interlude.camera'; const lim = THREE.MathUtils.clamp;
export const CAM = { ...CAM0 }; try { const v = JSON.parse(localStorage.getItem(CAMKEY) ?? '{}'); if (v.turn > 0) CAM.turn = lim(+v.turn, .3, 2); if (v.dist > 0) CAM.dist = lim(+v.dist, 1.7, 6.5); CAM.follow = v.follow === true; } catch { /* 存坏了就用默认 */ }
export const saveCam = () => { try { localStorage.setItem(CAMKEY, JSON.stringify(CAM)); } catch { /* 存不了就算了 */ } };
export class Player {
  /** 物理位置；画出来的人在竖直方向上会稍微滞后一点，上下台阶才不会一格一格跳 */ at = new THREE.Vector3(); private vy = 0; private safe = new THREE.Vector3(); ground = true; v = 0; heading = 0; moving = false; running = false; goal: THREE.Vector3 | null = null; private stuck = 0; private stepT = 0;
  yaw = 0; pitch = .3; get dist() { return CAM.dist; } set dist(v: number) { CAM.dist = v; } private cur = 3.1; /** 镜头跟人的高度，比人慢半拍，上下台阶不颠 */ private eye = 0; /** 镜头换目标后从 0 慢慢加到 1：起步不冲 */ private ramp = 1; private last: { pos: THREE.Vector3; look: THREE.Vector3 } | null = null; look = new THREE.Vector3(); private idleLook = 9; private lift = 0; /** 平滑过的背后空间、想抬多高（和等了多久）、收近后稳住的时间、被挡住多久了、自动转向的速度 */ private room = 3.1; private want = 0; private wantT = 0; private back = 0; private hit = 0; private turn = 0; /** 背后顶死了往哪边让 */ private esc = 0; private escV = 0; private snapCam = true; near = false; fov = 46;
  over: { pos: THREE.Vector3; look: THREE.Vector3; fov: number; k: number } | null = null;
  private seg = new THREE.Line3(); private box = new THREE.Box3(); private a = new THREE.Vector3(); private b = new THREE.Vector3(); private ray = new THREE.Ray(); private dir = new THREE.Vector3(); private t = new THREE.Vector3();
  /** 别的会动的东西（路人、公交车）：圆柱，推开玩家 */ pushers: { x: number; y: number; z: number; r: number }[] = [];
  constructor(private w: World) {}

  place(p: THREE.Vector3, ry: number, camYaw = ry + Math.PI) { const o = this.w.dousha.object; this.at.copy(p); const g = this.surface(p.x, p.z, p.y + .6); if (g > p.y - .6) this.at.y = g; this.safe.copy(this.at); this.vy = 0; this.v = 0; this.goal = null; this.ground = true; o.position.copy(this.at); o.rotation.set(0, ry, 0); this.heading = ry; this.w.dousha.settle(); this.yaw = camYaw; this.pitch = .24; this.snap(); }
  /** 镜头直接到位，不要滑过去 */
  snap() { this.snapCam = true; }
  drag(dx: number, dy: number) { this.yaw -= dx * .0052 * CAM.turn; this.pitch = THREE.MathUtils.clamp(this.pitch + dy * .0037 * CAM.turn, -.18, 1.25); this.idleLook = 0; }
  private zoomT = 0; zoom(d: number) { this.dist = THREE.MathUtils.clamp(this.dist + d * .003, 1.7, 6.5); clearTimeout(this.zoomT); this.zoomT = window.setTimeout(saveCam, 400); }

  surface(x: number, z: number, from: number, far = 60) { const b = this.w.A?.bvh; if (!b) return -1e9; this.ray.origin.set(x, from, z); this.ray.direction.copy(DOWN); const h = b.raycastFirst(this.ray, THREE.DoubleSide); return h && h.distance < far ? from - h.distance : -1e9; }
  /** 脚踩得到的高度：中心和四周几个点里最高的那块（不高过一级台阶） */
  private feet(x: number, z: number, y: number) { let g = this.surface(x, z, y + STEP); for (const [a, b] of FEET) g = Math.max(g, this.surface(x + a, z + b, y + STEP)); return g; }
  /** 脚下什么都没有：场景边缘，不让走过去。和落脚用的是同一组点，走得过去的地方就一定踩得住 */
  private void(x: number, z: number, y: number) { return this.feet(x, z, y) < y - 4; }
  /** 把人从墙和家具里水平推出来 */
  private push(p: THREE.Vector3) {
    const bvh = this.w.A?.bvh; if (!bvh) return; const s = this.seg;
    for (let i = 0; i < 4; i++) {
      s.start.set(p.x, p.y + STEP + R * .92, p.z); s.end.set(p.x, p.y + HEAD - R, p.z); this.box.makeEmpty().expandByPoint(s.start).expandByPoint(s.end).expandByScalar(R); let hit = false;
      bvh.shapecast({ intersectsBounds: b => b.intersectsBox(this.box), intersectsTriangle: tri => { const d = tri.closestPointToSegment(s, this.a, this.b); if (d >= R) return false; this.t.copy(this.b).sub(this.a); this.t.y = 0; let l = this.t.length(); if (l < .02) { tri.getNormal(this.t); this.t.y = 0; l = this.t.length(); if (l < .25) return false; } const k = (R - d) / l; s.start.addScaledVector(this.t, k); s.end.addScaledVector(this.t, k); hit = true; return false; } });
      p.x = s.start.x; p.z = s.start.z; if (!hit) break;
    }
    for (const c of this.pushers) { if (Math.abs(c.y - p.y) > 1.2) continue; const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + R; if (d < m && d > 1e-4) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; } }
  }
  move(dt: number) {
    const w = this.w, d = w.dousha, o = d.object; if (w.locked) { this.at.copy(o.position); this.v = 0; this.goal = null; this.moving = false; this.vy = 0; return; }
    let ix = w.ui.stick.x, iz = w.ui.stick.y; const K = w.keys; if (K.has('KeyW') || K.has('ArrowUp')) iz--; if (K.has('KeyS') || K.has('ArrowDown')) iz++; if (K.has('KeyA') || K.has('ArrowLeft')) ix--; if (K.has('KeyD') || K.has('ArrowRight')) ix++;
    const dir = this.dir.set(0, 0, 0); let want = Math.min(1, Math.hypot(ix, iz)); if (want > .12) { this.goal = null; const s = Math.sin(this.yaw), c = Math.cos(this.yaw); dir.set(c * ix + s * iz, 0, -s * ix + c * iz).normalize(); } else if (this.goal) { dir.set(this.goal.x - this.at.x, 0, this.goal.z - this.at.z); want = 1; if (dir.length() < .12 || this.stuck > .45) { this.goal = null; dir.set(0, 0, 0); want = 0; } else dir.normalize(); } else want = 0;
    if (w.busy > 0) want = 0; const carry = !!w.carry; this.running = !carry && (K.has('ShiftLeft') || K.has('ShiftRight') || w.ui.touchRun); const top = carry ? 1.7 : this.running ? 3.5 : 1.75; const tv = want > .12 ? top * Math.max(.55, want) : 0; this.v += (tv - this.v) * (1 - Math.exp(-dt * (tv > this.v ? 9 : 13))); if (this.v < .04) this.v = 0;
    if (want > .12) { const t = Math.atan2(dir.x, dir.z); this.heading += wrap(t - this.heading) * (1 - Math.exp(-dt * 13)); }
    const p = this.at, x0 = p.x, z0 = p.z, n = Math.max(1, Math.ceil(this.v * dt / .12)); for (let i = 0; i < n; i++) { const s = this.v * dt / n, bx = p.x, bz = p.z; if (want > .12) { p.x += dir.x * s; p.z += dir.z * s; } else { p.x += Math.sin(this.heading) * s; p.z += Math.cos(this.heading) * s; } this.push(p); if (this.ground && this.void(p.x, p.z, p.y)) { if (!this.void(p.x, bz, p.y)) p.z = bz; else if (!this.void(bx, p.z, p.y)) p.x = bx; else { p.x = bx; p.z = bz; } } }
    const went = Math.hypot(p.x - x0, p.z - z0); this.stuck = this.goal && went < this.v * dt * .25 ? this.stuck + dt : 0;
    const g = this.feet(p.x, p.z, p.y);
    if (this.ground && g > p.y - .4) p.y = g; else { this.vy = Math.max(-18, this.vy - 18 * dt); p.y += this.vy * dt; this.ground = false; if (p.y <= g) { p.y = g; this.vy = 0; this.ground = true; } }
    // 记住最后站稳的地方；万一脚下还是空的，马上放回去，不往下掉
    if (this.ground) this.safe.copy(p); else if (g < -1e8) { p.copy(this.safe); this.vy = 0; this.ground = true; }
    o.position.x = p.x; o.position.z = p.z; const dy = p.y - o.position.y; o.position.y = Math.abs(dy) > .5 ? p.y : o.position.y + dy * (1 - Math.exp(-dt * 17)); o.rotation.y += wrap(this.heading - o.rotation.y) * (1 - Math.exp(-dt * 16));
    this.moving = this.v > .1; if (w.busy <= 0) { if (this.moving) d.play(carry ? 'Walk_Carry_Loop' : this.v > 2.5 ? 'Jog_Fwd_Loop' : 'Walk_Loop', { fade: .18, speed: carry ? 1.3 : this.v > 2.5 ? 1.12 : 1.2 }); else d.play(carry ? 'Walk_Carry_Loop' : 'Idle_Loop', { fade: .22, speed: carry ? 0 : 1 }); }
    if (this.moving && this.ground) { this.stepT -= dt * this.v; if (this.stepT <= 0) { this.stepT = this.v > 2.5 ? 1.05 : .72; w.foot(this.v > 2.5); } }
  }
  /** 剖面开多大：靠镜头那一侧的墙（四面）和天花板，各自推到哪；cur = 1e3 就是没切 */
  private sec = { x0: -FAR, x1: FAR, z0: -FAR, z1: FAR, y1: FAR, r: 0 }; /** 每面墙最后一次挡住是多久以前、那时候在哪；高家具同理 */ private secT = { x0: 9, x1: 9, z0: 9, z1: 9, y1: 9, r: 9, on: 0 }; private secV = { x0: 0, x1: 0, z0: 0, z1: 0, y1: 0 }; private yS = 0; private cube = Array.from({ length: 6 }, () => new THREE.Color());
  /** 室内：镜头离人的距离不变，不躲墙。挡在中间的墙从镜头那头一路推着切掉，走开了再合上；挡在人前面的高家具只开一个洞 */
  private section(look: THREE.Vector3, c: THREE.Vector3, dt: number, snap: boolean, free: boolean) {
    const A = this.w.A!, b = A.bvh, F = U.uSecF.value as THREE.Vector4, S = this.sec, fy = this.at.y; this.yS = snap || Math.abs(fy - this.yS) > 1.5 ? fy : this.yS + (fy - this.yS) * (1 - Math.exp(-dt * 8)); if (!b) { F.w = 0; return; }
    const cast = (o: THREE.Vector3, to: THREE.Vector3) => { this.ray.origin.copy(o); this.ray.direction.copy(to).sub(o); const L = this.ray.direction.length(); if (L < .02) return null; this.ray.direction.divideScalar(L); let best: THREE.Intersection | null = null; for (const g of [b, A.ceil]) { const h = g?.raycastFirst(this.ray, THREE.DoubleSide); if (h && h.distance > .1 && h.distance < L && (!best || h.distance < best.distance)) best = h; } return best; };
    const T = { x0: -FAR, x1: FAR, z0: -FAR, z1: FAR, y1: FAR }; let rad = 0; const up = look.clone(); up.y += 9; const top = cast(look, up), ceil = top ? Math.max(top.point.y, look.y + .4) : FAR; if (c.y > ceil - .16) T.y1 = ceil + .05;
    if (!free) {
      // 高过门框、高过家具的一条线：碰得到的只有墙。先找正对着的那面，再沿着它找拐角的另一面
      const hy = Math.min(fy + 2.28, ceil - .12), a = V3(look.x, hy, look.z), e = V3(c.x, hy, c.z); for (let i = 0; i < 2; i++) { const h = cast(a, e); if (!h) break; const n = h.face!.normal, dx = e.x - a.x, dz = e.z - a.z; if (Math.abs(n.x) > Math.abs(n.z)) { if (dx < 0) T.x0 = h.point.x; else T.x1 = h.point.x; e.x = h.point.x - Math.sign(dx) * .03; } else { if (dz < 0) T.z0 = h.point.z; else T.z1 = h.point.z; e.z = h.point.z - Math.sign(dz) * .03; } }
      // 剩下还挡在人和镜头中间的：柜子、柱子
      const q = c.clone(); q.x = Math.min(T.x1, Math.max(T.x0, q.x)); q.z = Math.min(T.z1, Math.max(T.z0, q.z)); q.y = Math.min(T.y1, q.y); const k = Math.min(1, Math.hypot(q.x - look.x, q.z - look.z) / Math.max(.01, Math.hypot(c.x - look.x, c.z - look.z))); q.copy(look).lerp(c, k); const sx = -(c.z - look.z), sz = c.x - look.x, sl = Math.hypot(sx, sz) || 1; for (const o of [0, .2, -.2]) { const f = V3(look.x + sx / sl * o, look.y, look.z + sz / sl * o), h = cast(f, V3(q.x + sx / sl * o * .6, q.y, q.z + sz / sl * o * .6)); if (!h || h.distance < .3) continue; if (Math.abs(h.face!.normal.y) > .6 && h.point.y > look.y + .5) T.y1 = Math.min(T.y1, h.point.y + .06); else rad = .62; }
    }
    // 刚走开的那一下先别合：连着路过几道门、几样柜子，不会一开一合
    const H = this.secT; for (const k of ['x0', 'x1', 'z0', 'z1', 'y1'] as const) { if (Math.abs(T[k]) < FAR) { H[k] = 0; this.secV[k] = T[k]; } else if (!free && !snap && (H[k] += dt) < 1.1 && Math.abs(S[k]) < FAR) T[k] = this.secV[k]; }
    if (rad) { H.on += dt; H.r = 0; if (H.on < .07 && !S.r && !snap) rad = 0; } else { H.on = 0; if (!free && !snap && (H.r += dt) < .8 && S.r > .1) rad = .62; }
    // 推过去快、合上慢；没切的那几面停在镜头外面，镜头还在墙外就先不合
    const fast = snap ? 1 : 1 - Math.exp(-dt * 13), slow = snap ? 1 : 1 - Math.exp(-dt * 5); let on = false;
    for (const [k, cc, s] of [['x0', c.x, -1], ['x1', c.x, 1], ['z0', c.z, -1], ['z1', c.z, 1], ['y1', c.y, 1]] as const) {
      const t = T[k], v = S[k], idle = Math.abs(v) >= FAR, out = cc + s * .12;
      if (Math.abs(t) < FAR) { const from = idle ? (snap ? t : out) : v; S[k] = from + (t - from) * fast; if ((t - S[k]) * s > 0) S[k] = t; on = true; }
      else if (!idle) { if ((cc - v) * s < -.04 || snap) S[k] = s * FAR; else { if (!free) { S[k] = v + (out - v) * slow; } on = true; if (Math.abs(S[k] - out) < .03) S[k] = s * FAR; } }
    }
    S.r += (rad - S.r) * (snap ? 1 : 1 - Math.exp(-dt * (rad > S.r ? 12 : 5))); if (S.r < .03 && !rad) S.r = 0; if (S.r) on = true;
    U.uSecA.value.set(S.x0, -FAR, S.z0); U.uSecB.value.set(S.x1, S.y1, S.z1); U.uSecP.value.copy(look); const D = U.uSecD.value.copy(c).sub(look) as THREE.Vector3, L = D.length() || 1; D.divideScalar(L); F.set(this.yS, S.r, L + .3, on ? 1 : 0); A.twoSided(on); if (on) { A.sampleProbe(look, this.cube); const L = U.uSecL.value.set(0, 0, 0) as THREE.Vector3; for (const q of this.cube) { L.x += q.r / 7; L.y += q.g / 7; L.z += q.b / 7; } }
  }
  /** 这个点现在是不是被切掉、看不见了（切掉的墙后面站着的人也别画，鼠标也点不到） */
  cut(p: THREE.Vector3) { const F = U.uSecF.value as THREE.Vector4, S = this.sec; return F.w > 0 && (p.x < S.x0 || p.x > S.x1 || p.z < S.z0 || p.z > S.z1 || p.y > S.y1); }
  /** 不归走路镜头管的时候（牌桌、大屏幕、小游戏）：墙全部合上 */
  whole() { const S = this.sec; S.x0 = S.z0 = -FAR; S.x1 = S.z1 = S.y1 = FAR; S.r = 0; U.uSecF.value.w = 0; this.w.A?.twoSided(false); }
  /** 室外是弹簧臂：背后的空间先平滑过再用；碰到东西收近之后稳住一会儿才慢慢退开，连着路过几样东西不会一进一退；
   *  抬头的角度跟着空间连续变，不在几个固定角度之间跳；一根柱子的边擦过去不算挡住。室内见 section() */
  camera(dt: number) {
    const w = this.w, cam = w.stage.camera, d = w.dousha.object; let pos: THREE.Vector3, look: THREE.Vector3, k: number, fov = this.fov; this.near = false; const inn = !!w.A && !w.A.json.outdoor, snap = this.snapCam; this.ramp = Math.min(1, this.ramp + dt / .5);
    { const n = this.over, o = this.last; if (snap) this.ramp = 1; else if (!n !== !o || n && o && (n.pos.distanceTo(o.pos) > .8 || n.look.distanceTo(o.look) > .8)) this.ramp = 0; if (n) { if (o) { o.pos.copy(n.pos); o.look.copy(n.look); } else this.last = { pos: n.pos.clone(), look: n.look.clone() }; } else this.last = null; }
    const ey = d.position.y + 1.22; this.eye = snap || Math.abs(ey - this.eye) > 1.2 ? ey : this.eye + (ey - this.eye) * (1 - Math.exp(-dt * 7));
    if (this.over) { pos = this.over.pos; look = this.over.look; fov = this.over.fov; k = 1 - Math.exp(-dt * this.over.k); }
    else if (inn) {
      // 室内：固定距离，自己不转、不推近，只听玩家的
      this.idleLook += dt; const D = this.dist * .9, cp = Math.cos(this.pitch); look = this.a.set(d.position.x, this.eye, d.position.z).clone(); pos = look.clone(); pos.x += Math.sin(this.yaw) * cp * D; pos.y += Math.sin(this.pitch) * D; pos.z += Math.cos(this.yaw) * cp * D; const g = this.at.y + .16; if (pos.y < g) pos.y = g; this.cur = D; this.room = D; this.want = this.lift = this.turn = 0; k = 1 - Math.exp(-dt * 16);
    } else {
      look = this.a.set(d.position.x, this.eye, d.position.z).clone(); const rx = new THREE.Vector3(), dir = new THREE.Vector3(); const b = w.A?.bvh, D = this.dist; let wide = false;
      /** 朝这个方向，镜头最远能退到哪；wide 是不是整面挡住（墙），不是一根细的 */
      const arm = (pitch: number, yaw = this.yaw) => {
        const cp = Math.cos(pitch); rx.set(Math.cos(yaw), 0, -Math.sin(yaw)); dir.set(Math.sin(yaw) * cp, Math.sin(pitch), Math.cos(yaw) * cp); let m = D; wide = false; if (!b) return m; let n = 0;
        for (const [u, v] of ARM) { this.ray.origin.copy(look).addScaledVector(rx, u * .3); this.ray.origin.y += v * .3; this.t.copy(look).addScaledVector(dir, D).addScaledVector(rx, u); this.t.y += v; this.ray.direction.copy(this.t).sub(this.ray.origin); const L = this.ray.direction.length(); this.ray.direction.divideScalar(L); let q = D; for (const g of [b, w.A!.ceil]) { const h = g?.raycastFirst(this.ray, THREE.DoubleSide); if (h && h.distance < L) q = Math.min(q, Math.max(.28, h.distance / L * D - .14)); }
          if (q < D) n++; if (!u || q > m - .55) m = Math.min(m, q); }
        wide = n > 3; return m;
      };
      // 默认不自己转；设置里打开了，走着走着才慢慢转到身后，差得不多就不转
      this.idleLook += dt; if (CAM.follow && this.moving && this.idleLook > 1.2 && !this.esc) { const q = wrap(this.heading + Math.PI - this.yaw), a = Math.abs(q); if (a < 2.5 && a > .12) this.turn += (Math.min(.5, .4 * (a - .12)) * Math.sign(q) - this.turn) * Math.min(1, dt * 2.5); else this.turn *= Math.exp(-dt * 6); this.pitch += (.24 - this.pitch) * dt * .5; } else this.turn *= Math.exp(-dt * 8);
      this.yaw += this.turn * dt;
      // 刚传送过来、背后紧贴着墙：先转到旁边空旷的方向
      if (snap && arm(this.pitch) < 1.6) { const y0 = this.yaw; let best = -9, by = y0; for (const o of [0, .45, -.45, .8, -.8, 1.15, -1.15, 1.6, -1.6, 2.2, -2.2, Math.PI]) { const q = Math.min(2.4, arm(this.pitch, y0 + o)) + Math.min(2.4, arm(this.pitch + .5, y0 + o)) * .3 - Math.abs(o) * .45; if (q > best + .04) { best = q; by = y0 + o; } } this.yaw = by; }
      const ease = (r: number) => snap ? 1 : 1 - Math.exp(-dt * r);
      const need = Math.min(1.75, D), m0 = arm(this.pitch); let up = 0; if (m0 < need) { let best = m0; for (let l = .16; l < (CAM.follow ? 1.1 : .7) && this.pitch + l < 1.32; l += .16) { const q = arm(this.pitch + l); if (q > best + .06) { best = q; up = l; } if (best >= need) break; } }
      if (snap) { this.want = up; this.wantT = 0; } else if (up > this.want + .1) { if ((this.wantT += dt) > (this.cur < 1.1 ? .05 : .22)) { this.want = up; this.wantT = 0; } } else if (up < this.want - .1) { if ((this.wantT -= dt) < -2.4) { this.want = up; this.wantT = 0; } } else this.wantT *= .9;
      { const v = (this.want - this.lift) * ease(this.want > this.lift ? 2.6 : 1.1), M = snap ? 9 : dt * .32; this.lift += lim(v, -M, M); }
      // 后背顶着墙、头顶又有柜子，抬头也腾不出地方：认准空的一侧，平稳地让过去，让够了就停
      if (CAM.follow && this.idleLook > .5) { const L = this.pitch + this.want, tight = arm(L) < (this.esc ? 1.35 : 1); if (!tight) this.esc = 0; else if (!this.esc) { let bq = arm(L) + .35; for (const o of [.4, -.4, .8, -.8, 1.2, -1.2, 1.6, -1.6]) { const q = Math.min(1.6, arm(L, this.yaw + o)) - Math.abs(o) * .22; if (q > bq) { bq = q; this.esc = Math.sign(o); } } } } else this.esc = 0;
      this.escV += (this.esc * 1.7 - this.escV) * Math.min(1, dt * 7); this.yaw += this.escV * dt;
      const m = arm(this.pitch + this.lift); this.room += (m0 - this.room) * ease(2); if (snap) this.cur = m; else if (m < this.cur - .02) { this.hit += dt; if (wide || this.hit > .22) this.cur += Math.max((m - this.cur) * ease(wide ? 11 : 7), -dt * 7); this.back = 1; } else { this.hit = 0; if ((this.back -= dt) <= 0 && m > this.cur + .1) this.cur += Math.min((m - this.cur) * ease(1.5), dt * 1.4); }
      pos = look.clone().addScaledVector(dir, this.cur); k = 1 - Math.exp(-dt * 16); this.near = this.cur < .62;
    }
    if (this.ramp < 1) { const q = this.ramp * this.ramp * (3 - 2 * this.ramp); k = 1 - Math.pow(1 - k, q); }
    if (this.snapCam) { k = 1; this.snapCam = false; cam.fov = fov; cam.updateProjectionMatrix(); } cam.position.lerp(pos, k); this.look.lerp(look, k); if (Math.abs(cam.fov - fov) > .01) { cam.fov += (fov - cam.fov) * Math.min(1, k * 1.2); cam.updateProjectionMatrix(); } cam.lookAt(this.look);
    if (inn) this.section(this.over ? V3(d.position.x, d.position.y + 1.22, d.position.z) : this.look, cam.position, dt, snap, !!this.over); else if (U.uSecF.value.w) this.whole();
  }
}
