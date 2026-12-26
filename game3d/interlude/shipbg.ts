// ============================================================
// 厕所大战的背景。三幕三个世界，都从船底下往后流过去：
//   第一幕 瓷砖银河：发光的瓷砖水道，漂着卷纸塔、小黄鸭、肥皂泡
//   第二幕 熬夜城市：深夜的高楼群，窗户一格格亮着，路上是车灯的河
//   第三幕 月下竹海：红灯笼和一座座鸟居排成的路，尽头是大月亮
// Boss 宣言符卡时，从 Boss 脚下铺开一张「符卡背景」：旋转的纹样（每个对手用自己的图案），暗底，弹幕最清楚。
// 会动的东西全部在顶点着色器里循环，不占 CPU。
// ============================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { canvasTex, rgeo } from './props';

export type Motif = 'paw' | 'cat' | 'clover' | 'star' | 'pill' | 'maple' | 'lens' | 'ticket';
const L = 150;                     // 循环长度（米）
const lin = (c: number) => new THREE.Color(c);
interface Pal { top: number; mid: number; low: number; neb: number; sun: number; shade: number; fog: number; moon: number }
const PAL: Pal[] = [
  { top: 0x1a1c5e, mid: 0x3a5fc8, low: 0x7fd6e8, neb: 0xff8fd0, sun: 0xfff2e0, shade: 0x4a5cc0, fog: 0x2b4aa8, moon: 0xffe9b8 },
  { top: 0x0b0a2c, mid: 0x2a1f6e, low: 0xb04a9a, neb: 0x4f7cff, sun: 0xaab8ff, shade: 0x1c1a52, fog: 0x1c1550, moon: 0xcfe0ff },
  { top: 0x1a0a30, mid: 0x5a1c56, low: 0xe8684a, neb: 0xffb02e, sun: 0xffecd2, shade: 0x4a3a86, fog: 0x42194e, moon: 0xffe2a0 },
];
let noise: THREE.DataTexture | null = null;
/** 可平铺的噪声：R 大云 G 细云 B 细胞边 A 星星 */
function noiseTex() {
  if (noise) return noise; const N = 256, d = new Uint8Array(N * N * 4); let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const oct = (f: number) => { const g = Float32Array.from({ length: f * f }, r); return (x: number, y: number) => { const u = x / N * f, v = y / N * f, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b), h = (m: number, n: number) => g[(n % f) * f + m % f]; return (h(i, j) * (1 - p) + h(i + 1, j) * p) * (1 - q) + (h(i, j + 1) * (1 - p) + h(i + 1, j + 1) * p) * q; }; };
  const A = [4, 8, 16, 32].map(oct), B = [16, 32, 64, 128].map(oct), pt = Array.from({ length: 60 }, () => [r() * N, r() * N]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const f = (o: typeof A) => o[0](x, y) * .53 + o[1](x, y) * .27 + o[2](x, y) * .13 + o[3](x, y) * .07; let a = 1e9, b = 1e9; for (const [px, py] of pt) { const dx = Math.min(Math.abs(x - px), N - Math.abs(x - px)), dy = Math.min(Math.abs(y - py), N - Math.abs(y - py)), q = Math.hypot(dx, dy); if (q < a) { b = a; a = q; } else if (q < b) b = q; } const i = (y * N + x) * 4; d[i] = f(A) * 255; d[i + 1] = f(B) * 255; d[i + 2] = Math.max(0, 255 - (b - a) * 26); d[i + 3] = 0; }
  for (let k = 0; k < 150; k++) { const x = Math.floor(r() * N), y = Math.floor(r() * N), v = 90 + r() * 165; d[(y * N + x) * 4 + 3] = v; if (r() > .8) for (const [a, b] of [[1, 0], [0, 1], [N - 1, 0], [0, N - 1]]) d[((y + b) % N * N + (x + a) % N) * 4 + 3] = v * .45; }
  noise = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); noise.wrapS = noise.wrapT = THREE.RepeatWrapping; noise.magFilter = THREE.LinearFilter; noise.minFilter = THREE.LinearMipmapLinearFilter; noise.generateMipmaps = true; noise.anisotropy = 4; noise.needsUpdate = true; return noise;
}
/** 符卡背景的纹样贴图：R 实心图案 G 线稿 */
function motifTex(m: Motif) {
  return canvasTex(512, 512, c => {
    c.fillStyle = '#000'; c.fillRect(0, 0, 512, 512); c.globalCompositeOperation = 'lighter';
    const one = (x: number, y: number, s: number, rot: number, fill: string, line: string) => { c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); c.fillStyle = fill; c.strokeStyle = line; c.lineWidth = .07; c.lineJoin = c.lineCap = 'round'; c.beginPath(); switch (m) {
      case 'paw': c.ellipse(0, .3, .5, .42, 0, 0, 7); for (const [a, b] of [[-.66, -.1], [-.25, -.55], [.25, -.55], [.66, -.1]]) { c.moveTo(a + .2, b); c.ellipse(a, b, .2, .26, 0, 0, 7); } break;
      case 'cat': c.moveTo(-.7, -.9); c.lineTo(-.3, -.5); c.quadraticCurveTo(0, -.6, .3, -.5); c.lineTo(.7, -.9); c.quadraticCurveTo(.95, .2, .5, .6); c.quadraticCurveTo(0, .95, -.5, .6); c.quadraticCurveTo(-.95, .2, -.7, -.9); break;
      case 'clover': for (let i = 0; i < 4; i++) { c.save(); c.rotate(i * Math.PI / 2 + .78); c.moveTo(0, 0); c.bezierCurveTo(.2, .7, .8, .75, .92, .25); c.quadraticCurveTo(.8, 0, .92, -.25); c.bezierCurveTo(.8, -.75, .2, -.7, 0, 0); c.restore(); } break;
      case 'star': for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .45 : 1; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); break;
      case 'pill': c.roundRect(-.95, -.4, 1.9, .8, .4); c.moveTo(0, -.4); c.lineTo(0, .4); break;
      case 'maple': [[0, -1], [.16, -.52], [.5, -.76], [.44, -.4], [.95, -.42], [.7, -.12], [.98, .12], [.52, .22], [.62, .62], [.2, .4], [0, 1], [-.2, .4], [-.62, .62], [-.52, .22], [-.98, .12], [-.7, -.12], [-.95, -.42], [-.44, -.4], [-.5, -.76], [-.16, -.52]].forEach(([x2, y2]) => c.lineTo(x2, y2)); c.closePath(); break;
      case 'lens': c.arc(-.15, -.15, .62, 0, 7); c.moveTo(.3, .3); c.lineTo(.9, .9); break;
      case 'ticket': c.roundRect(-.9, -.5, 1.8, 1, .12); c.moveTo(.35, -.5); c.lineTo(.35, .5); break; }
      if (fill !== '#000') c.fill(); c.stroke(); c.restore(); };
    for (const [x, y, s, r] of [[128, 128, 74, .2], [384, 384, 74, -.3], [384, 128, 34, .5], [128, 384, 34, -.6]] as const) { one(x, y, s, r, s > 50 ? '#f00' : '#000', '#0f0'); one(x, y, s * 1.24, r, '#000', '#030'); }
    c.strokeStyle = '#050'; c.lineWidth = 2; c.strokeRect(0, 0, 512, 512); c.beginPath(); c.moveTo(256, 0); c.lineTo(512, 256); c.lineTo(256, 512); c.lineTo(0, 256); c.closePath(); c.stroke();
  }, [1, 1]);
}
const COM = `uniform float uT, uS, uManga; uniform sampler2D uNoise; const float LL = ${L}.;`;
const MAN = `if (uManga > .001) { float g = dot(col, vec3(.3, .6, .1)); col = mix(col, vec3(.1 + pow(g, .8) * 1.5), uManga); }`;
const SKY = `varying vec3 vP; ${COM} uniform vec3 uTop, uMid, uLow, uNeb, uMoon; uniform float uSpell; uniform vec3 uSpC;
void main(){ vec3 d = normalize(vP); float h = d.y; vec2 q = d.xz / (abs(h) + .55); float a = texture2D(uNoise, q * .16 + vec2(0., -uS * .0006)).r, b = texture2D(uNoise, q * .42 + vec2(a * .3, -uS * .0014)).g;
  vec3 col = mix(uLow, uMid, smoothstep(-.02, .22, h)); col = mix(col, uTop, smoothstep(.12, .7, h)); col = mix(col, uMid * .6, smoothstep(0., -.4, h)); float n = smoothstep(.42, .78, a * .65 + b * .5); col = mix(col, uNeb, n * .42 * smoothstep(-.1, .3, h)); col += uNeb * pow(n, 4.) * .5;
  float st = texture2D(uNoise, q * .9).a + texture2D(uNoise, q * 1.7 + .3).a * .5; col += st * st * (1. - n) * (.7 + .5 * sin(uT * 2. + q.x * 40.)) * smoothstep(.0, .3, h) * 1.6;
  vec3 md = normalize(vec3(.28, .34, -1.)); float m = dot(d, md), dm = smoothstep(.9875, .989, m); col = mix(col, uMoon * (1.25 - .35 * texture2D(uNoise, d.xy * 3.).r), dm); col += uMoon * pow(max(m, 0.), 90.) * .5;
  col = mix(col, uSpC * (.12 + .25 * n), uSpell * .75); ${MAN} gl_FragColor = vec4(col, 1.); }`;
