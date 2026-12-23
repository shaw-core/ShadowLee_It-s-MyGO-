// ============================================================
// 间章的道具与贴图（全部程序生成，统一卡通材质）
// 里面有几样来自 MV《折纸的世界-二人的房间》：爪印纸箱、橘子、钢琴、剪刀、窗台上的熊猫。
// ============================================================
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

let grad: THREE.DataTexture | null = null;
/** 道具/没烘焙的场景用的色阶：柔和过渡（不再是三段硬切），暗部 0.62 */
export const gradient = () => {
  if (grad) return grad;
  const N = 32, d = new Uint8Array(N * 4);
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1), k = Math.min(1, Math.max(0, (t - 0.4) / 0.2)), v = 0.62 + 0.38 * k * k * (3 - 2 * k);
    d.set([v * 255, v * 255, v * 255, 255].map(Math.round), i * 4);
  }
  grad = new THREE.DataTexture(d, N, 1, THREE.RGBAFormat);
  grad.minFilter = grad.magFilter = THREE.LinearFilter; grad.needsUpdate = true; return grad;
};
const toonCache = new Map<string, THREE.MeshToonMaterial>();
/** 卡通材质（同色复用） */
export const toon = (color: THREE.ColorRepresentation, map?: THREE.Texture | null, opts: THREE.MeshToonMaterialParameters = {}) => {
  const key = map || Object.keys(opts).length ? '' : String(new THREE.Color(color).getHex());
  if (key && toonCache.has(key)) return toonCache.get(key)!;
  const m = new THREE.MeshToonMaterial({ color, map: map ?? null, gradientMap: gradient(), ...opts });
  if (key) toonCache.set(key, m);
  return m;
};
export function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, repeat?: [number, number]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
export const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
export const ease = (t: number) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m;
};
/** 圆角盒子（倒角半径按最短边取，避免道具看起来像积木） */
export const rgeo = (w: number, h: number, d: number, r?: number) => new RoundedBoxGeometry(w, h, d, 2, r ?? Math.min(0.03, Math.min(w, h, d) * 0.3));
export const box = (w: number, h: number, d: number, color: THREE.ColorRepresentation, x = 0, y = 0, z = 0) => mesh(rgeo(w, h, d), toon(color), x, y, z);

// ---------- 外部道具模型（Poly Haven，CC0；见 public/interlude/props/LICENSE.txt） ----------
const PROP_BASE = import.meta.env.BASE_URL + 'interlude/props/';
let propLoader: GLTFLoader | null = null;
const propCache = new Map<string, Promise<THREE.Object3D>>();
/** 加载一个道具 GLB（同名只下载一次，每次返回新的克隆）；size 给了就把最长边缩放到这个长度（米） */
export async function loadProp(name: string, size?: number) {
  if (!propLoader) { propLoader = new GLTFLoader(); propLoader.setMeshoptDecoder(MeshoptDecoder); }
  if (!propCache.has(name)) propCache.set(name, propLoader.loadAsync(PROP_BASE + name + '.glb').then(g => g.scene));
  const o = (await propCache.get(name)!).clone(true);
  o.traverse(c => {
    const m = c as THREE.Mesh; if (!m.isMesh) return;
    m.castShadow = true; m.receiveShadow = true;
    const mat = m.material as THREE.MeshStandardMaterial;
    if (mat.isMeshStandardMaterial) { mat.envMapIntensity = 0; if (mat.alphaTest === 0 && mat.transparent) { mat.alphaTest = 0.5; mat.transparent = false; } }
  });
  if (size) {
    const b = new THREE.Box3().setFromObject(o), v = b.getSize(new THREE.Vector3());
    o.scale.multiplyScalar(size / Math.max(v.x, v.y, v.z));
  }
  return o;
}

