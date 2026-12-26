// ============================================================
// 坐车去的场景：家门口的地铁站（站厅 + 站台 + 列车）、商店街、电玩城、Livehouse 后台、终点站（隐藏）
// ============================================================
import * as THREE from 'three';
import {
  Place, M, B, F, C, S, decal, panel, glow, point, tagAll, toon, rnd, paint,
  tileTex, plankTex, concreteTex, stripeTex, signTex, bench, figure, lanternString, stall, shell, groundShadows, streetSurface,
} from './kit';
import { surface } from '../surface';
import { skyline } from './skyline';
import { fitCar, fitConcourse, fitPlatform, fitShops, fitArcade, fitBackstage } from './placeDetails';

// 喷漆金属、站台安全玻璃、磨亮的地砖分别响应高光；保留少量间接天光。
const enamel = surface('metal', 0xe3e9ee);
const steel = surface('metal', 0x9aa0a8);
const partition = surface('glass', 0xb3d9ed, null, 0.39);
const cover = surface('glass', 0xd8efff, null, 0.23);
const glazed = (map: THREE.Texture) => new THREE.MeshPhongMaterial({
  map, emissiveMap: map, emissive: 0x484856, specular: 0x656979, shininess: 20,
});

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const wall = (root: THREE.Object3D, w: number, d: number, x: number, z: number, y = 2.5) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, 5, d), new THREE.MeshBasicMaterial({ visible: false })); b.position.set(x, y, z); b.userData.keepMat = true; root.add(b); };
const glowT = (t: THREE.Texture, k = 1.1) => new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(k, k, k), toneMapped: false });

