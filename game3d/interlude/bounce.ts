import * as THREE from 'three';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';

/**
 * 从线性 HDR 颜色和同帧深度估算小范围的遮蔽与漫反射回光。
 * 只取朝向表面、相距不到半米的样本，避免给远景和人物剪影描边。
 */
export function makeBouncePass() {
  return new ShaderPass({
    uniforms: {
      tDiffuse: { value: null }, tDepth: { value: null },
      frustum: { value: new THREE.Vector4() }, strength: { value: 1 },
    },
    vertexShader: `
      varying vec2 uv0;
      void main() {
        uv0 = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec2 uv0;
      uniform sampler2D tDiffuse, tDepth;
      uniform vec4 frustum; // 水平、垂直半视角的正切值，近、远平面
      uniform float strength;

      vec3 viewPos(vec2 st) {
        float depth = texture2D(tDepth, st).r;
        float z = frustum.z * frustum.w / mix(frustum.w, frustum.z, depth);
        return vec3((st * 2. - 1.) * frustum.xy, -1.) * z;
      }
      // 靠近遮挡边界时，优先从与中心深度相近的一侧求法线。
      vec3 tangentAt(vec3 p, vec2 delta) {
        vec3 a = viewPos(uv0 + delta) - p;
        vec3 b = p - viewPos(uv0 - delta);
        return abs(a.z) < abs(b.z) ? a : b;
      }
      void main() {
        vec4 base = texture2D(tDiffuse, uv0);
        vec3 p = viewPos(uv0);
        if (-p.z > 28.) { gl_FragColor = base; return; }
        vec2 pixel = 1. / vec2(textureSize(tDepth, 0));
        vec3 normal = normalize(cross(tangentAt(p, vec2(pixel.x, 0.)), tangentAt(p, vec2(0., pixel.y))));
        vec2 radius = .42 / (max(-p.z, 1.4) * 2. * frustum.xy);
        vec2 dir = vec2(.92, .392);
        float cover = 0.;
        vec3 bounce = vec3(0.);
        // 固定螺旋，静止镜头没有随机噪点。近密远疏，权重随世界空间距离衰减。
        for (int i = 0; i < 12; ++i) {
          float t = (float(i) + 1.) / 12.;
          vec2 st = uv0 + dir * radius * (.05 + t * t);
          dir = mat2(-.73737, .67549, -.67549, -.73737) * dir;
          vec3 delta = viewPos(st) - p;
          float dist2 = dot(delta, delta);
          float weight = max(0., dot(normal, delta) - .007) * inversesqrt(dist2 + .0004);
          weight *= 1. - smoothstep(.008, .21, dist2);
          cover += weight;
          bounce += weight * min(texture2D(tDiffuse, st).rgb, vec3(1.3));
        }
        float amount = strength * (1. - smoothstep(12., 28., -p.z)) / 12.;
        vec3 diffuse = base.rgb * min(.43, cover * amount * 1.55);
        vec3 reflected = bounce * amount * (.12 + .32 * min(base.rgb, vec3(1.)));
        gl_FragColor = vec4(base.rgb - diffuse + reflected, base.a);
      }`,
  });
}
