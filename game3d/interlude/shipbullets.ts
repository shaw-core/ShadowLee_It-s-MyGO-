// ============================================================
// 弹幕的画法：所有子弹一次 draw call。每颗是一张朝着镜头的小方片，形状从一张「数据图集」里取：
//   R = 白芯，G = 本体颜色，B = 高光，A = 覆盖（包含深色描边）。
// 预乘混合：同一张方片里，本体不透明、外圈光晕叠加——再密也看得清每一颗的边。
// ============================================================
import * as THREE from 'three';

export const SHAPES = ['dot', 'q', 'star', 'big', 'bar', 'scale', 'petal', 'maple', 'note', 'capsule', 'ofuda', 'drop', 'claw', 'clover', 'heart', 'shard', 'paw', 'slice', 'dart', 'plus', 'cross', 'ring', 'crest', 'bamboo'] as const;
export type Shape = typeof SHAPES[number];
export const CELL = Object.fromEntries(SHAPES.map((s, i) => [s, i])) as Record<Shape, number>;
const N = 128, COLS = 8, ROWS = 3, FIT = .78;
type P2 = (c: CanvasRenderingContext2D) => void;
const poly = (n: number, r1: number, r2: number, off = 0): P2 => c => { c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = off + i * Math.PI / n, r = i % 2 ? r2 : r1; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); };
const circ = (r: number, x = 0, y = 0): P2 => c => { c.beginPath(); c.arc(x, y, r, 0, 7); };
const heart: P2 = c => { c.beginPath(); c.moveTo(0, .92); c.bezierCurveTo(-1.35, 0, -.9, -1.05, 0, -.42); c.bezierCurveTo(.9, -1.05, 1.35, 0, 0, .92); };
const scaleP: P2 = c => { c.beginPath(); c.moveTo(1, 0); c.bezierCurveTo(.45, .62, -.4, .8, -.9, .5); c.quadraticCurveTo(-.55, 0, -.9, -.5); c.bezierCurveTo(-.4, -.8, .45, -.62, 1, 0); };
const petal: P2 = c => { c.beginPath(); c.moveTo(-.95, 0); c.bezierCurveTo(-.5, .75, .5, .95, .95, .38); c.lineTo(.62, 0); c.lineTo(.95, -.38); c.bezierCurveTo(.5, -.95, -.5, -.75, -.95, 0); };
const maple: P2 = c => { c.beginPath(); const a = [[0, 1], [.16, .52], [.5, .76], [.44, .4], [.95, .42], [.7, .12], [.98, -.12], [.52, -.22], [.62, -.62], [.2, -.4], [0, -1], [-.2, -.4], [-.62, -.62], [-.52, -.22], [-.98, -.12], [-.7, .12], [-.95, .42], [-.44, .4], [-.5, .76], [-.16, .52]]; a.forEach(([x, y]) => c.lineTo(x, -y)); c.closePath(); };
const note: P2 = c => { c.beginPath(); c.ellipse(-.3, .62, .42, .32, -.4, 0, 7); c.moveTo(.1, .55); c.lineTo(.1, -.95); c.quadraticCurveTo(.3, -.55, .8, -.4); c.quadraticCurveTo(.55, -.1, .7, .2); c.quadraticCurveTo(.5, -.15, .02, -.2); };
const ofuda: P2 = c => { c.beginPath(); c.roundRect(-.98, -.56, 1.96, 1.12, .1); };
const drop: P2 = c => { c.beginPath(); c.moveTo(-1, 0); c.bezierCurveTo(-.3, .2, 0, .72, .45, .62); c.arc(.42, 0, .6, 1.4, -1.4, true); c.bezierCurveTo(0, -.72, -.3, -.2, -1, 0); };
const claw: P2 = c => { c.beginPath(); c.moveTo(1, -.1); c.quadraticCurveTo(.1, -1.05, -1, -.5); c.quadraticCurveTo(-.05, -.42, 1, -.1); c.moveTo(1, .1); };
const clover: P2 = c => { c.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; c.save(); c.rotate(a); c.moveTo(0, 0); c.bezierCurveTo(.2, .7, .75, .75, .9, .28); c.quadraticCurveTo(.82, .05, .78, 0); c.quadraticCurveTo(.82, -.05, .9, -.28); c.bezierCurveTo(.75, -.75, .2, -.7, 0, 0); c.restore(); } };
const paw: P2 = c => { c.beginPath(); c.ellipse(0, .34, .58, .48, 0, 0, 7); for (const [x, y] of [[-.72, -.12], [-.28, -.6], [.28, -.6], [.72, -.12]]) { c.moveTo(x + .24, y); c.ellipse(x, y, .24, .3, 0, 0, 7); } };
const slice: P2 = c => { c.beginPath(); c.moveTo(-.95, -.36); c.quadraticCurveTo(0, .02, .95, -.36); c.bezierCurveTo(1.05, .5, .4, .85, 0, .85); c.bezierCurveTo(-.4, .85, -1.05, .5, -.95, -.36); };
const plus = (w: number): P2 => c => { c.beginPath(); c.roundRect(-.95, -w, 1.9, w * 2, .12); c.roundRect(-w, -.95, w * 2, 1.9, .12); };
/** [路径, 白芯, 高光] */
const DRAW: Record<Shape, [P2, P2 | null, P2 | null]> = {
  dot: [circ(1), circ(.56), circ(.2, -.3, -.34)], q: [circ(1), c => { c.beginPath(); c.arc(0, -.3, .4, Math.PI * 1.05, Math.PI * 2.42); c.quadraticCurveTo(.02, .16, 0, .3); c.moveTo(0, .66); c.lineTo(0, .67); }, null],
  star: [poly(5, 1, .5, -Math.PI / 2), poly(5, .62, .32, -Math.PI / 2), null], big: [circ(1), c => { c.beginPath(); c.arc(0, 0, .72, 3.4, 4.6); }, circ(.16, -.38, -.42)],
  bar: [circ(1), null, null], capsule: [circ(1), null, null], bamboo: [circ(1), null, null],
  scale: [scaleP, c => { c.save(); c.scale(.56, .5); scaleP(c); c.restore(); }, null], petal: [petal, c => { c.save(); c.translate(-.12, 0); c.scale(.55, .5); petal(c); c.restore(); }, null],
  maple: [maple, c => { c.save(); c.scale(.46, .46); maple(c); c.restore(); }, null], note: [note, c => { c.beginPath(); c.ellipse(-.3, .62, .22, .16, -.4, 0, 7); }, null],
  ofuda: [ofuda, c => { c.beginPath(); c.roundRect(-.8, -.38, 1.6, .76, .05); }, null], drop: [drop, circ(.34, .42, 0), circ(.12, .3, -.2)], claw: [claw, c => { c.save(); c.translate(-.05, -.14); c.scale(.62, .6); claw(c); c.restore(); }, null],
  clover: [clover, c => { c.save(); c.scale(.5, .5); clover(c); c.restore(); }, null], heart: [heart, c => { c.save(); c.scale(.5, .5); heart(c); c.restore(); }, null],
  shard: [c => { c.beginPath(); c.moveTo(1, 0); c.lineTo(-.7, .8); c.lineTo(-.45, -.62); c.closePath(); }, null, null], paw: [paw, null, null],
  slice: [slice, c => { c.beginPath(); for (const a of [-.8, 0, .8]) { c.moveTo(a * .12, -.02); c.lineTo(a * .62, .6 - Math.abs(a) * .16); } }, null],
  dart: [c => { c.beginPath(); c.moveTo(1, 0); c.lineTo(-.3, .5); c.lineTo(-1, 0); c.lineTo(-.3, -.5); c.closePath(); }, c => { c.beginPath(); c.moveTo(.8, 0); c.lineTo(-.25, .26); c.lineTo(-.8, 0); c.lineTo(-.25, -.26); c.closePath(); }, null],
  plus: [plus(.34), plus(.14), null], cross: [c => { c.save(); c.rotate(Math.PI / 4); plus(.24)(c); c.restore(); }, c => { c.save(); c.rotate(Math.PI / 4); c.scale(.82, .82); plus(.1)(c); c.restore(); }, null],
  ring: [circ(1), null, null], crest: [c => { c.beginPath(); c.arc(0, 0, 1, -.9, .9); c.arc(-.5, 0, 1, .72, -.72, true); c.closePath(); }, null, null],
};
const STROKED: Partial<Record<Shape, number>> = { q: .26, big: .16, slice: .1 };
let atlas: THREE.DataTexture | null = null;
function atlasTex() {
  if (atlas) return atlas; const W = N * COLS, H = N * ROWS;
  const lay = (f: (c: CanvasRenderingContext2D, s: Shape) => void) => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d', { willReadFrequently: true })!; SHAPES.forEach((s, i) => { c.save(); c.translate((i % COLS + .5) * N, (Math.floor(i / COLS) + .5) * N); c.scale(N / 2 * FIT, N / 2 * FIT); c.fillStyle = c.strokeStyle = '#fff'; c.lineJoin = c.lineCap = 'round'; f(c, s); c.restore(); }); return c.getImageData(0, 0, W, H).data; };
  const cov = lay((c, s) => { DRAW[s][0](c); c.lineWidth = .3; c.stroke(); c.fill(s === 'clover' || s === 'note' || s === 'paw' ? 'nonzero' : 'nonzero'); });
  const body = lay((c, s) => { DRAW[s][0](c); c.fill(); });
  const core = lay((c, s) => { const p = DRAW[s][1]; if (!p) return; const st = STROKED[s]; if (st) { c.lineWidth = st; p(c); c.stroke(); return; } c.globalAlpha = .34; for (const k of [1.12, 1, .88, .74]) { c.save(); c.scale(k, k); p(c); c.fill(); c.restore(); } });
  const hi = lay((c, s) => { const p = DRAW[s][2]; if (p) { p(c); c.fill(); } });
  const d = new Uint8Array(W * H * 4); for (let i = 0; i < W * H; i++) { const j = i * 4; d[j] = core[j + 3]; d[j + 1] = body[j + 3]; d[j + 2] = hi[j + 3]; d[j + 3] = cov[j + 3]; }
  atlas = new THREE.DataTexture(d, W, H, THREE.RGBAFormat); atlas.generateMipmaps = true; atlas.minFilter = THREE.LinearMipmapLinearFilter; atlas.magFilter = THREE.LinearFilter; atlas.anisotropy = 4; atlas.needsUpdate = true; return atlas;
}
const VS = `attribute vec4 iA, iB, iC; uniform float uPad, uBorn; varying vec2 vL, vH, vP; varying vec4 vC; varying float vK, vS, vB;
void main(){ vec4 c = viewMatrix * vec4(iA.xyz, 1.); vec3 dv = mat3(viewMatrix) * vec3(cos(iA.w), 0., sin(iA.w)); float L = length(dv.xy); vec2 d = L > 1e-3 ? dv.xy / L : vec2(0., 1.);
  float b = clamp(iC.w * 5.5, 0., 1.); vB = mix(1., b, uBorn); float s = mix(1., mix(2.6, 1., b * (2. - b)), uBorn); vec2 h = vec2(mix(iC.z, iC.y, clamp(L * 1.15, .3, 1.)), iC.z) * s; vec2 pad = h * 1.32 + uPad * s; vec2 q = position.xy * pad;
  c.xy += d * q.x + vec2(-d.y, d.x) * q.y; vL = q; vH = h; vP = pad; vC = iB; vK = iC.x; vS = iC.w; gl_Position = projectionMatrix * c; }`;
