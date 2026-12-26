import * as THREE from 'three';
import { surface } from '../surface';
import { inWind } from '../wind';
import { DOORS } from './placesFar';
import { batch, type Part } from './placeDetails';
import { paint, groundShadows, streetSurface, ticketStar } from './kit';

// 每处只按材质组批。以下坐标沿用原场景局部坐标，全部装饰不进碰撞。
const metal = surface('metal', 0xffffff);
const light = new THREE.MeshBasicMaterial();
const leaf = new THREE.SphereGeometry(.5, 9, 6);
const pine = 0x327467, pewter = 0x77899a, milk = 0xf6ebd2, sky = 0x78dfd5;
const flat = -Math.PI / 2;

function warmSpots(root: THREE.Group, parts: Part[]) {
  const map = paint(96, 96, c => {
    const g = c.createRadialGradient(48, 48, 0, 48, 48, 48);
    g.addColorStop(0, '#fff'); g.addColorStop(.5, '#ffffff50'); g.addColorStop(1, '#ffffff00');
    c.fillStyle = g; c.fillRect(0, 0, 96, 96);
  });
  batch(root, parts, new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial({
    map, transparent: true, depthWrite: false, opacity: .24, blending: THREE.AdditiveBlending,
  }));
}

/** 只从公园外的横街和店外车道驶过，不进入可走区和现有公交线路。 */
function passingVan(root: THREE.Group, shop: boolean) {
  const car = new THREE.Group(); root.add(car);
  const body = shop ? 0x549e9c : 0xd57559;
  const trim: Part[] = [[2.79, .55, 1.21, body, 0, .59, 0],
    [2.44, .62, 1.12, 0x495974, -.104, 1.135, 0],
    [2.51, .086, 1.204, 0xffefd5, -.124, 1.464, 0],
    [.085, .621, 1.119, 0x536784, 1.153, 1.153, 0, 0, 0, .23],
    [2.91, .12, 1.236, pewter, 0, .365, 0]];
  const lamps: Part[] = [], wheels: Part[] = [];
  for (const s of [-1, 1]) {
    trim.push([2.78, .051, .017, milk, 0, .793, s * .609],
      [.181, .053, .041, pewter, .258, .747, s * .618],
      [.067, .622, .04, body, 1.135, 1.131, .563 * s, 0, 0, .23],
      [.114, .106, .159, body, 1.127, .928, s * .638]);
    for (const x of [-1.307, -.62, .161]) trim.push([.072, .594, .048, milk, x, 1.129, s * .55]);
    lamps.push([.032, .134, .22, 0xffedbe, 1.4, .612, .425 * s],
      [.038, .18, .131, 0xf57761, -1.4, .589, .5 * s]);
    for (const x of [-.91, .94]) wheels.push([.542, .155, .542, 0x3a384d, x, .271, .567 * s, flat],
      [.328, .026, .328, 0xb2bfcd, x, .271, .647 * s, flat]);
  }
  batch(car, trim, undefined, metal);
  batch(car, wheels, new THREE.CylinderGeometry(.5, .5, 1, 14));
  batch(car, lamps, undefined, light);
  groundShadows(car, 0, [[0, 0, 2.71, 1.22]]);
  car.position.set(0, shop ? .023 : -.024, shop ? 6.51 : 22.98);
  // 错开两次过街，避免在画面内折返。
  const end = shop ? 14 : 23;
  return (t: number) => {
    const x = (t * (shop ? 3.15 : 5.72) + end) % (end * 4) - end;
    car.visible = x < end;
    car.position.x = x;
  };
}

