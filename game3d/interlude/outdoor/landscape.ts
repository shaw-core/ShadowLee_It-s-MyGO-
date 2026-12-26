// 近景装饰不参与 BVH，按形状与材质合批。尺寸和点位都在各自场景的局部坐标中。
import * as THREE from 'three';
import { C, M, decal, groundShadows, paint, toon } from './kit';

// 独立的确定性分布，增减草叶不会改变物品、贝壳或远景的随机序列。
const noise = (i: number) => THREE.MathUtils.euclideanModulo(Math.sin(i * 141.27 + 7.19) * 16453.17, 1);

function batch(geometry: THREE.BufferGeometry, cast = true) {
  const matrices: THREE.Matrix4[] = [], colors: number[] = [];
  const put = (color: number, x: number, y: number, z: number, w: number, h: number, d: number, yaw = 0, pitch = 0, roll = 0) => {
    const rotation = new THREE.Euler(pitch, yaw, roll, 'YXZ');
    matrices.push(new THREE.Matrix4().makeRotationFromEuler(rotation).scale(new THREE.Vector3(w, h, d)).setPosition(x, y, z));
    colors.push(color);
  };
  const draw = (root: THREE.Group) => {
    if (!colors.length) return;
    const mesh = new THREE.InstancedMesh(geometry, toon(0xffffff), colors.length);
    colors.forEach((color, i) => { mesh.setColorAt(i, new THREE.Color(color)); mesh.setMatrixAt(i, matrices[i]); });
    mesh.castShadow = cast; mesh.receiveShadow = true;
    mesh.userData.keepMat = mesh.userData.noCollide = true;
    root.add(mesh);
  };
  return { put, draw };
}

function garden() {
  const crowns = batch(new THREE.IcosahedronGeometry(1, 1));
  const small = batch(new THREE.IcosahedronGeometry(1, 0), false);
  const stems = batch(new THREE.ConeGeometry(1, 1, 4), false);
  const wood = batch(new THREE.BoxGeometry());
  // 侧枝从原树干向外伸，树冠分出背光底层和迎光的嫩叶。
  const canopy = (x: number, y: number, z: number, scale: number) => {
    for (let i = 0; i < 6; i++) {
      const a = i * 2.4 + x, r = scale * (0.9 + noise(z + i) * 0.6);
      const cx = x + Math.sin(a) * r, cz = z + Math.cos(a) * r, cy = y + (2.55 + noise(i + x) * 0.95) * scale;
      wood.put(0x694633, (cx + x) / 2, cy - 0.48 * scale, (cz + z) / 2, 0.09 * scale, 0.11 * scale, Math.hypot(r, scale), a, -Math.atan2(scale, r));
      crowns.put(i % 2 ? 0x487754 : 0x5c8345, cx, cy, cz, 0.87 * scale, 0.58 * scale, 0.68 * scale, a);
      for (let k = 0; k < 4; k++) {
        const t = k * 1.57 + a, s = (0.38 + 0.22 * noise(k + i * 4)) * scale;
        small.put([0x82a953, 0x9db953, 0x669750, 0x95ad50][k], cx + Math.sin(t) * s, cy + s * 0.67, cz + Math.cos(t) * s, s, s * 0.84, s * 0.91, t);
      }
    }
  };
  // 每片草丛形成不规则的小岛，花的位置跟草茎一致，靠近步道时不铺满整块草坪。
  const flowers = (x: number, y: number, z: number, width: number, depth: number, count: number, bloom: number) => {
    for (let i = 0; i < count; i++) {
      const a = i * 2.4, r = Math.sqrt(noise(x + i * 1.8)), px = x + width * r * Math.sin(a), pz = z + depth * r * Math.cos(a);
      const h = 0.13 + noise(i + z) * 0.18;
      for (let s = -1; s <= 1; s++) stems.put([0x688d42, 0x85ab52, 0x507d46][s + 1], px + Math.cos(a) * s * 0.05, y + h * 0.38, pz + Math.sin(a) * s * 0.05, 0.037, h, 0.025, -a, 0, -s * 0.53);
      if (i % 3 === 0) {
        small.put(i % 4 === 0 ? 0xfff3cf : bloom, px, y + h * 0.81, pz, 0.054, 0.032, 0.056, a);
        small.put(0xffbe44, px, y + h * 0.84 + 0.018, pz, 0.023, 0.021, 0.023);
      }
    }
  };
  return { canopy, flowers, leaf: crowns.put, bud: small.put, stem: stems.put, box: wood.put,
    draw(root: THREE.Group) { for (const layer of [crowns, small, stems, wood]) layer.draw(root); } };
}

