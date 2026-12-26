// 室内小件按形状、材质合批，全部只作装饰，不占用过道与摄像机空间。
import * as THREE from 'three';
import { surface } from '../surface';
import { paint, panel, toon, signTex, ticketStar } from './kit';

export type Part = [w: number, h: number, d: number, color: number, x: number, y: number, z: number, rx?: number, ry?: number, rz?: number];
const box = new THREE.BoxGeometry();
const cylinder = new THREE.CylinderGeometry(0.5, 0.5, 1, 16);
const ball = new THREE.SphereGeometry(0.5, 12, 8);
const plane = new THREE.PlaneGeometry();
const lit = new THREE.MeshBasicMaterial();
const solid = toon(0xffffff);
const metal = surface('metal', 0xffffff);
let bounce: THREE.MeshBasicMaterial;

export function batch(root: THREE.Object3D, parts: Part[], geo: THREE.BufferGeometry = box, mat: THREE.Material = solid) {
  const mesh = new THREE.InstancedMesh(geo, mat, parts.length);
  const transform = new THREE.Object3D();
  parts.forEach(([w, h, d, color, x, y, z, rx = 0, ry = 0, rz = 0], i) => {
    transform.position.set(x, y, z); transform.scale.set(w, h, d); transform.rotation.set(rx, ry, rz);
    transform.updateMatrix(); mesh.setMatrixAt(i, transform.matrix);
    mesh.setColorAt(i, new THREE.Color(color));
  });
  mesh.userData.keepMat = mesh.userData.noCollide = true;
  mesh.receiveShadow = mat === solid || mat === metal;
  root.add(mesh); return mesh;
}

/** 对应灯具的低强度漫反射，用同一张柔边贴图覆盖地面和墙面。 */
function spill(root: THREE.Object3D, patches: Part[]) {
  bounce ??= new THREE.MeshBasicMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.22,
    map: paint(128, 128, c => {
      const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, '#fff'); g.addColorStop(0.5, '#ffffff60'); g.addColorStop(1, '#ffffff00');
      c.fillStyle = g; c.fillRect(0, 0, 128, 128);
    }),
  });
  batch(root, patches, plane, bounce);
}

const flat = -Math.PI / 2;
const steel = 0x526077;

/** 票形嵌砖。把错开的底色、票孔和斜切边画在同一面上，不叠加发光层。 */
export function ticketInlays(root: THREE.Group, site: 'shops' | 'subway', centers: [number, number, number][]) {
  const shops = site === 'shops';
  const ink = paint(512, 288, c => {
    c.save();
    c.transform(1, 0, -Math.tan(Math.PI / 10), 1, 47, 0);
    c.fillStyle = '#21192f'; c.fillRect(68, 72, 369, 166);
    c.fillStyle = '#fff4dc'; c.fillRect(55, 58, 370, 166);
    c.fillStyle = '#21192f'; c.fillRect(55, 58, 136, 166);
    c.fillStyle = shops ? '#ec3651' : '#67e7e4'; c.fillRect(203, 58, 222, 166);
    c.fillStyle = shops ? '#67e7e4' : '#ec3651'; c.fillRect(448, 58, 19, 166);
    c.restore();
    c.fillStyle = shops ? '#ec3651' : '#67e7e4'; ticketStar(c, 130, 146, 58);
    c.fillStyle = shops ? '#ffcb59' : '#fff4dc'; ticketStar(c, 123, 139, 58);
  });
  const mat = toon(0xffffff, ink, { alphaTest: 0.48, polygonOffset: true, polygonOffsetUnits: -1 });
  const width = shops ? .86 : 1.24;
  const marks = centers.map<Part>(([x, y, z]) => [width, width * 9 / 16, 1, 0xffffff, x, y + 0.008, z, flat]);
  batch(root, marks, plane, mat).receiveShadow = true;
}