const FLOOR = [
  // 瓷砖水道
  `vec3 surf(vec2 p, float dist){ vec2 t = p / 3.2; vec2 w = texture2D(uNoise, p * .018 + uT * .012).rg - .5; vec2 f = abs(fract(t + w * .22) - .5); vec2 id = floor(t + w * .22); float e = max(f.x, f.y), aa = .02 + dist * .0009; float gr = smoothstep(.455 - aa, .49, e); float r = fract(sin(dot(id, vec2(12.9, 78.2))) * 43758.5);
    vec3 c = mix(vec3(.028, .075, .27), vec3(.045, .15, .36), r); if (r > .88) c = vec3(.17, .075, .27); if (r < .06) c = vec3(.10, .24, .36); float ca = texture2D(uNoise, p * .055 + vec2(uT * .02, 0.)).b * texture2D(uNoise, p * .047 - vec2(0., uT * .025)).b; c = mix(c, vec3(.02, .06, .24), gr * .7); c += vec3(.16, .5, .75) * ca * ca * .42; float bev = smoothstep(.36, .455, max(f.x, f.y)) * (1. - gr); c += bev * vec3(.05, .10, .20);
    float lane = smoothstep(5.2, 4.2, abs(p.x)) * .0; c += lane; return c; }`,
  // 城市路面
  `vec3 surf(vec2 p, float dist){ vec2 b = vec2(12., 14.); vec2 q = mod(p + vec2(6., 0.), b); float rx = min(q.x, b.x - q.x), rz = min(q.y, b.y - q.y); float road = 1. - smoothstep(1.35, 1.5, min(rx, rz)); vec3 c = mix(vec3(.035, .03, .11), vec3(.055, .05, .16), road); float id = floor((p.x + 6.) / b.x);
    float ln = floor((q.x < 6. ? q.x : q.x - b.x) * 1.4); float s = fract((p.y * (mod(ln, 2.) < .5 ? 1. : 1.) + uT * (mod(ln, 2.) < .5 ? 16. : -20.)) * .06 + fract(sin(id * 7.3 + ln * 3.1) * 99.)); float car = smoothstep(.86, .99, s) * step(rx, 1.3) * smoothstep(.36, .1, abs(fract((q.x < 6. ? q.x : q.x - b.x) * 1.4) - .5)); c += (mod(ln, 2.) < .5 ? vec3(1.5, .25, .3) : vec3(1.4, 1.1, .7)) * car * .8;
    c += vec3(.3, .12, .5) * texture2D(uNoise, p * .02).r * .18; c += vec3(1., .75, .5) * road * smoothstep(.5, .0, length(vec2(fract(p.y / 7.) - .5, (rx - 1.4) * .5))) * .10; return c; }`,
  // 竹海山谷
  `vec3 surf(vec2 p, float dist){ float a = texture2D(uNoise, p * .02).r, b = texture2D(uNoise, p * .09).g; vec3 c = mix(vec3(.030, .032, .085), vec3(.055, .105, .115), smoothstep(.2, .8, a * .85 + b * .15)); float mo = smoothstep(.52, .8, texture2D(uNoise, p * .035 + 7.).r); c += vec3(.05, .08, .13) * mo; float w = abs(p.x); float path = smoothstep(4.6, 4.2, w); vec2 t = vec2(p.x / 1.7 + step(1., mod(p.y / 1.2, 2.)) * .5, p.y / 1.2); vec2 f = abs(fract(t) - .5); float st = 1. - smoothstep(.40, .48, max(f.x, f.y)); vec3 stone = mix(vec3(.10, .07, .16), vec3(.36, .27, .36), st * (.55 + .5 * b)); c = mix(c, stone, path); c += vec3(1., .45, .2) * smoothstep(3.2, 0., abs(w - 4.6)) * smoothstep(.55, .0, abs(fract(p.y / 9.) - .5)) * .34; float lf = texture2D(uNoise, p * .31).a; c += vec3(.8, .22, .12) * lf * .6 * smoothstep(2., 6., w); return c; }`,
];
const floorFS = (i: number) => `varying vec3 vW; ${COM} uniform vec3 uFog; ${FLOOR[i]} void main(){ float d = length(vW - cameraPosition); vec3 col = surf(vec2(vW.x, vW.z - uS), d); col = mix(uFog, col, exp(-max(d - 16., 0.) * .014)); ${MAN} gl_FragColor = vec4(col, 1.); }`;
const PROP_VS = `attribute vec4 iP, iQ; attribute vec4 color; varying vec4 vC; varying vec3 vN, vW, vO; flat varying float vR, vS; ${COM}
void main(){ vS = iP.w; float z = mod(iP.z + uS, LL) - LL * .8; float a = iQ.x + uT * iQ.y; float ca = cos(a), sa = sin(a), t = iQ.z; vec3 p = position, n = normal; if (t != 0.) { float b = t * (.4 * sin(uT * .8 + iP.x) + uT * .5), cb = cos(b), sb = sin(b); p.yz = mat2(cb, sb, -sb, cb) * p.yz; n.yz = mat2(cb, sb, -sb, cb) * n.yz; }
#ifdef CITY
  p.y *= iQ.w; vO = vec3(position.x, p.y, position.z) * iP.w;
#else
  vO = position;
#endif
  p.xz = mat2(ca, sa, -sa, ca) * p.xz; n.xz = mat2(ca, sa, -sa, ca) * n.xz; vec3 w = p * iP.w + vec3(iP.x, iP.y, z);
#ifndef CITY
  w.y += sin(uT * .9 + iP.z) * iQ.w;
#endif
  float up = smoothstep(-LL * .8, -LL * .62, z); w.y -= (1. - up) * (1. - up) * 14.; vR = fract(iP.x * 7.13 + iP.z * 3.7); vC = color; vN = n; vW = w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`;
