// 走路和镜头：胶囊推开墙和家具，脚下用射线找地面（楼梯、台阶、坡都能走），弹簧臂镜头跟在身后。
import * as THREE from 'three';
import type { World } from './main';

const R = .24, HEAD = 1.55, STEP = .33;
const FEET = [[.13, 0], [-.13, 0], [0, .13], [0, -.13]] as const;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const DOWN = new THREE.Vector3(0, -1, 0);
export class Player {
  /** 物理位置；画出来的人在竖直方向上会稍微滞后一点，上下台阶才不会一格一格跳 */ at = new THREE.Vector3(); private vy = 0; private safe = new THREE.Vector3(); ground = true; v = 0; heading = 0; moving = false; running = false; goal: THREE.Vector3 | null = null; private stuck = 0; private stepT = 0;
  yaw = 0; pitch = .3; dist = 3.1; private cur = 3.1; look = new THREE.Vector3(); private idleLook = 9; private lift = 0; private snapCam = true; near = false; fov = 46;
  over: { pos: THREE.Vector3; look: THREE.Vector3; fov: number; k: number } | null = null;
  private seg = new THREE.Line3(); private box = new THREE.Box3(); private a = new THREE.Vector3(); private b = new THREE.Vector3(); private ray = new THREE.Ray(); private dir = new THREE.Vector3(); private t = new THREE.Vector3();
  /** 别的会动的东西（路人、公交车）：圆柱，推开玩家 */ pushers: { x: number; y: number; z: number; r: number }[] = [];
  constructor(private w: World) {}

  place(p: THREE.Vector3, ry: number, camYaw = ry + Math.PI) { const o = this.w.dousha.object; this.at.copy(p); const g = this.surface(p.x, p.z, p.y + .6); if (g > p.y - .6) this.at.y = g; this.safe.copy(this.at); this.vy = 0; this.v = 0; this.goal = null; this.ground = true; o.position.copy(this.at); o.rotation.set(0, ry, 0); this.heading = ry; this.w.dousha.settle(); this.yaw = camYaw; this.pitch = .24; this.cut(); }
  /** 镜头直接到位，不要滑过去 */
  cut() { this.snapCam = true; }
  drag(dx: number, dy: number) { this.yaw -= dx * .006; this.pitch = THREE.MathUtils.clamp(this.pitch + dy * .0042, -.18, 1.25); this.idleLook = 0; }
  zoom(d: number) { this.dist = THREE.MathUtils.clamp(this.dist + d * .003, 1.7, 6.5); }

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
  /** 弹簧臂：几条射线里最短的那条决定距离，镜头不会钻进墙里 */
  camera(dt: number) {
    const w = this.w, cam = w.stage.camera, d = w.dousha.object; let pos: THREE.Vector3, look: THREE.Vector3, k: number, fov = this.fov; this.near = false;
    if (this.over) { pos = this.over.pos; look = this.over.look; fov = this.over.fov; k = 1 - Math.exp(-dt * this.over.k); }
    else {
      this.idleLook += dt; if (this.moving && this.idleLook > 1.2) { const q = wrap(this.heading + Math.PI - this.yaw); if (Math.abs(q) < 2.5) this.yaw += q * dt * (.55 + this.v * .16); this.pitch += (.24 - this.pitch) * dt * .5; }
      look = this.a.set(d.position.x, d.position.y + 1.22, d.position.z).clone(); const rx = new THREE.Vector3(), dir = new THREE.Vector3(); const b = w.A?.bvh;
      const arm = (pitch: number) => {
        const cp = Math.cos(pitch); rx.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw)); dir.set(Math.sin(this.yaw) * cp, Math.sin(pitch), Math.cos(this.yaw) * cp); let m = this.dist; if (!b) return m;
        for (const [u, v] of [[0, 0], [.16, .1], [-.16, .1], [.16, -.1], [-.16, -.1]]) { this.ray.origin.copy(look).addScaledVector(rx, u * .3); this.ray.origin.y += v * .3; this.t.copy(look).addScaledVector(dir, this.dist).addScaledVector(rx, u); this.t.y += v; this.ray.direction.copy(this.t).sub(this.ray.origin); const L = this.ray.direction.length(); this.ray.direction.divideScalar(L); for (const q of [b, w.A!.ceil]) { const h = q?.raycastFirst(this.ray, THREE.DoubleSide); if (h && h.distance < L) m = Math.min(m, Math.max(.28, h.distance / L * this.dist - .14)); } }
        return m;
      };
      // 刚传送过来、背后紧贴着墙：先转到旁边空旷的方向
      if (this.snapCam && arm(this.pitch) < 1.6) { const y0 = this.yaw; let best = -9, by = y0; for (const o of [0, .45, -.45, .8, -.8, 1.15, -1.15, 1.6, -1.6, 2.2, -2.2, Math.PI]) { this.yaw = y0 + o; const q = Math.min(2.4, arm(this.pitch)) + Math.min(2.4, arm(this.pitch + .5)) * .3 - Math.abs(o) * .45; if (q > best + .04) { best = q; by = this.yaw; } } this.yaw = by; }
      // 背后是墙的时候往上抬，从头顶俯看，不怼到背上
      let up = 0, m = arm(this.pitch); if (m < 1.6) { let best = m; for (const l of [.3, .55, .8, 1.02]) { if (this.pitch + l > 1.3) break; const q = arm(this.pitch + l); if (q > best + .12) { best = q; up = l; } if (best > 1.75) break; } }
      this.lift += (up - this.lift) * (this.snapCam ? 1 : 1 - Math.exp(-dt * (up > this.lift ? 9 : 2.6))); m = arm(this.pitch + this.lift);
      this.cur += (m - this.cur) * (this.snapCam ? 1 : 1 - Math.exp(-dt * (m < this.cur ? 22 : 3.6))); pos = look.clone().addScaledVector(dir, this.cur); look.addScaledVector(rx, .0); k = 1 - Math.exp(-dt * 16); this.near = this.cur < .62;
    }
    if (this.snapCam) { k = 1; this.snapCam = false; cam.fov = fov; cam.updateProjectionMatrix(); } cam.position.lerp(pos, k); this.look.lerp(look, k); if (Math.abs(cam.fov - fov) > .01) { cam.fov += (fov - cam.fov) * Math.min(1, k * 1.2); cam.updateProjectionMatrix(); } cam.lookAt(this.look);
  }
}
