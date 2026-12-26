// ============================================================
// 从街道走过去的近场景：便利店、公园、河堤、神社、晾衣台（天台）、海边
// 每个场景在自己的局部坐标里搭（地面 y = 0），root 放到 ORIGIN；互动点返回世界坐标
// ============================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  Place, M, B, F, C, S, decal, panel, glow, point, tagAll, toon, rnd, paint,
  tileTex, brickTex, plankTex, concreteTex, sandTex, grassTex, signTex,
  bench, bush, lanternString, stall, figure, groundShadows, streetSurface,
} from './kit';
import { makeStreetLamp, makeStreetTree, makeVendingMachine } from '../streetProps';
import { parkGarden, riverbank, shrineGarden, terrace, shore } from './landscape';
import { sea } from './water';
import { surface } from '../surface';
import { loadProp, loadSkyTex } from '../props';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const wall = (root: THREE.Object3D, w: number, d: number, x: number, z: number) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, 5, d), new THREE.MeshBasicMaterial({ visible: false })); b.position.set(x, 2.5, z); b.userData.keepMat = true; root.add(b); };
/** 远景：一圈低矮的城市剪影（窗户在夜里会亮），挡住世界尽头 */
export function skyline(radius: number, n: number, seed = 1, groundCol = 0x8a8f7a, groundY = -0.18, baseY = 0) {
  const g = new THREE.Group();
  // 将楼层和窗格按实际高度重复，分出远楼、近楼和屋顶机房的轮廓。
  const winTex = paint(256, 256, c => {
    c.fillStyle = '#817691'; c.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 64) {
      c.fillStyle = '#514e6a'; c.fillRect(0, y, 256, 6);
      c.fillStyle = '#b2a0aa'; c.fillRect(0, y + 58, 256, 6);
      for (let x = 10; x < 256; x += 64) {
        const on = rnd() < 0.28;
        c.fillStyle = '#504862'; c.fillRect(x - 2, y + 12, 48, 36);
        c.fillStyle = on ? '#ffcc89' : '#5f6384'; c.fillRect(x, y + 16, 44, 32);
        c.fillStyle = on ? '#fff1b8' : '#8687a2'; c.fillRect(x, y + 16, 44, 9);
        c.fillStyle = '#5e5672'; c.fillRect(x + 21, y + 16, 3, 32);
      }
    }
  });
  winTex.wrapS = winTex.wrapT = THREE.RepeatWrapping;
  const mat = new THREE.MeshBasicMaterial({ map: winTex, fog: true, vertexColors: true });
  mat.userData.night = true;
  const towers: THREE.BufferGeometry[] = [];
  const block = (a: number, r: number, y: number, w: number, h: number, tint: number, variant: number) => {
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    // 天台与河堤的两条铁路需要把整栋楼和屋顶一起避开。
    if (radius === 70 && Math.abs(x - 14) < w * .71 + 2.3) return;
    if (radius === 48 && Math.abs(z + 22) < w * .71 + .9) return;
    const angle = .18 + seed + (variant % 3 - 1) * .17;
    const finish = (part: THREE.BufferGeometry) => towers.push(part.rotateY(angle).translate(x, y, z));
    const geo = new THREE.BoxGeometry(w, h, w);
    const { uv, position, normal } = geo.attributes;
    const colors: number[] = [];
    for (let k = 0; k < uv.count; k++) {
      // 顶面只取檐口下方的素色墙漆，避免把整排窗格平铺到屋顶。
      if (normal.getY(k) > 0.5) uv.setXY(k, 0.012, 0.036);
      else uv.setXY(k, uv.getX(k) * Math.round(w / 2) / 4, uv.getY(k) * Math.round(h / 2.6) / 4);
      const light = tint * (normal.getY(k) > 0.5 ? 0.74 : 1) * (normal.getX(k) < 0 ? 0.55 : 1) * (position.getY(k) > 0 ? 1.12 : 0.52);
      colors.push(light, light * 0.96, light);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    finish(geo.translate(0, h / 2, 0));
    // 折板屋顶、阳台、压顶和水箱共用立面图的素色区，与所有窗格合成一个网格。
    function trim(part: THREE.BufferGeometry, shade: number) {
      const { position, normal, uv } = part.attributes, tints = [];
      for (let i = 0; i < position.count; i++) {
        uv.setXY(i, .012, .036);
        const value = shade * (.87 + .21 * normal.getY(i) - .27 * normal.getX(i));
        tints.push(value, value * .97, value * 1.06);
      }
      part.setAttribute('color', new THREE.Float32BufferAttribute(tints, 3));
      finish(part);
    }
    if (h < 9 && variant % 3) {
      const slope = .42, span = w * .5 + .38;
      for (const side of [-1, 1]) {
        const roof = new THREE.BoxGeometry(w + .65, .23, span / Math.cos(slope) + .06);
        trim(roof.rotateX(side * slope).translate(0, h + span * .5 * Math.tan(slope), side * span * .5), variant % 2 ? .47 : .63);
      }
      const gable = new THREE.CylinderGeometry(.5, .5, w, 3).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2);
      trim(gable.scale(1, span * Math.tan(slope) / .75, w / .866).translate(0, h + span * Math.tan(slope) / 3, 0), .85);
    } else {
      trim(new THREE.BoxGeometry(w + .4, .27, w + .4).translate(0, h, 0), 1.12);
      if (variant % 2) trim(new THREE.BoxGeometry(w * .48, 1.62, w * .42).translate(-.13 * w, h + .86, .16 * w), .93);
      if (variant % 4 === 2) {
        trim(new THREE.CylinderGeometry(.94, .94, 2.25, 10).translate(1, h + 1.2, 0), 1.35);
        trim(new THREE.CylinderGeometry(.07, .08, 4.5, 5).translate(-1, h + 2.26, 0), .53);
      }
      if (variant % 3 === 1) {
        const floors = Math.round(h / 2.6);
        for (let j = 1; j < floors; ++j)
          trim(new THREE.BoxGeometry(w + .75, .22, w + .75).translate(0, j * h / floors, 0), 1.14);
      }
    }
  };
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + seed, w = 6 + rnd() * 6, h = 6 + rnd() * 16;
    const r = radius * (0.75 + rnd() * 0.5), y = baseY - 0.5;
    block(a, r, y, w, h, 0.76 + rnd() * 0.4, i);
    block(a + 0.13, radius * (0.48 + rnd() * 0.17), y, 6 + rnd() * 4, 4 + rnd() * 4, 0.87, i + 1);
  }
  g.add(M(mergeGeometries(towers), mat, 0, 0, 0, false, false));
  // 远处的地面（不然地平线下面会露出背景色）
  const gr = new THREE.Mesh(new THREE.CircleGeometry(260, 48), new THREE.MeshToonMaterial({ color: groundCol }));
  gr.rotation.x = -Math.PI / 2; gr.position.y = groundY; gr.receiveShadow = true; gr.userData.keepMat = true; gr.userData.noCollide = true; g.add(gr);
  return g;
}

