// 会动的火苗：面向镜头的一片火焰，代替烘焙里那团实心球
import * as THREE from 'three';
import type { World } from './main';
const frag = `varying vec2 vUv; uniform float t; uniform float seed; uniform float gain;
float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1., 1.)), f.x), f.y); }
float fbm(vec2 p){ return n(p) * .55 + n(p * 2.1 + 7.) * .3 + n(p * 4.3 + 3.) * .15; }
void main(){
  vec2 p = vec2(vUv.x * 2. - 1., vUv.y); float w = fbm(vec2(p.x * 1.7 + seed, p.y * 1.9 - t * 1.5)) - .5; float w2 = fbm(vec2(p.x * 4.2 - seed, p.y * 3.4 - t * 2.7)) - .5;
  p.x += w * (.25 + p.y * 1.15) + w2 * .3 * p.y;
  float tongues = .72 + .22 * sin(p.x * 7. + seed + sin(t * 1.3) * .8) + .12 * sin(p.x * 13. - t * 2.1);
  float wide = .82 * (1. - smoothstep(.0, 1., p.y / tongues)) * smoothstep(-.06, .12, p.y) ; float d = wide - abs(p.x);
  float a = smoothstep(.0, .14, d) * (1. - smoothstep(.72, .98, vUv.y)) * smoothstep(0., .05, vUv.y); float core = clamp(d * 1.9 - p.y * .35 + w2 * .35, 0., 1.);
  vec3 c = mix(vec3(1.25, .2, .03), vec3(2.1, .75, .1), smoothstep(.0, .42, core)); c = mix(c, vec3(2.9, 1.9, .75), smoothstep(.4, .95, core));
  gl_FragColor = vec4(c * gain, a * .95); if (gl_FragColor.a < .01) discard;
}`;
const vert = `varying vec2 vUv; void main(){ vUv = uv; vec4 m = modelMatrix * vec4(0., 0., 0., 1.); float sx = length(modelMatrix[0].xyz), sy = length(modelMatrix[1].xyz); vec3 r = vec3(viewMatrix[0][0], 0., viewMatrix[2][0]); r = r / max(.001, length(r)); m.xyz += r * position.x * sx + vec3(0., 1., 0.) * position.y * sy; gl_Position = projectionMatrix * viewMatrix * m; }`;
export function flame(ww: number, hh: number, gain = 1) {
  const g = new THREE.PlaneGeometry(ww, hh); g.translate(0, hh / 2, 0); const m = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, seed: { value: Math.random() * 9 }, gain: { value: gain } }, vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, side: THREE.DoubleSide }); const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = 3; q.onBeforeRender = () => { m.uniforms.t.value = performance.now() / 1000; }; return q;
}
/** 各处的火堆换上新火苗 */
export function setupFlames(w: World) {
  const F: Record<string, [string, number, number, number, number]> = { crema: ['fire', 1.05, 1.0, -.02, 0], river: ['fire', .9, .95, -.05, 0] };
  w.onEnter(id => { const c = F[id]; if (!c) return; const d = w.dyn(c[0]); if (!d || d.getObjectByName('flame')) return; d.children.forEach(x => { x.visible = false; }); const f = flame(c[1], c[2]); f.name = 'flame'; f.position.y = c[3]; d.add(f); });
}
