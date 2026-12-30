// 天空：程序化的渐变 + 成团的卡通云（先画进一张贴图，运行时只采样）+ 星星、月亮、太阳。一天里各个时段的光照也在这里定。
import * as THREE from 'three';
import type { SkyMode } from '../outdoor/state';
import { at, bowK, rainK, wetK, type Clock } from '../outdoor/clock';
import { U, layerK, lightVersion } from './env';
import { COMMON } from './glsl';

const C = (h: number, k = 1) => { const c = new THREE.Color(h); return c.multiplyScalar(k); };
export interface Look {
  sun: THREE.Color; sky: THREE.Color; ground: THREE.Color; hor: THREE.Color; zen: THREE.Color; fog: THREE.Color; fogSun: THREE.Color; fogP: [number, number, number, number]; lamp: number; fest: number; emit: number; wet: number;
  cloudLit: THREE.Color; cloudDark: THREE.Color; cloud: number; stars: number; moon: number; disc: number; shaft: number;
  /** 调色：曝光、对比、饱和、暗部/亮部色偏 */ grade: { exp: number; con: number; sat: number; lift: [number, number, number]; gain: [number, number, number]; bloom: number; vig: number };
}
export type LookKey = SkyMode | 'dawn' | 'wet';
export const LOOKS: Record<LookKey, Look> = {
  dawn: { sun: C(0xffb4a0, 2.3), sky: C(0xa8b4f4, 1.02), ground: C(0x6a6078, .55), hor: C(0xffbcae, 1.1), zen: C(0x5a78c8, .72), fog: C(0xd8b8d0, .78), fogSun: C(0xff9a80, .62), fogP: [.009, .06, 5, .87], lamp: .9, fest: 0, emit: .85, wet: 0, cloudLit: C(0xffc8c0, 1.3), cloudDark: C(0x8f7cb8, .8), cloud: 1, stars: .12, moon: 0, disc: .7, shaft: 1,
    grade: { exp: .92, con: 1.05, sat: 1.04, lift: [.006, .002, .018], gain: [1.02, 1.0, 1.01], bloom: .6, vig: .22 } },
  morning: { sun: C(0xffe6c2, 3.5), sky: C(0xa6cbff, 1.55), ground: C(0x86806e, .62), hor: C(0xd8ecff, 1.2), zen: C(0x3f86e4, 1.0), fog: C(0xcfe2f4, .9), fogSun: C(0xffd9a0, .5), fogP: [.0045, .05, 6, .75], lamp: .42, fest: 0, emit: .62, wet: 0, cloudLit: C(0xffffff, 1.75), cloudDark: C(0x9db4dc, .98), cloud: .95, stars: 0, moon: 0, disc: .8, shaft: .9,
    grade: { exp: .82, con: 1.06, sat: 1.07, lift: [.002, .004, .014], gain: [1.01, 1.0, 1.0], bloom: .45, vig: .2 } },
  day: { sun: C(0xfff4de, 3.9), sky: C(0x96c4ff, 1.7), ground: C(0x8c8a78, .64), hor: C(0xc6e4ff, 1.25), zen: C(0x2472e0, 1.02), fog: C(0xc4dcf6, .92), fogSun: C(0xfff0d0, .26), fogP: [.0032, .045, 6, .66], lamp: .3, fest: 0, emit: .5, wet: 0, cloudLit: C(0xffffff, 1.95), cloudDark: C(0x9fbbe2, 1.05), cloud: 1, stars: 0, moon: 0, disc: .7, shaft: .55,
    grade: { exp: .76, con: 1.07, sat: 1.1, lift: [0, .003, .012], gain: [1.0, 1.0, 1.0], bloom: .4, vig: .18 } },
  wet: { sun: C(0x86a8ff, 0), sky: C(0x5a74c0, .44), ground: C(0x242c44, .5), hor: C(0x465a90, .42), zen: C(0x182450, .4), fog: C(0x3c4e88, .4), fogSun: C(0x000000), fogP: [.02, .04, 3.4, .9], lamp: 1.38, fest: 0, emit: 1, wet: 1, cloudLit: C(0x5a6ca8, .5), cloudDark: C(0x232c54, .5), cloud: 1.6, stars: 0, moon: 0, disc: 0, shaft: 0,
    grade: { exp: 1.16, con: 1.06, sat: 1.13, lift: [.002, .006, .022], gain: [.99, 1.0, 1.04], bloom: .9, vig: .28 } },
  dusk: { sun: C(0xffc490, 3.7), sky: C(0xaec2ff, 1.45), ground: C(0x8a6a70, .6), hor: C(0xffb48a, 1.25), zen: C(0x4a6fd0, .95), fog: C(0xe8b4b4, .85), fogSun: C(0xff9a4a, .9), fogP: [.006, .06, 6, .85], lamp: .75, fest: 0, emit: .8, wet: 0, cloudLit: C(0xffd9b0, 1.7), cloudDark: C(0xb07aa8, .85), cloud: 1, stars: 0, moon: 0, disc: 1, shaft: 1,
    grade: { exp: .84, con: 1.07, sat: 1.04, lift: [.006, .0, .016], gain: [1.02, 1.0, .985], bloom: .5, vig: .22 } },
  night: { sun: C(0x86a8ff, .62), sky: C(0x4a68d8, .46), ground: C(0x1a2040, .5), hor: C(0x3c4c94, .42), zen: C(0x0c1238, .42), fog: C(0x3450b0, .34), fogSun: C(0x6a8aff, .12), fogP: [.008, .05, 5, .8], lamp: 1.35, fest: 0, emit: 1, wet: 0, cloudLit: C(0x7088e0, .5), cloudDark: C(0x1c2660, .5), cloud: .75, stars: 1, moon: 1, disc: 0, shaft: .3,
    grade: { exp: 1.15, con: 1.05, sat: 1.14, lift: [.004, .006, .024], gain: [1.0, 1.0, 1.03], bloom: .85, vig: .28 } },
  rain: { sun: C(0xffffff, 0), sky: C(0xa8c0e0, .98), ground: C(0x5a6478, .5), hor: C(0xa4b8d4, .92), zen: C(0x6680a8, .75), fog: C(0x9ab0cc, .72), fogSun: C(0x000000), fogP: [.02, .035, 3, .92], lamp: 1.0, fest: 0, emit: 1, wet: 1, cloudLit: C(0xc0d0e6, .95), cloudDark: C(0x76889e, .8), cloud: 1.6, stars: 0, moon: 0, disc: 0, shaft: 0,
    grade: { exp: .98, con: 1.07, sat: 1.1, lift: [.0, .006, .014], gain: [.99, 1.0, 1.03], bloom: .75, vig: .24 } },
  festival: { sun: C(0x9a8cff, .5), sky: C(0x5a5ad0, .46), ground: C(0x2a1c40, .5), hor: C(0xc0608a, .7), zen: C(0x1a1860, .62), fog: C(0x6a4a9a, .42), fogSun: C(0xb070c0, .2), fogP: [.008, .05, 5, .8], lamp: 1.15, fest: 1.25, emit: 1, wet: 0, cloudLit: C(0xe88ab0, .6), cloudDark: C(0x3a2c78, .55), cloud: .9, stars: .8, moon: 1, disc: 0, shaft: .3,
    grade: { exp: 1.12, con: 1.05, sat: 1.15, lift: [.008, .002, .02], gain: [1.03, 1.0, 1.0], bloom: .9, vig: .26 } },
};

