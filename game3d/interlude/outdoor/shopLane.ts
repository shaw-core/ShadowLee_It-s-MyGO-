// 商店街的装饰只参与绘制。以店铺中心为基准，向街心伸出的方向是 -side。
import * as THREE from 'three';
import { batch, type Part } from './placeDetails';
import { M, paint, panel, decal, groundShadows, ticketStar } from './kit';
import { surface } from '../surface';
import { pedestrian } from './pedestrians';
import { outdoor } from './state';
import { breeze } from '../wind';

const half = Math.PI * .5;
const plum = 0x45384e, brass = 0xe7aa55, pale = 0xffe5b6, teal = 0x41747b;
const box = new THREE.BoxGeometry();
const disc = new THREE.CylinderGeometry(.5, .5, 1, 20);
const white = new THREE.MeshBasicMaterial();

// 从橱窗向对面店铺的立面投射视线。只在薄薄的玻璃层取样，商品仍能透过玻璃看清。
export function displayGlass(colors: string[]) {
  const row = paint(1024, 256, c => {
    c.fillStyle = '#5b4c69'; c.fillRect(0, 0, 1024, 256);
    for (let i = 0; i < 4; ++i) {
      const x = 256 * i;
      c.fillStyle = '#efa873'; c.fillRect(x + 52, 124, 152, 112);
      c.fillStyle = '#ffedbc'; c.fillRect(x + 57, 78, 142, 25);
      c.fillStyle = colors[i]; c.fillRect(x + 42, 113, 172, 25);
      c.fillStyle = '#fceada';
      for (let j = 0; j < 7; j++) c.fillRect(x + 45 + 24 * j, 113, 10, 25);
      c.fillStyle = '#615067';
      for (let j = 0; j < 5; j++) c.fillRect(x + 53 + 37 * j, 138, 5, 98);
      c.fillStyle = '#fff0aa'; c.beginPath(); c.arc(x + 233, 92, 9, 0, 2 * Math.PI); c.fill();
    }
  });
  const glass = new THREE.MeshBasicMaterial({ map: row, transparent: true, depthWrite: false });
  glass.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 shopView;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      shopView = (modelMatrix * vec4(position, 1.)).xyz - cameraPosition;
    `);
    shader.fragmentShader = 'varying vec3 shopView;\n' + shader.fragmentShader.replace('#include <map_fragment>', `
      vec3 view = normalize(shopView);
      vec2 front = shopView.zy + cameraPosition.zy + view.zy * (6.5 / max(.05, abs(view.x)));
      vec2 at = (front + vec2(18., 0.)) / vec2(32., 6.5);
      vec3 copy = texture2D(map, clamp(at, .005, .995)).rgb;
      float edge = 1. - abs(view.x);
      float streak = smoothstep(.86, .98, sin(6.1 * vMapUv.x + 2.2 * vMapUv.y + view.z * 3.));
      diffuseColor = vec4(mix(copy, vec3(.74,.85,1.), .27 + .47 * streak), .085 + .17 * edge + .05 * streak);
    `);
  };
  return glass;
}

// 当地砖穿过拱廊梁架的影子，保留露出的砖缝。雨天收起直射光。
function roofLight(root: THREE.Group) {
  const shafts = paint(512, 1024, c => {
    for (const row of [0, 1]) {
      c.save(); c.translate(0, 512 * row); c.transform(1, -.38, 0, 1, 202, 0);
      const glow = c.createLinearGradient(0, 0, 512, 0);
      glow.addColorStop(0, '#ffcd6600'); glow.addColorStop(.42, '#ffcf81a8');
      glow.addColorStop(.76, '#ffebad8f'); glow.addColorStop(1, '#ffb45500');
      c.fillStyle = glow;
      for (const x of [17, 138, 260, 382]) c.fillRect(x, 36, 109, 274);
      c.restore();
    }
  });
  shafts.wrapT = THREE.RepeatWrapping; shafts.repeat.y = 4;
  const mat = new THREE.MeshBasicMaterial({ map: shafts, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false });
  root.add(decal(6.8, 38, mat, 0, .017, -1));
  return mat;
}

function sleeveArt() {
  const ink = paint(768, 256, c => {
    for (let i = 0; i < 3; i++) {
      c.save(); c.translate(256 * i, 0);
      c.fillStyle = ['#673656', '#285e71', '#d85b51'][i]; c.fillRect(0, 0, 256, 256);
      c.fillStyle = '#ffdda1'; c.beginPath(); c.arc(145, 109, 75, 0, Math.PI * 2); c.fill();
      c.fillStyle = ['#ed6465', '#82d3c1', '#692f56'][i];
      c.beginPath(); c.moveTo(0, 155); c.lineTo(87, 77 + i * 27); c.lineTo(180, 164);
      c.lineTo(257, 122); c.lineTo(257, 256); c.lineTo(0, 256); c.fill();
      c.fillStyle = '#302e56'; c.fillRect(0, 174, 256, 82);
      for (let j = 1; j < 12; j++) {
        const x = j * 20;
        c.fillStyle = '#302e56'; c.fillRect(x, 140 + 32 * Math.sin(j * 4 + i), 18, 75);
        c.fillStyle = '#ffa659'; c.fillRect(x + 4, 169 + 17 * Math.cos(j - i), 6, 5);
      }
      c.fillStyle = '#fff8e5'; ticketStar(c, 42, 45, 21);
      c.strokeStyle = '#ffe0aa'; c.lineWidth = 6; c.strokeRect(7, 7, 242, 242); c.restore();
    }
  });
  return new THREE.MeshBasicMaterial({ map: ink });
}

// 箱中每张封套朝向顾客，依次向后斜靠。在橱窗上方挂一张会转动的唱片。
function vinyl(root: THREE.Group, wood: Part[], trim: Part[]) {
  const sleeves = sleeveArt();
  for (let i = 0; i < 3; i++) {
    const z = -7 + i * .7;
    for (const dz of [-.27, .27]) wood.push([.6, .08, .046, 0x724332, -2.8, .51, z + dz]);
    for (const h of [.15, .37]) wood.push([.025, .035, .58, 0x865738, -2.49, h, z]);
    trim.push([.03, .05, .13, brass, -2.47, .335, z]);
    const geo = new THREE.PlaneGeometry(.48, .48);
    const uv = geo.attributes.uv;
    for (let k = 0; k < uv.count; ++k) uv.setX(k, (i + uv.getX(k)) / 3);
    const front = M(geo, sleeves, -2.57, .655, z, false, false);
    front.rotation.set(-.12, half, 0, 'YXZ');
    root.add(front);
    for (let j = 0; j < 6; ++j)
      trim.push([.04, .34, .47, [plum, pale, teal, 0xaf5f61][(i + j) % 4], -2.64 - j * .067, .61 + j * .023, z, 0, 0, .12]);
  }
  const label = paint(256, 256, c => {
    c.fillStyle = '#2a2643'; c.fillRect(0, 0, 256, 256);
    c.strokeStyle = '#7c6882'; c.lineWidth = 1.5;
    for (let r = 54; r < 124; r += 6) { c.beginPath(); c.arc(128, 128, r, 0, Math.PI * 2); c.stroke(); }
    c.fillStyle = '#f25b59'; c.beginPath(); c.arc(128, 128, 46, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ffe7ac'; ticketStar(c, 142, 117, 19); ticketStar(c, 108, 145, 9);
  });
  const record = M(new THREE.CircleGeometry(.42, 48), new THREE.MeshBasicMaterial({ map: label, side: THREE.DoubleSide }), -2.68, 2.93, -4.01, false, false);
  root.add(record);
  trim.push([1.03, .08, .074, plum, -3.04, 3.48, -4.01], [.035, .2, .036, brass, -2.68, 3.4, -4.01]);
  return record;
}

// 立面以错开的楼上窗格、雨篷和路灯形成近中远层次。投影和装饰不改变通行范围。
export function shopLane(root: THREE.Group) {
  const wood: Part[] = [], steel: Part[] = [], lights: Part[] = [], round: Part[] = [], foliage: Part[] = [];
  const glassLight = roofLight(root);
  const record = vinyl(root, wood, steel);
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < 4; ++i) {
      const z = i * 8 - 14;
      const color = (i + side) % 2 ? teal : plum;
      // 上层错落的出挑窗台和阳台，有花箱的开间只设一道短栏杆。
      wood.push([.51, .145, 7.68, color, side * 3.34, 4.72, z],
        [.38, .12, 7.7, 0x7c5452, side * 3.4, 5.99, z]);
      steel.push([.12, .16, 7.6, brass, side * 3.1, 4.68, z]);
      for (let k = -3; k <= 3; k++) {
        wood.push([.09, 1.25, .093, color, side * 3.46, 5.36, z + k * 1.085]);
      }
      for (const s of [-1, 1]) {
        const at = z + 2.4 * s;
        if ((s + side) / 2 + (i % 2) === 0) {
          wood.push([.33, .21, 1.97, 0x885442, side * 3.22, 4.85, at]);
          for (let j = -5; j < 6; j++) {
            foliage.push([.48, .3 + .08 * Math.cos(j * 5), .42, j % 2 ? 0x809b48 : 0x447151, side * 3.22, 5.02, at + .166 * j, .4 * j, .24 * j]);
            if (j % 3 === 1) foliage.push([.2, .37, .19, 0x668f4e, side * 3, 4.82, at + .166 * j]);
          }
        } else {
          steel.push([.06, .066, 2.22, color, side * 3.11, 5.23, at]);
          for (let j = -5; j <= 5; ++j) steel.push([.035, .5, .039, color, side * 3.11, 5, at + j * .21]);
        }
      }
      // 垂直于立面的灯箱，入口处优先读到各店不同的图记。
      const at = z + 2.58, x = side * 2.88;
      steel.push([1.12, .068, .07, brass, x, 3.91, at], [.08, .42, .08, plum, x + side * .37, 3.74, at]);
      round.push([.76, .13, .76, plum, x, 3.34, at, half], [.69, .148, .69, brass, x, 3.34, at, half]);
      const tint = [0xd75863, 0x494969, 0x4a7c6e, 0x446b93][(i + (side > 0 ? 1 : 0)) % 4];
      round.push([.61, .155, .61, tint, x, 3.34, at, half]);
      if (side < 0 && i === 1) {
        // 唱片与金色圆心。
        round.push([.45, .16, .45, plum, x, 3.34, at, half], [.17, .169, .17, brass, x, 3.34, at, half]);
      } else if (side < 0 && i === 2) {
        lights.push([.28, .19, .165, pale, x, 3.31, at], [.34, .032, .165, pale, x, 3.18, at],
          [.048, .084, .165, pale, x + .17, 3.32, at], [.03, .1, .165, pale, x, 3.48, at, 0, 0, -.32]);
      } else if (side > 0 && i === 2) {
        round.push([.32, .165, .32, pale, x, 3.31, at, half]);
        for (const d of [-1, 1]) round.push([.145, .17, .145, plum, x + .123 * d, 3.44, at, half],
          [.072, .18, .073, plum, x + .067 * d, 3.31, at, half]);
      } else if (i === 3 || side < 0) {
        lights.push([.062, .41, .165, pale, x, 3.34, at, 0, 0, -.26], [.38, .053, .165, pale, x, 3.34, at, 0, 0, -.26]);
      } else {
        round.push([.41, .166, .41, pale, x, 3.34, at, half]);
        steel.push([.42, .042, .17, teal, x, 3.34, at, 0, 0, -.37]);
      }
    }
    // 整排雨水槽，拉杆分开拱顶的跨距，地面入口留白。
    steel.push([.19, .23, 43.2, plum, side * 3.32, 4.47, 0], [.055, .054, 43.2, brass, side * 3.21, 4.42, 0]);
    for (let z = -18; z <= 18; z += 4) {
      steel.push([.08, 1.26, .08, teal, side * 3, 4.98, z, 0, 0, side * .64],
        [.12, .18, .32, brass, side * 3.2, 4.5, z]);
    }
    // 回站的石门框内留一条暖边，暗处依然读得到出口。
    const x = side * 1.29;
    steel.push([.2, 2.75, .29, teal, x, 1.375, 21.48], [.12, .82, .2, brass, x, .41, 21.38],
      [1.68, 2.74, .19, 0x453e56, side * 2.4, 1.56, 21.52]);
    lights.push([.05, 2.53, .045, 0xe8d493, x - side * .127, 1.28, 21.45]);
    for (let i = -2; i <= 2; i++) {
      wood.push([.102, 2.58, .11, 0xa97858, side * 2.4 + i * .28, 1.55, 21.38]);
      lights.push([.16, 2.1, .04, i % 2 ? 0xb17b54 : 0xe4ad72, side * 2.4 + i * .28 + .135, 1.72, 21.413]);
    }
  }
  // 门框里露出向下的站梯。消失点低于视平线，入口保留较深的冷色。
  const stairwell = paint(384, 416, c => {
    const wall = c.createLinearGradient(0, 0, 0, 416);
    wall.addColorStop(0, '#183040'); wall.addColorStop(.42, '#34546a'); wall.addColorStop(1, '#192135');
    c.fillStyle = wall; c.fillRect(0, 0, 384, 416);
    for (let i = 0; i < 5; i++) {
      const s = Math.pow(.73, i);
      c.fillStyle = '#99d2d1'; c.fillRect(192 - 91 * s, 242 - 207 * s, 182 * s, 8 * s);
      c.fillStyle = '#649293'; c.fillRect(192 - 157 * s, 322 + 74 * s, 314 * s, 4 * s);
      c.fillStyle = '#274355'; c.fillRect(192 - 158 * s, 243 - 167 * s, 6 * s, 240 * s);
      c.fillRect(192 + 152 * s, 243 - 167 * s, 6 * s, 240 * s);
    }
    for (const x of [0, 384]) {
      c.beginPath(); c.moveTo(x, 208); c.lineTo(192, 306);
      c.strokeStyle = '#dca159'; c.lineWidth = 9; c.stroke();
    }
  });
  root.add(panel(2.39, 2.56, new THREE.MeshBasicMaterial({ map: stairwell }), 0, 1.29, 21.61, Math.PI));
  wood.push([6.94, .23, .58, 0x644451, 0, 3.48, 21.38]);
  steel.push([3.1, .08, .7, teal, 0, 2.66, 21.27]);
  lights.push([2.63, .046, .045, pale, 0, 2.58, 20.97]);

  // 机台底座、柜门和投币槽。两层机器共享承重梁。
  for (const y of [.053, 1]) {
    steel.push([.51, y < .1 ? .106 : .046, 3.59, plum, 2.8, y, -6]);
    steel.push([.05, .036, 3.56, brass, 2.539, y + .012, -6]);
  }
  for (let i = 0; i < 6; ++i) for (let row = 0; row < 2; ++row) {
    const z = -7.5 + i * .6, y = .55 + row * .95;
    steel.push([.022, .023, .09, plum, 2.509, y - .163, z + .111],
      [.035, .07, .131, 0x343b4e, 2.48, y - .316, z + .111],
      [.053, .014, .172, 0x9dacc1, 2.47, y - .26, z + .111, .04, 0, -.12]);
    lights.push([.024, .018, .31, i % 2 ? 0x9cd5ce : 0xffdb94, 2.529, y + .375, z]);
  }

  // 鲷鱼烧摊的烤盘、木盘与备料区。
  const vendor = pedestrian(0xba5c4b, 1.64, 2);
  vendor.person.position.set(2.7, 0, -14.28); vendor.person.rotation.y = -half;
  root.add(vendor.person);
  steel.push([.445, .046, .93, 0x444057, 2.05, .923, -14.17]);
  for (let i = 0; i < 6; i++) {
    const x = 1.94 + .21 * (i % 2), z = -14.47 + Math.floor(i / 2) * .31;
    round.push([.155, .04, .213, 0xbd703d, x, .962, z], [.136, .033, .189, 0xf8c25a, x, .984, z],
      [.1, .052, .068, 0xd38843, x, .964, z + .111, 0, .63]);
    for (const s of [-1, 0, 1]) steel.push([.103, .006, .01, 0xc4803b, x, 1.003, z + s * .036, 0, .48]);
  }
  wood.push([.4, .045, .7, 0xad6743, 2.07, .926, -13.17]);
  for (let i = 0; i < 4; ++i) {
    const z = -13.4 + .15 * i;
    wood.push([.205, .21, .105, 0xf2d095, 2.06, 1.05, z], [.23, .024, .105, pale, 2.06, 1.15, z]);
    steel.push([.014, .049, .052, 0xcf6261, 1.954, 1.053, z, .76]);
  }
  groundShadows(root, .013, [[2.8, -6, .73, 3.68], [-2.8, -6.3, .82, 2], [2.45, -14, .96, 2.6]]);
  batch(root, wood, box, surface('wood', 0xffffff));
  batch(root, steel, box, surface('metal', 0xffffff));
  batch(root, round, disc); batch(root, lights, box, white);
  batch(root, foliage, new THREE.IcosahedronGeometry(.5, 0));
  return (t: number) => {
    const mode = outdoor().mode;
    glassLight.opacity = mode === 'dusk' ? .31 : mode === 'rain' ? .018 : .045;
    record.rotation.z = t * .69;
    record.rotation.y = .14 * breeze(217.32, -4.01);
    vendor.pose(t, 0, 0, .5 * Math.sin(t * .73));
  };
}
