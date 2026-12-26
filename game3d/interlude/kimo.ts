// ============================================================
// Kimo熊 的统一造型（和 tools/studio/props.py 里的 kimo() 是同一套比例）：
// 矮胖的馒头身子，靠上的大斜眼圈里一条短眼睛，ω 嘴，脸边一颗蓝星星。是个团子，没有手脚。
// 单位：半个身子宽 = 1，高约 1.58，脚底在 y = 0，脸朝 +z。
// ============================================================
import * as THREE from 'three';

const KP: [number, number][] = [[0, 0], [.4, 0], [.68, .03], [.875, .17], [.985, .42], [1, .7], [.945, .95], [.81, 1.17], [.56, 1.4], [.28, 1.54], [0, 1.58]];
const PROF = new THREE.CatmullRomCurve3(KP.map(p => new THREE.Vector3(p[0], p[1], 0))).getPoints(64).map(p => new THREE.Vector2(Math.max(0, p.x), p.y));
const DZ = .92;
/** 高度 y 处的半径 */
const kr = (y: number) => { let i = PROF.findIndex((p, k) => k > 6 && p.y >= y); if (i < 1) i = PROF.length - 1; const a = PROF[i - 1], b = PROF[i], t = (y - a.y) / Math.max(1e-6, b.y - a.y); return a.x + (b.x - a.x) * Math.max(0, Math.min(1, t)); };
const pt = (q: number, y: number, off = 0) => { const r = kr(y) + off; return new THREE.Vector3(Math.sin(q) * r, y + off * .35 * (y - .6), Math.cos(q) * r * DZ); };
const at = (x: number, y: number, off = 0) => pt(Math.asin(Math.max(-.99, Math.min(.99, x / kr(y)))), y, off);

/** 参数曲面：f(u, v) → 点 */
function grid(f: (u: number, v: number) => THREE.Vector3, nu: number, nv: number) {
  const P: number[] = [], I: number[] = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = f(i / nu, j / nv); P.push(p.x, p.y, p.z); } const w = nu + 1; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * w + i; I.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  // 首尾相接的地方把法线缝上
  const n = g.attributes.normal, d = (a: number, b: number) => Math.abs(P[a * 3] - P[b * 3]) + Math.abs(P[a * 3 + 1] - P[b * 3 + 1]) + Math.abs(P[a * 3 + 2] - P[b * 3 + 2]) < 1e-5; const join = (a: number, b: number) => { const v = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); };
  for (let j = 0; j <= nv; j++) if (d(j * w, j * w + nu)) join(j * w, j * w + nu); for (let i = 0; i <= nu; i++) if (d(i, nv * w + i)) join(i, nv * w + i); return g;
}
/** 贴在身体表面、鼓鼓的一小块（眼圈、腮红、星星） */
function patch(x: number, y: number, rx: number, ry: number, rot = 0, h = .03, na = 34, nb = 6, shape?: (a: number) => number) {
  const q0 = Math.asin(Math.max(-.98, Math.min(.98, x / kr(y)))), r0 = kr(y), c = Math.cos(rot), s = Math.sin(rot);
  return grid((u, v) => { const a = u * Math.PI * 2, k = v * (shape ? shape(a) : 1), X = Math.cos(a) * rx * k, Y = Math.sin(a) * ry * k; return pt(q0 + (X * c - Y * s) / r0, y + X * s + Y * c, h * (1 - v ** 5 * 1.25)); }, na, nb).applyMatrix4(new THREE.Matrix4());
}
const star = (a: number) => { const k = (((a - Math.PI / 2) / (Math.PI * .4)) % 1 + 1) % 1; return .56 + .44 * Math.abs(k * 2 - 1) ** 1.25; };
const tube = (p: THREE.Vector3[], r: number, n = 18, m = 8) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), n, r, m);
const ball = (p: THREE.Vector3, r: number, sc: [number, number, number] = [1, 1, 1], rz = 0, rx = 0, a = 24) => new THREE.SphereGeometry(r, a, Math.round(a * .7)).applyMatrix4(new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz)), new THREE.Vector3(...sc)));

export type KimoPart = { g: THREE.BufferGeometry; c: number; k: 'plush' | 'gloss' | 'glow' };
export const KIMO = { white: 0xfdfbf6, dark: 0x45424e, ink: 0x0e0c13, star: 0x54b4f4, pink: 0xffb2bf };
/** 三角面朝外（patch 的绕向和角度方向有关，统一翻到外面） */
const flip = (g: THREE.BufferGeometry) => { const ix = g.index!; for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, a); } const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); return g; };
/** 身子和脸。dark 眼圈和耳朵的颜色；eyes=false 不画眼睛（戴墨镜的时候） */
export function kimoFace(o: { star?: boolean; eyes?: boolean; seg?: number } = {}): KimoPart[] {
  const L: KimoPart[] = [], A = (g: THREE.BufferGeometry, c: number, k: KimoPart['k'] = 'plush') => L.push({ g, c, k }), sg = o.seg ?? 48; const body = new THREE.LatheGeometry(PROF.filter((_, i) => sg > 30 || i % 2 === 0), sg); body.scale(1, 1, DZ); A(body, KIMO.white);
  for (const s of [-1, 1]) {
    A(ball(new THREE.Vector3(s * .74, 1.33, -.12), .285, [1, 1, .62], -s * .35), KIMO.dark); A(flip(patch(s * .385, 1.115, .285, .222, s * -.35, .028)), KIMO.dark);
    if (o.eyes !== false) { const e = [-1, -.5, 0, .5, 1].map(t => at(s * (.345 + t * .1), 1.095 + t * .006 - t * t * .012, .05)); A(tube(e, .043, 14, 10), KIMO.ink, 'gloss'); A(ball(e[0], .043, [1, 1, 1], 0, 0, 10), KIMO.ink, 'gloss'); A(ball(e[4], .043, [1, 1, 1], 0, 0, 10), KIMO.ink, 'gloss'); A(ball(at(s * .3, 1.118, .09), .02, [1, 1, 1], 0, 0, 10), 0xffffff, 'glow'); }
    A(tube([[0, .985], [.03, .945], [.095, .922], [.16, .94], [.188, .98]].map(([x, y]) => at(s * x, y, .022)), .024, 16, 8), KIMO.ink, 'gloss'); A(ball(at(s * .188, .98, .022), .024, [1, 1, 1], 0, 0, 8), KIMO.ink, 'gloss');
    A(flip(patch(s * .5, .845, .1, .056, 0, .012, 24, 4)), KIMO.pink);
  }
  if (o.star) A(flip(patch(.735, .87, .15, .15, -.17, .04, 60, 6, star)), KIMO.star); return L;
}
export { pt as kimoPoint, at as kimoAt, grid as kimoGrid, patch as kimoPatch, flip as kimoFlip, tube as kimoTube, ball as kimoBall, kr as kimoR };
