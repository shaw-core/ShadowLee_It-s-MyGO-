import * as THREE from 'three';
import { details, type Detail } from '../roomDetails';
import { surface } from '../surface';
import { paint, toon, panel, streetSurface, decal } from './kit';

const palette = [0xf77c69, 0xffd463, 0x72c5ae, 0x92adf9, 0xe89998, 0xb59bd8, 0xf3e6d0, 0xed9356, 0xaac978];

/** 价签以上的陈列全部独立于碰撞，按包装类型分批，不给每件小物件单独开绘制。 */
export function stockShelves(root: THREE.Group) {
  const bags: Detail[] = [], boxes: Detail[] = [], cans: Detail[] = [], bottles: Detail[] = [];
  const caps: Detail[] = [], trim: Detail[] = [];
  for (const row of [0, 1]) for (const side of [-1, 1]) {
    for (let level = 0; level < 4; level++) for (let i = 0; i < 21; i++) {
      const group = Math.floor(i / 4) + row * 3 + side + level * 2 + 1;
      const x = -2.7 + .19 * i, z = -1.2 + row * 1.8 + side * .21;
      const bottom = .233 + level * .39;
      const color = palette[group % palette.length];
      if (level === 3 || group % 4 === 1) {
        const h = level === 3 ? .12 : .18;
        cans.push([x, bottom + h / 2, z, .118, h, .118, color]);
        caps.push([x, bottom + h, z, .117, .009, .117, 0xece6db]);
      } else if (group % 4 === 2) {
        boxes.push([x, bottom + .117, z, .164, .234, .15, color]);
      } else {
        const h = .245 + .021 * Math.sin(i * 2 + level);
        bags.push([x, bottom + h / 2, z + .014 * Math.sin(4 * i), .173, h, .132, color]);
      }
    }
  }
  const packet = new THREE.BoxGeometry(1, 1, 1, 4, 8, 1);
  const p = packet.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), edge = Math.abs(y * 2);
    p.setZ(i, p.getZ(i) * (.08 + .96 * (1 - edge ** 4) * (1 - 2.8 * x * x)));
    p.setX(i, x * (.89 + .11 * edge));
  }
  packet.computeVertexNormals();
  const packetLabel = paint(128, 192, c => {
    c.fillStyle = '#fff9ed'; c.fillRect(0, 0, 128, 192);
    c.fillStyle = '#aa687c'; c.fillRect(0, 16, 128, 16); c.fillRect(0, 164, 128, 12);
    c.fillStyle = '#976079'; c.beginPath(); c.ellipse(64, 95, 49, 43, -.32, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fff3c3';
    for (let i = 0; i < 3; i++) {
      c.beginPath(); c.ellipse(43 + 21 * i, 103 - i * 9, 11, 21, -.6, 0, Math.PI * 2); c.fill();
    }
  });
  details(root, bags, packet).material = toon(0xffffff, packetLabel);
  const carton = paint(96, 128, c => {
    c.fillStyle = '#fff8ef'; c.fillRect(0, 0, 96, 128);
    c.fillStyle = '#806886'; c.fillRect(0, 85, 96, 43); c.fillRect(12, 16, 72, 5);
    c.fillStyle = '#ecb288'; c.beginPath(); c.arc(49, 73, 29, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#7a9b75'; c.beginPath(); c.ellipse(63, 41, 13, 5, -.36, 0, Math.PI * 2); c.fill();
  });
  details(root, boxes).material = toon(0xffffff, carton);

  for (let door = 0; door < 6; door++) {
    const x = -3.6 + 1.1 * door;
    for (let shelf = 0; shelf < 4; shelf++) for (let i = 0; i < 6; i++) {
      const center = x - .36 + i * .145, base = .343 + shelf * .45;
      const color = palette[(door * 3 + shelf + Math.floor(i / 3)) % palette.length];
      if ((door + shelf) % 3 === 1) {
        cans.push([center, base + .085, -2.82, .096, .17, .096, color]);
        caps.push([center, base + .17, -2.82, .096, .009, .096, 0xf5f4f1]);
      } else {
        const h = .23 + .05 * (shelf % 2);
        bottles.push([center, base, -2.82, .1, h, .1, color]);
        caps.push([center, base + h, -2.82, .051, .027, .051, 0xeee7d9]);
      }
    }
    trim.push([x, 2.042, -2.78, .91, .032, .04, 0xe2f4ff], [x, .136, -2.77, .92, .12, .025, 0x98a4b2]);
    for (let i = 0; i < 13; i++) trim.push([x - .39 + i * .065, .136, -2.75, .033, .065, .012, 0x617288]);
  }
  const profile = [[0, 0], [.45, 0], [.5, .06], [.47, .17], [.48, .71], [.4, .79], [.21, .87], [.21, 1]];
  const label = paint(128, 128, c => {
    c.fillStyle = '#fcfbf1'; c.fillRect(0, 0, 128, 128);
    c.fillStyle = '#95718e'; c.fillRect(0, 43, 128, 47);
    c.fillStyle = '#fff5da';
    for (let i = 0; i < 3; i++) {
      c.beginPath(); c.ellipse(21 + i * 43, 67, 9, 15, -.5, 0, Math.PI * 2); c.fill();
    }
    c.fillStyle = '#d3c1c3'; c.fillRect(0, 100, 128, 5);
  });
  details(root, bottles, new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 10)).material = surface('glass', 0xffffff, label);
  const cylinder = new THREE.CylinderGeometry(.5, .5, 1, 12);
  details(root, cans, cylinder).material = surface('metal', 0xffffff, label);
  details(root, caps, cylinder).material = surface('metal', 0xffffff);
  // 货架端板、柜台踢脚线和收银机的按键。
  for (const z of [-1.2, .6]) for (const x of [-2.93, 1.33]) {
    trim.push([x, 1.05, z, .024, .54, .52, 0x46897c], [x, .72, z, .024, .065, .52, 0xeabd71]);
    for (let i = 0; i < 4; i++) trim.push([x, .2 + i * .085, z, .025, .03, .52, 0xa1b5c0]);
  }
  trim.push([3.045, .14, .6, .026, .25, 2.98, 0x63546a], [3.03, .88, .6, .05, .09, 3, 0x3c938e]);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++)
    trim.push([3.254 + i * .048, 1.278, 1.3 + j * .05, .04, .022, .04, j === 4 ? 0xef9878 : 0x8196ad]);
  details(root, trim);
}

/** 门外保留地面和天空，在两者交接处建一小段对街，玻璃门旁仍能看到猫。 */
export function shopView(root: THREE.Group) {
  const frames: Detail[] = [];
  root.add(decal(20, 2.4, streetSurface('wall_stucco', [6, 1], 0xbeb6bc), 0, .019, 7.65));
  const shop = streetSurface('window_sunset', [2, 1]);
  const cladding = streetSurface('wall_stucco', [3, 1], 0xb1a8b7);
  for (const x of [-7, -3.5, 0, 3.5, 7]) {
    root.add(panel(3.5, 3.25, cladding, x, 1.62, 8.5, Math.PI));
    root.add(panel(3.03, 1.62, shop, x, 1.26, 8.45, Math.PI));
    frames.push([x, 2.24, 8.17, 3.49, .15, .66, x < 0 ? 0x59737b : 0x9e644d]);
    for (let i = -1; i <= 1; ++i) frames.push([x + i * 1.5, 1.28, 8.42, .065, 1.75, .075, 0x615967]);
    frames.push([x, .47, 8.39, 3.1, .06, .22, 0x726c7b], [x, 3.26, 8.46, 3.5, .09, .26, 0x524f65]);
  }
  details(root, frames);
}
