// ============================================================
// 厕所大战的背景。每个章节一个世界，都从船底下往后流过去：
//   0 瓷砖银河：发光的瓷砖水道，漂着卷纸塔、小黄鸭、肥皂泡
//   1 熬夜城市：深夜的高楼群，窗户一格格亮着，路上是车灯的河
//   2 月下竹海：红灯笼和一座座鸟居排成的路，尽头是大月亮
//   3 隔音棉山谷：地和墙全是尖尖的隔音棉，飘着翘起来的棉块、胶带和折叠桌
//   4 雪地露营：下着雪的夜里，松树、帐篷、篝火
//   5 门口的光：天快亮了，木地板的走廊，一扇扇开着的门漏出暖光
// Boss 宣言符卡时，从 Boss 脚下铺开一张「符卡背景」：旋转的纹样（每个对手用自己的图案），暗底，弹幕最清楚。
// 会动的东西全部在顶点着色器里循环，不占 CPU。
// ============================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { canvasTex, rgeo } from './props';

export type Motif = 'paw' | 'cat' | 'clover' | 'star' | 'pill' | 'maple' | 'lens' | 'ticket' | 'leaf' | 'wave' | 'flake' | 'foam';
const L = 150;                     // 循环长度（米）
const lin = (c: number) => new THREE.Color(c);
interface Pal { top: number; mid: number; low: number; neb: number; sun: number; shade: number; fog: number; moon: number }
const PAL: Pal[] = [
  { top: 0x1a1c5e, mid: 0x3a5fc8, low: 0x7fd6e8, neb: 0xff8fd0, sun: 0xfff2e0, shade: 0x4a5cc0, fog: 0x2b4aa8, moon: 0xffe9b8 },
  { top: 0x0b0a2c, mid: 0x2a1f6e, low: 0xb04a9a, neb: 0x4f7cff, sun: 0xaab8ff, shade: 0x1c1a52, fog: 0x1c1550, moon: 0xcfe0ff },
  { top: 0x1a0a30, mid: 0x5a1c56, low: 0xe8684a, neb: 0xffb02e, sun: 0xffecd2, shade: 0x4a3a86, fog: 0x42194e, moon: 0xffe2a0 },
  { top: 0x1c1440, mid: 0x4a3a9a, low: 0xc890d8, neb: 0xff9ec0, sun: 0xfff0e6, shade: 0x5a4aa8, fog: 0x37296e, moon: 0xffd8f0 },
  { top: 0x120e3c, mid: 0x4326a0, low: 0x8f6ae0, neb: 0x6a8cff, sun: 0xfff0e0, shade: 0x5a6ad0, fog: 0x3a2c8c, moon: 0xfff6e0 },
  { top: 0x3a4a9a, mid: 0xd88aa8, low: 0xffd89a, neb: 0xffc0b0, sun: 0xfff2d8, shade: 0x8a6aa0, fog: 0xa8688a, moon: 0xffffff },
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
      case 'leaf': c.moveTo(0, -1); c.bezierCurveTo(.85, -.6, .85, .4, 0, 1); c.bezierCurveTo(-.85, .4, -.85, -.6, 0, -1); c.moveTo(0, -.8); c.lineTo(0, 1.15); for (const y of [-.35, .05, .45]) { c.moveTo(-.42, y - .22); c.lineTo(0, y); c.lineTo(.42, y - .22); } break;
      case 'wave': c.moveTo(-.95, .2); c.bezierCurveTo(-.9, -1.15, .9, -1.15, .95, .2); for (let i = 0; i < 4; i++) c.quadraticCurveTo(.95 - i * .475 - .12, .55, .95 - (i + 1) * .475, .2); c.closePath(); for (const x of [-.45, 0, .45]) { c.moveTo(x, .45); c.quadraticCurveTo(x + .14, .75, x, 1.05); } break;
      case 'flake': for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; c.moveTo(0, 0); c.lineTo(Math.cos(a), Math.sin(a)); for (const q of [-.45, .45]) { c.moveTo(Math.cos(a) * .58, Math.sin(a) * .58); c.lineTo(Math.cos(a) * .58 + Math.cos(a + q * 1.8) * .34, Math.sin(a) * .58 + Math.sin(a + q * 1.8) * .34); } } c.moveTo(.2, 0); c.arc(0, 0, .2, 0, 7); break;
      case 'foam': c.rect(-.85, -.85, 1.7, 1.7); c.moveTo(-.85, -.85); c.lineTo(.85, .85); c.moveTo(.85, -.85); c.lineTo(-.85, .85); break;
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
  // 隔音棉：一格一格的四棱锥，棱上有光
  `vec3 surf(vec2 p, float dist){ vec2 t = p / 2.3; vec2 id = floor(t), f = fract(t) - .5; vec2 a = abs(f); float side = a.x > a.y ? (f.x > 0. ? .62 : .95) : (f.y > 0. ? .42 : 1.25); float h = 1. - 2. * max(a.x, a.y); float r = fract(sin(dot(floor(id / 4.), vec2(12.9, 78.2))) * 43758.5); vec3 c = mix(vec3(.17, .145, .42), vec3(.25, .155, .46), step(.6, r)); if (r > .9) c = vec3(.38, .17, .40);
    float aa = .03 + dist * .0012; c *= mix(.8, side, smoothstep(.0, aa * 2., abs(a.x - a.y)) ) * (.55 + .6 * h); c += vec3(.32, .26, .52) * smoothstep(aa, 0., abs(a.x - a.y)) * h * .5; vec2 b = abs(fract(t / 4.) - .5); c = mix(c, vec3(.03, .022, .09), smoothstep(.485 - aa * .3, .5, max(b.x, b.y)));
    vec2 q = fract(p / vec2(19., 27.)) - .5; q = mat2(.8, -.6, .6, .8) * q; float tp = step(abs(q.x), .22) * step(abs(q.y), .035); c = mix(c, vec3(.52, .44, .30) * (.8 + .2 * step(.5, fract(q.x * 60.))), tp * .8); return c; }`,
  // 雪地：起伏的雪，亮晶晶，一行小脚印
  `vec3 surf(vec2 p, float dist){ float a = texture2D(uNoise, p * .013).r, b = texture2D(uNoise, p * .06).g; vec3 c = mix(vec3(.17, .16, .46), vec3(.44, .46, .82), smoothstep(.25, .8, a * .75 + b * .3)); c += vec3(.10, .09, .16) * smoothstep(.45, .7, texture2D(uNoise, p * .028 + 3.).r); float sp = texture2D(uNoise, p * .35).a; c += sp * sp * .5 * (.6 + .4 * sin(uT * 3. + p.x * 9.)); float px = p.x - 3.4 * sin(p.y * .09); vec2 f = vec2(px - (step(1., mod(p.y / 1.5, 2.)) * 1. - .5) * .8, (fract(p.y / 1.5) - .5) * 1.5); c *= 1. - .34 * smoothstep(.38, .28, length(f * vec2(1.1, .8)));
    vec2 cp = vec2(mod(p.x + 17., 34.) - 17., mod(p.y + 6., 37.5) - 18.75); float fr = length(vec2(abs(cp.x) - 11., cp.y)); c += vec3(1., .46, .14) * exp(-fr * .34) * (.55 + .1 * sin(uT * 9. + floor(p.y / 37.5))); return c; }`,
  // 木地板走廊
  `vec3 surf(vec2 p, float dist){ float k = floor(p.x / 1.5); float o = fract(sin(k * 17.3) * 91.7) * 11.; float l = floor((p.y + o) / 9.); float r = fract(sin(k * 12.9 + l * 78.2) * 43758.5); float g = texture2D(uNoise, vec2(p.x * .22 + r * 5., p.y * .02)).g; vec3 c = mix(vec3(.24, .13, .13), vec3(.42, .24, .18), r * .55 + g * .6); float aa = .02 + dist * .0012; float e = max(smoothstep(.5 - aa, .5, abs(fract(p.x / 1.5) - .5)), smoothstep(.5 - aa * .3, .5, abs(fract((p.y + o) / 9.) - .5))); c *= 1. - .55 * e;
    float z = mod(p.y, 25.) - 12.5; float s = sign(sin(floor(p.y / 25.) * 3.14159 + 1.57)); float w = abs(p.x); float lt = smoothstep(9., 2., abs(z + (w - 14.) * .5)) * smoothstep(30., 6., abs(p.x * s - 14.)); c += vec3(1., .66, .32) * lt * .42; c += vec3(.16, .09, .08); return c; }`,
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
void main(){ vec3 N = normalize(vN), V = normalize(cameraPosition - vW); if (dot(N, V) < 0.) N = -N; float l = dot(N, normalize(vec3(-.45, .75, .5))) * .5 + .5; float lk = smoothstep(.15, .95, l); vec3 col = vC.rgb * mix(uShade * .75 + .14, uSun, lk) * .62; col += pow(1. - clamp(dot(N, V), 0., 1.), 3.) * uSun * .35 * (vC.rgb + .2); vec3 H = normalize(V + normalize(vec3(-.45, .75, .5))); col += pow(max(dot(N, H), 0.), 60.) * .5 * uSun; col = mix(col, vC.rgb * 1.6, vC.a);
#ifdef CITY
  if (N.y < .5) { vec2 g = vec2(abs(N.x) > .5 ? vO.z : vO.x, vO.y); vec2 c = g / vec2(.62, .8); vec2 id = floor(c), f = fract(c); float r = fract(sin(dot(id + vR * 37., vec2(12.9, 78.2))) * 43758.5), on = step(.52, r) * step(.16, f.x) * step(f.x, .84) * step(.2, f.y) * step(f.y, .8); float tw = step(.985, fract(r * 57. + uT * .02)); vec3 wc = r > .92 ? vec3(1., .35, .7) : r > .78 ? vec3(.35, .75, 1.) : vec3(1., .72, .4); float fw = max(fwidth(c.x), fwidth(c.y)), fd = smoothstep(.9, .35, fw); col = mix(col, wc * (.55 + .5 * r), on * (1. - tw) * fd * exp(-length(vW - cameraPosition) * .004)); col += vec3(.20, .13, .16) * (1. - fd); } else { vec2 e = abs(vO.xz) / vS; float m = max(e.x, e.y); vec3 nc = vR > .66 ? vec3(1., .3, .62) : vR > .33 ? vec3(.3, .7, 1.) : vec3(.62, .42, 1.); col = vec3(.075, .065, .19); col = mix(col, vec3(.13, .11, .3), step(.10, fract(e.x * 4.)) * step(.10, fract(e.y * 4.)) * step(m, .4)); col += nc * (smoothstep(.022, .012, abs(m - .46))) * .42; float ac = step(length(e - vec2(.22, .2)), .09); col = mix(col, vec3(.16, .14, .32), ac); }
#endif
  float d = length(vW - cameraPosition); col = mix(uFog, col, exp(-max(d - 16., 0.) * .014)); ${MAN}
#ifdef BUBBLE
  float r = 1. - clamp(dot(N, V), 0., 1.); vec3 ir = .5 + .5 * cos(6.283 * (r * 1.3 + vR + vec3(0., .33, .67))); float a = (pow(r, 2.4) * .8 + pow(max(dot(N, H), 0.), 90.)) * uAlpha; gl_FragColor = vec4(mix(ir, vec3(1.), .35) * a, a * .25); return;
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

/** 四棱锥要平面法线，不然棱会糊掉 */
const flat = (g: THREE.BufferGeometry) => { const q = g.index ? g.toNonIndexed() : g; q.computeVertexNormals(); return q; };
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
  panel: () => { const g: THREE.BufferGeometry[] = [tint(rgeo(3, 3, .34, .06), 0x6e64b8)]; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const q = new THREE.ConeGeometry(.5, .5, 4); q.rotateY(Math.PI / 4); q.rotateX(Math.PI / 2); g.push(tint(at(flat(q), (i - 1.5) * .72, (j - 1.5) * .72, .4), (i + j) % 2 ? 0xa79ef0 : 0x8d84dc, .1)); } return M(...g); },
  foamB: () => { const g: THREE.BufferGeometry[] = [tint(at(rgeo(3.96, 6, 3.96, .1), 0, -3, 0), 0x7a70cc, .06)]; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const q = new THREE.ConeGeometry(.7, .8, 4); q.rotateY(Math.PI / 4); g.push(tint(at(flat(q), (i - 1.5) * .98, .4, (j - 1.5) * .98), (i + j) % 2 ? 0xb0a6fa : 0x988ee6, .1)); } return M(...g); },
  tape: () => M(tint(at(tor(1, .34, 34), 0, 0, 0, 0, 0, 0, [1, 1, 1.5]), 0xf2dca4), tint(at(tor(.66, .1, 30), 0, 0, 0, 0, 0, 0, [1, 1, 4.6]), 0xb98a5e), tint(at(rgeo(.9, 1.9, .04, .02), 1.16, -.95, 0, 0, Math.PI / 2), 0xf6e6b8)),
  table: () => M(tint(rgeo(3.6, .16, 2, .07), 0xf6ead8), tint(at(rgeo(3.64, .06, 2.04, .03), 0, -.05, 0), 0xc89a6a), ...[-1, 1].flatMap(s => [tint(at(cyl(.05, .05, 2.5, 8), s * 1.2, -1.15, .82, 0, 0, s * .32), 0xb8c0dc), tint(at(cyl(.05, .05, 2.5, 8), s * 1.2, -1.15, -.82, 0, 0, s * .32), 0xb8c0dc), tint(at(cyl(.04, .04, 1.7, 8), s * 1.55, -2.2, 0, Math.PI / 2), 0xb8c0dc)]), tint(at(rgeo(1, .06, .7, .03), .4, .13, .1, 0, .3), 0x3a3f6e), tint(at(rgeo(1, .66, .05, .03), .32, .44, -.24, -.25, .3), 0x8fb8ff, .5)),
  pine: () => M(tint(at(cyl(.24, .32, 1.6, 10), 0, .8, 0), 0x5a3a34), ...[[2.1, 2.6, 2.2], [1.7, 2.3, 3.7], [1.2, 2.1, 5.1]].flatMap(([r, h, y]) => [tint(at(new THREE.ConeGeometry(r, h, 14), 0, y, 0), 0x3a5c9c, .12), tint(at(new THREE.ConeGeometry(r * .9, h * .84, 14), 0, y + h * .1, 0), 0xe4e8ff, .42)])),
  tent: () => { const s = new THREE.Shape(); s.moveTo(-1.7, 0); s.quadraticCurveTo(-.7, 1.2, 0, 2.3); s.quadraticCurveTo(.7, 1.2, 1.7, 0); s.closePath(); const d = new THREE.Shape(); d.moveTo(-.62, 0); d.quadraticCurveTo(-.24, .8, 0, 1.35); d.quadraticCurveTo(.24, .8, .62, 0); d.closePath(); return M(tint(at(new THREE.ExtrudeGeometry(s, { depth: 3.2, bevelEnabled: true, bevelSize: .08, bevelThickness: .08, bevelSegments: 2, curveSegments: 10 }), 0, 0, -1.6), 0xff9a5c, .32), tint(at(new THREE.ShapeGeometry(d), 0, .02, 1.72), 0xffe0a0, 1), tint(at(sph(.14, 10), 0, 2.42, 1.6), 0xffd25a, .5)); },
  fire: () => M(...[0, 1, 2, 3, 4].map(i => tint(at(cyl(.15, .15, 1.6, 8), Math.cos(i * 1.257) * .3, .2, Math.sin(i * 1.257) * .3, Math.sin(i * 1.257) * 1.1, 0, -Math.cos(i * 1.257) * 1.1), 0x7a4a34)), ...[0, 1, 2, 3, 4, 5, 6].map(i => tint(at(sph(.24, 8), Math.cos(i * .9) * 1.05, .08, Math.sin(i * .9) * 1.05), 0x9a96c0, .2)), tint(at(new THREE.ConeGeometry(.62, 1.7, 12), 0, .95, 0), 0xffa040, 1), tint(at(new THREE.ConeGeometry(.34, 1.2, 10), .05, .8, .1), 0xffd25a, 1), tint(at(new THREE.ConeGeometry(.26, .9, 10), -.34, .6, 0, 0, 0, .3), 0xff9a3a, 1), tint(at(new THREE.ConeGeometry(.24, .8, 10), .36, .55, -.05, 0, 0, -.3), 0xff8a2e, 1)),
  log: () => M(tint(at(cyl(.5, .5, 3.4, 18), 0, .45, 0, 0, 0, Math.PI / 2), 0x8a5a40), ...[-1, 1].map(s => tint(at(cyl(.44, .44, .06, 18), s * 1.7, .45, 0, 0, 0, Math.PI / 2), 0xe8c088)), tint(at(rgeo(3, .2, .74, .1), 0, .9, 0), 0xf0f2ff)),
  flakeB: () => tint(sph(1, 8), 0xaaa6ea, .2),
  door: () => M(tint(at(rgeo(.4, 7.4, .5, .08), -2.3, 3.7, 0), 0xf6e6d2), tint(at(rgeo(.4, 7.4, .5, .08), 2.3, 3.7, 0), 0xf6e6d2), tint(at(rgeo(5, .44, .5, .08), 0, 7.5, 0), 0xf6e6d2), tint(at(new THREE.BoxGeometry(4.2, 7.2, .06), 0, 3.65, -.1), 0xffd38a, .95), tint(at(rgeo(3.9, 7, .2, .08), -3.2, 3.6, 1.7, 0, 1.15), 0xd88a5a), tint(at(rgeo(1.4, 2.2, .06, .04), -3.12, 5.2, 1.86, 0, 1.15), 0xc27448), tint(at(rgeo(1.4, 2.2, .06, .04), -3.12, 2.3, 1.86, 0, 1.15), 0xc27448), tint(at(sph(.18, 12), -2.5, 3.6, 3.3), 0xffd25a, .3), tint(at(rgeo(2.4, .1, 1.3, .06), 0, .06, 1.2), 0xff8fb0)),
  bowl: () => M(tint(at(new THREE.LatheGeometry([[0, 0], [.4, 0], [.44, .12], [.9, .5], [1.05, .9], [.98, .9], [.84, .56], [0, .5]].map(p => new THREE.Vector2(p[0], p[1])), 28), 0, 0, 0), 0xfff2e4), tint(at(cyl(.92, .88, .06, 28), 0, .74, 0), 0xe89a4a), tint(at(sph(.24, 14), -.3, .8, .2, 0, 0, 0, [1.2, .5, 1]), 0xfff6e0), tint(at(sph(.12, 10), -.3, .88, .2), 0xff9a2e), tint(at(cyl(.035, .03, 2, 6), .6, 1.1, -.1, .5, 0, -.9), 0xb0603a), tint(at(cyl(.035, .03, 2, 6), .6, 1.1, .1, .5, 0, -.9), 0xb0603a)),
  petal: () => tint(at(sph(1, 10), 0, 0, 0, 0, 0, 0, [1, .12, .7]), 0xffd0dc, .25),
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
    const g = new THREE.Group(), P = PAL[i], Y = [-13, -26, -15, -14, -14, -15][i]; const pg = new THREE.PlaneGeometry(260, 260, 1, 1); pg.rotateX(-Math.PI / 2);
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
    } else if (i === 3) {
      const nx = 7, nz = 18; this.field(g, GEO.foamB(), nx * 2 * nz, (k, r) => { const c = k % (nx * 2), x = (c < nx ? -1 : 1) * (16.5 + (c % nx) * 8), z = Math.floor(k / (nx * 2)); return [x, Y + .6 + r() * r() * 4.5 + (c % nx) * 1.3, z * (L / nz), 2.08, 0, 0, 0, 0]; }, P);
      this.field(g, GEO.panel(), 16, (k, r) => [(r() - .5) * 44, Y + 2.5 + r() * 6, k / 16 * L + r() * 6, .6 + r() * .7, r() * 6, .25, .7, .5], P);
      this.field(g, GEO.tape(), 11, (k, r) => [(r() - .5) * 46, Y + 2 + r() * 6, k / 11 * L + r() * 8, .7 + r() * .6, r() * 6, .4, .5, .5], P);
      this.field(g, GEO.table(), 7, (k, r) => [side(r, 5, 19), Y + 5 + r() * 3, k / 7 * L + r() * 8, 1.1 + r() * .4, r() * 6, .12, .25, .5], P);
      this.field(g, GEO.bubble(), 26, (_k, r) => [(r() - .5) * 56, Y + 2 + r() * 9, r() * L, .15 + r() * r() * .7, 0, 0, 0, .9], P, 'BUBBLE');
    } else if (i === 4) {
      this.field(g, GEO.pine(), 90, (_k, r) => [side(r, 15, 58), Y - .3, r() * L, 1.1 + r() * 1.1, r() * 6, 0, 0, 0], P);
      this.field(g, GEO.tent(), 8, (k, r) => [(k % 2 ? 1 : -1) * (17 + r() * 3), Y, k / 8 * L + r() * 3, 1.7, (k % 2 ? -1 : 1) * (1.0 + r() * .4), 0, 0, 0], P);
      this.field(g, GEO.fire(), 4, k => [(k % 2 ? 1 : -1) * 11, Y, k / 4 * L + 18.75, 1.7, 0, 0, 0, 0], P); this.field(g, GEO.log(), 8, k => [(k % 4 < 2 ? -1 : 1) * 11 + (k % 2 ? 4 : -4), Y, Math.floor(k / 2) / 4 * L + 18.75 + (k % 2 ? 1 : -.6), 1.2, k % 2 ? 1.2 : 1.9, 0, 0, 0], P);
      this.field(g, GEO.flakeB(), 150, (_k, r) => [(r() - .5) * 60, Y + .5 + r() * 5, r() * L, .05 + r() * .05, 0, 0, 0, 1], P);
    } else if (i === 5) {
      this.field(g, GEO.door(), 6, k => [(k % 2 ? 1 : -1) * 14.5, Y, k / 6 * L, 1.35, (k % 2 ? -1 : 1) * .42, 0, 0, 0], P);
      this.field(g, GEO.duck(), 6, (k, r) => [side(r, 5, 11), Y + .9, k / 6 * L + r() * 9, .7, r() * 6, .1, 0, 0], P); this.field(g, GEO.bowl(), 6, (k, r) => [side(r, 6, 12), Y, k / 6 * L + r() * 8 + 10, 1.3, r() * 6, 0, 0, 0], P);
      this.field(g, GEO.petal(), 110, (_k, r) => [(r() - .5) * 56, Y + 1 + r() * 6, r() * L, .1 + r() * .16, r() * 6, .5, 1.2, 1], P); this.field(g, GEO.bubble(), 22, (_k, r) => [(r() - .5) * 50, Y + 2 + r() * 9, r() * L, .2 + r() * r() * .9, 0, 0, 0, .9], P, 'BUBBLE');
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