/** 站台地砖按真实米数平铺，导盲砖的凸点不会随站台宽度拉伸。 */
function platform(root: THREE.Group, width: number, y: number, terminus: boolean) {
  const tile = terminus ? tileTex('#a9b0b8', '#7f8790', 4, [width / 2.4, 2.5], 8) : tileTex('#d9d6d0', '#b2aca2', 4, [width / 2.4, 2.5]);
  fitPlatform(root, width, y, terminus, terminus ? [] : DOORS);
  root.add(F(width, 0.2, 6, glazed(tile), 0, y - 0.1, -2.6));
  const tactile = paint(64, 64, c => {
    c.fillStyle = terminus ? '#d7af50' : '#ffcf52'; c.fillRect(0, 0, 64, 64);
    for (let v = 8; v < 64; v += 16) for (let u = 8; u < 64; u += 16) {
      c.fillStyle = '#b17e24'; c.beginPath(); c.arc(u, v, 5, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ffe290'; c.beginPath(); c.arc(u - 1, v - 1, 4, 0, Math.PI * 2); c.fill();
    }
  });
  tactile.wrapS = THREE.RepeatWrapping; tactile.repeat.x = width / 0.3;
  root.add(decal(width, 0.3, toon(0xffffff, tactile), 0, y + 0.01, 0));
  const band = toon(terminus ? 0x7487ae : 0x319774);
  const pillars: [number, number, number, number][] = [];
  const pitch = terminus ? 8 : 6;
  for (let x = terminus ? -22 : -18; x <= width / 2; x += pitch) {
    if (!terminus && !x) continue;
    root.add(F(0.62, 0.25, 0.62, band, x, y + 2.18, -3.2, false));
    root.add(F(0.64, 0.16, 0.64, toon(0x677081), x, y + 0.08, -3.2, false));
    pillars.push([x, -3.2, 0.65, 0.65]);
  }
  groundShadows(root, y, pillars);
  for (const s of [-1, 1]) {
    const w = width / 2 - (terminus ? 0 : 2);
    for (const h of [0.12, 2.18]) root.add(F(w, 0.24, 0.04, band, s * (width - w) / 2, y + h, -5.59, false));
  }
}

// 保留原来的车门尺寸和开合轨迹，门上的圆角窗实际镂空。
const doorShape = new THREE.Shape();
doorShape.moveTo(-0.31, -1).lineTo(0.31, -1).lineTo(0.31, 1).lineTo(-0.31, 1).closePath();
const doorWindow = new THREE.Path();
doorWindow.moveTo(-0.12, 0.1).lineTo(0.12, 0.1).quadraticCurveTo(0.18, 0.1, 0.18, 0.16)
  .lineTo(0.18, 0.74).quadraticCurveTo(0.18, 0.8, 0.12, 0.8).lineTo(-0.12, 0.8)
  .quadraticCurveTo(-0.18, 0.8, -0.18, 0.74).lineTo(-0.18, 0.16).quadraticCurveTo(-0.18, 0.1, -0.12, 0.1);
doorShape.holes.push(doorWindow);
const doorGeo = new THREE.ExtrudeGeometry(doorShape, {
  depth: 0.048, bevelSegments: 1, bevelThickness: 0.006, bevelSize: 0.004, curveSegments: 4,
}).translate(0, 0, -0.024);

/** 一节车厢（侧面朝 +z） */
function car(len = 9, band = 0x2f9e6e) {
  const g = new THREE.Group();
  fitCar(g, len, band, cover);
  g.add(B(len, 0.39, 2.79, enamel, 0, 2.705, 0, 0.12, false));
  const doors: THREE.Mesh[] = [];
  for (const x of [-len / 4, len / 4]) {
    for (const s of [-1, 1]) {
      const d = M(doorGeo, enamel, x + s * 0.31, 1.3, 1.46, false);
      d.userData.x0 = d.position.x; d.userData.s = s;
      d.add(panel(0.38, 0.72, cover, 0, 0.45, -0.031), panel(0.61, 0.22, toon(band), 0, -0.25, 0.031));
      g.add(d); doors.push(d);
    }
  }
  g.add(F(len, 0.4, 2.4, toon(0x3a3e48), 0, 0.2, 0, false));
  g.userData.doors = doors; return g;
}

/** 列车停稳时（车头在 x = 0）各车门的 x：3 节车厢 × 每节 2 扇 */
export const DOORS = [-11.35, -6.85, -2.25, 2.25, 6.85, 11.35];

// ============================================================ 家门口的地铁站
export function buildSubway(O: THREE.Vector3): Place {
  const root = new THREE.Group(); root.position.copy(O);
  fitConcourse(root);
  // 站厅（y = 0）在北边，楼梯下到站台（y = -2.0）
  const tileW = toon(0xffffff, tileTex('#eef0f2', '#c3c8ce', 8, [4, 2], 6));
  const floorT = glazed(tileTex('#d9d6d0', '#b2aca2', 4, [6.67, 3.33], 10));
  root.add(F(16, 0.1, 8, floorT, 0, -0.05, -10));
  root.add(F(16, 0.1, 8, toon(0xf2f2f0), 0, 3.85, -10));
  root.add(F(16, 3.9, 0.2, tileW, 0, 1.95, -14.1)); root.add(F(0.2, 3.9, 8, tileW, -8.1, 1.95, -10)); root.add(F(0.2, 3.9, 8, tileW, 8.1, 1.95, -10));
  groundShadows(root, 0, [[-1.6, -8, 0.25, 1.3], [-0.6, -8, 0.25, 1.3], [0.4, -8, 0.25, 1.3],
    [1.4, -8, 0.25, 1.3], [2.4, -8, 0.25, 1.3], [5.5, -13.6, 3, 0.6]]);
  const green = toon(0x319774);
  root.add(F(7.1, 0.24, 0.04, green, -0.9, 2.16, -13.99, false));
  for (const x of [-7.99, 7.99]) root.add(F(0.04, 0.24, 8, green, x, 2.16, -10, false));
  // 地面出口楼梯（往北上去回街道）
  for (let i = 0; i < 6; i++) root.add(F(2.6, (i + 1) * 0.2, 0.45, toon(0xffffff, concreteTex('#c8c2b8')), -6, (i + 1) * 0.1, -11.2 - i * 0.45));
  for (const sx of [-1, 1]) root.add(F(0.12, 1.4, 2.8, tileW, -6 + sx * 1.36, 0.7, -12.3));
  root.add(panel(2.4, 1.6, glow(0xfff6e6, 1.25), -6, 2.6, -13.98, 0));
  // 闸机一排 + 售票机 + 线路图（色块）
  for (let i = 0; i < 5; i++) { const x = -1.6 + i * 1.0; root.add(B(0.25, 1.0, 1.3, enamel, x, 0.5, -8, 0.04)); root.add(panel(0.12, 0.1, glow(i === 2 ? 0xff7a6a : 0x6aff9a, 1.6), x, 1.02, -7.34, 0)); }
  wall(root, 5.5, 1.3, -5.35, -8); wall(root, 4.6, 1.3, 5.8, -8);
  const tvm = new THREE.Group(); tvm.position.set(5.5, 0, -13.6); root.add(tvm);
  for (let i = 0; i < 3; i++) { tvm.add(B(0.9, 1.8, 0.6, enamel, i * 1.0 - 1, 0.9, 0, 0.04)); tvm.add(panel(0.6, 0.45, glow(0x8fd0ff, 1.15), i * 1.0 - 1, 1.15, 0.31, 0)); }
  for (let x = -1; x <= 1; x++) {
    tvm.add(F(0.83, 0.33, 0.08, toon(0x465464), x, 0.63, 0.31, false));
    tvm.add(F(0.5, 0.04, 0.08, toon(0x91c4be), x, 0.63, 0.35, false));
  }
  root.add(panel(4.5, 1.0, toon(0xffffff, paint(512, 128, c => { c.fillStyle = '#fafafa'; c.fillRect(0, 0, 512, 128); const cols = ['#2f9e6e', '#e85d4a', '#3a78d6', '#ffb000']; cols.forEach((col, i) => { c.strokeStyle = col; c.lineWidth = 10; c.beginPath(); c.moveTo(30, 24 + i * 26); c.bezierCurveTo(160, 24 + i * 26 + (i - 1.5) * 20, 340, 24 + i * 26 - (i - 1.5) * 20, 482, 24 + i * 26); c.stroke(); for (let k = 0; k < 6; k++) { c.fillStyle = '#fff'; c.beginPath(); c.arc(30 + k * 90, 24 + i * 26, 7, 0, 7); c.fill(); c.strokeStyle = '#333'; c.lineWidth = 2; c.stroke(); } }); })), 5.5, 2.4, -13.98, 0));
  for (const x of [-4, 0, 4]) root.add(B(2.4, 0.05, 0.25, glow(0xf4f8ff, 1.4), x, 3.78, -10, 0.01, false));
  // 往南下到站台的宽楼梯，补齐站厅地板与第一级之间的缝隙。
  root.add(F(4, 0.1, 0.2, floorT, 0, -0.05, -5.9));
  for (let i = 0; i < 10; i++) root.add(F(4, 2.0 - i * 0.2, 0.42, toon(0xffffff, concreteTex('#cfc9be')), 0, (2.0 - i * 0.2) / 2 - 2.0, -5.6 + i * 0.42));
  for (const sx of [-1, 1]) { root.add(F(0.2, 2.0, 4.2, tileW, sx * 2.1, -1.0, -3.8)); }   // 楼梯两边的矮墙
  wall(root, 0.3, 4.2, -2.1, -3.8, -1); wall(root, 0.3, 4.2, 2.1, -3.8, -1);
  // 站台（y = -2.0）：长 40，宽 5，南边是轨道
  platform(root, 40, -2, false);
  for (const sx of [-1, 1]) root.add(F(18, 3.6, 0.2, tileW, sx * 11, -0.2, -5.7));
  // 站台顶板避开楼梯井，立柱不再穿过楼梯中间。
  const ceiling = toon(0xf0f0ee);
  for (const sx of [-1, 1]) root.add(F(17.8, 0.2, 10, ceiling, sx * 11.1, 1.7, -1));
  root.add(F(4.4, 0.2, 5.4, ceiling, 0, 1.7, 1.3));
  // 沿楼梯井外缘封上站厅与站台之间的断面，保留整段净空。
  root.add(F(4.4, 0.14, 4.6, ceiling, 0, 3.83, -3.7, false));
  for (const side of [-1, 1]) root.add(F(0.1, 2.1, 4.6, tileW, side * 2.15, 2.76, -3.7, false));
  root.add(F(4.4, 2.1, 0.1, tileW, 0, 2.76, -1.4, false));
  for (const x of [-18, -12, -6, 6, 12, 18]) { root.add(B(0.6, 3.6, 0.6, toon(0xffffff, tileTex('#2f9e6e', '#1f7a52', 4, [1, 4], 8)), x, -0.2, -3.2, 0.03)); }
  for (const x of [-16, -12, -8, -4, 4, 8, 12, 16]) root.add(B(2.6, 0.05, 0.22, glow(0xf4f8ff, 1.35), x, 1.58, -2.5, 0.01, false));
  // 屏蔽门（半高）：每节车厢两扇，平时关着，列车停稳后打开
  const psd: THREE.Mesh[] = [];
  for (let x = -18; x <= 18; x += 1.6) {
    const gap = DOORS.some(d => Math.abs(x - d) < 1.0);
    if (gap) continue;
    root.add(B(1.5, 1.4, 0.08, partition, x, -1.3, 0.3, 0.02));
  }
  for (const d of DOORS) for (const s of [-1, 1]) { const door = B(0.8, 1.4, 0.06, partition, d + s * 0.4, -1.3, 0.3, 0.01); door.userData.x0 = d + s * 0.4; door.userData.s = s; root.add(door); psd.push(door); door.add(panel(0.5, 0.1, glow(0xff9a5a, 1.2), 0, 0.61, -0.034, Math.PI)); }
  // 时刻屏（没有字，只有亮点阵）
  const board = paint(256, 64, c => { c.fillStyle = '#111'; c.fillRect(0, 0, 256, 64); for (let y = 6; y < 60; y += 6) for (let x = 6; x < 250; x += 6) if (rnd() < 0.3) { c.fillStyle = rnd() < 0.5 ? '#ff9a3a' : '#7fe08a'; c.fillRect(x, y, 4, 4); } });
  for (const x of [-8, 8]) { root.add(B(2.6, 0.7, 0.2, toon(0x2a2a30), x, 0.9, -3.0, 0.03, false)); root.add(panel(2.4, 0.56, glowT(board, 1.0), x, 0.9, -2.89, 0)); }
  for (const x of [-12, -2, 10]) { const b = bench(1.6, 0xe8a24a); b.position.set(x, -2.0, -4.8); tagAll(b); root.add(b); }
  // 轨道（站台南边，低 1.2）+ 隧道口（两头黑）
  root.add(F(60, 0.2, 4, toon(0x4a4a50), 0, -3.3, 2.6, false));
  for (const z of [1.9, 3.3]) root.add(F(60, 0.12, 0.12, steel, 0, -3.1, z, false));
  for (let x = -30; x < 30; x += 0.8) root.add(F(0.2, 0.08, 2.0, toon(0x6a5a4a), x, -3.17, 2.6, false));
  root.add(F(60, 5, 0.3, tileW, 0, -1.0, 5.0, false));
  for (const x of [-20.5, 20.5]) root.add(F(0.4, 5, 5, toon(0x18181c), x, -1.0, 2.6, false));
  wall(root, 40, 0.3, 0, 0.45, -1); wall(root, 0.3, 6, -19.8, -2.6, -1); wall(root, 0.3, 6, 19.8, -2.6, -1);
  // 列车：3 节车厢，从西边隧道开进来停在站台，开门，再开走
  const train = new THREE.Group(); train.position.set(-60, -2.4, 2.6); root.add(train);
  for (let i = 0; i < 3; i++) { const c = car(9); c.position.x = (i - 1) * 9.1; c.rotation.y = Math.PI; train.add(c); }
  const head = point(train, 0xfff2dc, 0, 14, 14, 1.5, 0);
  root.add(shell(70, 14, 30, 0x16161c, 0, 0, -4));
  // 站台上的几个乘客剪影
  for (const [x, col] of [[-15, 0x6a6e86], [7, 0x8a6a5a], [12, 0x5a7a6a]] as const) { const f = figure(col); f.position.set(x, -2.0, -3.9); f.rotation.y = Math.PI; tagAll(f, false); root.add(f); }
  point(root, 0xf2f6ff, 4.0, 18, 0, 1.2, -2.5, true); point(root, 0xf2f6ff, 2.5, 14, -12, 1.2, -2.5); point(root, 0xf2f6ff, 2.5, 14, 12, 1.2, -2.5);
  point(root, 0xf2f6ff, 4.4, 14, 0, 3.4, -10);
  point(root, 0xffe2bf, 2.8, 9, -5.8, 3.25, -11.3);
  point(root, 0xcce2ff, 3.2, 9, 5.4, 3.1, -11.9);
  const w = (x: number, y: number, z: number) => V(O.x + x, O.y + y, O.z + z);
  return {
    root, spawn: w(-6, 0, -10.0), yaw: 0, profile: 'indoor', fog: [0x1a1a22, 30, 80],
    spots: { exit: w(-6, 1.2, -13.3), ticket: w(5.5, 0, -12.8), gate: w(0.4, 0, -8), board: w(-8, -2, -3.6), arrive: w(2.25, -2, -1.0), ...Object.fromEntries(DOORS.map((d, i) => ['door' + i, w(d, -2, -0.2)])) },
    objs: { train, head, ...Object.fromEntries(psd.map((d, i) => ['psd' + i, d])) },
  };
}

// ============================================================ 商店街（带拱顶的步行街）
export function buildShotengai(O: THREE.Vector3): Place {
  const root = new THREE.Group(); root.position.copy(O);
  const L = 44, Wd = 7;
  root.add(F(Wd, 0.1, L, toon(0xffffff, tileTex('#d8cbb6', '#b9ab95', 3, [2, 12], 16)), 0, -0.05, 0));
  root.add(decal(1.2, L, toon(0xffffff, tileTex('#c98a6a', '#a8694c', 2, [1, 20], 10)), 0, 0.004, 0));
  // 中央导向砖的铜色镶边与檐下阴影
  for (const s of [-1, 1]) {
    root.add(decal(0.07, L, toon(0xf5d391), s * 0.65, 0.005, 0));
    root.add(decal(0.28, L, toon(0x846057), s * 3.36, 0.005, 0));
  }
  groundShadows(root, 0.006, [[-3.5, 0, 0.85, L], [3.5, 0, 0.85, L], [-2.6, -15.5, 1.1, 1.1],
    [-2.6, -12.5, 1.1, 1.1], [2.8, -6, 0.5, 3.6], [2.4, -14, 1.2, 2.6], [-2.8, -6, 0.6, 2.1],
    [-1.5, 6, 0.4, 0.4], [1.8, -2, 0.4, 0.4], [0.6, 14, 0.4, 0.4], [-2.1, -9, 0.4, 0.4]]);
  // 拱顶：半透明的拱形采光顶 + 钢拱
  const girder = surface('metal', 0x7a8490);
  for (let z = -L / 2; z <= L / 2; z += 4) { const a = M(new THREE.TorusGeometry(Wd / 2 + 0.2, 0.06, 6, 24, Math.PI), girder, 0, 5.0, z, false); root.add(a); }
  const roofGeo = new THREE.CylinderGeometry(Wd / 2 + 0.2, Wd / 2 + 0.2, L, 24, 1, true, Math.PI / 2, Math.PI);
  const roof = M(roofGeo, Object.assign(surface('glass', 0xffe6cc, null, 0.22), { side: THREE.DoubleSide }), 0, 5.0, 0, false, false); roof.rotation.x = Math.PI / 2; root.add(roof);
  for (const x of [-2.7, 0, 2.7]) root.add(F(0.07, 0.08, L, girder, x, 5 + Math.sqrt(3.7 ** 2 - x ** 2), 0, false));
  // 8 家店共用同一幅曲面布篷，末端每道条纹各垂下一片圆弧花边。
  const canvas = new THREE.PlaneGeometry(3.8, 1, 60, 7);
  const pos = canvas.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const row = Math.floor(i / 61), t = Math.min(row / 6, 1);
    const hem = row === 7 ? 0.105 + 0.069 * Math.sin((i % 61) % 6 * Math.PI / 6) : 0;
    pos.setY(i, 3.26 - 0.64 * t - 0.081 * Math.sin(t * Math.PI) - hem);
    pos.setZ(i, -0.049 + t * 0.899);
  }
  canvas.computeVertexNormals();
  // 两边的店：门面颜色、布篷、店招（图形）、亮着的橱窗
  const shops: { kind: Parameters<typeof signTex>[2]; bg: string; side: 1 | -1; z: number }[] = [
    { kind: 'claw', bg: '#ff6b8a', side: -1, z: -14 }, { kind: 'fish', bg: '#e85d4a', side: 1, z: -14 },
    { kind: 'disc', bg: '#3a3a5a', side: -1, z: -6 }, { kind: 'capsule', bg: '#ffd25a', side: 1, z: -6 },
    { kind: 'cup', bg: '#8a5a3a', side: -1, z: 2 }, { kind: 'panda', bg: '#2f9e6e', side: 1, z: 2 },
    { kind: 'note', bg: '#6a4ab0', side: -1, z: 10 }, { kind: 'star', bg: '#3a78d6', side: 1, z: 10 },
  ];
  const facadeCols = [0xf2e6d6, 0xe6efe9, 0xf4e2e2, 0xe2e8f4];
  const stucco = facadeCols.map(col => streetSurface('wall_stucco', [2, 2], col));
  const windows = streetSurface('window_sunset', [2, 0.5]);
  const timber = surface('wood', 0x8c6456);
  fitShops(root, shops);
  // 玻璃上的天光与柜内照明分层，陈列架、商品与吊灯在二者之间。
  const display = glowT(paint(512, 320, c => {
    const light = c.createLinearGradient(0, 0, 0, 320);
    light.addColorStop(0, '#715064'); light.addColorStop(0.32, '#e6b47c'); light.addColorStop(1, '#945652');
    c.fillStyle = light; c.fillRect(0, 0, 512, 320);
    // 三盏吊灯各自在背板上留下一束暖光。
    for (const x of [80, 256, 432]) {
      const l = c.createRadialGradient(x, 66, 0, x, 129, 125);
      l.addColorStop(0, '#fff6cbee'); l.addColorStop(1, '#ffe3a300');
      c.fillStyle = l; c.fillRect(x - 125, 0, 250, 256);
    }
    for (let i = 0; i < 512; i += 32) {
      c.fillStyle = '#743d381c'; c.fillRect(i, 0, 3, 320);
      c.fillStyle = '#fff0d332'; c.fillRect(i + 3, 0, 2, 320);
    }
  }), 0.74);
  const reflection = new THREE.MeshBasicMaterial({
    transparent: true, depthWrite: false, map: paint(256, 192, c => {
      c.fillStyle = '#fff8e223'; c.transform(1, 0, -0.45, 1, 0, 0);
      for (const x of [50, 150, 192, 290]) c.fillRect(x, 0, x === 192 ? 10 : 32, 192);
    }),
  });
  for (const [i, s] of shops.entries()) {
    const x = s.side * (Wd / 2 + 0.1), ry = s.side < 0 ? Math.PI / 2 : -Math.PI / 2;
    const g = new THREE.Group(); g.position.set(x, 0, s.z); g.rotation.y = ry; root.add(g);
    g.add(F(7.6, 7, 0.3, stucco[i % 4], 0, 3.5, -0.2));
    g.add(panel(3.4, 2.2, display, 0, 1.5, -0.035));
    g.add(panel(3.4, 2.14, reflection, 0, 1.49, 0.345));
    g.add(panel(6.7, 1.1, windows, 0, 5.35, -0.03));
    g.add(F(7.6, 0.15, 0.28, timber, 0, 4.65, 0.07, false));
    g.add(F(7.6, 0.35, 0.2, timber, 0, 0.18, 0.04, false));
    for (const u of [-1.72, -0.78, 0.78, 1.72]) g.add(F(0.06, 2.36, 0.11, timber, u, 1.5, 0.33, false));
    g.add(F(3.6, 0.09, 0.47, timber, 0, 0.38, 0.18, false));
    g.add(F(3.6, 0.1, 0.1, toon(0x5a4a3a), 0, 2.65, 0));
    const awning = surface('fabric', 0xffffff, stripeTex(s.bg, '#fff1d6', 10));
    awning.side = THREE.DoubleSide;
    g.add(M(canvas, awning, 0, 0, 0, false));
    g.add(panel(3.0, 0.75, glowT(signTex(s.bg, '#ffffff', s.kind), 1.05), 0, 3.85, 0.101, 0));
  }
  // 入口上方与街尾也能看到同一排窗户
  for (const x of [-3.85, 3.85]) root.add(panel(6.8, 3.5, windows, x, 2.75, 18, -Math.sign(x) * Math.PI / 2));
  root.add(panel(6.2, 2.8, windows, 0, 3.2, -22.03));
  // 中间吊着的灯笼和彩旗
  for (let z = -18; z <= 18; z += 6) root.add(lanternString(V(-Wd / 2, 4.2, z), V(Wd / 2, 4.2, z), 6));
  // 抓娃娃机（两台）、扭蛋机墙、鲷鱼烧摊、唱片箱
  const claw = (x: number, z: number, col: number) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g);
    g.add(B(1.1, 0.9, 1.1, toon(col), 0, 0.45, 0, 0.05)); g.add(M(new THREE.BoxGeometry(1.0, 1.1, 1.0), cover, 0, 1.45, 0, true, false));
    g.add(B(1.1, 0.3, 1.1, toon(col), 0, 2.15, 0, 0.05)); g.add(panel(0.9, 0.22, glow(0xffffff, 1.3), 0, 2.15, 0.56, 0));
    for (let i = 0; i < 8; i++) g.add(S(0.12, toon([0xffffff, 0x222222, 0xffc0cb, 0x9ad0ff][i % 4]), (rnd() - 0.5) * 0.7, 1.0 + rnd() * 0.15, (rnd() - 0.5) * 0.7));
    const crane = new THREE.Group(); crane.position.set(0, 1.85, 0); g.add(crane); crane.add(C(0.01, 0.01, 0.3, steel, 0, 0.12, 0, 6, false)); for (let k = 0; k < 3; k++) { const f = B(0.02, 0.16, 0.02, enamel, Math.cos(k * 2.1) * 0.06, -0.06, Math.sin(k * 2.1) * 0.06, 0.005, false); f.rotation.z = 0.4; crane.add(f); }
    point(g, 0xffd0e0, 0.6, 3, 0, 1.6, 0.6); return { g, crane };
  };
  const c1 = claw(-2.6, -15.5, 0xff6b8a), c2 = claw(-2.6, -12.5, 0x6fb7ff);
  const gacha = new THREE.Group(); gacha.position.set(2.8, 0, -6); gacha.rotation.y = -Math.PI / 2; root.add(gacha);
  for (let i = 0; i < 6; i++) for (let lv = 0; lv < 2; lv++) { const x = -1.5 + i * 0.6, y = 0.55 + lv * 0.95; gacha.add(B(0.55, 0.9, 0.5, toon([0xff6b8a, 0xffd25a, 0x6fb7ff, 0x7fd08a][(i + lv) % 4]), x, y, 0, 0.04)); gacha.add(M(new THREE.SphereGeometry(0.2, 12, 10), cover, x, y + 0.12, 0.2, false, false)); }
  const taiyaki = stall('#e85d4a', '#fff4e8', 2.6); taiyaki.position.set(2.4, 0, -14); taiyaki.rotation.y = -Math.PI / 2; tagAll(taiyaki); root.add(taiyaki);
  for (let i = 0; i < 6; i++) { const f = M(new THREE.SphereGeometry(0.08, 10, 8), toon(0xc98a3a), 2.1 + (i % 3) * 0.12, 0.96, -14.3 + Math.floor(i / 3) * 0.3, false); f.scale.set(1.6, 0.5, 1); taiyaki.parent!.add(f); }
  const steam: THREE.Mesh[] = []; for (let i = 0; i < 4; i++) { const s = S(0.1, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.2, depthWrite: false }), 2.2, 1.1, -14); root.add(s); steam.push(s); }
  const crates = new THREE.Group(); crates.position.set(-2.8, 0, -6); root.add(crates);
  for (let i = 0; i < 3; i++) { crates.add(B(0.6, 0.5, 0.6, surface('wood', 0xb98b5e), 0, 0.25, -1 + i * 0.7, 0.02)); for (let k = 0; k < 6; k++) crates.add(panel(0.5, 0.5, toon([0x222, 0xe85d4a, 0x3a78d6, 0xffd25a][(i + k) % 4]), 0.0, 0.45, -1.2 + i * 0.7 + k * 0.06, Math.PI / 2)); }
  // 行人剪影 + 两头：一头是地铁站入口（回家），一头是拐角（墙）
  for (const [x, z, col] of [[-1.5, 6, 0x6a6e86], [1.8, -2, 0x8a6a5a], [0.6, 14, 0x5a7a6a], [-2.1, -9, 0xa06a8a]] as const) { const f = figure(col); f.position.set(x, 0, z); f.rotation.y = rnd() * 6; tagAll(f, false); root.add(f); }
  const st = new THREE.Group(); st.position.set(0, 0, L / 2 - 0.6); root.add(st);
  st.add(F(Wd, 6, 0.3, toon(0xe8e4dc), 0, 3, 0.4)); st.add(panel(2.4, 2.6, toon(0x1a1a22), 0, 1.3, 0.24, Math.PI)); st.add(panel(2.6, 0.6, glowT(signTex('#2f9e6e', '#fff', 'train'), 1.05), 0, 3.0, 0.24, Math.PI));
  root.add(F(Wd, 6, 0.3, toon(0xe8e4dc), 0, 3, -L / 2 - 0.2));
  wall(root, Wd, 0.3, 0, L / 2 - 0.3); wall(root, Wd, 0.3, 0, -L / 2); wall(root, 0.3, L, -Wd / 2 + 0.2, 0); wall(root, 0.3, L, Wd / 2 - 0.2, 0);
  for (let z = -18; z <= 18; z += 9) point(root, 0xffd9a8, 2.2, 10, 0, 3.8, z, z === 0);
  root.add(skyline(46, 26, 0.9, 0x8a8478));
  for (const sx of [-1, 1]) root.add(F(14, 9, L + 4, toon(0xd9cfc2), sx * (Wd / 2 + 7.4), 4.5, 0, false));   // 两侧店铺后面的楼体
  const w = (x: number, y: number, z: number) => V(O.x + x, O.y + y, O.z + z);
  return {
    root, spawn: w(0, 0, L / 2 - 3.4), yaw: Math.PI, profile: 'outdoor', fog: [0xd8b8a8, 20, 60],
    spots: { exit: w(0, 0, L / 2 - 1.4), claw1: w(-1.85, 0, -15.5), claw2: w(-1.85, 0, -12.5), taiyaki: w(1.5, 0, -14), gacha: w(1.9, 0, -6), records: w(-2.0, 0, -6), cafe: w(-2.6, 0, 2), panda: w(2.6, 0, 2) },
    objs: { crane1: c1.crane, crane2: c2.crane },
    anim: (_dt, t) => steam.forEach((s, i) => { const k = (t * 0.35 + i / 4) % 1; s.position.y = 1.1 + k * 0.7; (s.material as THREE.MeshBasicMaterial).opacity = 0.22 * (1 - k); s.scale.setScalar(0.5 + k); }),
  };
}

