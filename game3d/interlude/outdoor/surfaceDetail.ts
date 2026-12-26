import * as THREE from 'three';
import { canvasTex, toon } from '../props';

// 在原有贴图和光照之上叠加一层不同尺度的取样。世界坐标跨过拼缝仍然连续。
const detail = {
  asphalt: `
    vec2 road = vSurfaceWorld.xz;
    vec3 stone = texture2D(map, mat2(1.13, .46, -.46, 1.13) * road).rgb;
    float wear = .5 + .5 * sin(road.x * 1.7 + sin(.81 * road.y));
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuse * stone, .26) * (1.04 + .11 * wear);`,
  wall: `
    float base = 1. - smoothstep(.0, .54, vSurfaceWorld.y);
    diffuseColor.rgb *= mix(vec3(1.), vec3(.69, .71, .77), base);`,
  sand: `
    vec2 p = vSurfaceWorld.xz;
    vec3 grain = texture2D(map, mat2(.31, .18, -.18, .31) * p).rgb;
    float swell = sin(p.x * .63 + sin(p.y * .91)) + .6 * cos(p.y * 1.9 + .77 * p.x);
    diffuseColor.rgb = mix(diffuseColor.rgb, grain, .37) * (1. + .047 * swell);
    // 干沙、退潮留下的潮痕和接近水面的深色湿沙。
    float wave = .58 * sin(p.x * .7) + .33 * sin(1.73 * p.x + swell) + .12 * sin(4.7 * p.x);
    float wet = smoothstep(5.8, 11., p.y + wave);
    diffuseColor.rgb *= mix(vec3(1.), vec3(.64, .66, .72), wet);
    diffuseColor.rgb *= mix(vec3(1.), vec3(.60, .72, .79), smoothstep(.015, .17, -vSurfaceWorld.y));`,
  grass: `
    vec2 p = vSurfaceWorld.xz;
    vec3 blades = texture2D(map, mat2(.36, .12, -.12, .36) * p).rgb;
    float sun = .5 + .5 * sin(p.x * .82 + .72 * cos(p.y * .98)) * cos(p.y * .72 - p.x * .56);
    diffuseColor.rgb = mix(diffuseColor.rgb, blades, .31) * mix(vec3(.89, .93, .94), vec3(1.13, 1.04, .97), sun);`,
};

// 保留 wetAsphalt 的雨天反光。仅用于有独立纹理的地面和外墙，不改公共颜色缓存。
export function finishStreet(mat: THREE.MeshToonMaterial, kind: keyof typeof detail) {
  const before = mat.onBeforeCompile, key = mat.customProgramCacheKey();
  mat.onBeforeCompile = (shader, renderer) => {
    before.call(mat, shader, renderer);
    shader.vertexShader = 'varying vec3 vSurfaceWorld;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vSurfaceWorld = (modelMatrix * vec4(transformed, 1.)).xyz;
    `);
    shader.fragmentShader = 'varying vec3 vSurfaceWorld;\n' + shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      ${detail[kind]}
    `);
  };
  mat.customProgramCacheKey = () => key + '-' + kind;
  return mat;
}

// 散沙边坡从原沙洲的上沿向外延伸，最低点在最低水位以下。坐标与沙洲贴图连续。
export function sandbarEdges() {
  const geo = new THREE.BufferGeometry(), vertices = [], uv = [], indices = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i <= 32; i++) {
      const z = (i / 32 - 0.5) * 14;
      const width = 0.59 + 0.19 * Math.sin(1.8 * z + side) + 0.14 * Math.cos(4.3 * z) + 1.7 * Math.max(0, -z / 7) ** 3;
      const k = vertices.length / 3;
      vertices.push(1.1 * side, -0.02, z, (1.1 + width) * side, -0.21, z);
      const u = 0.5 + side * 0.5, v = 1 - i / 32;
      uv.push(u, v, u + width / 2.2 * side, v);
      if (i < 32) {
        const l = side > 0 ? k : k + 1, r = side > 0 ? k + 1 : k;
        indices.push(l, l + 2, r, r, l + 2, r + 2);
      }
    }
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

let soil: THREE.Texture;
export function groundCover() {
  soil ??= canvasTex(128, 128, c => {
    const fade = c.createRadialGradient(64, 64, 0, 64, 64, 62);
    fade.addColorStop(0, '#ffffffa6');
    fade.addColorStop(.48, '#ffffff75');
    fade.addColorStop(1, '#ffffff00');
    c.fillStyle = fade; c.fillRect(0, 0, 128, 128);
  });
  return toon(0xffffff, soil, { transparent: true, depthWrite: false });
}
