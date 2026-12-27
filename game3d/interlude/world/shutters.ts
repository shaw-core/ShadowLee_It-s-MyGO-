// 商店街的卷帘门：每家店按自己的钟点开关。转场时直接到位，人在街上就看着它哗啦啦落下来
import * as THREE from 'three';
import type { World } from './main';
import { between } from '../outdoor/clock';
import { DAY } from './texts';
import { synthNoise } from '../../../core/audio';

interface Shop { s: 1 | -1; z: number; w: number; c: number; c2: number; k?: keyof typeof DAY.open; h: [number, number]; n: string }
const L: Shop[] = [
  { s: 1, z: 3.4, w: 3.9, c: 0xb98a62, c2: 0x5a3a2a, k: 'cafe', h: DAY.open.cafe, n: '咖啡店' }, { s: 1, z: -.96, w: 3.7, c: 0x6d8fb6, c2: 0x2f4a68, k: 'record', h: DAY.open.record, n: '唱片店' }, { s: 1, z: -5.42, w: 4.1, c: 0xf2a8b8, c2: 0xd8486c, k: 'goods', h: DAY.open.goods, n: '玩具店' }, { s: 1, z: -9.98, w: 3.9, c: 0x8fae98, c2: 0x3a5a48, h: [10, 21], n: '旧书店' }, { s: 1, z: -14.44, w: 3.9, c: 0x9ad4b4, c2: 0x1f8a55, h: [9, 22], n: '药妆店' },
  { s: -1, z: 3.5, w: 3.7, c: 0xf0b070, c2: 0xc85a1e, k: 'taiyaki', h: DAY.open.taiyaki, n: '鲷鱼烧' }, { s: -1, z: -6.02, w: 3.7, c: 0xd88a78, c2: 0xa82c26, h: [11, 23.5], n: '拉面' }, { s: -1, z: -10.28, w: 3.7, c: 0x9abf9c, c2: 0x3a6a4a, h: [10, 21], n: '杂货店' }, { s: -1, z: -14.54, w: 3.7, c: 0x8cc0b4, c2: 0x2f5a50, h: [9, 20], n: '花店' },
];
const H = 2.52, PX = 96; const css = (c: number) => '#' + c.toString(16).padStart(6, '0'), hm = (h: number) => `${Math.floor(h)}:${h % 1 ? '30' : '00'}`;
/** 帘面：一条条横棱，中间一道店里的颜色，下半截刷着店名和钟点 */
function paint(q: Shop) {
  const c = document.createElement('canvas'), W = c.width = Math.round(q.w * PX), h = c.height = Math.round(H * PX), g = c.getContext('2d')!; g.fillStyle = css(q.c); g.fillRect(0, 0, W, h); g.fillStyle = css(q.c2); g.beginPath(); g.moveTo(0, h * .7); g.lineTo(W, h * .42); g.lineTo(W, h * .8); g.lineTo(0, h * 1.0); g.fill(); g.fillStyle = '#fff4e2'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.translate(W / 2, h * .5); g.font = "900 58px 'Klee One',system-ui"; g.lineWidth = 12; g.strokeStyle = css(q.c2); g.lineJoin = 'round'; g.strokeText(q.n, 0, -14); g.fillText(q.n, 0, -14); g.font = '900 26px system-ui'; g.lineWidth = 9; const t = `${hm(q.h[0])} – ${hm(q.h[1])}`; g.strokeText(t, 0, 36); g.fillText(t, 0, 36); g.restore();
  const R = 9; for (let y = 0; y < h - 18; y += R) { const gr = g.createLinearGradient(0, y, 0, y + R); gr.addColorStop(0, 'rgba(255,255,255,.2)'); gr.addColorStop(.55, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(20,14,34,.42)'); g.fillStyle = gr; g.fillRect(0, y, W, R); } const b = g.createLinearGradient(0, h - 18, 0, h); b.addColorStop(0, '#e6e2da'); b.addColorStop(1, '#7d7a80'); g.fillStyle = b; g.fillRect(0, h - 18, W, 18); g.fillStyle = 'rgba(28,21,48,.75)'; g.fillRect(W / 2 - 26, h - 13, 52, 7);
  // 两边压在导轨底下，暗一点
  for (const s of [0, 1]) { const e = g.createLinearGradient(s ? W : 0, 0, s ? W - 26 : 26, 0); e.addColorStop(0, 'rgba(20,14,34,.5)'); e.addColorStop(1, 'rgba(20,14,34,0)'); g.fillStyle = e; g.fillRect(s ? W - 26 : 0, 0, 26, h); }
  const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4; return x;
}
export function setupShutters(w: World) {
  const A = 'shotengai'; let S: { q: Shop; m: THREE.Mesh; k: number; t: THREE.Texture }[] = [], litT = 0, rat = 0; const cube = Array.from({ length: 6 }, () => new THREE.Color()), p = new THREE.Vector3(); const shut = (q: Shop) => !between(q.h[0], q.h[1]);
  const put = (x: (typeof S)[number]) => { x.m.visible = x.k > .01; x.m.scale.y = Math.max(.01, x.k); x.t.repeat.y = Math.max(.01, x.k); };
  const light = () => { for (const { q, m } of S) { p.set(q.s * 2.2, 1.4, q.z); w.A!.sampleProbe(p, cube); const c = (m.material as THREE.MeshBasicMaterial).color.setRGB(0, 0, 0); const f = q.s > 0 ? 1 : 0; cube.forEach((k, i) => { const u = i === f ? .4 : i === 2 ? .2 : .1; c.r += k.r * u; c.g += k.g * u; c.b += k.b * u; }); } };
  w.onEnter(id => { if (id !== A) { for (const x of S) { x.t.dispose(); (x.m.material as THREE.Material).dispose(); x.m.geometry.dispose(); x.m.removeFromParent(); } S = []; return; }
    S = L.map(q => { const t = paint(q), g = new THREE.PlaneGeometry(q.w, H); g.translate(0, -H / 2, 0); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t })); m.position.set(q.s * 2.885, H + .02, q.z); m.rotation.y = -q.s * Math.PI / 2; w.A!.root.add(m); const x = { q, m, k: shut(q) ? 1 : 0, t }; put(x); return x; }); light(); });
  w.time.on(t => { if (t.hidden) { for (const x of S) { x.k = shut(x.q) ? 1 : 0; put(x); } if (S.length) light(); } });
  w.tick(A, dt => { if ((litT -= dt) < 0) { litT = .5; light(); } let run = 9; for (const x of S) { const to = shut(x.q) ? 1 : 0; if (x.k === to) continue; x.k = to > x.k ? Math.min(1, x.k + dt / 2.6) : Math.max(0, x.k - dt / 2.6); put(x); run = Math.min(run, Math.hypot(w.me.x - x.m.position.x, w.me.z - x.m.position.z)); } if (run < 9 && (rat -= dt) < 0) { rat = .085; synthNoise(.05, .05 * (1 - run / 9), 1500 + Math.random() * 900, 1.6); } });
}
