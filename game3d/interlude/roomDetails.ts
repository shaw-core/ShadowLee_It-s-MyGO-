import * as THREE from 'three';
import { canvasTex, toon } from './props';
import { surface } from './surface';

// 静态装饰只参与绘制，不进入房间和街道的碰撞网格。
export type Detail = [x: number, y: number, z: number, width: number, height: number, depth: number, color: number];
export function details(root: THREE.Group, items: Detail[], geometry: THREE.BufferGeometry = new THREE.BoxGeometry()) {
  const material = geometry.hasAttribute('color')
    ? toon(0xffffff, null, { vertexColors: true, side: THREE.DoubleSide })
    : toon(0xffffff);
  const batch = new THREE.InstancedMesh(geometry, material, items.length);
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

// 小物体在层板、窗台和桌布上的柔和接触影。一个房间只用一批。
export function contactShade(root: THREE.Group, spots: [number, number, number, number, number][]) {
  const tex = canvasTex(64, 64, c => {
    const shade = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    shade.addColorStop(0, '#421f3090'); shade.addColorStop(0.46, '#49273e60'); shade.addColorStop(1, '#48253b00');
    c.fillStyle = shade; c.fillRect(0, 0, 64, 64);
  });
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry().rotateX(-Math.PI / 2), mat, spots.length);
  const matrix = new THREE.Matrix4();
  spots.forEach(([x, y, z, w, d], i) => mesh.setMatrixAt(i, matrix.makeScale(w, 1, d).setPosition(x, y, z)));
  mesh.userData.keepMat = mesh.userData.noCollide = true;
  root.add(mesh);
}

export const bookCovers = [0x5479a3, 0x7caab3, 0xffecd3, 0xe3957c, 0xbd6457, 0x556480, 0xdbb072];

// house.glb 的这两组网格各自独占一种烘焙材质。原 UV 留给光照，另投射细纹。
function finishFurniture(root: THREE.Group) {
  for (const [name, wood] of [['Object_0001_4', true], ['Object_0001_3', false]] as const) {
    const mesh = root.getObjectByName(name);
    if (!(mesh instanceof THREE.Mesh) || !(mesh.material instanceof THREE.MeshLambertMaterial)) continue;
    const pos = mesh.geometry.attributes.position, p = new THREE.Vector3();
    const uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
      uv[i * 2] = wood ? p.x * 0.65 : p.z + p.x;
      uv[i * 2 + 1] = wood ? p.z + p.y : (p.x + p.y) * 2;
    }
    mesh.geometry.setAttribute('uv1', new THREE.BufferAttribute(uv, 2));
    const grain = canvasTex(512, 256, c => {
      c.fillStyle = '#fcfbfa'; c.fillRect(0, 0, 512, 256);
      if (wood) {
        for (let y = -6; y < 262; y++) {
          const tone = 0.115 + 0.049 * Math.sin(y * 0.38) + 0.057 * Math.cos(y * 2.2);
          c.strokeStyle = 'rgba(108,49,33,' + tone + ')';
          c.beginPath();
          for (let x = 0; x <= 512; x += 4) {
            const t = x * Math.PI / 256;
            c.lineTo(x, y + 2.8 * Math.sin(t + 0.05 * y) + 1.6 * Math.sin(t * 3 + 0.16 * y));
          }
          c.stroke();
        }
        c.fillStyle = '#7545283b';
        for (let y = 32; y < 256; y += 64) c.fillRect(0, y, 512, 1);
      } else {
        c.fillStyle = '#8c69501f';
        for (let i = 0; i < 512; i += 4) { c.fillRect(i, 0, 1, 256); c.fillRect(0, i, 512, 1); }
      }
    }, [1, 1]);
    grain.channel = 1;
    mesh.material.map = grain;
    mesh.material.color.multiplyScalar(wood ? 1.18 : 1.10);
    mesh.material.needsUpdate = true;
  }
}