/** 进站的方向是 +z。检票灯、立柱和原来的隐形侧栏均与闸机对齐。 */
export function fitConcourse(root: THREE.Group) {
  const green = 0x308579;
  const trim: Part[] = [], bulbs: Part[] = [];
  for (const [x, width] of [[-5.35, 5.5], [5.8, 4.6]]) {
    trim.push([width, 0.15, 0.18, steel, x, 0.09, -8], [width, 0.08, 0.2, green, x, 1.04, -8]);
    for (let i = -2; i <= 2; i++) trim.push([0.07, 1.02, 0.11, steel, x + i * (width - 0.2) / 4, 0.52, -8]);
  }
  for (let i = 0; i < 5; i++) {
    const x = i - 1.6;
    trim.push([0.24, 0.08, 1.31, 0x3d4a64, x, 1, -8], [0.26, 0.08, 1.31, green, x, 0.78, -8]);
    bulbs.push([0.15, 0.09, 0.02, i === 2 ? 0xf68666 : 0x89efc4, x, 0.91, -8.657],
      [0.14, 0.01, 0.22, 0x92cfff, x, 1.046, -8.4]);
  }
  for (const s of [-1, 1]) {
    trim.push([5.8, 2.1, 0.1, 0xe4e9eb, 5.1 * s, 2.74, -5.94], [5.8, 0.24, 0.16, green, 5.1 * s, 2.05, -5.95],
      [0.055, 0.88, 0.055, steel, s * 2.05, 0.44, -5.85],
      [0.07, 0.07, 4.67, 0x818996, s * 2.05, -0.06, -3.75, 0.447]);
    for (const z of [-8.9, -12.6]) trim.push([7.8, 0.2, 0.28, 0xa5b3bd, s * 4, 3.7, z]);
    trim.push([0.045, 0.8, 0.045, steel, s * 1.35, 3.4, -8]);
  }
  trim.push([3.2, 0.62, 0.22, 0x2d4b58, 0, 2.94, -8]);
  for (const x of [-0.88, 0.88]) {
    bulbs.push([0.86, 0.035, 0.012, 0x9bffd2, x, 2.94, -8.116]);
  }
  root.add(panel(0.76, 0.45, new THREE.MeshBasicMaterial({ map: signTex('#268068', '#fff4dc', 'train', 0.76 / 0.45) }), 0, 2.94, -8.12, Math.PI));
  // 站厅和站台地砖接缝处都保留弱反光
  batch(root, trim, box, metal); batch(root, bulbs, box, lit);
  spill(root, [[7, 4, 1, 0xdafaff, 0, 0.009, -10, flat], [5, 3, 1, 0xffedc2, -5.8, 0.009, -11.5, flat],
    [6, 3.5, 1, 0xa3dfff, 5.4, 0.009, -12.5, flat]]);
}

/** 无字线路图。普通站沿用站厅的绿线，尽头的环形端点在终点站亮起。 */
function routeMap(terminus: boolean) {
  return new THREE.MeshBasicMaterial({ map: paint(640, 160, c => {
    const line = terminus ? '#5f94c1' : '#2e936f';
    const paper = c.createLinearGradient(0, 0, 0, 160);
    paper.addColorStop(0, terminus ? '#7891b0' : '#abc4b9');
    paper.addColorStop(0.32, terminus ? '#c5d9ec' : '#f1f1dd');
    paper.addColorStop(1, terminus ? '#93abc4' : '#c5d8ca');
    c.fillStyle = paper; c.fillRect(0, 0, 640, 160);
    c.fillStyle = line; c.fillRect(0, 0, 640, 15);
    c.lineWidth = 8; c.lineJoin = c.lineCap = 'round';
    c.strokeStyle = terminus ? '#7883aa' : '#b28671';
    c.beginPath(); c.moveTo(134, 158); c.lineTo(182, 112); c.lineTo(182, 41); c.stroke();
    c.strokeStyle = line; c.lineWidth = 12;
    c.beginPath(); c.moveTo(46, 96); c.lineTo(314, 96); c.lineTo(354, 60); c.lineTo(594, 60); c.stroke();
    for (const [x, y] of [[46, 96], [114, 96], [182, 96], [250, 96], [314, 96], [390, 60], [458, 60], [526, 60], [594, 60]]) {
      const here = x === (terminus ? 594 : 250);
      c.beginPath(); c.arc(x, y, here || x === 182 ? 15 : 9, 0, 2 * Math.PI);
      c.fillStyle = here ? '#ffd481' : '#f2f4eb'; c.fill();
      c.strokeStyle = here ? '#985c51' : '#405378'; c.lineWidth = 5; c.stroke();
    }
  }) });
}