// ============================================================ 电玩城
export function buildArcade(O: THREE.Vector3): Place {
  const root = new THREE.Group(); root.position.copy(O);
  fitArcade(root);
  const W = 14, D = 10, H = 3.4;
  const carpet = paint(512, 512, c => { c.fillStyle = '#574477'; c.fillRect(0, 0, 512, 512); c.globalAlpha = 0.65; for (let i = 0; i < 88; i++) { c.fillStyle = ['#ff3d8b', '#3df2ff', '#ffe03d', '#7a5cff'][i % 4]; c.save(); c.translate(rnd() * 512, rnd() * 512); c.rotate(rnd() * 6); if (i % 3 === 0) c.fillRect(-10, -3, 20, 6); else if (i % 3 === 1) { c.beginPath(); c.arc(0, 0, 7, 0, 7); c.fill(); } else { c.beginPath(); c.moveTo(0, -9); c.lineTo(8, 6); c.lineTo(-8, 6); c.fill(); } c.restore(); } });
  carpet.wrapS = carpet.wrapT = THREE.RepeatWrapping; carpet.repeat.set(4, 3);
  root.add(F(W, 0.1, D, toon(0xffffff, carpet, { emissive: 0x311e4a }), 0, -0.05, 0));
  root.add(F(W, 0.1, D, toon(0x514263, null, { emissive: 0x241939 }), 0, H + 0.05, 0));
  const wallM = toon(0x756295, null, { emissive: 0x2e2445 });
  root.add(F(W, H, 0.2, wallM, 0, H / 2, -D / 2 - 0.1)); root.add(F(W, H, 0.2, wallM, 0, H / 2, D / 2 + 0.1)); root.add(F(0.2, H, D, wallM, -W / 2 - 0.1, H / 2, 0)); root.add(F(0.2, H, D, wallM, W / 2 + 0.1, H / 2, 0));
  groundShadows(root, 0, [[-4.5, -4.1, 1.8, 1], [-1.6, -4.2, 1.3, 1], [2.2, -2.8, 2.4, 1.6],
    [-2.9, 3.8, 5.4, 1.1], [5, 3.2, 2, 1.8]]);
  // 墙上的霓虹灯管
  const neon = (pts: [number, number][], col: number, z: number, x0 = 0) => { const p = pts.map(([x, y]) => V(x0 + x, y, z)); root.add(M(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 64, 0.03, 6), glow(col, 2.2), 0, 0, 0, false, false)); };
  neon(Array.from({ length: 30 }, (_, i) => [-6 + i * 0.4, 2.8 + Math.sin(i * 0.8) * 0.12] as [number, number]), 0xff3d8b, -D / 2 + 0.02);
  neon(Array.from({ length: 30 }, (_, i) => [-6 + i * 0.4, 2.5 + Math.sin(i * 0.8 + 1) * 0.12] as [number, number]), 0x3df2ff, -D / 2 + 0.02);
  neon(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * Math.PI * 2; return [Math.cos(a) * 0.6, 1.9 + Math.sin(a) * 0.6] as [number, number]; }), 0xffe03d, D / 2 - 0.02, 4);
  // 太鼓机：两面鼓 + 大屏幕
  const taiko = new THREE.Group(); taiko.position.set(-4.5, 0, -3.6); root.add(taiko);
  taiko.add(B(1.8, 2.4, 1.0, toon(0xe85d4a), 0, 1.2, -0.5, 0.06)); taiko.add(panel(1.5, 0.9, glowT(signTex('#e85068', '#ffe3a3', 'note')), 0, 1.75, 0.025, 0));
  for (const x of [-0.45, 0.45]) { taiko.add(C(0.32, 0.32, 0.4, toon(0x8a3a2a), x, 0.95, 0.35, 20)); const top = C(0.3, 0.3, 0.02, toon(0xf4ead8), x, 1.16, 0.35, 20, false); taiko.add(top); }
  // 音游机（圆形屏幕 + 按键）
  const rhythm = new THREE.Group(); rhythm.position.set(-1.6, 0, -3.8); root.add(rhythm);
  rhythm.add(B(1.3, 2.2, 1.0, toon(0xf4f4f8), 0, 1.1, -0.4, 0.08)); rhythm.add(M(new THREE.CircleGeometry(0.5, 32), glow(0x6442b5, 0.95), 0, 1.5, 0.11, false, false));
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; rhythm.add(S(0.06, glow([0xff3d8b, 0x3df2ff][i % 2], 1.6), Math.cos(a) * 0.58, 1.5 + Math.sin(a) * 0.58, 0.12)); }
  // 推币机（中间一台大的）
  const pusher = new THREE.Group(); pusher.position.set(2.2, 0, -2.8); root.add(pusher);
  pusher.add(B(2.4, 1.0, 1.6, toon(0xffd25a), 0, 0.5, 0, 0.06)); pusher.add(M(new THREE.BoxGeometry(2.2, 0.8, 1.4), cover, 0, 1.4, 0, true, false)); pusher.add(B(2.4, 0.5, 1.6, toon(0xffd25a), 0, 2.05, 0, 0.06));
  const coinsI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.045, 0.045, 0.012, 12), surface('metal', 0xf2c94c), 120); const mt = new THREE.Matrix4();
  for (let i = 0; i < 120; i++) { mt.makeRotationFromEuler(new THREE.Euler(rnd() * 0.3, 0, rnd() * 0.3)); mt.setPosition(-0.9 + rnd() * 1.8, 1.02 + rnd() * 0.04, -0.5 + rnd() * 1.0); coinsI.setMatrixAt(i, mt); }
  coinsI.userData.keepMat = true; coinsI.userData.noCollide = true; pusher.add(coinsI);
  const plate = B(2.0, 0.08, 0.5, enamel, 0, 1.1, -0.5, 0.01, false); pusher.add(plate);
  point(pusher, 0xfff0b0, 0.48, 3, 0, 1.6, 0.6);
  // 两排娃娃机 + 大头贴机
  for (let i = 0; i < 4; i++) { const g = new THREE.Group(); g.position.set(-5 + i * 1.4, 0, 3.8); g.rotation.y = Math.PI; root.add(g); g.add(B(1.2, 2.2, 1.1, toon([0xff6b8a, 0x6fb7ff, 0x7fd08a, 0xb388eb][i]), 0, 1.1, 0, 0.06)); g.add(panel(1.0, 1.0, glowT(signTex('#6a507e', '#ffe4ea', 'claw'), 0.95), 0, 1.4, 0.56, 0)); }
  const fabric = paint(256, 256, c => {
    for (let i = 0; i < 256; i++) {
      const t = Math.sin(i * Math.PI / 16);
      c.fillStyle = `rgb(${220 + t * 33},${160 + t * 40},${193 + t * 37})`;
      c.fillRect(i, 0, 1, 256);
    }
    c.fillStyle = '#ffecdf90'; c.fillRect(0, 224, 256, 15); c.fillRect(0, 242, 256, 4);
  });
  const puri = new THREE.Group(); puri.position.set(5, 0, 3.2); root.add(puri); puri.add(B(2.0, 2.4, 1.8, toon(0xff9ac8), 0, 1.2, 0, 0.08)); const curtain = M(new THREE.PlaneGeometry(1.2, 1.8, 32, 1), Object.assign(surface('fabric', 0xffffff, fabric), { side: THREE.DoubleSide }), 0, 1.1, -0.92, false); puri.add(curtain);
  const folds = curtain.geometry.attributes.position;
  for (let i = 0; i < folds.count; i++) folds.setZ(i, -0.04 * (1 + Math.sin(folds.getX(i) * 8 * Math.PI / 0.6)));
  curtain.geometry.computeVertexNormals();
  // 门（回车站）+ 点光
  root.add(B(1.6, 2.4, 0.1, toon(0x3a3550), 6.0, 1.2, -D / 2 + 0.05, 0.02)); root.add(panel(1.4, 0.4, glowT(signTex('#2f9e6e', '#fff', 'train'), 1.05), 6.0, 2.65, -D / 2 + 0.12, 0));
  // 站台出口两侧发光的门框与小窗
  for (const x of [5.26, 6.74]) root.add(F(0.045, 2.4, 0.075, glow(0x62dfbe, 0.86), x, 1.2, -4.88, false));
  for (const x of [5.64, 6.36]) root.add(panel(0.55, 0.78, glow(0x908ab2, 0.85), x, 1.52, -4.89));
  point(root, 0xfa9acc, 3.8, 9, 4.8, 2.8, 2.1);
  point(root, 0x91c2ff, 3.5, 9, -3.5, 2.8, 2.6);
  point(root, 0xff6ab0, 4.0, 10, -4, 2.8, -2); point(root, 0x6ae8ff, 4.0, 10, 3, 2.8, -2); point(root, 0xfff0d8, 4.5, 12, 0, 3.0, 1.5, true);
  root.add(shell(30, 12, 26, 0x120e1c, 0, 2, 0));
  for (const x of [-4.5, 0, 4.5]) for (const z of [-2.5, 2.5]) root.add(B(1.6, 0.05, 0.3, glow(0xf6eaff, 1.3), x, H - 0.03, z, 0.01, false));
  const w = (x: number, y: number, z: number) => V(O.x + x, O.y + y, O.z + z);
  return {
    root, spawn: w(3.8, 0, -1.35), yaw: -1.2, profile: 'indoor', fog: [0x1a1428, 18, 40],
    spots: { exit: w(6, 0, -4.4), taiko: w(-4.5, 0, -2.6), rhythm: w(-1.6, 0, -2.9), pusher: w(2.2, 0, -1.6), claw: w(-3, 0, 2.6), puri: w(5, 0, 2.0) },
    objs: { plate, coinsI },
  };
}