// 沙发靠背上的薄毯，按背板与软垫轮廓搭过去，正面避开坐姿和合照。
function sofaThrow(root: THREE.Group) {
  const profile = [[9.582, 1.66], [9.64, 1.74], [9.705, 1.785], [9.744, 1.793],
    [9.795, 1.767], [9.866, 1.756], [9.873, 1.731], [9.855, 1.61], [9.848, 1.49], [9.837, 1.39]];
  const segments = 24;
  const geo = new THREE.PlaneGeometry(1, 1, segments, profile.length - 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i), [x, y] = profile[Math.floor(i / (segments + 1))];
    const fold = Math.sin(18 * u) + 0.5 * Math.sin(28 * u);
    pos.setXYZ(i, x + 0.005 * fold, y + 0.004 * fold, -3.535 + 0.298 * u + 0.042 * (1.74 - y));
  }
  geo.computeVertexNormals();
  const knit = canvasTex(128, 256, c => {
    c.fillStyle = '#779dad'; c.fillRect(0, 0, 128, 256);
    c.fillStyle = '#fbe4c7';
    for (const y of [8, 17, 208, 224, 241]) c.fillRect(0, y, 128, y === 224 ? 8 : 3);
    c.fillStyle = '#f5f4df28';
    for (let x = 0; x < 128; x += 4) c.fillRect(x, 0, 1, 256);
  });
  const cloth = surface('fabric', 0xffffff, knit);
  cloth.side = THREE.DoubleSide;
  const throwMesh = new THREE.Mesh(geo, cloth);
  throwMesh.receiveShadow = throwMesh.userData.noCollide = true;
  root.add(throwMesh);
}

/** 层板高度按 house.glb 的上表面取值；电视柜中央留给手柄，餐桌留给牌局。 */
export function addLivingDetails(root: THREE.Group) {
  finishFurniture(root);
  sofaThrow(root);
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
  const cups: Detail[] = [], handles: Detail[] = [];
  for (const [x, color] of [[10.55, 0x8db9d5], [10.78, 0xe58660]]) {
    cups.push([x, 1.889, -5.85, 1, 1, 1, color]);
    handles.push([x + 0.053, 1.947, -5.85, 1, 1, 1, color]);
    jars.push([x, 1.973, -5.85, 0.089, 0.004, 0.089, 0xad6b44]);
  }
  const rim = [[0, 0], [0.038, 0], [0.045, 0.01], [0.052, 0.106], [0.05, 0.11],
    [0.047, 0.11], [0.045, 0.106], [0.038, 0.01], [0, 0.01]];
  details(root, cups, new THREE.LatheGeometry(rim.map(([x, y]) => new THREE.Vector2(x, y)), 24));
  details(root, handles, new THREE.TorusGeometry(0.032, 0.008, 6, 16));
  contactShade(root, [[10.55, 1.89, -5.85, 0.21, 0.18], [10.78, 1.89, -5.85, 0.21, 0.18]]);
  details(root, pieces).castShadow = false;
  details(root, jars, new THREE.CylinderGeometry(0.5, 0.49, 1, 20));

  // 靛蓝棉织短毯沿沙发铺开，边缘避开角色脚底接触影的高度。
  const weave = canvasTex(256, 512, c => {
    c.fillStyle = '#edcf99'; c.fillRect(0, 0, 256, 512);
    c.strokeStyle = '#425f6c'; c.lineWidth = 7; c.strokeRect(12, 16, 232, 480);
    for (const y of [34, 478]) for (let x = 28; x <= 228; x += 20) {
      c.save(); c.translate(x, y); c.rotate(Math.PI / 4); c.fillStyle = '#b47b53'; c.fillRect(-4, -4, 8, 8); c.restore();
    }
    c.fillStyle = '#f6f0d820';
    for (let y = 0; y < 512; y += 4) c.fillRect(0, y, 256, 1);
  });
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 2.06), toon(0xffffff, weave));
  rug.position.set(8.51, 1.127, -4.07); rug.rotation.x = -Math.PI / 2; rug.receiveShadow = true;
  Object.assign(rug.material, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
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
