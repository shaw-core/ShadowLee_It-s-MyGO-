import * as THREE from 'three';
import { loadSkyTex } from './props';

/** 延续原全景贴图的朝向和水平线，仰角高于贴图范围时平滑过渡到天顶。 */
export function makeSky() {
  const panorama = { value: loadSkyTex(t => { panorama.value = t; }) };
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, toneMapped: false,
    uniforms: {
      panorama, tint: { value: new THREE.Color() }, zenith: { value: new THREE.Color() },
      night: { value: false }, rain: { value: false }, coast: { value: false }, time: { value: 0 },
    },
    vertexShader: `
      varying vec3 direction;
      varying float longitude;
      void main() {
        direction = position;
        longitude = uv.x;
        // 镜像相机也从球心看天空，倒影中的地平线和实景一致。
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.);
      }`,
    fragmentShader: `
      uniform sampler2D panorama;
      uniform vec3 tint, zenith;
      uniform bool night, rain, coast;
      uniform float time;
      varying vec3 direction;
      varying float longitude;

      float ridge(float a) {
        return .48 * sin(a * 5.) + .22 * sin(a * 13. + .8)
          + .16 * cos(a * 31.) + .08 * sin(a * 77.) + .035 * sin(a * 213.);
      }
      void main() {
        vec3 d = normalize(direction);
        float a = longitude * 6.2831853;
        float h = d.y / max(.1, length(d.xz));
        vec2 st = vec2(longitude * 2., (150. * h + 23.) / 110.);
        vec3 clouds = texture2D(panorama, st + vec2(.002 * sin(time * .025), 0.)).rgb;
        vec3 sky = clouds * tint;
        float duskGlow = max(0., dot(d, normalize(vec3(-1.4, .27, 1.))));
        float band = exp(-9. * abs(h - .05));
        if (night) {
          sky = mix(sky, vec3(.038, .087, .22), .62 * band);
          sky += vec3(.024, .042, .065) * band;
        } else if (rain) {
          float v = dot(clouds, vec3(.21, .72, .07));
          sky = mix(sky, v * vec3(.43, .6, .83), .63);
        } else {
          sky += vec3(.16, .062, .009) * band * duskGlow;
        }
        sky = mix(sky, zenith, smoothstep(.33, .60, d.y));

        // 保持和主光相同的方位。云层遮蔽和有限的亮度让日月边缘仍有颜色。
        if (!rain) {
          vec3 source = normalize(vec3(-1.4, night ? .45 : .27, 1.));
          float r = distance(d, source);
          float disk = 1. - smoothstep(.018, .021, r);
          vec3 light = night ? vec3(.67, .81, 1.) : vec3(1., .79, .36);
          float veil = smoothstep(.02, .5, clouds.g);
          sky += light * (exp(-r * 13.) * .14 + exp(-r * 44.) * .21) * (.4 + .6 * veil);
          sky = mix(sky, light * (1.02 + .25 * veil), disk);
        }

        // 海湾只在岬角背后露出远山，中间留出一段开阔海平线。
        if (h < .19) {
          float span = coast ? smoothstep(.13, .68, abs(d.x)) * .48 : 1.;
          float farY = span * (.097 + .064 * ridge(a)) - .004;
          float nearY = span * (.048 + .037 * ridge(a + 1.35)) - .004;
          vec3 farTint = night ? vec3(.046, .067, .16) : rain ? vec3(.23, .3, .42) : vec3(.49, .34, .45);
          vec3 nearTint = night ? vec3(.024, .037, .096) : rain ? vec3(.137, .19, .28) : vec3(.27, .22, .34);
          sky = mix(sky, farTint, .79 * (1. - smoothstep(farY, farY + .003, h)));
          sky = mix(sky, nearTint, .86 * (1. - smoothstep(nearY, nearY + .003, h)));
        }
        gl_FragColor = vec4(sky, 1.);
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(190, 72, 36).rotateY(Math.PI / 2), material);
  dome.frustumCulled = false;
  // 放在实体之后绘制，只对未被建筑遮挡的像素执行天空着色。
  dome.renderOrder = 100;
  return dome;
}