// ============================================================ Livehouse 后台
export function buildBackstage(O: THREE.Vector3): Place {
  const root = new THREE.Group(); root.position.copy(O);
  fitBackstage(root);
  // 窄走廊（x -1..1，z 0..12）→ 休息室（东侧）→ 舞台侧门（北端）→ 舞台（z -4..-12）
  const conc = glazed(concreteTex('#847780', [1, 4]));
  root.add(F(2.4, 0.1, 14, conc, 0, -0.05, 6)); root.add(F(2.4, 0.1, 14, toon(0x725969), 0, 2.85, 6));
  const posterCols = ['#ff3d8b', '#3df2ff', '#ffe03d', '#7a5cff', '#ff8a3d', '#ffffff'];
  root.add(F(0.2, 2.9, 14, toon(0xa48b93), -1.3, 1.45, 6));
  root.add(F(0.2, 2.9, 6, toon(0xa48b93), 1.3, 1.45, 10)); root.add(F(0.2, 2.9, 3, toon(0xa48b93), 1.3, 1.45, 1.5));
  for (let i = 0; i < 14; i++) {
    const tex = paint(128, 180, c => { c.fillStyle = posterCols[i % 6]; c.fillRect(0, 0, 128, 180); c.fillStyle = 'rgba(0,0,0,0.75)'; c.beginPath(); c.arc(64, 70, 36, 0, 7); c.fill(); for (let k = 0; k < 5; k++) { c.fillStyle = posterCols[(i + k + 1) % 6]; c.fillRect(16, 120 + k * 10, 40 + rnd() * 60, 5); } });
    const p = panel(0.5, 0.7, toon(0xffffff, tex), -1.19, 1.4 + (rnd() - 0.5) * 0.4, 0.8 + i * 0.85, Math.PI / 2); p.rotation.z = (rnd() - 0.5) * 0.15; root.add(p);
  }
  for (let z = 2; z <= 12; z += 3) root.add(B(0.6, 0.05, 0.2, glow(0xffe0b8, 1.2), 0, 2.78, z, 0.01, false));
  // 休息室：化妆镜（一圈灯泡）、沙发、衣架、调音台
  root.add(F(5, 0.1, 4.6, glazed(plankTex('#ab7f62', [2, 2])), 3.8, -0.05, 6)); root.add(F(5, 0.1, 4.6, toon(0x725969), 3.8, 2.85, 6));
  root.add(F(5, 2.9, 0.2, toon(0xb2989c), 3.8, 1.45, 3.6)); root.add(F(5, 2.9, 0.2, toon(0xb2989c), 3.8, 1.45, 8.4)); root.add(F(0.2, 2.9, 4.6, toon(0xb2989c), 6.4, 1.45, 6));
  groundShadows(root, 0, [[6, 6, 0.5, 2.4], [3.4, 8, 2.2, 0.8], [2, 4, 1.6, 0.4], [4.6, 4.2, 1.6, 0.7]]);
  const wainscot = surface('wood', 0x9e6f5a);
  for (const z of [3.73, 8.27]) root.add(F(5, 0.82, 0.05, wainscot, 3.8, 0.41, z, false));
  const mirror = new THREE.Group(); mirror.position.set(6.25, 0, 6); mirror.rotation.y = -Math.PI / 2; root.add(mirror);
  const silver = paint(256, 128, c => {
    const tint = c.createLinearGradient(0, 0, 32, 128);
    tint.addColorStop(0, '#5d6379'); tint.addColorStop(1, '#ab9a9b');
    c.fillStyle = tint; c.fillRect(0, 0, 256, 128);
    c.transform(1, 0, -0.5, 1, 0, 0); c.fillStyle = '#fff9e63d';
    for (const x of [84, 131, 224]) c.fillRect(x, 0, x === 84 ? 36 : 12, 128);
  });
  mirror.add(B(2.4, 0.8, 0.5, toon(0xf4ece0), 0, 0.4, 0.2, 0.03));
  mirror.add(F(2.1, 1.25, 0.06, surface('wood', 0x9e684a), 0, 1.48, 0, false));
  mirror.add(panel(1.8, 1, glowT(silver, 0.88), 0, 1.5, 0.04));
  for (const [x, col, h] of [[-0.76, 0xeeb5a7, 0.14], [-0.56, 0xe1cfb8, 0.19], [0.65, 0xb6bbde, 0.21]]) {
    mirror.add(C(0.05, 0.06, h, toon(col), x, 0.8 + h / 2, 0.26, 12, false));
    mirror.add(C(0.03, 0.03, 0.05, toon(0xdfb67c), x, 0.82 + h, 0.26, 10, false));
  }
  for (let i = 0; i < 14; i++) { const t = i / 13; const x = i < 5 ? -0.95 : i < 9 ? -0.95 + (i - 4) * 0.475 : 0.95; const y = i < 5 ? 1.0 + t * 2.6 : i < 9 ? 2.05 : 2.05 - (i - 9) * 0.26; mirror.add(S(0.04, glow(0xfff0c8, 2.0), x, y, 0.06)); }
  const velvet = surface('fabric', 0x9a4568);
  const sofa = new THREE.Group(); sofa.position.set(3.4, 0, 8.0); root.add(sofa);
  sofa.add(B(2.2, 0.45, 0.8, velvet, 0, 0.22, 0, 0.08)); sofa.add(B(2.2, 0.6, 0.2, velvet, 0, 0.6, 0.32, 0.08));
  for (const x of [-0.92, 0.92]) sofa.add(B(0.32, 0.42, 0.82, velvet, x, 0.51, 0, 0.08, false));
  sofa.add(B(0.48, 0.38, 0.15, surface('fabric', 0xd7a591), 0.46, 0.61, 0.1, 0.07, false));
  const rack = new THREE.Group(); rack.position.set(2.0, 0, 4.0); root.add(rack); rack.add(C(0.02, 0.02, 1.6, steel, 0, 1.6, 0, 6, false)); rack.children[0].rotation.z = Math.PI / 2;
  for (const x of [-0.8, 0.8]) rack.add(C(0.02, 0.02, 1.6, steel, x, 0.8, 0, 6)); for (let i = 0; i < 4; i++) rack.add(B(0.4, 0.8, 0.08, surface('fabric', [0x3f6fd0, 0xf4ead8, 0x2a2a30, 0xff9ac8][i]), -0.5 + i * 0.34, 1.15, 0, 0.03, false));
  const desk = new THREE.Group(); desk.position.set(4.6, 0, 4.2); root.add(desk);
  desk.add(B(1.6, 0.8, 0.7, toon(0x2a2a30), 0, 0.4, 0, 0.03)); const top = B(1.5, 0.06, 0.6, toon(0x3a3a44), 0, 0.85, 0, 0.01); top.rotation.x = -0.2; desk.add(top);
  for (let i = 0; i < 12; i++) desk.add(S(0.015, glow([0x6aff9a, 0xffd25a, 0xff6a6a][i % 3], 2.0), -0.6 + i * 0.11, 0.9, -0.05));
  // 舞台：北端的侧门 → 黑色舞台 + 灯架 + 观众荧光棒（发光点）
  root.add(B(1.6, 2.3, 0.1, toon(0x1a1a20), 0, 1.15, -0.95, 0.02));
  const stage = new THREE.Group(); stage.position.set(0, 0, -8); root.add(stage);
  stage.add(F(12, 0.8, 8, toon(0x18161c), 0, -0.4, 0)); stage.add(F(12, 0.1, 8, toon(0x101014), 0, 6, 0));
  for (const x of [-5.5, 5.5]) stage.add(F(0.4, 6, 8, toon(0x101014), x, 3, 0));
  const truss = F(11, 0.25, 0.25, steel, 0, 4.4, -0.5, false); stage.add(truss);
  const spots: THREE.Mesh[] = [];
  const beamFade = paint(4, 128, c => { const g = c.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#fff'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, 4, 128); });
  for (let i = 0; i < 6; i++) { const c = C(0.12, 0.16, 0.3, toon(0x2a2a30), -4 + i * 1.6, 4.2, -0.5, 10, false); c.rotation.x = 0.6; stage.add(c); const beam = M(new THREE.ConeGeometry(0.45, 4.4, 20, 1, true), new THREE.MeshBasicMaterial({ map: beamFade, color: new THREE.Color([0xff3d8b, 0x3df2ff, 0xffe03d][i % 3]), transparent: true, opacity: 0, depthWrite: false, side: THREE.FrontSide, blending: THREE.AdditiveBlending }), -4 + i * 1.6, 2.1, 0.2, false, false); stage.add(beam); spots.push(beam); }
  const crowd = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 300 * 3 }, (_, i) => i % 3 === 0 ? -5 + rnd() * 10 : i % 3 === 1 ? 0.5 + rnd() * 0.5 : -5.5 - rnd() * 6), 3)),
    new THREE.PointsMaterial({ color: new THREE.Color(1.8, 0.9, 1.6), size: 0.08, toneMapped: false, transparent: true, opacity: 0.0, depthWrite: false }));
  crowd.userData.keepMat = true; crowd.userData.noCollide = true; stage.add(crowd);
  stage.add(F(12, 0.2, 9, toon(0x141218), 0, -1.0, -8.5));                         // 观众区地面（比舞台低）
  for (let i = 0; i < 14; i++) { const f = figure(0x2a2834, 1.55); f.position.set(-5 + rnd() * 10, -0.9, -5.2 - rnd() * 5.5); f.rotation.y = rnd() * 0.6 - 0.3; tagAll(f, false); stage.add(f); }
  for (const [x, col] of [[-3, 0xff6ab0], [0, 0xfff0d8], [3, 0x6ae8ff]] as const) { const sp = new THREE.SpotLight(col, 0, 12, 0.5, 0.6, 1.2); sp.position.set(x, 4.3, -0.5); sp.target.position.set(x * 0.3, 0, 1.5); stage.add(sp, sp.target); sp.name = 'stageSpot'; }
  stage.add(C(0.04, 0.06, 1.4, toon(0x2a2a30), 0, 0.7, 2, 8)); stage.add(S(0.06, toon(0x3a3a44), 0, 1.45, 2));
  wall(root, 12, 0.3, 0, -12); wall(root, 0.3, 8, -5.5, -8); wall(root, 0.3, 8, 5.5, -8);
  wall(root, 2.4, 0.3, 0, 13); wall(root, 5, 0.3, 3.8, 3.5);
  root.add(F(2.8, 2.9, 0.2, toon(0x3a3640), 0, 1.45, 13.1)); root.add(B(1.0, 2.1, 0.08, toon(0x6a6a74), 0, 1.05, 12.98, 0.02));
  root.add(shell(30, 14, 40, 0x0c0a10, 0, 2, 0));
  point(root, 0xffdaab, 3.6, 8, 0, 2.4, 10.8);
  point(root, 0xffbbca, 2.7, 7, 0, 2.4, 1.8);
  point(root, 0xffd9b0, 2.6, 10, 0, 2.4, 6, true); point(root, 0xfff0c8, 3.4, 6, 4.6, 2.2, 6); const stageLight = point(stage, 0xffb0e0, 0.4, 14, 0, 4, 1);
  const w = (x: number, y: number, z: number) => V(O.x + x, O.y + y, O.z + z);
  return {
    root, spawn: w(0, 0, 10), yaw: Math.PI, profile: 'indoor', fog: [0x18141e, 14, 36],
    spots: { exit: w(0, 0, 12.6), mirror: w(5.4, 0, 6), sofa: w(3.4, 0, 7.2), desk: w(4.6, 0, 4.9), rack: w(2.0, 0, 4.6), stageDoor: w(0, 0, -0.4), stage: w(0, 0, -5.55) },
    objs: { crowd, stageLight, ...Object.fromEntries(spots.map((s, i) => ['beam' + i, s])) },
  };
}

