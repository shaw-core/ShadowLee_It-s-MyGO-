// 街上的小动物们：站着的会呼吸、东张西望、有人走近会转过来；走路的沿着路线来回走，迈步一颠一颠，不会穿过玩家。
import * as THREE from 'three';
import type { World } from './main';
import type { AreaScene } from '../gfx/env';
import { between, clock, dayRand, late } from '../outdoor/clock';

/** 街上有多少人出来：早上七成，白天傍晚全在，入夜少一点，深夜只剩一两个夜猫子；祭典晚上全来 */
const crowd = () => clock().w === 'fest' && between(17, .5) ? 1 : late() ? .18 : between(5.5, 9) ? .65 : between(20.5, 23) ? .7 : 1;
/** 会跟着钟点来来去去的地方；店里的店员、上班的不算 */
const OUT = new Set(['town', 'shotengai', 'beach', 'gugu', 'river', 'subway', 'car', 'cafe', 'record', 'arcade']);

interface N { g: THREE.Group; ry: number; x: number; y: number; z: number; ph: number; walk?: [number, number][]; i: number; v: number; turn: number; look: number; /** 圆滚滚的粉丝团子：蹦着走，落地会压扁一下 */ blob: boolean; push: { x: number; y: number; z: number; r: number }; veil?: number }
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export class Npcs {
  list: N[] = []; /** 暂时不归这里管的（上台演出的乐队、坐着的客人） */ held = new Set<string>();
  private area = '';
  constructor(private w: World) {}
  /** 按钟点决定谁在：转场盖着时直接换，没盖着就等人在画面外再换 */
  hours(cut = false) { if (!OUT.has(this.area)) return; const k = crowd(); for (const n of this.list) { if (!/^(npc|sq)\d/.test(n.g.name) || this.held.has(n.g.name)) continue; const on = dayRand(this.area + n.g.name + (late() ? 'late' : '')) < k; if (n.g.visible === on) continue; if (!cut) { const p = this.w.project(n.g.position); if (p && p.x > -.1 && p.x < 1.1 && p.y > -.2 && p.y < 1.2 && n.g.position.distanceTo(this.w.me) < 26) continue; } n.g.visible = on; } }
  private hourT = 0;
  setArea(a: AreaScene) {
    this.area = a.json.id; this.list = []; this.held.clear(); this.w.player.pushers = []; let k = 0;
    for (const [n, g] of Object.entries(a.dyn)) { const d = g.userData; if (!d.npc) continue; const push = { x: d.at[0], y: d.at[1], z: d.at[2], r: .26 }; this.list.push({ g: g as THREE.Group, ry: d.ry * Math.PI / 180, x: d.at[0], y: d.at[1], z: d.at[2], ph: ++k * 1.7, walk: d.walk, i: 0, v: 0, turn: d.ry * Math.PI / 180, look: 0, blob: d.npc === 2, push }); g.position.set(d.at[0], d.at[1], d.at[2]); g.userData.name = n; if (d.walk) { const N = this.list[this.list.length - 1]; N.i = 1; N.x = d.walk[0][0]; N.z = d.walk[0][1]; if (d.walk.length === 2) { const t = (k * .37) % 1; N.x += (d.walk[1][0] - N.x) * t; N.z += (d.walk[1][1] - N.z) * t; } } }
    this.hours(true);
  }
  tick(dt: number) {
    if ((this.hourT -= dt) < 0) { this.hourT = 2.5; this.hours(); }
    const me = this.w.me, t = this.w.t, P = this.w.player.pushers; P.length = 0;
    for (const n of this.list) {
      if (!n.g.visible) continue; if (this.held.has(n.g.name)) continue; const dx = me.x - n.x, dz = me.z - n.z, d = Math.hypot(dx, dz), same = Math.abs(me.y - n.y) < 1;
      if (n.walk) {
        const q = n.walk[n.i], ax = q[0] - n.x, az = q[1] - n.z, L = Math.hypot(ax, az); let go = 1; if (same && d < 1.1 && (dx * ax + dz * az) / (d * L + 1e-3) > .2) go = 0; for (const o of this.list) if (o !== n && o.walk && go) { const ex = o.x - n.x, ez = o.z - n.z, e = Math.hypot(ex, ez); if (e < .8 && (ex * ax + ez * az) / (e * L + 1e-3) > .5) go = o.ph < n.ph ? .15 : 1; }
        n.v += (go * (.62 + (n.ph % 1) * .25) - n.v) * Math.min(1, dt * 5); if (L < .15) n.i = (n.i + 1) % n.walk.length; else { n.x += ax / L * n.v * dt; n.z += az / L * n.v * dt; } const want = go ? Math.atan2(ax, az) : Math.atan2(dx, dz); n.turn += wrap(want - n.turn) * Math.min(1, dt * 5); const s = n.v * 9.5; n.ph += dt * s; if (n.blob) { const m = Math.min(1, n.v * 2), h = Math.abs(Math.sin(n.ph * .62)), q = (.07 - Math.max(0, .35 - h) * .5) * m; n.g.position.set(n.x, n.y + h * .13 * m, n.z); n.g.rotation.set(0, n.turn, 0); n.g.scale.set(1 - q * .6, 1 + q, 1 - q * .6); } else { n.g.position.set(n.x, n.y + Math.abs(Math.sin(n.ph)) * .035 * Math.min(1, n.v * 2), n.z); n.g.rotation.set(0, n.turn, Math.sin(n.ph) * .05 * Math.min(1, n.v * 2)); n.g.scale.set(1, 1 - Math.abs(Math.cos(n.ph)) * .02, 1); }
      } else {
        const near = same && d < 2; const want = near ? n.ry + THREE.MathUtils.clamp(wrap(Math.atan2(dx, dz) - n.ry), -1.1, 1.1) : n.ry + Math.sin(t * .35 + n.ph * 3) * .16; n.turn += wrap(want - n.turn) * Math.min(1, dt * 3.4); if (near && n.look <= 0) { n.look = 7; this.w.tween(n.blob ? .42 : .32, k => { n.g.position.y = n.y + Math.sin(k * Math.PI) * (n.blob ? .14 : .06); }); } if (!near) n.look -= dt;
        n.g.rotation.y = n.turn; n.g.rotation.z = Math.sin(t * 1.1 + n.ph) * .012; const b = Math.sin(t * 2.1 + n.ph * 2) * (n.blob ? .028 : .011); n.g.scale.set(1 - b * .5, 1 + b, 1 - b * .5);
      }
      // 坐下、拍照这类固定镜头：走到镜头和豆沙中间的团子先缩起来，不挡脸
      let hide = false; const ov = this.w.player.over; if (ov && this.w.modal) { const cx = ov.pos.x, cz = ov.pos.z, bx = me.x - cx, bz = me.z - cz, L2 = bx * bx + bz * bz, k = L2 > .5 ? ((n.x - cx) * bx + (n.z - cz) * bz) / L2 : -1; hide = k > -.05 && k < 1 && Math.hypot(cx + bx * k - n.x, cz + bz * k - n.z) < .62 && d > .5 && Math.min(ov.pos.y, me.y + .9) < n.y + 1.7; } n.veil = Math.max(0, Math.min(1, (n.veil ?? 0) + (hide ? dt : -dt) * 5)); if (n.veil > 0) n.g.scale.multiplyScalar(Math.max(.001, 1 - n.veil * n.veil));
      n.push.x = n.x; n.push.z = n.z; n.push.y = n.y; P.push(n.push);
    }
    for (const r of this.w.home?.pushers() ?? []) P.push(r);
  }
}