export function parkGarden(root: THREE.Group, trees: number[][]) {
  const g = garden();
  for (const [x, z, scale] of trees) {
    g.canopy(x, 0, z, scale);
    g.flowers(x - 0.8, 0, z + 0.75, 1.5, 0.58, 28, 0xffc454);
  }
  for (const [x, z, w, d] of [[-1.8, 3.2, 1.15, 0.48], [0.3, 4.8, 1.2, 0.54], [2.6, 2.0, 1.1, 0.64], [-3.7, 0.3, 0.75, 1.5],
    [-4.8, 6.1, 0.83, 0.5], [-7.9, 2.8, 0.8, 1.8], [1.9, 9, 0.6, 1.2], [8.3, 2, 1.25, 0.7], [-10, -4, 2.2, 0.9]]) {
    g.flowers(x, 0, z, w, d, 66, x < 0 ? 0xff8c95 : 0xffcc55);
  }
  // 秋千支脚与横杆之间的斜撑、沙坑里留下的小桶和沙铲。
  for (const x of [-10.8, -7.2]) {
    g.box(0x4986ba, x, 2.49, -1, 0.11, 0.11, 2.26);
    for (const sign of [-1, 1]) g.box(0xec6652, x, 1.25, -1 + sign * 0.54, 0.082, 0.082, 2.71, 0, sign * 1.16);
  }
  root.add(C(0.17, 0.12, 0.26, toon(0xeb6853), 1.16, 0.15, -5.1, 12, false));
  root.add(C(0.185, 0.185, 0.04, toon(0xffbc4a), 1.16, 0.27, -5.1, 12, false));
  g.box(0x5da9c1, 0.9, 0.041, -5.1, 0.17, 0.035, 0.2, -0.6);
  g.box(0xf8b545, 0.79, 0.045, -4.94, 0.052, 0.044, 0.31, -0.6);
  g.draw(root);
}

export function riverbank(root: THREE.Group) {
  const g = garden();
  // 护岸和远堤上的林带接住城市投影，亲水区与打水漂的位置留空。
  g.box(0x899285, 0, 0.12, 31, 92, 1.12, 7);
  g.box(0x8ca35e, 0, 0.74, 31, 92, 0.2, 7.1);
  for (let i = 0; i < 40; i++) {
    const x = -43 + 2.2 * i, z = 29.8 + noise(i) * 2;
    const s = 0.6 + noise(i * 4) * 0.55;
    g.box(0x695649, x, 0.8 + s, z, 0.24, 2 * s, 0.25);
    g.leaf(i % 2 ? 0x577949 : 0x547766, x, 0.8 + 2.5 * s, z, 1.8 * s, 1.4 * s, 1.8 * s);
    g.leaf(0x87a457, x + s * 0.6, 0.8 + 3.3 * s, z, s, 0.85 * s, 1.3 * s);
    g.leaf(0x699151, x, 1.05, 28, 1.65, s * 0.61, 1.15);
  }
  for (let x = -28; x <= 28; x += 1.5) {
    if (Math.abs(x + 1) < 2 || Math.abs(x - 14) < 3) continue;
    g.flowers(x, -0.01, 1.17, 0.94, 0.58, 20, 0xffe889);
    for (let i = 0; i < 12; i++) {
      const px = x + noise(x + i) - 0.5, h = 0.34 + noise(i * 2 + x) * 0.61;
      g.stem(i % 3 ? 0x92a950 : 0xa9af60, px, h * 0.43, 1.56, 0.06, h, 0.035, x, 0.15, noise(px) * 0.8 - 0.4);
    }
  }
  // 铁路桥的拱脚落在两岸，桥下净高覆盖堤顶步道和人物。
  const rail = 0x40737a, trim = 0x7fabb0;
  const arch = new THREE.Shape();
  arch.moveTo(-12.5, 5.5); arch.lineTo(12.5, 5.5); arch.lineTo(12.5, 0.5);
  arch.bezierCurveTo(10.7, 6.1, -10.7, 6.1, -12.5, 0.5); arch.closePath();
  const archGeo = new THREE.ExtrudeGeometry(arch, { depth: 3.2, bevelEnabled: false }).translate(0, 0, -1.6).rotateY(Math.PI / 2);
  root.add(M(archGeo, toon(0xb1ada3), 14, 0, 15, false));
  for (const z of [-52, -35, -17, 2.5, 27.5, 46, 63]) {
    g.box(0xb3b1a4, 14, 2.41, z, 3.9, 6.04, 1.45);
    g.box(0x888380, 14, 0.1, z, 4.3, 1.4, 1.8);
  }
  g.box(0x696377, 14, 5.45, 9, 3.9, 0.4, 132);
  for (const side of [-1, 1]) {
    const x = 14 + 1.97 * side;
    g.box(rail, x, 5.35, 9, 0.16, 0.63, 132);
    g.box(trim, x, 5.66, 9, 0.22, 0.12, 132);
    g.box(rail, x, 6.36, 9, 0.07, 0.08, 132);
    for (let z = -57; z <= 75; z += 2) g.box(rail, x, 5.74, z, 0.22, 1.24, 0.09);
  }
  for (let z = -57; z <= 75; z += 8) {
    g.box(0x666774, 15.75, 7.32, z, 0.12, 3.4, 0.12);
    g.box(0x666774, 14.78, 8.94, z, 2.2, 0.1, 0.11);
  }
  g.box(0x62595d, 14, 8.86, 9, 0.025, 0.025, 132);
  g.draw(root);
  const train = new THREE.Group(); root.add(train);
  const cars = batch(new THREE.BoxGeometry());
  for (let i = -1; i <= 1; i++) {
    const z = 6.9 * i;
    cars.put(0xf8eed7, 14, 6.78, z, 2.24, 1.98, 6.8);
    cars.put(0xcc6940, 14, 6.24, z, 2.27, 0.31, 6.82);
    cars.put(0x665e5c, 14, 5.81, z, 2.12, 0.32, 6.44);
    cars.put(0x9da8a9, 14, 7.85, z, 1.56, 0.21, 4.1);
    for (let j = -2; j <= 2; j++) {
      const p = z + j * 1.26;
      cars.put(0x314b58, 14, 7.09, p, 2.27, 0.82, 1.11);
      cars.put(0x648594, 14, 7.09, p, 2.29, 0.69, 0.96);
      cars.put(0xabc4ce, 14, 7.32, p, 2.31, 0.19, 0.96);
      if (Math.abs(j) === 2) cars.put(0x486178, 14, 6.75, p, 2.33, 1.62, 0.047);
    }
    cars.put(0x354959, 14, 7.09, z, 1.92, 0.76, 6.83);
    cars.put(0x84a1b4, 14, 7.3, z, 1.78, 0.19, 6.85);
    for (const x of [13.22, 14.78]) cars.put(0xffecab, x, 6.45, z, 0.25, 0.14, 6.85);
  }
  cars.draw(train);
  return (t: number) => { train.position.z = ((t * 4.6 + 55) % 108) - 45; };
}

