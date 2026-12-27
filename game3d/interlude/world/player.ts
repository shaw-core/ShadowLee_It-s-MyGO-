// 走路和镜头：胶囊推开墙和家具，脚下用射线找地面（楼梯、台阶、坡都能走），弹簧臂镜头跟在身后。
import * as THREE from 'three';
import type { World } from './main';
import { U } from '../gfx/env';

const R = .24, HEAD = 1.55, STEP = .33;
const FEET = [[.13, 0], [-.13, 0], [0, .13], [0, -.13]] as const;
const ARM = [[0, 0], [.16, .1], [-.16, .1], [.16, -.1], [-.16, -.1]] as const;
const RISE = .46, V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const DOWN = new THREE.Vector3(0, -1, 0), UP = new THREE.Vector3(0, 1, 0); /** 往两边看多少 */ const FAN = [.07, .15, .25, .37, .5];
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
  /** 贴得太近时人淡出：1 = 正常，0 = 看不见 */ private fade = 1; /** 背后没地方退了，镜头平着升到头顶后上方，从头上看过去，人不挡住画面 */ private rise = 0; /** 转镜头的手感在这里稍微磨圆一点 */ private sy = 0; private sp = .3; /** 从固定机位回来，还在往人身后飞 */ private fly = false; private flyT = 0;
  /** 不归走路镜头管的时候（牌桌、大屏幕、小游戏）：人照常画 */
  solid() { this.fade = 1; this.w.dousha.light.uFade.value = 1; }
  /** 从 o 朝 d 看，镜头最远能退多远。墙斜着擦过去也留出一点空，不会贴上去 */
  private free(o: THREE.Vector3, d: THREE.Vector3, D: number) {
    this.ray.origin.copy(o); this.ray.direction.copy(d); let m = D; const A = this.w.A!; for (const g of [A.bvh, A.ceil]) { const h = g?.raycastFirst(this.ray, THREE.DoubleSide); if (h && h.distance < D + .6) m = Math.min(m, Math.max(h.distance * .62, h.distance - .15 / Math.max(.25, Math.abs(h.face!.normal.dot(d))))); } return Math.max(.12, m);
  }
  /** 室内镜头：一直留在屋里，不穿墙也不穿柜子，自己从不转头。hard = 现在最远能退到哪；soft = 把两边也看一眼，快要被墙挡住之前就先慢慢靠近，不等撞上了再猛收 */
  private indoor(o: THREE.Vector3, yaw: number, pitch: number, D: number) {
    const d = this.t, aim = (a: number, b = 0) => d.set(Math.sin(yaw + a) * Math.cos(pitch + b), Math.sin(pitch + b), Math.cos(yaw + a) * Math.cos(pitch + b)); const mid = this.free(o, aim(0), D); let hard = D;
    // 正中间挡着的是整面的东西才让；一根柱子、一条椅背，让它从镜头前面过去就好（镜头正好落在它里面的话还是要让）
    if (mid < D) { let n = 0; const s = V3(Math.cos(yaw), 0, -Math.sin(yaw)), p = V3(0, 0, 0); for (const [u, v] of [[.17, 0], [-.17, 0], [0, .13], [0, -.13]]) { p.copy(o).addScaledVector(s, u); p.y += v; if (this.free(p, aim(0), D) < mid + .5) n++; } if (n >= 3 || D - mid < .3) hard = mid; }
    let soft = hard; for (const k of [1, -1]) { let last = mid, la = 0; for (const a of FAN) { const q = this.free(o, aim(a * k), D); if (q < D && last < D) soft = Math.min(soft, Math.max(q, last) + la * 1.9); last = q; la = a; } } for (const a of [.14, .3]) soft = Math.min(soft, this.free(o, aim(0, a), D) + a * 3.2); return { hard, soft };
  }
  /** 屋子有多宽敞：朝一圈看出去的平均距离。小屋子里镜头本来就站近一点，转一圈不会一进一退 */ private ring = new Float32Array(12).fill(9); private ringI = 0; private wide = 9;
  private roomy(o: THREE.Vector3, D: number, dt: number, snap: boolean) {
    for (let i = 0; i < (snap ? 12 : 2); i++) { const a = this.ringI / 12 * Math.PI * 2; this.ring[this.ringI] = Math.min(4, this.free(o, this.t.set(Math.sin(a), 0, Math.cos(a)), 4)); this.ringI = (this.ringI + 1) % 12; }
    let v = 0; for (const x of this.ring) v += Math.min(x, D * 1.25) / 12; this.wide += (v - this.wide) * (snap ? 1 : 1 - Math.exp(-dt * .9)); return lim(this.wide * 1.12, Math.min(D, 1.45), D);
  }
  /** 室外是弹簧臂（室内见 indoor()）：背后的空间先平滑过再用；碰到东西收近之后稳住一会儿才慢慢退开，连着路过几样东西不会一进一退；
   *  抬头的角度跟着空间连续变，不在几个固定角度之间跳；一根柱子的边擦过去不算挡住 */
  camera(dt: number) {
    const w = this.w, cam = w.stage.camera, d = w.dousha.object; let pos: THREE.Vector3, look: THREE.Vector3, k: number, fov = this.fov; this.near = false; const inn = !!w.A && !w.A.json.outdoor, snap = this.snapCam; this.ramp = Math.min(1, this.ramp + dt / .5);
    { const n = this.over, o = this.last; if (snap) this.ramp = 1; else if (!n !== !o || n && o && (n.pos.distanceTo(o.pos) > .8 || n.look.distanceTo(o.look) > .8)) this.ramp = 0; if (n) { if (o) { o.pos.copy(n.pos); o.look.copy(n.look); } else this.last = { pos: n.pos.clone(), look: n.look.clone() }; } else this.last = null; }
    const ey = d.position.y + 1.22; this.eye = snap || Math.abs(ey - this.eye) > 1.2 ? ey : this.eye + (ey - this.eye) * (1 - Math.exp(-dt * 7));
    if (this.over) { pos = this.over.pos; look = this.over.look; fov = this.over.fov; k = 1 - Math.exp(-dt * this.over.k); this.fly = true; this.flyT = 0;
      // 固定机位要是高过了天花板，顺着视线退回屋里
      if (inn && w.A!.ceil) { const v = this.t.copy(pos).sub(look), L = v.length() || 1; this.ray.origin.copy(look); this.ray.direction.copy(v.divideScalar(L)); const h = w.A!.ceil.raycastFirst(this.ray, THREE.DoubleSide); if (h && h.distance < L + .1 && v.y > .15 && Math.abs(h.face!.normal.y) > .7 && h.point.y > this.at.y + 1.9) { pos = look.clone().addScaledVector(v, Math.max(.4, h.distance - .15)); if (import.meta.env.DEV) (window as any).__ceilcam = ((window as any).__ceilcam ?? 0) + 1; } }
    }
    else if (inn) {
      this.idleLook += dt; const e = snap ? 1 : 1 - Math.exp(-dt * 16); fov = 53; look = this.a.set(d.position.x, this.eye, d.position.z).clone(); this.want = this.lift = this.turn = 0; const D = this.roomy(look, this.dist * .8, dt, snap);
      // 刚换到一个背后就是墙的地方：先转到旁边空旷的方向
      if (snap && this.indoor(look, this.yaw, this.pitch, D).hard < .9) { const y0 = this.yaw; let best = -9; for (const o of [0, .45, -.45, .8, -.8, 1.15, -1.15, 1.6, -1.6, 2.2, -2.2, Math.PI]) { const q = Math.min(2, this.indoor(look, y0 + o, this.pitch, D).soft) - Math.abs(o) * .4; if (q > best + .04) { best = q; this.yaw = y0 + o; } } }
      this.sy = snap ? this.yaw : this.sy + wrap(this.yaw - this.sy) * e; this.sp = snap ? this.pitch : this.sp + (this.pitch - this.sp) * e; if (!this.fly && !snap) { look.x = this.look.x + (look.x - this.look.x) * e; look.z = this.look.z + (look.z - this.look.z) * e; }
      if (snap) this.cur = this.indoor(look, this.sy, this.sp, D).soft; const up = lim((1.25 - this.cur) / .85, 0, 1) * RISE, top = up > 0 ? this.free(look, UP, 1.2) - .12 : 9; this.rise += (Math.max(0, Math.min(up, top)) - this.rise) * (snap ? 1 : 1 - Math.exp(-dt * 7)); look.y += this.rise;
      const { hard, soft } = this.indoor(look, this.sy, this.sp, D); if (snap) this.cur = Math.min(hard, soft); else if (soft < this.cur - .01) { this.cur = Math.min(hard, this.cur + (soft - this.cur) * (1 - Math.exp(-dt * 11))); this.back = 1; } else if ((this.back -= dt) <= 0) this.cur += Math.min((soft - this.cur) * (1 - Math.exp(-dt * 1.5)), dt); this.cur = Math.min(this.cur, hard);
      this.room = this.cur; const cp = Math.cos(this.sp); pos = look.clone(); pos.x += Math.sin(this.sy) * cp * this.cur; pos.y += Math.sin(this.sp) * this.cur; pos.z += Math.cos(this.sy) * cp * this.cur; k = 1 - Math.exp(-dt * 12);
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
    if (snap) { k = 1; this.snapCam = this.fly = false; cam.fov = fov; cam.updateProjectionMatrix(); } else if (inn && !this.over) { if (this.fly && this.ramp >= 1 && (this.flyT += dt) > .5) this.fly = false; k = this.fly ? 1 - (1 - k) * (1 - this.flyT / .5) : 1; }
    cam.position.lerp(pos, k); this.look.lerp(look, k); if (Math.abs(cam.fov - fov) > .01) { cam.fov += (fov - cam.fov) * (snap ? 1 : Math.min(1, (1 - Math.exp(-dt * 12)) * 1.2)); cam.updateProjectionMatrix(); } cam.lookAt(this.look);
    // 离人的身体（从小腿到头顶的一根竖线）太近才淡出
    const c = cam.position, gap = Math.hypot(c.x - d.position.x, c.z - d.position.z, Math.max(0, c.y - d.position.y - 1.42)), f = this.over || !inn ? 1 : lim((gap - .2) / .2, 0, 1); this.fade = snap ? f : this.fade + (f - this.fade) * (1 - Math.exp(-dt * 14)); w.dousha.light.uFade.value = this.fade > .97 ? 1 : this.fade; if (inn) this.near = this.fade < .06;
  }
}