/** 两站共用铝合金框架，终点站保留空寂的冷光和会熄灭的灯管。 */
export function fitPlatform(root: THREE.Group, width: number, y: number, terminus: boolean, doors: number[]) {
  const trim: Part[] = [], lamps: Part[] = [], pools: Part[] = [], maps: Part[] = [];
  const rail = terminus ? 0x647593 : 0x337865;
  const ceiling = y + (terminus ? 3.5 : 3.6);
  for (const z of [-0.35, 0.1, 3.45]) trim.push([width, 0.12, 0.16, steel, 0, ceiling - 0.05, z]);
  for (let x = terminus ? -22 : -16; x <= width / 2 - 1; x += 4) {
    if (!x) continue;
    trim.push([2.78, 0.06, 0.4, 0x85909c, x, ceiling - 0.002, -2.5],
      [0.19, 0.15, 9.6, 0x8e99a6, x + 1.68, ceiling - 0.068, -0.8]);
    pools.push([4.8, 5.3, 1, terminus ? 0x729bd7 : 0x91baba, x, y + 0.005, -2.44, flat]);
  }
  for (let x = terminus ? -22 : -18; x < width / 2; x += terminus ? 8 : 6) {
    if (!x) continue;
    trim.push([0.92, 0.18, 0.92, steel, x, ceiling - 0.13, -3.2],
      [0.85, 0.1, 0.85, 0xa9b9bd, x, ceiling - 0.27, -3.2],
      [0.64, 0.08, 0.64, 0x98a8b4, x, y + 2.36, -3.2]);
    lamps.push([0.64, 0.045, 0.64, terminus ? 0x8aaccd : 0xb7e8d3, x, y + 2.02, -3.2]);
    // 墙面灯箱的线路色带和圆点，避开楼梯井
    if (Math.abs(x) > 3) {
      const px = x - Math.sign(x) * 2.04;
      trim.push([3.2, 0.89, 0.14, 0x8895ab, px, y + 1.42, -5.525],
        [3.24, 0.055, 0.21, steel, px, y + 1.87, -5.499]);
      maps.push([3.09, 0.79, 1, 0xffffff, px, y + 1.42, -5.45]);
      lamps.push([3.08, 0.022, 0.025, terminus ? 0x9bbad8 : 0xe3efda, px, y + 1.837, -5.421]);
      pools.push([4, 3.4, 1, terminus ? 0x8ab5dc : 0xb0d1b4, px, y + 1.55, -5.591]);
    }
  }
  // 玻璃安全门之间的固定导轨。开门处留足两扇门滑开的宽度。
  for (let i = 0; doors.length && i <= doors.length; i++) {
    const a = i ? doors[i - 1] + 0.8 : -18.7, b = i < doors.length ? doors[i] - 0.8 : 18.7;
    trim.push([b - a, 0.065, 0.12, 0x99aab7, (a + b) / 2, y + 1.39, 0.3],
      [b - a, 0.16, 0.13, steel, (a + b) / 2, y + 0.08, 0.3]);
    for (const x of [a, b]) trim.push([0.07, 1.36, 0.12, 0x92a1b4, x, y + 0.68, 0.3]);
  }
  // 封住顶板与隧道壁的接缝，普通站的尽端保留列车进站的开口。
  trim.push([width, 0.16, 1, 0x8895a7, 0, ceiling + 0.08, 4.48]);
  for (const s of [-1, 1]) {
    const x = width / 2, d = terminus ? 10.7 : 6;
    trim.push([0.2, 5, d, 0x8c98ad, s * (x + 0.08), y + 1.1, d / 2 - 5.65],
      [0.08, 0.24, d, rail, s * (x - 0.06), y + 2.18, d / 2 - 5.65],
      [0.08, 0.24, 6, rail, s * (x - 0.06), y + 0.12, -2.6]);
    for (const z of terminus ? [-4.95, -0.4, 4.38] : [-4.95, -0.4]) trim.push([0.2, 4.9, 0.21, steel, s * (x - 0.13), y + 1.1, z]);
    lamps.push([0.09, 0.12, 2.5, 0xb9d5f1, s * (x - 0.08), y + 3.18, -2.6]);
  }
  for (const h of [0.15, 0.5, 2.8]) trim.push([width, 0.14, 0.21, steel, 0, y + h, 4.72]);
  for (let x = -width / 2; x <= width / 2; x += 3.6) trim.push([0.2, 4.8, 0.23, 0x6b7487, x, y + 1.2, 4.68]);
  for (const x of terminus ? [0] : [-8, 8]) for (const side of [-1, 1]) {
    const top = y + (terminus ? 2.75 : 3.25);
    trim.push([0.06, ceiling - top, 0.06, steel, x + side, (ceiling + top) / 2, -3]);
  }
  batch(root, trim, box, metal); batch(root, lamps, box, lit);
  batch(root, maps, plane, routeMap(terminus)); spill(root, pools);
}

const strap = new THREE.TorusGeometry(0.5, 0.082, 5, 14);

