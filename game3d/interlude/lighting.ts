import * as THREE from 'three';
import { bindActorLights } from './actorLight';
import type { Actor } from './cast';
import type { AreaId, HomeScene } from './homeScene';
import type { SkyMode } from './outdoor/state';

// 低角度斜阳穿过南窗，照向沙发和餐桌。窗光、尘埃与阴影使用同一方向。
export const WINDOW_SUN = new THREE.Vector3(5, 7.8, 20);

// 环境光、键光、镜头补光分别控制。夜色保留冷色的轮廓和漫反射，让灯下的暖色仍然可辨。
const SKY = {
  dusk:     { sky: 0xffffff, top: 0x94a5d9, haze: 0xdba9ac, sun: 0xffd4aa, hemi: 0xd1deff, ground: 0xa48378, fill: 0xf2f2ff, exposure: 1,    lamp: 1,    dim: 0 },
  night:    { sky: 0x485db0, top: 0x141e4a, haze: 0x293868, sun: 0x93aeff, hemi: 0x91abff, ground: 0x756794, fill: 0xb8ceff, exposure: 0.82, lamp: 1.55, dim: 1 },
  rain:     { sky: 0x9dbde0, top: 0x576e97, haze: 0x8ca2c3, sun: 0xbacdf2, hemi: 0xc3dcff, ground: 0x928ba4, fill: 0xdfeaff, exposure: 0.96, lamp: 1.22, dim: 0.46 },
  festival: { sky: 0x765fae, top: 0x281e52, haze: 0x513566, sun: 0xc4a6ff, hemi: 0xaba6ff, ground: 0x90647b, fill: 0xffe2d5, exposure: 0.87, lamp: 1.65, dim: 0.9 },
};

interface Lights {
  hemi: THREE.HemisphereLight;
  fill: THREE.DirectionalLight;
  sun: THREE.DirectionalLight;
  sky: THREE.ShaderMaterial;
  actors: Actor[];
}

/** 只在初次进入、切场或翻挂历时更新，避免每帧遍历。 */
export function lightArea(scene: THREE.Scene, area: HomeScene, id: AreaId, mode: SkyMode, lights: Lights) {
  const { hemi, fill, sun, sky } = lights;
  const outside = id === 'street' || area.place?.profile === 'outdoor';
  const room = id === 'house' || id === 'up';
  const night = mode === 'night' || mode === 'festival';
  const rain = mode === 'rain';
  const weather = SKY[mode];
  const light = room || outside ? weather : SKY.dusk;

  const u = sky.uniforms;
  u.tint.value.set(weather.sky);
  u.zenith.value.set(weather.top);
  u.night.value = night;
  u.rain.value = rain;
  u.coast.value = id === 'beach';
  (scene.background as THREE.Color).set(weather.top);
  hemi.color.set(light.hemi);
  hemi.groundColor.set(light.ground);
  sun.color.set(light.sun);
  fill.color.set(light.fill);

  if (id === 'house') {
    hemi.intensity = 0.68;
    fill.intensity = 0.75;
    sun.intensity = 2.04 - light.dim * 1.48;
    if (night) fill.color.set(0xffe1c8);
  } else if (id === 'up') {
    hemi.intensity = 0.50;
    hemi.groundColor.set(night ? 0x927d99 : 0xe4af86);
    fill.intensity = 0.27;
    sun.intensity = 0;
  } else if (outside) {
    hemi.intensity = night ? 0.58 : rain ? 0.84 : 0.66;
    fill.intensity = night ? 0.48 : 0.4;
    sun.intensity = night ? 0.48 : rain ? 0.64 : 1.42;
  } else {
    hemi.intensity = 0.56;
    hemi.groundColor.set(id === 'arcade' ? 0x9462b4 : id === 'konbini' ? 0xc4b6af : 0x9c939f);
    fill.intensity = 0.34;
    sun.intensity = 0;
  }
  sun.castShadow = sun.intensity > 0;
  const span = id === 'house' ? 7 : 16;
  const cam = sun.shadow.camera;
  Object.assign(cam, { left: -span, right: span, top: span, bottom: -span });
  cam.updateProjectionMatrix();

  const [color, near, far] = area.place?.fog ?? (outside ? [0xd6a6aa, 18, 56] : [0xc8b8c8, 60, 180]);
  scene.fog = outside
    ? new THREE.Fog(mode === 'dusk' ? color : weather.haze, near * (rain ? 0.6 : 1), far * (rain ? 0.92 : 1.34))
    : new THREE.Fog(color, near, far);

  area.dimming.value = weather.dim;
  area.rain.value = rain;
  area.place?.objs.water?.userData.setSky(mode);
  area.root.traverse(o => {
    if (o instanceof THREE.PointLight && outside) {
      o.userData.base ??= o.intensity;
      // 高处灯具到地面有近四米，入夜补偿衰减；低处的售货机与灯箱保持原亮度。
      const overhead = THREE.MathUtils.smoothstep(o.position.y, 2.4, 3.85);
      o.intensity = o.userData.base * weather.lamp * (1 + 0.95 * overhead * weather.dim);
    }
    if (!(o instanceof THREE.Mesh)) return;
    const mat = o.material;
    if (o.userData.sky) mat.color.set(weather.sky);
    if (mat.userData?.windowLights) {
      mat.color.set(night ? 0x5268ac : rain ? 0xafc2dc : 0xffffff);
      mat.userData.windowLights.value = night ? .86 : rain ? .26 : .12;
    }
    if (mat.userData?.townWindow) {
      mat.color.set(night ? 0x8392cc : rain ? 0xb7d0dd : 0xffffff);
      mat.emissiveIntensity = night ? 0.44 : rain ? 0.29 : 0.26;
    }
  });
  area.bedroom?.setLight(mode);
  bindActorLights(lights.actors, scene, area, id, sun, hemi, weather.sun);
  return {
    exposure: outside ? weather.exposure : 1,
    warmth: room || outside ? (night ? 0.002 : rain ? -0.01 : 0.023) : 0.012,
    shafts: mode === 'dusk' ? .15 : 0,
  };
}

