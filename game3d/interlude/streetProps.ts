// ============================================================
// 间章 · 傍晚日系街景建筑组件与 3D 道具（消除 82cm 悬崖死档 + 补活日式街角烟火气）
//
// 包含：
//  1. 房前 4 级水泥入户阶梯（x ∈ [2.88, 3.96], z ∈ [-8.0, -6.4]，每级 0.205m < 0.31m 跨步高度）
//     + 阶梯侧护墙 + 通往玄关门廊的踏脚石小径 → 彻底解决走下马路就爬不回家的死档 Bug！
//  2. 草坪西沿低矮日式木栅栏与灌木树篱（框出庭院轮廓，引导走台阶）；
//  3. 昭和复古圆筒红邮筒（丸型ポスト，台阶旁可按 E 查看）；
//  4. 傍晚发光自动贩卖机（接入高精 vending_front.jpg + 自发光灯箱 + 暖白点光 + 空罐回收桶，可按 E 互动）；
//  5. 日式公交站牌与候车木凳（斑马线对面，可按 E 查看）；
//  6. 3 盏弯臂傍晚暖光路灯 + 6 棵多层卡通树冠行道树/砖砌花坛（柔和遮挡街尾远景）；
//  7. 隐形街区空气墙（防止走出街区边界进入远方空地）。
// 所有网格均标记 userData.keepMat = true，需要碰撞的自动并入 homeScene BVH。
// ============================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { surface } from './surface';
import { inWind } from './wind';
import { details, type Detail } from './roomDetails';
import { toon, rgeo, canvasTex, loadInterludeTex } from './props';

const tag = (o: THREE.Object3D, noCollide = false) => {
  o.traverse(c => {
    const m = c as THREE.Mesh;
    if (!m.isMesh) return;
    m.castShadow = true;
    m.receiveShadow = true;
    c.userData.keepMat = true;
    if (noCollide) c.userData.noCollide = true;
  });
  return o;
};

const mkBox = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, r?: number) => {
  const m = new THREE.Mesh(r !== undefined ? rgeo(w, h, d, r) : new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  return m;
};

/** 昭和复古圆筒红邮筒（丸型ポスト） */
export function makeRedPostbox(): THREE.Group {
  const g = new THREE.Group();
  const red = surface('metal', 0xd94a39);
  const redDark = surface('metal', 0xb93831);
  const dark = toon(0x2c2e38);
  const concrete = toon(0xb8b2a8);
  // 石质底座 + 圆柱脚柱
  g.add(mkBox(0.38, 0.12, 0.38, concrete, 0, 0.06, 0, 0.02));
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.42, 20), redDark);
  stem.position.y = 0.33; g.add(stem);
  // 主红色圆筒身
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.72, 24), red);
  body.position.y = 0.88; g.add(body);
  // 上下装饰金属腰环
  for (const y of [0.54, 1.22]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.014, 8, 24), redDark);
    ring.rotation.x = Math.PI / 2; ring.position.y = y; g.add(ring);
  }
  // 顶部圆穹帽盖
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.225, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), red);
  cap.scale.y = 0.62; cap.position.y = 1.22; g.add(cap);
  // 投信口雨檐（朝西 -x 面向街道）+ 投信槽
  const visor = mkBox(0.08, 0.05, 0.22, redDark, -0.21, 1.10, 0, 0.01); visor.rotation.z = 0.25; g.add(visor);
  g.add(mkBox(0.03, 0.035, 0.18, dark, -0.205, 1.05, 0));
  // 庭院一侧的弧形取件门、转轴与黄铜锁扣。贴合筒身，不参与碰撞。
  const hatch = new THREE.Mesh(new THREE.CylinderGeometry(0.213, 0.213, 0.43, 18, 1, true, 0.91, 1.32), redDark);
  hatch.position.y = 0.857; hatch.userData.noCollide = true; g.add(hatch);
  const latch: Detail[] = [[0.2, 0.868, 0.098, 0.022, 0.066, 0.047, 0xd7b370],
    [0.212, 0.867, 0.098, 0.008, 0.026, 0.013, 0x775a45]];
  for (const y of [0.71, 1.0]) latch.push([0.173, y, -0.124, 0.021, 0.067, 0.021, 0xe37c5b]);
  details(g, latch);
  // 白色邮政 〒 徽章贴片
  const badgeTex = canvasTex(128, 128, c => {
    c.clearRect(0, 0, 128, 128);
    c.fillStyle = '#fffaf2';
    c.fillRect(22, 26, 84, 14);
    c.fillRect(22, 52, 84, 14);
    c.fillRect(57, 52, 14, 54);
  });
  const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), new THREE.MeshBasicMaterial({ map: badgeTex, transparent: true }));
  badge.position.set(-0.215, 0.82, 0); badge.rotation.y = -Math.PI / 2; g.add(badge);
  return g;
}