// ============================================================ 便利店
export function buildKonbini(O: THREE.Vector3): Place {
  const root = new THREE.Group(); root.position.copy(O);
  const W = 9, D = 7, H = 3.1;
  root.add(F(W, 0.06, D, toon(0xffffff, tileTex('#f2f0ec', '#c9c4bc', 6, [3, 2.4], 6)), 0, -0.03, 0));
  root.add(F(W, 0.06, D, toon(0xf4f4f2), 0, H + 0.03, 0));
  const wallM = streetSurface('wall_stucco', [2, 1]);
  groundShadows(root, 0, [[-0.8, -1.2, 4.24, 0.74], [-0.8, 0.6, 4.24, 0.74],
    [-0.85, -3.18, 6.6, 0.6], [-3.3, 2, 1.8, 0.8], [3.4, 0.6, 0.7, 3], [-4.18, -0.6, 0.6, 2.2]]);
  root.add(F(W, H, 0.12, wallM, 0, H / 2, -D / 2 - 0.06));
  root.add(F(0.12, H, D, wallM, -W / 2 - 0.06, H / 2, 0));
  root.add(F(0.12, H, D, wallM, W / 2 + 0.06, H / 2, 0));
  // 门面（南墙）：大玻璃窗 + 自动门，窗外是傍晚的街
  const glass = surface('glass', 0xdff0ff, null, 0.16);
  // 中间两根门柱之间留出落地玻璃门，与门垫和出口共用中心线。
  const entryX = (-1.6 + 1.0) / 2;
  root.add(F(2.9, 0.5, 0.12, wallM, -3.05, 0.25, D / 2 + 0.06));
  root.add(F(3.5, 0.5, 0.12, wallM, 2.75, 0.25, D / 2 + 0.06));
  root.add(F(2.6, 0.5, 0.04, glass, entryX, 0.25, D / 2 + 0.06));
  root.add(F(0.05, H - 0.55, 0.07, toon(0x9aa0a8), entryX, (H - 0.55) / 2, D / 2 + 0.06));
  root.add(F(W, 0.55, 0.12, wallM, 0, H - 0.27, D / 2 + 0.06));
  for (const x of [-4.4, -1.6, 1.0, 4.4]) root.add(F(0.12, H, 0.14, toon(0x9aa0a8), x, H / 2, D / 2 + 0.06));
  const glassWall = M(new THREE.BoxGeometry(W, H - 1.05, 0.04), glass, 0, 0.5 + (H - 1.05) / 2, D / 2 + 0.06, true, false); root.add(glassWall);
  const skyMat = new THREE.MeshBasicMaterial({ toneMapped: false, fog: false }); skyMat.map = loadSkyTex(t => { const tt = t.clone(); tt.repeat.set(0.4, 0.6); tt.offset.set(0.3, 0.15); tt.needsUpdate = true; skyMat.map = tt; skyMat.needsUpdate = true; });
  const outside = panel(W + 6, 5, skyMat, 0, 2.2, D / 2 + 3.5, Math.PI); outside.userData.sky = true; root.add(outside);
  // 窗外的街：对面的路灯和电线杆剪影
  const lamp = makeStreetLamp(); lamp.position.set(2.5, 0, D / 2 + 2.2); tagAll(lamp, false); root.add(lamp);
  root.add(decal(W + 6, 4, streetSurface('asphalt', [3, 2]), 0, 0.005, D / 2 + 2.2));
  // 天花板灯管（长条发光）
  for (const x of [-2.6, 0, 2.6]) for (const z of [-2, 0.4]) root.add(B(1.8, 0.05, 0.22, glow(0xf4f8ff, 1.45), x, H - 0.04, z, 0.01, false));
  // 货架：三排双面货架，摆满五颜六色的商品
  const shelfM = toon(0xe9ecef), shelfD = toon(0xb9c0c8);
  const goodsCols = [0xff6b6b, 0xffd166, 0x06d6a0, 0x4ea8de, 0xf28482, 0xb388eb, 0xffffff, 0xf4a261, 0x90be6d];
  const goodsGeo = new THREE.BoxGeometry(0.16, 0.22, 0.12);
  // 分组摆放同款商品，包装与价签都用色块。最上层矮包装不穿过货架顶板。
  const wrapper = paint(96, 128, c => {
    const fold = c.createLinearGradient(0, 0, 96, 0);
    fold.addColorStop(0, '#8b8192'); fold.addColorStop(0.15, '#ffffff'); fold.addColorStop(1, '#cfccde');
    c.fillStyle = fold; c.fillRect(0, 0, 96, 128);
    c.fillStyle = '#625575'; c.fillRect(0, 4, 96, 9); c.fillRect(0, 105, 96, 23);
    c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(48, 50, 30, 24, -0.3, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#7e7189'; c.fillRect(23, 85, 50, 4);
  });
  const goodsM = toon(0xffffff, wrapper);
  const price = paint(128, 32, c => {
    c.fillStyle = '#dae0e8'; c.fillRect(0, 0, 128, 32);
    c.fillStyle = '#fff6d0'; c.fillRect(6, 4, 53, 24); c.fillStyle = '#db614e'; c.fillRect(6, 4, 12, 24);
  });
  price.wrapS = THREE.RepeatWrapping; price.repeat.x = 11;
  const priceM = toon(0xffffff, price);
  const addGoods = (x0: number, z: number, len: number, face: 1 | -1) => {
    const n = Math.floor(len / 0.19) * 4; const inst = new THREE.InstancedMesh(goodsGeo, goodsM, n);
    const mtx = new THREE.Matrix4(); let k = 0;
    for (let lv = 0; lv < 4; lv++) for (let i = 0; i < Math.floor(len / 0.19); i++) {
      const s = (lv === 3 ? 0.43 : 0.85) + 0.2 * Math.sin(Math.floor(i / 4) + lv) ** 2; mtx.compose(V(x0 - len / 2 + 0.1 + i * 0.19, 0.235 + lv * 0.39 + 0.11 * s, z + face * 0.2), new THREE.Quaternion(), V(1, s, 1));
      inst.setMatrixAt(k, mtx); inst.setColorAt(k, new THREE.Color(goodsCols[(Math.floor(i / 4) + 2 * lv + (face > 0 ? 1 : 0)) % goodsCols.length])); k++;
    }
    inst.userData.keepMat = true; inst.userData.noCollide = true; inst.castShadow = true; root.add(inst);
  };
  for (const z of [-1.2, 0.6]) {
    root.add(B(4.2, 1.5, 0.06, shelfM, -0.8, 0.75, z, 0.01));                         // 中间隔板
    root.add(B(4.24, 0.1, 0.74, shelfD, -0.8, 0.05, z, 0.01));                         // 底座
    for (let lv = 0; lv < 4; lv++) {
      const y = 0.22 + lv * 0.39;
      root.add(B(4.24, 0.025, 0.7, shelfM, -0.8, y, z, 0.005, false));
      for (const s of [-1, 1]) root.add(panel(4.18, 0.06, priceM, -0.8, y, z + 0.354 * s, s > 0 ? 0 : Math.PI));
    }
    for (const x of [-2.9, 1.3]) root.add(B(0.04, 1.55, 0.72, shelfD, x, 0.78, z, 0.01));
    root.add(B(4.24, 0.06, 0.74, toon(0xff7a3d), -0.8, 1.58, z, 0.01, false));          // 顶上的价签条
    addGoods(-0.8, z, 4.0, 1); addGoods(-0.8, z, 4.0, -1);
  }
  // 冷柜墙（北墙）：发光的玻璃门 + 一排排饮料瓶
  for (let i = 0; i < 6; i++) {
    const x = -3.6 + i * 1.1;
    root.add(B(1.06, 2.2, 0.6, toon(0xdfe4ea), x, 1.1, -D / 2 + 0.32, 0.02));
    root.add(panel(0.9, 1.9, glow(0x94adc6, 0.72), x, 1.15, -D / 2 + 0.625, 0));
    const bottles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.04, 0.045, 0.22, 8), toon(0xffffff), 24); const mtx = new THREE.Matrix4();
    for (let k = 0; k < 24; k++) { mtx.makeTranslation(x - 0.36 + (k % 6) * 0.145, 0.45 + Math.floor(k / 6) * 0.45, -D / 2 + 0.68); bottles.setMatrixAt(k, mtx); bottles.setColorAt(k, new THREE.Color(goodsCols[(k + i) % goodsCols.length])); }
    bottles.userData.keepMat = true; bottles.userData.noCollide = true; root.add(bottles);
    for (let j = 0; j < 4; j++) root.add(F(0.9, 0.035, 0.13, shelfM, x, 0.325 + j * 0.45, -D / 2 + 0.68, false));
    root.add(M(new THREE.BoxGeometry(0.98, 2.0, 0.03), glass, x, 1.15, -D / 2 + 0.76, false, false));
    root.add(F(0.04, 0.82, 0.06, toon(0x495568), x + 0.44, 1.12, -D / 2 + 0.79, false));
  }
  // 冰柜（卧式，冰淇淋）
  root.add(B(1.8, 0.85, 0.8, toon(0xffffff), -3.3, 0.42, 2.0, 0.04));
  root.add(M(new THREE.BoxGeometry(1.7, 0.02, 0.7), glass, -3.3, 0.91, 2.0, false, false));
  const ice = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, 0.05, 0.22), toon(0xffffff), 30); const im = new THREE.Matrix4();
  for (let k = 0; k < 30; k++) { im.makeTranslation(-4.0 + (k % 10) * 0.15, 0.872, 1.75 + Math.floor(k / 10) * 0.24); ice.setMatrixAt(k, im); ice.setColorAt(k, new THREE.Color([0xffc8dd, 0xbde0fe, 0xfff1a8, 0xcaffbf][k % 4])); }
  ice.userData.keepMat = true; ice.userData.noCollide = true; root.add(ice);
  // 面包架（西墙）
  root.add(B(0.6, 1.5, 2.2, toon(0xc9a27a, plankTex('#c9a27a')), -W / 2 + 0.32, 0.75, -0.6, 0.02));
  for (let i = 0; i < 10; i++) { const b = M(new THREE.CapsuleGeometry(0.07, 0.14, 4, 8), toon(0xd9a066), -W / 2 + 0.68, 0.55 + (i % 3) * 0.42, -1.5 + Math.floor(i / 3) * 0.55 + rnd() * 0.1, false); b.rotation.z = Math.PI / 2; root.add(b); }
  for (let i = 0; i < 3; i++) root.add(F(0.19, 0.04, 2.1, toon(0x976a47), -W / 2 + 0.7, 0.46 + i * 0.42, -0.6, false));
  // 收银台 + 关东煮锅（冒热气）+ 热食柜
  const counterM = toon(0xffffff), counterTop = toon(0x8a6a50, plankTex('#8a6a50'));
  root.add(B(0.7, 1.0, 3.0, counterM, 3.4, 0.5, 0.6, 0.03)); root.add(B(0.78, 0.05, 3.1, counterTop, 3.4, 1.02, 0.6, 0.01));
  root.add(B(0.3, 0.22, 0.3, toon(0x2e3440), 3.35, 1.16, 1.4, 0.02)); root.add(panel(0.22, 0.14, glow(0x7fe0ff, 1.1), 3.2, 1.2, 1.4, -Math.PI / 2));
  root.add(B(0.6, 0.18, 0.6, toon(0xb0b6bc), 3.4, 1.14, -0.3, 0.03));
  root.add(decal(0.54, 0.54, toon(0xc98a4a), 3.4, 1.235, -0.3));
  for (let i = 0; i < 6; i++) root.add(S(0.05, toon([0xf3e1b5, 0xe8c48a, 0xffffff][i % 3]), 3.25 + (i % 3) * 0.14, 1.25, -0.42 + Math.floor(i / 3) * 0.22));
  const steam: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) { const s = M(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.25, depthWrite: false }), 3.4, 1.3, -0.3, false, false); root.add(s); steam.push(s); }
  root.add(B(0.6, 0.5, 0.55, toon(0xffffff), 3.4, 1.3, 1.85, 0.03)); root.add(panel(0.5, 0.36, glow(0xffc477, 1.15), 3.08, 1.3, 1.85, -Math.PI / 2));
  // 杂志架（窗边）
  root.add(B(2.6, 1.1, 0.4, toon(0xd9dde2), -2.95, 0.55, D / 2 - 0.3, 0.02));
  for (let i = 0; i < 12; i++) { const mg = panel(0.2, 0.28, toon([0xff8fab, 0x8ecae6, 0xffd166, 0xb5e48c][i % 4]), -4.1 + i * 0.21, 0.95, D / 2 - 0.52, Math.PI); mg.rotation.x = -0.25; root.add(mg); }
  // 入口地垫 + 门口的店招（门外看得到）
  root.add(decal(1.6, 0.9, toon(0x4a5a6a), entryX, 0.008, D / 2 - 0.6));
  root.add(panel(W, 0.45, glowTexMat(signTex('#ffffff', '#222', 'konbini'), 1.05), 0, H - 0.27, D / 2 + 0.13, Math.PI));
  // 夜里门外的流浪猫（只在晚上显示）
  const cat = makeCat(0x8a8a90); cat.position.set(1.65, 0, D / 2 + 0.65); cat.rotation.y = Math.PI * 0.9; tagAll(cat, false); cat.visible = false; root.add(cat);
  // 灯：冷白主光（投影）+ 冷柜补光 + 热食柜暖光
  point(root, 0xf2f6ff, 2.0, 12, 0, H - 0.3, -0.4, true);
  point(root, 0xf2f6ff, 1.0, 9, -2.5, H - 0.3, 1.6);
  point(root, 0xe6f2ff, 1.4, 5, 0, 1.6, -D / 2 + 1.2);
  point(root, 0xffc98a, 0.6, 3, 3.0, 1.5, 1.2);
  const w = (x: number, z: number) => V(O.x + x, O.y, O.z + z);
  return {
    root, spawn: w(entryX, 2.1), yaw: Math.PI, profile: 'indoor',
    spots: { exit: w(entryX, 3.1), snack: w(-0.8, -0.3), drink: w(-0.5, -2.6), icecream: w(-3.3, 1.35), bread: w(-3.8, -0.6), register: w(2.75, 1.4), oden: w(2.75, -0.3), magazine: w(-2.3, 2.75), cat: w(1.65, 3.1) },
    objs: { cat },
    anim: (_dt, t) => steam.forEach((s, i) => { const k = (t * 0.4 + i / 5) % 1; s.position.y = 1.3 + k * 0.6; s.position.x = 3.4 + Math.sin(t + i) * 0.05; (s.material as THREE.MeshBasicMaterial).opacity = 0.25 * (1 - k); s.scale.setScalar(0.6 + k); }),
  };
}
const glowTexMat = (t: THREE.Texture, k: number) => new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(k, k, k), toneMapped: false });