const FS = `varying vec2 vL, vH, vP; varying vec4 vC; varying float vK, vS, vB; uniform sampler2D uAtlas; uniform float uHalo, uAlpha, uTime;
void main(){ vec4 m; vec2 u = vL / vH; float mode = floor(vK + .5);
  bool bar = mode == ${CELL.bar}. || mode == ${CELL.capsule}. || mode == ${CELL.bamboo}.;
  if (bar) { float r = mode == ${CELL.bamboo}. ? vH.y * .55 : vH.y; vec2 q = abs(vL) - (vH - r); float sd = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r, aa = fwidth(sd) + 1e-5; m.a = smoothstep(aa, -aa, sd - vH.y * .28); m.g = smoothstep(aa, -aa, sd); m.r = smoothstep(aa * 1.5, -aa, sd + vH.y * .52); m.b = 0.;
    if (mode == ${CELL.capsule}.) { m.r = max(m.r * .45, m.g * smoothstep(-aa, aa, vL.x)); m.b = smoothstep(aa, -aa, abs(vL.y - vH.y * .4) - vH.y * .12) * step(abs(vL.x), vH.x * .7); }
    if (mode == ${CELL.bamboo}.) { float n = abs(fract(u.x * 1.5 + .5) - .5); m.g *= smoothstep(.03, .07, n); m.r = smoothstep(.2, 0., abs(u.y + .3)) * m.g * .55; }
  } else if (mode == ${CELL.ring}.) { float r = length(u), aa = fwidth(r); m = vec4(0., 1., 0., smoothstep(aa, -aa, abs(r - .9) - .06)); }
  else { vec2 cell = vec2(mod(mode, ${COLS}.), floor(mode / ${COLS}.)); vec2 w = u * ${FIT.toFixed(2)} * .5; w.y = -w.y; vec2 uv = (cell + clamp(w, -.492, .492) + .5) / vec2(${COLS}., ${ROWS}.); m = textureGrad(uAtlas, uv, dFdx(w) / vec2(${COLS}., ${ROWS}.), dFdy(w) / vec2(${COLS}., ${ROWS}.)); if (max(abs(w.x), abs(w.y)) > .495) m = vec4(0.); }
  vec3 col = vC.rgb; vec3 rim = col * col * .08 + vec3(.012, .006, .03); vec3 body = mix(rim, col * (mode == ${CELL.big}. ? .5 + .75 * smoothstep(.35, 1., length(u)) : 1.12), m.g); if (mode == ${CELL.q}.) body = mix(rim, vec3(1.15), m.g); body = mix(body, mode == ${CELL.q}. ? mix(vec3(.34, .16, .85), col * .5, step(.02, 1. - min(col.r, min(col.g, col.b)))) : vec3(1.32) + col * .25, m.r); body = mix(body, vec3(1.6), m.b);
  float d = length(vL / vP), h = max(0., 1. - d); h = h * h * uHalo * vB; float a = m.a * uAlpha * vB; if (mode == ${CELL.big}.) a *= .55 + .45 * smoothstep(.45, .95, length(u));
  if (vC.a > .02) { float g = dot(col, vec3(.3, .6, .1)), dots = step(.42, length(fract(gl_FragCoord.xy * mat2(.7071, -.7071, .7071, .7071) / 5.) - .5)); body = vec3(mix(.12, .75, 1. - m.g * .8)); a = m.a * mix(1., max(1. - m.g, dots * .35) * .6, vC.a); h = 0.; body *= .7 + g * .3; }
  if (a + h < .003) discard; gl_FragColor = vec4(body * a + col * h * (1. - a * .6), a); }`;
