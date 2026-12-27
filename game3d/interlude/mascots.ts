// ============================================================
// 厕所大战里别家的团子（psplive 各家粉丝形象）和一块长了脸的隔音棉，还有小熊 Boss 头上的小道具。
// 身子和 Kimo熊 是同一个馒头（kimo.ts），靠颜色、花纹、表情区分；和街上的玩偶（tools/studio/mascot.py）是同一套造型。
// 半个身子宽 = 1，脚底在 y = 0，脸朝 +z。
// ============================================================
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { kimoAt as at, kimoPoint as pt, kimoGrid as grid, kimoPatch as patch, kimoFlip as flip, kimoTube as tube, kimoBall as ball, kimoR as kr } from './kimo';
import { pbr, fuse } from './shipmodel';

export type Look = 'pumpkin' | 'jelly' | 'drip' | 'cat' | 'foam';
export type Gear = 'crown' | 'sprout' | 'phones' | 'roll' | 'helmet' | 'glasses' | 'pencil';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), INK = 0x17141c, DZ = .92;
type K = 'gloss' | 'plush' | 'metal' | 'rubber' | 'glow' | 'leather';
const add = (g: THREE.Object3D, q: THREE.BufferGeometry, c: number, k: K = 'plush', p: [number, number, number] = [0, 0, 0], r: [number, number, number] = [0, 0, 0], s: number | [number, number, number] = 1) => { const o = new THREE.Mesh(q, pbr(c, k)); o.position.set(...p); o.rotation.set(...r); if (typeof s === 'number') o.scale.setScalar(s); else o.scale.set(...s); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
const rb = (w: number, h: number, d: number, r = .05) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001));
/** 一圈一圈的身子：y 从 y0 到 y1，可以给每个角度一个起伏 */
const body = (y0 = 0, y1 = 1.58, f: (q: number, y: number) => number = () => 1, nu = 72, nv = 40) => flip(grid((u, v) => { const q = -u * Math.PI * 2, t = y0 + (y1 - y0) * (y1 > 1.5 ? Math.sin(v * Math.PI / 2) ** 1.15 : v), y = Math.min(1.579, Math.max(.0, t)), r = (y < .03 ? .4 + y / .03 * .28 : kr(y)) * f(q, y); return V(Math.sin(q) * (y > 1.57 ? 0 : r), y, Math.cos(q) * (y > 1.57 ? 0 : r) * DZ); }, nu, nv));
/** ω 嘴 */
const omega = (g: THREE.Object3D, y = .95, w = .19, c = INK, r = .026, h = .06) => { for (const s of [-1, 1]) { add(g, tube([[0, y], [.17, y - h * .7], [.5, y - h], [.84, y - h * .7], [1, y - .005]].map(([x, yy]) => at(s * x * w, yy, .02)), r, 16, 8), c, 'gloss'); add(g, ball(at(s * w, y - .005, .02), r), c, 'gloss'); } };
/** 眼睛：bar 竖着的椭圆，flat 眯着的一横 */
const eyes = (g: THREE.Object3D, y: number, x: number, rx: number, ry: number, c = INK, rot = 0) => { for (const s of [-1, 1]) { add(g, flip(patch(s * x, y, rx, ry, s * rot, .05, 28, 5)), c, 'gloss'); add(g, ball(at(s * x - rx * .3, y + ry * .35, .055), Math.min(rx, ry) * .28), 0xffffff, 'glow'); } };
const blush = (g: THREE.Object3D, y: number, x: number, c = 0xffa8b4) => { for (const s of [-1, 1]) add(g, flip(patch(s * x, y, .1, .058, 0, .012, 24, 4)), c); };
/** 贴在正面的一块布（标签、胶带）：x 用弧长，y 用高度 */
const label = (x0: number, x1: number, y0: number, y1: number, off: number) => flip(grid((u, v) => pt(-(x0 + (x1 - x0) * u), y0 + (y1 - y0) * v, off * Math.min(1, 9 * Math.min(u, 1 - u, v, 1 - v) + .02)), 30, 12));