/** 程序猫（坐姿，尾巴可以摇） */
export function makeCat(color = 0x8a8a90) {
  const g = new THREE.Group(); const m = toon(color), w = toon(0xf4f1ea), dark = toon(0x2a2a2e);
  const body = M(new THREE.SphereGeometry(0.14, 16, 12), m, 0, 0.14, 0, false); body.scale.set(0.9, 1.05, 1.2); g.add(body);
  const chest = M(new THREE.SphereGeometry(0.09, 12, 10), w, 0, 0.16, 0.1, false); g.add(chest);
  const head = new THREE.Group(); head.position.set(0, 0.32, 0.08); g.add(head);
  head.add(M(new THREE.SphereGeometry(0.095, 16, 12), m, 0, 0, 0, false));
  head.add(M(new THREE.SphereGeometry(0.05, 10, 8), w, 0, -0.03, 0.06, false));
  for (const s of [-1, 1]) {
    const ear = M(new THREE.ConeGeometry(0.04, 0.07, 4), m, s * 0.055, 0.085, 0, false); ear.rotation.z = -s * 0.25; head.add(ear);
    head.add(M(new THREE.SphereGeometry(0.014, 8, 6), dark, s * 0.035, 0.015, 0.085, false));
  }
  head.add(M(new THREE.SphereGeometry(0.01, 6, 4), toon(0xf29aa8), 0, -0.015, 0.098, false));
  const tail = new THREE.Group(); tail.position.set(0, 0.06, -0.14); g.add(tail);
  const tm = M(new THREE.CapsuleGeometry(0.025, 0.2, 4, 8), m, 0, 0.1, -0.04, false); tm.rotation.x = -0.6; tail.add(tm);
  for (const x of [-0.06, 0.06]) g.add(M(new THREE.SphereGeometry(0.035, 8, 6), w, x, 0.03, 0.13, false));
  g.userData.tail = tail; g.userData.head = head;
  return g;
}

// ============================================================ 公园