const FULL = `varying vec2 vL, vH, vP; varying vec4 vC; varying float vK, vS, vB; uniform sampler2D uAtlas; uniform float uHalo, uAlpha, uTime;
void main(){ vec2 u = vL / vH * .5; float a = 0.; vec3 c = vec3(0.); if (max(abs(u.x), abs(u.y)) < .5) { vec4 t = textureGrad(uAtlas, vec2((floor(vK + .5) + u.x + .5) / 8., u.y + .5), dFdx(u) / vec2(8., 1.), dFdy(u)); a = t.a * uAlpha; c = t.rgb * a; } float h = max(0., 1. - length(vL / vP)); h *= h * uHalo; if (a + h < .003) discard; gl_FragColor = vec4(c + vC.rgb * h * (1. - a), a); }`;

export class BulletLayer {
  readonly mesh: THREE.Mesh; readonly mat: THREE.ShaderMaterial; private a: Float32Array; private b: Float32Array; private c: Float32Array; private n = 0; private at: THREE.InstancedBufferAttribute[]; private geo: THREE.InstancedBufferGeometry;
  constructor(parent: THREE.Object3D, readonly max: number, o: { halo?: number; pad?: number; alpha?: number; order?: number; born?: number; tex?: THREE.Texture } = {}) {
    const g = this.geo = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = new Float32Array(max * 4); this.b = new Float32Array(max * 4); this.c = new Float32Array(max * 4); this.at = [this.a, this.b, this.c].map((d, i) => { const q = new THREE.InstancedBufferAttribute(d, 4).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute; g.setAttribute('i' + 'ABC'[i], q); return q; }); g.instanceCount = 0;
    this.mat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: o.tex ? FULL : FS, uniforms: { uAtlas: { value: o.tex ?? atlasTex() }, uHalo: { value: o.halo ?? .4 }, uPad: { value: o.pad ?? .3 }, uAlpha: { value: o.alpha ?? 1 }, uBorn: { value: o.born ?? 1 }, uTime: { value: 0 } }, transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = o.order ?? 20; parent.add(this.mesh);
  }
  begin() { this.n = 0; }
  /** 位置（米）、朝向、颜色、形状、半长半宽、出生多久、虚化 */
  add(x: number, y: number, z: number, ang: number, col: THREE.Color, cell: number, hl: number, hw: number, age = 9, ghost = 0) { if (this.n >= this.max) return; const i = this.n++ * 4, { a, b, c } = this; a[i] = x; a[i + 1] = y; a[i + 2] = z; a[i + 3] = ang; b[i] = col.r; b[i + 1] = col.g; b[i + 2] = col.b; b[i + 3] = ghost; c[i] = cell; c[i + 1] = hl; c[i + 2] = hw; c[i + 3] = age; }
  end() { this.geo.instanceCount = this.n; this.mesh.visible = this.n > 0; for (const q of this.at) { q.clearUpdateRanges(); q.addUpdateRange(0, this.n * 4); q.needsUpdate = true; } }
  dispose() { this.geo.dispose(); this.mat.dispose(); }
}

