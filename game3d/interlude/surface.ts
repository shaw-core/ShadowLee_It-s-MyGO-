import * as THREE from 'three';
import { gradient } from './props';

type Finish = 'glass' | 'metal' | 'wood' | 'fabric';

// 保留和房屋一致的漫反射色阶，在几何体局部空间刻画纹理。用导数消除远处细丝和木纹的闪烁。
const finish = {
  wood: `
    vec2 grain = abs(vLocalNormal.y) > .6 ? vSurface.xz : vec2(vSurface.x + vSurface.z, vSurface.y);
    float ring = grain.y * 225. + sin(grain.x * 6. + sin(grain.y * 18.)) * 3. + sin(grain.y * 54.);
    float detail = 1. - smoothstep(.6, 3.14, fwidth(ring));
    outgoingLight *= 1. + .038 * sin(ring * .19) + detail * (.054 * sin(ring) + .026 * sin(ring * 1.86));
    outgoingLight += .026 * warm * pow(max(0., reflection.y), 5.);`,
  fabric: `
    vec2 weave = vec2(vSurface.x + vSurface.z, vSurface.y + vSurface.z) * 560.;
    vec2 threads = sin(weave) * (1. - smoothstep(vec2(.7), vec2(3.14), fwidth(weave)));
    outgoingLight *= 1. + .055 * (threads.x + threads.y);
    outgoingLight += (.07 + .24 * diffuseColor.rgb) * pow(edge, 2.) * warm;`,
  metal: `
    float strip = smoothstep(.18, .4, reflection.y) * (1. - smoothstep(.41, .58, reflection.y));
    outgoingLight *= .72 + .34 * smoothstep(-.22, .28, reflection.y);
    outgoingLight += warm * (.12 * strip + .035 * edge) + shine * .24;`,
  glass: `
    float strip = smoothstep(.91, .985, cos(9. * reflection.x + 4. * reflection.y));
    float fresnel = pow(edge, 3.);
    outgoingLight = outgoingLight * .78 + warm * (.085 + .23 * strip + .34 * fresnel) + .44 * shine;
    diffuseColor.a += (1. - diffuseColor.a) * (.41 * fresnel + .055 * strip);`,
};

export function surface(kind: Finish, color: THREE.ColorRepresentation, map: THREE.Texture | null = null, opacity = 1) {
  const mat = new THREE.MeshToonMaterial({
    color, map, gradientMap: gradient(), opacity, transparent: opacity < 1, depthWrite: opacity === 1,
  });
  mat.customProgramCacheKey = () => 'finish-' + kind;
  mat.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 vSurface, vLocalNormal;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vSurface = position;
      vLocalNormal = normal;
    `);
    shader.fragmentShader = 'varying vec3 vSurface, vLocalNormal;\n' + shader.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 eye = normalize(vViewPosition);
      vec3 ray = reflect(-eye, normal);
      vec3 reflection = inverseTransformDirection(ray, viewMatrix);
      float edge = 1. - clamp(dot(eye, normal), 0., 1.);
      vec3 warm = vec3(.32);
      #if NUM_HEMI_LIGHTS > 0
        warm += hemisphereLights[0].skyColor;
      #endif
      vec3 shine = vec3(0.);
      #if NUM_POINT_LIGHTS > 0
        for (int i = 0; i < NUM_POINT_LIGHTS; i++) {
          vec3 delta = pointLights[i].position + vViewPosition;
          float highlight = pow(max(0., dot(normalize(delta), ray)), 40.);
          shine += pointLights[i].color * highlight / (1. + dot(delta, delta));
        }
      #endif
      #if NUM_DIR_LIGHTS > 0
        for (int i = 0; i < NUM_DIR_LIGHTS; i++)
          shine += directionalLights[i].color * pow(max(0., dot(directionalLights[i].direction, ray)), 42.);
      #endif
      shine /= 1. + shine;
      ${finish[kind]}
      #include <opaque_fragment>
    `);
  };
  return mat;
}