export function buildPark(O: THREE.Vector3): Place {
  const root = new THREE.Group(); root.position.copy(O);
  root.add(F(44, 0.1, 44, toon(0xffffff, grassTex([10, 10])), 0, -0.05, 0));
  // 路环和入口一次画完，避免原来逐段旋转时斜边断开、接头闪烁。
  const gravel = concreteTex('#d9c8ae');
  const path = paint(768, 1536, c => {
    c.scale(48, 48); c.translate(8, 12);
    c.beginPath(); c.moveTo(0, 16);
    for (const [x, z] of [[0, 8], [-6, 2], [-6, -6], [0, -10], [6, -6], [6, 2], [0, 8]]) c.lineTo(x, z);
    c.lineJoin = c.lineCap = 'round';
    c.strokeStyle = '#897356'; c.lineWidth = 2.38; c.stroke();
    c.strokeStyle = '#ecdabd'; c.lineWidth = 2.3; c.stroke();
    const pattern = c.createPattern(gravel.image as HTMLCanvasElement, 'repeat')!;
    pattern.setTransform(new DOMMatrix().scale(1 / 90));
    c.strokeStyle = pattern; c.lineWidth = 2.08; c.stroke();
  });
  root.add(decal(16, 32, toon(0xffffff, path, { alphaTest: 0.45 }), 0, 0.006, 4));
  // 入口：两根门柱 + 低矮栅栏围一圈
  const post = toon(0xd7d1c6, concreteTex('#d7d1c6'));
  for (const x of [-1.6, 1.6]) root.add(B(0.4, 1.2, 0.4, post, x, 0.6, 17.6, 0.03));
  const fenceM = toon(0x6e8a5a);
  for (let i = -10; i <= 10; i++) { if (Math.abs(i) <= 1) continue; root.add(B(0.06, 0.8, 0.06, fenceM, i * 2, 0.4, 17.6)); }
  for (const x of [-10.8, 10.8]) root.add(B(18.4, 0.05, 0.05, fenceM, x, 0.7, 17.6, 0.01, false));
  wall(root, 44, 0.4, 0, 18); wall(root, 44, 0.4, 0, -20); wall(root, 0.4, 44, -20, 0); wall(root, 0.4, 44, 20, 0);
  // 秋千：A 字钢架 + 两个座椅（可以荡）
  const swingG = new THREE.Group(); swingG.position.set(-9, 0, -1); root.add(swingG);
  const steel = toon(0xe85d4a), steel2 = toon(0x3d6fb6);
  for (const x of [-1.8, 1.8]) for (const s of [-1, 1]) { const leg = C(0.05, 0.05, 2.7, steel, x, 1.25, s * 0.55, 10); leg.rotation.x = s * 0.4; swingG.add(leg); }
  const top = C(0.06, 0.06, 3.8, steel2, 0, 2.5, 0, 10); top.rotation.z = Math.PI / 2; swingG.add(top);
  const seats: THREE.Group[] = [];
  for (const x of [-0.8, 0.8]) {
    const piv = new THREE.Group(); piv.position.set(x, 2.48, 0); swingG.add(piv);
    for (const dx of [-0.2, 0.2]) piv.add(C(0.008, 0.008, 1.9, toon(0x9aa0a8), dx, -0.95, 0, 6, false));
    piv.add(B(0.48, 0.05, 0.2, toon(0x2f2f36), 0, -1.9, 0, 0.02, false));
    seats.push(piv);
  }
  root.add(decal(3.4, 2.4, toon(0xffffff, sandTex([1, 1])), -9, 0.008, -1));
  // 滑梯：楼梯 + 平台 + 滑道
  const slide = new THREE.Group(); slide.position.set(8.5, 0, -2); root.add(slide);
  const yel = toon(0xffc93c), blu = toon(0x4ea8de);
  for (let i = 0; i < 6; i++) slide.add(B(0.7, 0.05, 0.22, blu, 0, 0.25 + i * 0.25, -1.4 + i * 0.22, 0.01));
  for (const x of [-0.38, 0.38]) { const r = B(0.05, 2.0, 0.05, blu, x, 1.0, -0.8, 0.01); r.rotation.x = 0.7; slide.add(r); }
  slide.add(B(0.9, 0.08, 0.9, yel, 0, 1.55, 0, 0.02)); for (const [x, z] of [[-0.42, -0.42], [0.42, -0.42], [-0.42, 0.42], [0.42, 0.42]]) slide.add(C(0.04, 0.04, 1.55, blu, x, 0.78, z, 8));
  const chute = B(0.7, 0.05, 2.6, yel, 0, 0.85, 1.55, 0.02, false); chute.rotation.x = 0.6; slide.add(chute);
  for (const x of [-0.36, 0.36]) { const rail = B(0.04, 0.14, 2.6, yel, x, 0.93, 1.55, 0.01, false); rail.rotation.x = 0.6; slide.add(rail); }
  // 沙坑（木框 + 沙）+ 沙堆熊猫（分三步堆出来）
  root.add(F(3.4, 0.16, 0.14, toon(0xb98b5e, plankTex('#b98b5e')), 0, 0.08, -6 - 1.7)); root.add(F(3.4, 0.16, 0.14, toon(0xb98b5e, plankTex('#b98b5e')), 0, 0.08, -6 + 1.7));
  root.add(F(0.14, 0.16, 3.4, toon(0xb98b5e, plankTex('#b98b5e')), -1.7, 0.08, -6)); root.add(F(0.14, 0.16, 3.4, toon(0xb98b5e, plankTex('#b98b5e')), 1.7, 0.08, -6));
  root.add(decal(3.3, 3.3, toon(0xffffff, sandTex([1, 1])), 0, 0.02, -6));
  const sandPanda = new THREE.Group(); sandPanda.position.set(0, 0, -6); root.add(sandPanda);
  const sandM = toon(0xe2c995);
  const sp1 = S(0.36, sandM, 0, 0.22, 0); sp1.scale.y = 0.65; const sp2 = S(0.26, sandM, 0, 0.62, 0); const sp3 = new THREE.Group();
  for (const x of [-0.17, 0.17]) sp3.add(S(0.09, toon(0xb99a66), x, 0.85, 0));
  for (const x of [-0.09, 0.09]) sp3.add(S(0.05, toon(0x8a6a3e), x, 0.66, 0.22));
  [sp1, sp2, sp3].forEach(o => { o.visible = false; sandPanda.add(o); });
  // 公共厕所（小瓦房 + 男女标志 = 只用色块）
  const wc = new THREE.Group(); wc.position.set(12, 0, -12); root.add(wc);
  wc.add(B(3.2, 2.6, 2.4, toon(0xffffff, tileTex('#e9e4da', '#c7beb0', 8, [2, 2])), 0, 1.3, 0, 0.03));
  const roof = B(3.8, 0.18, 3.0, toon(0x5a6a7a), 0, 2.7, 0, 0.03); wc.add(roof);
  for (const [x, col] of [[-0.7, 0x3a78d6], [0.7, 0xe05a6a]] as const) { wc.add(B(0.7, 1.9, 0.06, toon(0x7b8794), x, 0.95, 1.22, 0.02)); wc.add(S(0.1, toon(col), x, 2.15, 1.26)); }
  // 树、灌木、长椅、路灯
  const trees = [[-15, -14, 1.3], [-14, 8, 1.1], [15, 6, 1.25], [14, -4, 1.0], [-4, -15, 1.2], [5, 12, 1.0], [-12, 13, 0.9], [16, 14, 1.1]];
  parkGarden(root, trees);
  for (const [x, z, s] of trees) { const t = makeStreetTree(s); t.position.set(x, 0, z); tagAll(t); root.add(t); }
  for (const [x, z] of [[-3, 11], [3.5, -12], [-11, 6], [10, 9]]) { const b = bush(0.6); b.position.set(x, 0, z); tagAll(b, false); root.add(b); }
  for (const [x, z, ry] of [[-3.6, 4, Math.PI / 2], [3.6, 4, -Math.PI / 2], [-3, -12, 0]] as const) { const b = bench(); b.position.set(x, 0, z); b.rotation.y = ry; tagAll(b); root.add(b); }
  const lamps: THREE.Object3D[] = [];
  for (const [x, z] of [[-2, 9], [7.5, -6.5], [-7.5, -6.5]]) { const l = makeStreetLamp(); l.position.set(x, 0, z); tagAll(l, false); root.add(l); lamps.push(l); }
  // 公园外围一圈树篱，留出入口和远景。共用一份几何体和材质。
  const hedge = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), toon(0xffffff), 72);
  const m = new THREE.Matrix4();
  for (let i = 0; i < hedge.count; i++) {
    const side = Math.floor(i / 24), t = (i % 24) * 1.6 - 18;
    const x = side === 0 ? t : side === 1 ? -19.5 : 19.5, z = side === 0 ? -19.5 : t;
    hedge.setMatrixAt(i, m.makeScale(1.2, 0.48 + rnd() * 0.36, 1.1).setPosition(x, 0.35, z));
    hedge.setColorAt(i, new THREE.Color([0x638648, 0x739456, 0x4f7c51, 0x74924b][i % 4]));
  }
  hedge.receiveShadow = hedge.userData.keepMat = hedge.userData.noCollide = true; root.add(hedge);
  groundShadows(root, 0.009, [[-3.6, 4, 0.65, 1.65], [3.6, 4, 0.65, 1.65], [-3, -12, 1.65, 0.65],
    [0, -6, 3.4, 3.4], [8.5, -2, 1.2, 3], [-9, -1, 3, 0.7], [12, -12, 3.2, 2.4]]);
  root.add(skyline(58, 22, 0.7, 0x6f9a52));
  const w = (x: number, z: number) => V(O.x + x, O.y, O.z + z);
  return {
    root, spawn: w(0, 15.8), yaw: Math.PI, profile: 'outdoor', fog: [0xd8b0b0, 22, 60],
    spots: { exit: w(0, 16.9), swing: w(-9.8, 0.1), slide: w(8.5, -3.7), sand: w(0, -4.1), wc: w(12, -10.5), bench: w(-3.0, 4) },
    objs: { seatL: seats[0], seatR: seats[1], swingG, sp1, sp2, sp3, slide },
  };
}

