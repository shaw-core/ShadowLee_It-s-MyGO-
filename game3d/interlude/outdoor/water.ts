import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import type { SkyMode } from './state';

// 一次低分辨率的镜像绘制，沿用场景的阴影贴图。波纹和岸边的颜色过渡按屏幕分辨率计算。
export function sea(width: number, depth: number, tint: number) {
  const geometry = new THREE.PlaneGeometry(width, depth);
  const water = new Reflector(geometry, {
    color: tint, textureWidth: 512, textureHeight: 288, multisample: 0, clipBias: .0005,
    shader: {
      uniforms: {
        color: { value: new THREE.Color() }, tDiffuse: { value: null }, textureMatrix: { value: null },
        elapsed: { value: 0 }, dim: { value: 0 }, weather: { value: 1 },
      },
      vertexShader: `
        uniform mat4 textureMatrix;
        varying vec4 mirror;
        varying vec3 world;
        varying float offshore;
        void main() {
          world = (modelMatrix * vec4(position, 1.)).xyz;
          mirror = textureMatrix * vec4(position, 1.);
          offshore = uv.y;
          gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.);
        }`,
      fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform vec3 color;
        uniform float elapsed, dim, weather;
        varying vec4 mirror;
        varying vec3 world;
        varying float offshore;

        void main() {
          vec3 eye = normalize(cameraPosition - world);
          float range = distance(world, cameraPosition);
          float time = elapsed;
          vec2 p = world.xz;
          // 两组斜交的长浪和细碎的横向波锋。远处削减高频分量，压住水平线处的闪烁。
          float phase = 4.3 * p.y + .83 * p.x + 1.1 * sin(1.4 * p.x + time * .58) + time * 1.55;
          float crossWave = sin(dot(p, vec2(1.36, -.79)) + .67 * time) + .58 * cos(p.y * 2.13 + time);
          float crest = sin(phase + .71 * crossWave) * .56 + .44 * sin(8.5 * p.y - p.x * 1.1 - time * 1.9 - crossWave);
          float fine = cos(3.6 * phase - time * 3.) * (1. - smoothstep(7., 36., range));
          vec2 ripple = vec2(cos(phase * .7 + p.x * 2.), crest + .22 * fine);
          vec2 st = mirror.xy / mirror.w + ripple * vec2(.004, .021) * min(1., 20. / range);
          vec3 reflected = texture2D(tDiffuse, clamp(st, .002, .998)).rgb;
          float grazing = pow(1. - clamp(eye.y, 0., 1.), 3.);
          vec3 shallow = vec3(.135, .52, .52);
          vec3 body = mix(shallow, color, smoothstep(.0, .31, 1. - offshore));
          body *= mix(vec3(.83, .85, .89), vec3(.14, .20, .37), dim);
          body *= .96 + .085 * crest + .044 * fine;
          vec3 result = mix(body, reflected, .17 + .53 * grazing);
          float sunPath = pow(max(0., dot(normalize(-eye.xz), normalize(vec2(-1.4, 1.)))), 26.);
          // 滑向视线的细小亮带随水纹断开，在月下收窄，雨天消退。
          float track = pow(sunPath, 4.) * smoothstep(.18, .94, crest + fine * .54);
          track *= smoothstep(3., 14., range) * (1. - smoothstep(.22, .60, eye.y));
          result += mix(vec3(.31, .135, .03), vec3(.14, .32, .58), dim) * track * weather;
          float glint = smoothstep(.73, 1.12, crest + .22 * fine) * (.15 + sunPath);
          // 打散平行的亮纹，远处只留下较宽的月光。
          glint *= (.75 + .2 * crossWave) * (1. - smoothstep(14., 50., range));
          result += mix(vec3(.95, .58, .25), vec3(.39, .63, .95), dim) * glint * weather;
          gl_FragColor = vec4(result, 1.);
        }`,
    },
  });
  water.rotation.x = -Math.PI / 2;
  water.userData.keepMat = water.userData.noCollide = true;
  const { uniforms } = water.material as THREE.ShaderMaterial;
  water.userData.time = uniforms.elapsed;
  water.userData.setSky = (mode: SkyMode) => {
    uniforms.dim.value = mode === 'dusk' ? 0 : mode === 'rain' ? .37 : 1;
    uniforms.weather.value = mode === 'dusk' ? .76 : mode === 'rain' ? .04 : .47;
  };
  geometry.addEventListener('dispose', () => water.dispose());
  return water;
}
