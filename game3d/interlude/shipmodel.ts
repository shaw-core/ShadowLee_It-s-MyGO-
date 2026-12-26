// ============================================================
// 厕所大战里的模型：豆沙船、Kimo熊、捣乱的小熊。
// 全部是圆润的 PBR 小模型（清漆外壳 / 毛绒 / 金属），靠环境反射和三盏灯出质感，不描边。
// ============================================================
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { canvasTex, makeCrown } from './props';

const cache = new Map<string, THREE.Material>();
type Kind = 'gloss' | 'plush' | 'metal' | 'rubber' | 'glow' | 'leather';
/** 材质：gloss 清漆外壳，plush 毛绒，metal 金属，leather 皮面，glow 发光 */
export function pbr(c: number, k: Kind = 'gloss', em = 1.6): THREE.Material {
  const key = c + k + em; const had = cache.get(key); if (had) return had; let m: THREE.Material;
  if (k === 'glow') m = new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(em), toneMapped: false });
  else if (k === 'gloss') m = new THREE.MeshPhysicalMaterial({ color: c, roughness: .34, metalness: 0, clearcoat: 1, clearcoatRoughness: .08 });
  else if (k === 'plush') m = new THREE.MeshPhysicalMaterial({ color: c, roughness: .95, sheen: 1, sheenRoughness: .45, sheenColor: new THREE.Color(c).lerp(new THREE.Color(0xffffff), .5).multiplyScalar(.6) });
  else if (k === 'metal') m = new THREE.MeshStandardMaterial({ color: c, roughness: .24, metalness: .95 });
  else if (k === 'leather') m = new THREE.MeshPhysicalMaterial({ color: c, roughness: .5, clearcoat: .35, clearcoatRoughness: .4 });
  else m = new THREE.MeshStandardMaterial({ color: c, roughness: .78 });
  cache.set(key, m); return m;
}
type XYZ = [number, number, number];
const put = (p: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, at: XYZ = [0, 0, 0], rot: XYZ = [0, 0, 0], sc: XYZ | number = 1) => { const o = new THREE.Mesh(g, m); o.position.set(...at); o.rotation.set(...rot); if (typeof sc === 'number') o.scale.setScalar(sc); else o.scale.set(...sc); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
const rb = (w: number, h: number, d: number, r = .05, s = 4) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001));
const lathe = (p: [number, number][], s = 48) => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(q[0], q[1])), s);
const curve = (pts: XYZ[], r: number, closed = false, seg = 80, rs = 10) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), closed), seg, r, rs, closed);