// ============================================================ 河堤
export function buildRiver(O: THREE.Vector3): Place {
  const root = new THREE.Group(); root.position.copy(O);
  // 上面的堤顶路（y = 2.4），斜草坡下到河边步道（y = 0），再往前是河
  const topY = 2.4;
  root.add(F(60, 0.2, 4, streetSurface('asphalt', [12, 1]), 0, topY - 0.1, -12));
  root.add(F(60, topY, 4, streetSurface('retaining_wall', [12, 1]), 0, topY / 2 - 0.2, -14.2));
  const slope = M(new THREE.PlaneGeometry(60, 6.2, 1, 1), toon(0xffffff, grassTex([12, 1.4])), 0, topY / 2, -7.3); slope.rotation.x = -Math.PI / 2 + Math.atan2(topY, 6); root.add(slope);
  // 斜坡是走不上去的草地，留一段水泥台阶
  for (let i = 0; i < 10; i++) root.add(F(2.2, (i + 1) * 0.24, 0.6, toon(0xffffff, concreteTex('#c9c2b6')), -6, (i + 1) * 0.12, -4.6 - i * 0.6));
  root.add(F(60, 0.1, 4, toon(0xffffff, concreteTex('#d6cdbd', [12, 1])), 0, -0.05, -2.3));     // 河边步道
  root.add(F(60, 0.1, 2.4, toon(0xffffff, grassTex([12, 0.6])), 0, -0.06, 0.9));               // 岸边草
  const water = sea(80, 30, 0x5a8fc0); water.position.set(0, -0.35, 17); root.add(water);
  root.add(F(80, 0.6, 0.3, toon(0x9e978c), 0, -0.3, 2.1));
  const train = riverbank(root);
  // 堤顶护栏、长椅（河边步道上）、路灯
  // 护栏在 x=-6 的台阶口断开，保留整段 2.2 米的通路。
  const rail = surface('metal', 0x8a96a4);
  for (const [left, right] of [[-30, -7.1], [-4.9, 30]]) {
    const count = Math.ceil((right - left) / 1.2);
    for (let i = 0; i <= count; i++) root.add(C(0.03, 0.03, 0.9, rail, left + (right - left) * i / count, topY + 0.45, -10.1, 6));
    root.add(F(right - left, 0.04, 0.06, rail, (left + right) / 2, topY + 0.88, -10.1));
  }
  const b = bench(1.8); b.position.set(2, 0, -2.6); b.rotation.y = Math.PI; tagAll(b); root.add(b);
  for (const x of [-12, 12]) { const l = makeStreetLamp(); l.position.set(x, 0, -3.6); l.rotation.y = -Math.PI / 2; tagAll(l, false); root.add(l); }
  groundShadows(root, 0, [[2, -2.6, 1.85, 0.6], [-12, -3.6, 0.35, 0.35], [12, -3.6, 0.35, 0.35]]);
  // 萤火虫（夜里才亮）
  const ff = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 120 * 3 }, (_, i) => i % 3 === 0 ? -20 + rnd() * 40 : i % 3 === 1 ? 0.3 + rnd() * 1.6 : -1 + rnd() * 4), 3)),
    new THREE.PointsMaterial({ color: new THREE.Color(1.6, 2.0, 0.8), size: 0.07, toneMapped: false, transparent: true, depthWrite: false }));
  ff.visible = false; ff.userData.keepMat = true; ff.userData.noCollide = true; root.add(ff);
  // 对岸的城市
  const far = skyline(70, 26, 2.1, 0x7a7e70, -0.7); root.add(far);
  wall(root, 60, 0.4, 0, 2.0); wall(root, 0.4, 20, -30, -5); wall(root, 0.4, 20, 30, -5); wall(root, 60, 0.4, 0, -14.4);
  // 水里的打水漂落点（涟漪环，玩法里动）
  const rings: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) { const r = M(new THREE.RingGeometry(0.15, 0.2, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }), 0, -0.3, 0, false, false); r.rotation.x = -Math.PI / 2; root.add(r); rings.push(r); }
  const stone = S(0.05, toon(0x6a6a70), 0, -5, 0); root.add(stone);
  const w = (x: number, y: number, z: number) => V(O.x + x, O.y + y, O.z + z);
  return {
    root, spawn: w(-6, topY, -12), yaw: 0, profile: 'outdoor', fog: [0xd6a6aa, 26, 75],
    spots: { exit: w(-9, topY, -12), skip: w(-1, 0, 0.6), bench: w(2, 0, -2.0) },
    objs: { water, ff, stone, rings: Object.assign(new THREE.Group(), { userData: { list: rings } }) },
    anim: (dt, t) => { train(t); water.userData.time.value = t; if (ff.visible) { const p = ff.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + Math.sin(performance.now() / 600 + i) * 0.002); p.needsUpdate = true; } },
  };
}