/** 保持车门的原点及滑轨不动。车窗和门洞共用一个有进深的车厢，无需逐节加点光。 */
export function fitCar(root: THREE.Group, len: number, band: number, glass: THREE.Material) {
  const body: Part[] = [], cabin: Part[] = [], panes: Part[] = [], grips: Part[] = [];
  const paint = 0xe3e9ee, seat = band === 0x2f9e6e ? 0x528c84 : 0x6b80ac;
  const bay = len / 4 - 0.62;
  body.push([len, 0.15, 0.15, paint, 0, 2.495, 1.325],
    [len, 0.045, 0.026, band, 0, 2.545, 1.402]);
  cabin.push([len, 0.065, 2.64, 0xa48e88, 0, 0.4, 0], [len, 2.15, 0.1, 0xeacdae, 0, 1.5, -1.34],
    [len, 0.1, 2.64, 0xefcfab, 0, 2.53, 0], [len, 0.025, 0.21, 0xffedc3, 0, 2.47, 0.68],
    [len, 0.033, 0.033, 0xaa927e, 0, 2.36, 0.56]);
  for (const s of [-1, 1]) {
    const door = s * len / 4;
    body.push([0.1, 2.22, 2.66, paint, s * (len / 2 - 0.05), 1.41, 0],
      [1.24, 0.12, 0.16, 0x9ca6ae, door, 2.36, 1.326],
      [1.27, 0.08, 0.37, 0xe9be72, door, 0.36, 1.5]);
    // 对侧车门的胶条、玻璃和靠窗扶手
    cabin.push([1.2, 1.99, 0.045, 0xbfae9e, door, 1.42, -1.25],
      [0.025, 1.99, 0.02, 0x807177, door, 1.42, -1.22]);
    for (const k of [-1, 1]) {
      const x = door + k * (0.62 + bay / 2);
      cabin.push([0.39, 0.68, 0.03, 0x69616b, door + k * 0.3, 1.77, -1.216],
        [bay - 0.26, 0.72, 0.04, 0x665e69, x, 1.79, -1.262],
        [bay - 0.26, 0.09, 0.042, 0xb9998f, x, 2.08, -1.256],
        [bay - 0.11, 0.5, 0.13, seat, x, 1.14, -1.19],
        [bay - 0.11, 0.13, 0.56, seat, x, 0.86, -0.97],
        [bay - 0.19, 0.37, 0.48, 0x897676, x, 0.62, -1.01],
        [0.032, 2.05, 0.032, 0xffeac1, door + k * 0.69, 1.455, -0.63]);
      body.push([bay, 1.23, 0.14, paint, x, 0.915, 1.33],
        [bay, 0.22, 0.025, band, x, 1.05, 1.402],
        [bay - 0.2, 0.04, 0.165, steel, x, 1.55, 1.33]);
      panes.push([bay - 0.24, 0.86, 1, 0xffffff, x, 1.99, 1.36]);
      for (const hand of [-1, 1]) {
        body.push([0.13, 0.89, 0.14, paint, x + hand * (bay - 0.13) / 2, 1.975, 1.33]);
        cabin.push([0.029, 0.195, 0.029, 0x9b7966, x + hand * 0.29, 2.265, 0.56]);
        grips.push([0.14, 0.14, 0.14, 0xfff1cf, x + hand * 0.29, 2.097, 0.56]);
      }
    }
  }
  batch(root, body, box, metal); batch(root, cabin, box, lit);
  batch(root, panes, plane, glass); batch(root, grips, strap, lit);
}

type Shop = { kind: Parameters<typeof signTex>[2]; bg: string; side: 1 | -1; z: number };