// ============================================================ 终点站（坐过站才会到）
export function buildTerminus(O: THREE.Vector3): Place {
  const root = new THREE.Group(); root.position.copy(O);
  platform(root, 50, 0, true);
  root.add(F(50, 4, 0.2, toon(0xffffff, tileTex('#b8c4cc', '#8a96a0', 8, [12, 2], 4)), 0, 2, -5.7));
  root.add(F(50, 0.2, 10, toon(0x8a929a), 0, 3.6, -1));
  for (let x = -22; x <= 22; x += 8) root.add(B(0.6, 3.6, 0.6, toon(0x9aa4ae), x, 1.8, -3.2, 0.03));
  const lights: THREE.Mesh[] = [];
  for (let x = -22; x <= 22; x += 4) { const l = B(2.6, 0.05, 0.2, glow(0xd8f0ff, 1.25), x, 3.48, -2.5, 0.01, false); root.add(l); lights.push(l); }
  // 时刻屏：只有乱码一样的色块，偶尔整屏闪一下
  const boardTex = paint(256, 64, c => { c.fillStyle = '#05060a'; c.fillRect(0, 0, 256, 64); for (let i = 0; i < 80; i++) { c.fillStyle = rnd() < 0.5 ? '#6af0ff' : '#ff6a9a'; c.fillRect(rnd() * 250, rnd() * 58, 3 + rnd() * 10, 3); } });
  const board = panel(2.4, 0.56, new THREE.MeshBasicMaterial({ map: boardTex, color: new THREE.Color(1.1, 1.1, 1.1), toneMapped: false }), 0, 2.4, -2.89, 0);
  root.add(B(2.6, 0.7, 0.2, toon(0x2a2a30), 0, 2.4, -3.0, 0.03, false)); root.add(board);
  root.add(F(60, 0.2, 4, toon(0x3a3a40), 0, -1.3, 2.6, false));
  for (const z of [1.9, 3.3]) root.add(F(60, 0.12, 0.12, steel, 0, -1.1, z, false));
  root.add(F(60, 5, 0.3, toon(0x6a7480), 0, 1, 5.0, false));
  // 停着的列车（回去用）
  const train = new THREE.Group(); train.position.set(-6, -0.4, 2.6); root.add(train);
  for (let i = 0; i < 2; i++) { const c = car(9, 0x6a7aa8); c.position.x = (i - 0.5) * 9.1; c.rotation.y = Math.PI; train.add(c); }
  // 站台另一头的「电视头」剪影：走近就不见了
  const tv = new THREE.Group(); tv.position.set(20, 0, -3.4); root.add(tv);
  tv.add(M(new THREE.CapsuleGeometry(0.2, 0.8, 4, 10), toon(0x2a2a34), 0, 0.75, 0, false));
  tv.add(B(0.62, 0.48, 0.42, toon(0x3a3a44), 0, 1.62, 0, 0.04, false)); tv.add(panel(0.5, 0.36, glow(0x9ad8ff, 1.4), 0, 1.62, 0.215, 0));
  for (const s of [-1, 1]) { const ant = C(0.008, 0.008, 0.3, toon(0x2a2a34), s * 0.12, 2.0, 0, 4, false); ant.rotation.z = -s * 0.5; tv.add(ant); }
  tv.rotation.y = -Math.PI / 2;
  wall(root, 50, 0.3, 0, 0.45); wall(root, 0.3, 6, -24.8, -2.6); wall(root, 0.3, 6, 24.8, -2.6);
  point(root, 0xcfe8ff, 2.0, 16, -8, 3.0, -2.5, true); point(root, 0xcfe8ff, 1.4, 14, 10, 3.0, -2.5);
  const tvLight = point(tv, 0x9ad8ff, 0.8, 3, 0, 1.6, 0.6);
  root.add(shell(70, 14, 30, 0x2a3240, 0, 0, -2));
  const w = (x: number, y: number, z: number) => V(O.x + x, O.y + y, O.z + z);
  return {
    root, spawn: w(-6, 0, -1.4), yaw: Math.PI, profile: 'indoor', fog: [0x8ea0b8, 6, 34],
    spots: { door: w(-6 - 4.55 + 2.25, 0, -0.2), door2: w(-6 + 4.55 - 2.25, 0, -0.2), board: w(0, 0, -3.6), tv: w(20, 0, -3.4) },
    objs: { tv, tvLight, board, ...Object.fromEntries(lights.map((l, i) => ['light' + i, l])) },
  };
}
