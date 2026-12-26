import * as THREE from 'three';
import { canvasTex, toon } from './props';

// 静态装饰只参与绘制，不进入房间和街道的碰撞网格。
export type Detail = [x: number, y: number, z: number, width: number, height: number, depth: number, color: number];
export function details(root: THREE.Group, items: Detail[], geometry: THREE.BufferGeometry = new THREE.BoxGeometry()) {
  const batch = new THREE.InstancedMesh(geometry, toon(0xffffff), items.length);
  const matrix = new THREE.Matrix4(), tint = new THREE.Color();
  items.forEach(([x, y, z, w, h, d, color], i) => {
    batch.setMatrixAt(i, matrix.makeScale(w, h, d).setPosition(x, y, z));
    batch.setColorAt(i, tint.set(color));
  });
  batch.userData.keepMat = batch.userData.noCollide = true;
  batch.receiveShadow = batch.castShadow = true;
  root.add(batch);
  return batch;
}

export const bookCovers = [0x5479a3, 0x7caab3, 0xffecd3, 0xe3957c, 0xbd6457, 0x556480, 0xdbb072];

/** 层板高度按 house.glb 的上表面取值；电视柜中央留给手柄，餐桌留给牌局。 */
export function addLivingDetails(root: THREE.Group) {
  const pieces: Detail[] = [];
  // 靠窗的书架：一排成套的书，零散的画册和带提手的布盒。
  for (const [x, y, n] of [[7.48, 1.476, 10], [7.87, 1.796, 6], [7.51, 2.116, 8], [8.45, 2.436, 8]]) {
    for (let i = 0; i < n; i++) {
      const h = 0.216 + Math.floor(i / 3) * 0.012;
      const xx = x + i * 0.052;
      pieces.push([xx, y + h / 2, -2.005, 0.048, h, 0.21, bookCovers[Math.floor(i / 2) + 1]],
        [xx, y + h - 0.046, -2.111, 0.038, 0.018, 0.004, 0xfff1db]);
    }
  }
  for (const [x, y] of [[7.65, 1.188], [8.6, 1.188], [8.57, 1.796], [7.73, 2.436]]) {
    pieces.push([x, y + 0.094, -2, 0.376, 0.188, 0.21, 0xc7b298],
      [x, y + 0.188, -2, 0.39, 0.026, 0.22, 0xe3ceb0],
      [x, y + 0.116, -2.106, 0.083, 0.024, 0.004, 0x7c5b4b]);
  }
  for (let i = 0; i < 4; i++) {
    pieces.push([8.57 + 0.008 * i, 1.495 + i * 0.038, -2, 0.245, 0.038, 0.19, bookCovers[i + 2]],
      [7.674, 1.206 + i * 0.030, -4.17, 0.21, 0.03, 0.248, bookCovers[i]]);
  }
  // 两只杯子放在厨房的传菜台，后方是木盖调料罐。
  const jars: Detail[] = [];
  for (let i = 0; i < 3; i++) {
    const x = 12.02 + 0.16 * i, h = 0.19 - i * 0.028;
    jars.push([x, 1.973 + h / 2, -7.55, 0.123, h, 0.123, 0xf2e6cf],
      [x, 1.982 + h, -7.55, 0.13, 0.02, 0.13, 0xa8714d]);
  }
  for (const [x, color] of [[10.55, 0x8db9d5], [10.78, 0xe58660]]) {
    jars.push([x, 1.944, -5.85, 0.104, 0.11, 0.104, color],
      [x, 2.001, -5.85, 0.089, 0.005, 0.089, 0xfff5dc]);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.008, 6, 12), toon(color));
    handle.position.set(x + 0.055, 1.947, -5.85); root.add(handle);
  }
  details(root, pieces).castShadow = false;
  details(root, jars, new THREE.CylinderGeometry(0.5, 0.49, 1, 20));

  // 靛蓝棉织短毯沿沙发铺开，边缘避开角色脚底接触影的高度。
  const weave = canvasTex(256, 512, c => {
    c.fillStyle = '#63819a'; c.fillRect(0, 0, 256, 512);
    c.strokeStyle = '#f1e2bf'; c.lineWidth = 4; c.strokeRect(12, 16, 232, 480);
    for (const y of [34, 478]) for (let x = 28; x <= 228; x += 20) {
      c.save(); c.translate(x, y); c.rotate(Math.PI / 4); c.fillStyle = '#ebb297'; c.fillRect(-4, -4, 8, 8); c.restore();
    }
    c.fillStyle = '#f6f0d820';
    for (let y = 0; y < 512; y += 4) c.fillRect(0, y, 256, 1);
  });
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 2.06), toon(0xffffff, weave));
  rug.position.set(8.51, 1.127, -4.07); rug.rotation.x = -Math.PI / 2; rug.receiveShadow = true;
  root.add(rug);

  // 落地窗外是一条狭长的草坪，木格栅与灌木接住窗外天际线。
  const fence: Detail[] = [], green: Detail[] = [];
  for (let i = 0; i <= 10; i++) fence.push([5 + i * 1.23, 1.43, 1.04, 0.08, 1.23, 0.08, 0x916048]);
  for (let i = 0; i < 8; i++) fence.push([11.15, 0.92 + i * 0.146, 1.002, 12.3, 0.123, 0.034, 0xb98559]);
  for (let i = 0; i < 25; i++) {
    const h = 0.76 + Math.sin(i * 0.8) * 0.24;
    green.push([5.15 + i * 0.49, 0.87 + h * 0.4, 0.52, 0.96, h, 0.8, [0x5d8446, 0x719c53, 0x7aaa66][i % 3]]);
  }
  details(root, fence).castShadow = false;
  details(root, green, new THREE.IcosahedronGeometry(0.5, 1)).castShadow = false;
}