/** 两侧橱窗有约半米进深，书封、唱片、陶杯、胶囊和灯罩在走动时形成视差。 */
export function fitShops(root: THREE.Group, shops: Shop[]) {
  const trim: Part[] = [], round: Part[] = [], goods: Part[] = [], bulbs: Part[] = [], pools: Part[] = [];
  const joinery: Part[] = [], lights: Part[] = [], glass: Part[] = [], handles: Part[] = [];
  const oak = 0xb67e56;
  // 磨砂侧窗后的吊灯。木格和玻璃各自独立，斜看时会有真实的进深。
  const screen = new THREE.MeshBasicMaterial({ map: paint(192, 320, c => {
    const g = c.createLinearGradient(0, 0, 0, 320);
    g.addColorStop(0, '#635161'); g.addColorStop(0.42, '#ffd998'); g.addColorStop(1, '#845547');
    c.fillStyle = g; c.fillRect(0, 0, 192, 320);
    c.fillStyle = '#462f41ac'; c.fillRect(94, 0, 4, 71);
    c.beginPath(); c.arc(96, 95, 28, Math.PI, 2 * Math.PI); c.fill();
    c.shadowColor = '#fff6ab'; c.shadowBlur = 25;
    c.fillStyle = '#fff1c7'; c.fillRect(72, 95, 48, 5);
    c.shadowBlur = 0;
    for (let x = 4; x < 192; x += 8) { c.fillStyle = '#6b41461c'; c.fillRect(x, 0, 2, 320); }
  }) });
  for (const { kind, bg, side, z } of shops) {
    const color = new THREE.Color(bg).getHex();
    const shade = new THREE.Color(bg).lerp(new THREE.Color(0x8c5344), 0.63).getHex();
    const shelves = kind === 'cup' || kind === 'fish' ? [0.8, 1.3] : [0.61, 1.06, 1.51];
    for (const h of shelves) {
      joinery.push([0.32, 0.057, 3.4, oak, side * 3.47, h, z]);
      bulbs.push([0.01, 0.012, 3.34, 0xffcc89, side * 3.31, h + 0.009, z]);
      for (let i = 0; i < 7; i++) {
        if ((kind === 'claw' || kind === 'panda') && (i + Math.floor(h * 8)) % 5 === 0) continue;
        const x = side * 3.44, at = z + (i - 3) * 0.44;
        const tint = [0xffe4bd, color, 0x88aca8, 0xd89776][(i + Math.round(h * 7)) % 4];
        if (kind === 'disc' || kind === 'note') {
          trim.push([0.08, 0.33, 0.33, tint, x, h + 0.2, at]);
          round.push([0.25, 0.035, 0.25, 0x37314a, x - side * 0.05, h + 0.2, at, 0, 0, Math.PI / 2],
            [0.09, 0.012, 0.09, 0xffcd80, x - side * 0.068, h + 0.2, at, 0, 0, Math.PI / 2]);
        } else if (kind === 'cup') {
          round.push([0.21, 0.18, 0.21, tint, x, h + 0.14, at], [0.17, 0.008, 0.17, 0x6a4233, x, h + 0.23, at],
            [0.29, 0.023, 0.29, 0xffe4bd, x, h + 0.04, at]);
          handles.push([0.13, 0.13, 0.13, tint, x, h + 0.14, at - side * 0.111, 0, flat]);
        } else if (kind === 'fish') {
          goods.push([0.2, 0.16, 0.28, 0xe39a53, x, h + 0.11, at],
            [0.08, 0.15, 0.08, 0xd48944, x, h + 0.11, at + 0.15],
            [0.024, 0.024, 0.024, 0x764334, x - side * 0.077, h + 0.137, at - 0.074]);
        } else {
          goods.push([0.25, 0.26, 0.26, tint, x, h + 0.16, at]);
          if (kind === 'panda' || kind === 'claw') {
            for (const s of [-1, 1]) goods.push([0.09, 0.09, 0.09, 0x504563, x, h + 0.25, at + s * 0.11],
              [0.044, 0.061, 0.052, 0x463750, x - side * 0.112, h + 0.17, at + s * 0.057, -s * 0.32]);
            goods.push([0.023, 0.022, 0.03, 0x53384a, x - side * 0.125, h + 0.141, at]);
          }
        }
      }
    }
    for (const dz of [-1.17, 0, 1.17]) {
      const x = side * 3.34;
      trim.push([0.022, 0.32, 0.022, steel, x, 2.45, z + dz]);
      round.push([0.32, 0.15, 0.32, color, x, 2.28, z + dz]);
      bulbs.push([0.24, 0.052, 0.24, 0xffe2b2, x, 2.196, z + dz]);
    }
    for (const s of [-1, 1]) {
      const at = z + s * 2.72;
      const lattice = s === (kind === 'note' || kind === 'fish' || kind === 'panda' || kind === 'disc' ? 1 : -1);
      const ry = side * flat;
      lights.push([1.43, 1.87, 1, lattice ? 0xffefe4 : 0xd5e2ff, side * 3.62, 1.72, at, 0, ry]);
      glass.push([1.42, 1.8, 1, 0xffffff, side * 3.52, 1.72, at, 0, ry]);
      trim.push([0.45, 0.42, 0.39, 0x6b6369, side * 3.46, 0.21, z + s * 3.72]);
      joinery.push([0.32, 4.46, 0.2, oak, side * 3.51, 2.24, z + s * 3.72],
        [0.12, 0.49, 1.44, shade, side * 3.55, 0.573, at],
        [0.81, 0.047, 0.047, oak, side * 3.17, 2.44, z + s * 1.81, 0, 0, -side * 0.41]);
      for (const h of [0.8, 2.65]) joinery.push([0.21, 0.085, 1.56, shade, side * 3.48, h, at]);
      for (const dz of [-0.74, 0, 0.74]) joinery.push([0.14, 2.29, 0.075, shade, side * 3.48, 1.5, at + dz]);
      for (const h of lattice ? [1.42, 2.08] : [2.22]) joinery.push([0.057, 0.044, 1.43, shade, side * 3.48, h, at]);
      if (lattice) for (const dz of [-0.36, 0.36]) joinery.push([0.055, 1.82, 0.04, shade, side * 3.48, 1.72, at + dz]);
      pools.push([2.8, 2.9, 1, 0xae7844, side * 3.32, 0.012, at, flat]);
    }
    trim.push([0.1, 0.82, 3.1, 0x604248, side * 3.56, 3.85, z], [0.05, 0.043, 3.8, shade, side * 2.81, 2.605, z]);
    bulbs.push([0.075, 0.045, 3.42, 0xffdfa1, side * 3.28, 2.55, z]);
    pools.push([4.2, 5.2, 1, 0xe4ad71, side * 2.9, 0.014, z, flat]);
  }
  // 入口两侧的格栅与低矮花槽
  for (const s of [-1, 1]) {
    trim.push([0.48, 0.44, 5.8, oak, 3.46 * s, 0.22, 18], [0.56, 0.08, 5.9, 0x755449, 3.42 * s, 0.48, 18]);
    for (let i = 0; i < 13; i++) {
      goods.push([0.55, 0.54 + 0.12 * Math.cos(i * 3), 0.62, i % 2 ? 0x72945b : 0x567b4a, 3.46 * s, 0.6, 15.35 + 0.44 * i]);
      trim.push([0.13, 4.7, 0.062, 0x734f40, 3.72 * s, 2.35, 15 + 0.5 * i]);
    }
    trim.push([0.48, 0.21, 7, 0x765149, s * 3.57, 4.51, 18]);
    bulbs.push([0.08, 0.045, 6.8, 0xffdfa1, s * 3.42, 4.39, 18]);
  }
  // 扭蛋机透明罩后的胶囊、金属旋钮与取物口
  for (let i = 0; i < 6; i++) for (let lv = 0; lv < 2; lv++) {
    const z = -7.5 + i * 0.6, y = 0.55 + lv * 0.95;
    trim.push([0.04, 0.31, 0.49, 0xf1ede2, 2.536, y - 0.244, z], [0.04, 0.11, 0.16, steel, 2.502, y - 0.3, z + 0.111],
      [0.08, 0.05, 0.15, 0x8b9dba, 2.425, y - 0.21, z - 0.105, 0.4]);
    round.push([0.17, 0.09, 0.17, 0x495065, 2.48, y - 0.21, z - 0.105, 0, 0, Math.PI / 2]);
    for (let j = 0; j < 5; j++) goods.push([0.087, 0.087, 0.087, [0xec8094, 0xffffed, 0x9dcff4, 0xfacf62][(j + i + lv) % 4],
      2.49, y + 0.065 + (j % 2) * 0.09, z + (j - 2) * 0.057]);
  }
  batch(root, trim); batch(root, round, cylinder); batch(root, goods, ball);
  batch(root, joinery, box, surface('wood', 0xffffff)); batch(root, handles, strap);
  batch(root, lights, plane, screen); batch(root, glass, plane, surface('glass', 0xe8ebff, null, 0.17));
  batch(root, bulbs, box, lit); spill(root, pools);
}

