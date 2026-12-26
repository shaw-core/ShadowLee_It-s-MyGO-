// ============================================================
// 街道上新加的东西：各个去处的入口、流浪猫、熊猫爪印、拍照点、会闪的路灯、公交车、自行车、
// 夏日祭的灯笼和摊位、踢罐用的易拉罐、快递箱
// 街道坐标：南北向马路 x -4..3.5（z 往南到 +15），东西向马路 z -21..-13.5；自家在马路东边
// ============================================================
import * as THREE from 'three';
import { M, B, F, C, S, decal, panel, glow, tagAll, toon, rnd, paint, signTex, concreteTex, lanternString, stall, figure, groundShadows } from './kit';
import { details, type Detail } from '../roomDetails';
import { surface } from '../surface';
import { makeStreetLamp, makeStreetTree } from '../streetProps';
import { makeCat } from './placesNear';
import { pedestrian } from './pedestrians';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const glowT = (t: THREE.Texture, k = 1.05) => new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(k, k, k), toneMapped: false });

export interface StreetExtras {
  root: THREE.Group;
  spots: Record<string, THREE.Vector3>;
  objs: Record<string, THREE.Object3D>;
  catSpots: THREE.Vector3[];
  festival: THREE.Group;
}

/** 从街上能看到的灯带、货架和透视地砖，复用店内的包装配色。 */
function shopWindow() {
  return paint(768, 384, c => {
    const background = c.createLinearGradient(0, 0, 0, 384);
    background.addColorStop(0, '#8395ae'); background.addColorStop(0.35, '#efdec0');
    background.addColorStop(0.65, '#c7bda8'); background.addColorStop(1, '#898ba1');
    c.fillStyle = background; c.fillRect(0, 0, 768, 384);
    c.fillStyle = '#fff1cb';
    for (let i = 0; i < 4; i++) c.fillRect(28 + 192 * i, 38, 136, 10);
    c.strokeStyle = '#61587159'; c.lineWidth = 2;
    for (let i = -4; i <= 4; i++) {
      c.beginPath(); c.moveTo(384 + i * 32, 228); c.lineTo(384 + i * 94, 384); c.stroke();
    }
    for (const y of [245, 264, 288, 324, 375]) c.fillRect(0, y, 768, 1);
    const colors = ['#e88361', '#e9b851', '#5696c5', '#4eaa97', '#f6ede0'];
    for (const x of [0, 528]) {
      c.fillStyle = '#45445c'; c.fillRect(x, 129, 240, 219);
      for (let row = 0; row < 4; row++) {
        const y = 171 + row * 50;
        for (let i = 0; i < 15; i++) {
          const h = 32 + 5 * Math.sin(Math.floor(i / 3) + row);
          c.fillStyle = colors[(Math.floor(i / 3) + row) % colors.length]; c.fillRect(x + 16 * i, y - h, 14, h);
          c.fillStyle = '#ffffff95'; c.fillRect(x + 16 * i, y - 24, 14, 8);
        }
        c.fillStyle = '#f1e6ce'; c.fillRect(x, y, 240, 8);
      }
    }
    c.fillStyle = '#e5edf724';
    for (const x of [55, 312, 610]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 90, 0); c.lineTo(x - 45, 384); c.lineTo(x - 135, 384); c.fill(); }
  });
}

