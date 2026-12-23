// 漫画次元：把 3D 画面变成黑白漫画（描边 + 三阶色调 + 网点）
import * as THREE from 'three';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';

export function makeMangaPass() {
  const pass = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, res: { value: new THREE.Vector2(1280, 720) }, amount: { value: 0 }, time: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform sampler2D tDiffuse; uniform vec2 res; uniform float amount; uniform float time; varying vec2 vUv;
      float lum(vec2 uv){ return dot(texture2D(tDiffuse, uv).rgb, vec3(.299,.587,.114)); }
      void main(){
        vec4 c = texture2D(tDiffuse, vUv);
        if (amount <= 0.001) { gl_FragColor = c; return; }
        vec2 px = 1.5 / res;
        // Sobel 描边
        float tl=lum(vUv+px*vec2(-1,1)), t=lum(vUv+px*vec2(0,1)), tr=lum(vUv+px*vec2(1,1));
        float l=lum(vUv+px*vec2(-1,0)), r=lum(vUv+px*vec2(1,0));
        float bl=lum(vUv+px*vec2(-1,-1)), b=lum(vUv+px*vec2(0,-1)), br=lum(vUv+px*vec2(1,-1));
        float gx = -tl-2.*l-bl+tr+2.*r+br, gy = -bl-2.*b-br+tl+2.*t+tr;
        float edge = smoothstep(0.18, 0.42, length(vec2(gx, gy)));
        float y = dot(c.rgb, vec3(.299,.587,.114));
        // 45° 网点
        vec2 p = gl_FragCoord.xy * mat2(.7071,-.7071,.7071,.7071) / 6.0;
        float d = length(fract(p) - .5);
        float tone;
        if (y > .62) tone = 1.0;
        else if (y > .28) tone = step(.32 * (1.0 - (y - .28) / .34) + .08, d) ;   // 中间调：网点
        else tone = y > .12 ? step(.46, d) * .55 : .06;                            // 暗部：密网点 / 实黑
        vec3 m = vec3(mix(tone, 0.0, edge)) * vec3(1.0, .99, .96);
        gl_FragColor = vec4(mix(c.rgb, m, amount), c.a);
      }`,
  });
  return pass;
}

/** 统一调色：轻微暖调 + 暗角；顺带做屏幕空间冲击波（豆沙船次元转移/清屏/破卡时从船的位置扩散的一圈扭曲） */
export function makeGradePass() {
  return new ShaderPass({
    uniforms: {
      tDiffuse: { value: null }, vignette: { value: 0.28 }, warmth: { value: 0.035 }, aspect: { value: 16 / 9 },
      shockT: { value: 1 }, shockC: { value: new THREE.Vector2(0.5, 0.5) }, shockK: { value: 1 },
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform sampler2D tDiffuse; uniform float vignette; uniform float warmth; uniform float aspect;
      uniform float shockT; uniform vec2 shockC; uniform float shockK; varying vec2 vUv;
      void main(){
        vec2 uv = vUv; float ring = 0.0;
        if (shockT < 1.0) {
          vec2 d = (uv - shockC) * vec2(aspect, 1.0); float r = length(d);
          float R = shockT * 1.25, w = 0.09;
          ring = smoothstep(w, 0.0, abs(r - R)) * (1.0 - shockT);
          uv -= normalize(d + 1e-5) / vec2(aspect, 1.0) * ring * 0.035 * shockK;
        }
        vec3 c = texture2D(tDiffuse, uv).rgb;
        c += ring * 0.12 * shockK;                                  // 冲击波前沿一圈微亮
        c *= vec3(1.0 + warmth, 1.0, 1.0 - warmth * 1.2);           // 暖调
        vec2 q = (vUv - 0.5) * vec2(aspect / 1.6, 1.0);
        c *= 1.0 - vignette * smoothstep(0.35, 0.95, length(q));   // 暗角
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
}