export function fitArcade(root: THREE.Group) {
  const trim: Part[] = [], bulbs: Part[] = [], disks: Part[] = [];
  const blue = 0x69e5ff, pink = 0xff83c0, cream = 0xffeaba, lilac = 0xc1a1ff;
  // 间接光沿墙角和吊顶延伸，入口到机台间不新增障碍。
  for (const s of [-1, 1]) {
    trim.push([14, 0.21, 0.12, steel, 0, 3.26, s * 4.9], [0.12, 0.21, 10, steel, s * 6.9, 3.26, 0]);
    bulbs.push([13.8, 0.035, 0.14, lilac, 0, 3.15, s * 4.89],
      [0.06, 0.045, 9.8, s > 0 ? blue : pink, s * 6.91, 0.22, 0],
      [0.15, 0.035, 10, lilac, s * 6.9, 3.15, 0]);
    for (let i = -2; i <= 2; i++) {
      trim.push([0.095, 2.7, 0.13, 0x7875a6, s * 6.94, 1.55, i * 2]);
    }
  }
  for (const x of [-4.5, 0, 4.5]) for (const z of [-2.5, 2.5]) trim.push([1.8, 0.055, 0.5, 0x928bcb, x, 3.39, z]);
  // 太鼓机的脚架、鼓箍、木质鼓棒与音箱
  trim.push([1.87, 0.22, 1.8, steel, -4.5, 0.13, -3.8], [1.61, 1.03, 0.1, 0x573960, -4.5, 1.75, -3.64]);
  for (const s of [-1, 1]) {
    const x = -4.5 + s * 0.45;
    trim.push([0.16, 0.68, 0.16, 0xdf8b48, x, 0.49, -3.25]);
    for (const y of [0.8, 1.125]) {
      disks.push([0.66, 0.058, 0.66, 0xf7d080, x, y, -3.25]);
      for (let i = -4; i <= 4; i++) {
        const a = i * 0.36;
        disks.push([0.031, 0.024, 0.031, 0x9b6149, x + 0.327 * Math.sin(a), y, -3.25 + 0.327 * Math.cos(a), -flat, 0, -a]);
      }
    }
    for (let i = -3; i <= 3; i++) {
      const a = i * 0.43;
      for (const sign of [-1, 1]) trim.push([0.018, 0.29, 0.022, 0xe5935e, x + 0.316 * Math.sin(a),
        0.962, -3.25 + 0.316 * Math.cos(a), 0, a, sign * 0.406]);
    }
    for (const dx of [-0.12, 0.12]) disks.push([0.028, 0.42, 0.028, 0xd99d5a, x + dx, 1.184, -3.24, flat, dx * 2]);
    disks.push([0.26, 0.05, 0.26, 0x77405a, x, 0.61, -3.59, flat]);
    bulbs.push([0.058, 1.83, 0.08, cream, -4.5 + 0.85 * s, 1.32, -3.564]);
  }
  // 音游机的扬声器、中控台和分段灯环
  for (const s of [-1, 1]) {
    const x = -1.6 + 0.37 * s;
    disks.push([0.36, 0.07, 0.36, steel, x, 0.42, -3.68, flat], [0.27, 0.08, 0.27, 0xc7c0e7, x, 0.42, -3.663, flat]);
    bulbs.push([0.05, 1.92, 0.045, s > 0 ? pink : blue, -1.6 + 0.6 * s, 1.1, -3.627]);
  }
  trim.push([1.24, 0.14, 0.31, 0x7a6b98, -1.6, 0.79, -3.64]);
  for (let i = -3; i <= 3; i++) {
    disks.push([0.129, 0.059, 0.129, i % 2 ? blue : pink, -1.6 + 0.153 * i, 0.889, -3.575]);
    bulbs.push([0.096, 0.024, 0.026, i % 2 ? blue : pink, -1.6 + 0.153 * i, 0.784, -3.479]);
  }
  for (let i = 0; i < 24; i++) {
    const a = Math.PI * i / 12;
    bulbs.push([0.074, 0.035, 0.02, [blue, cream, pink][Math.floor(i / 8)], -1.6 - 0.4 * Math.sin(a), 1.5 + 0.4 * Math.cos(a), -3.67, 0, 0, a]);
  }
  // 推币机的透明柜框、退币口与阶梯式灯箱
  trim.push([2.2, 0.37, 0.12, 0xd47b50, 2.2, 2.055, -2.047], [2.25, 0.26, 0.14, 0x725263, 2.2, 0.81, -2.034],
    [1.12, 0.3, 0.16, steel, 2.2, 0.32, -2.05], [1.03, 0.12, 0.24, 0xc59971, 2.2, 0.22, -2.01]);
  for (const s of [-1, 1]) {
    for (const z of [-2.09, -3.51]) trim.push([0.11, 0.87, 0.11, 0xe5af5a, 2.2 + s * 1.1, 1.41, z]);
    bulbs.push([0.045, 0.73, 0.045, cream, 2.2 + s * 1.1, 1.41, -2.024], [0.24, 0.045, 0.07, cream, 2.2 + s * 0.9, 0.8, -1.95]);
  }
  for (const i of [-3, -2, 2, 3]) bulbs.push([0.13, 0.13, 0.055, i % 2 ? cream : pink, 2.2 + i * 0.29, 2.05, -1.96, 0, 0, Math.PI / 4]);
  // 入场即能看到机柜侧面。沿玻璃下缘做金属压条，侧板压出奖章和散热格栅。
  for (const s of [-1, 1]) {
    const x = 2.2 + s * 1.2;
    trim.push([0.055, 0.09, 1.58, 0xb77144, x, 0.93, -2.8], [0.04, 0.23, 1.53, 0xd47b50, x, 2.06, -2.8],
      [0.025, 0.53, 1.2, 0xf6b349, x, 0.53, -2.8]);
    bulbs.push([0.038, 0.033, 1.38, cream, x + s * 0.02, 1.859, -2.8]);
    for (let i = -1; i <= 1; i++) {
      const z = -2.8 + i * 0.39;
      bulbs.push([0.03, 0.12, 0.12, i ? cream : pink, x + s * 0.03, 2.06, z, Math.PI / 4]);
      disks.push([0.31, 0.04, 0.31, 0xc87a42, x + s * 0.02, 0.53, z, 0, 0, Math.PI / 2],
        [0.25, 0.04, 0.25, 0xffde89, x + s * 0.035, 0.53, z, 0, 0, Math.PI / 2]);
      trim.push([0.02, 0.018, 0.84, 0x976044, x + s * 0.008, 0.17 + 0.038 * i, -2.8]);
    }
  }
  trim.push([1.35, 0.1, 0.11, 0xb76094, 5, 2.06, 2.25]);
  bulbs.push([1.73, 0.059, 0.07, cream, 5, 2.25, 2.29]);
  batch(root, trim); batch(root, bulbs, box, lit); batch(root, disks, cylinder, metal);
  spill(root, [[4.5, 3.8, 1, 0xeb509c, -4.4, 0.007, -2.9, flat], [4, 3.6, 1, 0xa086ff, -1.4, 0.007, -3.1, flat],
    [4.6, 4, 1, 0xe3a24f, 2.2, 0.007, -2.3, flat], [7, 5, 1, 0x759af1, -2.8, 0.007, 2.7, flat],
    [5, 4, 1, 0xe56ca9, 5.1, 0.007, 2.1, flat], [4, 3, 1, 0x7bc4f8, 5.8, 0.007, -3.9, flat],
    [10, 2.1, 1, 0xc450b1, -2.1, 2.73, -4.99], [8, 1.9, 1, 0x5faede, 2.65, 2.51, -4.988]]);
}