const PROP_FS = `varying vec4 vC; varying vec3 vN, vW, vO; flat varying float vR, vS; ${COM} uniform vec3 uSun, uShade, uFog; uniform float uAlpha;
void main(){ vec3 N = normalize(vN), V = normalize(cameraPosition - vW); if (dot(N, V) < 0.) N = -N; float l = dot(N, normalize(vec3(-.45, .75, .5))) * .5 + .5; float lk = smoothstep(.15, .95, l); vec3 col = vC.rgb * mix(uShade * .75 + .14, uSun, lk) * .62; col += pow(1. - max(dot(N, V), 0.), 3.) * uSun * .35 * (vC.rgb + .2); vec3 H = normalize(V + normalize(vec3(-.45, .75, .5))); col += pow(max(dot(N, H), 0.), 60.) * .5 * uSun; col = mix(col, vC.rgb * 1.6, vC.a);
#ifdef CITY
  if (N.y < .5) { vec2 g = vec2(abs(N.x) > .5 ? vO.z : vO.x, vO.y); vec2 c = g / vec2(.62, .8); vec2 id = floor(c), f = fract(c); float r = fract(sin(dot(id + vR * 37., vec2(12.9, 78.2))) * 43758.5), on = step(.52, r) * step(.16, f.x) * step(f.x, .84) * step(.2, f.y) * step(f.y, .8); float tw = step(.985, fract(r * 57. + uT * .02)); vec3 wc = r > .92 ? vec3(1., .35, .7) : r > .78 ? vec3(.35, .75, 1.) : vec3(1., .72, .4); float fw = max(fwidth(c.x), fwidth(c.y)), fd = smoothstep(.9, .35, fw); col = mix(col, wc * (.55 + .5 * r), on * (1. - tw) * fd * exp(-length(vW - cameraPosition) * .004)); col += vec3(.20, .13, .16) * (1. - fd); } else { vec2 e = abs(vO.xz) / vS; float m = max(e.x, e.y); vec3 nc = vR > .66 ? vec3(1., .3, .62) : vR > .33 ? vec3(.3, .7, 1.) : vec3(.62, .42, 1.); col = vec3(.075, .065, .19); col = mix(col, vec3(.13, .11, .3), step(.10, fract(e.x * 4.)) * step(.10, fract(e.y * 4.)) * step(m, .4)); col += nc * (smoothstep(.022, .012, abs(m - .46))) * .42; float ac = step(length(e - vec2(.22, .2)), .09); col = mix(col, vec3(.16, .14, .32), ac); }
#endif
  float d = length(vW - cameraPosition); col = mix(uFog, col, exp(-max(d - 16., 0.) * .014)); ${MAN}
#ifdef BUBBLE
  float r = 1. - max(dot(N, V), 0.); vec3 ir = .5 + .5 * cos(6.283 * (r * 1.3 + vR + vec3(0., .33, .67))); float a = (pow(r, 2.4) * .8 + pow(max(dot(N, H), 0.), 90.)) * uAlpha; gl_FragColor = vec4(mix(ir, vec3(1.), .35) * a, a * .25); return;
#endif
  gl_FragColor = vec4(col, 1.); }`;