/** 沿 z 一站一站放样：w 半宽，t 上沿，b 下沿，n 方圆程度 */
function loft(st: { z: number; w: number; t: number; b: number; n?: number }[], seg = 44, sub = 6) {
  const P: number[] = [], I: number[] = [], S: typeof st = []; const cr = (a: number, b: number, c: number, d: number, t: number) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i < st.length - 1; i++) { const q = [st[Math.max(0, i - 1)], st[i], st[i + 1], st[Math.min(st.length - 1, i + 2)]]; for (let k = 0; k < sub; k++) { const t = k / sub, f = (g: (s: typeof st[0]) => number) => cr(g(q[0]), g(q[1]), g(q[2]), g(q[3]), t); S.push({ z: f(s => s.z), w: Math.max(.002, f(s => s.w)), t: f(s => s.t), b: f(s => s.b), n: f(s => s.n ?? 2) }); } } S.push(st[st.length - 1]);
  S.forEach(s => { const e = 2 / (s.n ?? 2), cy = (s.t + s.b) / 2, h = (s.t - s.b) / 2; for (let j = 0; j <= seg; j++) { const a = j / seg * Math.PI * 2, c = Math.cos(a), q = Math.sin(a); P.push(Math.sign(c) * Math.abs(c) ** e * s.w, cy + Math.sign(q) * Math.abs(q) ** e * h, s.z); } });
  for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  const n = g.attributes.normal; for (let i = 0; i < S.length; i++) { const a = i * (seg + 1), b = a + seg, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); } return g;
}
/** 贴在椭球表面的一小片（眼圈、腮红、星星底） */
function patch(R: XYZ, yaw: number, pitch: number, rx: number, ry: number, roll: number, lift = 1.012, shape?: (a: number) => number) {
  const f = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)), r = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)), u = new THREE.Vector3().crossVectors(f, r), P: number[] = [], N: number[] = [], I: number[] = [], A = 36, B = 7, c = Math.cos(roll), s = Math.sin(roll);
  for (let i = 0; i <= B; i++) for (let j = 0; j < A; j++) { const a = j / A * Math.PI * 2, k = i / B * (shape ? shape(a) : 1), x0 = Math.cos(a) * rx * k, y0 = Math.sin(a) * ry * k, x = x0 * c - y0 * s, y = x0 * s + y0 * c, d = f.clone().addScaledVector(r, x).addScaledVector(u, y).normalize(), h = lift - (i === B ? .03 : 0) + .02 * (1 - (i / B) ** 2); P.push(d.x * R[0] * h, d.y * R[1] * h, d.z * R[2] * h); const n = new THREE.Vector3(d.x / R[0], d.y / R[1], d.z / R[2]).normalize(); N.push(n.x, n.y, n.z); }
  for (let i = 0; i < B; i++) for (let j = 0; j < A; j++) { const a = i * A + j, b = i * A + (j + 1) % A, e = a + A, g = b + A; I.push(a, e, b, b, e, g); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
const starR = (a: number) => { const k = ((a + Math.PI * 2 - Math.PI / 2) / (Math.PI * 2 / 5)) % 1, t = Math.abs(k - .5) * 2; return .48 + .52 * t ** 1.3; };

/** 同一组里材质相同的零件并成一个网格（省 draw call）。带贴图的、标了 keep 的不动 */
export function fuse(g: THREE.Object3D) {
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), by = new Map<THREE.Material, THREE.BufferGeometry[]>(), out: THREE.Mesh[] = [];
  g.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh || m.userData.keep || !m.visible) return; const mt = m.material as THREE.MeshBasicMaterial; if (Array.isArray(m.material) || mt.map || (mt as unknown as THREE.ShaderMaterial).isShaderMaterial) return; for (let p = m.parent; p && p !== g; p = p.parent) if (p.userData.keep) return; const q = m.geometry.clone(); for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k); if (!q.index) q.setIndex(Array.from({ length: q.attributes.position.count }, (_, i) => i)); q.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)); if (new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld).determinant() < 0) { const ix = q.index!; for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, a); } } (by.get(mt) ?? by.set(mt, []).get(mt)!).push(q); out.push(m); });
  out.forEach(m => m.removeFromParent()); by.forEach((l, mt) => { const q = mergeGeometries(l); if (!q) return; const m = new THREE.Mesh(q, mt); m.castShadow = m.receiveShadow = !(mt as THREE.MeshBasicMaterial).isMeshBasicMaterial; g.add(m); }); return g;
}

