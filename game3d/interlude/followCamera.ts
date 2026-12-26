import * as THREE from 'three';
import type { MeshBVH } from 'three-mesh-bvh';

const up = new THREE.Vector3(0, 1, 0);
const corners = [[0, 0], [-1, -1], [-1, 1], [1, -1], [1, 1]];

/** 玩家指定的方向和距离保持独立，绕开墙角后镜头会自动归位。 */
export class FollowCamera {
  private arm = 3.2;
  private side = 0;
  private lift = 0;
  private ray = new THREE.Ray();
  private right = new THREE.Vector3();
  private vertical = new THREE.Vector3();
  private axis = new THREE.Vector3();

  private direction(yaw: number, pitch: number) {
    return this.axis.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
  }

  private clearance(world: MeshBVH, center: THREE.Vector3, dir: THREE.Vector3, reach: number, aspect: number) {
    this.ray.direction.copy(dir);
    this.right.crossVectors(up, dir).normalize();
    this.vertical.crossVectors(dir, this.right);
    // 覆盖 5cm 近裁面的四角和中心，留出平滑转身时的少量余量。
    for (const [x, y] of corners) {
      this.ray.origin.copy(center).addScaledVector(this.right, x * .043 * aspect).addScaledVector(this.vertical, y * .043);
      const hit = world.raycastFirst(this.ray, THREE.DoubleSide, 0, reach + .11);
      if (hit) reach = Math.min(reach, Math.max(.33, hit.distance - .11));
    }
    return reach;
  }

  update(camera: THREE.PerspectiveCamera, look: THREE.Vector3, feet: THREE.Vector3, world: MeshBVH,
    yaw: number, pitch: number, distance: number, dt: number) {
    const snap = dt >= .1; // 切场与开发页瞬移
    const center = feet.clone(); center.y += 1.02;
    const test = (side: number, lift: number) =>
      this.clearance(world, center, this.direction(yaw + side, pitch + lift), distance, camera.aspect);
    const direct = test(0, 0);
    let side = 0, lift = 0, best = direct;
    if (direct < 2.1) {
      // 先越过矮墙，再尝试让开门柱。保留当前侧别，避免在两个可行方向之间来回跳。
      const candidates = [[0, .26], [-.32, 0], [.32, 0], [-.61, .18], [.61, .18], [0, .6], [0, .91]];
      for (const [x, y] of candidates) {
        if (pitch + y > 1.30 || (y > .8 && best >= 1.5)) continue;
        const available = test(x, y);
        const cost = Math.abs(x) * .44 + y * .49 + (!snap && x * this.side < 0 ? .27 : 0);
        const score = Math.min(2.55, available) - cost;
        if (score > best + .095) { best = score; side = x; lift = y; }
      }
    }
    const response = snap ? 1 : 1 - Math.exp(-12 * dt);
    this.side += (side - this.side) * response;
    this.lift += (lift - this.lift) * response;
    const dir = this.direction(yaw + this.side, pitch + this.lift);
    const limit = this.clearance(world, center, dir, distance, camera.aspect);
    // 靠墙立即收臂，离开墙角缓慢回弹；插值之后再检查实际视线。
    this.arm = snap ? limit : Math.min(limit, THREE.MathUtils.lerp(this.arm, limit, 1 - Math.exp(-4.8 * dt)));
    const target = center.clone().addScaledVector(dir, this.arm);
    const blend = snap ? 1 : 1 - Math.exp(-14 * dt);
    camera.position.lerp(target, blend);
    look.lerp(center, blend);
    const actual = dir.subVectors(camera.position, look);
    const length = actual.length();
    if (length > .001) {
      actual.normalize();
      const safe = this.clearance(world, look, actual, length, camera.aspect);
      camera.position.copy(look).addScaledVector(actual, safe);
      // 只在受阻时略扩视野。宽阔处保留玩家原有的焦距。
      const fov = 55 + 13 * (1 - THREE.MathUtils.smoothstep(safe, 1.22, 2.25));
      camera.fov = THREE.MathUtils.lerp(camera.fov, fov, snap ? 1 : 1 - Math.exp(-9 * dt));
      camera.updateProjectionMatrix();
      // 让出少量画面给前进方向和地面，近距离回到居中构图。
      const shoulder = THREE.MathUtils.smoothstep(safe, 2.2, 3.2);
      const aim = look.clone().addScaledVector(this.right, shoulder * .18);
      aim.y -= .09 * (1 - shoulder);
      camera.lookAt(aim);
    }
  }
}
