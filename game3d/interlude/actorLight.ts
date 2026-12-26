import * as THREE from 'three';
import type { Actor } from './cast';
import type { AreaId, HomeScene } from './homeScene';

// 同一演员的材质共享一组世界空间参数。换景后重新绑定，不共享两个人的采样结果。
export class ActorLight {
  readonly direction = new THREE.Vector3(-0.6, 0.5, 0.4).normalize();
  readonly key = new THREE.Color(0xfff0e0);
  readonly bounce = new THREE.Color(0, 0, 0);
  readonly shade = new THREE.Color(1, 1, 1);
  update?: (dt: number) => void;
}

const floors: Partial<Record<AreaId, number>> = {
  house: 0xf2b887, up: 0xf5bf9b, konbini: 0xc8dbef, park: 0x97be81,
  river: 0x95c9b8, beach: 0xffdfa2, shrine: 0xc39876, arcade: 0xbb8be9,
  shotengai: 0xf8bd9c, backstage: 0x8c88b5, roof: 0xeab596,
};

/** 低频采样动态光源，移动时才重查头肩的日照遮挡。身体的细节阴影仍用原来的实时阴影贴图。 */
export function bindActorLights(actors: Actor[], scene: THREE.Scene, area: HomeScene, id: AreaId,
  sun: THREE.DirectionalLight, hemi: THREE.HemisphereLight, skyColor: number) {
  const local: THREE.PointLight[] = [];
  scene.traverse(o => { if (o instanceof THREE.PointLight) local.push(o); });
  const outside = id === 'street' || area.place?.profile === 'outdoor';
  const floor = new THREE.Color(floors[id] ?? 0xbab3c0);
  const sky = new THREE.Color(skyColor);
  const ambient = hemi.intensity;
  const dim = area.dimming.value;
  const near = new THREE.Vector3(), lamp = new THREE.Color();
  const ray = new THREE.Ray();

  for (const actor of actors) {
    const live = actor.light, target = new ActorLight();
    const chest = new THREE.Vector3(), shadowAt = new THREE.Vector3(Infinity, 0, 0);
    let delay = 0, first = true, visibility = 1;
    const gather = () => {
      const { key, bounce, direction, shade } = target;
      const level = hemi.intensity / ambient; // 桌游熄灯时跟随房间一起变暗
      direction.set(0, 0.22, 0);
      key.copy(hemi.color).multiplyScalar(0.24);
      shade.setRGB(1, 1, 1);
      bounce.copy(floor).multiplyScalar(outside ? 0.12 - 0.06 * dim : 0.13);
      if (outside) {
        ray.direction.subVectors(sun.position, sun.target.position).normalize();
        if (shadowAt.distanceToSquared(chest) > 0.014) {
          shadowAt.copy(chest);
          visibility = 1;
          for (let i = -1; i <= 1; i++) {
            ray.origin.copy(chest);
            ray.origin.x += i * 0.19;
            ray.origin.y += i ? 0 : 0.25;
            if (area.cameraBvh.raycastFirst(ray, THREE.DoubleSide, 0.06, 24)) visibility -= 1 / 3;
          }
        }
        const sunWeight = (0.22 + visibility * 0.66) * (1 - dim * 0.46);
        direction.addScaledVector(ray.direction, sunWeight);
        key.add(lamp.copy(sun.color).multiplyScalar(sunWeight));
        const occlusion = (1 - visibility) * (1 - dim * 0.56);
        shade.setRGB(1 - 0.19 * occlusion, 1 - 0.14 * occlusion, 1 - 0.045 * occlusion);
        bounce.multiplyScalar(1 - 0.44 * occlusion);
      } else if (id === 'house' || id === 'up' || id === 'konbini') {
        // 与模型实际窗洞对齐。到窗边更亮，拐进门厅或厕所后自然淡出。
        const x = chest.x, clamp = THREE.MathUtils.clamp;
        if (id === 'house') near.set(clamp(x, 9.3, 13.55), 2.72, -1.76);
        if (id === 'up') near.set(area.root.position.x - 0.4, 1.78, -3.8);
        if (id === 'konbini') near.set(x, 2, 3.52);
        near.sub(chest);
        const w = (1 - THREE.MathUtils.smoothstep(near.length(), 0.34, 4.5)) * (1 - dim * 0.46);
        key.add(lamp.copy(sky).multiplyScalar(w));
        direction.addScaledVector(near.normalize(), w);
        bounce.multiplyScalar(0.6 + 0.6 * w);
        if (id === 'house' && dim > 0) {
          // 一楼的两处暖灯已烘焙进背景；只给人物补上对应色温。
          const warm = (x: number, y: number, z: number, reach: number) => {
            near.set(x, y, z).sub(chest);
            const weight = dim * 0.72 * (1 - THREE.MathUtils.smoothstep(near.length(), 0.38, reach));
            key.add(lamp.setRGB(1, 0.58, 0.27).multiplyScalar(weight));
            direction.addScaledVector(near.normalize(), weight);
            bounce.add(lamp.multiplyScalar(0.06));
          };
          warm(7.62, 2.15, -3.55, 2.15);
          warm(11.6, 3.15, -4.05, 2.95);
        }
      }
      // 灯下同时带上主光的方向和地面的色溢。限幅避免靠近灯具时亮度突变。
      const lampWeight = outside ? 1 + 2.4 * dim : 1;
      for (const light of local) {
        if (light.intensity <= 0 || !light.visible || !light.parent?.visible) continue;
        light.getWorldPosition(near).sub(chest);
        const d2 = near.lengthSq();
        const falloff = light.distance ? Math.max(0, 1 - d2 / (light.distance ** 2)) : 1;
        const w = lampWeight * falloff * falloff * light.intensity / (1 + d2 + light.intensity);
        key.add(lamp.copy(light.color).multiplyScalar(w));
        direction.addScaledVector(near.normalize(), w);
        bounce.add(lamp.multiply(floor).multiplyScalar(0.08));
      }
      direction.normalize();
      key.multiplyScalar(level / Math.max(1, key.r * 0.86, key.g * 0.86, key.b * 0.86));
      bounce.multiplyScalar(level);
    };
    live.update = dt => {
      if (!actor.object.visible || !actor.object.parent) return;
      const position = actor.object.position;
      const jump = first || Math.abs(chest.x - position.x) + Math.abs(chest.z - position.z) > 1.5;
      delay -= dt;
      if (jump || delay <= 0) {
        chest.copy(position); chest.y += actor.current.startsWith('Sitting') ? 0.9 : 1.25;
        gather();
        delay = 0.083;
        first = false;
      }
      const t = jump ? 1 : 1 - Math.exp(-dt * 13);
      live.direction.lerp(target.direction, t).normalize();
      live.key.lerp(target.key, t);
      live.bounce.lerp(target.bounce, t);
      live.shade.lerp(target.shade, t);
    };
  }
}
