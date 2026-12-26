// 天空：程序化的渐变 + 成团的卡通云（先画进一张贴图，运行时只采样）+ 星星、月亮、太阳。四个时段的光照也在这里定。
import * as THREE from 'three';
import type { SkyMode } from '../outdoor/state';
import { U, layerK, lightVersion } from './env';
import { COMMON } from './glsl';

const C = (h: number, k = 1) => { const c = new THREE.Color(h); return c.multiplyScalar(k); };
export interface Look {
  sun: THREE.Color; sky: THREE.Color; ground: THREE.Color; hor: THREE.Color; zen: THREE.Color; fog: THREE.Color; fogSun: THREE.Color; fogP: [number, number, number, number]; lamp: number; fest: number; emit: number; wet: number;
  cloudLit: THREE.Color; cloudDark: THREE.Color; cloud: number; stars: number; moon: number; disc: number; shaft: number;
  /** 调色：曝光、对比、饱和、暗部/亮部色偏 */ grade: { exp: number; con: number; sat: number; lift: [number, number, number]; gain: [number, number, number]; bloom: number; vig: number };
}
export const LOOKS: Record<SkyMode, Look> = {
  dusk: { sun: C(0xffc490, 3.7), sky: C(0xaec2ff, 1.45), ground: C(0x8a6a70, .6), hor: C(0xffb48a, 1.25), zen: C(0x4a6fd0, .95), fog: C(0xe8b4b4, .85), fogSun: C(0xff9a4a, .9), fogP: [.006, .06, 6, .85], lamp: .75, fest: 0, emit: .8, wet: 0, cloudLit: C(0xffd9b0, 1.7), cloudDark: C(0xb07aa8, .85), cloud: 1, stars: 0, moon: 0, disc: 1, shaft: 1,
    grade: { exp: .84, con: 1.07, sat: 1.04, lift: [.006, .0, .016], gain: [1.02, 1.0, .985], bloom: .5, vig: .22 } },
  night: { sun: C(0x86a8ff, .62), sky: C(0x4a68d8, .46), ground: C(0x1a2040, .5), hor: C(0x3c4c94, .42), zen: C(0x0c1238, .42), fog: C(0x3450b0, .34), fogSun: C(0x6a8aff, .12), fogP: [.008, .05, 5, .8], lamp: 1.35, fest: 0, emit: 1, wet: 0, cloudLit: C(0x7088e0, .5), cloudDark: C(0x1c2660, .5), cloud: .75, stars: 1, moon: 1, disc: 0, shaft: .3,
    grade: { exp: 1.15, con: 1.05, sat: 1.14, lift: [.004, .006, .024], gain: [1.0, 1.0, 1.03], bloom: .85, vig: .28 } },
  rain: { sun: C(0xffffff, 0), sky: C(0xa8c0e0, .98), ground: C(0x5a6478, .5), hor: C(0xa4b8d4, .92), zen: C(0x6680a8, .75), fog: C(0x9ab0cc, .72), fogSun: C(0x000000), fogP: [.02, .035, 3, .92], lamp: 1.0, fest: 0, emit: 1, wet: 1, cloudLit: C(0xc0d0e6, .95), cloudDark: C(0x76889e, .8), cloud: 1.6, stars: 0, moon: 0, disc: 0, shaft: 0,
    grade: { exp: .98, con: 1.07, sat: 1.1, lift: [.0, .006, .014], gain: [.99, 1.0, 1.03], bloom: .75, vig: .24 } },
  festival: { sun: C(0x9a8cff, .5), sky: C(0x5a5ad0, .46), ground: C(0x2a1c40, .5), hor: C(0xc0608a, .7), zen: C(0x1a1860, .62), fog: C(0x6a4a9a, .42), fogSun: C(0xb070c0, .2), fogP: [.008, .05, 5, .8], lamp: 1.15, fest: 1.25, emit: 1, wet: 0, cloudLit: C(0xe88ab0, .6), cloudDark: C(0x3a2c78, .55), cloud: .9, stars: .8, moon: 1, disc: 0, shaft: .3,
    grade: { exp: 1.12, con: 1.05, sat: 1.15, lift: [.008, .002, .02], gain: [1.03, 1.0, 1.0], bloom: .9, vig: .26 } },
};