export function buildStreetExtras(): StreetExtras {
  const root = new THREE.Group(); root.name = 'street_extras';
  const objs: Record<string, THREE.Object3D> = {};

  // ---- 地铁站入口（东西向马路的东头，x ≈ 16）：下沉楼梯口 + 玻璃雨棚 + 亮着的站牌 ----
  const sub = new THREE.Group(); sub.position.set(16.2, 0, -17.2); root.add(sub);
  sub.add(F(2.6, 0.9, 0.2, toon(0xffffff, concreteTex('#cfc9be')), 0, 0.45, -1.6)); sub.add(F(2.6, 0.9, 0.2, toon(0xffffff, concreteTex('#cfc9be')), 0, 0.45, 1.6));
  sub.add(F(0.2, 0.9, 3.4, toon(0xffffff, concreteTex('#cfc9be')), 1.3, 0.45, 0));
  const steps = paint(384, 416, c => {
    c.fillStyle = '#51596c'; c.fillRect(0, 0, 384, 416);
    for (let i = 0; i < 8; i++) {
      const x = 384 * (1 - (1 - i / 8) ** 2);
      c.fillStyle = '#bdc7c9'; c.fillRect(x, 0, 4, 416);
      c.fillStyle = '#333349'; c.fillRect(x + 4, 0, 6, 416);
    }
    const depth = c.createLinearGradient(0, 0, 384, 0);
    depth.addColorStop(0, '#1c254100'); depth.addColorStop(1, '#171726e0');
    c.fillStyle = depth; c.fillRect(0, 0, 384, 416);
  });
  sub.add(decal(2.42, 3.02, toon(0xffffff, steps), 0, 0.026, 0));
  const frame: Detail[] = [[-1.42, 0.03, 0, 0.28, 0.014, 2.9, 0xeab438]];
  for (const z of [-1.61, 1.61]) {
    frame.push([0, 2.55, z, 2.94, 0.125, 0.09, 0x526572], [0, 0.94, z, 2.6, 0.08, 0.26, 0x687887],
      [0, 0.65, z, 2.62, 0.094, 0.208, 0x379367]);
    const rail = C(0.032, 0.032, 2.4, surface('metal', 0xdbe4eb), 0, 0.57, z * 0.89, 12, false);
    rail.rotation.z = Math.PI / 2 - 0.27; sub.add(rail);
    for (const x of [-0.84, 0.84]) frame.push([x, 0.56 - 0.28 * x, z * 0.93, 0.032, 0.038, 0.18, 0x8f989e]);
  }
  for (const x of [-1.35, -0.45, 0.45, 1.35]) frame.push([x, 2.56, 0, 0.06, 0.096, 3.62, 0x768799]);
  frame.push([-1.367, 2.29, 0, 0.09, 0.47, 3.29, 0x236b57]);
  details(sub, frame);
  sub.add(panel(0.79, 0.42, glowT(signTex('#26715b', '#fff', 'train')), -1.418, 2.29, 0, -Math.PI / 2));
  const steel = surface('metal', 0x728897);
  for (const [x, z] of [[-1.2, -1.6], [-1.2, 1.6], [1.2, -1.6], [1.2, 1.6]]) sub.add(C(0.05, 0.05, 2.6, steel, x, 1.3, z, 8));
  sub.add(M(new THREE.BoxGeometry(2.8, 0.05, 3.6), surface('glass', 0xbdddf2, null, 0.33), 0, 2.62, 0, false, false));
  const pole = new THREE.Group(); pole.position.set(-1.6, 0, 2.2); sub.add(pole);
  pole.add(C(0.06, 0.06, 2.6, toon(0x5a6a7a), 0, 1.3, 0, 8)); pole.add(B(0.7, 0.7, 0.12, glowT(signTex('#2f9e6e', '#fff', 'train'), 1.15), 0, 2.8, 0, 0.04));
  // ---- 便利店门面（停车场西边那栋楼的东墙，x = -16.2）----
  const kb = new THREE.Group(); kb.position.set(-16.15, 0, -8.6); kb.rotation.y = Math.PI / 2; root.add(kb);
  kb.add(panel(5.35, 2.48, glowT(shopWindow(), 0.8), 0, 1.25, 0.024));
  kb.add(panel(5.35, 2.48, surface('glass', 0xaff0ff, null, 0.18), 0, 1.25, 0.038));
  const surround: Detail[] = [[0, 1.25, 0.077, 0.05, 2.46, 0.06, 0xcddbe5],
    [0, 0.06, 0.08, 5.36, 0.12, 0.06, 0x9aadb7], [0, 2.17, 0.08, 5.36, 0.064, 0.06, 0xb3c1c9],
    [0, 2.513, 0.31, 5.6, 0.045, 0.68, 0xdfe3e2]];
  for (const s of [-1, 1]) {
    surround.push([s * 0.46, 1.01, 0.065, 0.83, 0.095, 0.018, 0x2aa588],
      [s * 1.81, 0.25, 0.082, 1.76, 0.42, 0.065, 0xb9c5cd]);
  }
  details(kb, surround);
  kb.add(F(0.3, 0.076, 0.105, surface('metal', 0x566179), 0, 2.25, 0.117, false));
  kb.add(F(5.6, 0.7, 0.3, toon(0xffffff), 0, 2.85, 0.15)); kb.add(panel(5.4, 0.6, glowT(signTex('#ffffff', '#222', 'konbini'), 1.15), 0, 2.85, 0.31, 0));
  for (const x of [-2.7, -0.9, 0.9, 2.7]) kb.add(F(0.12, 2.5, 0.12, toon(0x9aa0a8), x, 1.25, 0.06));
  kb.add(decal(1.66, 0.88, surface('fabric', 0x4a6578), 0, 0.025, 0.65));
  const kbl = new THREE.PointLight(0xeaf4ff, 1.6, 7, 2); kbl.position.set(0, 1.6, 1.4); kb.add(kbl);
  // ---- 公园入口（南北向马路的南头）：拱形铁门 + 花坛 ----
  const park = new THREE.Group(); park.position.set(-0.3, 0, 13.6); root.add(park);
  for (const x of [-2.0, 2.0]) { park.add(B(0.5, 1.5, 0.5, toon(0xffffff, concreteTex('#d7d1c6')), x, 0.75, 0, 0.04)); }
  const arch = M(new THREE.TorusGeometry(2.0, 0.06, 8, 32, Math.PI), toon(0x4a7a4a), 0, 1.5, 0, false); park.add(arch);
  park.add(B(1.2, 0.5, 0.08, glowT(signTex('#4a7a4a', '#fff', 'star'), 1.0), 0, 3.0, 0, 0.03, false));
  for (const x of [-3.0, 3.0]) { const t = makeStreetTree(0.8); t.position.set(x, 0, 0.6); tagAll(t); park.add(t); }
  const trim: Detail[] = [];
  for (const s of [-1, 1]) {
    trim.push([2 * s, 1.53, 0, 0.61, 0.09, 0.61, 0xe9dbc4], [2 * s, 0.08, 0, 0.6, 0.16, 0.6, 0x9a9384]);
    for (const y of [0.35, 1.05]) trim.push([2.62 * s, y, 0, 0.8, 0.04, 0.04, 0x477455]);
    for (let i = 0; i < 6; i++) trim.push([(2.3 + i * 0.14) * s, 0.6, 0, 0.028, 1.2, 0.028, 0x477455]);
  }
  details(park, trim);
  park.add(M(new THREE.TorusGeometry(1.84, 0.025, 6, 32, Math.PI), surface('metal', 0x68a874), 0, 1.5, 0, false));
  // ---- 河堤入口（东西向马路北边的人行道，x ≈ 9）：水泥台阶往上 + 蓝色指示牌 ----
  const river = new THREE.Group(); river.position.set(9.4, 0, -22.6); root.add(river);
  for (let i = 0; i < 4; i++) river.add(F(2.2, 0.12, 0.3, toon(0xffffff, concreteTex('#c9c2b6')), 0, 0.06 + i * 0.12, 0.45 - i * 0.3, false));
  river.add(C(0.05, 0.05, 2.2, toon(0x5a6a7a), 1.4, 1.1, 0.4, 8)); river.add(B(0.8, 0.5, 0.06, glowT(signTex('#3a78d6', '#fff', 'wave'), 1.0), 1.4, 2.2, 0.4, 0.02));
  for (const s of [-1, 1]) {
    for (const z of [-0.45, 0.45]) river.add(C(0.029, 0.029, 1.05 - z * 0.4, surface('metal', 0xb7c5d9), 1.04 * s, 0.525 - z * 0.2, z, 10, false));
    const rail = C(0.038, 0.038, 1.36, surface('metal', 0x6e9ec9), 1.04 * s, 1.05, 0, 10, false);
    rail.rotation.x = Math.PI / 2 + Math.atan(0.4); river.add(rail);
  }
  // ---- 去神社的小路（东西向马路的西头）：小鸟居 + 石灯笼 ----
  const sh = new THREE.Group(); sh.position.set(-21.6, 0, -17.3); sh.rotation.y = Math.PI / 2; root.add(sh);
  const red = surface('wood', 0xd9432f), blk = surface('wood', 0x423338);
  for (const x of [-1.1, 1.1]) sh.add(C(0.1, 0.12, 2.6, red, x, 1.3, 0, 12));
  sh.add(B(3.0, 0.18, 0.28, blk, 0, 2.7, 0, 0.03)); sh.add(B(2.6, 0.14, 0.2, red, 0, 2.2, 0, 0.03));
  for (const x of [-1.8, 1.8]) { sh.add(B(0.3, 0.6, 0.3, toon(0xb9b2a4), x, 0.3, 0.6, 0.03)); sh.add(panel(0.16, 0.16, glow(0xffb45a, 1.0), x, 0.45, 0.76, 0)); }

  // 入口石灯笼的底座、灯室和石笠。暖色灯格本身发光，不再额外加灯。
  const stone = toon(0xffffff, concreteTex('#ada697'));
  for (const x of [-1.8, 1.8]) {
    sh.add(F(0.46, 0.10, 0.46, stone, x, 0.05, 0.6, false));
    sh.add(F(0.4, 0.08, 0.4, stone, x, 0.602, 0.6, false));
    const cap = C(0.055, 0.32, 0.21, stone, x, 0.744, 0.6, 4, false);
    cap.rotation.y = Math.PI / 4; sh.add(cap);
    sh.add(S(0.065, stone, x, 0.875, 0.6));
  }
  details(sh, [[0, 2.43, 0, 0.18, 0.4, 0.12, 0xc23e32], [0, 2.57, 0, 3, 0.09, 0.24, 0xc23e32],
    [-1.1, 0.14, 0, 0.31, 0.28, 0.31, 0x4a4650], [1.1, 0.14, 0, 0.31, 0.28, 0.31, 0x4a4650]]);
  groundShadows(root, 0, [[-4.65, -4.06, 0.42, 1.35], [3.15, -10.3, 0.7, 0.97], [3.12, -9.56, 0.32, 0.32],
    [16.2, -17.2, 2.6, 3.4], [-21.6, -16.2, 0.36, 0.36], [-21.6, -18.4, 0.36, 0.36]]);

  // ---- 流浪猫（几处墙头 / 树池边轮流出现）----
  const cat = makeCat(0x9a9aa2); tagAll(cat, false); cat.visible = false; root.add(cat); objs.cat = cat;
  const catSpots = [V(4.25, 1.38, -3.2), V(-4.2, 0.0, 0.8), V(2.9, 0.82, -12.4), V(-6.4, 0.0, -11.4), V(10.6, 0.0, -14.0)];
  // 回家后睡在沙发上的那只（只在一楼显示，home.ts 管）

  // ---- 熊猫爪印：从贩卖机背后一路穿过马路，通到公交站背后，那里藏着一个熊猫摆件 ----
  const pawTex = paint(64, 64, c => { c.fillStyle = 'rgba(40,36,44,0.55)'; c.beginPath(); c.ellipse(32, 40, 13, 11, 0, 0, 7); c.fill(); for (const [x, y] of [[18, 20], [28, 14], [38, 14], [48, 20]]) { c.beginPath(); c.arc(x, y, 5.5, 0, 7); c.fill(); } });
  const pawM = new THREE.MeshBasicMaterial({ map: pawTex, transparent: true, depthWrite: false });
  const a = V(2.1, 0, -10.9), b = V(-5.5, 0, -5.6);
  for (let i = 0; i < 18; i++) { const t = i / 17; const p = a.clone().lerp(b, t); const side = i % 2 ? 0.12 : -0.12; const dir = Math.atan2(b.x - a.x, b.z - a.z); const d = decal(0.18, 0.18, pawM, p.x + Math.cos(dir) * side, 0.012, p.z - Math.sin(dir) * side, dir + Math.PI); root.add(d); }
  const fig = new THREE.Group(); fig.position.set(-5.6, 0, -5.4); root.add(fig);
  fig.add(S(0.12, toon(0xffffff), 0, 0.12, 0)); fig.add(S(0.09, toon(0xffffff), 0, 0.3, 0));
  for (const x of [-0.07, 0.07]) { fig.add(S(0.035, toon(0x222222), x, 0.38, 0)); fig.add(S(0.022, toon(0x222222), x * 0.6, 0.31, 0.075)); }
  tagAll(fig, false); objs.pandaFigure = fig;

  // ---- 夕阳拍照点（斑马线北头，地上画一个相机框）----
  const camTex = paint(128, 128, c => { c.strokeStyle = 'rgba(255,240,220,0.9)'; c.lineWidth = 8; for (const [x, y, dx, dy] of [[12, 12, 1, 1], [116, 12, -1, 1], [12, 116, 1, -1], [116, 116, -1, -1]]) { c.beginPath(); c.moveTo(x, y + dy * 30); c.lineTo(x, y); c.lineTo(x + dx * 30, y); c.stroke(); } c.fillStyle = 'rgba(255,240,220,0.9)'; c.beginPath(); c.arc(64, 64, 14, 0, 7); c.fill(); });
  root.add(decal(1.1, 1.1, new THREE.MeshBasicMaterial({ map: camTex, transparent: true, depthWrite: false }), -0.4, 0.014, -12.2));

  // ---- 会闪的路灯（公交站南边的第四盏）----
  const fl = makeStreetLamp(); fl.position.set(-4.85, 0, 2.6); fl.rotation.y = Math.PI; tagAll(fl, false); root.add(fl);
  fl.traverse(o => { if ((o as THREE.Mesh).isMesh && ((o as THREE.Mesh).material as THREE.Material).type === 'MeshBasicMaterial') objs.flickerBulb = o; if ((o as THREE.PointLight).isPointLight) objs.flickerLight = o; });

  // ---- 公交车（从北边开过来停在站牌前，再往南开走）----
  const bus = new THREE.Group(); bus.position.set(-2.6, 0, -40); root.add(bus); objs.bus = bus;
  bus.add(B(2.4, 2.7, 9.5, toon(0xf4f1ea), 0, 1.6, 0, 0.18, false));
  bus.add(F(2.42, 0.5, 9.52, toon(0x3a8a5a), 0, 0.75, 0, false)); bus.add(F(2.42, 0.12, 9.52, toon(0xf2b234), 0, 1.08, 0, false));
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) bus.add(panel(1.2, 0.8, glow(0xfff0d8, 1.15), s * 1.215, 2.1, -3.6 + i * 1.4, s * Math.PI / 2));
  bus.add(panel(2.0, 1.0, glow(0xfff0d8, 1.1), 0, 2.1, 4.76, 0));
  for (const z of [-3, 3]) for (const s of [-1, 1]) { const w = C(0.45, 0.45, 0.3, toon(0x222226), s * 1.1, 0.45, z, 16, false); w.rotation.z = Math.PI / 2; bus.add(w); }
  const door = B(0.05, 2.0, 1.1, toon(0x5a6a7a), -1.22, 1.3, 2.6, 0.01, false); bus.add(door); objs.busDoor = door;
  for (const x of [-0.8, 0.8]) bus.add(S(0.12, glow(0xfff4d8, 2.2), x, 0.9, 4.78));
  const bl = new THREE.PointLight(0xfff0d8, 0, 12, 2); bl.position.set(0, 1.2, 6); bus.add(bl); objs.busLight = bl;
  tagAll(bus, false);

  // ---- 自行车（快递冲刺时在东西向马路上来回骑）----
  for (let i = 0; i < 2; i++) {
    const bk = new THREE.Group(); bk.visible = false; root.add(bk); objs['bike' + i] = bk;
    for (const x of [-0.5, 0.5]) { const w = M(new THREE.TorusGeometry(0.32, 0.03, 6, 20), toon(0x222226), x, 0.34, 0, false); bk.add(w); }
    bk.add(B(1.0, 0.04, 0.04, toon(i ? 0x3a78d6 : 0xe85d4a), 0, 0.6, 0, 0.01, false));
    const rider = figure(i ? 0x6a7a5a : 0x7a5a6a, 1.5); rider.position.set(0, 0.3, 0); bk.add(rider);
    tagAll(bk, false);
  }
  // ---- 快递箱（快递冲刺时放到街尾）----
  const parcel = B(0.5, 0.36, 0.4, toon(0xc9a06a), 0, 0.18, 0, 0.02, false); parcel.visible = false; root.add(parcel); objs.parcel = parcel;
  const tape = F(0.52, 0.02, 0.08, toon(0x6a8ac0), 0, 0.37, 0, false); parcel.add(tape);
  // ---- 易拉罐（扭蛋掉出来以后可以踢）+ 回收桶在贩卖机旁（streetProps 里已有，这里只记位置）----
  const can = C(0.035, 0.035, 0.12, toon(0xffffff), 0, 0.06, 0, 12, false); can.visible = false; root.add(can); objs.can = can;

  // ---- 夏日祭：沿马路的灯笼串 + 停车场上一排摊位（夏日祭模式才显示）----
  const festival = new THREE.Group(); festival.visible = false; root.add(festival);
  for (let z = -11; z <= 12; z += 4.5) festival.add(lanternString(V(-4.4, 3.6, z), V(3.4, 3.6, z), 7));
  for (let x = -12; x <= 12; x += 5) festival.add(lanternString(V(x, 3.4, -21.5), V(x + 5, 3.4, -21.5), 6));
  const stalls: [string, string, number, number][] = [['#e85d4a', '#fff4e8', -14.5, -5.0], ['#3a78d6', '#ffffff', -11.6, -5.0], ['#2f9e6e', '#ffffff', -8.7, -5.0], ['#ff9ac8', '#ffffff', -5.8, -5.0]];
  for (const [aa, bb, x, z] of stalls) { const s = stall(aa, bb, 2.4); s.position.set(x, 0, z); s.rotation.y = Math.PI; tagAll(s); festival.add(s); }
  // 捞金鱼的水槽 + 射击摊的靶子
  const tub = B(1.6, 0.4, 0.7, toon(0x3a78d6), -11.6, 0.95, -5.35, 0.04, false); festival.add(tub);
  festival.add(decal(1.5, 0.6, new THREE.MeshToonMaterial({ color: 0x7ac8ff, transparent: true, opacity: 0.85 }), -11.6, 1.16, -5.35));
  const fish: THREE.Object3D[] = [];
  for (let i = 0; i < 7; i++) { const f = S(0.05, toon(i % 3 ? 0xff6a3a : 0xffffff), -11.6, 1.17, -5.35); f.scale.set(1.6, 0.6, 0.8); festival.add(f); fish.push(f); }
  objs.fish = Object.assign(new THREE.Group(), { userData: { list: fish } });
  const targets: THREE.Object3D[] = [];
  for (let i = 0; i < 5; i++) { const t = C(0.12, 0.12, 0.03, toon(i % 2 ? 0xffffff : 0xe85d4a), -8.7 - 0.8 + i * 0.4, 1.55, -5.65, 16, false); t.rotation.x = Math.PI / 2; festival.add(t); targets.push(t); }
  objs.targets = Object.assign(new THREE.Group(), { userData: { list: targets } });
  // 避开南侧 20cm 高的人行道边沿和外楼梯，给捞金鱼、射击摊正前方留出空隙。
  const visitors = [[-12.69, -3.09], [-13.66, -3.24], [-7.36, -3.13], [-10.57, -3.08],
    [-14.42, -3.5], [-3.72, -2.31], [-5.56, -4.12], [-9.64, -3.12]];
  for (const [i, [x, z]] of visitors.entries()) {
    const { person } = pedestrian([0x6a6e86, 0x8a6a5a, 0x5a7a6a, 0xa06a8a][i % 4], 1.6, i % 4);
    person.position.set(x + (rnd() - 0.5) * 0.12, 0, z + (rnd() - 0.5) * 0.08); person.rotation.y = rnd() * 6;
    festival.add(person);
  }
  const fLight = new THREE.PointLight(0xffb070, 2.2, 14, 2); fLight.position.set(-10, 3, -4); festival.add(fLight);
  tagAll(festival, false);

  return {
    root, objs, catSpots, festival,
    spots: {
      subway: V(16.2, 0, -16.6), konbini: V(-15.5, 0, -8.6), park: V(-0.3, 0, 12.8), river: V(9.4, 0, -21.9), shrine: V(-20.8, 0, -17.3),
      pandaFigure: V(-5.4, 0, -5.4), photo: V(-0.4, 0, -12.2), flicker: V(-3.95, 0, 2.6), busStop: V(-4.2, 0, -5.2),
      goldfish: V(-11.6, 0, -4.2), shooting: V(-8.7, 0, -4.2), parcelEnd: V(13.2, 0, -14.4), courier: V(5.0, 0.97, -7.9),
      bin: V(3.05, 0, -10.0),
    },
  };
}