const SPELL = `varying vec3 vW; ${COM} uniform sampler2D uTex; uniform vec3 uA, uB, uC; uniform vec2 uO; uniform float uK, uP;
void main(){ vec2 p = vW.xz, o = p - uO; float r0 = length(o), wipe = uK * 48., in0 = smoothstep(wipe, wipe - 1.6, r0); if (in0 < .002) discard; float r = length(p), a = atan(p.y, p.x); vec3 col = mix(uA, uB, clamp(r / 26. + .12 * sin(a * 3. + uT * .3), 0., 1.));
  float ra = abs(fract(a * 10. / 6.2832 + uT * .02) - .5); col = mix(col, uB * 1.25, smoothstep(.24, .26, ra) * .3 * smoothstep(1., 16., r));
  float c = cos(uT * .06), s = sin(uT * .06); vec2 q = mat2(c, s, -s, c) * p; vec4 t1 = texture2D(uTex, q * .075 + vec2(0., -uS * .004)); col = mix(col, uC * .5, t1.r * .12); col += uC * t1.g * .08;
  float n = 10., fa = abs(mod(a - uT * .09, 6.2832 / n) - 3.1416 / n); vec2 k = vec2(fa * n * .32, log(max(r, .4)) * 1.1 - uT * .12); vec4 t2 = texture2D(uTex, k); col += uC * (t2.g * .13 + t2.r * .05) * smoothstep(1.5, 7., r) * smoothstep(26., 12., r);
  float rr = abs(r - 11.5 - .25 * sin(uT)), tk = step(.5, fract(a * 60. / 6.2832 + uT * .1)); col += uC * (smoothstep(.1, 0., rr) + smoothstep(.35, .3, abs(r - 12.1)) * tk * .4) * .22;
  vec2 hp = p * mat2(.7071, -.7071, .7071, .7071) * 1.6; float dt = length(fract(hp) - .5), hk = smoothstep(9., 24., r) * .62; col *= 1. - smoothstep(hk, hk - .08, dt) * .4;
  col += uC * smoothstep(.5, 0., abs(r0 - wipe + .8)) * (1. - uK) * 1.6; ${MAN} gl_FragColor = vec4(col, in0 * .96); }`;