export function shrineGarden(root: THREE.Group, trees: THREE.Group[]) {
  const g = garden();
  trees.forEach(t => g.canopy(t.position.x, 2, t.position.z, t.scale.x));
  for (const s of [-1, 1]) {
    for (const z of [-6, -2, 0.91]) {
      const x = s * 2.75;
      g.leaf(0x69874b, x, 1.988, z, 0.72, 0.066, 0.63);
      for (let j = 0; j < 7; j++) {
        const a = j * 0.9, d = 0.11 + noise(j + z) * 0.1;
        g.bud(0x948e77, x + Math.sin(a) * 0.59, 2.014, z + Math.cos(a) * 0.51, d, d * 0.56, d * 0.86, a);
      }
      g.flowers(x, 2.024, z, 0.55, 0.48, 27, 0xd899de);
    }
    for (let i = 0; i < 5; i++) g.flowers(s * (2.25 + i * 0.1), 0, 4 + i * 1.25, 0.51, 0.76, 40, 0xffb1af);
    for (const z of [0, -4]) {
      const x = 2.6 * s;
      g.bud(0x93877c, x, 3.72, z, 0.097, 0.12, 0.097);
      g.box(0x7e7262, x, 3.2, z + 0.242, 0.018, 0.24, 0.018);
      g.box(0x7e7262, x, 3.2, z + 0.242, 0.25, 0.018, 0.018);
    }
    // 分段的檐口略向两端挑起。坡度取自拜殿屋顶，瓦垄沿坡面排到屋脊。
    for (let i = -16; i <= 16; i++) {
      const x = i * 0.3, lift = 0.29 * (i / 16) ** 6;
      g.box(0x535e70, x, 6.64 + lift * 0.5, -14 + s * 1.81, 0.302, 0.21 + lift * 1.16, 4.55, 0, s * 0.48);
      g.box(0x778297, x, 6.75 + lift, -14 + s * 1.81, 0.066, 0.045, 4.55, 0, s * 0.48);
      if (s < 0) g.box(0x586277, x, 7.72 + lift, -14, 0.305, 0.23, 0.32);
      g.box(0x895539, x, 5.61 + lift, -14 + s * 3.74, 0.304, 0.19, 0.17);
      g.box(0xd4a565, x, 5.64 + lift, -14 + s * 3.84, 0.105, 0.12, 0.04);
    }
    // 拜殿栏杆与梁托，立柱位置保持原有开间。
    g.box(0xbd543c, s * 2.32, 3.27, -11.4, 2.13, 0.1, 0.12);
    for (let i = 0; i < 9; i++) g.box(0x984333, s * (1.4 + i * 0.22), 2.94, -11.4, 0.06, 0.64, 0.06);
    for (const x of [1.2, 3.4]) {
      g.box(0xb58b56, x * s, 5.13, -11.6, 0.4, 0.1, 0.4);
      g.box(0x946340, x * s, 5.42, -11.1, 0.19, 0.19, 1.3);
    }
  }
  for (let i = -15; i <= 15; i++) g.box(0x845841, i * 0.224, 4.15, -16.13, 0.042, 2.12, 0.062);
  // 赛钱箱原本悬空，补上木脚和底座。
  g.box(0x76462c, 0, 2.58, -10.6, 1.46, 0.1, 0.66);
  for (const x of [-0.56, 0.56]) g.box(0x946340, x, 2.27, -10.6, 0.12, 0.54, 0.54);
  for (const [z, base, s] of [[9.2, 0, 1], [2.2, 2, 0.85]]) {
    for (let i = -7; i <= 7; i++) {
      const h = 2.57 + 0.28 * (i / 7) ** 2;
      g.box(0xe6be7c, i * 0.2 * s, base + h * s, z, 0.21 * s, 0.061 * s, 0.064 * s, 0, 0, i * 0.056);
      if (i % 3 === 0) for (let j = 0; j < 3; j++) g.box(0xf6eee2, i * 0.2 * s, base + (h - 0.044 - 0.063 * j) * s, z, 0.092 * s, 0.077 * s, 0.018, 0, 0, j % 2 ? 0.5 : -0.5);
    }
  }
  g.draw(root);
}