function residential(root: THREE.Group) {
  const trim: Part[] = [], plants: Part[] = [], lamps: Part[] = [], laundry: Part[] = [], wash: Part[] = [];
  // town.glb 西侧外廊的墙面 x=-6.17，栏杆 x=-5.09；每户进深一致，盆栽和晾晒不同。
  for (let i = 0; i < 4; i++) {
    const z = -.275 + 3.5 * i;
    trim.push([.28, .064, 1.14, 0xb6ae9a, -6.043, 1.191, z],
      [.31, .055, 1.22, 0xb4a49e, -6.028, 2.108, z, 0, 0, -.117]);
    trim.push([.179, .096, .255, pewter, -6.087, 2.393, z + 1.083]);
    lamps.push([.022, .057, .226, 0xffdda4, -5.989, 2.391, z + 1.083]);
    wash.push([1.86, 2.3, 1, 0xffbe79, -6.164, 2.26, z + 1.083, 0, -flat]);
    if (i !== 2) {
      trim.push([.195, .124, .771, 0xa96a51, -6.041, 1.281, z]);
      for (let k = -3; k <= 3; k++) plants.push([.181, .142 + .073 * Math.sin(k * 4 + i), .193,
        k % 2 ? 0x77965b : 0x507a50, -6.021, 1.376, z + k * .105]);
    }
    if (i !== 1) {
      for (const s of [-1, 1]) {
        const at = z + .61 + s * .348;
        laundry.push([.612, s < 0 ? .754 : .63, 1, [0xc3e5e3, 0xf5d19a, milk, 0xc49084][(i + s + 1) % 4],
          -5.034, s < 0 ? 4.033 : 4.095, at, 0, -flat]);
        for (const k of [-.235, .235]) trim.push([.106, .078, .033, 0xe0b572, -5.063, 4.4, at + k]);
      }
    }
  }
  // 对街挑檐承接落地玻璃；上层窄花架和雨水管落在窗侧的实墙上。
  trim.push([.762, .089, 2.942, 0x748d91, 7.496, 2.586, 4.14, 0, 0, .13],
    [.054, 3.992, .066, pewter, 7.784, 2.113, 5.782]);
  for (const z of [5.956, 8.886]) {
    trim.push([.334, .085, 1.669, 0xbaa591, 7.312, 4.551, z],
      [.251, .126, 1.417, 0x916051, 7.344, 4.635, z]);
    for (let j = -4; j <= 4; j++) plants.push([.32, .23 + .071 * Math.cos(j * 4), .28, j % 2 ? 0x859f61 : 0x577a4d,
      7.29, 4.724, z + j * .15]);
  }
  // 站口对面三跨玻璃的横梁和百叶遮阳，各层保留原模型的窗格。
  for (const [x, w] of [[13.05, 3.99], [16.65, 2.78], [18.803, 1.381]]) {
    trim.push([w, .126, 1.16, 0x5d747c, x, 2.821, -21.176],
      [w, .082, .726, 0xb8aba0, x, 4.566, -21.397]);
    lamps.push([w * .81, .033, .063, 0xffdfb2, x, 2.749, -20.928]);
    for (let i = 0; i < 3; i++) trim.push([w, .055, .153, pewter, x, 4.657 + i * .116, -21.508, -.242]);
  }
  // 西南侧排水管与检修百叶。地铁雨棚本体在 (16.2, -17.2)，两边导向条夹住原车站图标。
  for (const x of [17.41, 19.44]) trim.push([.092, 2, .084, 0x99857d, x, 4.04, -11.883]);
  for (let i = 0; i < 5; i++) trim.push([1.22, .065, .166, 0xcfb49c, 18.44, 4.218 + i * .104, -11.934, .22]);
  for (const s of [-1, 1]) {
    trim.push([2.75, .092, .178, 0xe5e2cc, 16.2, 2.484, -17.2 + s * 1.492]);
    lamps.push([.027, .036, .742, sky, 14.772, 2.29, -17.2 + s * .866],
      [2.533, .034, .062, 0xfff3c8, 16.21, 2.43, -17.2 + s * 1.483]);
  }
  batch(root, trim, undefined, metal).castShadow = true;
  batch(root, lamps, undefined, light);
  inWind(batch(root, plants, leaf), 'leaves');
  const cloth = new THREE.PlaneGeometry(1, 1, 14, 4);
  const pos = cloth.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setZ(i, .019 * Math.sin(pos.getX(i) * 21) + .031 * (.5 - pos.getY(i)));
  cloth.computeVertexNormals();
  const towel = surface('fabric', 0xffffff);
  towel.side = THREE.DoubleSide;
  inWind(batch(root, laundry, cloth, towel), 'curtain');
  warmSpots(root, wash);
  return passingVan(root, false);
}

