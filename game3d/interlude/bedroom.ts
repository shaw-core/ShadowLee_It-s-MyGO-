// ============================================================
// 二楼：豆沙的卧室（程序化搭的小房间，替换原来空荡荡的公寓走廊模型 upstairs.glb）
//
// 楼梯口按 E 直接切过来；门在北墙（z = -8.6，x ≈ 0.3），进门朝 +z 看：
//   右手边靠东墙一张双人床 + 床头柜台灯，正前方南墙是落地窗（傍晚的天空 + 纱帘），
//   左手边靠西墙书桌（显示器、台灯、手柄）+ 椅子，西北角衣柜，门右边书架，中间圆地毯，墙上挂画和串灯。
// 坐标是房间自己的局部坐标（root 放在 UP_ORIGIN），地面 y = 0，层高 2.5。
// 材质自带（userData.keepMat），不走 homeScene 的调色板替换；所有网格照样进碰撞。
// ============================================================
import * as THREE from 'three';
import { toon, rgeo, canvasTex, woodFloor, loadProp, loadSkyTex, rnd } from './props';

const W = { x0: -2.4, x1: 2.4, z0: -8.6, z1: -3.8, h: 2.5 };
const T = 0.12;   // 墙厚

const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, cast = true) => {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; o.userData.keepMat = true; return o;
};
const rbox = (w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0, r?: number) => mesh(rgeo(w, h, d, r), m, x, y, z);
const fbox = (w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z);

// ---------------- 贴图 ----------------
const wallTex = () => canvasTex(512, 512, c => {
  // 奶油色墙纸：很淡的竖条 + 小熊猫爪印点
  c.fillStyle = '#f4e8dc'; c.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 64) { c.fillStyle = 'rgba(232,196,190,0.28)'; c.fillRect(x, 0, 22, 512); }
  c.fillStyle = 'rgba(190,150,140,0.22)';
  for (let y = 32; y < 512; y += 128) for (let x = 43; x < 512; x += 128) {
    const ox = (y / 128) % 2 ? 64 : 0;
    c.beginPath(); c.arc(x + ox, y, 7, 0, 7); c.fill();
    for (const [dx, dy] of [[-8, -9], [0, -12], [8, -9]]) { c.beginPath(); c.arc(x + ox + dx, y + dy, 3, 0, 7); c.fill(); }
  }
}, [4, 2]);
const rugTex = () => canvasTex(512, 512, c => {
  const g = c.createRadialGradient(256, 256, 20, 256, 256, 256);
  g.addColorStop(0, '#f7d9e3'); g.addColorStop(0.55, '#efc0d0'); g.addColorStop(0.56, '#fff6f0'); g.addColorStop(0.62, '#fff6f0'); g.addColorStop(0.63, '#e9b2c6'); g.addColorStop(1, '#e3a6bd');
  c.fillStyle = g; c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(255,255,255,${rnd() * 0.08})`; c.fillRect(rnd() * 512, rnd() * 512, 2, 2); }
});
const duvetTex = () => canvasTex(512, 512, c => {
  // 浅蓝格子被套（豆沙的宝蓝 + 白）
  c.fillStyle = '#dbe7f7'; c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 512; i += 64) { c.fillStyle = 'rgba(70,110,190,0.16)'; c.fillRect(i, 0, 18, 512); c.fillRect(0, i, 512, 18); }
  c.fillStyle = 'rgba(255,255,255,0.35)'; for (let i = 0; i < 512; i += 64) c.fillRect(i + 30, 0, 3, 512);
}, [2, 2]);
const bookTex = () => canvasTex(256, 256, c => {
  c.fillStyle = '#6b4a33'; c.fillRect(0, 0, 256, 256);
  const cols = ['#e46d6d', '#f2c14e', '#6fa6ee', '#7fc8a9', '#b48ce0', '#f19bb8', '#f4efe6', '#4a5a8a'];
  for (let row = 0; row < 4; row++) {
    let x = 6; const y = row * 64;
    while (x < 248) { const w = 8 + rnd() * 12, h = 40 + rnd() * 18; c.fillStyle = cols[Math.floor(rnd() * cols.length)]; c.fillRect(x, y + 60 - h, w, h); c.fillStyle = 'rgba(0,0,0,0.15)'; c.fillRect(x + w - 2, y + 60 - h, 2, h); x += w + 1; if (rnd() < 0.08) x += 14; }
    c.fillStyle = '#4e3423'; c.fillRect(0, y + 60, 256, 4);
  }
});
/** 墙上的小画：几笔简单的图（熊猫脸 / 星星 / 晚霞），不用字 */
const artTex = (kind: 'panda' | 'star' | 'dusk') => canvasTex(256, 320, c => {
  c.fillStyle = '#fffaf2'; c.fillRect(0, 0, 256, 320);
  if (kind === 'dusk') {
    const g = c.createLinearGradient(0, 0, 0, 320); g.addColorStop(0, '#6a6fb8'); g.addColorStop(0.55, '#f2a7a0'); g.addColorStop(1, '#ffd59a');
    c.fillStyle = g; c.fillRect(16, 16, 224, 288); c.fillStyle = '#fff3d6'; c.beginPath(); c.arc(128, 210, 34, 0, 7); c.fill();
    c.fillStyle = '#4a4a78'; c.fillRect(16, 250, 224, 54);
  } else if (kind === 'panda') {
    c.fillStyle = '#e9f0ff'; c.fillRect(16, 16, 224, 288);
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(128, 170, 78, 0, 7); c.fill();
    c.fillStyle = '#2b2b33'; for (const x of [70, 186]) { c.beginPath(); c.arc(x, 108, 30, 0, 7); c.fill(); }
    for (const x of [100, 156]) { c.beginPath(); c.ellipse(x, 166, 18, 24, x < 128 ? 0.4 : -0.4, 0, 7); c.fill(); }
    c.fillStyle = '#fff'; for (const x of [102, 154]) { c.beginPath(); c.arc(x, 162, 6, 0, 7); c.fill(); }
    c.fillStyle = '#2b2b33'; c.beginPath(); c.ellipse(128, 196, 10, 7, 0, 0, 7); c.fill();
  } else {
    c.fillStyle = '#2d3a6e'; c.fillRect(16, 16, 224, 288);
    for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(255,255,255,${0.3 + rnd() * 0.7})`; c.fillRect(16 + rnd() * 224, 16 + rnd() * 288, 2, 2); }
    c.fillStyle = '#ffd25a'; c.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 26 : 62; c.lineTo(128 + Math.cos(a) * r, 160 + Math.sin(a) * r); }
    c.fill();
  }
});