const CLOUD_FRAG = /* glsl */`
varying vec2 vU; 
float h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p, float w){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 a = vec2(mod(i.x, w), i.y), b = vec2(mod(i.x + 1., w), i.y); return mix(mix(h2(a), h2(b), f.x), mix(h2(a + vec2(0, 1)), h2(b + vec2(0, 1)), f.x), f.y); }
/** 一朵朵的积云：很多个圆叠起来，底部平 */
float puff(vec2 u){ float d = 0.; for (int L = 0; L < 2; L++) { float n = L == 0 ? 7. : 13.; vec2 q = vec2(u.x * n, u.y * (L == 0 ? 3.2 : 6.5)); vec2 c = floor(q);
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) { vec2 g = c + vec2(x, y); float id = mod(g.x, n) + g.y * 31. + float(L) * 97.; if (h2(vec2(id, 3.)) < (L == 0 ? .42 : .6)) continue; vec2 o = g + .5 + (vec2(h2(vec2(id, 1.)), h2(vec2(id, 2.))) - .5) * .6;
    for (int k = 0; k < 7; k++) { float kk = float(k); vec2 e = o + vec2((kk - 3.) * .105, abs(sin(kk * 2.1 + id)) * .11); float r = (.17 - abs(kk - 3.) * .032) * (.8 + .5 * h2(vec2(id, kk + 9.))); vec2 v = (q - e) * vec2(1., q.y < e.y ? 1.9 : 1.); d = max(d, 1. - length(v) / r); } } }
  return d; }
void main(){ vec2 u = vU; float w = (vn(u * vec2(24., 14.), 24.) - .5) * .02 + (vn(u * vec2(64., 36.), 64.) - .5) * .009; vec2 q = u + vec2(w, w * 1.6); float d = puff(q); float fine = vn(u * vec2(128., 70.), 128.) * .1; float a = smoothstep(.02, .16, d + fine * .5 - .03);
  float up = puff(q + vec2(-.0045, .018)); float lit = sat(.55 + (d - up) * 1.7 + (vn(u * vec2(48., 26.), 48.) - .5) * .3);
  float ci = smoothstep(.52, .85, vn(vec2(u.x * 16. , u.y * 30. + vn(u * vec2(12., 6.), 12.) * 3.), 16.) * .6 + vn(u * vec2(40., 60.), 40.) * .4);
  gl_FragColor = vec4(a, lit, ci, 1.); }`;
const SKY_FRAG = COMMON + /* glsl */`
varying vec3 vD; uniform sampler2D uCloud; uniform vec3 uCLit, uCDark; uniform vec4 uSkyP; uniform float uScroll; uniform vec3 uMoon; // uSkyP: 云量 星 月 日
void main(){ vec3 d = normalize(vD); vec3 c = skyGrad(d); float h = d.y; vec2 uv = vec2(atan(d.z, d.x) / 6.28318 + .5, 0.);
  if (uSkyP.y > 0. && h > 0.) { vec3 q = d * 90.; vec3 i = floor(q), f = fract(q) - .5; float r = hash12(i.xy + i.z * 37.); float s = step(.985, r) * smoothstep(.35, .05, length(f)) * (.5 + .5 * sin(uTime * (1. + r * 3.) + r * 90.)); c += s * uSkyP.y * vec3(.9, .95, 1.2) * smoothstep(.02, .25, h) * 1.4; }
  float s = dot(d, uSunDir); if (uSkyP.w > 0.) c += vec3(1.6, 1.1, .7) * uSkyP.w * (smoothstep(.9988, .9994, s) * 5. + pow(sat(s), 300.) * .9);
  if (uSkyP.z > 0.) { float m = dot(d, uMoon); float disc = smoothstep(.9990, .9992, m); vec3 md = d - uMoon * m; float cr = vnoise(md.xy * 160. + 3.) * .25; c = mix(c, vec3(1.35, 1.3, 1.1) * (1. - cr), disc * uSkyP.z); c += vec3(.35, .45, .8) * pow(sat(m), 220.) * .6 * uSkyP.z; }
  if (h > .0) { float v = 1. - pow(h, .62) * 1.04; vec4 k = texture2D(uCloud, vec2(uv.x * 2. + uScroll, v)); vec4 k2 = texture2D(uCloud, vec2(uv.x * 3. - uScroll * .6 + .37, v * .9 + .05)); float fade = smoothstep(.03, .14, h) * smoothstep(1., .62, h);
    float a = sat(k.r * uSkyP.x) * fade; vec3 cc = mix(uCDark, uCLit, k.g * (.75 + .25 * sat(s))); cc += uFogSun * pow(sat(s), 4.) * (1. - k.r * .5) * .9; c = mix(c, cc, k2.b * .4 * fade * min(uSkyP.x, 1.)); c = mix(c, mix(cc, c, .12 + .35 * smoothstep(.3, .05, h)), a);
    if (uSkyP.x > 1.2) c = mix(c, mix(uCDark, uCLit, k2.g * .6 + .2), .55 * smoothstep(.0, .3, h)); }
  gl_FragColor = vec4(c * mix(1., .1, uPoolK), 1.); }`;