export function terrace(root: THREE.Group) {
  const g = garden();
  // 把花箱固定在栏杆外沿，避开晾衣杆、坐垫和室内入口。
  for (const x of [-1.37, 1.37]) {
    g.box(0xb96140, x, 0.78, -1.83, 1.07, 0.25, 0.31);
    g.box(0xe89d6c, x, 0.9, -1.83, 1.12, 0.05, 0.35);
    g.box(0x63483e, x, 0.932, -1.83, 1.04, 0.018, 0.27);
    for (const dx of [-0.36, 0.36]) {
      g.box(0x5a6169, x + dx, 0.679, -1.74, 0.05, 0.055, 0.5);
      g.box(0x5a6169, x + dx, 0.79, -1.53, 0.05, 0.26, 0.05);
      g.box(0x5a6169, x + dx, 0.93, -1.6, 0.05, 0.04, 0.19);
    }
    g.flowers(x, 0.93, -1.83, 0.49, 0.12, 26, x < 0 ? 0xffad59 : 0xf5829e);
    for (let i = 0; i < 6; i++) g.leaf(0x5d9750, x - 0.42 + 0.16 * i, 0.97, -1.78, 0.15, 0.085, 0.13);
  }
  // 藤编篮与两叠毛巾，靠在西南侧栏杆边。
  const x = -1.87, z = -0.48;
  groundShadows(root, 0, [[x, z, 0.44, 0.56]]);
  g.box(0x996642, x, 0.15, z, 0.43, 0.3, 0.56);
  for (let i = 0; i < 6; i++) g.box(0xdca775, x, 0.032 + 0.052 * i, z, 0.45, 0.033, 0.58);
  for (const s of [-1, 1]) for (let i = -2; i <= 2; i++) g.box(0xb37b4a, x + 0.22 * s, 0.16, z + i * 0.115, 0.018, 0.32, 0.023);
  for (const [i, color] of [0x8eadcf, 0xf4ddc6, 0xf09796].entries()) {
    g.box(color, x + i * 0.013, 0.325 + i * 0.054, z + 0.02, 0.36, 0.055, 0.46, i * 0.047);
    g.box(0xffebcf, x + i * 0.013, 0.353 + i * 0.054, z + 0.19, 0.35, 0.005, 0.02, i * 0.047);
  }
  g.draw(root);
}