function pumpkin(g: THREE.Group) {
  const pk = body(0, 1.58, (q, y) => 1 - .13 * (1 - Math.abs(Math.cos(q * 4.5))) ** 3 * Math.sin(Math.PI * Math.min(1, y / 1.5)) ** .6, 144); pk.scale(1.04, .93, 1.02); add(g, pk, 0xf58a2a); add(g, tube([V(0, 1.4, 0), V(0, 1.56, .02), V(.05, 1.72, .02), V(.17, 1.84, 0)], .1, 14, 10), 0x4a8a4a); add(g, ball(V(.26, 1.53, .12), .22, [1.5, .22, .8], -.3), 0x5a9e52); add(g, ball(V(-.2, 1.52, .14), .15, [1.4, .24, .8], .35), 0x5a9e52);
  eyes(g, 1.06, .34, .13, .05, 0x7a350c, -.2); add(g, flip(patch(0, .82, .25, .1, 0, .03, 40, 5, a => 1 - (Math.sin(a) < 0 ? .3 * Math.exp(-9 * Math.cos(a) ** 2) : 0))), 0xc2620f); omega(g, .86, .15, 0x7a350c, .02, .05); blush(g, .82, .56, 0xff6a4a);
}
function jelly(g: THREE.Group) {
  const A = new THREE.Color(0x9fd6fa), B = new THREE.Color(0xf9b9d8), q = body(.16, 1.58), P = q.attributes.position, c = new Float32Array(P.count * 3), k = new THREE.Color(); for (let i = 0; i < P.count; i++) { k.copy(A).lerp(B, THREE.MathUtils.smoothstep(P.getY(i), .35, 1.45)); c.set([k.r, k.g, k.b], i * 3); } q.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const jl = new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, roughness: .28, clearcoat: 1, clearcoatRoughness: .12, sheen: .6, sheenColor: new THREE.Color(0xffffff), emissive: 0x4a6a9a, emissiveIntensity: .16, side: THREE.DoubleSide }), m = new THREE.Mesh(q, jl); m.userData.keep = true; g.add(m);
  const hem = grid((u, v) => { const a = u * Math.PI * 2, w = Math.sin(a * 6), r = .945 + .2 * v ** 1.5 + .05 * v * w; return V(Math.sin(a) * r, .34 - v * (.3 - .09 * w), Math.cos(a) * r * DZ); }, 96, 8), hc = new Float32Array(hem.attributes.position.count * 3); for (let i = 0; i < hc.length; i += 3) hc.set([A.r, A.g, A.b], i); hem.setAttribute('color', new THREE.BufferAttribute(hc, 3)); const h = new THREE.Mesh(hem, jl); h.userData.keep = true; g.add(h);
  for (let i = 0; i < 9; i++) { const a = i * Math.PI * 2 / 9; add(g, tube([[-.3, 1.46], [-.2, 1.26], [0, 1.18], [.2, 1.26], [.3, 1.46]].map(([d, y]) => pt(a + d * (1.25 - (y - 1.18) * .4), y, .016)), .036, 18, 8), 0xffffff); }
  for (let i = 0; i < 7; i++) { const a = -.8 + i * 1.03; add(g, ball(pt(a, .5 + (i * 37 % 10) * .06, .01), .035 + (i % 3) * .012), 0xffffff, 'glow'); }
}
function drip(g: THREE.Group) {
  add(g, body(), 0xf6f4ff); add(g, label(-1.2, 1.2, .2, 1.34, .02), 0xbdb4f6); add(g, label(-.78, .78, .24, .86, .05), 0xffffff); add(g, label(-.78, .78, .66, .69, .066), 0xc4c1e0, 'gloss'); add(g, label(-.4, -.36, .26, .66, .066), 0xc4c1e0, 'gloss');
  eyes(g, 1.1, .29, .044, .092); add(g, tube([[-.1, 1.02], [0, .97], [.1, 1.02]].map(([x, y]) => at(x, y, .045)), .022, 14, 8), INK, 'gloss'); add(g, new THREE.TorusGeometry(.14, .05, 12, 32), 0xf6f4ff, 'gloss', [0, 1.74, 0]); add(g, rb(.34, .14, .2, .06), 0xf6f4ff, 'plush', [0, 1.58, 0]);
}
function cat(g: THREE.Group) {
  add(g, body(), 0xcfc8ba); for (const s of [-1, 1]) { const c = new THREE.ConeGeometry(.33, .74, 26); add(g, c, s < 0 ? 0xf7f3ea : 0x6a655e, 'plush', [s * .6, 1.4, -.02], [0, 0, -s * .38], [1, 1, .55]); add(g, new THREE.ConeGeometry(.21, .5, 22), 0xffd2bc, 'plush', [s * .6, 1.4, .1], [0, 0, -s * .38], [1, 1, .5]); }
  eyes(g, 1.02, .33, .115, .062, 0x8a5a1e, -.1); omega(g, .9, .15); blush(g, .83, .55); add(g, ball(at(0, .93, .02), .03, [1.3, .8, .7]), 0xe88a94, 'gloss');
  // 扫帚
  const b = new THREE.Group(); b.position.set(1.08, .05, .34); b.rotation.set(0, 0, -.06); g.add(b); add(b, new THREE.CylinderGeometry(.035, .035, 1.7, 10), 0xc89a5e, 'gloss', [0, .95, 0]); add(b, new THREE.ConeGeometry(.24, .5, 18), 0xe8c87a, 'plush', [0, .1, 0], [0, 0, 0], [1, 1, .5]); add(b, new THREE.TorusGeometry(.1, .03, 8, 20), 0xd84a3a, 'gloss', [0, .32, 0], [Math.PI / 2, 0, 0], [1, .6, 1]);
}
function foam(g: THREE.Group) {
  const C = 0x6f68a8, D = 0x8f88c8; add(g, rb(1.9, 1.7, .5, .14), C, 'rubber', [0, .85, -.05]); const py = new THREE.ConeGeometry(.2, .22, 4); py.rotateY(Math.PI / 4); py.rotateX(Math.PI / 2);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const x = (i - 2.5) * .29, y = .85 + (j - 2.5) * .265; if (Math.abs(x) < .6 && y > .58 && y < 1.3) continue; add(g, py, (i + j) % 2 ? D : 0x7f78b8, 'rubber', [x, y, .3]); }
  add(g, rb(1.24, .78, .12, .1), 0xa9a2e0, 'rubber', [0, .95, .22]); for (const s of [-1, 1]) { add(g, ball(V(s * .3, 1.06, .29), .085, [1, 1.35, .5]), INK, 'gloss'); add(g, ball(V(s * .3 - .025, 1.11, .335), .026), 0xffffff, 'glow'); add(g, ball(V(s * .47, .86, .28), .08, [1.2, .7, .3]), 0xffa8c0); add(g, tube([V(s * .33 - .1, 1.28 + s * .0, .3), V(s * .33 + .1, 1.28 - s * .05, .3)], .02, 6, 8), INK, 'gloss'); }
  for (const s of [-1, 1]) add(g, tube([V(0, .9, .295), V(s * .05, .865, .295), V(s * .11, .9, .295)], .018, 10, 8), INK, 'gloss');
  // 翘起来的一角 + 胶带
  const q = add(g, rb(.62, .5, .1, .04), D, 'rubber', [.78, 1.62, .16], [-.5, .35, -.5]); q.castShadow = true; for (const [x, y, r] of [[-.8, 1.5, .7], [.84, .3, .65]] as const) add(g, rb(.56, .17, .02, .008), 0xf2e2b8, 'gloss', [x, y, .4], [0, 0, r]);
}
/** 一只团子：root 放到场上，head 用来挤压、摇头 */
export function buildMascot(look: Look) { const root = new THREE.Group(), head = new THREE.Group(), b = new THREE.Group(); root.add(head); head.add(b); b.scale.setScalar(2.05); b.position.y = -.72 * 2.05; ({ pumpkin, jelly, drip, cat, foam })[look](b); fuse(b); return { root, head }; }

