import * as THREE from 'three';
import { canvasTex, toon } from '../props';
import type { Place } from './kit';

const count = 20, lifetime = 8, stride = 0.47;

// 整条脚印只有一个绘制批次。顶点颜色的透明度按落脚时间衰减。
function makeTracks(place: Place) {
  const print = canvasTex(64, 112, c => {
    c.fillStyle = '#a27653';
    c.beginPath(); c.roundRect(11, 6, 42, 64, [20, 20, 14, 14]); c.fill();
    c.beginPath(); c.roundRect(16, 78, 32, 26, 9); c.fill();
    c.fillStyle = '#cda983';
    for (const y of [25, 36, 47, 58, 87]) c.fillRect(17, y, 30, 3);
  });
  const geometry = new THREE.BufferGeometry();
  const vertices = new THREE.BufferAttribute(new Float32Array(count * 12), 3);
  const colors = new THREE.BufferAttribute(new Float32Array(count * 16), 4);
  const indices = [], uv = [], normals = [];
  for (let k = 0; k < count * 4; k += 4) {
    indices.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
    for (let j = 0; j < 4; j++) normals.push(0, 1, 0);
    uv.push(0, 0, 1, 0, 0, 1, 1, 1);
  }
  geometry.setIndex(indices);
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setAttribute('color', colors); geometry.setAttribute('position', vertices);
  const mat = toon(0xffffff, print, { transparent: true, depthWrite: false, vertexColors: true });
  const mesh = new THREE.Mesh(geometry, mat);
  mesh.frustumCulled = false; mesh.receiveShadow = true;
  mesh.userData.noCollide = mesh.userData.keepMat = true;
  place.root.add(mesh);

  const times = new Float64Array(count).fill(-Infinity);
  const water = place.objs.water.position;
  let lastX = 0, lastZ = 0, lastTime = -Infinity, head = 0;
  return (position: THREE.Vector3, grounded: boolean, time: number) => {
    const x = position.x - place.root.position.x, z = position.z - place.root.position.z;
    const dx = x - lastX, dz = z - lastZ, distance = Math.hypot(dx, dz);
    // 沙洲比海滩低 2cm，按实际水面边缘抹除。石礁、车站台阶和传送不落印。
    const bar = z > 11.25 && z < 23.6 && Math.abs(x - 6) < 0.88;
    const floor = bar ? -0.02 : 0;
    const reset = !grounded || time - lastTime > 0.25 || distance > 0.96 ||
      Math.abs(position.y - place.root.position.y - floor) > 0.06 || (z > 10.75 && !bar);
    if (!reset && distance >= stride) {
      const side = head % 2 ? 0.085 : -0.085, fx = dx / distance, fz = dz / distance;
      for (let j = 0; j < 4; j++) {
        const along = (j < 2 ? -0.156 : 0.156) - 0.09;
        const across = side + (j % 2 ? 0.086 : -0.086);
        vertices.setXYZ(head * 4 + j, x + fx * along + fz * across, floor + 0.004, z + fz * along - fx * across);
      }
      vertices.needsUpdate = true;
      times[head] = time; head = (head + 1) % count;
    }
    if (reset || distance >= stride) { lastX = x; lastZ = z; }
    lastTime = time;
    let active = false;
    for (let i = 0; i < count; i++) {
      if (times[i] === -Infinity) continue;
      const k = i * 4;
      const covered = (vertices.getZ(k) + vertices.getZ(k + 3)) / 2 > water.z - 45 && vertices.getY(k) <= water.y + 0.004;
      const alpha = covered ? 0 : 0.62 * (1 - THREE.MathUtils.smoothstep(time - times[i], 1.5, lifetime));
      for (let j = 0; j < 4; j++) colors.setXYZW(k + j, 1, 1, 1, alpha);
      if (alpha === 0) times[i] = -Infinity;
      else active = true;
    }
    mesh.visible = active;
    if (active) colors.needsUpdate = true;
  };
}

const beaches = new WeakMap<Place, ReturnType<typeof makeTracks>>();
export function updateBeachTracks(place: Place, player: THREE.Vector3, onGround: boolean, time: number) {
  let draw = beaches.get(place);
  if (!draw) { draw = makeTracks(place); beaches.set(place, draw); }
  draw(player, onGround, time);
}