type Num = number | number[] | THREE.Color | Look['grade'];
const mix1 = (a: Num, b: Num, k: number): Num => a instanceof THREE.Color ? a.clone().lerp(b as THREE.Color, k) : typeof a === 'number' ? a + ((b as number) - a) * k : Array.isArray(a) ? a.map((x, i) => x + ((b as number[])[i] - x) * k) : Object.fromEntries(Object.entries(a).map(([n, x]) => [n, mix1(x as Num, (b as any)[n], k)])) as Look['grade'];
export const mixLook = (a: Look, b: Look, k: number): Look => k <= 0 ? a : k >= 1 ? b : Object.fromEntries(Object.entries(a).map(([n, x]) => [n, mix1(x as Num, (b as any)[n], k)])) as unknown as Look;
/** 一天里的光：到哪个钟点是哪种样子，中间连着变 */
const DAY: [number, LookKey][] = [[at(5), 'night'], [at(5, 40), 'dawn'], [at(6, 30), 'dawn'], [at(8), 'morning'], [at(9, 30), 'morning'], [at(11), 'day'], [at(15), 'day'], [at(16, 45), 'dusk'], [at(18, 20), 'dusk'], [at(19, 20), 'night']];
const FEST: [number, LookKey][] = [...DAY.slice(0, 8), [at(17, 40), 'dusk'], [at(18, 50), 'festival'], [at(23, 50), 'festival'], [at(0, 40), 'night']];
const WET: [number, LookKey][] = [[at(5, 10), 'wet'], [at(6, 40), 'rain'], [at(17, 40), 'rain'], [at(19, 10), 'wet']];
const along = (keys: [number, LookKey][], t: number, get: (k: LookKey) => Look) => { if (t <= keys[0][0]) return get(keys[0][1]); for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) { const [a, p] = keys[i - 1], [b, q] = keys[i]; if (p === q) return get(p); const k = (t - a) / (b - a); return mixLook(get(p), get(q), k * k * (3 - 2 * k)); } return get(keys[keys.length - 1][1]); };
export function lookAt(c: Clock, get: (k: LookKey) => Look = k => LOOKS[k]): Look {
  const r = rainK(c); if (c.w === 'fest') return along(FEST, c.t, get); if (r <= 0 && c.w !== 'rain') return along(DAY, c.t, get);
  const L = r >= 1 ? along(WET, c.t, get) : mixLook(along(DAY, c.t, get), along(WET, c.t, get), r); return { ...L, wet: Math.max(L.wet, wetK(c)) };
}