/** 小熊 Boss 头上的小道具（坐标系：团子的头，R = 1.22，中心在原点） */
export function buildGear(k: Gear, crown: () => THREE.Object3D): THREE.Group {
  const g = new THREE.Group();
  if (k === 'crown') { const c = crown(); c.scale.setScalar(5.4); c.position.set(0, 1.14, 0); g.add(c); }
  if (k === 'sprout') { add(g, tube([V(0, .78, 0), V(.02, 1.0, 0), V(-.02, 1.2, 0)], .045, 10, 8), 0x5aa05a); for (const s of [-1, 1]) add(g, ball(V(s * .2, 1.27, 0), .2, [1.2, .3, .8], s * .5), s < 0 ? 0x7ccf72 : 0x8fdc80); }
  if (k === 'phones') { add(g, tube([V(-1.36, -.1, .06), V(-1.3, .5, .3), V(-.82, .98, .32), V(0, 1.12, .3), V(.82, .98, .32), V(1.3, .5, .3), V(1.36, -.1, .06)], .09, 60, 12), 0x2b2f63, 'gloss'); for (const s of [-1, 1]) { add(g, new THREE.CylinderGeometry(.36, .36, .24, 32), 0xff86b4, 'gloss', [s * 1.34, -.12, .06], [0, 0, Math.PI / 2]); add(g, new THREE.CylinderGeometry(.22, .24, .3, 28), 0xffffff, 'gloss', [s * 1.37, -.12, .06], [0, 0, Math.PI / 2]); } add(g, tube([V(-1.36, -.3, .2), V(-1.2, -.52, .8), V(-.62, -.5, 1.16)], .035, 18, 8), 0x2b2f63, 'gloss'); add(g, ball(V(-.56, -.5, 1.18), .1), 0x2b2f63, 'gloss'); }
  if (k === 'roll') { const q = new THREE.Group(); q.position.set(.05, 1.14, -.04); q.rotation.z = -.12; q.scale.setScalar(1.15); g.add(q); add(q, new THREE.CylinderGeometry(.4, .4, .52, 32), 0xffffff, 'plush'); add(q, new THREE.CylinderGeometry(.15, .15, .54, 20), 0xb98a5e, 'plush'); for (const r of [.24, .32]) add(q, new THREE.TorusGeometry(r, .01, 6, 30), 0xd9d6ea, 'plush', [0, .262, 0], [Math.PI / 2, 0, 0]); add(q, rb(.46, .72, .03, .012), 0xffffff, 'plush', [.0, -.32, .4], [-.12, 0, 0]); }
  if (k === 'helmet') { const h = new THREE.SphereGeometry(.92, 40, 18, 0, Math.PI * 2, 0, Math.PI * .5); add(g, h, 0xffc22e, 'gloss', [0, .42, -.08], [-.1, 0, 0], [1, .8, .95]); add(g, new THREE.CylinderGeometry(1.0, 1.04, .07, 44), 0xffc22e, 'gloss', [0, .42, -.02], [-.1, 0, 0], [1, 1, 1.02]); add(g, rb(.2, .1, 1.5, .05), 0xffd860, 'gloss', [0, 1.1, -.1], [-.1, 0, 0]); add(g, new THREE.CylinderGeometry(.14, .14, .08, 20), 0xffffff, 'glow', [0, .78, .74], [Math.PI / 2 - .5, 0, 0]); }
  if (k === 'pencil') { const q = new THREE.Group(); q.position.set(.86, .5, .28); q.rotation.set(-.5, 0, -.5); g.add(q); add(q, new THREE.CylinderGeometry(.085, .085, 1.1, 6), 0xffc22e, 'gloss'); add(q, new THREE.ConeGeometry(.085, .22, 6), 0xf6dcae, 'plush', [0, .66, 0]); add(q, new THREE.ConeGeometry(.03, .08, 6), INK, 'gloss', [0, .74, 0]); add(q, new THREE.CylinderGeometry(.09, .09, .12, 12), 0xd8dce8, 'metal', [0, -.58, 0]); add(q, new THREE.CylinderGeometry(.085, .085, .14, 12), 0xff8fa8, 'rubber', [0, -.7, 0]); add(g, rb(.9, .06, .66, .02), 0x4f9ae8, 'gloss', [0, 1.04, .05], [.18, .2, .06]); add(g, rb(.86, .1, .62, .01), 0xffffff, 'plush', [.01, 1.1, .04], [.18, .2, .06]); add(g, rb(.9, .05, .66, .02), 0x4f9ae8, 'gloss', [.02, 1.17, .03], [.18, .2, .06]); }
  return fuse(g) as THREE.Group;
}