// ============================================================ 神社
export function buildShrine(O: THREE.Vector3): Place {
  const root = new THREE.Group(); root.position.copy(O);
  root.add(F(40, 0.1, 50, toon(0xffffff, grassTex([8, 10], '#6f9e52')), 0, -0.05, 0));
  // 石阶（每级 0.2）通到上面的境内（y = 2.0）
  const stoneM = toon(0xffffff, concreteTex('#b9b2a4'));
  for (let i = 0; i < 10; i++) root.add(F(3.4, (i + 1) * 0.2, 0.5, stoneM, 0, (i + 1) * 0.1, 8 - i * 0.5));
  root.add(F(30, 2.0, 22, streetSurface('retaining_wall', [8, 1]), 0, 1.0, -8));    // 境内平台
  root.add(decal(28, 20, toon(0xffffff, concreteTex('#e0d6c2', [8, 6])), 0, 2.006, -8));    // 砂利
  root.add(decal(3, 16, toon(0xffffff, tileTex('#bdb3a2', '#9a907f', 2, [1, 6], 18)), 0, 2.012, -7)); // 参道石板
  const edge = toon(0xe4d8bb);
  for (let i = 0; i < 10; i++) root.add(decal(3.4, 0.055, edge, 0, (i + 1) * 0.2 + 0.003, 8.2 - i * 0.5));
  // 鸟居（台阶下面 + 境内入口）
  const torii = (z: number, y: number, s: number) => {
    const g = new THREE.Group(); g.position.set(0, y, z); g.scale.setScalar(s); root.add(g); const red = toon(0xd9432f), blk = toon(0x2a2224);
    for (const x of [-1.6, 1.6]) { g.add(C(0.17, 0.2, 3.6, red, x, 1.8, 0, 16)); g.add(C(0.24, 0.24, 0.3, blk, x, 0.15, 0, 16)); }
    const kasagi = B(4.8, 0.26, 0.4, blk, 0, 3.75, 0, 0.05); g.add(kasagi); g.add(B(4.4, 0.22, 0.34, red, 0, 3.52, 0, 0.04)); g.add(B(3.9, 0.2, 0.26, red, 0, 3.0, 0, 0.04));
    g.add(B(0.18, 0.5, 0.22, red, 0, 3.25, 0, 0.02)); return g;
  };
  torii(9.2, 0, 1); torii(2.2, 2.0, 0.85);
  // 石灯笼（夜里点亮）
  const lanternLights: THREE.Mesh[] = [];
  for (const z of [0, -4]) for (const x of [-2.6, 2.6]) {
    const g = new THREE.Group(); g.position.set(x, 2.0, z); root.add(g);
    g.add(B(0.5, 0.2, 0.5, stoneM, 0, 0.1, 0, 0.03)); g.add(C(0.1, 0.12, 0.8, stoneM, 0, 0.6, 0, 8)); g.add(B(0.45, 0.4, 0.45, stoneM, 0, 1.2, 0, 0.03));
    const fire = panel(0.24, 0.22, glow(0xffb45a, 1.0), 0, 1.2, 0.231, 0); g.add(fire); lanternLights.push(fire);
    const roof = M(new THREE.ConeGeometry(0.45, 0.3, 4), stoneM, 0, 1.55, 0); roof.rotation.y = Math.PI / 4; g.add(roof);
  }
  // 手水舍（石槽 + 竹筒 + 小屋顶）
  const temizu = new THREE.Group(); temizu.position.set(-5, 2.0, -3); root.add(temizu);
  temizu.add(B(1.6, 0.6, 0.8, stoneM, 0, 0.3, 0, 0.05)); temizu.add(decal(1.4, 0.6, new THREE.MeshToonMaterial({ color: 0x6aa0c8, transparent: true, opacity: 0.85 }), 0, 0.603, 0));
  for (const x of [-0.9, 0.9]) for (const z of [-0.5, 0.5]) temizu.add(C(0.06, 0.06, 2.2, toon(0x8a5a3a), x, 1.1, z, 8));
  const tr = B(2.4, 0.12, 1.6, toon(0x4a4a52), 0, 2.25, 0, 0.03); temizu.add(tr);
  const bamboo = C(0.03, 0.03, 0.6, toon(0x9ac06a), 0.4, 0.75, 0, 8, false); bamboo.rotation.z = Math.PI / 2.4; temizu.add(bamboo);
  // 拜殿：木柱 + 大屋顶 + 赛钱箱 + 铃绳
  const hall = new THREE.Group(); hall.position.set(0, 2.0, -14); root.add(hall);
  const woodD = toon(0x8a5a3a, plankTex('#8a5a3a', [1, 1], true)), woodL = toon(0xc49a6c, plankTex('#c49a6c'));
  hall.add(B(8, 0.5, 6, stoneM, 0, 0.25, 0, 0.04)); hall.add(B(7.6, 0.12, 5.6, woodL, 0, 0.56, 0, 0.02));
  for (const x of [-3.4, -1.2, 1.2, 3.4]) for (const z of [-2.4, 2.4]) hall.add(C(0.16, 0.16, 3.0, woodD, x, 2.1, z, 12));
  hall.add(B(7.4, 2.4, 0.12, toon(0xf4ecdc), 0, 2.0, -2.5, 0.01));
  for (const x of [-2.3, 0, 2.3]) hall.add(B(2.0, 2.4, 0.08, toon(0xffffff, plankTex('#efe4cf', [1, 1], true)), x, 2.0, -2.3, 0.01));
  const roofG = new THREE.Group(); roofG.position.y = 3.7; hall.add(roofG);
  for (const s of [-1, 1]) { const r = B(9.6, 0.22, 4.4, toon(0x3c4450), 0, 0.85, s * 1.75, 0.05); r.rotation.x = s * 0.48; roofG.add(r); }
  roofG.add(B(9.8, 0.3, 0.4, toon(0x2e343e), 0, 1.75, 0, 0.05));
  hall.add(B(7.8, 0.3, 0.3, toon(0xd9432f), 0, 3.6, 2.5, 0.03));
  // 檐下格栅、横梁和灯笼
  hall.add(lanternString(V(-3.4, 3.5, 2.75), V(3.4, 3.5, 2.75), 5, [0xe85c42, 0xffdb9d]));
  for (const y of [1.1, 2.3, 3.2]) hall.add(F(7.3, 0.08, 0.12, woodD, 0, y, -2.12, false));
  for (const x of [-3.4, -1.2, 1.2, 3.4]) hall.add(F(0.52, 0.15, 0.52, woodL, x, 3.32, 2.4, false));
  groundShadows(root, 2.014, [[0, -14, 8, 6], [-5, -3, 1.8, 0.8], [-5, -8, 1, 0.7],
    [8, -9, 2.7, 2.7], [-2.6, 0, 0.5, 0.5], [2.6, 0, 0.5, 0.5], [-2.6, -4, 0.5, 0.5], [2.6, -4, 0.5, 0.5]]);
  const box = B(1.4, 0.6, 0.6, woodD, 0, 0.92, 3.4, 0.02); hall.add(box);
  for (let i = 0; i < 6; i++) hall.add(B(0.05, 0.03, 0.52, toon(0x5a3a22), -0.6 + i * 0.24, 1.23, 3.4, 0.005));
  const rope = new THREE.Group(); rope.position.set(0, 3.4, 2.7); hall.add(rope);
  rope.add(C(0.04, 0.04, 2.0, toon(0xf0e0c0), 0, -1.0, 0, 8, false)); rope.add(S(0.17, toon(0xe0b84a), 0, 0.05, 0));
  for (let i = 0; i < 3; i++) rope.add(C(0.02, 0.02, 2.0, toon([0xd9432f, 0xffffff, 0x3a6ad6][i]), (i - 1) * 0.06, -1.0, 0.04, 6, false));
  // 注连绳的神木
  const tree = new THREE.Group(); tree.position.set(8, 2.0, -9); root.add(tree);
  tree.add(C(0.7, 0.95, 5, toon(0x6a4a34), 0, 2.5, 0, 16));
  for (let i = 0; i < 6; i++) { const c = S(1.6 + rnd() * 0.8, toon(0x4f7f3e), (rnd() - 0.5) * 2.4, 5.4 + rnd() * 1.8, (rnd() - 0.5) * 2.4); c.castShadow = true; tree.add(c); }
  const rope2 = M(new THREE.TorusGeometry(0.88, 0.07, 8, 32), toon(0xf0e0c0), 0, 2.2, 0, false); rope2.rotation.x = Math.PI / 2; tree.add(rope2);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const sh = panel(0.12, 0.3, toon(0xffffff, null, { side: THREE.DoubleSide }), Math.cos(a) * 0.92, 1.95, Math.sin(a) * 0.92, -a + Math.PI / 2); tree.add(sh); }
  // 绘马架（挂上去的绘马会越来越多）
  const emaRack = new THREE.Group(); emaRack.position.set(5, 2.0, -3); root.add(emaRack);
  for (const x of [-1.2, 1.2]) emaRack.add(C(0.05, 0.05, 1.8, woodD, x, 0.9, 0, 8));
  for (const y of [1.0, 1.4, 1.75]) { const bar = C(0.025, 0.025, 2.5, woodD, 0, y, 0, 6); bar.rotation.z = Math.PI / 2; emaRack.add(bar); }
  emaRack.add(B(2.8, 0.1, 0.5, toon(0x3c4450), 0, 1.95, 0, 0.02));
  const emaTex = paint(128, 96, c => { c.fillStyle = '#e8c99a'; c.beginPath(); c.moveTo(0, 30); c.lineTo(64, 0); c.lineTo(128, 30); c.lineTo(128, 96); c.lineTo(0, 96); c.fill(); c.fillStyle = '#d9432f'; c.beginPath(); c.arc(64, 58, 20, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(64, 58, 8, 0, 7); c.fill(); });
  const emaMat = toon(0xffffff, emaTex, { transparent: true, alphaTest: 0.5, side: THREE.DoubleSide });
  const emas: THREE.Mesh[] = [];
  for (let i = 0; i < 24; i++) { const e = panel(0.22, 0.16, emaMat, -1.05 + (i % 8) * 0.3, [0.9, 1.3, 1.65][Math.floor(i / 8)], 0.04, (rnd() - 0.5) * 0.2); e.visible = false; emaRack.add(e); emas.push(e); }
  // 抽签箱
  const omi = new THREE.Group(); omi.position.set(-5, 2.0, -8); root.add(omi);
  omi.add(B(0.9, 1.0, 0.6, woodD, 0, 0.5, 0, 0.02)); omi.add(B(0.3, 0.45, 0.3, toon(0xd9432f), 0, 1.22, 0, 0.03));
  omi.add(panel(0.5, 0.3, toon(0xffffff, signTex('#f4ecdc', '#d9432f', 'star')), 0, 0.6, 0.31, 0));
  // 周围的树林
  const trees: THREE.Group[] = [];
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; const t = makeStreetTree(1.2 + rnd() * 0.5); t.position.set(Math.cos(a) * 14, 2.0, -8 + Math.sin(a) * 10); if (Math.abs(Math.cos(a) * 14) < 3 && Math.sin(a) > 0) continue; tagAll(t); root.add(t); trees.push(t); }
  shrineGarden(root, trees);
  root.add(skyline(60, 18, 1.3, 0x5f8a48));
  wall(root, 40, 0.4, 0, 11); wall(root, 0.4, 50, -15, 0); wall(root, 0.4, 50, 15, 0); wall(root, 40, 0.4, 0, -19.5);
  wall(root, 12, 0.4, -8.5, 2.6); wall(root, 12, 0.4, 8.5, 2.6);
  point(root, 0xffc27a, 1.0, 7, 0, 4.2, -10.5);
  const w = (x: number, y: number, z: number) => V(O.x + x, O.y + y, O.z + z);
  return {
    root, spawn: w(0, 0, 10.2), yaw: Math.PI, profile: 'outdoor', fog: [0xcfa8a8, 24, 70],
    spots: { exit: w(0, 0, 10.6), temizu: w(-5, 2, -2.2), bell: w(0, 2.0, -10.4), omikuji: w(-5, 2, -7.2), ema: w(5, 2, -2.3), tree: w(6.8, 2, -8.2) },
    objs: { rope, emaRack, ...Object.fromEntries(emas.map((e, i) => ['ema' + i, e])), lanterns: Object.assign(new THREE.Group(), { userData: { list: lanternLights } }) },
  };
}

