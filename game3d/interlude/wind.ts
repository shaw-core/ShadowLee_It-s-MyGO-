import * as THREE from 'three';
import type { SkyMode } from './outdoor/state';

// 所有场景沿用探索时钟。把一阵风从街道吹向斜后方，雨天加强，夜间稍缓。
export const windTime = { value: 0 };
const strength = { value: 1 };

export function updateWind(t: number, mode: SkyMode) {
  windTime.value = t;
  strength.value = (mode === 'rain' ? 1.34 : mode === 'night' ? .68 : 1) * (.68 + .32 * Math.sin(.81 * t));
}

export function breeze(x: number, z: number, lag = 0) {
  return strength.value * Math.sin(1.67 * (windTime.value - lag) - .29 * x - .14 * z);
}

// 只让叶端、布边活动。实例缩放、朝向各异，先在世界坐标中算位移，再还原到本地。
// 阴影与表面使用同一位移，固定碰撞体和原始几何体都保持不变。
const masks = {
  leaves: '.038 + .022 * smoothstep(.8, 3.2, windPos.y)',
  stems: '.035 * smoothstep(-.5, .5, position.y)',
  hem: '.045 * smoothstep(0., .17, 2.62 - position.y)',
  curtain: '.026 * smoothstep(.0, 1., 1. - uv.y)',
  stall: '.058 * smoothstep(.0, 1., 1. - uv.y)',
};

export function inWind<T extends THREE.Mesh>(mesh: T, kind: keyof typeof masks) {
  const attach = (mat: THREE.Material, source: THREE.Material) => {
    const previous = source.onBeforeCompile, key = source.customProgramCacheKey();
    mat.customProgramCacheKey = () => key + '-wind-' + kind;
    mat.onBeforeCompile = (program, renderer) => {
      previous.call(mat, program, renderer);
      program.uniforms.windTime = windTime;
      program.uniforms.windStrength = strength;
      program.vertexShader = 'uniform float windTime, windStrength;\n' + program.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        mat4 basis = modelMatrix;
        #ifdef USE_INSTANCING
          basis *= instanceMatrix;
        #endif
        vec3 windPos = (basis * vec4(transformed, 1.)).xyz;
        float phase = windTime * 1.67 - dot(windPos.xz, vec2(.29, .14));
        float ripple = sin(phase * 3. + dot(windPos, vec3(3., 5., 2.)));
        float sway = windStrength * (sin(phase) + .23 * ripple) * (${masks[kind]});
        transformed += inverse(mat3(basis)) * vec3(sway, .1 * abs(sway), .48 * sway);
      `);
    };
    return mat;
  };
  const material = mesh.material as THREE.Material;
  mesh.material = attach(material.clone(), material);
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  mesh.customDepthMaterial = attach(depth, depth);
  return mesh;
}