export function shore(root: THREE.Group, water: THREE.Mesh) {
  const g = garden();
  // 两侧的岬角和航标把海面与天空分开，中间留出落日和礁石。
  for (const s of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      const x = s * (20 + 5 * i), h = 2.3 + i * 0.63 + noise(i + s) * 3.2;
      const z = 63 - 2.1 * i + 4 * Math.sin(i * 1.21 + s);
      g.leaf(0x676778, x, -1.2, z, 7, h, 7, i + s);
      g.leaf(i % 3 ? 0x496b5b : 0x58785b, x + s, h * 0.65 - 0.95, z, 5.8, h * 0.42, 4.8);
      for (let j = 0; j < 4; j++) {
        const r = 1.4 + 2.1 * noise(i * 5 + j);
        g.bud(j % 2 ? 0x776e70 : 0x757482, x + j * 1.8 - 3, -0.46, z - 5 - j, r, r * 0.75, r * 1.28, i + j);
      }
    }
    for (let i = 0; i < 8; i++) {
      const x = s * (5 + 2.8 * i), z = -6 + 1.1 * Math.sin(i * 3);
      g.flowers(x, 0, z, 1.1, 0.9, 42, 0xf7c7e6);
    }
  }
  const lx = 31, lz = 44;
  g.leaf(0x777683, lx, -0.5, lz, 5.8, 3.25, 5.9);
  for (let i = 0; i < 9; i++) {
    const a = 0.7 * i, r = 1.3 + 1.2 * noise(i);
    g.bud(0x696677, lx + Math.sin(a) * 4.6, -0.58, lz + Math.cos(a) * 5, r * 1.2, r, r, a);
  }
  root.add(C(0.73, 1.02, 5.8, toon(0xfff5db), lx, 4.5, lz, 12, false));
  root.add(C(0.84, 0.88, 0.86, toon(0xc75248), lx, 5.46, lz, 12, false));
  root.add(C(1.02, 0.88, 0.2, toon(0x52606b), lx, 7.45, lz, 12, false));
  root.add(C(0.57, 0.57, 1.1, new THREE.MeshBasicMaterial({ color: 0xffd48a }), lx, 8.05, lz, 12, false));
  root.add(C(0.08, 0.97, 0.8, toon(0xc75248), lx, 8.96, lz, 12, false));
  // 瞭望台的顶篷支架和木梯。
  for (const dx of [-0.52, 0.52]) for (const dz of [-0.52, 0.52]) g.box(0xf7edd9, -8 + dx, 2.98, 2 + dz, 0.06, 1.13, 0.06);
  for (const dx of [-0.26, 0.26]) g.box(0xf4eee2, -8 + dx, 1.22, 1.18, 0.065, 2.47, 0.065);
  for (let i = 0; i < 7; i++) g.box(0xd07853, -8, 0.26 + i * 0.31, 1.18, 0.52, 0.07, 0.07);
  g.draw(root);
  // 岸线上两层破碎的浪沫与浅水，纹理的透明边缘随海面移动。
  const wash = paint(1024, 256, c => {
    for (let x = 0; x < 1024; x++) {
      const k = x * Math.PI / 512;
      const y = 62 + Math.sin(k) * 23 + Math.sin(3 * k) * 11 + Math.sin(7 * k) * 5;
      const fade = c.createLinearGradient(0, y, 0, 256);
      fade.addColorStop(0, '#e9f8ffd6'); fade.addColorStop(0.1, '#75c6d6b0');
      fade.addColorStop(0.68, '#4eb0bf88'); fade.addColorStop(1, '#75c6d600');
      c.fillStyle = fade; c.fillRect(x, y, 1, 220);
      c.fillStyle = '#fff7e9e0'; c.fillRect(x, y, 1, 4 + noise(x) * 9);
      c.fillStyle = '#fff8e5a0'; c.fillRect(x, y + 90 + Math.sin(k * 5) * 11, 1, noise(x * 1.6) * 6);
      c.fillStyle = '#ffffffa0'; c.fillRect(x, y + noise(x * 1.27) * 58, 3 + noise(x) * 4, 2);
    }
  });
  wash.wrapS = THREE.RepeatWrapping; wash.repeat.x = 7;
  const foam = new THREE.Group(); foam.position.z = 11; root.add(foam);
  const edge = decal(80, 3.6, new THREE.MeshBasicMaterial({ map: wash, transparent: true, depthWrite: false }), 0, 0.03, 0);
  foam.add(edge);
  return { foam, animate(t: number) {
    const front = water.position.y > 0 ? water.position.z - 45 : 11;
    edge.position.y = Math.max(0, water.position.y) + 0.014;
    edge.position.z = front - foam.position.z + 0.22 * Math.sin(t * 1.4);
    wash.offset.x = Math.sin(t * 0.51) * 0.026;
  } };
}