/** 傍晚发光自动贩卖机 + 旁边的空罐回收桶 */
export function makeVendingMachine(): THREE.Group {
  const g = new THREE.Group();
  const sideMat = surface('metal', 0xf5f0e9);
  const topMat = toon(0x6fa6ee);
  const dark = toon(0x2a2e3c);

  const fallback = canvasTex(256, 512, c => {
    c.fillStyle = '#f2efe8'; c.fillRect(0, 0, 256, 512);
    c.fillStyle = '#4a92e8'; c.fillRect(10, 10, 236, 44);
    c.fillStyle = '#fff9eb'; c.fillRect(14, 62, 228, 240);
    c.fillStyle = '#30384c'; c.fillRect(22, 390, 212, 84);
  });
  const frontMat = new THREE.MeshStandardMaterial({
    map: fallback,
    emissive: new THREE.Color(0xfff4e0),
    emissiveMap: fallback,
    emissiveIntensity: 0.38,
    roughness: 0.68,
    metalness: 0.08,
  });
  frontMat.map = loadInterludeTex('vending_front', fallback, {
    clamp: true,
    onReady: t => {
      frontMat.map = t;
      frontMat.emissiveMap = t;
      frontMat.needsUpdate = true;
    },
  });

  // 机身（正面向 +z，稍后整体旋转 -π/2 面向街道 -x）
  g.add(mkBox(0.96, 1.84, 0.70, sideMat, 0, 0.94, 0, 0.025));
  g.add(mkBox(0.96, 0.06, 0.70, dark, 0, 0.03, 0, 0.01));
  g.add(mkBox(0.98, 0.06, 0.72, topMat, 0, 1.86, 0, 0.02));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.90, 1.78), frontMat);
  face.position.set(0, 0.94, 0.356); g.add(face);

  // 铝包边、侧面散热格和蓝白色的弧形贴花，过路时也能认出机身。
  const trim: Detail[] = [];
  for (const s of [-1, 1]) {
    trim.push([s * 0.457, 0.94, 0.357, 0.013, 1.76, 0.012, 0x9da9b6]);
    for (let i = 0; i < 7; i++) trim.push([s * 0.481, 0.15 + i * 0.025, 0, 0.006, 0.009, 0.43, 0x626d80]);
  }
  details(g, trim).castShadow = false;
  const wrap = canvasTex(192, 448, c => {
    c.fillStyle = '#4f90d3'; c.beginPath(); c.moveTo(0, 352); c.bezierCurveTo(76, 335, 127, 268, 192, 278);
    c.lineTo(192, 394); c.bezierCurveTo(126, 364, 95, 415, 0, 416); c.fill();
    c.fillStyle = '#95cce7'; c.beginPath(); c.moveTo(0, 347); c.quadraticCurveTo(94, 305, 192, 272); c.lineTo(192, 236); c.fill();
    for (const [x, y, r] of [[62, 253, 19], [98, 207, 9], [113, 164, 17], [90, 121, 6]]) {
      c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    }
  });
  const sticker = toon(0xffffff, wrap, { alphaTest: 0.48 });
  for (const s of [-1, 1]) {
    const film = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 1.46), sticker);
    film.rotation.y = s * Math.PI / 2; film.position.set(0.482 * s, 1.06, 0);
    film.userData.noCollide = true; g.add(film);
  }

  // 机顶柔和暖白灯箱点光，照亮门前一小片人行道
  const glow = new THREE.PointLight(0xffe2ba, 0.49, 4.5, 2);
  glow.position.set(0, 1.12, 1.24);
  g.add(glow);

  // 旁边的圆柱形不锈钢空罐回收桶
  const bin = new THREE.Group(); bin.position.set(0.74, 0, 0.04);
  const binBody = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.17, 0.68, 20), surface('metal', 0xd6dce4));
  binBody.position.y = 0.34; bin.add(binBody);
  const binLid = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.14, 20), surface('metal', 0x5292de));
  binLid.position.y = 0.72; bin.add(binLid);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.065, 16), dark);
  hole.position.set(0, 0.73, 0.202); bin.add(hole);
  g.add(bin);
  return g;
}

