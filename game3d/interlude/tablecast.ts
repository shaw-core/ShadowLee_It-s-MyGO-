// 坐在牌桌边的人：左手拿着牌，右手搭在桌沿；摸牌、出牌、敲桌子时真的把手伸过去，身子跟着往前倾。
// 轮到谁大家就看谁，有人伸手就看那只手，剩下的时候偶尔抬眼看看你；出局了就趴在桌上。
// 自己（下标 0）也坐在那儿，低头能看见自己的手，只是头不画。
import * as THREE from 'three';
import type { Actor } from './cast';
import type { ActKind, CardTable } from './cardTable';
import type { TableMood } from './people';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), D2R = Math.PI / 180, ease = (k: number) => 1 - Math.exp(-k), sm = (t: number) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const wob = (t: number, k: number) => Math.sin(t * .73 + k * 2.1) * .5 + Math.sin(t * 1.31 + k * 5.3) * .32 + Math.sin(t * 2.17 + k * 1.7) * .18;
interface Goal { p: THREE.Vector3; h: THREE.Vector3; e: THREE.Vector3; c: number; t: number; k: number }
interface Seat { a: Actor; g: [Goal, Goal]; hold: number; holdK: number; on: number; chin: number; mood: TableMood; reach: { at: THREE.Vector3; t: number; kind: ActKind } | null; out: boolean; outK: number; yaw: number; pit: number; lean: number; glance: number; gt: number; seed: number; springs: Actor['springs']; scale: THREE.Vector3 | null }
const T_OUT = .34, T_STAY = .16, T_BACK = .42;

