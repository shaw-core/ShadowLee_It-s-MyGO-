// 间章渲染器共用的 GLSL：光照贴图、太阳阴影、人物接触阴影、天空/雾、反射。
export const SEC = /* glsl */`
/** 室内剖面：镜头退到墙外的时候，把挡在镜头那一侧的墙整面切掉（像打开一面墙的娃娃屋），地板留着。
 *  uSecA/uSecB = 留下来的范围（最小、最大角），uSecF = 地板高度、挡在人前面的家具开洞的半径、人到镜头的距离、开关；uSecP/uSecD = 人的位置和朝镜头的方向 */
uniform vec3 uSecA, uSecB, uSecP, uSecD, uSecL; uniform vec4 uSecF;
bool secCut(vec3 p, float m){
  if (uSecF.w < .5 || p.y < uSecF.x + .06) return false; if (any(lessThan(p, uSecA + m)) || any(greaterThan(p, uSecB - m))) return true;
  if (uSecF.y < .02) return false; vec3 a = p - uSecP; float t = dot(a, uSecD); return t > .34 && t < uSecF.z && length(a - uSecD * t) < uSecF.y * (.72 + .28 * smoothstep(.34, 1.4, t));
}
`;
export const COMMON = /* glsl */`
#define PI 3.14159265
uniform vec3 uSunDir, uSunCol, uSkyCol, uGroundCol, uFogCol, uFogSun, uHor, uZen; uniform vec4 uFog; // uFog: 密度, 高度衰减, 起点, 上限
uniform float uTime, uWet, uLampK, uFestK, uEnvK, uEmitK;
uniform highp sampler2DShadow uShadow; uniform mat4 uShadowM; uniform float uShadowTx, uShadowK;
uniform highp sampler2DShadow uShadowC; uniform mat4 uShadowCM; uniform float uShadowCK;
uniform vec4 uBlob[4];
uniform samplerCube uEnv, uEnv2; uniform vec3 uBoxA, uBoxB, uBoxP, uBoxA2, uBoxB2, uBoxP2; uniform float uBoxK, uBoxK2, uEnvMix;
float sat(float x){ return clamp(x, 0., 1.); }
/** 牌桌时刻：屋里的灯压下去，只留桌子上面一盏吊灯。uPool = 灯的位置，uPoolK = 0…1 */
${SEC}uniform vec4 uPool; uniform vec3 uPoolC; uniform float uPoolK;
vec3 poolDark(vec3 wp){ return mix(vec3(1.), mix(vec3(.17, .16, .22), vec3(.036, .046, .092), smoothstep(.5, 3.4, length(wp.xz - uPool.xz))), uPoolK); }
float poolAtt(vec3 wp){ vec3 L = uPool.xyz - wp; float l2 = dot(L, L); return (smoothstep(.34, .78, L.y * inversesqrt(l2)) * .95 + .05) * 1.75 / (.55 + l2); }
vec3 poolLamp(vec3 wp, vec3 n){ if (uPoolK <= 0.) return vec3(0.); return uPoolC * uPoolK * poolAtt(wp) * sat(dot(n, normalize(uPool.xyz - wp)) * .85 + .15); }
/** 算坏了的像素（NaN）不放出去：一个点会被泛光糊成整屏一闪 */ bool bad(vec3 c){ return isnan(c.r) || isnan(c.g) || isnan(c.b); }
vec4 safe(vec3 c, float a){ if (bad(c)) c = vec3(0.); return vec4(clamp(c, vec3(0.), vec3(48.)), a); }
float lum(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
float hash12(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash12(i), hash12(i + vec2(1, 0)), f.x), mix(hash12(i + vec2(0, 1)), hash12(i + 1.), f.x), f.y); }
/** 太阳直射的可见度：静态场景一张（换区域时画一次），人物一张（每帧画） */
float shadowStatic(vec3 wp, vec3 n, float soft){
  if (uShadowK <= 0.) return 1.;
  vec3 q = wp + n * .035; vec4 s = uShadowM * vec4(q, 1.); if (any(lessThan(s.xy, vec2(0.))) || any(greaterThan(s.xy, vec2(1.))) || s.z > .9995) return 1.;
  s.z -= .0006; float r = uShadowTx * soft, v = 0., a = hash12(gl_FragCoord.xy) * 6.283; mat2 m = mat2(cos(a), sin(a), -sin(a), cos(a));
  for (int i = 0; i < 6; i++) { float t = (float(i) + .5) / 6., g = float(i) * 2.4; v += texture(uShadow, vec3(s.xy + m * vec2(cos(g), sin(g)) * sqrt(t) * r, s.z)); }
  return v / 6.;
}
float shadowChar(vec3 wp, vec3 n){
  if (uShadowCK <= 0.) return 1.;
  vec4 s = uShadowCM * vec4(wp + n * .02, 1.); if (any(lessThan(s.xy, vec2(0.02))) || any(greaterThan(s.xy, vec2(.98))) || s.z > 1.) return 1.;
  float v = 0., r = 1.6 / 1024.; s.z -= .002; for (int i = 0; i < 5; i++) { float g = float(i) * 2.4; v += texture(uShadowC, vec3(s.xy + vec2(cos(g), sin(g)) * sqrt((float(i) + .5) / 5.) * r, s.z)); }
  return v / 5.;
}
/** 人物脚边的软阴影（胶囊体环境遮蔽）：uBlob = 位置 + 半径 */
float blobAO(vec3 wp, vec3 n){
  float o = 1.; for (int i = 0; i < 4; i++) { vec4 b = uBlob[i]; if (b.w <= 0.) continue; vec3 a = b.xyz; float h = clamp(wp.y - a.y, .12, 1.2); vec3 d = vec3(a.x, a.y + h, a.z) - wp; float l2 = dot(d, d); if (l2 > 4.) continue; float l = sqrt(l2) + 1e-4;
    vec3 d1 = vec3(a.x, a.y + .12, a.z) - wp; float l1 = length(d1) + 1e-4;
    o *= 1. - sat(b.w * b.w / l2) * sat(dot(n, d / l) * .8 + .3) * .55; o *= 1. - sat(b.w * b.w * .5 / (l1 * l1)) * sat(dot(n, d1 / l1) * .9 + .35) * .6; }
  return o;
}
vec3 skyGrad(vec3 d){ float h = d.y; vec3 c = mix(uHor, uZen, pow(sat(h), .55)); float s = sat(dot(d, uSunDir)); c += uFogSun * (pow(s, 6.) * .35 + pow(s, 40.) * .5) * smoothstep(-.12, .1, h); return mix(c, uGroundCol, smoothstep(.0, -.35, h)); }
vec3 fogged(vec3 c, vec3 wp){
  vec3 v = wp - cameraPosition; float d = length(v); vec3 r = v / max(d, 1e-4); float dd = max(0., d - uFog.z);
  float fk = clamp(uFog.y * r.y * dd, -4., 40.); float hk = abs(fk) < 1e-3 ? 1. : (1. - exp(-fk)) / fk;
  float f = min(uFog.w, 1. - exp(-uFog.x * dd * exp(-uFog.y * max(cameraPosition.y, 0.)) * hk)); float s = pow(sat(dot(r, uSunDir)), 5.);
  return mix(c, uFogCol + uFogSun * s, f);
}
vec3 boxDir(vec3 wp, vec3 r, vec3 A, vec3 B, vec3 P, float k){ if (k > 0.) { r += vec3(1e-5) * (1. - step(1e-5, abs(r))); vec3 a = (B - wp) / r, b = (A - wp) / r, f = max(a, b); float t = min(min(f.x, f.y), f.z); r = wp + r * t - P; } return vec3(-r.x, r.yz); }
vec3 envRefl(vec3 wp, vec3 r, float rough){
  float l = sqrt(rough) * 6.; vec3 c = textureLod(uEnv, boxDir(wp, r, uBoxA, uBoxB, uBoxP, uBoxK), l).rgb;
  if (uEnvMix > 0.) c = mix(c, textureLod(uEnv2, boxDir(wp, r, uBoxA2, uBoxB2, uBoxP2, uBoxK2), l).rgb, uEnvMix * uEnvMix * (3. - 2. * uEnvMix)); return c * uEnvK;
}
vec2 envBRDF(float rough, float nv){ vec4 c0 = vec4(-1., -.0275, -.572, .022), c1 = vec4(1., .0425, 1.04, -.04); vec4 r = rough * c0 + c1; float a = min(r.x * r.x, exp2(-9.28 * nv)) * r.x + r.y; return vec2(-1.04, 1.04) * a + r.zw; }
float ggx(vec3 n, vec3 v, vec3 l, float rough){ vec3 h = normalize(v + l); float a = max(rough * rough, .004), a2 = a * a, nh = sat(dot(n, h)), nl = sat(dot(n, l)), nv = sat(dot(n, v)) + 1e-4, d = nh * nh * (a2 - 1.) + 1.; float k = (rough + 1.) * (rough + 1.) / 8.; return a2 / (PI * d * d) * nl / ((nl * (1. - k) + k) * (nv * (1. - k) + k) * 4.); }
`;
/** 环境立方体（6 个方向的颜色） → 任意法线 */
export const PROBE = /* glsl */`
uniform vec3 uCube[6];
vec3 ambCube(vec3 n){ vec3 s = n * n; return s.x * (n.x > 0. ? uCube[0] : uCube[1]) + s.y * (n.y > 0. ? uCube[2] : uCube[3]) + s.z * (n.z > 0. ? uCube[4] : uCube[5]); }
`;
export const ENV_VERT = /* glsl */`
attribute vec4 color;
#ifdef LM
attribute vec2 uv1;
#endif
varying vec3 vW, vN; varying vec2 vUv, vLm; varying vec4 vC;
uniform float uTime, uWind;
#ifdef FLAG
uniform float uFlag;
#endif
void main(){
  vC = color; vUv = (uv - .5) * UV0;
#ifdef ATLAS
  vUv = (uv - .5) * UV0;
#endif
#ifdef LM
  vLm = uv1;
#else
  vLm = vec2(0.);
#endif
  vec4 p = modelMatrix * vec4(position, 1.); vN = mat3(modelMatrix) * normal; float nl2 = dot(vN, vN); vN = nl2 > 1e-8 ? vN * inversesqrt(nl2) : vec3(0., 1., 0.);
#ifdef LEAF
  float w = color.a * uWind; p.xyz += vec3(sin(uTime * 1.3 + p.x * .6 + p.z * .4) * .07 + sin(uTime * 3.7 + p.x * 3. + p.y * 4.) * .018, sin(uTime * 2.9 + p.z * 3.1 + p.x) * .02, cos(uTime * 1.1 + p.z * .7) * .05) * w;
#endif
#ifdef CLOTH
  float w = color.a * uWind; p.xyz += vN * (sin(uTime * 2.2 + p.x * 2.6 + p.y * 1.8 + p.z * 2.1) * .06 + sin(uTime * 4.1 + p.x * 6.) * .015) * w;
#endif
  vW = p.xyz; gl_Position = projectionMatrix * viewMatrix * p;
}`;
export const ENV_FRAG = /* glsl */`
#ifndef WSCALE
#define WSCALE .6
#define WAMP .16
#endif
varying vec3 vW, vN; varying vec2 vUv, vLm; varying vec4 vC;
uniform sampler2D uMap, uNrm;
#ifdef LM
uniform sampler2D uLmSky, uLmSun, uLmLamp, uLmFest; uniform vec4 uLmR;
vec3 dec(sampler2D t, float r){ vec3 c = texture2D(t, vLm).rgb; return c * c * r; }
#else
${PROBE}
#endif
uniform float uSpecAA;
vec3 bump(vec3 n, vec2 uv, vec2 m){ vec3 q0 = dFdx(vW), q1 = dFdy(vW); vec2 s0 = dFdx(uv), s1 = dFdy(uv); vec3 a = cross(q1, n), b = cross(n, q0); vec3 T = a * s0.x + b * s1.x, B = a * s0.y + b * s1.y; float d = max(dot(T, T), dot(B, B)); float k = d == 0. ? 0. : inversesqrt(d); return normalize(T * (m.x * k) + B * (m.y * k) + n * sqrt(max(0., 1. - dot(m, m)))); }
void main(){
#ifdef SECTION
#if defined(FUZZ) || defined(CLOTH)
  if (secCut(vW, abs(vN.y) < .5 ? .3 : .08)) discard; // 窗帘离墙有一截，跟着墙一起切掉
#else
  if (secCut(vW, .08)) discard;
#endif
  if (uSecF.y > .02 && !gl_FrontFacing) { vec3 a = vW - uSecP; float t = dot(a, uSecD); if (t > -.2 && t < uSecF.z && length(a - uSecD * t) < uSecF.y * 2.6) discard; } // 开了洞的家具不露里面的黑底
#endif
  vec3 ng = vN * inversesqrt(max(dot(vN, vN), 1e-6)); vec3 V = normalize(cameraPosition - vW);
#ifdef WATER
  { vec2 w = vW.xz * WSCALE; vec2 a = texture2D(uNrm, w * .5 + uTime * vec2(.03, .018)).rg * 2. - 1., b = texture2D(uNrm, w * 1.13 - uTime * vec2(.021, -.027)).rg * 2. - 1.; vec2 m = (a + b) * WAMP; vec3 n = normalize(vec3(m.x, 1., m.y)); float nv = sat(dot(n, V)); float fr = .03 + .97 * pow(1. - nv, 5.); float sh = shadowStatic(vW, vec3(0, 1, 0), 2.);
    vec3 er = envRefl(vW, reflect(-V, n), .02); vec3 body = vC.rgb * vC.rgb * (ambCube(vec3(0, 1, 0)) + uSunCol * sh * .35); vec3 col = mix(body, er, fr) + uSunCol * sh * ggx(n, V, uSunDir, .1) * .25; gl_FragColor = safe(fogged(col, vW), max(mix(.72, 1., fr), smoothstep(6., 15., distance(vW.xz, cameraPosition.xz)))); return; }
#endif
#ifndef LEAF
  if (!gl_FrontFacing) ng = -ng;
#endif
  vec3 tint = vC.rgb * vC.rgb; vec2 uv = vUv; float rough = .8; vec3 n = ng; vec3 alb = tint; float metal = 0.;
#ifdef MAP
  vec4 t = texture2D(uMap, uv);
  #ifdef CUT
    float fw = fwidth(t.a); t.a = clamp((t.a - .5) / max(fw, .0001) + .5, 0., 1.); if (t.a < .5) discard;
  #endif
  alb = t.rgb * tint;
#endif
#if defined(EMIT)
  vec3 e = alb * vC.a * 16. * uEmitK * mix(1., distance(vW, uPool.xyz) < .7 ? .8 : .13, uPoolK); if (uPoolK > 0.) e = mix(e, e * .45 / (1. + e * 2.4), uPoolK * step(.7, distance(vW, uPool.xyz))); gl_FragColor = safe(fogged(e, vW), 1.); return;
#endif
#ifdef NRM
  vec3 nt = texture2D(uNrm, uv).rgb; vec2 m = (nt.rg * 2. - 1.); rough = nt.b; n = bump(ng, uv, m);
#endif
#ifndef LEAF
  #ifndef CLOTH
  rough = clamp(rough * vC.a * 2., .04, 1.);
  #endif
#endif
#ifdef METAL
  metal = .92; rough = clamp(rough, .12, 1.);
#endif
  // ---- 间接光 ----
  vec3 irr; float skyVis = 1.;
#ifdef LM
  vec3 sk = dec(uLmSky, uLmR.x); skyVis = lum(sk); irr = sk * uSkyCol + dec(uLmSun, uLmR.y) * uSunCol + dec(uLmLamp, uLmR.z) * uLampK;
  #ifdef FEST
  irr += dec(uLmFest, uLmR.w) * uFestK;
  #endif
  #ifdef SECTION
  // 切口露出来的那一截本来藏在墙里，光照贴图是黑的：借屋里的平均亮度
  if (uSecF.w > .5) { vec3 q = min(vW - uSecA, uSecB - vW); irr = max(irr, uSecL * (gl_FrontFacing ? smoothstep(.34, .12, min(q.x, min(q.y, q.z))) : 1.)); }
  #endif
  irr *= 1. + clamp(dot(n - ng, normalize(vec3(0., .8, 0.) + uSunDir * .5 + V * .5)), -.5, .6) * .9;
  #ifdef OUTDOOR
  if (vLm.x + vLm.y < 2e-5) { irr = mix(uSkyCol * .5, uSkyCol * .9, n.y * .5 + .5) + uSunCol * .1; skyVis = .6; }   // 不进光照贴图的小花小草：用天光，不去读贴图角上的黑点
  #endif
#else
  #ifdef LEAF
  irr = mix(uSkyCol * .62, uSkyCol * 1.05, n.y * .5 + .5) + uSunCol * .1;
  irr += ambCube(n) * .25;
  #else
  irr = ambCube(n);
  #endif
#endif
  float ao = blobAO(vW, ng);
  // ---- 雨天：露天、朝上的面打湿，低洼处积水 ----
#ifdef WETTABLE
  float wet = uWet * smoothstep(.45, .8, skyVis) , pud = 0.;
  if (wet > .001) { float up = smoothstep(.6, .95, ng.y); float ns = vnoise(vW.xz * .55) * .65 + vnoise(vW.xz * 1.9) * .35; pud = smoothstep(.52, .6, ns) * up * wet; alb *= mix(1., .62, wet * .8); rough = mix(rough, min(rough, .34), wet * mix(.35, .9, up)); rough = mix(rough, .045, pud);
    vec2 rp = vW.xz * 5.; vec2 rn = vec2(0.); for (int i = 0; i < 2; i++) { vec2 c = floor(rp), f = fract(rp) - .5; float h = hash12(c + float(i) * 17.), tt = fract(uTime * .9 + h); vec2 o = (vec2(h, fract(h * 57.)) - .5) * .5; float d = length(f - o); rn += (f - o) / max(d, 1e-3) * sin((d - tt * .5) * 42.) * smoothstep(.09, 0., abs(d - tt * .5)) * (1. - tt); rp = rp * 1.37 + 3.; }
    n = normalize(mix(n, ng + vec3(rn.x, 0., rn.y) * .22 * wet, pud)); }
#endif
  float nv = sat(dot(n, V)); float sh = uShadowK > 0. || uShadowCK > 0. ? shadowStatic(vW, ng, SOFT) * shadowChar(vW, ng) : 1.;
  float nl = sat(dot(n, uSunDir)) * step(0., dot(ng, uSunDir) + .02);
#ifdef LEAF
  float wrap = sat(dot(n, uSunDir) * .6 + .4); vec3 dif = alb * (irr + uSunCol * sh * wrap * .75);
  float tr = pow(sat(dot(V, -uSunDir)), 3.); dif += alb * vec3(1.05, 1.15, .55) * uSunCol * sh * (.18 + tr * 1.1);
  gl_FragColor = safe(fogged(dif * poolDark(vW), vW), 1.); return;
#endif
  vec3 dir = uSunCol * nl * sh; vec3 col = alb * (1. - metal) * (irr * ao + dir);
#ifdef CLOTH
  col += alb * uSunCol * sh * sat(-dot(ng, uSunDir)) * .55;    // 透光的布
#endif
#ifdef FUZZ
  col += alb * irr * pow(1. - nv, 3.) * .9 + alb * dir * pow(1. - nv, 2.) * .4;
#endif
  vec3 f0 = mix(vec3(.04), alb, metal); vec2 ab = envBRDF(rough, nv); vec3 R = reflect(-V, n);
  float so = mix(1., sat(lum(irr) * ao / (lum(uSkyCol) * .5 + .12)), .75);
  vec3 er = envRefl(vW, R, rough);
#ifdef PLANAR
  PLANAR_CODE
#endif
  col += er * (f0 * ab.x + ab.y) * so;
  col += uSunCol * sh * ggx(n, V, uSunDir, max(rough, .08)) * (f0 + (1. - f0) * pow(1. - nv, 5.) * .5) * PI * .5;
#ifdef GLASS
  float fr = .05 + .95 * pow(1. - nv, 5.); col = er * fr + uSunCol * sh * ggx(n, V, uSunDir, .06) * .1; gl_FragColor = safe(fogged((col + tint * .012 * uSkyCol) * poolDark(vW), vW), min(1., fr * .9 + .06)); return;
#endif
#ifdef MIRROR
  col = envRefl(vW, R, .0) * .92;
#endif
  if (uPoolK > 0.) { vec3 Lp = normalize(uPool.xyz - vW); col = col * poolDark(vW) + (alb * (1. - metal) + f0 * .35) * poolLamp(vW, n) + uPoolC * uPoolK * poolAtt(vW) * ggx(n, V, Lp, max(rough, .12)) * f0 * 1.6; }
  gl_FragColor = safe(fogged(col, vW), 1.);
}`;
