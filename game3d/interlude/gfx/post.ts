// 后期：HDR 画布 → 体积光 → 分级泛光 → 景深（按需）→ 色调映射 + 调色。全部一次合成，省带宽。
import * as THREE from 'three';
import { U, type Tier } from './env';
import { COMMON } from './glsl';
import type { Look } from './sky';

const VS = 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }';
class Pass { mat: THREE.ShaderMaterial; constructor(fs: string, u: Record<string, THREE.IUniform>, def: Record<string, any> = {}) { this.mat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, defines: def, depthTest: false, depthWrite: false }); } }
const DOWN = `varying vec2 vU; uniform sampler2D tD; uniform vec2 uPx; uniform float uFirst;
vec3 s(vec2 o){ vec3 c = texture2D(tD, vU + o * uPx).rgb; if (isnan(c.r) || isnan(c.g) || isnan(c.b)) return vec3(0.); return clamp(c, vec3(0.), vec3(40.)); } float kw(vec3 c){ return uFirst > 0. ? 1. / (1. + max(c.r, max(c.g, c.b))) : 1.; }
void main(){ vec3 a = s(vec2(-1, -1)), b = s(vec2(1, -1)), c = s(vec2(-1, 1)), d = s(vec2(1, 1)), e = s(vec2(0.)); vec3 f = s(vec2(-2, 0)), g = s(vec2(2, 0)), h = s(vec2(0, -2)), i = s(vec2(0, 2));
  float wa = kw(a), wb = kw(b), wc = kw(c), wd = kw(d), we = kw(e); vec3 r = (a * wa + b * wb + c * wc + d * wd) * .18 + (e * we) * .12 + (f * kw(f) + g * kw(g) + h * kw(h) + i * kw(i)) * .04; float w = (wa + wb + wc + wd) * .18 + we * .12 + (kw(f) + kw(g) + kw(h) + kw(i)) * .04; r /= w;
  if (uFirst > 0.) { float l = max(r.r, max(r.g, r.b)); float k = smoothstep(.85, 1.9, l); r *= mix(.045, 1., k); } gl_FragColor = vec4(r, 1.); }`;
const UP = `varying vec2 vU; uniform sampler2D tD, tB; uniform vec2 uPx; uniform float uMix; void main(){ vec3 c = vec3(0.); for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) { float w = (x == 0 ? 2. : 1.) * (y == 0 ? 2. : 1.) / 16.; c += texture2D(tD, vU + vec2(x, y) * uPx).rgb * w; } gl_FragColor = vec4(mix(texture2D(tB, vU).rgb, c, uMix), 1.); }`;
/** 体积光：沿视线走几步，看太阳照不照得到（用静态阴影图） */
const SHAFT = COMMON + `varying vec2 vU; uniform sampler2D tDepth; uniform mat4 uInvVP; uniform float uShaft, uFar; 
void main(){ float z = texture2D(tDepth, vU).r; vec4 p = uInvVP * vec4(vU * 2. - 1., z * 2. - 1., 1.); p /= p.w; vec3 v = p.xyz - cameraPosition; float L = min(length(v), uFar); vec3 r = normalize(v); float j = hash12(gl_FragCoord.xy + fract(uTime) * 61.); float a = 0.; const int N = 14;
  for (int i = 0; i < N; i++) { float t = (float(i) + j) / float(N); vec3 q = cameraPosition + r * L * t; vec4 s = uShadowM * vec4(q, 1.); if (s.x < 0. || s.x > 1. || s.y < 0. || s.y > 1.) { a += .35; continue; } float dust = .6 + .8 * vnoise(q.xz * .9 + q.y * 1.3 + uTime * .05); a += texture(uShadow, vec3(s.xy, s.z - .001)) * dust; }
  float g = .72, c = dot(r, uSunDir); float ph = (1. - g * g) / pow(1. + g * g - 2. * g * c, 1.5) * .12 + .1; gl_FragColor = vec4(uSunCol * a / float(N) * ph * uShaft * (1. - exp(-L * .055)), 1.); }`;