/** 小熊的头：r = 半径。朝 +z */
export function kumaHead(r: number, o: { glasses?: boolean; star?: boolean; blush?: boolean } = {}) {
  const g = new THREE.Group(), R: XYZ = [r, r * .9, r * .86], W = pbr(0xfbf8ff, 'plush'), K = pbr(0x24202e, 'plush'), E = pbr(0x120e18, 'gloss');
  put(g, new THREE.SphereGeometry(1, 40, 28), W, [0, 0, 0], [0, 0, 0], R); put(g, new THREE.SphereGeometry(r * .36, 24, 16), W, [0, -r * .3, r * .62], [0, 0, 0], [1.25, .82, .7]);
  for (const s of [-1, 1]) { put(g, new THREE.SphereGeometry(r * .36, 24, 16), K, [s * r * .7, r * .74, -r * .06], [0, 0, 0], [1, 1, .62]); put(g, new THREE.SphereGeometry(r * .2, 18, 12), pbr(0x5a4a5e, 'plush'), [s * r * .7, r * .73, r * .12], [0, 0, 0], [1, 1, .4]);
    put(g, patch(R, s * .44, .06, .27, .36, s * .42), K); put(g, new THREE.SphereGeometry(r * .115, 20, 14), E, [s * r * .385, r * .1, r * .805], [0, 0, 0], [1, 1.15, .6]); put(g, new THREE.SphereGeometry(r * .036, 10, 8), pbr(0xffffff, 'glow', 1.3), [s * r * .385 - r * .035, r * .155, r * .872]);
    if (o.blush !== false) put(g, patch(R, s * .82, -.26, .15, .085, 0, 1.006), pbr(0xffa9bd, 'plush')); }
  put(g, new THREE.SphereGeometry(r * .1, 16, 12), E, [0, -r * .17, r * .885], [0, 0, 0], [1.35, .85, .7]);
  put(g, curve([[-r * .15, -r * .33, r * .86], [-r * .07, -r * .39, r * .875], [0, -r * .31, r * .888], [r * .07, -r * .39, r * .875], [r * .15, -r * .33, r * .86]], r * .018, false, 24, 6), E);
  if (o.star) put(g, patch(R, -.78, -.2, .17, .17, 0, 1.02, starR), pbr(0x3d7bff, 'gloss'));
  if (o.glasses) { for (const s of [-1, 1]) { put(g, new THREE.CylinderGeometry(r * .31, r * .28, r * .06, 28), E, [s * r * .37, r * .1, r * .95], [Math.PI / 2 - .05, 0, s * .12]); put(g, new THREE.BoxGeometry(r * .3, r * .035, r * .01), pbr(0x8fb8ff, 'glow', 1), [s * r * .33, r * .2, r * .985], [0, 0, .5]); } put(g, rb(r * .26, r * .06, r * .06, .02), E, [0, r * .15, r * .96]); }
  return fuse(g);
}

export interface Foe3 { root: THREE.Group; body: THREE.Group; acc: Record<string, THREE.Object3D>; rim: THREE.MeshBasicMaterial; plain: THREE.Object3D; cool: THREE.Object3D; plate: THREE.Sprite }
const FOE_COL: Record<string, number> = { basic: 0xff8fc0, triple: 0xffa02e, ring: 0xf4f0ff, flood: 0x3d8bff, dash: 0xff3d4f, sniper: 0xffd25a, gift: 0x5ae0a0 };
export const foeCol = (t: string) => FOE_COL[t] ?? 0xffffff;
/** 小熊：坐在一只小飞碟里，飞碟的灯色就是它的弹幕种类 */
export function buildFoe(): Foe3 {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); const rim = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  put(body, lathe([[0, -.3], [.24, -.3], [.52, -.2], [.72, -.04], [.7, .02], [.5, .05], [0, .05]], 36), pbr(0x3a3f6e, 'gloss'), [0, -.22, 0]); put(body, new THREE.TorusGeometry(.71, .045, 10, 40), rim, [0, -.24, 0], [Math.PI / 2, 0, 0]);
  const head = new THREE.Group(); head.position.set(0, .24, 0); head.rotation.x = -.6; body.add(head); const plain = kumaHead(.52), cool = kumaHead(.52, { glasses: true }); head.add(plain, cool); for (const s of [-1, 1]) put(body, new THREE.SphereGeometry(.15, 14, 10), pbr(0x24202e, 'plush'), [s * .42, -.1, .42]);
  const acc: Record<string, THREE.Object3D> = {}, A = (k: string, f: (g: THREE.Group) => void) => { const g = new THREE.Group(); f(g); head.add(g); acc[k] = g; };
  A('triple', g => { put(g, new THREE.ConeGeometry(.2, .44, 22), pbr(0xffa02e), [.1, .66, -.05], [0, 0, -.22]); put(g, new THREE.SphereGeometry(.07, 12, 10), pbr(0xffffff, 'plush'), [.16, .9, -.05]); });
  A('ring', g => { put(g, new THREE.TorusGeometry(.32, .035, 10, 32), pbr(0xffffff, 'glow', 1.4), [0, .74, 0], [Math.PI / 2 - .2, 0, 0]); });
  A('flood', g => { put(g, rb(.56, .3, .1, .1), pbr(0x3d8bff), [0, .82, 0], [.1, 0, 0]); for (const x of [-.15, 0, .15]) put(g, new THREE.SphereGeometry(.04, 10, 8), pbr(0xffffff, 'glow', 1.2), [x, .83, .06]); });
  A('dash', g => { put(g, new THREE.TorusGeometry(.5, .045, 8, 36), pbr(0xe8323c, 'rubber'), [0, .24, 0], [Math.PI / 2 - .1, 0, 0]); for (const s of [-1, 1]) put(g, rb(.08, .02, .4, .01), pbr(0xe8323c, 'rubber'), [s * .07, .26, -.66], [.3, s * .3, 0]); });
  A('gift', g => { const c = makeCrown(); c.scale.setScalar(2.4); c.position.set(0, .5, 0); g.add(c); });
  Object.values(acc).forEach(fuse); head.userData.keep = true; fuse(body); const plate = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, toneMapped: false, depthTest: false })); plate.scale.set(2.5, .62, 1); plate.position.set(0, 1.05, -.2); plate.renderOrder = 12; root.add(plate);
  return { root, body, acc, rim, plain, cool, plate };
}