/** 日系傍晚弯臂路灯 */
export function makeStreetLamp(): THREE.Group {
  const g = new THREE.Group();
  const poleM = surface('metal', 0x636d7b);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.36, 12), poleM);
  base.position.y = 0.18; g.add(base);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.065, 4.1, 12), poleM);
  pole.position.y = 2.2; g.add(pole);
  // 优雅伸向路面的水平弯臂
  const arm = mkBox(0.95, 0.05, 0.05, poleM, -0.44, 4.24, 0, 0.015);
  arm.rotation.z = -0.08; g.add(arm);
  const hood = mkBox(0.36, 0.07, 0.18, poleM, -0.92, 4.20, 0, 0.02); g.add(hood);
  // 暖琥珀发光灯罩 + 地面暖光
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 12, 8),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.56, 1.14, 0.58), toneMapped: false }),
  );
  bulb.scale.set(1.3, 0.55, 0.85); bulb.position.set(-0.92, 4.14, 0); g.add(bulb);
  const light = new THREE.PointLight(0xffcb84, 1.9, 10, 1.8);
  light.position.set(-0.92, 3.85, 0); g.add(light);
  return g;
}

// 一簇向外展开的折叶。只画树冠与花坛的表层，复用一份三角面。
function leafSprig() {
  const verts: number[] = [], colors: number[] = [];
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4;
    const x = Math.cos(a), z = Math.sin(a);
    const h = 0.27 + 0.16 * Math.sin(a * 3);
    const stem = [0, 0, 0], mid = [0.24 * x, h, 0.24 * z], tip = [0.51 * x, h * 0.84, 0.51 * z];
    for (const s of [-1, 1]) {
      const edge = [0.25 * x - 0.094 * z * s, h - 0.06, 0.25 * z + 0.094 * x * s];
      const [l, r] = s === 1 ? [edge, mid] : [mid, edge];
      verts.push(...stem, ...l, ...r, ...r, ...l, ...tip);
      colors.push(0.55, 0.68, 0.67, 0.94, 0.95, 1, 0.97, 1, 1, 0.97, 1, 1, 0.94, 0.95, 1, 1.24, 1.19, 1.08);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

/** 多层簇状卡通日系行道树 + 砖砌小树池 */
export function makeStreetTree(scale = 1, hueShift = 0): THREE.Group {
  const g = new THREE.Group();
  const curb = toon(0xb4aea4);
  const soil = toon(0x634b3c);
  const trunkM = toon(0x805a41);
  // 树池围框
  g.add(mkBox(1.1, 0.18, 1.1, curb, 0, 0.09, 0, 0.03));
  g.add(mkBox(0.92, 0.14, 0.92, soil, 0, 0.12, 0, 0.02));
  // 微微弯曲的树干 + 主叉
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 2.2, 10), trunkM);
  trunk.position.set(0, 1.15, 0); trunk.rotation.z = 0.04; g.add(trunk);
  const br1 = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 0.9, 8), trunkM);
  br1.position.set(0.28, 2.15, 0.12); br1.rotation.z = -0.55; g.add(br1);
  const br2 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.85, 8), trunkM);
  br2.position.set(-0.26, 2.05, -0.14); br2.rotation.z = 0.5; g.add(br2);
  // 傍晚暖橄榄/金绿分层卡通树冠（下暗中暖上染夕阳金）
  const cDark = new THREE.Color(0x55734a).offsetHSL(hueShift, 0, -0.02);
  const cMid = new THREE.Color(0x739358).offsetHSL(hueShift, 0.02, 0.01);
  const cSun = new THREE.Color(0x9fb066).offsetHSL(hueShift, 0.03, 0.03);
  const puffs: [number, number, number, number, THREE.Color][] = [
    [0.0, 2.65, 0.0, 0.95, cDark],
    [-0.65, 2.55, 0.35, 0.68, cDark],
    [0.62, 2.60, -0.30, 0.72, cDark],
    [0.35, 2.95, 0.45, 0.74, cMid],
    [-0.45, 2.95, -0.35, 0.76, cMid],
    [-0.15, 3.35, 0.18, 0.78, cSun],
    [0.42, 3.28, -0.05, 0.62, cSun],
  ];
  // 七簇原树冠合并绘制，顶面偏暖，背光处偏青。原三角面仍供碰撞使用。
  const crowns = puffs.map(([x, y, z, r, col]) => {
    const geo = new THREE.IcosahedronGeometry(r, 2);
    const p = geo.attributes.position, colors = [];
    for (let i = 0; i < p.count; i++) {
      const ny = p.getY(i) / r;
      const k = 0.83 + 0.35 * ny + 0.14 * Math.sin(8 * p.getX(i)) * Math.sin(9 * p.getZ(i));
      colors.push(col.r * k, col.g * (k + 0.06), col.b * (1.04 - ny * 0.15));
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    return geo.scale(1.12, 0.86, 1.08).translate(x, y, z);
  });
  g.add(inWind(new THREE.Mesh(mergeGeometries(crowns), toon(0xffffff, null, { vertexColors: true })), 'leaves'));

  // 树冠边上的新叶与树池草丛合成一批，轮廓随树的尺寸错开。
  const foliage: Detail[] = [], leaves: Detail[] = [];
  for (const [x, y, z, r, col] of puffs) {
    for (let i = 0; i < 15; i++) {
      const a = 2.4 * i + scale * 14, h = i / 13 - 0.17;
      const reach = r * Math.sqrt(1 - h * h) * 0.93;
      const tint = col.clone().lerp(cSun, 0.12 + h * 0.34);
      const size = r * (0.55 + 0.14 * Math.cos(4 * a));
      leaves.push([x + 1.12 * reach * Math.cos(a), y + 0.81 * r * h, z + 1.08 * reach * Math.sin(a),
        size, size * 0.74, size, tint.getHex()]);
    }
  }
  inWind(details(g, leaves, leafSprig()), 'leaves');
  for (let i = 0; i < 36; i++) {
    const a = 2.4 * i + scale * 7, y = 2.31 + i / 23;
    const r = 1.1 - 0.76 * (y - 2.95) ** 2;
    const tint = cDark.clone().lerp(cSun, i / 38).offsetHSL(hueShift, 0, 0.018 * Math.sin(4 * a));
    foliage.push([r * Math.cos(a), y, 0.9 * r * Math.sin(a), 0.69, 0.37, 0.6, tint.getHex()]);
    if (i < 12) foliage.push([0.31 * Math.cos(a), 0.205, 0.32 * Math.sin(a), 0.29, 0.2, 0.26, i % 2 ? 0x7ea458 : 0x567742]);
  }
  inWind(details(g, foliage, new THREE.IcosahedronGeometry(0.5, 0)), 'leaves');
  g.scale.setScalar(scale);
  return g;
}

