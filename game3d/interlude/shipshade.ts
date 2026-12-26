// 贴在弹幕平面上的几种特效面片：激光、音波、法阵（Boss 脚下 / 慢速时的判定圈）。全部一张方片 + 一段着色器。
import * as THREE from 'three';

const VS = 'varying vec2 vU; void main(){ vU = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const PRE = { transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor } as const;
const quad = (() => { let q: THREE.BufferGeometry | null = null; return () => { if (!q) { q = new THREE.PlaneGeometry(1, 1); q.rotateX(-Math.PI / 2); } return q; }; })();
const strip = (() => { let q: THREE.BufferGeometry | null = null; return () => { if (!q) { q = new THREE.PlaneGeometry(1, 1); q.rotateX(-Math.PI / 2); q.translate(.5, 0, 0); } return q; }; })();

/** 激光：白芯 + 彩色边 + 深色外沿；uLive=0 是预警虚线。几何沿 +x，长 uLen 米，真正的宽度占方片的一半 */
export class Laser extends THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> {
  constructor(order = 18) {
    super(strip(), new THREE.ShaderMaterial({ ...PRE, uniforms: { uC: { value: new THREE.Color() }, uT: { value: 0 }, uLen: { value: 40 }, uLive: { value: 0 }, uA: { value: 1 }, uW: { value: 1 } }, vertexShader: VS, fragmentShader: `varying vec2 vU; uniform vec3 uC; uniform float uT, uLen, uLive, uA, uW;
void main(){ float x = (vU.x * .5 + .5) * uLen, v = abs(vU.y) * 2.; if (uLive < .5) { float d = step(.45, fract(x * .9 - uT * 3.)), l = smoothstep(.34, .1, v) * d + smoothstep(1., .9, v) * step(.86, v) * .5; float a = l * uA * smoothstep(uLen, uLen * .4, x); gl_FragColor = vec4(uC * a * 1.2, a * .5); return; }
  float cap = smoothstep(0., uW * .5, x); v /= mix(.35, 1., sqrt(cap)); float w = sin(x * 3.1 - uT * 34.) * .035 + sin(x * 7.7 + uT * 27.) * .02; float body = smoothstep(1.02, .94, v), core = smoothstep(.62 + w * 2., .36 + w * 2., v), rim = smoothstep(1.24, 1.16, v); vec3 c = mix(uC * uC * .12, uC * (1.05 + .35 * sin(x * 1.7 - uT * 40.) * step(.6, v)), body); c = mix(c, vec3(1.7) + uC * .3, core); float g = exp(-max(v - 1., 0.) * 2.6) * .42 * (1. - rim); float a = rim * uA; gl_FragColor = vec4(c * a + uC * g * uA, a * .96); }` })); this.frustumCulled = false; this.renderOrder = order;
  }
  put(x: number, y: number, z: number, ang: number, w: number, live: boolean, t: number, alpha: number, c: THREE.Color, len = 42) { const u = this.material.uniforms; this.position.set(x, y, z); this.rotation.set(0, -ang, 0); this.scale.set(len, 1, live ? w * 2 : .2); u.uLen.value = len; u.uLive.value = live ? 1 : 0; u.uT.value = t; u.uA.value = alpha; u.uW.value = w; u.uC.value.copy(c); }
}
/** 音波：一段往前推的弧，前沿最亮，后面拖几道细纹 */
export class WaveArc extends THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> {
  constructor() {
    super(quad(), new THREE.ShaderMaterial({ ...PRE, uniforms: { uC: { value: new THREE.Color() }, uArc: { value: 1 }, uA: { value: 1 }, uT: { value: 0 }, uWall: { value: 0 } }, vertexShader: VS, fragmentShader: `varying vec2 vU; uniform vec3 uC; uniform float uArc, uA, uT, uWall;
void main(){ float r = length(vU), a = abs(atan(vU.x, vU.y)); if (r > 1.) discard; float e = uArc >= 6. ? 1. : smoothstep(uArc * .5, uArc * .5 - .12, a); float f = smoothstep(1., .975, r) * smoothstep(.9, .97, r), tr = smoothstep(.55, .97, r) * (.35 + .65 * smoothstep(.2, .5, abs(fract(r * 16. - uT * 3.) - .5))) * .34; float hx = uWall * smoothstep(.62, .95, r) * (.4 + .6 * smoothstep(.40, .48, max(abs(fract(a * 7.) - .5), abs(fract(r * 9.) - .5)))); float k = (f * 1.25 + tr * (1. - uWall) + hx * .55) * e * uA; gl_FragColor = vec4(uC * k, k * .18); }` })); this.frustumCulled = false; this.renderOrder = 8;
  }
}
/** 法阵：刻度环 + 旋转的星形 + 一圈纹样；外沿两道弧是血量和剩余时间 */
export class Sigil extends THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> {
  constructor(size: number, focus = false) {
    super(quad(), new THREE.ShaderMaterial({ ...PRE, depthTest: !focus, uniforms: { uC: { value: new THREE.Color(1, 1, 1) }, uD: { value: new THREE.Color(1, 1, 1) }, uT: { value: 0 }, uA: { value: 0 }, uHp: { value: 1 }, uTm: { value: 1 }, uN: { value: 5 } }, vertexShader: VS, fragmentShader: `varying vec2 vU; uniform vec3 uC, uD; uniform float uT, uA, uHp, uTm, uN; const float TAU = 6.28318;
float ln(float d, float w){ float a = fwidth(d); return smoothstep(w + a, w - a, abs(d)); } mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
float star(vec2 p, float n, float R, float k, float w){ float o = 0.; for (int i = 0; i < 9; i++) { if (float(i) >= n) break; float a = float(i) / n * TAU, b = a + k / n * TAU; vec2 A = vec2(cos(a), sin(a)) * R, B = vec2(cos(b), sin(b)) * R, d = B - A; float h = clamp(dot(p - A, d) / dot(d, d), 0., 1.); o = max(o, ln(length(p - A - d * h), w)); } return o; }
void main(){ float r = length(vU); if (r > 1.) discard; float a = atan(vU.x, -vU.y) / TAU + .5; float k = 0.; vec3 c = vec3(0.);
${focus ? `vec2 p = rot(uT * .9) * vU, q = rot(-uT * 1.4) * vU; k = ln(r - .9, .012) + ln(r - .82, .004) + star(p, 6., .82, 2., .006) * .8 + star(q, 5., .5, 2., .008) * .7; float s = atan(p.y, p.x) / TAU * 6.; k += smoothstep(.09, .05, length(vec2((fract(s) - .5) * 1.0, r - .9))) ; c = uC * k; k *= .5;`
      : `vec2 p = rot(uT * .25) * vU, q = rot(-uT * .4) * vU; float t = ln(r - .83, .006) + ln(r - .70, .004) + ln(r - .30, .005) * .7; t += step(.5, fract((a + uT * .02) * 72.)) * smoothstep(.012, .008, abs(r - .8)) ; t += star(p, uN, .70, 2., .005) + star(q, uN, .62, uN > 6. ? 3. : 2., .003) * .6; float s = (atan(q.y, q.x) / TAU + .5) * uN * 2.; vec2 d = vec2((fract(s) - .5) * r * TAU / (uN * 2.), r - .765); t += smoothstep(.022, .014, length(d)); c = uC * t * .62; k = t * .28;
  float bg = smoothstep(.985, .975, r) * smoothstep(.935, .945, r); float on = step(a, uHp); c += (uD * on * 1.15 + vec3(.05, .03, .1) * (1. - on)) * bg; k = max(k, bg * .8); float tm = smoothstep(.918, .914, r) * smoothstep(.902, .906, r) * step(a, uTm); c += vec3(1.1) * tm; k = max(k, tm * .6);`}
  gl_FragColor = vec4(c * uA, min(k, 1.) * uA); }` })); this.scale.set(size, 1, size); this.frustumCulled = false; this.renderOrder = focus ? 34 : 6;
  }
}