/** Kimo熊 本熊：大毛绒熊，红围巾，右脸蓝星星 */
export function buildKimo() {
  const g = new THREE.Group(), W = pbr(0xfbf8ff, 'plush'), K = pbr(0x24202e, 'plush'), Rd = pbr(0xe23440, 'plush');
  put(g, lathe([[0, -1.55], [.7, -1.5], [1.25, -1.1], [1.5, -.45], [1.42, .25], [1.1, .85], [.7, 1.2], [0, 1.25]], 44), W, [0, 0, 0], [0, 0, 0], [1, 1, .88]); put(g, lathe([[1.06, .82], [1.31, .5], [1.42, .2], [1.41, .6], [1.14, 1.02], [.78, 1.26], [.68, 1.2]], 44), K, [0, .02, 0], [0, 0, 0], [1.0, 1, .89]);
  const head = kumaHead(1.42, { star: true }); head.position.set(0, 2.15, .12); head.rotation.x = -.28; g.add(head);
  put(g, new THREE.TorusGeometry(.92, .24, 14, 44), Rd, [0, 1.16, .06], [Math.PI / 2 - .1, 0, 0], [1, .9, 1]); const tail = put(g, rb(.42, 1.15, .14, .07), Rd, [.48, .5, 1.2], [-.25, .2, -.1]); for (const x of [-.13, 0, .13]) put(tail, rb(.07, .16, .1, .03), pbr(0xfff0e0, 'plush'), [x, -.62, 0]);
  const arms: THREE.Object3D[] = []; for (const s of [-1, 1]) { const sh = new THREE.Group(); sh.position.set(s * 1.16, .72, .16); g.add(sh); put(sh, new THREE.CapsuleGeometry(.42, .95, 8, 20), K, [s * .4, -.5, .28], [.2, 0, s * .55]); put(sh, new THREE.SphereGeometry(.26, 16, 12), pbr(0xffa9bd, 'plush'), [s * .78, -1.0, .62], [0, 0, 0], [1, 1, .5]); arms.push(sh);
    put(g, new THREE.SphereGeometry(.62, 24, 16), K, [s * .78, -1.32, .55], [0, 0, 0], [1, .86, 1.15]); put(g, new THREE.SphereGeometry(.3, 18, 12), pbr(0xffa9bd, 'plush'), [s * .8, -1.26, 1.18], [-.1, 0, 0], [1, 1, .32]); for (const [x, y] of [[-.24, .3], [0, .4], [.24, .3]]) put(g, new THREE.SphereGeometry(.1, 12, 8), pbr(0xffa9bd, 'plush'), [s * .8 + x, -1.26 + y, 1.12], [0, 0, 0], [1, 1, .5]); }
  const brows = new THREE.Group(); for (const s of [-1, 1]) put(brows, rb(.52, .13, .12, .05), pbr(0x120e18, 'gloss'), [s * .5, .62, 1.06], [-.2, 0, -s * .5]); fuse(brows); brows.userData.keep = true; head.add(brows); head.userData.keep = true; arms.forEach(a => { fuse(a); a.userData.keep = true; }); fuse(g); return { root: g, head, arms, brows };
}
/** 观众 Boss / 精英：坐在大飞碟里的熊，披风颜色每只不同 */
export function buildFan() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); const cape = new THREE.MeshPhysicalMaterial({ color: 0xff5a8a, roughness: .7, sheen: 1, side: THREE.DoubleSide }), rim = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), W = pbr(0xfbf8ff, 'plush'), K = pbr(0x24202e, 'plush');
  put(body, lathe([[0, -.62], [.5, -.62], [1.15, -.42], [1.62, -.08], [1.58, .06], [1.1, .12], [0, .12]], 52), pbr(0x3a3f6e, 'gloss'), [0, -.5, 0]); put(body, new THREE.TorusGeometry(1.6, .085, 12, 60), rim, [0, -.52, 0], [Math.PI / 2, 0, 0]); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; put(body, new THREE.SphereGeometry(.1, 14, 10), rim, [Math.cos(a) * 1.2, -.86, Math.sin(a) * 1.2], [0, 0, 0], [1, .5, 1]); }
  put(body, lathe([[0, -.5], [.62, -.45], [.82, 0], [.7, .5], [.4, .8], [0, .85]], 36), W, [0, 0, 0]); put(body, lathe([[.42, .85], [.7, .62], [1.02, -.1], [1.2, -.55]], 40), cape, [0, .02, -.12], [-.1, 0, 0], [1, 1, .95]); put(body, new THREE.TorusGeometry(.46, .1, 12, 32), pbr(0xffd25a), [0, .8, .02], [Math.PI / 2, 0, 0]); for (const s of [-1, 1]) put(body, new THREE.SphereGeometry(.3, 18, 14), K, [s * .78, .05, .52], [0, 0, 0], [1, .9, 1]);
  fuse(body); const head = new THREE.Group(); head.position.set(0, 1.45, .1); head.rotation.x = -.4; body.add(head); const plain = kumaHead(.98), cool = kumaHead(.98, { glasses: true }); head.add(plain, cool); const crown = makeCrown(); crown.scale.setScalar(5); crown.position.set(0, .92, -.05); head.add(crown); const badge = new THREE.Group(); put(badge, patch([1, 1, 1], 0, 0, .3, .3, 0, 1, starR), pbr(0xffd25a), [0, .72, -.62], [-.15, 0, 0]); badge.position.z = .52; head.add(badge);
  return { root, body, head, plain, cool, crown, badge, cape, rim };
}