/** 碎片：打爆、破卡、清屏时飞出来的彩色三角和小星星（CPU 算，和子弹同一种画法） */
export class Shards {
  private p: { x: number; y: number; z: number; vx: number; vy: number; vz: number; a: number; va: number; t: number; life: number; s: number; c: THREE.Color; cell: number }[] = []; private layer: BulletLayer;
  constructor(parent: THREE.Object3D, private cap = 420) { this.layer = new BulletLayer(parent, cap, { halo: .25, pad: .12, born: 0, order: 16 }); }
  burst(x: number, z: number, n: number, sp: number, cols: THREE.Color[], cells: number[] = [CELL.shard], size = .16, life = .8) { for (let i = 0; i < n; i++) { if (this.p.length >= this.cap) this.p.shift(); const a = Math.random() * 6.283, v = sp * (.3 + Math.random() * .9); this.p.push({ x, y: .4, z, vx: Math.cos(a) * v, vy: 1.5 + Math.random() * 5, vz: Math.sin(a) * v, a: Math.random() * 6, va: (Math.random() - .5) * 16, t: 0, life: life * (.6 + Math.random() * .8), s: size * (.5 + Math.random()), c: cols[i % cols.length], cell: cells[i % cells.length] }); } }
  update(dt: number) { const L = this.layer; L.begin(); const d = Math.exp(-2.4 * dt); this.p = this.p.filter(q => (q.t += dt) < q.life); for (const q of this.p) { q.vx *= d; q.vz *= d; q.vy = q.vy * d - 9 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.a += q.va * dt; const k = q.s * Math.min(1, (1 - q.t / q.life) * 2.2); L.add(q.x, q.y, q.z, q.a, q.c, q.cell, k * 1.3, k); } L.end(); }
  depth(on: boolean) { this.layer.mat.depthTest = on; }
}