const FINAL = `varying vec2 vU; uniform sampler2D tC, tB, tS, tDepth; uniform vec2 uPx; uniform float uBloom, uExp, uCon, uSat, uVig, uSeed, uShaftOn, uFade, uFocus, uBlur, uNear, uFar, uAA; uniform vec3 uLift, uGain, uFadeCol; uniform vec4 uShock; uniform float uManga, uAsp;
vec3 tm(vec3 x){ // Uchimura：中间调保持原色，高光慢慢压
  const float P = 1., a = 1.02, m = .24, l = .42, c = 1.28, b = 0.; float l0 = ((P - m) * l) / a, S0 = m + l0, S1 = m + a * l0, C2 = (a * P) / (P - S1), CP = -C2 / P; vec3 w0 = 1. - smoothstep(0., m, x), w2 = step(m + l0, x), w1 = 1. - w0 - w2; vec3 T = m * pow(x / m, vec3(c)) + b, S = P - (P - S1) * exp(CP * (x - S0)), L = m + a * (x - m); return T * w0 + L * w1 + S * w2; }
float lin(float z){ return uNear * uFar / (uFar - z * (uFar - uNear)); }
float lm(vec3 c){ return dot(c, vec3(.299, .587, .114)); }
vec3 src(vec2 u){ vec3 c = texture2D(tC, u).rgb; return isnan(c.r) || isnan(c.g) || isnan(c.b) ? vec3(0.) : c; }
float ink(vec2 u){ return lm(pow(tm(max(src(u) * uExp, 0.)), vec3(1. / 2.2))); }
void main(){ vec2 P = vU; float ring = 0.;
  if (uShock.z < 1.) { vec2 d = (P - uShock.xy) * vec2(uAsp, 1.); float r = length(d); ring = smoothstep(.09, 0., abs(r - uShock.z * 1.25)) * (1. - uShock.z); P -= d / max(r, 1e-4) / vec2(uAsp, 1.) * ring * .035 * uShock.w; }
  vec3 c = src(P);
#ifdef FXAA
  { vec3 n = src(P + vec2(0., uPx.y)), s = src(P - vec2(0., uPx.y)), e = src(P + vec2(uPx.x, 0.)), w = src(P - vec2(uPx.x, 0.)); float ln = lm(n) , ls = lm(s), le = lm(e), lw = lm(w), l = lm(c); float mx = max(l, max(max(ln, ls), max(le, lw))), mn = min(l, min(min(ln, ls), min(le, lw))); if (mx - mn > max(.03, mx * .12)) { vec2 d = vec2(-(ln - ls), le - lw); d = clamp(d / (min(abs(d.x), abs(d.y)) + .05), -2., 2.) * uPx; c = .5 * (src(P + d * .25) + src(P - d * .25)) * .6 + .5 * (src(P + d * .5) + src(P - d * .5)) * .4; } }
#endif
#ifdef DOF
  if (uBlur > 0.) { float d = lin(texture2D(tDepth, P).r); float coc = clamp(abs(d - uFocus) / d * uBlur, 0., 1.); if (coc > .02) { vec3 a = c; float w = 1.; for (int i = 0; i < 28; i++) { float r = sqrt((float(i) + .5) / 28.), t = float(i) * 2.39996; vec2 o = vec2(cos(t), sin(t)) * r * coc * 11. * uPx * 1.4; float d2 = lin(texture2D(tDepth, P + o).r); float c2 = clamp(abs(d2 - uFocus) / d2 * uBlur, 0., 1.); float k = d2 < d - .3 ? c2 : 1.; vec3 q = min(src(P + o), vec3(12.)); k *= 1. + lm(q) * .4; a += q * k; w += k; } c = a / w; } }
#endif
  c += texture2D(tS, P).rgb * uShaftOn; c = mix(c, texture2D(tB, P).rgb, 0.) + texture2D(tB, P).rgb * uBloom;
  c *= uExp; vec2 q = P - .5; c *= 1. - dot(q, q) * uVig * 1.9; c = tm(max(c, 0.));
  c = pow(c, vec3(1. / 2.2)); c = (c - .5) * uCon + .5; float l = lm(c); c = mix(vec3(l), c, uSat * (1. + .12 * (1. - abs(l * 2. - 1.)))); c = c * uGain + uLift * (1. - c);
  c += ring * .12 * uShock.w;
  if (uManga > .001) { // 漫画次元：描边 + 三阶色调 + 网点
    vec2 px = 1.5 * uPx * max(1., 1. / (uPx.y * 900.)); float a0 = ink(P + px * vec2(-1, 1)), a1 = ink(P + px * vec2(0, 1)), a2 = ink(P + px * vec2(1, 1)), a3 = ink(P - px * vec2(1, 0)), a4 = ink(P + px * vec2(1, 0)), a5 = ink(P + px * vec2(-1, -1)), a6 = ink(P - px * vec2(0, 1)), a7 = ink(P + px * vec2(1, -1));
    float gx = -a0 - 2. * a3 - a5 + a2 + 2. * a4 + a7, gy = -a5 - 2. * a6 - a7 + a0 + 2. * a1 + a2, edge = smoothstep(.22, .5, length(vec2(gx, gy))), y = lm(c); float ds = max(4.5, .0075 / uPx.y); vec2 g = gl_FragCoord.xy * mat2(.7071, -.7071, .7071, .7071) / ds; float dd = length(fract(g) - .5), aa = 1.2 / ds;
    float tone = y > .62 ? 1. : y > .26 ? smoothstep(-aa, aa, dd - (.34 * (1. - (y - .26) / .36) + .06)) : y > .11 ? smoothstep(-aa, aa, dd - .46) * .55 : .05; c = mix(c, vec3(tone * (1. - edge)) * vec3(1., .99, .96), uManga); }
  float n = fract(sin(dot(gl_FragCoord.xy + uSeed, vec2(12.9898, 78.233))) * 43758.5453); c += (n - .5) / 255. * 1.6; c = mix(c, uFadeCol, uFade); gl_FragColor = vec4(c, 1.); }`;