/** 日式街角公交站牌 + 候车木凳 */
export function makeBusStop(): THREE.Group {
  const g = new THREE.Group();
  const metal = surface('metal', 0x5a6274);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.16, 16), toon(0xb8b2a8));
  base.position.y = 0.08; g.add(base);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.1, 10), metal);
  pole.position.y = 1.1; g.add(pole);
  // 经典蓝白圆形站牌
  const signTex = canvasTex(256, 256, c => {
    c.fillStyle = '#3b73c8'; c.beginPath(); c.arc(128, 128, 120, 0, 7); c.fill();
    c.fillStyle = '#fffaf2'; c.beginPath(); c.arc(128, 128, 102, 0, 7); c.fill();
    c.fillStyle = '#3b73c8'; c.fillRect(26, 98, 204, 60);
    c.fillStyle = '#fffaf2'; c.fillRect(58, 118, 140, 20);
    c.fillStyle = '#e86a62'; c.beginPath(); c.arc(128, 62, 18, 0, 7); c.fill();
  });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 24), [toon(0x3b73c8), new THREE.MeshBasicMaterial({ map: signTex }), new THREE.MeshBasicMaterial({ map: signTex })]);
  disc.rotation.z = Math.PI / 2; disc.position.y = 2.02; g.add(disc);
  // 时刻表盒上只画色条和点阵。
  const schedule = canvasTex(112, 160, c => {
    c.fillStyle = '#faf3df'; c.fillRect(0, 0, 112, 160);
    c.fillStyle = '#4c85ab'; c.fillRect(0, 0, 112, 24);
    for (let i = 0; i < 8; i++) {
      c.fillStyle = i % 3 ? '#588ca9' : '#ce6d5a'; c.fillRect(8, 34 + i * 15, 16, 9);
      c.fillStyle = '#9295a6';
      for (let j = 0; j < 6; j++) c.fillRect(34 + j * 12, 35 + i * 15, 8, 6);
    }
  });
  const info = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.38), toon(0xffffff, schedule));
  info.position.set(0.031, 1.32, 0); info.rotation.y = Math.PI / 2; info.userData.noCollide = true; g.add(info);
  g.add(mkBox(0.06, 0.42, 0.28, toon(0xf4efe6), 0, 1.32, 0, 0.01));
  // 候车木凳
  const bench = new THREE.Group(); bench.position.set(0, 0, 1.15);
  bench.add(mkBox(0.42, 0.05, 1.35, surface('wood', 0xc49568), 0, 0.44, 0, 0.015));
  for (const z of [-0.52, 0.52]) bench.add(mkBox(0.36, 0.42, 0.06, metal, 0, 0.21, z, 0.01));
  g.add(bench);
  return g;
}

