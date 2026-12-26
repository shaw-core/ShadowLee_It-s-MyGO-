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
  const red = toon(0xd43832);
  const redDark = toon(0xa62520);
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
  const sideMat = toon(0xf0ece6);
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

  // 机顶柔和暖白灯箱点光，照亮门前一小片人行道
  const glow = new THREE.PointLight(0xffe2ba, 0.49, 4.5, 2);
  glow.position.set(0, 1.12, 1.24);
  g.add(glow);

  // 旁边的圆柱形不锈钢空罐回收桶
  const bin = new THREE.Group(); bin.position.set(0.74, 0, 0.04);
  const binBody = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.17, 0.68, 20), toon(0xd6dce4));
  binBody.position.y = 0.34; bin.add(binBody);
  const binLid = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.14, 20), toon(0x5292de));
  binLid.position.y = 0.72; bin.add(binLid);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.065, 16), dark);
  hole.position.set(0, 0.73, 0.202); bin.add(hole);
  g.add(bin);
  return g;
}

/** 日系傍晚弯臂路灯 */
export function makeStreetLamp(): THREE.Group {
  const g = new THREE.Group();
  const poleM = toon(0x3a3e4c);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.36, 12), poleM);
  base.position.y = 0.18; g.add(base);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.065, 4.1, 12), poleM);
  pole.position.y = 2.2; g.add(pole);
  // 优雅伸向路面的水平弯臂
  const arm = mkBox(0.95, 0.05, 0.05, poleM, -0.44, 4.24, 0, 0.015);
  arm.rotation.z = -0.08; g.add(arm);
  const hood = mkBox(0.36, 0.07, 0.18, poleM, -0.92, 4.20, 0, 0.02); g.add(hood);
  // 触发 Bloom 的暖琥珀发光灯罩 + 地面暖光
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 12, 8),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.56, 1.14, 0.58), toneMapped: false }),
  );
  bulb.scale.set(1.3, 0.55, 0.85); bulb.position.set(-0.92, 4.14, 0); g.add(bulb);
  const light = new THREE.PointLight(0xffcb84, 1.9, 10, 1.8);
  light.position.set(-0.92, 3.85, 0); g.add(light);
  return g;
}

/** 多层簇状卡通日系行道树 + 砖砌小树池 */
export function makeStreetTree(scale = 1, hueShift = 0): THREE.Group {
  const g = new THREE.Group();
  const curb = toon(0xb4aea4);
  const soil = toon(0x634b3c);
  const trunkM = toon(0x6d4f3d);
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
  for (const [x, y, z, r, col] of puffs) {
    const s = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 2), toon(col));
    s.position.set(x, y, z); s.scale.set(1.12, 0.86, 1.08);
    g.add(s);
  }
  g.scale.setScalar(scale);
  return g;
}

/** 日式街角公交站牌 + 候车木凳 */
export function makeBusStop(): THREE.Group {
  const g = new THREE.Group();
  const metal = toon(0x5a6274);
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
  // 时刻表盒
  g.add(mkBox(0.06, 0.42, 0.28, toon(0xf4efe6), 0, 1.32, 0, 0.01));
  // 候车木凳
  const bench = new THREE.Group(); bench.position.set(0, 0, 1.15);
  bench.add(mkBox(0.42, 0.05, 1.35, toon(0xc49568), 0, 0.44, 0, 0.015));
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
  const woodFence = toon(0x9d7452);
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