// ---------- 贴图 ----------
export const woodFloor = (repeat: [number, number] = [3, 2.5], tint = [0, 0, 0]) => canvasTex(1024, 1024, c => {
  for (let r = 0; r < 8; r++) {
    let x = -rnd() * 400;
    while (x < 1024) {
      const len = 300 + rnd() * 300, tone = 150 + rnd() * 30;
      c.fillStyle = `rgb(${tone + 40 + tint[0]},${tone - 2 + tint[1]},${tone - 50 + tint[2]})`;
      c.fillRect(x, r * 128, len, 128);
      for (let i = 0; i < 14; i++) {
        c.strokeStyle = `rgba(90,55,30,${0.05 + rnd() * 0.08})`; c.lineWidth = 1 + rnd() * 2;
        const y = r * 128 + rnd() * 128; c.beginPath(); c.moveTo(x, y);
        c.bezierCurveTo(x + len * 0.3, y + rnd() * 10 - 5, x + len * 0.6, y + rnd() * 10 - 5, x + len, y + rnd() * 8 - 4); c.stroke();
      }
      c.fillStyle = 'rgba(60,35,20,0.55)'; c.fillRect(x, r * 128, 3, 128);
      x += len;
    }
    c.fillStyle = 'rgba(60,35,20,0.6)'; c.fillRect(0, r * 128, 1024, 3);
  }
}, repeat);
export const wallpaper = (base = '#f3e9da', dot = 'rgba(200,170,140,0.18)', repeat: [number, number] = [6, 3]) => canvasTex(512, 512, c => {
  c.fillStyle = base; c.fillRect(0, 0, 512, 512);
  c.fillStyle = dot;
  for (let y = 0; y < 512; y += 64) for (let x = (y / 64) % 2 ? 32 : 0; x < 512; x += 64) { c.beginPath(); c.arc(x, y, 3, 0, Math.PI * 2); c.fill(); }
}, repeat);
export const tiles = (repeat: [number, number] = [4, 4]) => canvasTex(256, 256, c => {
  c.fillStyle = '#eef3f6'; c.fillRect(0, 0, 256, 256);
  c.strokeStyle = '#b9c9d3'; c.lineWidth = 3;
  for (let i = 0; i <= 256; i += 64) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 256); c.stroke(); c.beginPath(); c.moveTo(0, i); c.lineTo(256, i); c.stroke(); }
}, repeat);
export const siding = (repeat: [number, number]) => canvasTex(256, 256, c => {
  c.fillStyle = '#f2e6d4'; c.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) { c.fillStyle = 'rgba(150,120,90,0.25)'; c.fillRect(0, y + 28, 256, 4); c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(0, y, 256, 3); }
}, repeat);
export const roofTiles = (repeat: [number, number]) => canvasTex(256, 256, c => {
  c.fillStyle = '#5a6f9e'; c.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) for (let x = (y / 32) % 2 ? -16 : 0; x < 256; x += 32) {
    c.fillStyle = `rgba(${70 + rnd() * 20},${90 + rnd() * 20},${140 + rnd() * 20},1)`; c.beginPath(); c.arc(x + 16, y + 30, 16, Math.PI, 0); c.fill();
    c.strokeStyle = 'rgba(30,40,70,0.35)'; c.lineWidth = 2; c.stroke();
  }
}, repeat);
export const grass = () => canvasTex(512, 512, c => {
  c.fillStyle = '#7fae5e'; c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2500; i++) { c.fillStyle = `rgba(${60 + rnd() * 60},${120 + rnd() * 60},${50 + rnd() * 30},0.5)`; c.fillRect(rnd() * 512, rnd() * 512, 2, 4 + rnd() * 4); }
}, [16, 16]);
/** 纸箱侧面：胶带 + 爪印（MV 开场的纸箱）+ 可选的图标 */
export function cardboard(icon?: 'panda' | 'clock' | 'mic' | 'paw') {
  return canvasTex(512, 512, c => {
    c.fillStyle = '#c99a62'; c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(120,80,40,${rnd() * 0.06})`; c.fillRect(0, rnd() * 512, 512, 1 + rnd() * 3); }
    c.fillStyle = 'rgba(230,210,170,0.85)'; c.fillRect(226, 0, 60, 512);
    if (!icon) return;
    c.save(); c.translate(256, 330); c.rotate(-0.05); c.fillStyle = 'rgba(40,30,30,0.85)'; c.strokeStyle = 'rgba(40,30,30,0.85)'; c.lineWidth = 10;
    if (icon === 'paw' || icon === 'panda') { // 爪印
      c.beginPath(); c.ellipse(0, 20, 52, 42, 0, 0, 7); c.fill();
      for (const [x, y] of [[-58, -40], [-20, -70], [20, -70], [58, -40]]) { c.beginPath(); c.ellipse(x, y, 18, 22, 0, 0, 7); c.fill(); }
    }
    if (icon === 'panda') { c.fillStyle = 'rgba(40,30,30,0.85)'; c.beginPath(); c.arc(-110, -110, 22, 0, 7); c.arc(110, -110, 22, 0, 7); c.fill(); }
    if (icon === 'clock') { c.beginPath(); c.arc(0, 0, 70, 0, 7); c.stroke(); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -45); c.moveTo(0, 0); c.lineTo(-30, 25); c.stroke(); c.beginPath(); c.arc(-55, -62, 18, 0, 7); c.arc(55, -62, 18, 0, 7); c.fill(); }
    if (icon === 'mic') { c.beginPath(); c.ellipse(0, -30, 30, 48, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(-48, -10); c.quadraticCurveTo(0, 70, 48, -10); c.stroke(); c.fillRect(-5, 40, 10, 40); c.fillRect(-35, 78, 70, 10); }
    c.restore();
  });
}
export function skyTex() {
  return canvasTex(2048, 1024, c => {
    const g = c.createLinearGradient(0, 0, 0, 1024);
    g.addColorStop(0, '#41598f'); g.addColorStop(0.35, '#8f7fb0'); g.addColorStop(0.55, '#f2a97a'); g.addColorStop(0.72, '#ffd29a'); g.addColorStop(1, '#ffe7c2');
    c.fillStyle = g; c.fillRect(0, 0, 2048, 1024);
    c.fillStyle = 'rgba(255,240,200,0.95)'; c.beginPath(); c.arc(512, 690, 60, 0, Math.PI * 2); c.fill(); // 夕阳（西边）
    const sg = c.createRadialGradient(512, 690, 50, 512, 690, 420); sg.addColorStop(0, 'rgba(255,220,160,0.7)'); sg.addColorStop(1, 'rgba(255,220,160,0)');
    c.fillStyle = sg; c.fillRect(0, 0, 2048, 1024);
    for (let i = 0; i < 14; i++) { c.fillStyle = `rgba(255,${210 + rnd() * 30},${200 + rnd() * 30},${0.25 + rnd() * 0.2})`; c.beginPath(); c.ellipse(rnd() * 2048, 200 + rnd() * 380, 160 + rnd() * 260, 12 + rnd() * 22, 0, 0, Math.PI * 2); c.fill(); }
    // 远处的小城（窗里亮着暖灯，像一层一层的纸楼）
    let x = 0;
    while (x < 2048) {
      const w = 40 + rnd() * 110, h = 50 + rnd() * 200;
      c.fillStyle = `rgba(${90 + rnd() * 30},${80 + rnd() * 20},${115 + rnd() * 30},0.95)`; c.fillRect(x, 1024 - 120 - h, w, h + 120);
      for (let wy = 1024 - 120 - h + 10; wy < 1000; wy += 16) for (let wx = x + 6; wx < x + w - 8; wx += 12)
        if (rnd() < 0.2) { c.fillStyle = 'rgba(255,220,150,0.95)'; c.fillRect(wx, wy, 5, 7); }
      x += w + 4;
    }
  });
}

// ---------- 纸箱 ----------
export function makeBox(w: number, h: number, d: number, icon?: Parameters<typeof cardboard>[0]) {
  const g = new THREE.Group();
  const side = toon(0xffffff, cardboard(icon)), top = toon(0xffffff, cardboard());
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, top, top, side, side]);
  body.position.y = h / 2; body.castShadow = body.receiveShadow = true; g.add(body);
  const flaps: THREE.Object3D[] = [];
  const flapMat = toon(0xd6a96f);
  for (const [axis, sgn, len] of [['x', 1, d / 2], ['x', -1, d / 2], ['z', 1, w / 2], ['z', -1, w / 2]] as const) {
    const pivot = new THREE.Group();
    const fw = axis === 'x' ? w : len, fd = axis === 'x' ? len : d;
    const flap = new THREE.Mesh(new THREE.BoxGeometry(fw, 0.006, fd), flapMat); flap.castShadow = true;
    if (axis === 'x') { pivot.position.set(0, h, sgn * d / 2); flap.position.z = -sgn * len / 2; }
    else { pivot.position.set(sgn * w / 2, h, 0); flap.position.x = -sgn * len / 2; }
    pivot.add(flap); pivot.userData = { axis, sgn }; g.add(pivot); flaps.push(pivot);
  }
  g.userData.flaps = flaps; g.userData.h = h;
  return g;
}
export function openFlaps(b: THREE.Object3D, t: number) {
  for (const p of b.userData.flaps as THREE.Object3D[]) {
    const { axis, sgn } = p.userData; const a = ease(t) * 2.1;
    if (axis === 'x') p.rotation.x = sgn * a; else p.rotation.z = -sgn * a;
  }
}

// ---------- 小东西 ----------
export function makeClock() {
  const g = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 32), toon(0x222228)); rim.rotation.x = Math.PI / 2; g.add(rim);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.105, 32), toon(0xffffff, canvasTex(256, 256, c => {
    c.fillStyle = '#fffaf0'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#222';
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; c.fillRect(128 + Math.sin(a) * 100 - 3, 128 - Math.cos(a) * 100 - 6, 6, 12); }
    c.fillStyle = '#111'; c.beginPath(); c.ellipse(92, 112, 22, 28, -0.4, 0, 7); c.ellipse(164, 112, 22, 28, 0.4, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(96, 108, 7, 0, 7); c.arc(160, 108, 7, 0, 7); c.fill();
  })));
  face.position.z = 0.026; g.add(face);
  const hand = (len: number, a: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.008, len, 0.004), toon(0x111111)); m.geometry.translate(0, len / 2, 0); m.position.z = 0.03; m.rotation.z = a; g.add(m); };
  hand(0.06, -3.665); hand(0.085, 0); // 七点整：停在她说「马上开播」的那一刻
  for (const sx of [-1, 1]) { const ear = new THREE.Mesh(new THREE.SphereGeometry(0.04, 16, 12), toon(0x1b1b22)); ear.position.set(sx * 0.09, 0.1, 0); g.add(ear); }
  g.scale.setScalar(1.5);
  return g;
}
export function makeMic() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.02, 24), toon(0x2a2a30), 0, 0.01, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 8), toon(0x9aa0aa), 0, 0.13, 0));
  const head = mesh(new THREE.CapsuleGeometry(0.035, 0.07, 6, 16), toon(0x35353d), 0, 0.28, 0); head.rotation.x = 0.25; g.add(head);
  const ring = mesh(new THREE.TorusGeometry(0.037, 0.006, 6, 24), toon(0x6fa6ee), 0, 0.26, 0); ring.rotation.x = Math.PI / 2 + 0.25; g.add(ring);
  return g;
}
export function makeScrews() {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 0.02), new THREE.MeshToonMaterial({ color: 0xe8f0ff, transparent: true, opacity: 0.85, gradientMap: gradient() })));
  for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.03, 6), toon(0xb8bcc6)); s.position.set((rnd() - 0.5) * 0.06, (rnd() - 0.5) * 0.08, 0); s.rotation.z = rnd() * 3; g.add(s); }
  return g;
}
export function makeToolbox() {
  const g = new THREE.Group();
  g.add(box(0.42, 0.2, 0.22, 0xd94a3a, 0, 0.1, 0));
  const h = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.012, 6, 16, Math.PI), toon(0x333333)); h.position.y = 0.2; g.add(h);
  return g;
}
export function makeMarker() {
  const m = new THREE.Mesh(new THREE.RingGeometry(0.09, 0.13, 40), new THREE.MeshBasicMaterial({ color: 0xfff1b8, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
  m.renderOrder = 5; return m;
}
/** 一碗橘子（MV：她剥的橘子） */
export function makeTangerines() {
  const g = new THREE.Group();
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), toon(0xf4efe6, null, { side: THREE.DoubleSide }));
  bowl.position.y = 0.1; bowl.castShadow = true; g.add(bowl);
  for (let i = 0; i < 6; i++) {
    const t = mesh(new THREE.SphereGeometry(0.045, 16, 12), toon(0xf08a24), Math.cos(i) * 0.06, 0.06 + (i > 3 ? 0.05 : 0), Math.sin(i * 1.7) * 0.06);
    t.scale.y = 0.85; g.add(t);
    const leaf = mesh(new THREE.SphereGeometry(0.012, 6, 4), toon(0x4f9a4a), t.position.x, t.position.y + 0.04, t.position.z); leaf.scale.set(1.6, 0.5, 0.8); g.add(leaf);
  }
  return g;
}
/** 立式钢琴（MV：搬进来那天的第一个音） */
export function makePiano() {
  const g = new THREE.Group();
  const wood = 0x2b2224;
  g.add(box(1.4, 1.15, 0.55, wood, 0, 0.575, 0));
  g.add(box(1.36, 0.08, 0.32, wood, 0, 0.72, 0.4));
  const keys = mesh(new THREE.BoxGeometry(1.24, 0.025, 0.16), toon(0xffffff, canvasTex(512, 64, c => {
    c.fillStyle = '#fafafa'; c.fillRect(0, 0, 512, 64); c.fillStyle = '#ccc';
    for (let i = 0; i < 52; i++) c.fillRect(i * (512 / 52), 0, 1, 64);
    c.fillStyle = '#151515';
    for (let i = 0; i < 52; i++) if ([0, 1, 3, 4, 5].includes(i % 7)) c.fillRect(i * (512 / 52) + 6, 0, 5, 38);
  })), 0, 0.775, 0.38);
  g.add(keys);
  for (const x of [-0.62, 0.62]) g.add(box(0.08, 0.7, 0.08, wood, x, 0.35, 0.5));
  // 琴凳
  g.add(box(0.7, 0.06, 0.34, wood, 0, 0.46, 0.95)); for (const x of [-0.3, 0.3]) for (const z of [0.82, 1.08]) g.add(box(0.04, 0.44, 0.04, wood, x, 0.22, z));
  // 琴上摆着一张照片
  const f = box(0.18, 0.22, 0.02, 0xf4f1ea, 0.4, 1.26, -0.05); f.rotation.x = -0.15; g.add(f);
  return g;
}
/** 剪刀（MV：是谁剪出了这扇门——只放着，不说破） */
export function makeScissors() {
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    const blade = mesh(new THREE.BoxGeometry(0.014, 0.004, 0.12), toon(0xcfd6de), s * 0.01, 0.004, -0.05); blade.rotation.y = s * 0.12; g.add(blade);
    const ring = mesh(new THREE.TorusGeometry(0.022, 0.006, 6, 16), toon(0xf08a24), s * 0.03, 0.006, 0.04); ring.rotation.x = Math.PI / 2; g.add(ring);
  }
  return g;
}
/** 厕所女王的直播间：马桶盖放下当桌子，笔记本摆在上面；人坐在对面的椅子上对着马桶直播。
 *  局部坐标：马桶在原点、朝 +z；椅子在 +z 方向 userData.chairZ 处，背对 +z。 */
export function makeToiletStudio() {
  const g = new THREE.Group();
  const white = 0xf6f7fa, dark = 0x2a2a32;
  // 马桶（盖子放下）
  const bowl = mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.38, 24), toon(white), 0, 0.19, 0.05); bowl.scale.z = 1.25; g.add(bowl);
  const lid = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.035, 28), toon(0x6fa6ee), 0, 0.4, 0.06); lid.scale.z = 1.25; g.add(lid);
  g.add(box(0.46, 0.42, 0.2, white, 0, 0.6, -0.3)); // 水箱
  // 王冠（厕所女王）：平时放在水箱上，下播拿到星星以后戴到豆沙头上
  const crown = makeCrown(); crown.position.set(0.12, 0.84, -0.3); crown.rotation.z = 0.15; g.add(crown); g.userData.crown = crown;
  // 笔记本（屏幕朝椅子）
  const lap = new THREE.Group();
  lap.add(box(0.34, 0.018, 0.24, 0xd8dce4, 0, 0.009, 0));
  const kb = mesh(new THREE.PlaneGeometry(0.3, 0.12), toon(0x3a3d48), 0, 0.019, 0.03); kb.rotation.x = -Math.PI / 2; lap.add(kb);
  const lidL = new THREE.Group(); lidL.position.set(0, 0.018, -0.12); lidL.rotation.x = -0.32;
  lidL.add(box(0.34, 0.23, 0.012, 0xd8dce4, 0, 0.115, 0));
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.2), new THREE.MeshBasicMaterial({ toneMapped: false, map: canvasTex(256, 160, c => {
    const gr = c.createLinearGradient(0, 0, 256, 160); gr.addColorStop(0, '#2b3d7a'); gr.addColorStop(1, '#6fa6ee'); c.fillStyle = gr; c.fillRect(0, 0, 256, 160);
    c.fillStyle = 'rgba(255,255,255,0.18)'; c.fillRect(14, 14, 150, 110);                        // 直播画面
    c.fillStyle = 'rgba(255,255,255,0.85)'; for (let i = 0; i < 8; i++) c.fillRect(176, 18 + i * 16, 20 + rnd() * 54, 6); // 弹幕（只画成条）
    c.fillStyle = '#ff5a6a'; c.beginPath(); c.arc(24, 24, 6, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(89, 62, 22, 0, 7); c.fill(); c.fillStyle = '#1b1b22'; c.beginPath(); c.arc(74, 46, 9, 0, 7); c.arc(104, 46, 9, 0, 7); c.fill(); // 熊猫头像
  }) }));
  scr.position.set(0, 0.115, 0.007); lidL.add(scr); lap.add(lidL);
  lap.position.set(0, 0.42, 0.1); g.add(lap);
  // 桌面麦克风（小支架 + 防喷罩），摆在马桶盖左前方，对着椅子
  const mic = new THREE.Group();
  mic.add(mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.015, 20), toon(dark), 0, 0.008, 0));
  mic.add(mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.16, 8), toon(0x9aa0aa), 0, 0.09, 0));
  const head = mesh(new THREE.CapsuleGeometry(0.03, 0.06, 6, 16), toon(0x35353d), 0, 0.2, 0.01); head.rotation.x = 0.45; mic.add(head);
  const ring = mesh(new THREE.TorusGeometry(0.032, 0.005, 6, 24), toon(0x6fa6ee), 0, 0.19, 0.01); ring.rotation.x = Math.PI / 2 + 0.45; mic.add(ring);
  const pop = new THREE.Mesh(new THREE.CircleGeometry(0.055, 24), new THREE.MeshBasicMaterial({ color: 0x222228, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }));
  pop.position.set(0, 0.21, 0.08); mic.add(pop);
  mic.position.set(-0.15, 0.42, 0.24); mic.rotation.y = 0.15; g.add(mic);
  // 耳机：平时挂在水箱上，开播时戴到豆沙头上
  const phones = makeHeadphones(); phones.position.set(-0.12, 0.88, -0.3); phones.rotation.set(0, 0, 0.2); g.add(phones); g.userData.phones = phones;
  // 椅子（小电竞椅，靠背朝外）
  const chairZ = 1.05;
  const chair = new THREE.Group();
  chair.add(box(0.46, 0.08, 0.44, 0xff8fb0, 0, 0.47, 0));
  chair.add(box(0.44, 0.62, 0.07, 0xff8fb0, 0, 0.84, 0.21));
  chair.add(box(0.2, 0.22, 0.075, 0xffffff, 0, 0.98, 0.215));
  chair.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.34, 8), toon(dark), 0, 0.26, 0));
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; const leg = box(0.26, 0.03, 0.04, dark, Math.cos(a) * 0.12, 0.06, Math.sin(a) * 0.12); leg.rotation.y = -a; chair.add(leg); }
  chair.position.z = chairZ; g.add(chair); g.userData.chairZ = chairZ;
  // 卷纸堆
  for (let i = 0; i < 3; i++) g.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.1, 16), toon(0xffffff), 0.42, 0.05 + i * 0.1, -0.2));
  // 环形补光灯（放在马桶后侧，照着椅子）
  g.add(mesh(new THREE.CylinderGeometry(0.01, 0.01, 1.4, 8), toon(0x30303a), -0.5, 0.7, -0.1));
  const ringL = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 10, 40), new THREE.MeshBasicMaterial({ color: 0xfff6e8, toneMapped: false }));
  ringL.position.set(-0.5, 1.4, -0.05); ringL.rotation.y = -0.35; g.add(ringL);
  return g;
}
/** 头戴式耳机（头梁朝上，左右耳罩在 ±x） */
export function makeHeadphones() {
  const g = new THREE.Group();
  const band = mesh(new THREE.TorusGeometry(0.1, 0.012, 8, 28, Math.PI), toon(0x2a2a32), 0, 0, 0); g.add(band);
  for (const s of [-1, 1]) {
    const cup = mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.035, 20), toon(0xffffff), s * 0.1, -0.01, 0); cup.rotation.z = Math.PI / 2; g.add(cup);
    const pad = mesh(new THREE.TorusGeometry(0.034, 0.012, 6, 18), toon(0xff8fb0), s * 0.083, -0.01, 0); pad.rotation.y = Math.PI / 2; g.add(pad);
    const ear = mesh(new THREE.SphereGeometry(0.022, 10, 8), toon(0x1b1b22), s * 0.12, 0.03, 0); g.add(ear); // 熊猫耳朵小装饰
  }
  return g;
}
export function makeCrown() {
  const crown = new THREE.Group();
  const gold = new THREE.MeshToonMaterial({ color: 0xf2c14e, gradientMap: gradient(), emissive: 0x6a4a10 });
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.075, 0.05, 20, 1, true), gold); band.material.side = THREE.DoubleSide; crown.add(band);
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2;
    crown.add(mesh(new THREE.ConeGeometry(0.018, 0.05, 6), gold, Math.cos(a) * 0.07, 0.045, Math.sin(a) * 0.07));
    crown.add(mesh(new THREE.SphereGeometry(0.009, 6, 6), toon(0xd94a6a), Math.cos(a) * 0.072, 0.075, Math.sin(a) * 0.072));
  }
  return crown;
}
/** 一盏发光灯带（直播间氛围灯） */
export function makeLedStrip(len: number, color: number) {
  return new THREE.Mesh(new THREE.BoxGeometry(len, 0.02, 0.02), new THREE.MeshBasicMaterial({ color, toneMapped: false }));
}
/** 交互提示的小图标（画出来的，不用字）：手掌 / 爪印 / 心 / 省略号 / 感叹号 */
export function iconSprite(kind: 'paw' | 'heart' | 'dots' | 'bang' | 'note') {
  const t = canvasTex(128, 128, c => {
    c.fillStyle = 'rgba(255,250,240,0.95)'; c.beginPath(); c.arc(64, 64, 54, 0, 7); c.fill();
    c.strokeStyle = 'rgba(90,70,60,0.25)'; c.lineWidth = 4; c.stroke();
    c.fillStyle = kind === 'heart' ? '#ff6b8b' : '#4a3b33';
    if (kind === 'paw') { c.beginPath(); c.ellipse(64, 76, 20, 16, 0, 0, 7); c.fill(); for (const [x, y] of [[38, 54], [54, 40], [74, 40], [90, 54]]) { c.beginPath(); c.ellipse(x, y, 7.5, 9, 0, 0, 7); c.fill(); } }
    if (kind === 'heart') { c.beginPath(); c.moveTo(64, 92); c.bezierCurveTo(20, 62, 36, 30, 64, 50); c.bezierCurveTo(92, 30, 108, 62, 64, 92); c.fill(); }
    if (kind === 'dots') for (const x of [42, 64, 86]) { c.beginPath(); c.arc(x, 66, 7, 0, 7); c.fill(); }
    if (kind === 'bang') { c.fillRect(58, 30, 12, 42); c.beginPath(); c.arc(64, 88, 7, 0, 7); c.fill(); }
    if (kind === 'note') { c.fillRect(70, 32, 6, 48); c.beginPath(); c.ellipse(62, 82, 13, 10, -0.4, 0, 7); c.fill(); c.fillRect(70, 32, 22, 8); }
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, toneMapped: false }));
  s.scale.setScalar(0.22); s.renderOrder = 10;
  return s;
}