/** 每个场景往外看：地面在多高、什么颜色、楼多不多（n 0–1）多高（h 倍）、哪边是海 */
const LAND: Record<string, { y: number; n?: number; h?: number; k?: 'town' | 'sea' | 'field'; a?: number; b?: number; sea?: [number, number, number] }> = {
  town: { y: -.56 }, gugu: { y: -.3 }, shotengai: { y: -.2, h: 1.25 }, river: { y: -.4, n: .5, k: 'field' }, beach: { y: -.6, n: .35, k: 'field', sea: [0, -1, .3] },
  house: { y: -.4 }, up: { y: -3.4 }, roof: { y: -3.4 }, guest: { y: -3.2 }, office: { y: -9, h: 1.1 }, clinic: { y: -.2 }, agency: { y: -3.6 }, cafe: { y: -.2 }, record: { y: -.2 }, crema: { y: -.2, n: .5, k: 'field' }, arcade: { y: -.2 },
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
uniform vec4 uBow; uniform vec4 uMetA, uMetB; // 彩虹：弧心的方向 + 多浓；流星：头尾两个方向 + 亮度
uniform vec4 uLand; uniform vec3 uLandA, uLandB, uLandS; // 远处：x 地面高度 y 楼的多少 z 房子高低 w 0 街区 1 海 2 田野；S：朝哪边是海（xz）、海岸线的宽窄
/** 场景外面的地：按真实高度算出视线落在哪儿，越远越融进天边的雾里 */
vec3 farLand(vec3 d, vec3 c, vec3 haze){
  float t = (cameraPosition.y - uLand.x) / max(-d.y, 1e-4); vec2 p = cameraPosition.xz + d.xz * t; vec3 L = uSkyCol * .62 + uSunCol * max(uSunDir.y, .0) * .3; float sea = smoothstep(-uLandS.z, uLandS.z, dot(normalize(d.xz + 1e-5), uLandS.xy)) * step(.01, uLandS.z);
  float n = vnoise(p * .045) * .6 + vnoise(p * .17) * .4, far = 1. - exp(-t * .012); vec3 g = mix(uLandA, uLandB, smoothstep(.38, .62, n));
  if (uLand.w < .5) { vec2 q = p / 17.; vec2 f = abs(fract(q) - .5); float road = smoothstep(.40, .43, max(f.x, f.y)); g = mix(g, vec3(.17, .17, .2), road * (1. - far)); }
  vec3 k = g * L; vec2 w = p * vec2(.22, .5); vec3 s = mix(uHor, uZen, .5) * .62 + uFogSun * .12 + (vnoise(w + uTime * .3) - .5) * .10 * uHor * (1. - far); k = mix(k, s, sea);
  return mix(k, haze, sat(far * .96 + smoothstep(-.035, 0., d.y)));
}
/** 天边的楼：三排，近的矮、远的高，夜里亮着零星的窗 */
vec3 skyline(vec3 d, vec3 c, vec3 haze){
  float sea = smoothstep(-uLandS.z - .1, uLandS.z - .1, dot(normalize(d.xz + 1e-5), uLandS.xy)) * step(.01, uLandS.z); if (sea > .98) return c; vec2 o = cameraPosition.xz; float A = dot(d.xz, d.xz) + 1e-6, B = dot(o, d.xz);
  for (int i = 2; i >= 0; i--) { float fi = float(i), R = i == 0 ? 74. : i == 1 ? 128. : 230., t = (-B + sqrt(max(B * B - A * (dot(o, o) - R * R), 0.))) / A; vec2 p = o + d.xz * t; float y = cameraPosition.y + d.y * t - uLand.x; if (y > 74.) continue;
    float u = (atan(p.y, p.x) / 6.28318 + .5) * floor(6.28318 * R / (7. + fi * 5.)), id = floor(u), f = fract(u) - .5, h1 = hash12(vec2(id, 7. + fi)), h2 = hash12(vec2(id, 31. + fi)), wide = (7. + fi * 5.);
    float tall = uLand.z * (i == 0 ? 5.2 + h1 * 4.5 : i == 1 ? 9. + h1 * h1 * 17. : 15. + h1 * h1 * h1 * 46.); if (uLand.w > 1.5) tall *= .42; if (h2 > uLand.y) tall = 0.; tall *= 1. - sea;
    float hw = .40 + h2 * .09, gable = i == 0 && h1 > .35 ? (hw - abs(f)) * wide * .62 : 0.; float top = tall + (tall > 0. ? min(gable, 2.6) : 0.); float in_ = step(abs(f), hw) * step(y, top);
    float tree = (uLand.w > 1.5 ? 6.5 : 3.4) * (1. - sea) * (.55 + .75 * vnoise(vec2(u * 2.6, fi * 9.)) + .3 * vnoise(vec2(u * 9., fi * 5.))) * (i == 2 ? 1.9 : 1.);
    float hz = i == 0 ? .42 : i == 1 ? .64 : .82; vec3 L = uSkyCol * .55 + uSunCol * .10 * (.4 + sat(dot(normalize(-p), uSunDir.xz)) * 1.2);
    if (in_ > .5) { vec3 w = i == 0 ? mix(vec3(.80, .66, .56), vec3(.62, .66, .74), h2) : mix(vec3(.58, .62, .74), vec3(.74, .66, .66), h1); if (y > tall) w = mix(vec3(.42, .26, .24), vec3(.26, .32, .42), h2); vec3 b = w * L; vec2 q = vec2(f * wide / 2.1 + 40., y / 2.9); vec2 qi = floor(q), qf = fract(q); float win = step(.28, qf.x) * step(qf.x, .72) * step(.30, qf.y) * step(qf.y, .72) * step(y, tall - .9) * step(abs(f), hw - .04);
      float on = step(.62, hash12(qi + id * 13.)) * uLampK; b = mix(b, b * .55, win * .8); c = mix(b, haze, hz) + vec3(1.5, .95, .5) * win * on * (i == 0 ? .42 : i == 1 ? .34 : .22); }
    else if (y < tree && y > -.5) c = mix(mix(vec3(.16, .30, .20), vec3(.24, .36, .20), h1) * L, haze, hz); }
  return c;
}
void main(){ vec3 d = normalize(vD); vec3 c = skyGrad(d); float h = d.y; vec2 uv = vec2(atan(d.z, d.x) / 6.28318 + .5, 0.);
  if (uSkyP.y > 0. && h > 0.) { vec3 q = d * 90.; vec3 i = floor(q), f = fract(q) - .5; float r = hash12(i.xy + i.z * 37.); float s = step(.985, r) * smoothstep(.35, .05, length(f)) * (.5 + .5 * sin(uTime * (1. + r * 3.) + r * 90.)); c += s * uSkyP.y * vec3(.9, .95, 1.2) * smoothstep(.02, .25, h) * 1.4; }
  float s = dot(d, uSunDir); if (uSkyP.w > 0.) c += vec3(1.6, 1.1, .7) * uSkyP.w * (smoothstep(.9988, .9994, s) * 5. + pow(sat(s), 300.) * .9);
  if (uSkyP.z > 0.) { float m = dot(d, uMoon); float disc = smoothstep(.9990, .9992, m); vec3 md = d - uMoon * m; float cr = vnoise(md.xy * 160. + 3.) * .25; c = mix(c, vec3(1.35, 1.3, 1.1) * (1. - cr), disc * uSkyP.z); c += vec3(.35, .45, .8) * pow(sat(m), 220.) * .6 * uSkyP.z; }
  if (uMetA.w > 0. && h > 0.) { vec3 ab = uMetB.xyz - uMetA.xyz; float q = sat(dot(d - uMetA.xyz, ab) / max(dot(ab, ab), 1e-6)); float r = length(d - uMetA.xyz - ab * q); c += vec3(1.5, 1.8, 2.4) * uMetA.w * (smoothstep(.0045, .0, r) * pow(1. - q, 1.6) * 2.2 + smoothstep(.02, .0, r) * pow(1. - q, 3.) * .35); }
  float v = 1. - pow(max(h, 0.), .62) * 1.04; vec2 gx = vec2(dFdx(uv.x), dFdx(v)), gy = vec2(dFdy(uv.x), dFdy(v)); gx.x -= floor(gx.x + .5); gy.x -= floor(gy.x + .5); // 正西边角度从 1 跳回 0：把这一跳从变化率里去掉，不然那一列会取到最糊的一层，天上一条竖缝
  if (h > .0) { vec4 k = textureGrad(uCloud, vec2(uv.x * 2. + uScroll, v), gx * vec2(2., 1.), gy * vec2(2., 1.)); vec4 k2 = textureGrad(uCloud, vec2(uv.x * 3. - uScroll * .6 + .37, v * .9 + .05), gx * vec2(3., .9), gy * vec2(3., .9)); float fade = smoothstep(.03, .14, h) * smoothstep(1., .62, h);
    float a = sat(k.r * uSkyP.x) * fade; vec3 cc = mix(uCDark, uCLit, k.g * (.75 + .25 * sat(s))); cc += uFogSun * pow(sat(s), 4.) * (1. - k.r * .5) * .9; c = mix(c, cc, k2.b * .4 * fade * min(uSkyP.x, 1.)); c = mix(c, mix(cc, c, .12 + .35 * smoothstep(.3, .05, h)), a);
    if (uSkyP.x > 1.2) c = mix(c, mix(uCDark, uCLit, k2.g * .6 + .2), .55 * smoothstep(.0, .3, h)); }
  if (uBow.w > 0. && h > -.02) { float a = degrees(acos(clamp(dot(d, uBow.xyz), -1., 1.))), x = (a - 40.) / 3.4; vec3 b = clamp(1. - abs(vec3(x - .82, x - .5, x - .18)) * 3., 0., 1.) * step(0., x) * step(x, 1.); float x2 = (a - 50.) / 4.6; vec3 b2 = clamp(1. - abs(vec3(x2 - .18, x2 - .5, x2 - .82)) * 3., 0., 1.) * step(0., x2) * step(x2, 1.); c += (b * .95 + b2 * .28 + vec3(.05) * smoothstep(40., 30., a)) * uBow.w * smoothstep(-.02, .12, h) * vec3(1.05, .95, 1.1); }
  if (uLand.y >= 0.) { vec3 hz = mix(uHor, uFogCol, .45) + uFogSun * pow(sat(dot(normalize(vec3(d.x, .001, d.z)), uSunDir)), 5.) * .4; if (h < 0.) c = farLand(d, c, hz); if (h < .55) c = skyline(d, c, hz); }
  gl_FragColor = vec4(c * mix(1., .1, uPoolK), 1.); }`;

export class Sky {
  mesh: THREE.Mesh; look = LOOKS.dusk; private rt: THREE.WebGLRenderTarget | null = null; u: Record<string, THREE.IUniform>;
  constructor() {
    this.u = { ...U, uCloud: { value: null }, uCLit: { value: new THREE.Color() }, uCDark: { value: new THREE.Color() }, uSkyP: { value: new THREE.Vector4() }, uScroll: { value: 0 }, uMoon: { value: new THREE.Vector3(.35, .45, -.82).normalize() }, uLand: { value: new THREE.Vector4(0, -1, 1, 0) }, uLandA: { value: new THREE.Color() }, uLandB: { value: new THREE.Color() }, uLandS: { value: new THREE.Vector3() }, uBow: { value: new THREE.Vector4(0, -1, 0, 0) }, uMetA: { value: new THREE.Vector4() }, uMetB: { value: new THREE.Vector4() } };
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.ShaderMaterial({ uniforms: this.u, side: THREE.BackSide, depthWrite: false, depthTest: true, vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }', fragmentShader: SKY_FRAG }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;     // 最后画天空，前面挡住的像素就省了
  }
  bakeClouds(r: THREE.WebGLRenderer, size: number) {
    this.rt ??= new THREE.WebGLRenderTarget(size, size / 2, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, depthBuffer: false });
    const s = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position, 1.); }', fragmentShader: 'float sat(float x){ return clamp(x, 0., 1.); }\n' + CLOUD_FRAG })); s.add(q);
    const old = r.getRenderTarget(); r.setRenderTarget(this.rt); r.render(s, new THREE.Camera()); r.setRenderTarget(old); q.geometry.dispose(); (q.material as THREE.Material).dispose(); this.u.uCloud.value = this.rt.texture;
  }
  /** 场景外面远处的样子（见 LAND） */
  land(id: string) { const l = LAND[id]; if (!l) { this.u.uLand.value.y = -1; return; } this.u.uLand.value.set(l.y, l.n ?? .8, l.h ?? 1, l.k === 'sea' ? 1 : l.k === 'field' ? 2 : 0); this.u.uLandA.value.setHex(l.a ?? 0x5f7f4c); this.u.uLandB.value.setHex(l.b ?? 0x8c8a86); if (l.sea) this.u.uLandS.value.set(l.sea[0], l.sea[1], l.sea[2]); else this.u.uLandS.value.set(0, 0, 0); }
  /** 把一份光照写进全局。interior：室内用，雾关掉 */
  apply(L: Look, o: { sun?: number[]; interior?: boolean; noSun?: boolean; fog?: Partial<Record<'d' | 'h' | 's' | 'm', number>>; lamp?: number; bow?: number } = {}) {
    this.look = L; const f = L.fogP;
    if (o.sun) (U.uSunDir.value as THREE.Vector3).set(o.sun[0], o.sun[1], o.sun[2]).normalize();
    U.uSunCol.value.copy(L.sun).multiplyScalar(o.noSun ? 0 : 1); U.uSkyCol.value.copy(L.sky); U.uGroundCol.value.copy(L.ground); U.uHor.value.copy(L.hor); U.uZen.value.copy(L.zen); U.uFogCol.value.copy(L.fog); U.uFogSun.value.copy(L.fogSun);
    U.uFog.value.set(o.fog?.d ?? (o.interior ? 0 : f[0]), o.fog?.h ?? f[1], o.fog?.s ?? f[2], o.fog?.m ?? f[3]); U.uLampK.value = L.lamp * (o.lamp ?? 1); U.uFestK.value = L.fest; U.uEmitK.value = L.emit; U.uWet.value = o.interior ? 0 : L.wet;
    layerK.sky.copy(L.sky); layerK.sun.copy(U.uSunCol.value); layerK.lamp = U.uLampK.value; layerK.fest = L.fest; lightVersion.v++;
    this.u.uCLit.value.copy(L.cloudLit); this.u.uCDark.value.copy(L.cloudDark); this.u.uSkyP.value.set(L.cloud, L.stars, L.moon, L.disc);
    const d = U.uSunDir.value as THREE.Vector3; this.u.uBow.value.set(-d.x, -.12, -d.z, o.bow ?? 0); const q = this.u.uBow.value as THREE.Vector4, n = Math.hypot(q.x, q.y, q.z) || 1; q.x /= n; q.y /= n; q.z /= n;
  }
  update(dt: number) { this.u.uScroll.value += dt * .0011; }
  dispose() { this.rt?.dispose(); this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