/** 从化妆间的暖灯过渡到舞台侧门的冷光，墙灯避开真实通路。 */
export function fitBackstage(root: THREE.Group) {
  const trim: Part[] = [], bulbs: Part[] = [], pools: Part[] = [];
  const brass = 0xca9160;
  for (const [s, z, length] of [[-1, 6, 14], [1, 10, 6], [1, 1.5, 3]]) {
    trim.push([0.06, 0.7, length, 0x79595b, 1.175 * s, 0.35, z],
      [0.09, 0.05, length, brass, 1.16 * s, 0.716, z],
      [0.21, 0.16, length, 0x9e7272, 1.1 * s, 2.69, z]);
    bulbs.push([0.05, 0.032, length, 0xffc689, s * 1.13, 0.18, z], [0.06, 0.032, length, 0xffce9c, s * 1.09, 2.61, z]);
  }
  for (let z = 2; z <= 12; z += 3) {
    trim.push([2.36, 0.08, 0.33, 0x987773, 0, 2.818, z]);
    pools.push([3.45, 4.3, 1, 0xffc786, 0, 0.006, z, flat], [3.2, 2.9, 1, 0xe19674, -1.18, 2.17, z, 0, Math.PI / 2]);
    if (z !== 5) pools.push([3.2, 2.9, 1, 0xe19674, 1.18, 2.17, z, 0, -Math.PI / 2]);
  }
  // 舞台侧门的灯缝、横推杆，化妆间门洞的木作
  // 封住门框后方与侧墙之间的豁口，避免在后台提前看见舞台的灯棒。
  trim.push([2.8, 2.9, 0.08, 0xa48b93, 0, 1.45, -1.04], [0.2, 2.9, 1, 0xa48b93, 1.3, 1.45, -0.5]);
  for (const s of [-1, 1]) {
    trim.push([0.11, 2.36, 0.1, 0x926478, s * 0.834, 1.18, -0.9], [0.24, 2.54, 0.14, 0xb78261, 1.3, 1.27, s < 0 ? 3.71 : 6.91]);
    bulbs.push([0.032, 2.27, 0.035, s > 0 ? 0xff87b4 : 0x74ddff, s * 0.772, 1.145, -0.875]);
    trim.push([4.86, 0.1, 0.12, brass, 3.8, 0.84, 6 + s * 2.25], [4.88, 0.12, 0.24, 0xab7d6a, 3.8, 2.64, 6 + s * 2.18]);
    bulbs.push([4.76, 0.036, 0.13, 0xffdaa1, 3.8, 2.565, 6 + s * 2.14]);
    for (const x of [2.5, 4.3]) {
      trim.push([1.15, 0.85, 0.08, 0xd9b794, x, 1.7, 6 + s * 2.21]);
      const tex = signTex(s === 1 ? '#704660' : '#415171', '#fff2cd', x === 2.5 ? 'disc' : 'note');
      root.add(panel(1.05, 0.75, toon(0xffffff, tex), x, 1.7, 6 + s * 2.159, s > 0 ? Math.PI : 0));
    }
  }
  // 走廊开口从 z=3 开始，化妆间地板从 z=3.7 才开始，封掉两者之间的空隙。
  trim.push([.2, 2.9, .7, 0xa48b93, 1.3, 1.45, 3.35], [.2, .32, 3.3, 0xa48b93, 1.3, 2.74, 5.35],
    [1.46, .1, .1, 0xbdb4af, 0, 1, -.84], [.24, .17, 3.4, 0xad7c60, 1.3, 2.54, 5.35]);
  root.add(panel(0.62, 0.42, new THREE.MeshBasicMaterial({ map: signTex('#5d415f', '#fff1cf', 'note') }), 0, 1.7, -0.88));
  // 梳妆台抽屉、镜前灯和调音台推子
  for (let i = 0; i < 3; i++) {
    trim.push([0.034, 0.22, 2.26, 0xc7a181, 5.79, 0.165 + i * 0.246, 6],
      [0.05, 0.036, 0.39, 0x86605a, 5.75, 0.165 + i * 0.246, 6]);
  }
  for (let i = 0; i < 12; i++) {
    const x = 4 + i * 0.11;
    trim.push([0.026, 0.02, 0.27, 0x8883a1, x, 0.912, 4.32, -0.2],
      [0.074, 0.025, 0.06, 0xe5dace, x, 0.927 + i % 4 * 0.01, 4.25 + i % 4 * 0.049, -0.2]);
  }
  pools.push([4.3, 3.8, 1, 0xebac79, 4.9, 0.006, 6, flat],
    [4.4, 3.5, 1, 0xfc9e72, 6.284, 1.45, 6, 0, -Math.PI / 2],
    [2.2, 2.1, 1, 0x957aff, 0, 0.008, -0.51, flat]);
  // 舞台灯桥、地脚灯和侧幕。保持原舞台聚光灯与观众灯棒的动画。
  for (const side of [-1, 1]) {
    for (let i = 0; i < 8; i++) trim.push([0.19, 5, 0.5, i % 2 ? 0x864361 : 0x502d50, side * (5.1 + 0.09 * (i % 2)), 2.5, -4.42 - i]);
    bulbs.push([0.06, 0.06, 7.8, side > 0 ? 0xff7dbc : 0x78caff, side * 4.97, 0.16, -8]);
  }
  for (let i = -4; i <= 4; i++) bulbs.push([0.57, 0.05, 0.04, 0xffcf88, i * 1.13, 0.035, -11.88]);
  batch(root, trim); batch(root, bulbs, box, lit); spill(root, pools);
}