/** 购票方向与售票机共用一枚无字票面，进站只保留原有的列车标。 */
function station(root: THREE.Group) {
  const trim: Part[] = [], lamps: Part[] = [], wash: Part[] = [], screens: Part[] = [];
  const ticket = paint(256, 160, c => {
    c.fillStyle = '#253450'; c.fillRect(0, 0, 256, 160);
    c.translate(128, 80); c.rotate(-.15);
    c.fillStyle = '#67e7e4'; c.fillRect(-93, -42, 180, 98);
    c.fillStyle = '#fff4dc'; c.fillRect(-85, -52, 180, 98);
    c.fillStyle = '#ec3651'; c.fillRect(44, -52, 51, 98);
    c.fillStyle = '#253450';
    for (const x of [-85, 95]) { c.beginPath(); c.arc(x, -3, 12, 0, Math.PI * 2); c.fill(); }
    for (let y = -48; y < 46; y += 17) c.fillRect(32, y, 5, 8);
    ticketStar(c, -22, -3, 39);
  });
  // 暖光出口、售票机冷光，各自落在墙面与实体边框上。
  trim.push([2.08, .716, .128, 0x344967, 1.326, 2.165, -13.89],
    [4.57, .075, .186, pewter, 5.5, 2.927, -13.9], [4.57, .054, .077, pewter, 5.5, 1.883, -13.94],
    [3.15, .067, .61, 0x655c57, 5.5, 1.831, -13.675]);
  lamps.push([.649, .078, .018, milk, 1.739, 2.165, -13.808],
    [4.34, .024, .058, 0xbef2fb, 5.5, 2.884, -13.84]);
  screens.push([.986, .616, 1, 0xffffff, .857, 2.165, -13.82]);
  wash.push([5.9, 1.6, 1, 0x8bccff, 5.5, 2.824, -13.995], [4.7, 3.35, 1, 0xffda98, -6, 2.169, -13.995]);
  for (const x of [4.5, 5.5, 6.5]) {
    trim.push([.78, .068, .136, pewter, x, .895, -13.254, .15],
      [.584, .056, .117, 0x64788e, x, .563, -13.21],
      [.796, .141, .053, pine, x, 1.623, -13.286],
      [.895, .09, .041, 0x516177, x, .069, -13.283]);
    for (const s of [-1, 1]) {
      trim.push([.641, .021, .044, 0x486184, x, 1.15 + s * .235, -13.286],
        [.024, .45, .044, 0x486184, x + s * .31, 1.15, -13.286]);
      for (let j = -1; j <= 1; j++) trim.push([.051, .059, .068, j === 1 ? 0xf1bf61 : pewter, x + s * .371, 1.144 + j * .086, -13.29]);
    }
    lamps.push([.191, .074, .025, sky, x, 1.623, -13.244]);
    screens.push([.6, .446, 1, 0xffffff, x, 1.15, -13.28]);
  }
  batch(root, screens, new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial({ map: ticket }));
  for (let i = 0; i < 6; i++) trim.push([2.59, .017, .07, i ? pewter : 0xedb245, -6, (i + 1) * .2, -11.02 - i * .45]);
  for (let i = 0; i < 10; i++) trim.push([3.99, .017, .072, i ? pewter : 0xedb245, 0, -.2 * i, -5.44 + i * .42]);
  // 原有的侧栏后装雾面屏；楼梯井的灯槽和线脚沿墙回折，避开下方列车视线。
  const panels: Part[] = [];
  for (const [x, w] of [[-5.35, 5.5], [5.8, 4.6]]) {
    panels.push([w - .2, .865, .018, 0xaddad7, x, .576, -8]);
    lamps.push([w - .237, .022, .039, sky, x, .985, -8.054]);
  }
  batch(root, panels, undefined, surface('glass', 0xffffff, null, .27));
  for (const s of [-1, 1]) {
    lamps.push([.296, .078, .016, milk, 2.007, 2.165 + s * .089, -13.798, 0, 0, -s * .784]);
    trim.push([5.762, .076, .157, pewter, 5.1 * s, 3.486, -6.02],
      [5.707, .068, .13, 0x7a9399, 5.1 * s, 1.72, -6.022]);
    lamps.push([4.913, .034, .041, 0xffe3c2, 5.1 * s, 3.434, -6.074]);
    wash.push([5.66, 1.556, 1, 0xffd3a2, 5.1 * s, 3.22, -6.003, 0, Math.PI]);
    trim.push([.094, 2.25, .125, pewter, -6 + s * 1.238, 2.241, -13.917],
      [.154, 2.034, .187, 0x7f9a9d, s * 2.166, 2.739, -5.875],
      [.083, .223, 4.412, pine, s * 2.079, 2.16, -3.677],
      [.252, .134, 4.55, pewter, s * 1.975, 3.684, -3.721]);
    lamps.push([.091, .041, 4.244, 0xceedff, s * 1.919, 3.601, -3.723],
      [.032, 1.867, .041, sky, s * 2.127, 2.709, -5.98]);
    wash.push([4.49, 2.05, 1, 0xa7e1e3, 2.09 * s, 2.79, -3.73, 0, flat * s]);
  }
  trim.push([4.15, .222, .071, pine, 0, 2.16, -1.481],
    [4.196, .123, .192, 0x687487, 0, 1.786, -1.49]);
  lamps.push([3.918, .038, .066, 0xffdeb3, 0, 1.857, -1.557]);
  // 站台门上方的导光条与候车点一一对应，不依赖列车的位置或开关门事件。
  for (const x of DOORS) {
    trim.push([1.962, .116, .299, 0x607388, x, 1.351, -.297]);
    lamps.push([1.75, .036, .165, 0xa3e1df, x, 1.284, -.321]);
    wash.push([3.24, 2.4, 1, 0x86dfd7, x, -1.992, -1.041, flat]);
  }
  batch(root, trim, undefined, metal);
  batch(root, lamps, undefined, light);
  warmSpots(root, wash);
}