export class TableCast {
  private s: (Seat | null)[]; private turn = -1; private t = 0; private eyeOn: { at: THREE.Vector3; t: number; k: number } | null = null; private o: THREE.Vector3;
  constructor(actors: (Actor | null)[], private table: CardTable) {
    this.o = table.root.position; const goal = (): Goal => ({ p: V(), h: V(0, 0, 1), e: V(.6, -1, -.2), c: .4, t: 0, k: 0 });
    this.s = actors.map((a, k) => { if (!a) return null; const s: Seat = { a, g: [goal(), goal()], hold: 0, holdK: 0, on: 0, chin: 0, mood: 'idle', reach: null, out: false, outK: 0, yaw: 0, pit: 0, lean: 0, glance: 0, gt: 2 + k, seed: k * 3.7, springs: null, scale: null }; table.lift[k] = a.object.userData.lift || 0; a.motion.goal = s.g; a.motion.extra = p => { p.sp.x += (s.lean * 17 + s.outK * 34 + (k ? 4 : 0)) * D2R; p.hd.x += (s.outK * 26 - s.lean * 7) * D2R; p.hip.z += s.lean * .05; }; return s; });
  }
  /** 第一人称：把自己的头收起来 */
  hideHead(on: boolean) { const s = this.s[0], h = s?.a.headBone; if (!s || !h) return; if (on && !s.scale) { s.scale = h.scale.clone(); s.springs = s.a.springs; s.a.springs = null; h.scale.setScalar(1e-4); } else if (!on && s.scale) { h.scale.copy(s.scale); s.scale = null; s.a.springs = s.springs; s.a.settle(); } }
  act(k: number, kind: ActKind, at: THREE.Vector3) { const s = this.s[k]; if (s && !s.out) s.reach = { at: at.clone().sub(this.o), t: 0, kind }; this.eyeOn = { at: at.clone(), t: 1.1, k }; }
  holding(k: number, n: number) { const s = this.s[k]; if (s) s.hold = n; }
  out(k: number, on: boolean) { const s = this.s[k]; if (s) s.out = on && k > 0; }
  turnTo(k: number) { this.turn = k; }
  mood(k: number, m: TableMood) { const s = this.s[k]; if (s) s.mood = m; }
  private set(s: Seat, i: 0 | 1, p: THREE.Vector3, h: THREE.Vector3, e: THREE.Vector3, c: number, t: number, k: number) { const g = s.g[i]; g.p.lerp(p, k); g.h.lerp(h, k); g.e.lerp(e, k); g.c += (c - g.c) * k; g.t += (t - g.t) * k; }
  update(dt: number) {
    this.t += dt; if (this.eyeOn && (this.eyeOn.t -= dt) <= 0) this.eyeOn = null; const T = this.table, t = this.t;
    this.s.forEach((s, k) => {
      if (!s) return; const a = s.a, w = (lx: number, y: number, lz: number) => a.object.worldToLocal(T.at(k, lx, y, lz).add(this.o)), q = ease(dt * 7), first = s.on === 0; s.on = Math.min(1, s.on + dt * 1.6); s.holdK += ((s.hold ? 1 : 0) - s.holdK) * ease(dt * 6); s.outK += ((s.out ? 1 : 0) - s.outK) * ease(dt * 3); s.chin += ((s.mood === 'think' && !s.reach && k ? 1 : 0) - s.chin) * ease(dt * 4); const br = wob(t * .6, s.seed) * .004, H = s.holdK, C = s.chin * (1 - s.outK), O = s.outK;
      // 左手：拿着牌 / 搭在桌上 / 趴下时垫着
      const L = w(-.165 + br, .038, .61).lerp(k ? w(-.075, .098 + br, .695) : this.fan(a, -.06, -.078), H).lerp(w(.04, .045, .50), O); this.set(s, 0, L, V(-.55, .02, .85).lerp(k ? V(-.18, .9, .42) : V(-.3, .8, .55), H).lerp(V(-1, 0, .25), O), V(.8, -1, -.1), .35 + H * .5, .55 - H * 1.1, first ? 1 : q);
      // 右手：搭在桌上 / 托着下巴 / 伸出去
      const hb = a.headBone ? a.object.worldToLocal(a.headBone.getWorldPosition(V())) : V(0, 1.1, .1), base = w(.17 + br, .038, .60).lerp(V(hb.x - .035, hb.y - .055, hb.z + .115), C).lerp(w(-.05, .05, .52), O), hd = V(-.5, .02, .87).lerp(V(.12, 1, .05), C).lerp(V(-1, .02, .3), O), el = V(.8, -1, -.1).lerp(V(.5, -1, .2), C); let c = .32 + C * .7, tw = .55 - C * .3, lean = 0;
      const r = s.reach; if (r) {
        r.t += dt; const D = T_OUT + T_STAY + T_BACK, u = r.t < T_OUT ? sm(r.t / T_OUT) : r.t < T_OUT + T_STAY ? 1 : 1 - sm((r.t - T_OUT - T_STAY) / T_BACK), tap = r.kind === 'tap' || r.kind === 'stop'; if (r.t >= D) s.reach = null;
        const to = r.at.clone(); { const sx = T.at(k, .15, 0, .80), d = to.clone().sub(sx).setY(0), l = d.length(), mx = k ? .60 : .52; if (l > mx) to.copy(sx).add(d.multiplyScalar(mx / l)).setY(r.at.y); lean = Math.min(1, l / .85) * u * (k ? 1 : .45); }
        to.y = .05 + Math.sin(Math.min(1, r.t / T_OUT) * Math.PI) * .10 * (r.t < T_OUT ? 1 : 0) + (tap && r.t > T_OUT * .7 ? Math.abs(Math.sin((r.t - T_OUT) * 22)) * .025 : 0); const p = a.object.worldToLocal(to.add(this.o)), dir = p.clone().sub(base).setY(0).normalize(); p.addScaledVector(dir, -.10); base.lerp(p, u); hd.lerp(V(-dir.x * .8, -.18, 1).normalize(), u); el.lerp(V(.7, -.5, -.6), u); c += ((tap ? .12 : .5) - c) * u; tw += (.7 - tw) * u; this.set(s, 1, base, hd, el, c, tw, first ? 1 : ease(dt * 22));
      } else this.set(s, 1, k ? base : base.lerp(this.fan(a, .16, -.10), H * .8), hd, el, c, tw, first ? 1 : q);
      s.lean += (lean - s.lean) * ease(dt * 12); for (const g of s.g) g.k = sm(s.on * 2); if (!k) return;
      // 眼睛看哪：有人伸手看手，轮到谁看谁，自己想牌时看手里的牌，偶尔瞟你一眼
      if ((s.gt -= dt) < 0) { s.glance = Math.random() < .55 ? 1 : 0; s.gt = 1.4 + Math.random() * 2.6; }
      const head = T.at(k, 0, .46, .84); let to = V(T.eye.x, T.eye.y, T.eye.z); if (O > .3) to = T.at(k, 0, 0, .3); else if (this.eyeOn && this.eyeOn.k !== k) to = this.eyeOn.at.clone().sub(this.o); else if (s.reach) to = s.reach.at.clone(); else if (this.turn === k && s.mood === 'think' && !s.glance) to = T.at(k, -.05, .12, .55); else if (this.turn > 0 && this.turn !== k && !s.glance) to = T.at(this.turn, 0, .42, .84); else if (s.mood === 'sad') to = T.at(k, .1, 0, .35);
      const f = V().subVectors(to, head).applyAxisAngle(V(0, 1, 0), -a.object.rotation.y), yaw = Math.max(-1.05, Math.min(1.05, Math.atan2(f.x, f.z))), pit = Math.max(-.35, Math.min(.62, Math.atan2(-f.y, Math.hypot(f.x, f.z)))); s.yaw += (yaw - s.yaw) * ease(dt * 4.5); s.pit += (pit * .85 - .05 - s.pit) * ease(dt * 4.5); a.motion.aim = { yaw: s.yaw, pit: s.pit * (1 - O) };
    });
  }
  /** 自己眼前那把牌底下 */
  private fan(a: Actor, x: number, y: number) { const r = this.table.inHand(0, 1); return a.object.worldToLocal(r.p.add(V(x, y, .035)).add(this.o)); }
  dispose() { this.hideHead(false); for (const s of this.s) if (s) { s.a.motion.goal = null; s.a.motion.extra = null; s.a.motion.aim = null; } }
}