export interface Bedroom { root: THREE.Group; lights: THREE.Light[] }

/** 搭卧室（含灯）。灯也挂在 root 下，切走时跟着房间一起移出场景 */
export async function buildBedroom(): Promise<Bedroom> {
  const root = new THREE.Group(); root.name = 'bedroom';
  const add = <O extends THREE.Object3D>(o: O) => { root.add(o); return o; };
  const cx = (W.x0 + W.x1) / 2, cz = (W.z0 + W.z1) / 2, sx = W.x1 - W.x0, sz = W.z1 - W.z0;

  // ---- 地板 / 天花板 / 墙 ----
  const floorTex = woodFloor([2.2, 2.2], [6, 0, -6]);
  add(fbox(sx, 0.06, sz, toon(0xffffff, floorTex), cx, -0.03, cz)).castShadow = false;
  add(fbox(sx, 0.06, sz, toon(0xfbf6ef), cx, W.h + 0.03, cz)).castShadow = false;
  const wallM = toon(0xffffff, wallTex());
  const skirting = toon(0xcfb89c);
  // 北墙（门洞 x 0.3 ± 0.45，高 2.1）
  const doorX = 0.3, doorW = 0.9, doorH = 2.1;
  add(fbox(doorX - doorW / 2 - W.x0, W.h, T, wallM, (W.x0 + doorX - doorW / 2) / 2, W.h / 2, W.z0 - T / 2));
  add(fbox(W.x1 - (doorX + doorW / 2), W.h, T, wallM, (W.x1 + doorX + doorW / 2) / 2, W.h / 2, W.z0 - T / 2));
  add(fbox(doorW, W.h - doorH, T, wallM, doorX, (W.h + doorH) / 2, W.z0 - T / 2));
  // 门：关着的木门（门后就是楼梯口，按 E 下楼）
  const door = add(rbox(doorW - 0.06, doorH - 0.03, 0.05, toon(0xb98b62), doorX, (doorH - 0.03) / 2, W.z0 + 0.0, 0.01));
  add(mesh(new THREE.SphereGeometry(0.035, 12, 8), toon(0xe8d6a8), doorX - doorW / 2 + 0.14, 1.0, W.z0 + 0.06));
  door.userData.door = true;
  // 东 / 西墙
  add(fbox(T, W.h, sz, wallM, W.x1 + T / 2, W.h / 2, cz));
  add(fbox(T, W.h, sz, wallM, W.x0 - T / 2, W.h / 2, cz));
  // 南墙：中间一扇大窗（x -1.3 ~ 0.5，y 0.55 ~ 2.15）
  const wx0 = -1.3, wx1 = 0.5, wy0 = 0.55, wy1 = 2.15;
  add(fbox(wx0 - W.x0, W.h, T, wallM, (W.x0 + wx0) / 2, W.h / 2, W.z1 + T / 2));
  add(fbox(W.x1 - wx1, W.h, T, wallM, (W.x1 + wx1) / 2, W.h / 2, W.z1 + T / 2));
  add(fbox(wx1 - wx0, wy0, T, wallM, (wx0 + wx1) / 2, wy0 / 2, W.z1 + T / 2));
  add(fbox(wx1 - wx0, W.h - wy1, T, wallM, (wx0 + wx1) / 2, (W.h + wy1) / 2, W.z1 + T / 2));
  // 踢脚线
  for (const [w, x, z, rotY] of [[sx, cx, W.z0 + 0.01, 0], [sx, cx, W.z1 - 0.01, 0], [sz, W.x0 + 0.01, cz, Math.PI / 2], [sz, W.x1 - 0.01, cz, Math.PI / 2]] as const) {
    const s = add(fbox(w, 0.08, 0.02, skirting, x, 0.04, z)); s.rotation.y = rotY; s.castShadow = false;
  }
  // 窗：窗外是傍晚的天空（不吃灯，自己发亮），木窗框 + 纱帘
  const skyMat = new THREE.MeshBasicMaterial({ toneMapped: false, fog: false });
  skyMat.map = loadSkyTex(t => { t.repeat.set(0.35, 0.7); t.offset.set(0.32, 0.12); skyMat.map = t; skyMat.needsUpdate = true; });
  const skyQ = add(mesh(new THREE.PlaneGeometry(wx1 - wx0 + 0.6, wy1 - wy0 + 0.6), skyMat, (wx0 + wx1) / 2, (wy0 + wy1) / 2, W.z1 + 0.6, false));
  skyQ.rotation.y = Math.PI; skyQ.receiveShadow = false; skyQ.userData.noCollide = true;
  const frameM = toon(0xf6efe4);
  add(fbox(wx1 - wx0 + 0.1, 0.07, 0.16, frameM, (wx0 + wx1) / 2, wy0, W.z1));
  add(fbox(wx1 - wx0 + 0.1, 0.07, 0.16, frameM, (wx0 + wx1) / 2, wy1, W.z1));
  for (const x of [wx0, (wx0 + wx1) / 2, wx1]) add(fbox(0.06, wy1 - wy0, 0.12, frameM, x, (wy0 + wy1) / 2, W.z1));
  add(fbox(wx1 - wx0 + 0.3, 0.04, 0.24, frameM, (wx0 + wx1) / 2, wy0 - 0.02, W.z1 - 0.1));   // 窗台
  const glass = new THREE.MeshBasicMaterial({ color: 0xfff0e0, transparent: true, opacity: 0.12, depthWrite: false });
  add(mesh(new THREE.PlaneGeometry(wx1 - wx0, wy1 - wy0), glass, (wx0 + wx1) / 2, (wy0 + wy1) / 2, W.z1 + 0.02, false)).rotation.y = Math.PI;
  // 纱帘（两片，带褶）+ 窗帘杆
  const sheer = new THREE.MeshToonMaterial({ color: 0xfff6ee, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
  for (const [x0, x1] of [[wx0 - 0.32, wx0 + 0.18], [wx1 - 0.18, wx1 + 0.32]]) {
    const g = new THREE.PlaneGeometry(x1 - x0, wy1 - wy0 + 0.45, 24, 1); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 40) * 0.03);
    g.computeVertexNormals();
    const c = add(mesh(g, sheer, (x0 + x1) / 2, (wy0 + wy1) / 2 + 0.05, W.z1 - 0.16, false)); c.rotation.y = Math.PI;
  }
  add(mesh(new THREE.CylinderGeometry(0.015, 0.015, wx1 - wx0 + 0.9, 8), toon(0xc9a77a), (wx0 + wx1) / 2, wy1 + 0.25, W.z1 - 0.16)).rotation.z = Math.PI / 2;

  // ---- 床（靠东墙，床头朝东）----
  const bx0 = 0.55, bx1 = W.x1 - 0.02, bz0 = -5.95, bz1 = -4.45, bcx = (bx0 + bx1) / 2, bcz = (bz0 + bz1) / 2, bw = bx1 - bx0, bd = bz1 - bz0;
  const woodL = toon(0xd9b48a), woodD = toon(0xa87a55);
  add(rbox(bw, 0.26, bd, woodL, bcx, 0.17, bcz, 0.03));                                    // 床架
  for (const [x, z] of [[bx0 + 0.06, bz0 + 0.06], [bx0 + 0.06, bz1 - 0.06], [bx1 - 0.06, bz0 + 0.06], [bx1 - 0.06, bz1 - 0.06]]) add(rbox(0.07, 0.06, 0.07, woodD, x, 0.03, z));
  add(rbox(0.08, 1.0, bd + 0.04, woodL, bx1 - 0.04, 0.5, bcz, 0.03));                       // 床头板
  add(rbox(0.06, 0.18, bd - 0.1, toon(0xf3d6c4), bx1 - 0.08, 0.86, bcz, 0.03));             // 床头软包
  add(rbox(bw - 0.12, 0.2, bd - 0.06, toon(0xfbf8f3), bcx - 0.02, 0.4, bcz, 0.06));         // 床垫
  // 被子：盖到床的 2/3，边缘往下垂
  const duvet = add(rbox(bw * 0.68, 0.12, bd + 0.06, toon(0xffffff, duvetTex()), bx0 + bw * 0.34 - 0.03, 0.5, bcz, 0.06));
  duvet.rotation.z = 0.02;
  add(rbox(0.32, 0.1, bd + 0.07, toon(0xfbf8f3), bx0 + bw * 0.68 - 0.04, 0.52, bcz, 0.05)); // 翻折的被头
  // 枕头 ×2
  for (const z of [bcz - 0.36, bcz + 0.36]) { const p = add(rbox(0.36, 0.13, 0.6, toon(0xffffff), bx1 - 0.3, 0.57, z, 0.06)); p.rotation.z = 0.25; }
  // 床头柜 + 台灯（右手边那一侧，靠南）
  add(rbox(0.42, 0.5, 0.4, woodL, bx1 - 0.24, 0.25, bz1 + 0.3, 0.02));
  add(fbox(0.3, 0.01, 0.02, woodD, bx1 - 0.24, 0.32, bz1 + 0.1 - 0.005)).castShadow = false;
  add(mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.22, 16), toon(0xf2e0c8), bx1 - 0.26, 0.61, bz1 + 0.3));
  const shade = add(mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.16, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xe8c89a, side: THREE.DoubleSide }), bx1 - 0.26, 0.8, bz1 + 0.3, false));
  shade.userData.noCollide = true;
  // 床尾长凳上的一摞衣服
  add(rbox(0.38, 0.4, bd - 0.2, woodD, bx0 - 0.24, 0.2, bcz, 0.03));
  add(rbox(0.3, 0.06, 0.34, toon(0x3f6fd0), bx0 - 0.24, 0.43, bcz - 0.2, 0.03));              // 宝蓝外套叠好
  add(rbox(0.26, 0.05, 0.3, toon(0xf4efe6), bx0 - 0.24, 0.48, bcz - 0.2, 0.03));

  // ---- 书桌（靠西墙）+ 椅子 ----
  const dx = W.x0 + 0.33, dz = -6.1;
  add(rbox(0.62, 0.04, 1.3, woodL, dx, 0.74, dz, 0.015));
  for (const z of [dz - 0.6, dz + 0.6]) add(rbox(0.56, 0.72, 0.04, woodL, dx, 0.36, z, 0.01));
  add(rbox(0.5, 0.36, 0.4, woodD, dx, 0.52, dz + 0.38, 0.015));                             // 抽屉
  // 显示器
  add(rbox(0.05, 0.36, 0.62, toon(0x2a2a33), W.x0 + 0.12, 1.07, dz - 0.1, 0.015));
  const scr = add(mesh(new THREE.PlaneGeometry(0.56, 0.31), new THREE.MeshBasicMaterial({ color: 0x9fc4ff, toneMapped: false }), W.x0 + 0.15, 1.07, dz - 0.1, false));
  scr.rotation.y = Math.PI / 2;
  add(rbox(0.12, 0.18, 0.06, toon(0x2a2a33), W.x0 + 0.13, 0.84, dz - 0.1));
  add(rbox(0.16, 0.012, 0.42, toon(0xf4f4f6), dx + 0.08, 0.77, dz - 0.1, 0.004));            // 键盘
  // 椅子（转椅，面朝西墙）
  const cxh = dx + 0.6;
  add(rbox(0.46, 0.08, 0.46, toon(0xf3b6c8), cxh, 0.48, dz - 0.05, 0.04));
  add(rbox(0.06, 0.55, 0.42, toon(0xf3b6c8), cxh + 0.22, 0.8, dz - 0.05, 0.04));
  add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.38, 10), toon(0x8a8a94), cxh, 0.25, dz - 0.05));
  add(mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 5), toon(0x5c5866), cxh, 0.05, dz - 0.05));

  // ---- 衣柜（西北角）----
  add(rbox(0.6, 2.1, 1.1, toon(0xf1e6d6), W.x0 + 0.31, 1.05, W.z0 + 0.6, 0.02));
  add(fbox(0.01, 2.0, 0.01, woodD, W.x0 + 0.615, 1.05, W.z0 + 0.6)).castShadow = false;
  for (const z of [W.z0 + 0.53, W.z0 + 0.67]) add(rbox(0.03, 0.22, 0.025, toon(0xc9a77a), W.x0 + 0.62, 1.1, z));

  // ---- 书架（门右边，靠北墙）----
  const shx = 1.65;
  add(rbox(1.0, 1.7, 0.32, woodD, shx, 0.85, W.z0 + 0.17, 0.02));
  const books = add(mesh(new THREE.PlaneGeometry(0.92, 1.56), toon(0xffffff, bookTex()), shx, 0.86, W.z0 + 0.335, false));
  books.userData.noCollide = true;

  // ---- 地毯 ----
  const rug = add(mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.012, 48), toon(0xffffff, rugTex()), -0.35, 0.006, -5.9, false));
  rug.userData.noCollide = true;

  // ---- 墙上的画 + 串灯 ----
  const frameD = toon(0x6b4a33);
  for (const [kind, x, y, z, ry] of [['panda', W.x1 - 0.005, 1.65, bcz, -Math.PI / 2], ['star', W.x0 + 0.005, 1.55, dz - 0.1 + 0.95, Math.PI / 2], ['dusk', 0.3 + 0.75, 1.7, W.z0 + 0.005, 0]] as const) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry;
    const f = mesh(rgeo(0.46, 0.56, 0.03, 0.008), frameD, 0, 0, 0.015, false); g.add(f);
    const pic = mesh(new THREE.PlaneGeometry(0.4, 0.5), toon(0xffffff, artTex(kind)), 0, 0, 0.032, false); g.add(pic);
    add(g);
  }
  // 串灯：沿南墙和东墙上沿的一串小暖灯泡（自发光，辉光会点亮）
  const bulbM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.15, 0.6), toneMapped: false });
  const wireM = toon(0x6b5a4a);
  const strand = (a: THREE.Vector3, b: THREE.Vector3, n: number, sag: number) => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= n; i++) { const t = i / n; const p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * sag; pts.push(p); }
    const curve = new THREE.CatmullRomCurve3(pts);
    const w = mesh(new THREE.TubeGeometry(curve, n * 4, 0.004, 4), wireM, 0, 0, 0, false); w.userData.noCollide = true; add(w);
    for (let i = 1; i < n; i++) { const b2 = mesh(new THREE.SphereGeometry(0.022, 8, 6), bulbM, pts[i].x, pts[i].y - 0.025, pts[i].z, false); b2.userData.noCollide = true; add(b2); }
  };
  strand(new THREE.Vector3(W.x0 + 0.05, 2.38, W.z1 - 0.05), new THREE.Vector3(W.x1 - 0.05, 2.38, W.z1 - 0.05), 16, 0.12);
  strand(new THREE.Vector3(W.x1 - 0.05, 2.38, W.z1 - 0.05), new THREE.Vector3(W.x1 - 0.05, 2.38, W.z0 + 0.05), 14, 0.1);
  // 吸顶灯（圆盘）
  const ceil = add(mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.06, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.15, 1.05, 0.92), toneMapped: false }), cx, W.h - 0.03, cz, false));
  ceil.userData.noCollide = true;

  // ---- 外部道具（Poly Haven CC0）----
  const place = async (name: string, size: number, x: number, y: number, z: number, ry = 0) => {
    try { const o = await loadProp(name, size); o.position.set(x, y, z); o.rotation.y = ry; o.traverse(c => { c.userData.keepMat = true; }); add(o); } catch { /* 道具缺了不影响房间 */ }
  };
  await Promise.all([
    place('plush-panda-toy', 0.42, bx1 - 0.42, 0.62, bcz + 0.05, -Math.PI / 2),   // 枕头边的熊猫
    place('desk_lamp_arm_01', 0.45, dx - 0.05, 0.76, dz - 0.5, Math.PI / 2),
    place('gamepad', 0.16, dx + 0.12, 0.77, dz + 0.32, 0.4),
    place('potted_plant_02', 0.85, -2.05, 0, W.z1 - 0.3, 0),
    place('rubber_duck_toy', 0.1, wx1 - 0.15, wy0 + 0.03, W.z1 - 0.12, Math.PI),
  ]);

  // ---- 灯：吸顶暖白主灯（投影）+ 床头台灯 + 窗外进来的傍晚暖光 + 串灯的一点点氛围 ----
  const lights: THREE.Light[] = [];
  const main = new THREE.PointLight(0xfff0dc, 3.6, 9, 2); main.position.set(cx, W.h - 0.25, cz);
  main.castShadow = true; main.shadow.mapSize.set(1024, 1024); main.shadow.bias = -0.002; main.shadow.radius = 4; main.shadow.camera.near = 0.1;
  const bedLamp = new THREE.PointLight(0xffb870, 0.55, 2.6, 2); bedLamp.position.set(bx1 - 0.4, 0.8, bz1 + 0.3);
  const deskLamp = new THREE.PointLight(0xffd9a0, 0.35, 2.0, 2); deskLamp.position.set(dx + 0.2, 1.05, dz - 0.4);
  const win = new THREE.SpotLight(0xffb48a, 9, 8, 0.75, 0.8, 1.5); win.position.set((wx0 + wx1) / 2, 2.0, W.z1 + 1.2); win.target.position.set(-0.2, 0, -6.4);
  const strandGlow = new THREE.PointLight(0xffc27a, 0.7, 4, 2); strandGlow.position.set(1.6, 2.2, W.z1 - 0.5);
  for (const l of [main, bedLamp, deskLamp, win, strandGlow]) { add(l); lights.push(l); }
  add(win.target);
  return { root, lights };
}
