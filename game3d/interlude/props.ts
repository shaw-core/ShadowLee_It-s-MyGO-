// ============================================================
// 间章的道具与贴图（全部程序生成，统一卡通材质）
// 里面有几样来自 MV《折纸的世界-二人的房间》：爪印纸箱、橘子、钢琴、剪刀、窗台上的熊猫。
// ============================================================
import * as THREE from 'three';

let grad: THREE.DataTexture | null = null;
export const gradient = () => {
  if (grad) return grad;
  grad = new THREE.DataTexture(new Uint8Array([125, 125, 125, 255, 210, 210, 210, 255, 255, 255, 255, 255]), 3, 1, THREE.RGBAFormat);
  grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.needsUpdate = true; return grad;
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
export const box = (w: number, h: number, d: number, color: THREE.ColorRepresentation, x = 0, y = 0, z = 0) => mesh(new THREE.BoxGeometry(w, h, d), toon(color), x, y, z);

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
  // 一条剥下来连成一整条的橘子皮
  const curve = new THREE.CatmullRomCurve3(Array.from({ length: 14 }, (_, i) => new THREE.Vector3(0.18 + i * 0.03, 0.02 + Math.max(0, 0.1 - i * 0.012), Math.sin(i * 0.9) * 0.06)));
  g.add(mesh(new THREE.TubeGeometry(curve, 60, 0.008, 4), toon(0xf59a3c)));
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
/** 厕所女王的直播间：马桶 + 王冠 + 补光灯 + 悬臂麦克风架 + 小显示器 + 灯带 */
export function makeToiletStudio() {
  const g = new THREE.Group();
  const white = 0xf6f7fa;
  // 马桶
  const bowl = mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.38, 24), toon(white), 0, 0.19, 0.05); bowl.scale.z = 1.25; g.add(bowl);
  const seat = mesh(new THREE.TorusGeometry(0.17, 0.035, 8, 28), toon(0x6fa6ee), 0, 0.4, 0.06); seat.rotation.x = Math.PI / 2; seat.scale.y = 1.25; g.add(seat);
  const lid = mesh(new THREE.BoxGeometry(0.38, 0.4, 0.03), toon(0x6fa6ee), 0, 0.62, -0.17); lid.rotation.x = -0.12; g.add(lid);
  g.add(box(0.46, 0.42, 0.2, white, 0, 0.6, -0.3)); // 水箱
  // 王冠（厕所女王）：第一次坐上王座时戴到豆沙头上
  const crown = makeCrown(); crown.position.set(0, 0.85, -0.3); crown.rotation.z = 0.15; g.add(crown); g.userData.crown = crown;
  // 卷纸叠成的小台子 + 小显示器
  for (let i = 0; i < 3; i++) { const r = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.1, 16), toon(0xffffff), 0.5, 0.05 + i * 0.1, -0.2); g.add(r); }
  const mon = box(0.36, 0.22, 0.03, 0x1d1f2a, 0.5, 0.45, -0.2); mon.rotation.y = -0.5; g.add(mon);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.18), new THREE.MeshBasicMaterial({ toneMapped: false, map: canvasTex(256, 144, c => {
    const gr = c.createLinearGradient(0, 0, 256, 144); gr.addColorStop(0, '#2b3d7a'); gr.addColorStop(1, '#6fa6ee'); c.fillStyle = gr; c.fillRect(0, 0, 256, 144);
    c.fillStyle = 'rgba(255,255,255,0.85)'; for (let i = 0; i < 9; i++) c.fillRect(20 + rnd() * 160, 12 + i * 14, 30 + rnd() * 60, 6); // 弹幕（只画成条）
    c.fillStyle = '#ff5a6a'; c.beginPath(); c.arc(234, 18, 8, 0, 7); c.fill();
  }) }));
  scr.position.set(0.5 + Math.sin(-0.5) * 0.017, 0.45, -0.2 + Math.cos(-0.5) * 0.017); scr.rotation.y = -0.5; g.add(scr);
  // 环形补光灯
  const stand = mesh(new THREE.CylinderGeometry(0.01, 0.01, 1.4, 8), toon(0x30303a), -0.55, 0.7, -0.05); g.add(stand);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 10, 40), new THREE.MeshBasicMaterial({ color: 0xfff6e8, toneMapped: false }));
  ring.position.set(-0.55, 1.42, 0.0); ring.rotation.y = 0.6; g.add(ring);
  // 悬臂麦克风架（豆沙的麦克风装到这里）
  const arm1 = mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.5, 8), toon(0x30303a), 0.38, 0.95, -0.15); arm1.rotation.z = 0.9; g.add(arm1);
  const arm2 = mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.4, 8), toon(0x30303a), 0.18, 1.02, 0.08); arm2.rotation.x = 1.0; arm2.rotation.z = -0.4; g.add(arm2);
  g.userData.micMount = new THREE.Vector3(0.1, 0.92, 0.25);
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