const FLAME = { vs: 'varying vec2 vU; varying vec3 vN, vV; void main(){ vU = uv; vN = normalize(normalMatrix * normal); vec4 m = modelViewMatrix * vec4(position, 1.); vV = -normalize(m.xyz); gl_Position = projectionMatrix * m; }', fs: `varying vec2 vU; varying vec3 vN, vV; uniform float uT, uK; uniform vec3 uC;
void main(){ float y = 1. - vU.y, n = sin(vU.x * 25. + uT * 31.) * .5 + sin(vU.x * 12.6 - uT * 47. + y * 9.) * .5; float f = pow(max(dot(vN, vV), 0.), 1.6); float a = f * smoothstep(1., .1, y + n * .08) * (.75 + .25 * sin(y * 30. - uT * 50.)); vec3 c = mix(uC, vec3(1.6), smoothstep(.5, 0., y) * f); gl_FragColor = vec4(c * a * uK, 1.); }` };
export interface Ship3 { root: THREE.Group; flames: THREE.ShaderMaterial[]; flameO: THREE.Mesh[]; leds: THREE.MeshBasicMaterial[] }
/** 豆沙船：珍珠白的船壳、深蓝甲板、粉色灯带；船头是马桶操控台，中间一把粉色电竞椅 */
export function buildShip(screen: THREE.Texture): Ship3 {
  const m = new THREE.Group(), W = pbr(0xf6f4ff), P = pbr(0xff86b4), N = pbr(0x2b2f63, 'leather'), C = pbr(0xd4dcf0, 'metal'), D = pbr(0x3a3f6e, 'rubber'); const leds: THREE.MeshBasicMaterial[] = [], led = (c: number) => { const k = new THREE.MeshBasicMaterial({ color: c, toneMapped: false }); leds.push(k); return k; };
  // 船壳：下半边圆鼓鼓的，前面收成鼻子
  put(m, loft([{ z: -2.02, w: .06, t: -.12, b: -.2 }, { z: -1.86, w: .4, t: .02, b: -.36, n: 2.2 }, { z: -1.35, w: .78, t: .055, b: -.5, n: 2.5 }, { z: -.4, w: 1.02, t: .06, b: -.58, n: 2.8 }, { z: .7, w: 1.06, t: .06, b: -.58, n: 2.9 }, { z: 1.45, w: .9, t: .05, b: -.48, n: 2.7 }, { z: 1.78, w: .62, t: 0, b: -.36, n: 2.4 }, { z: 1.86, w: .02, t: -.16, b: -.2 }]), W);
  // 甲板 + 腰线灯带
  const line = (k: number): XYZ[] => { const o: XYZ[] = []; const st: [number, number][] = [[-1.72, .3], [-1.32, .68], [-.4, .92], [.7, .95], [1.4, .78], [1.62, .42]]; for (const [z, w] of st) o.push([w * k, .062, z * (.985 + k * .015)]); for (const [z, w] of [...st].reverse()) o.push([-w * k, .062, z * (.985 + k * .015)]); return o; };
  const sh = new THREE.Shape(), cv = new THREE.CatmullRomCurve3(line(.98).map(p => new THREE.Vector3(...p)), true); cv.getPoints(90).forEach((p, i) => i ? sh.lineTo(p.x, -p.z) : sh.moveTo(p.x, -p.z)); const deck = new THREE.ExtrudeGeometry(sh, { depth: .03, bevelEnabled: true, bevelSize: .015, bevelThickness: .012, bevelSegments: 2 }); put(m, deck, N, [0, .05, 0], [-Math.PI / 2, 0, 0]);
  put(m, curve(line(1.02), .034, true, 120, 10), led(0xff8fc8)); put(m, curve(([[-1.8, .5], [-1.3, .85], [-.4, 1.05], [.7, 1.09], [1.42, .93], [1.72, .62]] as [number, number][]).flatMap(([z, w]) => [[w, -.2, z] as XYZ]).concat(([[1.72, .62], [1.42, .93], [.7, 1.09], [-.4, 1.05], [-1.3, .85], [-1.8, .5]] as [number, number][]).map(([z, w]) => [-w, -.2, z] as XYZ)), .05, true, 120, 10), P);
  for (const z of [-.95, -.45, .05, .55, 1.05]) put(m, rb(1.5, .012, .02, .005), pbr(0x4a5096, 'rubber'), [0, .1, z]);
  // 熊猫耳朵 + 鼻尖的脸
  for (const s of [-1, 1]) { put(m, new THREE.SphereGeometry(.22, 24, 16), pbr(0x2a2636), [s * .46, .1, -1.62], [0, 0, 0], [1, 1, .6]); put(m, new THREE.SphereGeometry(.115, 18, 12), pbr(0x1c1826), [s * .27, -.13, -1.83], [0, s * -.35, s * .35], [1, 1.25, .5]); put(m, new THREE.SphereGeometry(.035, 12, 8), pbr(0xffffff, 'glow', 1.5), [s * .26, -.09, -1.9]); }
  put(m, new THREE.SphereGeometry(.045, 14, 10), pbr(0x1c1826), [0, -.2, -2.02], [0, 0, 0], [1.4, .9, .8]);
  // 机翼：前缘发光，翼尖小推进器
 
  for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.set(s * .98, -.12, .35); m.add(w); const q = new THREE.Shape(); q.moveTo(0, -.55); q.quadraticCurveTo(.55, -.32, 1.12, .28); q.quadraticCurveTo(1.22, .5, 1.02, .62); q.quadraticCurveTo(.5, .5, 0, .62); q.closePath(); const wg = new THREE.ExtrudeGeometry(q, { depth: .05, bevelEnabled: true, bevelSize: .035, bevelThickness: .03, bevelSegments: 4, curveSegments: 18 }); const wm = put(w, wg, W, [0, .02, 0], [Math.PI / 2, 0, 0]); if (s < 0) wm.scale.x = -1; w.rotation.z = -s * .1;
    put(w, curve([[s * .02, .02, -.6], [s * .56, .02, -.36], [s * 1.14, .02, .26]], .024, false, 40, 8), led(0x7fc4ff)); put(w, new THREE.CapsuleGeometry(.1, .46, 8, 18), P, [s * 1.12, .0, .42], [Math.PI / 2, 0, 0]); put(w, new THREE.CylinderGeometry(.075, .095, .1, 20), C, [s * 1.12, 0, .74], [Math.PI / 2, 0, 0]);
    const st = put(w, patch([1, 1, 1], 0, 0, .15, .15, 0, 1, starR), pbr(0x4f7cff), [s * .55, .075 - 0, .12]); st.rotation.x = -Math.PI / 2; st.position.y -= .98; st.position.y += .02; st.scale.setScalar(1); st.position.set(s * .55, -.94, .12); }
  // 主推进器
  const flames: THREE.ShaderMaterial[] = [], flameO: THREE.Mesh[] = []; const fire = (x: number, y: number, z: number, r: number, len: number, c: number) => { const mt = new THREE.ShaderMaterial({ vertexShader: FLAME.vs, fragmentShader: FLAME.fs, uniforms: { uT: { value: 0 }, uK: { value: 1.25 }, uC: { value: new THREE.Color(c) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }); const g = new THREE.ConeGeometry(r, len, 24, 6, true); g.translate(0, len / 2, 0); const o = put(m, g, mt, [x, y, z], [Math.PI / 2, 0, 0]); o.castShadow = o.receiveShadow = false; flames.push(mt); flameO.push(o); };
  for (const s of [-1, 1]) { put(m, lathe([[.05, -.3], [.2, -.3], [.25, -.12], [.24, .16], [.28, .3], [.22, .3], [.18, .14], [.05, .1]], 32), C, [s * .46, -.12, 1.8], [Math.PI / 2, 0, 0]); put(m, new THREE.TorusGeometry(.25, .025, 8, 32), led(0xffb0d8), [s * .46, -.12, 2.1]); fire(s * .46, -.12, 2.06, .19, 1.35, 0x6fb0ff); fire(s * 2.1 * .985, -.13, 1.12, .07, .5, 0xff8fd0); }
  // 马桶操控台
  const t = new THREE.Group(); t.position.set(0, .09, -.78); m.add(t); const por = pbr(0xfdfdff);
  put(t, lathe([[0, 0], [.2, 0], [.215, .03], [.17, .08], [.155, .16], [.2, .27], [.265, .36], [.28, .4], [.27, .415], [.22, .4], [.17, .3], [0, .24]], 44), por, [0, 0, 0], [0, 0, 0], [1, 1, 1.26]); put(t, new THREE.TorusGeometry(.235, .04, 14, 48), pbr(0x7fc4ff), [0, .43, 0], [Math.PI / 2, 0, 0], [1, 1.24, .62]); put(t, new THREE.CylinderGeometry(.232, .232, .028, 44), pbr(0x9fd4ff), [0, .452, 0], [0, 0, 0], [1, 1, 1.24]);
  put(t, rb(.52, .46, .2, .06), por, [0, .62, -.39]); put(t, rb(.56, .06, .24, .03), por, [0, .87, -.39]); put(t, new THREE.CylinderGeometry(.04, .045, .025, 20), C, [0, .91, -.39]); const cr = makeCrown(); cr.position.set(.17, .93, -.38); cr.rotation.z = -.12; t.add(cr); put(t, new THREE.SphereGeometry(.055, 16, 12), pbr(0xff9a2e), [-.17, .955, -.38]); put(t, new THREE.SphereGeometry(.018, 8, 6), pbr(0x4aa06a), [-.17, 1.008, -.38]);
  // 笔记本 + 麦克风 + 两根操纵杆
  const lap = new THREE.Group(); lap.position.set(0, .468, .06); t.add(lap); put(lap, rb(.4, .018, .27, .009), C, [0, .009, 0]); put(lap, rb(.34, .006, .13, .003), D, [0, .02, .035]); const lid = new THREE.Group(); lid.position.set(0, .018, -.13); lid.rotation.x = -.26; lap.add(lid); put(lid, rb(.4, .265, .012, .006), C, [0, .132, 0]); const scr = put(lid, new THREE.PlaneGeometry(.37, .236), new THREE.MeshBasicMaterial({ map: screen, toneMapped: false }), [0, .133, .0072]); scr.castShadow = false;
  const mic = new THREE.Group(); mic.position.set(-.3, .09, -.5); m.add(mic); put(mic, new THREE.CylinderGeometry(.07, .08, .02, 24), D); put(mic, curve([[0, 0, 0], [-.03, .32, .02], [.0, .6, .1], [.1, .68, .16]], .011, false, 30, 8), C); put(mic, new THREE.CapsuleGeometry(.038, .07, 8, 18), D, [.13, .68, .18], [1.2, 0, .5]); put(mic, new THREE.TorusGeometry(.041, .007, 8, 26), led(0xff8fb0), [.12, .675, .165], [.35, .5, 0]);
  for (const s of [-1, 1]) { put(m, new THREE.CylinderGeometry(.012, .016, .3, 12), C, [s * .36, .24, .28], [.28, 0, 0]); put(m, new THREE.SphereGeometry(.042, 18, 12), s < 0 ? P : pbr(0x7fc4ff), [s * .36, .39, .325]); }
  // 粉色电竞椅
  const ch = new THREE.Group(); ch.position.set(0, .175, .78); m.add(ch); const pk = pbr(0xff86b4, 'leather'), wh = pbr(0xfff6fb, 'leather');
  put(ch, rb(.5, .11, .48, .05), pk, [0, .37, 0]); put(ch, rb(.3, .035, .4, .016), wh, [0, .425, .01]); for (const s of [-1, 1]) { put(ch, rb(.09, .13, .46, .042), wh, [s * .235, .41, 0]); put(ch, rb(.08, .56, .13, .038), wh, [s * .225, .74, .235], [-.12, 0, s * -.06]); put(ch, rb(.07, .035, .24, .016), D, [s * .32, .57, .02]); put(ch, new THREE.CylinderGeometry(.016, .016, .2, 10), C, [s * .32, .47, .04]); }
  put(ch, rb(.42, .72, .1, .048), pk, [0, .77, .265], [-.12, 0, 0]); put(ch, rb(.32, .14, .09, .042), wh, [0, 1.02, .225], [-.12, 0, 0]); for (const s of [-1, 1]) put(ch, new THREE.SphereGeometry(.075, 18, 12), pbr(0x2a2636, 'plush'), [s * .17, 1.17, .31], [0, 0, 0], [1, 1, .6]); put(ch, new THREE.CylinderGeometry(.035, .035, .34, 16), C, [0, .14, 0]); put(ch, lathe([[0, .05], [.09, .05], [.24, .02], [.25, 0], [0, 0]], 32), C, [0, -.085, 0]);
  // 船尾名牌
  const pl = put(m, new THREE.PlaneGeometry(.78, .2), new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, map: canvasTex(512, 132, c => { c.fillStyle = '#fff4f8'; c.beginPath(); c.roundRect(6, 6, 500, 120, 44); c.fill(); c.lineWidth = 8; c.strokeStyle = '#ff8fb0'; c.stroke(); c.fillStyle = '#2a2f4a'; c.font = 'bold 76px "Klee One","KaiTi",serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('豆沙船', 256, 70); }) }), [0, .1, 1.42], [-1.42, 0, 0]); pl.castShadow = false;
  fuse(m); return { root: m, flames, flameO, leds };
}

/** 环境反射用的小场景：渐变天空 + 三块柔光板 */
export function envScene(a = 0x3a4ab0, b = 0xff9ad0) {
  const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { a: { value: new THREE.Color(a) }, b: { value: new THREE.Color(b) } }, vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 p; uniform vec3 a, b; void main(){ vec3 c = mix(b * .45, a * .8, smoothstep(-.35, .55, p.y)); c += vec3(.35, .4, .6) * smoothstep(.1, 1., p.y); gl_FragColor = vec4(c, 1.); }' })));
  const q = (w: number, h: number, x: number, y: number, z: number, c: number, k: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }; q(9, 5, -6, 11, 3, 0xffffff, 9); q(3, 10, 12, 3, -4, 0x9fd0ff, 6); q(3, 9, -12, 2, -6, 0xff9ad0, 5); q(12, 2, 0, 3, 14, 0xfff0d8, 3); return s;
}