export const STREET_INTERACT_SPOTS = {
  postbox: new THREE.Vector3(3.62, 0.82, -5.85),
  vending: new THREE.Vector3(2.45, 0.0, -10.3),
  busStop: new THREE.Vector3(-4.4, 0.0, -5.2),
} as const;

export function buildStreetProps(retainingMat: THREE.Material): THREE.Group {
  const root = new THREE.Group();
  root.name = 'street_props';

  // ---- 1. 门前 4 级宽阔水泥入户阶梯（x ∈ [2.88, 3.96], z ∈ [-8.0, -6.4]）----
  // 每级高 0.205m（低于人物 0.31m 自动跨步上限），彻底解决走下马路就爬不回家的死档！
  const stepMat = toon(0xd4cec4);
  const noseMat = toon(0x9e988e);
  const stepCount = 4;
  const xStart = 2.88, run = 0.27, totalH = 0.82, stepW = 1.62, zCenter = -7.2;
  for (let i = 0; i < stepCount; i++) {
    const h = ((i + 1) / stepCount) * totalH;
    const x0 = xStart + i * run;
    const w = run + 0.02;
    const step = mkBox(w, h, stepW, stepMat, x0 + w / 2, h / 2, zCenter, 0.012);
    tag(step, false); root.add(step);
    const nose = mkBox(0.03, 0.02, stepW + 0.01, noseMat, x0 + 0.015, h - 0.008, zCenter);
    tag(nose, true); root.add(nose);
  }
  // 阶梯两侧混凝土矮护墙（与挡土墙同材质衔接）
  for (const s of [-1, 1]) {
    const cz = zCenter + s * (stepW / 2 + 0.07);
    const cheek = mkBox(1.16, 0.90, 0.14, retainingMat, xStart + 0.56, 0.45, cz, 0.015);
    tag(cheek, false); root.add(cheek);
  }
  // 踏脚石小径：从台阶顶（x=4.05）通到门廊（x=5.15），noCollide 不绊脚
  for (const sx of [4.18, 4.56, 4.94]) {
    const st = mkBox(0.30, 0.025, 0.72, toon(0xd8d2c6), sx, 0.828, zCenter, 0.01);
    tag(st, true); root.add(st);
  }

  // ---- 2. 草坪西侧边缘低矮日式木栅栏（引导走台阶，视觉上像真实一户建小院）----
  const woodFence = surface('wood', 0x9d7452);
  const buildFenceSpan = (z0: number, z1: number) => {
    const len = z1 - z0, zMid = (z0 + z1) / 2;
    const fg = new THREE.Group();
    const posts = Math.max(2, Math.round(len / 1.1) + 1);
    for (let i = 0; i < posts; i++) {
      const pz = z0 + (i / (posts - 1)) * len;
      fg.add(mkBox(0.07, 0.48, 0.07, woodFence, 3.96, 0.82 + 0.24, pz, 0.01));
    }
    for (const ry of [0.82 + 0.18, 0.82 + 0.36]) {
      fg.add(mkBox(0.035, 0.065, len, woodFence, 3.96, ry, zMid, 0.008));
    }
    tag(fg, false);
    root.add(fg);
  };
  buildFenceSpan(-6.22, 0.28);
  buildFenceSpan(-11.2, -8.18);

  // 玄关旁的包裹取件单、木门包边和拉手。坐标贴合模型凹进 4 cm 的门板。
  const porch: Detail[] = [
    [5.95, 2.025, -7.686, 0.063, 2.1, 0.052, 0x765141],
    [5.95, 2.025, -6.722, 0.063, 2.1, 0.052, 0x765141],
    [5.95, 3.066, -7.204, 0.063, 0.055, 1.02, 0x765141],
    [5.944, 1.988, -6.87, 0.032, 0.41, 0.032, 0x68504a],
    [5.97, 1.807, -6.87, 0.09, 0.031, 0.031, 0x967e69],
    [5.97, 2.17, -6.87, 0.09, 0.031, 0.031, 0x967e69],
    [5.965, 2.04, -7.88, 0.021, 0.223, 0.145, 0xffefca],
    [5.952, 2.144, -7.88, 0.009, 0.048, 0.105, 0x86bfa5],
    [5.952, 2.057, -7.88, 0.009, 0.012, 0.082, 0xc57e57],
  ];
  for (const z of [-8.67, -5.45]) {
    porch.push([5.66, 0.938, z, 0.37, 0.23, 0.92, 0xa7694b],
      [5.66, 1.052, z, 0.42, 0.07, 0.98, 0xd48d64]);
  }
  details(root, porch);
  const flowers: Detail[] = [], leaves: Detail[] = [];
  for (const [x, y, z0, n] of [[5.66, 1.07, -8.99, 4], [5.66, 1.07, -5.77, 4], [4.26, 0.82, -10, 8], [4.26, 0.82, -5.72, 10]]) {
    for (let i = 0; i < n; i++) {
      const z = z0 + i * 0.21, h = 0.32 + Math.sin(5 * z) * 0.07;
      flowers.push([x, y + 0.06, z, 0.46, h, 0.42, i % 2 ? 0x5f8f59 : 0x477757]);
      for (let j = 0; j < 5; j++) {
        const a = j * 2.4 + z;
        const cx = x + 0.137 * Math.cos(a), cy = y + h * 0.48 + 0.054, cz = z + 0.103 * Math.sin(a);
        leaves.push([cx, cy - 0.093, cz, 0.255, 0.252, 0.209, j % 2 ? 0x6da054 : 0x52895a]);
        if (j > 2) continue;
        const tone = [0x9caeea, 0xbdabe6, 0xffe9dc][(i + j) % 3];
        flowers.push([cx, cy, cz, 0.11, 0.11, 0.11, tone]);
        for (let petal = 0; petal < 6; petal++) {
          const t = a + petal * 2.4;
          flowers.push([cx + 0.043 * Math.sin(t), cy + 0.018 + petal * 0.005, cz + 0.041 * Math.cos(t),
            0.051, 0.038, 0.046, petal % 2 ? tone : new THREE.Color(tone).multiplyScalar(1.15).getHex()]);
        }
      }
    }
  }
  details(root, leaves, leafSprig());
  details(root, flowers, new THREE.IcosahedronGeometry(0.5, 0));

  // ---- 3. 昭和红邮筒（台阶南侧草坪边，可按 E 查看）----
  const postbox = makeRedPostbox();
  postbox.position.set(3.62, 0.82, -5.85);
  tag(postbox, false);
  root.add(postbox);

  // ---- 4. 傍晚发光自动贩卖机 + 空罐桶（北侧路边，面向街道 -x，可按 E 互动）----
  const vend = makeVendingMachine();
  vend.position.set(3.15, 0.0, -10.3);
  vend.rotation.y = -Math.PI / 2;
  tag(vend, false);
  root.add(vend);

  // ---- 5. 公交站牌 + 候车木凳（马路对面人行道，面向街道 +x，可按 E 查看）----
  const bus = makeBusStop();
  bus.position.set(-4.65, 0.0, -5.2);
  tag(bus, false);
  root.add(bus);

  // ---- 6. 3 盏傍晚暖光弯臂路灯 ----
  for (const [x, z, ry] of [[2.55, -2.8, 0], [-4.85, -8.8, Math.PI], [2.55, -15.6, 0]] as const) {
    const lamp = makeStreetLamp();
    lamp.position.set(x, 0, z); lamp.rotation.y = ry;
    tag(lamp, false);
    root.add(lamp);
  }

  // ---- 7. 6 棵多层卡通日系行道树（打破灰白单调 + 柔和遮挡道路尽头边缘）----
  for (const [x, y, z, sc, hs] of [
    [4.45, 0.82, -1.2, 0.92, 0.0],
    [4.45, 0.82, -11.0, 0.85, -0.02],
    [-5.8, 0.0, -1.6, 1.05, 0.02],
    [-5.8, 0.0, -14.2, 1.0, -0.01],
    [-2.8, 0.0, -21.5, 1.25, 0.01],
    [3.8, 0.0, -21.8, 1.2, -0.02],
  ] as const) {
    const tr = makeStreetTree(sc, hs);
    tr.position.set(x, y, z);
    tag(tr, false);
    root.add(tr);
  }

  // ---- 8. 街区隐形安全边界墙（防止走出街景到 400m 尽头）----
  const wallMat = new THREE.MeshBasicMaterial({ visible: false });
  const bounds: [number, number, number, number, number, number][] = [
    [44, 6, 0.5, -2, 3, -23.5],  // 北边界
    [44, 6, 0.5, -2, 3, 15.5],   // 南边界
    [0.5, 6, 40, -23.5, 3, -4],  // 西边界
    [0.5, 6, 40, 19.5, 3, -4],   // 东边界
  ];
  for (const [w, h, d, x, y, z] of bounds) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    b.position.set(x, y, z);
    b.userData.keepMat = true;
    root.add(b);
  }

  return root;
}