// ============================================================ 晾衣台（从卧室窗户爬出去）
export function buildRoof(O: THREE.Vector3): Place {
  const root = new THREE.Group(); root.position.copy(O);
  // 屋顶的一块木平台（y = 0），四周是瓦屋顶斜面和栏杆；远处是城市和高架电车
  root.add(F(4.6, 0.12, 3.4, toon(0xffffff, plankTex('#a98060', [1.5, 1])), 0, -0.06, 0));
  const tileM = toon(0xffffff, paint(256, 256, c => { c.fillStyle = '#4a5260'; c.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 32) { c.fillStyle = 'rgba(255,255,255,0.08)'; c.fillRect(0, y, 256, 6); for (let x = (y / 32 % 2) * 16; x < 256; x += 32) { c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(x, y, 2, 32); } } }));
  (tileM.map as THREE.Texture).wrapS = (tileM.map as THREE.Texture).wrapT = THREE.RepeatWrapping; (tileM.map as THREE.Texture).repeat.set(4, 2);
  for (const [x, z, w2, d, rx, rz] of [[0, -3.4, 12, 3.6, -0.42, 0], [0, 3.4, 12, 3.6, 0.42, 0], [-4.8, 0, 3.6, 3.4, 0, 0.42], [4.8, 0, 3.6, 3.4, 0, -0.42]] as const) {
    const r = F(w2, 0.1, d, tileM, x, -0.9, z, false); r.rotation.set(rx, 0, rz); root.add(r);
  }
  const rail = surface('metal', 0x6a7480);
  for (let x = -2.2; x <= 2.2; x += 0.4) for (const z of [-1.65, 1.65]) root.add(C(0.02, 0.02, 0.9, rail, x, 0.45, z, 6));
  for (let z = -1.6; z <= 1.6; z += 0.4) for (const x of [-2.25, 2.25]) root.add(C(0.02, 0.02, 0.9, rail, x, 0.45, z, 6));
  for (const z of [-1.65, 1.65]) root.add(F(4.6, 0.05, 0.05, rail, 0, 0.9, z)); for (const x of [-2.25, 2.25]) root.add(F(0.05, 0.05, 3.3, rail, x, 0.9, 0));
  wall(root, 5, 0.3, 0, -1.8); wall(root, 5, 0.3, 0, 1.8); wall(root, 0.3, 4, -2.4, 0); wall(root, 0.3, 4, 2.4, 0);
  // 晾衣竿 + 两件衣服（宝蓝外套、奶油毛衣）+ 窗户（回卧室）
  for (const x of [-1.8, 1.8]) root.add(C(0.03, 0.03, 1.9, toon(0x9aa0a8), x, 0.95, -1.2, 8));
  const pole = C(0.02, 0.02, 3.8, toon(0xc8ccd2), 0, 1.85, -1.2, 8, false); pole.rotation.z = Math.PI / 2; root.add(pole);
  const cloth = (x: number, col: number) => {
    const fabric = paint(256, 256, c => {
      const seam = c.createLinearGradient(0, 0, 256, 0);
      ['#b3a4ad', '#f9eee7', '#bcb6c5', '#ffffff', '#c8bfd1', '#f6eff3', '#a4a5bc'].forEach((color, i) => seam.addColorStop(i / 6, color));
      c.fillStyle = seam;
      c.beginPath(); c.moveTo(42, 28); c.lineTo(96, 7); c.quadraticCurveTo(128, 35, 160, 7);
      for (const [u, v] of [[214, 28], [256, 166], [218, 176], [191, 94], [204, 229], [52, 229], [65, 94], [38, 176], [0, 166]]) c.lineTo(u, v);
      c.closePath(); c.fill(); c.clip();
      c.fillStyle = '#62567250'; c.fillRect(0, 208, 256, 24); c.fillRect(0, 148, 46, 34); c.fillRect(210, 148, 46, 34);
      c.strokeStyle = '#786c93'; c.lineWidth = 7;
      c.beginPath(); c.arc(128, 0, 37, 0, Math.PI); c.stroke();
      if (x < 0) { c.fillStyle = '#fff'; c.fillRect(126, 36, 5, 193); c.fillRect(149, 82, 28, 11); }
    });
    const weave = surface('fabric', col, fabric);
    weave.side = THREE.DoubleSide; weave.alphaTest = 0.45;
    const c = M(new THREE.PlaneGeometry(0.67, 0.73, 6, 6), weave, x, 1.48, -1.2, false);
    for (const dx of [-0.14, 0.14]) root.add(F(0.028, 0.11, 0.05, toon(0xc1a27e), x + dx, 1.82, -1.2, false));
    root.add(c); return c;
  };
  groundShadows(root, 0, [[-0.5, 0.6, 0.5, 0.5], [0.5, 0.6, 0.5, 0.5], [1.8, 1.2, 0.25, 0.25]]);
  const c1 = cloth(-0.6, 0x3f6fd0), c2 = cloth(0.5, 0xf4ead8);
  root.add(B(1.2, 1.3, 0.1, toon(0xf6efe4), 0, 0.65, 1.75, 0.02));
  const sill = surface('wood', 0x9b6857);
  const glass = surface('glass', 0xffdc99);
  glass.emissive.set(0x85572e);
  for (const side of [-1, 1]) {
    const pane = B(1.06, 1.12, .02, glass, 0, .69, 1.75 + side * .064, .006, false);
    root.add(pane);
    for (const x of [-.52, 0, .52]) root.add(F(.045, 1.14, .04, sill, x, .69, 1.75 + side * .087, false));
    for (const y of [.14, .74, 1.24]) root.add(F(1.08, .045, .04, sill, 0, y, 1.75 + side * .087, false));
  }
  root.add(B(1.34, .08, .32, sill, 0, 1.32, 1.75, .015, false));
  terrace(root);
  // 两个坐垫 + 小盆栽 + 一盏小夜灯
  for (const x of [-0.5, 0.5]) root.add(B(0.5, 0.08, 0.5, toon(x < 0 ? 0xf3b6c8 : 0xbcd4f6), x, 0.04, 0.6, 0.04, false));
  root.add(C(0.12, 0.1, 0.22, toon(0xb86b4b), 1.8, 0.11, 1.2, 12)); const leaves = bush(0.18, 0x6aa04e); leaves.position.set(1.8, 0.2, 1.2); tagAll(leaves, false); root.add(leaves);
  root.add(S(0.07, glow(0xffc27a, 1.8), -1.8, 0.1, 1.2)); point(root, 0xffc27a, 0.6, 3, -1.8, 0.4, 1.2);
  // 远景：城市 + 高架电车（亮着窗的车厢沿轨道开过去）
  root.add(skyline(48, 30, 0.2, 0x6a6e7a, -7, -7));
  const track = F(120, 0.3, 0.8, toon(0x5a5e6a), 0, 2, -22, false); root.add(track);
  for (let x = -60; x <= 60; x += 6) root.add(F(0.5, 9, 0.5, toon(0x5a5e6a), x, -2.5, -22, false));
  const train = new THREE.Group(); train.position.set(-80, 2.6, -22); root.add(train);
  for (let i = 0; i < 4; i++) { train.add(F(5.2, 1.0, 0.9, toon(0xe8e8ec), i * 5.4, 0, 0, false)); train.add(F(4.6, 0.32, 0.92, glow(0xffe2b0, 1.4), i * 5.4, 0.12, 0, false)); }
  // 星星（夜里显示）
  const stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 500 * 3 }, (_, i) => { const k = i % 3; if (k === 1) return 20 + rnd() * 40; return (rnd() - 0.5) * 160; }), 3)),
    new THREE.PointsMaterial({ color: new THREE.Color(1.4, 1.4, 1.5), size: 0.35, toneMapped: false, sizeAttenuation: true, fog: false }));
  stars.visible = false; stars.userData.keepMat = true; stars.userData.noCollide = true; root.add(stars);
  const w = (x: number, y: number, z: number) => V(O.x + x, O.y + y, O.z + z);
  return {
    root, spawn: w(0, 0, 1.1), yaw: Math.PI, profile: 'outdoor', fog: [0xd6a6aa, 40, 110],
    spots: { exit: w(0, 0, 1.35), cushion: w(0, 0, 0.45), laundry: w(0, 0, -0.75) },
    objs: { train, stars },
    anim: (dt, t) => {
      train.position.x += dt * 9; if (train.position.x > 80) train.position.x = -100;
      for (const [c, k] of [[c1, 0], [c2, 1.3]] as const) { const p = c.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setZ(i, Math.sin(t * 2.2 + p.getX(i) * 4 + k) * 0.04 * (0.35 - y)); } p.needsUpdate = true; }
    },
  };
}