export class Sky {
  mesh: THREE.Mesh; look = LOOKS.dusk; private rt: THREE.WebGLRenderTarget | null = null; u: Record<string, THREE.IUniform>;
  constructor() {
    this.u = { ...U, uCloud: { value: null }, uCLit: { value: new THREE.Color() }, uCDark: { value: new THREE.Color() }, uSkyP: { value: new THREE.Vector4() }, uScroll: { value: 0 }, uMoon: { value: new THREE.Vector3(.35, .45, -.82).normalize() } };
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.ShaderMaterial({ uniforms: this.u, side: THREE.BackSide, depthWrite: false, depthTest: true, vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }', fragmentShader: SKY_FRAG }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;     // 最后画天空，前面挡住的像素就省了
  }
  bakeClouds(r: THREE.WebGLRenderer, size: number) {
    this.rt = new THREE.WebGLRenderTarget(size, size / 2, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, depthBuffer: false });
    const s = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position, 1.); }', fragmentShader: 'float sat(float x){ return clamp(x, 0., 1.); }\n' + CLOUD_FRAG })); s.add(q);
    const old = r.getRenderTarget(); r.setRenderTarget(this.rt); r.render(s, new THREE.Camera()); r.setRenderTarget(old); q.geometry.dispose(); (q.material as THREE.Material).dispose(); this.u.uCloud.value = this.rt.texture;
  }
  /** 切换时段：更新全局光照。interior：室内用，雾关掉 */
  apply(mode: SkyMode, o: { sun?: number[]; interior?: boolean; noSun?: boolean; look?: Partial<Look>; fog?: Partial<Record<'d' | 'h' | 's' | 'm', number>>; lamp?: number } = {}) {
    const L: Look = { ...LOOKS[mode], ...o.look }; this.look = L; const f = L.fogP;
    if (o.sun) (U.uSunDir.value as THREE.Vector3).set(o.sun[0], o.sun[1], o.sun[2]).normalize();
    U.uSunCol.value.copy(L.sun).multiplyScalar(o.noSun ? 0 : 1); U.uSkyCol.value.copy(L.sky); U.uGroundCol.value.copy(L.ground); U.uHor.value.copy(L.hor); U.uZen.value.copy(L.zen); U.uFogCol.value.copy(L.fog); U.uFogSun.value.copy(L.fogSun);
    U.uFog.value.set(o.fog?.d ?? (o.interior ? 0 : f[0]), o.fog?.h ?? f[1], o.fog?.s ?? f[2], o.fog?.m ?? f[3]); U.uLampK.value = L.lamp * (o.lamp ?? 1); U.uFestK.value = L.fest; U.uEmitK.value = L.emit; U.uWet.value = o.interior ? 0 : L.wet;
    layerK.sky.copy(L.sky); layerK.sun.copy(U.uSunCol.value); layerK.lamp = U.uLampK.value; layerK.fest = L.fest; lightVersion.v++;
    this.u.uCLit.value.copy(L.cloudLit); this.u.uCDark.value.copy(L.cloudDark); this.u.uSkyP.value.set(L.cloud, L.stars, L.moon, L.disc);
  }
  update(dt: number) { this.u.uScroll.value += dt * .0011; }
  dispose() { this.rt?.dispose(); this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