/** 给几何刷顶点色（w = 自发光） */
export const tint = (g: THREE.BufferGeometry, c: number, em = 0) => { const q = g.index ? g.toNonIndexed() : g; const n = q.attributes.position.count, a = new Float32Array(n * 4), k = new THREE.Color(c); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b, em], i * 4); q.setAttribute('color', new THREE.BufferAttribute(a, 4)); q.deleteAttribute('uv'); return q; };
const at = (g: THREE.BufferGeometry, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s: number | [number, number, number] = 1) => { const k = typeof s === 'number' ? [s, s, s] : s; return g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(k[0], k[1], k[2]))); };
const cyl = (a: number, b: number, h: number, s = 18) => new THREE.CylinderGeometry(a, b, h, s), sph = (r: number, s = 18) => new THREE.SphereGeometry(r, s, Math.round(s * .7)), tor = (r: number, t: number, s = 26) => new THREE.TorusGeometry(r, t, 8, s);
const M = (...g: THREE.BufferGeometry[]) => mergeGeometries(g)!;
const GEO = {
  duck: () => M(tint(at(sph(1), 0, .1, 0, 0, 0, 0, [1, .78, 1.3]), 0xffcf2e), tint(at(sph(.62), 0, 1.1, .75), 0xffd640), tint(at(cyl(.1, .34, .5, 10), 0, 1.0, 1.45, Math.PI / 2, 0, 0, [1.5, 1, .6]), 0xff7a2c), tint(at(sph(.09, 8), .27, 1.27, 1.26), 0x1c1530), tint(at(sph(.09, 8), -.27, 1.27, 1.26), 0x1c1530), tint(at(cyl(.02, .42, .8, 10), 0, .55, -1.35, -.9), 0xffcf2e)),
  roll: () => M(tint(cyl(1.1, 1.1, 1.7, 30), 0xf4f1ff), tint(at(cyl(.42, .42, 1.74, 18), 0, 0, 0), 0xb98a5e), tint(at(tor(.76, .02), 0, .86, 0, Math.PI / 2), 0xc9c4e8), tint(at(tor(.94, .02), 0, .86, 0, Math.PI / 2), 0xc9c4e8), tint(at(rgeo(1.5, 2.6, .03), .35, -1.6, 1.09), 0xffffff)),
  tower: () => M(...[0, 1, 2, 3].map(i => tint(at(cyl(1.5, 1.5, 2.1, 30), Math.sin(i * 2.1) * .16, i * 2.16, Math.cos(i * 1.7) * .16), i % 2 ? 0xffd9ec : 0xf2f0ff)), ...[0, 1, 2, 3].map(i => tint(at(cyl(.56, .56, 2.14, 16), Math.sin(i * 2.1) * .16, i * 2.16, Math.cos(i * 1.7) * .16), 0xa8784e))),
  bubble: () => tint(sph(1, 22), 0xffffff),
  soap: () => M(tint(rgeo(2.2, .8, 1.4, .34), 0xff9ec8), tint(at(rgeo(1.5, .1, .8, .05), 0, .4, 0), 0xffc6de), tint(at(sph(.34, 12), .8, .55, .3), 0xeaf6ff), tint(at(sph(.22, 12), .45, .6, .5), 0xeaf6ff)),
  block: () => tint(at(new THREE.BoxGeometry(1, 1, 1), 0, .5, 0), 0x2c2a66),
  sign: () => M(tint(rgeo(3, 1.5, .24, .12), 0x1c1530), tint(at(rgeo(2.7, 1.2, .05, .05), 0, 0, .13), 0xff4f9a, .75), tint(at(sph(.26, 12), -.5, .02, .16, 0, 0, 0, [1, 1, .3]), 0xfff6e6, 1), tint(at(sph(.26, 12), .5, .02, .16, 0, 0, 0, [1, 1, .3]), 0xfff6e6, 1), tint(at(cyl(.06, .06, 1.4, 8), 0, -1.4, 0), 0x3a3d78)),
  heartS: () => { const s = new THREE.Shape(); s.moveTo(0, -1); s.bezierCurveTo(-1.45, 0, -.95, 1.1, 0, .45); s.bezierCurveTo(.95, 1.1, 1.45, 0, 0, -1); return M(tint(at(new THREE.ExtrudeGeometry(s, { depth: .3, bevelEnabled: true, bevelSize: .12, bevelThickness: .12, bevelSegments: 3, curveSegments: 14 }), 0, 0, -.15), 0xff5a8a, .45)); },
  train: () => M(...[0, 1, 2].map(i => tint(at(rgeo(1.5, 1.4, 5, .35), 0, 0, i * 5.2), 0xe8ecff)), ...[0, 1, 2].map(i => tint(at(rgeo(1.54, .5, 4.4, .1), 0, .2, i * 5.2), 0xffe0a0, .9)), ...[0, 1, 2].map(i => tint(at(rgeo(1.56, .16, 5, .06), 0, -.35, i * 5.2), 0x4f7cff))),
  torii: () => M(tint(at(cyl(.3, .36, 6.4, 16), -3.4, 0, 0, 0, 0, -.05), 0xe23c3c), tint(at(cyl(.3, .36, 6.4, 16), 3.4, 0, 0, 0, 0, .05), 0xe23c3c), tint(at(rgeo(9.6, .5, .7, .1), 0, 3.5, 0), 0xe23c3c), tint(at(rgeo(10.2, .28, .9, .08), 0, 3.88, 0), 0x231a34), tint(at(rgeo(7.6, .42, .4, .06), 0, 2.2, 0), 0xe23c3c), tint(at(rgeo(.9, 1, .16, .05), 0, 2.86, .1), 0xf4c04a, .25), tint(at(cyl(.46, .5, .8, 16), -3.56, -3.1, 0), 0x231a34), tint(at(cyl(.46, .5, .8, 16), 3.56, -3.1, 0), 0x231a34)),
  bamboo: () => { const g: THREE.BufferGeometry[] = []; for (let k = 0; k < 3; k++) { const x = Math.sin(k * 2.4) * .8, z = Math.cos(k * 2.4) * .8; for (let i = 0; i < 5; i++) g.push(tint(at(cyl(.17, .19, 1.9, 8), x + i * .05 * (k - 1), i * 1.94, z), i % 2 ? 0x4aa06a : 0x3d8f62)); for (let i = 0; i < 7; i++) { const a = i * 1.9 + k; g.push(tint(at(new THREE.ConeGeometry(.24, 1.9, 4), x + Math.cos(a) * .9, 6.4 + i * .5, z + Math.sin(a) * .9, Math.sin(a) * 1.9, 0, -Math.cos(a) * 1.9, [1, 1, .3]), i % 2 ? 0x6cc27a : 0x4aa06a)); } } return M(...g); },
  lantern: () => M(tint(at(sph(.8, 18), 0, 0, 0, 0, 0, 0, [1, 1.15, 1]), 0xff6a3c, .85), tint(at(cyl(.42, .42, .2, 16), 0, .9, 0), 0x231a34), tint(at(cyl(.42, .42, .2, 16), 0, -.9, 0), 0x231a34), tint(at(cyl(.05, .05, .7, 6), 0, -1.3, 0), 0xf4c04a), ...[-.45, 0, .45].map(y => tint(at(tor(.8 * Math.sqrt(1 - (y / .95) ** 2) + .01, .018, 22), 0, y, 0, Math.PI / 2), 0xc23a1c, .4))),
  mask: () => M(tint(at(sph(1.2, 24), 0, 0, 0, 0, 0, 0, [1, .92, .8]), 0xf7f2ff), ...[-1, 1].flatMap(s => [tint(at(sph(.46, 14), s * .86, .84, -.1), 0x1c1530), tint(at(sph(.32, 14), s * .44, .04, .82, 0, 0, s * .5, [1, 1.25, .4]), 0x1c1530), tint(at(sph(.09, 8), s * .42, .12, .97), 0xffe08a, 1)]), tint(at(sph(.13, 10), 0, -.3, .95), 0x1c1530)),
};

