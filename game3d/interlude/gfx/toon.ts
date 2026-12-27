// 角色着色：柔和的二段明暗 + 冷暖过渡 + 发丝高光 + 逆光边缘 + 环境探针。不描黑边。
import * as THREE from 'three';
import { U, lightVersion, type AreaScene } from './env';
import { COMMON, PROBE } from './glsl';

/** 每个角色一份的光照（探针、主光方向、头的朝向） */
export interface CharLight { uCube: { value: THREE.Color[] }; uKeyDir: { value: THREE.Vector3 }; uKeyCol: { value: THREE.Color }; uSunVis: { value: number }; uHead: { value: THREE.Vector3 }; uFwd: { value: THREE.Vector3 }; uUp: { value: THREE.Vector3 }; uBoost: { value: number }; uFlash: { value: number }; /** 镜头贴得太近时淡出：1 = 正常，0 = 看不见 */ uFade: { value: number }; /** 坐下时坐垫面：xyz=坐的点（y 是面的高度），w=开关；F=脸朝哪 */ uSeat: { value: THREE.Vector4 }; uSeatF: { value: THREE.Vector2 }; }
export const newCharLight = (): CharLight => ({ uCube: { value: Array.from({ length: 6 }, () => new THREE.Color(.5, .5, .5)) }, uKeyDir: { value: new THREE.Vector3(.3, .8, .5).normalize() }, uKeyCol: { value: new THREE.Color(.4, .4, .4) }, uSunVis: { value: 1 }, uHead: { value: new THREE.Vector3(0, 1.4, 0) }, uFwd: { value: new THREE.Vector3(0, 0, 1) }, uUp: { value: new THREE.Vector3(0, 1, 0) }, uBoost: { value: 1 }, uFlash: { value: 0 }, uFade: { value: 1 }, uSeat: { value: new THREE.Vector4() }, uSeatF: { value: new THREE.Vector2(0, 1) } });
const VERT = /* glsl */`
#include <common>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
varying vec3 vW, vN; varying vec2 vUv; uniform vec4 uSeat; uniform vec2 uSeatF;
void main(){
  vUv = uv;
  #include <beginnormal_vertex>
  #include <morphinstance_vertex>
  #include <morphnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  vN = normalize(mat3(modelMatrix) * objectNormal);
  #include <begin_vertex>
  #include <morphtarget_vertex>
  #include <skinning_vertex>
  vec4 p = modelMatrix * vec4(transformed, 1.);
#ifdef CLOTH
  // 坐下：裙摆、衣摆碰到坐垫就贴着面铺开，不往垫子里钻；伸出座位前沿的部分照常垂下去
  if (uSeat.w > 0.) { vec2 r = p.xz - uSeat.xz; float f = dot(r, uSeatF), e = abs(r.x * uSeatF.y - r.y * uSeatF.x), d = p.y - uSeat.y; float k = uSeat.w * smoothstep(.46, .38, e) * smoothstep(-.36, -.28, f) * smoothstep(.36, .28, f) * smoothstep(-.32, -.2, d); if (d < .08) p.y = mix(p.y, uSeat.y + .012 * log(1. + exp(d / .012)), k); }
#endif
  vW = p.xyz; gl_Position = projectionMatrix * viewMatrix * p;
}`;
const FRAG = COMMON + PROBE + /* glsl */`
#ifdef HAIR
#define CHROMA .5
#else
#define CHROMA .68
#endif

varying vec3 vW, vN; varying vec2 vUv; uniform sampler2D uMap; uniform vec3 uTint, uKeyDir, uKeyCol, uHead, uFwd, uUp; uniform float uCut, uSunVis, uBoost, uFlash, uFade;
void main(){
  if (uFade < 1. && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) >= uFade) discard;
  vec4 t = texture2D(uMap, vUv); vec3 a = t.rgb * uTint; if (t.a < uCut) discard;
  vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; vec3 V = normalize(cameraPosition - vW);
  float sv = 1.;
#ifdef FACE
  // 脸：法线往「朝前的椭球」上靠，明暗干净，不出现碎影
  vec3 rel = vW - uHead; vec3 sph = normalize(rel * .55 + uFwd * .12); n = normalize(mix(n, sph, .72)); sv = shadowStatic(uHead + uFwd * .12, uFwd, 2.);
#else
  sv = shadowStatic(vW, n, 1.4); float sc = shadowChar(vW, n); sv *= mix(1., sc, .8);
#endif
  sv = mix(sv, uSunVis, .0);
  float nl = dot(n, uSunDir), sunL = lum(uSunCol);
  float soft = .13;
#ifdef SKIN
  soft = .2;
#endif
  float lit = smoothstep(-.04 - soft * .5, .04 + soft, nl) * sv;
  // 没太阳的时候：主光取环境里最亮的方向
  float k2 = smoothstep(-.1, .32, dot(n, uKeyDir));
  vec3 amb = ambCube(normalize(n * .45 + vec3(0., .25, 0.) + V * .3)); vec3 flatA = (uCube[0] + uCube[1] + uCube[2] + uCube[3] + uCube[4] + uCube[5]) / 6.; amb = mix(amb, flatA, .35);
  vec3 sh = vec3(.70, .64, .86);
#ifdef SKIN
  sh = vec3(.90, .68, .70);
#endif
  vec3 light = amb * mix(sh, vec3(1.), k2) + uKeyCol * k2 * .55 + uSunCol * lit * .42;
  // 亮度归一：人物永远看得清，但保留场景的色温
  float l = lum(light); float want = min(max(l, mix(.34, .55, smoothstep(.03, .2, l))), 1. + (1. - exp(-max(l - 1., 0.))) * .12); light *= mix(1., want / max(l, .02), .88) * uBoost; light = mix(vec3(lum(light)), light, CHROMA);
  // 明暗交界处的一圈透光
  float bx = (nl - .06) / .12, band = exp(-bx * bx) * sv * min(sunL, 1.); // 别写成 pow(bx, 2.)：底数是负的，真显卡会算出 NaN，整片发黑
#ifdef SKIN
  light += vec3(.32, .07, .03) * band * .6;
#endif
  vec3 c = a * light;
#ifdef HAIR
  { vec3 T = normalize(uUp - n * dot(uUp, n)); vec3 Ld = normalize(mix(uKeyDir, uSunDir, min(sunL, 1.) * sv)); vec3 H = normalize(V + normalize(Ld + vec3(0., .6, 0.))); float w = vnoise(vec2(vUv.x * 90., 1.)) * .10; float th = dot(T, H) + w - .06; float s1 = pow(max(0., 1. - th * th), 90.); float s2 = pow(max(0., 1. - (th + .16) * (th + .16)), 34.); float f = smoothstep(-.1, .5, dot(n, V)) * smoothstep(-.35, .3, dot(n, Ld));
    c += (light * .5 + .15) * (s1 * .42 + a * s2 * .35) * f; }
#endif
#ifdef GLOSS
  { vec3 r = reflect(-V, n); float fr = .06 + .94 * pow(1. - sat(dot(n, V)), 5.); c += envRefl(vW, r, .08) * fr * 1.2 + uSunCol * sv * ggx(n, V, uSunDir, .18) * .08; }
#endif
#ifdef EYE
  c = a * mix(light, vec3(lum(light)), .4) * 1.12;
#endif
  // 边缘光：背光那侧跟着太阳/主光走
  float nv = 1. - sat(dot(n, V)); float rim = smoothstep(.55, .95, nv); vec3 rd = sunL > .05 ? uSunDir : uKeyDir; float rs = smoothstep(-.15, .55, dot(n, rd)) ;
#ifndef EYE
  c += rim * rs * (uSunCol * sv * .22 + uKeyCol * .55 + amb * .25) * (a * .6 + .4);
  c += rim * amb * a * .35;
#endif
  // 牌桌时刻：脸被头顶偏前的吊灯照亮，背后一圈冷光把人从黑里托出来
  if (uPoolK > 0.) { vec3 Lp = normalize(uPool.xyz - vW); float q = dot(n, Lp), at = min(poolAtt(vW), 1.35);
#ifdef SKIN
    vec3 lo = vec3(.50, .27, .27); float w = smoothstep(-.42, .20, q);
#else
    vec3 lo = vec3(.24, .17, .24); float w = smoothstep(-.18, .24, q);
#endif
    float near = sat(at * 1.7 - .12); vec3 pc = a * (vec3(.085, .07, .14) * mix(.4, 1., near) + uPoolC * at * .94 * mix(lo, vec3(1.), w)); pc += rim * smoothstep(-.25, .6, dot(n, normalize(vec3(n.x, .35, n.z)))) * smoothstep(.1, -.5, dot(n, normalize(vec3(Lp.x, 0., Lp.z)))) * vec3(.10, .16, .42) * 1.5 * near;
#ifdef HAIR
    { vec3 T = normalize(uUp - n * dot(uUp, n)); float th = dot(T, normalize(V + Lp)) + vnoise(vec2(vUv.x * 90., 1.)) * .10 - .06; pc += uPoolC * at * a * (pow(max(0., 1. - th * th), 60.) * .75) * w; }
#endif
#ifdef EYE
    pc = a * mix(vec3(lum(uPoolC)), uPoolC, .4) * mix(.14, .95, near);
#endif
    c = mix(c, pc, uPoolK); }
  if (bad(c)) c = a * .6; // 万一哪张显卡还是算坏了，人物退回原本的颜色，不变黑
  c = mix(c, vec3(1.6), uFlash * .6);
  #ifdef SHEER
  gl_FragColor = vec4(safe(fogged(c, vW), 1.).rgb, t.a);
#else
  gl_FragColor = safe(fogged(c, vW), 1.);
#endif
}`;
const HAIR = /髪|刘海|HAIR|hair|尾巴|耳朵|Ear|ear/; const EYE = /瞳|眼|睫|眉|Eye|EYE|eye|Brow|Lash|Highlight/; const SKIN = /身体|脸|口腔|FACE|Face|face|SKIN|Skin|Body|body|Mouth|腿|legs/; const CLOTH = /Bottoms|Tops|衣|裙|袍|外套|薄纱/; const GLOSS = /墨镜|鞋|腿环|Shoes|shoes|Metal/;
export function charMaterial(src: THREE.Material, light: CharLight, o: { face?: boolean; tint?: THREE.Color } = {}) {
  const s = src as any, n = src.name; const d: Record<string, any> = { SOFT: '1.4' }; if (EYE.test(n) && !/Face_00_SKIN/.test(n)) d.EYE = 1; else if (HAIR.test(n)) d.HAIR = 1; else if (SKIN.test(n)) d.SKIN = 1; if (GLOSS.test(n)) d.GLOSS = 1; if (CLOTH.test(n)) d.CLOTH = 1; if (/透/.test(n)) d.SHEER = 1; if (o.face && (d.SKIN || d.EYE || !d.HAIR)) d.FACE = 1;
  if (s.map) { s.map.colorSpace = THREE.SRGBColorSpace; s.map.anisotropy = 4; }
  const m = new THREE.ShaderMaterial({ name: n, defines: d, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, transparent: /透/.test(n), uniforms: { ...U, ...(light as any), uMap: { value: s.map ?? null }, uTint: { value: o.tint ?? (s.color ? s.color.clone() : new THREE.Color(1, 1, 1)) }, uCut: { value: /透/.test(n) ? .02 : .45 } } });
  (m as any).map = undefined; return m;
}
const q = Array.from({ length: 6 }, () => new THREE.Color()); const AX = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]; const lp = new THREE.Vector3(), kd = new THREE.Vector3();
/** 每帧：按角色站的位置更新环境光，带一点惯性，走过灯下会慢慢亮起来 */
export function updateCharLight(L: CharLight, area: AreaScene | null, pos: THREE.Vector3, dt: number, snap = false) {
  if (!area) return; lp.copy(pos); area.sampleProbe(lp, q); const k = snap ? 1 : 1 - Math.exp(-dt * 7); const c = L.uCube.value; kd.set(0, .35, 0); let mx = 0; const avg = [0, 0, 0];
  for (let i = 0; i < 6; i++) { c[i].lerp(q[i], k); const l = c[i].r * .3 + c[i].g * .6 + c[i].b * .1; kd.x += AX[i][0] * l; kd.y += AX[i][1] * l; kd.z += AX[i][2] * l; mx = Math.max(mx, l); avg[0] += c[i].r / 6; avg[1] += c[i].g / 6; avg[2] += c[i].b / 6; }
  if (kd.lengthSq() > 1e-6) L.uKeyDir.value.lerp(kd.normalize(), k).normalize(); const d = L.uKeyDir.value, r = [0, 0, 0]; for (let i = 0; i < 6; i++) { const w = Math.max(0, d.x * AX[i][0] + d.y * AX[i][1] + d.z * AX[i][2]) ** 2; r[0] += c[i].r * w; r[1] += c[i].g * w; r[2] += c[i].b * w; }
  L.uKeyCol.value.setRGB(Math.max(0, r[0] - avg[0] * .7), Math.max(0, r[1] - avg[1] * .7), Math.max(0, r[2] - avg[2] * .7)); void lightVersion;
}

/** 不在区域里的时候（豆沙船、头像照）：固定的棚灯 */
export function studioLight(L: CharLight, amb: THREE.ColorRepresentation = 0x9a94b8, key: THREE.ColorRepresentation = 0xfff0dc, dir = new THREE.Vector3(-.5, .75, .6)) { const a = new THREE.Color(amb), k = new THREE.Color(key); AX.forEach((v, i) => L.uCube.value[i].copy(a).lerp(k, Math.max(0, v[0] * dir.x + v[1] * dir.y + v[2] * dir.z) * .6)); L.uKeyDir.value.copy(dir).normalize(); L.uKeyCol.value.copy(k).multiplyScalar(.5); }