/** 保留 Cycles 烘焙的明暗结构。夜间压低窗外直射光，在客厅台灯、餐桌附近保留暖光。 */
export function shadeBaked(mat: THREE.MeshBasicMaterial | THREE.MeshLambertMaterial, dimming: THREE.IUniform<number>) {
  mat.onBeforeCompile = shader => {
    shader.uniforms.uDimming = dimming;
    shader.vertexShader = 'varying vec3 vRoomPos;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vRoomPos = (modelMatrix * vec4(position, 1.0)).xyz;
    `);
    if (mat instanceof THREE.MeshLambertMaterial) {
      // Lambert 提供阴影坐标。只使用太阳的遮挡结果，不重复叠加已经烘焙的环境光与灯具。
      shader.uniforms.uWindowSun = { value: WINDOW_SUN };
      shader.fragmentShader = 'uniform vec3 uWindowSun;\n' + shader.fragmentShader
        .replace('#include <shadowmap_pars_fragment>', '#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>')
        .replace(/#include <lights_fragment_begin>[\s\S]*?#include <lights_fragment_end>/, `
          vec3 irradiance = texture2D(lightMap, vLightMapUv).rgb * lightMapIntensity * RECIPROCAL_PI;
          // 收住旧贴图里已经很亮的直射部分。保留椅脚、靠垫和墙角原本的遮蔽层次。
          vec3 base = irradiance / (1. + .52 * irradiance);
          vec3 n = inverseTransformDirection(normal, viewMatrix);
          vec3 L = normalize(uWindowSun);
          float depth = -1.76 - vRoomPos.z;
          vec2 pane = vRoomPos.xy + depth * uWindowSun.xy / uWindowSun.z;
          float opening = smoothstep(0., .04, min(min(pane.x - 9.30, 13.55 - pane.x), min(pane.y - 1.16, 3.28 - pane.y)));
          float clearSky = 1. - smoothstep(.01, .44, uDimming);
          float beam = opening * step(.01, depth) * getShadowMask() * clearSky;
          float floorGlow = (1. - smoothstep(1.12, 3.8, vRoomPos.y)) * (1. - max(0., n.y));
          float windowGlow = 1. - smoothstep(.1, 5.1, distance(vRoomPos, vec3(11., 1.7, -1.76)));
          vec3 bounce = vec3(.39, .162, .057) * (.42 * windowGlow + .66 * floorGlow) * smoothstep(.02, .46, base.r);
          vec3 light = max(base * vec3(1.13, 1.01, .94), vec3(.055, .052, .066)) + bounce;
          float sunlit = 3.65 * max(0., dot(n,L)) * beam;
          reflectedLight.directDiffuse = diffuseColor.rgb * vec3(1., .765, .48) * (sunlit / (1. + .18 * sunlit));

          #ifdef WOOD_FLOOR
            // 从地板的反射方向找窗洞，打蜡木板只保留一层模糊的窗光。
            vec3 ray = reflect(normalize(vRoomPos - cameraPosition), n);
            vec2 edge = abs(vRoomPos.xy + depth * ray.xy / max(.05, ray.z) - vec2(11.42, 2.22));
            float haze = (1. - smoothstep(1.55, 2.64, edge.x)) * (1. - smoothstep(.6, 1.49, edge.y));
            float sheen = haze * smoothstep(.08, .4, ray.z) * smoothstep(.0, .25, depth);
            reflectedLight.directDiffuse += vec3(.165,.114,.078) * sheen * (.34 + base.r) * (1. - uDimming);
          #endif
          reflectedLight.indirectDiffuse = light;
        `);
    }
    shader.fragmentShader = 'varying vec3 vRoomPos; uniform float uDimming;\n' + shader.fragmentShader.replace('#include <aomap_fragment>', `
      vec3 baked = max(reflectedLight.indirectDiffuse, vec3(0.108, 0.1, 0.134));
      float key = smoothstep(0.28, 1.25, dot(baked, vec3(.2126, .7152, .0722)));
      vec3 dusk = baked * mix(vec3(.93, .96, 1.04), vec3(1.04, 1., .97), key);
      float desk = 1. - smoothstep(.25, 2.15, distance(vRoomPos, vec3(7.62, 2.15, -3.55)));
      float table = 1. - smoothstep(.65, 2.95, distance(vRoomPos, vec3(11.6, 3.15, -4.05)));
      vec3 evening = baked * vec3(.35, .44, .76) / (1. + .65 * key);
      evening += vec3(1., .58, .27) * (.48 * desk * mix(.48, 1., smoothstep(.10, .4, baked.g)) + .34 * table);
      reflectedLight.indirectDiffuse = mix(dusk, evening, uDimming) ${mat instanceof THREE.MeshLambertMaterial ? '* diffuseColor.rgb' : ''};
      #include <aomap_fragment>
    `);
  };
  mat.customProgramCacheKey = () => mat instanceof THREE.MeshLambertMaterial ? 'windowLight' : 'homeLight';
}

/** 只在雨天给柏油路加掠射反光，使用场景里灯的真实视空间位置。 */
export function wetAsphalt(mat: THREE.MeshToonMaterial, rain: THREE.IUniform<boolean>) {
  mat.onBeforeCompile = shader => {
    shader.uniforms.uRain = rain;
    shader.fragmentShader = 'uniform bool uRain;\n' + shader.fragmentShader.replace('#include <opaque_fragment>', `
      if (uRain) {
        vec3 eye = normalize(vViewPosition);
        float grazing = pow(1. - clamp(dot(normal, eye), 0., 1.), 3.);
        float wet = .45 + .55 * smoothstep(.02, .18, diffuseColor.g);
        vec3 reflection = vec3(.10, .17, .27) * grazing;
        #if NUM_POINT_LIGHTS > 0
          vec3 reflected = reflect(-eye, normal);
          for (int i = 0; i < NUM_POINT_LIGHTS; i++) {
            vec3 toLamp = pointLights[i].position + vViewPosition;
            float spec = pow(max(dot(normalize(toLamp), reflected), 0.), 36.);
            reflection += pointLights[i].color * spec / (5. + dot(toLamp, toLamp));
          }
        #endif
        outgoingLight = outgoingLight * .88 + wet * reflection;
      }
      #include <opaque_fragment>
    `);
  };
  mat.customProgramCacheKey = () => 'wetAsphalt';
}