export class Backdrop {
  readonly root = new THREE.Group(); private acts: THREE.Group[] = []; private u = { uT: { value: 0 }, uS: { value: 0 }, uManga: { value: 0 }, uNoise: { value: noiseTex() as THREE.Texture } };
  private sky: THREE.ShaderMaterial; private spell: THREE.Mesh; private act = -1; private spellOn = false; private tex = new Map<Motif, THREE.Texture>(); speed = 9;
  constructor(scene: THREE.Scene, private low = false) {
    scene.add(this.root); const U = this.u;
    this.sky = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 vP; void main(){ vP = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }', fragmentShader: SKY, uniforms: { ...U, uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uLow: { value: new THREE.Color() }, uNeb: { value: new THREE.Color() }, uMoon: { value: new THREE.Color() }, uSpell: { value: 0 }, uSpC: { value: new THREE.Color() } } });
    const sk = new THREE.Mesh(new THREE.SphereGeometry(50, 24, 14), this.sky); sk.frustumCulled = false; sk.renderOrder = -10; this.root.add(sk);
    const pg = new THREE.PlaneGeometry(80, 64); pg.rotateX(-Math.PI / 2);
    this.spell = new THREE.Mesh(pg, new THREE.ShaderMaterial({ vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: SPELL, transparent: true, depthWrite: false, uniforms: { ...U, uTex: { value: null }, uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uC: { value: new THREE.Color() }, uO: { value: new THREE.Vector2() }, uK: { value: 0 }, uP: { value: 0 } } }));
    this.spell.position.set(0, -2.6, -4); this.spell.renderOrder = 1; this.spell.visible = false; this.root.add(this.spell);
  }
  private field(g: THREE.Group, geo: THREE.BufferGeometry, n: number, pos: (i: number, r: () => number) => [number, number, number, number, number, number, number, number], pal: Pal, def: 'CITY' | 'BUBBLE' | null = null) {
    let s = 77 + n * 13 + g.children.length * 101; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; if (this.low) n = Math.ceil(n * .55); const a = new Float32Array(n * 4), b = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { const p = pos(i, r); a.set(p.slice(0, 4), i * 4); b.set(p.slice(4), i * 4); }
    const q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', geo.attributes.position); q.setAttribute('normal', geo.attributes.normal); q.setAttribute('color', geo.attributes.color); if (geo.index) q.setIndex(geo.index); q.instanceCount = n; q.setAttribute('iP', new THREE.InstancedBufferAttribute(a, 4)); q.setAttribute('iQ', new THREE.InstancedBufferAttribute(b, 4));
    const bub = def === 'BUBBLE'; const m = new THREE.Mesh(q, new THREE.ShaderMaterial({ vertexShader: PROP_VS, fragmentShader: PROP_FS, side: THREE.DoubleSide, defines: def ? { [def]: 1 } : {}, transparent: bub, depthWrite: !bub, blending: bub ? THREE.CustomBlending : THREE.NormalBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...this.u, uSun: { value: lin(pal.sun) }, uShade: { value: lin(pal.shade) }, uFog: { value: lin(pal.fog) }, uAlpha: { value: .8 } } }));
    m.frustumCulled = false; g.add(m);
  }
  private build(i: number) {
    const g = new THREE.Group(), P = PAL[i], Y = [-13, -26, -15][i]; const pg = new THREE.PlaneGeometry(260, 260, 1, 1); pg.rotateX(-Math.PI / 2);
    const fl = new THREE.Mesh(pg, new THREE.ShaderMaterial({ vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: floorFS(i), uniforms: { ...this.u, uFog: { value: lin(P.fog) } } })); fl.position.set(0, Y, -50); g.add(fl);
    const side = (r: () => number, a: number, b: number) => (r() < .5 ? -1 : 1) * (a + r() * (b - a));
    if (i === 0) {
      this.field(g, GEO.tower(), 16, (k, r) => [side(r, 13, 40), Y + .9, k / 16 * L + r() * 5, .9 + r() * .7, r() * 6, 0, 0, .0], P);
      this.field(g, GEO.duck(), 15, (k, r) => [(r() - .5) * 46, Y + .3, k / 15 * L + r() * 6, .7 + r() * .9, r() * 6, .15, 0, .16], P);
      this.field(g, GEO.soap(), 12, (k, r) => [(r() - .5) * 50, Y + .35, k / 12 * L + r() * 8, .8 + r() * .7, r() * 6, .1, 0, .12], P);
      this.field(g, GEO.roll(), 9, (k, r) => [side(r, 5, 30), Y + 4 + r() * 5, k / 9 * L + r() * 8, .6 + r() * .6, r() * 6, .2, .6, .5], P);
      this.field(g, GEO.bubble(), 60, (_k, r) => [(r() - .5) * 60, Y + 2 + r() * 10, r() * L, .25 + r() * r() * 1.5, 0, 0, 0, .9], P, 'BUBBLE');
    } else if (i === 1) {
      const cols: [number, number][] = []; for (let x = -6; x <= 6; x++) for (let z = 0; z < 11; z++) cols.push([x, z]);
      this.field(g, GEO.block(), cols.length * 2, (k, r) => { const [cx, cz] = cols[Math.floor(k / 2) % cols.length], w = 3.2 + r() * 1.2, near = Math.abs(cx) < 2; return [cx * 12 + (k % 2 ? 2 : -2.1), Y, cz * 14 * (L / 154) + (k % 2 ? 3 : -2.6), w, r() < .5 ? 0 : Math.PI / 2, 0, 0, near ? .8 + r() * 1.7 : 1.4 + r() * 3.8]; }, P, 'CITY');
      this.field(g, GEO.sign(), 16, (k, r) => [side(r, 7, 34), Y + 12 + r() * 7, k / 16 * L + r() * 6, 1 + r() * .8, (r() - .5) * 1.2, 0, 0, .1], P);
      this.field(g, GEO.heartS(), 12, (k, r) => [(r() - .5) * 60, Y + 13 + r() * 7, k / 12 * L + r() * 6, .5 + r() * .6, r() * 6, .7, 0, .6], P);
      this.field(g, GEO.train(), 2, k => [k ? 15 : -21, Y + 9.5, k * 60, 1.1, 0, 0, 0, 0], P);
    } else {
      this.field(g, GEO.torii(), 8, k => [0, Y + 3.4, k / 8 * L, 1.15, 0, 0, 0, 0], P);
      this.field(g, GEO.bamboo(), 120, (_k, r) => [side(r, 8, 52), Y, r() * L, .8 + r() * .55, r() * 6, 0, 0, 0], P);
      this.field(g, GEO.lantern(), 22, (k, r) => [(k % 2 ? 1 : -1) * (7.2 + r()), Y + 4.6 + r() * 1.5, Math.floor(k / 2) / 11 * L, .75, r() * 6, .1, 0, .15], P);
      this.field(g, GEO.mask(), 9, (k, r) => [side(r, 14, 34), Y + 8 + r() * 5, k / 9 * L + r() * 8, 1 + r() * .9, (r() - .5) * .9, 0, 0, .5], P);
    }
    if (i) { const mg = new THREE.PlaneGeometry(200, 200); mg.rotateX(-Math.PI / 2); const mi = new THREE.Mesh(mg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: `varying vec3 vW; ${COM} uniform vec3 uFog; void main(){ vec2 p = vec2(vW.x, vW.z - uS * 1.12); float a = texture2D(uNoise, p * .011 + uT * .004).r * .7 + texture2D(uNoise, p * .034 - uT * .006).r * .4; float k = smoothstep(.46, .86, a); vec3 col = uFog * 1.5 + vec3(.05, .05, .09); ${MAN} gl_FragColor = vec4(col, k * .5); }`, uniforms: { ...this.u, uFog: { value: lin(P.fog) } } })); mi.position.set(0, Y + (i === 1 ? 9 : 6.5), -30); mi.renderOrder = 0; g.add(mi); }
    this.root.add(g); return g;
  }
  set(i: number) { if (i === this.act) return; this.act = i; this.acts[i] ??= this.build(i); this.acts.forEach((g, k) => g && (g.visible = k === i)); const P = PAL[i], u = this.sky.uniforms; u.uTop.value.set(P.top); u.uMid.value.set(P.mid); u.uLow.value.set(P.low); u.uNeb.value.set(P.neb); u.uMoon.value.set(P.moon); }
  /** 符卡背景：on = 图案、颜色、Boss 的位置 */
  card(on: { m: Motif; a: number; b: number; c: number; x: number; z: number } | null) { const u = (this.spell.material as THREE.ShaderMaterial).uniforms; this.spellOn = !!on; if (!on) return; if (!this.tex.has(on.m)) this.tex.set(on.m, motifTex(on.m)); u.uTex.value = this.tex.get(on.m); u.uA.value.set(on.a); u.uB.value.set(on.b); u.uC.value.set(on.c); u.uO.value.set(on.x, on.z); u.uK.value = 0; this.sky.uniforms.uSpC.value.set(on.c); }
  update(dt: number, t: number, manga: number) { const U = this.u; U.uT.value = t; U.uS.value += dt * this.speed; U.uManga.value = manga; const k = (this.spell.material as THREE.ShaderMaterial).uniforms.uK; k.value = this.spellOn ? Math.min(1, k.value + dt / .7) : Math.max(0, k.value - dt / .5); this.spell.visible = k.value > .004; this.sky.uniforms.uSpell.value = k.value; const g = this.acts[this.act]; if (g) g.visible = !(this.spellOn && k.value >= 1 && this.hideUnder); }
  /** 第三人称时符卡背景盖满整个画面，底下的世界就不用画了 */
  hideUnder = true;
  dispose() { this.tex.forEach(t => t.dispose()); this.root.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); }
}