// ============================================================ 海边
export function buildBeach(O: THREE.Vector3): Place {
  const root = new THREE.Group(); root.position.copy(O);
  root.add(F(80, 0.2, 30, toon(0xffffff, sandTex([16, 6])), 0, -0.1, -4));
  // 退潮时露出来的沙洲（通往小礁石）
  const bar = F(2.2, 0.2, 14, toon(0xffffff, sandTex([1, 3])), 6, -0.12, 17); root.add(bar);
  const reef = new THREE.Group(); reef.position.set(6, 0, 25); root.add(reef);
  for (let i = 0; i < 7; i++) { const r = M(new THREE.DodecahedronGeometry(0.8 + rnd() * 0.9, 0), toon(0x6a6460), (rnd() - 0.5) * 3, 0.2, (rnd() - 0.5) * 3); r.scale.y = 0.6; reef.add(r); }
  reef.add(F(3.2, 0.5, 3.2, toon(0x7a726a), 0, 0.15, 0));
  const water = sea(160, 90, 0x5a8ec4); water.position.set(0, 0.02, 56); root.add(water);
  const { foam, animate } = shore(root, water);
  const wet = paint(8, 128, c => {
    const grad = c.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, '#76505100'); grad.addColorStop(1, '#76505196');
    c.fillStyle = grad; c.fillRect(0, 0, 8, 128);
  });
  root.add(decal(80, 6, toon(0xffffff, wet, { transparent: true, depthWrite: false }), 0, 0.004, 8));
  groundShadows(root, 0, [[-8, 2, 1.7, 1.7], [0, -13, 5, 3], [3.2, -11.6, 1.3, 0.8]]);
  // 防波堤（消波块一排）
  for (let i = 0; i < 14; i++) { const tp = new THREE.Group(); tp.position.set(-30 + i * 1.6, 0.4, 13 + (i % 2) * 0.6); tp.rotation.set(rnd(), rnd() * 3, rnd()); root.add(tp); for (let k = 0; k < 4; k++) { const arm = C(0.18, 0.3, 1.0, toon(0xb5b0a6), 0, 0, 0, 8); arm.rotation.set([0, 1.9, 1.9, 1.9][k], [0, 0, 2.1, 4.2][k], 0); arm.translateY(0.4); tp.add(arm); } }
  // 救生瞭望台
  const tower = new THREE.Group(); tower.position.set(-8, 0, 2); root.add(tower);
  for (const x of [-0.6, 0.6]) for (const z of [-0.6, 0.6]) tower.add(C(0.06, 0.06, 2.4, toon(0xffffff), x, 1.2, z, 8));
  tower.add(B(1.6, 0.1, 1.6, toon(0xe85d4a), 0, 2.4, 0, 0.02)); tower.add(B(1.4, 0.6, 0.06, toon(0xffffff), 0, 2.75, 0.7, 0.01));
  const um = M(new THREE.ConeGeometry(1.1, 0.5, 12, 1, true), toon(0xe85d4a, null, { side: THREE.DoubleSide }), 0, 3.6, 0, false); tower.add(um);
  // 松树一排（日本海边）
  for (let i = 0; i < 9; i++) { const g = new THREE.Group(); g.position.set(-32 + i * 8 + rnd() * 2, 0, -14 + rnd() * 2); root.add(g); const tr = C(0.18, 0.26, 4.2, toon(0x6a4a34), 0, 2.1, 0, 10); tr.rotation.z = (rnd() - 0.5) * 0.3; g.add(tr); for (let k = 0; k < 4; k++) { const c = M(new THREE.SphereGeometry(1.2, 12, 8), toon(0x3f6a3a), (rnd() - 0.5) * 2, 3.6 + k * 0.5, (rnd() - 0.5) * 2, false); c.scale.y = 0.4; g.add(c); } }
  // 海边的小车站（回去坐车）+ 自动贩卖机
  const hut = new THREE.Group(); hut.position.set(0, 0, -13); root.add(hut);
  hut.add(B(5, 2.8, 3, toon(0xffffff, plankTex('#e9dfcf', [2, 1], true)), 0, 1.4, 0, 0.03)); const hr = B(5.8, 0.2, 3.8, toon(0x3c6a8a), 0, 2.95, 0, 0.03); hut.add(hr);
  hut.add(B(1.2, 2.1, 0.08, toon(0x5a4a3a), 0, 1.05, 1.52, 0.02)); hut.add(panel(1.6, 0.5, glowTexMat(signTex('#3c6a8a', '#fff', 'train'), 1.0), 0, 2.5, 1.53, 0));
  const vm = makeVendingMachine(); vm.position.set(3.2, 0, -11.6); vm.rotation.y = 0; tagAll(vm); root.add(vm);
  // 贝壳（玩法里随机出现）
  const shellTypes = [0xffd6e0, 0xfff1c1, 0xd6eaff, 0xf6d1ff, 0xffe0c2];
  const shells: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) { const s = M(new THREE.SphereGeometry(0.08, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), toon(shellTypes[i % 5]), 0, 0.01, 0, false); s.scale.set(1, 0.5, 1.2); s.visible = false; root.add(s); shells.push(s); }
  wall(root, 80, 0.4, 0, -15.5); wall(root, 0.4, 40, -36, 0); wall(root, 0.4, 40, 36, 0);
  // 海里的墙：涨潮时沙洲被淹，玩法里会把人推回岸上；这里只挡住大海
  wall(root, 33, 0.4, -19.5, 12.4); wall(root, 33, 0.4, 25.5, 12.4); wall(root, 4, 0.4, 6, 28.5); wall(root, 0.4, 16, 4.6, 20); wall(root, 0.4, 16, 7.4, 20);
  const w = (x: number, y: number, z: number) => V(O.x + x, O.y + y, O.z + z);
  return {
    root, spawn: w(0, 0, -8.5), yaw: 0, profile: 'outdoor', fog: [0xe0aaa0, 40, 140],
    spots: { exit: w(0, 0, -11.2), vending: w(3.2, 0, -10.8), tower: w(-8, 0, 3.4), reef: w(6, 0.4, 24) },
    objs: { water, foam, bar, ...Object.fromEntries(shells.map((s, i) => ['shell' + i, s])) },
    anim: (dt, t) => { animate(t); water.userData.time.value = t; },
  };
}
export { figure, stall, lanternString, brickTex, signTex };