function convenience(root: THREE.Group) {
  const trim: Part[] = [], lamps: Part[] = [], wash: Part[] = [], food: Part[] = [], blinds: Part[] = [];
  // 路灯和猫在前景，远侧留人行道，在既有雨棚下面分别做暖帘、灯眉与窄格栅。
  batch(root, [[20, 1.37, 1, 0xffffff, 0, .023, 6.51, flat]], new THREE.PlaneGeometry(), streetSurface('asphalt', [4, 1]));
  trim.push([20, .079, .13, 0xaba4a4, 0, .054, 7.231]);
  for (let i = -2; i <= 2; i++) {
    const x = i * 3.5;
    const color = [pine, 0xbc785e, 0x6a7396, 0x9c5c59, 0x638678][i + 2];
    trim.push([.18, 3.19, .25, 0x70647a, x - 1.664, 1.617, 8.37],
      [3.345, .14, .094, color, x, 2.197, 7.84]);
    if (i % 2) {
      for (let j = -2; j <= 2; j++) blinds.push([.519, .496, 1, color, x + j * .541, 1.896, 7.911, 0, Math.PI]);
      trim.push([3.49, 1.785, .37, 0xb7a5aa, x, 4.19, 8.713]);
      for (const s of [-1, 1]) {
        trim.push([1.15, .91, .044, 0x515164, x + s * .71, 4.17, 8.497]);
        lamps.push([1.032, .802, .018, s * i > 0 ? 0xeeb776 : 0x677594, x + s * .71, 4.17, 8.461]);
      }
    } else for (let j = 0; j < 7; j++) trim.push([.092, 1.667, .098, 0x976953, x + .376 + j * .164, 1.322, 8.274]);
    lamps.push([2.67, .032, .054, i % 2 ? 0xffe4bc : 0x9ce5ea, x, 2.137, 8.048]);
    wash.push([3.36, 2.72, 1, 0xffcb8b, x, 1.658, 8.394, 0, Math.PI], [3.8, 2.06, 1, 0xffcf93, x, .028, 7.842, flat]);
  }
  inWind(batch(root, blinds, new THREE.PlaneGeometry(1, 1, 6, 4), surface('fabric', 0xffffff)), 'curtain');
  // 自动门轨道与柜台后灯槽。窄色带接续原有货架端板，视线高度留空。
  trim.push([2.761, .171, .185, pewter, -.3, 2.607, 3.449],
    [.039, .178, 4.72, pine, 4.475, 2.412, .585],
    [.033, .044, 4.72, 0xeabb62, 4.475, 2.254, .585],
    [.343, .114, 4.779, 0xe4e1cd, 4.334, 2.562, .585]);
  lamps.push([2.522, .021, .051, sky, -.3, 2.535, 3.353], [.076, .022, 4.59, 0xffe5c2, 4.237, 2.494, .585]);
  wash.push([4.756, 2.431, 1, 0xffca8a, 4.49, 1.868, .585, 0, flat]);
  // 橙色防撞边保留在外面，高机位能看见货架顶部的浅色搁板与灯管。
  for (const z of [-1.2, .6]) {
    trim.push([4.169, .018, .612, 0xdbd9ca, -.8, 1.613, z]);
    for (const s of [-1, 1]) {
      lamps.push([4.066, .018, .03, 0xffe8ca, -.8, 1.54, z + .332 * s]);
      trim.push([4.047, .016, .034, 0xb0a7a2, -.8, 1.625, z + .226 * s]);
    }
  }
  // 原热食灯箱作为背光；沿玻璃前缘做两层托盘和炸物。
  for (const z of [1.603, 2.097]) trim.push([.135, .405, .026, pewter, 3.035, 1.3, z]);
  for (let row = 0; row < 3; row++) {
    const y = 1.119 + row * .181;
    trim.push([.132, .019, .5, 0x9d8574, 3.035, y, 1.85]);
    if (row < 2) for (let j = -1; j <= 1; j++) food.push([.098, .091, .138, row ? 0xedaa58 : 0xe68342, 3.025, y + .051, 1.85 + j * .15]);
  }
  batch(root, [[.006, .366, .482, 0xffffff, 2.964, 1.3, 1.85]], undefined, surface('glass', 0xffdb9c, null, .25));
  batch(root, food, leaf);
  // 卧式冰柜的双片推拉盖、散热口及门边防撞条。
  for (const s of [-1, 1]) {
    trim.push([1.771, .081, .046, pewter, -3.3, .884, 2 + s * .365],
      [.051, .079, .74, pewter, -3.3 + s * .858, .884, 2],
      [.058, .028, .707, 0xd1d8db, -3.3 + s * .034, .926, 2],
      [.038, .037, .231, pine, -3.3 + s * .068, .954, 2]);
  }
  trim.push([1.748, .095, .023, 0x409b9a, -3.3, .678, 1.594], [.021, .095, .74, 0x409b9a, -2.397, .678, 2]);
  for (let j = 0; j < 6; j++) trim.push([.024, .034, .54, 0x818b9a, -2.396, .133 + j * .048, 2]);
  batch(root, trim, undefined, metal);
  batch(root, lamps, undefined, light);
  warmSpots(root, wash);
  return passingVan(root, true);
}

export function buildCityLife(id: 'street' | 'subway' | 'konbini', root: THREE.Group) {
  if (id === 'street') return residential(root);
  if (id === 'konbini') return convenience(root);
  station(root);
}