export class Post {
  rt!: THREE.WebGLRenderTarget; private bl: THREE.WebGLRenderTarget[] = []; private ub: THREE.WebGLRenderTarget[] = []; private sh!: THREE.WebGLRenderTarget; private scene = new THREE.Scene(); private cam = new THREE.Camera(); private quad: THREE.Mesh;
  private down: Pass; private up: Pass; private shaft: Pass; final: Pass; w = 0; h = 0; shaftK = 1; blur = 0; focus = 3;
  constructor(private r: THREE.WebGLRenderer, public tier: Tier) {
    this.down = new Pass(DOWN, { tD: { value: null }, uPx: { value: new THREE.Vector2() }, uFirst: { value: 0 } }); this.up = new Pass(UP, { tD: { value: null }, tB: { value: null }, uPx: { value: new THREE.Vector2() }, uMix: { value: .6 } });
    this.shaft = new Pass(SHAFT, { ...U, tDepth: { value: null }, uInvVP: { value: new THREE.Matrix4() }, uShaft: { value: 1 }, uFar: { value: 30 } });
    const f: Record<string, THREE.IUniform> = {}; for (const k of ['tC', 'tB', 'tS', 'tDepth']) f[k] = { value: null }; for (const k of ['uBloom', 'uExp', 'uCon', 'uSat', 'uVig', 'uSeed', 'uShaftOn', 'uFade', 'uFocus', 'uBlur', 'uNear', 'uFar', 'uAA', 'uManga', 'uAsp']) f[k] = { value: 0 }; f.uShock = { value: new THREE.Vector4(.5, .5, 1, 1) }; f.uPx = { value: new THREE.Vector2() }; f.uLift = { value: new THREE.Vector3() }; f.uGain = { value: new THREE.Vector3(1, 1, 1) }; f.uFadeCol = { value: new THREE.Color(0, 0, 0) };
    this.final = new Pass(FINAL, f, tier === 'high' ? { DOF: 1 } : tier === 'medium' ? { DOF: 1 } : { FXAA: 1 });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.final.mat); this.quad.frustumCulled = false; this.scene.add(this.quad);
  }
  setGrade(L: Look) { const g = L.grade, u = this.final.mat.uniforms; u.uExp.value = g.exp; u.uCon.value = g.con; u.uSat.value = g.sat; u.uBloom.value = g.bloom; u.uVig.value = g.vig; u.uLift.value.set(...g.lift); u.uGain.value.set(...g.gain); this.shaftK = L.shaft; }
  setSize(w: number, h: number) {
    w = Math.max(2, Math.floor(w)); h = Math.max(2, Math.floor(h)); if (w === this.w && h === this.h) return; this.w = w; this.h = h; this.free(); const hf = { type: THREE.HalfFloatType, depthBuffer: false } as const;
    this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: this.tier === 'high' ? 4 : this.tier === 'medium' ? 2 : 0 }); this.rt.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    this.bl = []; this.ub = []; let a = w, b = h; const n = this.tier === 'low' ? 4 : 6; for (let i = 0; i < n; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.bl.push(new THREE.WebGLRenderTarget(a, b, hf)); if (i < n - 1) this.ub.push(new THREE.WebGLRenderTarget(a, b, hf)); }
    const k = this.tier === 'high' ? 2 : 4; this.sh = new THREE.WebGLRenderTarget(Math.max(2, Math.floor(w / k)), Math.max(2, Math.floor(h / k)), hf);
  }
  private run(p: Pass, to: THREE.WebGLRenderTarget | null) { this.quad.material = p.mat; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }
  /** 场景已经画进 this.rt，合成到屏幕（或 out） */
  finish(cam: THREE.PerspectiveCamera, out: THREE.WebGLRenderTarget | null = null, dt = 0) {
    const d = this.down.mat.uniforms, u = this.up.mat.uniforms, f = this.final.mat.uniforms; let src = this.rt.texture, sw = this.w, sh = this.h;
    this.bl.forEach((t, i) => { d.tD.value = src; d.uPx.value.set(1 / sw, 1 / sh); d.uFirst.value = i === 0 ? 1 : 0; this.run(this.down, t); src = t.texture; sw = t.width; sh = t.height; });
    let hi = this.bl[this.bl.length - 1]; for (let i = this.bl.length - 2; i >= 0; i--) { u.tD.value = hi.texture; u.tB.value = this.bl[i].texture; u.uPx.value.set(1 / hi.width, 1 / hi.height); u.uMix.value = .62; this.run(this.up, this.ub[i]); hi = this.ub[i]; }
    const on = this.shaftK > 0 && U.uShadowK.value > 0 && this.tier !== 'low' && lumOf(U.uSunCol.value) > .05;
    if (on) { const s = this.shaft.mat.uniforms; s.tDepth.value = this.rt.depthTexture; s.uInvVP.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); s.uShaft.value = this.shaftK; (this.shaft.mat as any).uniformsNeedUpdate = true; this.shaftCam.copy(cam); this.quad.material = this.shaft.mat; this.r.setRenderTarget(this.sh); this.r.render(this.scene, this.shaftCam); }
    f.tC.value = this.rt.texture; f.tB.value = hi.texture; f.tS.value = this.sh.texture; f.uShaftOn.value = on ? 1 : 0; f.tDepth.value = this.rt.depthTexture; f.uPx.value.set(1 / this.w, 1 / this.h); f.uAsp.value = this.w / this.h; f.uSeed.value = (f.uSeed.value + dt * 60) % 97; f.uFocus.value = this.focus; f.uBlur.value = this.blur; f.uNear.value = cam.near; f.uFar.value = cam.far; this.run(this.final, out);
  }
  private shaftCam = new THREE.PerspectiveCamera();
  private free() { this.rt?.depthTexture?.dispose(); this.rt?.dispose(); this.bl.forEach(t => t.dispose()); this.ub.forEach(t => t.dispose()); this.sh?.dispose(); }
  dispose() { this.free(); [this.down, this.up, this.shaft, this.final].forEach(p => p.mat.dispose()); this.quad.geometry.dispose(); }
}
const lumOf = (c: THREE.Color) => c.r * .3 + c.g * .6 + c.b * .1;
