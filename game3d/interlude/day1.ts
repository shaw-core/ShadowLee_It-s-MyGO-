// ============================================================
// 间章 · 第 1 天「搬进来的第一天，箱子比家具多。」
//
// 傍晚的空房间。豆沙（玩家）把三个箱子里的东西放到该放的地方：
//   熊猫玩偶 → 窗台；熊猫闹钟 → 墙上；麦克风 → 桌上。
// 小室跪在右墙边装书架，缺螺丝：去工具箱拿螺丝递给她，书架装好，她站起来跟着你。
// 全部做完，小室说「过来」，两人坐在箱子上，拍下第一张合照。
// ============================================================
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Actor, loadDousha, loadShitsu, toonify } from './cast';
import { pandaDoll, pandaHead } from './doushaAcc';

const BASE = import.meta.env.BASE_URL + 'interlude/';

export interface Day1UI {
  prompt(text: string | null): void;
  caption(text: string | null): void;
  bubble(who: 'shitsu' | 'dousha', text: string | null, screen?: { x: number; y: number }): void;
  objectives(items: { text: string; done: boolean }[]): void;
  viewfinder(on: boolean): void;
  flash(): void;
  photo(dataUrl: string, caption: string): void;
  progress(p: number, label: string): void;
}

// ---------- 小工具 ----------
let grad: THREE.DataTexture | null = null;
const gradient = () => {
  if (grad) return grad;
  grad = new THREE.DataTexture(new Uint8Array([125, 125, 125, 255, 210, 210, 210, 255, 255, 255, 255, 255]), 3, 1, THREE.RGBAFormat);
  grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.needsUpdate = true; return grad;
};
const toon = (color: THREE.ColorRepresentation, map?: THREE.Texture | null) =>
  new THREE.MeshToonMaterial({ color, map: map ?? null, gradientMap: gradient() });
function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, repeat?: [number, number]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const ease = (t: number) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

// ---------- 贴图 ----------
const woodFloor = () => canvasTex(1024, 1024, c => {
  const rows = 8;
  for (let r = 0; r < rows; r++) {
    let x = -rnd() * 400;
    while (x < 1024) {
      const len = 300 + rnd() * 300, tone = 150 + rnd() * 30;
      c.fillStyle = `rgb(${tone + 40},${tone - 2},${tone - 50})`;
      c.fillRect(x, r * 128, len, 128);
      for (let i = 0; i < 14; i++) { // 木纹
        c.strokeStyle = `rgba(90,55,30,${0.05 + rnd() * 0.08})`; c.lineWidth = 1 + rnd() * 2;
        const y = r * 128 + rnd() * 128; c.beginPath(); c.moveTo(x, y);
        c.bezierCurveTo(x + len * 0.3, y + rnd() * 10 - 5, x + len * 0.6, y + rnd() * 10 - 5, x + len, y + rnd() * 8 - 4); c.stroke();
      }
      c.fillStyle = 'rgba(60,35,20,0.55)'; c.fillRect(x, r * 128, 3, 128);
      x += len;
    }
    c.fillStyle = 'rgba(60,35,20,0.6)'; c.fillRect(0, r * 128, 1024, 3);
  }
}, [3, 2.5]);
const wallpaper = () => canvasTex(512, 512, c => {
  c.fillStyle = '#f3e9da'; c.fillRect(0, 0, 512, 512);
  c.fillStyle = 'rgba(200,170,140,0.18)';
  for (let y = 0; y < 512; y += 64) for (let x = (y / 64) % 2 ? 32 : 0; x < 512; x += 64) { c.beginPath(); c.arc(x, y, 3, 0, Math.PI * 2); c.fill(); }
}, [6, 3]);
function cardboard(label?: string) {
  return canvasTex(512, 512, c => {
    c.fillStyle = '#c99a62'; c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(120,80,40,${rnd() * 0.06})`; c.fillRect(0, rnd() * 512, 512, 1 + rnd() * 3); }
    c.fillStyle = 'rgba(230,210,170,0.85)'; c.fillRect(226, 0, 60, 512); // 胶带
    if (label) {
      c.fillStyle = 'rgba(40,30,30,0.85)'; c.font = 'bold 54px "PingFang SC","Microsoft YaHei",sans-serif'; c.textAlign = 'center';
      c.save(); c.translate(256, 330); c.rotate(-0.06); c.fillText(label, 0, 0); c.restore();
    }
  });
}
const skyTex = () => canvasTex(1024, 512, c => {
  const g = c.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#5f7fb8'); g.addColorStop(0.45, '#f2a97a'); g.addColorStop(0.75, '#ffd29a'); g.addColorStop(1, '#ffe7c2');
  c.fillStyle = g; c.fillRect(0, 0, 1024, 512);
  c.fillStyle = 'rgba(255,240,200,0.95)'; c.beginPath(); c.arc(700, 360, 46, 0, Math.PI * 2); c.fill(); // 夕阳
  const sg = c.createRadialGradient(700, 360, 40, 700, 360, 260); sg.addColorStop(0, 'rgba(255,220,160,0.6)'); sg.addColorStop(1, 'rgba(255,220,160,0)');
  c.fillStyle = sg; c.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(255,230,210,0.35)'; c.beginPath(); c.ellipse(rnd() * 1024, 60 + rnd() * 150, 120 + rnd() * 160, 10 + rnd() * 14, 0, 0, Math.PI * 2); c.fill(); }
  // 远处楼群剪影
  let x = 0;
  while (x < 1024) {
    const w = 40 + rnd() * 90, h = 60 + rnd() * 170;
    c.fillStyle = `rgba(${90 + rnd() * 30},${80 + rnd() * 20},${110 + rnd() * 30},0.92)`; c.fillRect(x, 512 - h, w, h);
    for (let wy = 512 - h + 10; wy < 500; wy += 16) for (let wx = x + 6; wx < x + w - 8; wx += 12)
      if (rnd() < 0.18) { c.fillStyle = 'rgba(255,220,150,0.9)'; c.fillRect(wx, wy, 5, 7); }
    x += w + 4;
  }
});

// ---------- 道具 ----------
function makeBox(w: number, h: number, d: number, label?: string) {
  const g = new THREE.Group();
  const side = toon(0xffffff, cardboard(label)), top = toon(0xffffff, cardboard());
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, top, top, side, side]);
  body.position.y = h / 2; body.castShadow = body.receiveShadow = true; g.add(body);
  // 盖子（四片，打开时往外翻）
  const flaps: THREE.Object3D[] = [];
  const flapMat = toon(0xd6a96f);
  for (const [axis, sgn, len] of [['x', 1, d / 2], ['x', -1, d / 2], ['z', 1, w / 2], ['z', -1, w / 2]] as const) {
    const pivot = new THREE.Group();
    const fw = axis === 'x' ? w : len, fd = axis === 'x' ? len : d;
    const flap = new THREE.Mesh(new THREE.BoxGeometry(fw, 0.006, fd), flapMat);
    flap.castShadow = true;
    if (axis === 'x') { pivot.position.set(0, h, sgn * d / 2); flap.position.z = -sgn * len / 2; }
    else { pivot.position.set(sgn * w / 2, h, 0); flap.position.x = -sgn * len / 2; }
    pivot.add(flap); pivot.userData = { axis, sgn }; g.add(pivot); flaps.push(pivot);
  }
  g.userData.flaps = flaps; g.userData.h = h;
  return g;
}
function openFlaps(box: THREE.Object3D, t: number) {
  for (const p of box.userData.flaps as THREE.Object3D[]) {
    const { axis, sgn } = p.userData; const a = ease(t) * 2.1;
    if (axis === 'x') p.rotation.x = sgn * a; else p.rotation.z = -sgn * a;
  }
}
function makeClock() {
  const g = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 32), toon(0x222228)); rim.rotation.x = Math.PI / 2; g.add(rim);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.105, 32), toon(0xffffff, canvasTex(256, 256, c => {
    c.fillStyle = '#fffaf0'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#222';
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; c.fillRect(128 + Math.sin(a) * 100 - 3, 128 - Math.cos(a) * 100 - 6, 6, 12); }
    c.fillStyle = '#111'; c.beginPath(); c.ellipse(92, 112, 22, 28, -0.4, 0, 7); c.ellipse(164, 112, 22, 28, 0.4, 0, 7); c.fill(); // 熊猫眼圈
    c.fillStyle = '#fff'; c.beginPath(); c.arc(96, 108, 7, 0, 7); c.arc(160, 108, 7, 0, 7); c.fill();
  })));
  face.position.z = 0.026; g.add(face);
  const hand = (len: number, a: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.008, len, 0.004), toon(0x111111)); m.geometry.translate(0, len / 2, 0); m.position.z = 0.03; m.rotation.z = a; g.add(m); };
  hand(0.06, -3.665); hand(0.085, 0); // 七点整：时针指 7，分针指 12 —— 停在她说「马上开播」的那一刻
  for (const sx of [-1, 1]) { const ear = new THREE.Mesh(new THREE.SphereGeometry(0.04, 16, 12), toon(0x1b1b22)); ear.position.set(sx * 0.09, 0.1, 0); g.add(ear); }
  return g;
}
function makeMic() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.02, 24), toon(0x2a2a30)); base.position.y = 0.01; g.add(base);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 8), toon(0x9aa0aa)); pole.position.y = 0.13; g.add(pole);
  const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.07, 6, 16), toon(0x35353d)); head.position.y = 0.28; head.rotation.x = 0.25; g.add(head);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.037, 0.006, 6, 24), toon(0x6fa6ee)); ring.position.y = 0.26; ring.rotation.x = Math.PI / 2 + 0.25; g.add(ring);
  return g;
}
function makeScrews() {
  const g = new THREE.Group();
  const bag = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 0.02), new THREE.MeshToonMaterial({ color: 0xe8f0ff, transparent: true, opacity: 0.85, gradientMap: gradient() }));
  g.add(bag);
  for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.03, 6), toon(0xb8bcc6)); s.position.set((rnd() - 0.5) * 0.06, (rnd() - 0.5) * 0.08, 0); s.rotation.z = rnd() * 3; g.add(s); }
  return g;
}
function makeToolbox() {
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 0.22), toon(0xd94a3a)); b.position.y = 0.1; b.castShadow = true; g.add(b);
  const h = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.012, 6, 16, Math.PI), toon(0x333333)); h.position.y = 0.2; g.add(h);
  return g;
}
/** 发光的放置提示圈 */
function makeMarker() {
  const m = new THREE.Mesh(new THREE.RingGeometry(0.09, 0.13, 40), new THREE.MeshBasicMaterial({ color: 0xfff1b8, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
  m.renderOrder = 5; return m;
}

// ============================================================
type Phase = 'play' | 'gather' | 'sit' | 'photo' | 'done';
interface Spot { id: string; label: string; pos: THREE.Vector3; marker: THREE.Mesh; place: (item: THREE.Object3D) => void; item: string; }
interface Obstacle { min: THREE.Vector2; max: THREE.Vector2; }

export class Day1 {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(50, 1, 0.05, 60);
  composer!: EffectComposer;
  private clock = new THREE.Clock();
  private raf = 0;
  private keys = new Set<string>();
  private dousha!: Actor; private shitsu!: Actor;
  private camYaw = 0.3; private camPitch = 0.3; private camDist = 3.0;
  private obstacles: Obstacle[] = [];
  private interactables: { pos: THREE.Vector3; r: number; label: () => string | null; act: () => void }[] = [];
  private busy = 0;                  // 正在播一次性动作，不能走
  private carrying: THREE.Object3D | null = null; private carryId = '';
  private spots: Spot[] = [];
  private done = new Set<string>();
  private phase: Phase = 'play';
  private goal: THREE.Vector3 | null = null;
  private shitsuState: 'build' | 'follow' | 'toSeat' | 'sit' = 'build';
  private shelfBuilt!: THREE.Object3D; private shelfParts!: THREE.Object3D;
  private seat = new THREE.Vector3(-0.15, 0, -0.35);
  private tweens: { t: number; dur: number; fn: (k: number) => void; end?: () => void }[] = [];
  private dust!: THREE.Points;
  private walls: { mesh: THREE.Mesh; n: THREE.Vector3 }[] = [];
  private lastObj = '';
  private bubbleTimer = 0; private bubbleText = '';
  private onExit: (finished: boolean) => void;

  constructor(private host: HTMLElement, private ui: Day1UI, onExit: (finished: boolean) => void) {
    this.onExit = onExit;
    (window as any).__day1 = this; // 调试 / 自动化测试用
    this.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NeutralToneMapping; this.renderer.toneMappingExposure = 0.95;
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFShadowMap;
    host.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.cssText = 'width:100%;height:100%;display:block;touch-action:none';
  }

  async load() {
    this.ui.progress(0.05, '展开回忆……');
    this.buildRoom();
    this.ui.progress(0.15, '把家具搬进来……');
    await this.loadFurniture();
    this.ui.progress(0.35, '豆沙进门了……');
    const [d, s] = await Promise.all([loadDousha(), loadShitsu()]);
    this.dousha = d; this.shitsu = s;
    this.ui.progress(0.9, '小室在装书架……');
    d.object.position.set(0.25, 0, 0.75); d.object.rotation.y = Math.PI;
    s.object.position.set(1.95, 0, 0.55); s.object.rotation.y = Math.PI / 2;
    this.scene.add(d.object, s.object);
    d.settle(); s.settle();
    s.play('Fixing_Kneeling', { fade: 0 });
    this.setupPost();
    this.bindInput();
    this.resize();
    this.ui.progress(1, '');
  }

  // ---------- 房间 ----------
  private buildRoom() {
    const W = 5.5, D = 4.5, H = 2.7;
    this.scene.background = new THREE.Color(0x2a2230);
    this.scene.fog = new THREE.Fog(0x3a2c34, 9, 18);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), toon(0xffffff, woodFloor()));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; this.scene.add(floor);
    const wallMat = toon(0xffffff, wallpaper());
    const wall = (w: number, h: number, pos: THREE.Vector3, ry: number, holes?: (s: THREE.Shape) => void) => {
      const shape = new THREE.Shape(); shape.moveTo(-w / 2, 0); shape.lineTo(w / 2, 0); shape.lineTo(w / 2, h); shape.lineTo(-w / 2, h); shape.closePath();
      holes?.(shape);
      const geo = new THREE.ShapeGeometry(shape);
      const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + w / 2) / w, uv.getY(i) / h);
      const m = new THREE.Mesh(geo, wallMat); m.position.copy(pos); m.rotation.y = ry; m.receiveShadow = true; this.scene.add(m);
      this.walls.push({ mesh: m, n: new THREE.Vector3(Math.sin(ry), 0, Math.cos(ry)) });
      // 踢脚线
      const sk = new THREE.Mesh(new THREE.BoxGeometry(w, 0.09, 0.02), toon(0x8a6040)); sk.position.set(0, 0.045, 0.01); m.add(sk);
      return m;
    };
    // 窗（左墙）：洞 + 窗框 + 窗外夕阳
    const win = { z: -0.3, y: 0.95, w: 1.6, h: 1.3 };
    wall(D, H, new THREE.Vector3(-W / 2, 0, 0), Math.PI / 2, s => {
      const hole = new THREE.Path(); const x0 = -(win.z) - win.w / 2; // 左墙旋转后局部 x = -z
      hole.moveTo(x0, win.y); hole.lineTo(x0 + win.w, win.y); hole.lineTo(x0 + win.w, win.y + win.h); hole.lineTo(x0, win.y + win.h); hole.closePath();
      s.holes.push(hole);
    });
    wall(W, H, new THREE.Vector3(0, 0, -D / 2), 0);
    wall(D, H, new THREE.Vector3(W / 2, 0, 0), -Math.PI / 2);
    const front = wall(W, H, new THREE.Vector3(0, 0, D / 2), Math.PI);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), toon(0xf7efe6)); ceil.rotation.x = Math.PI / 2; ceil.position.y = H; this.scene.add(ceil);
    // 窗框、窗台、窗外
    const frameMat = toon(0xf4f1ea);
    const fx = -W / 2 + 0.01;
    const bar = (w: number, h: number, d: number, p: [number, number, number]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), frameMat); b.position.set(...p); b.castShadow = true; this.scene.add(b); };
    bar(0.1, 0.06, win.w + 0.12, [fx, win.y + win.h + 0.03, win.z]);
    bar(0.1, 0.06, win.w + 0.12, [fx, win.y - 0.03, win.z]);
    bar(0.1, win.h, 0.06, [fx, win.y + win.h / 2, win.z - win.w / 2 - 0.03]);
    bar(0.1, win.h, 0.06, [fx, win.y + win.h / 2, win.z + win.w / 2 + 0.03]);
    bar(0.06, win.h, 0.04, [fx, win.y + win.h / 2, win.z]);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, win.w + 0.3), toon(0xe9dccb)); sill.position.set(-W / 2 + 0.12, win.y - 0.02, win.z); sill.castShadow = sill.receiveShadow = true; this.scene.add(sill);
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(30, 12), new THREE.MeshBasicMaterial({ map: skyTex(), toneMapped: false, fog: false }));
    sky.position.set(-W / 2 - 4, 2.2, win.z); sky.rotation.y = Math.PI / 2; this.scene.add(sky);
    // 窗帘
    const curtainMat = new THREE.MeshToonMaterial({ color: 0xf6e2c8, gradientMap: gradient(), side: THREE.DoubleSide });
    for (const sz of [-1, 1]) {
      const geo = new THREE.PlaneGeometry(0.45, 1.75, 16, 1);
      const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 40) * 0.025);
      geo.computeVertexNormals();
      const c = new THREE.Mesh(geo, curtainMat); c.rotation.y = Math.PI / 2; c.position.set(-W / 2 + 0.09, win.y + win.h / 2 + 0.12, win.z + sz * (win.w / 2 + 0.22)); c.castShadow = true; this.scene.add(c);
    }
    this.obstacles.push({ min: new THREE.Vector2(-W / 2 - 1, -D / 2 - 1), max: new THREE.Vector2(-W / 2 + 0.25, D / 2 + 1) }); // 左墙
    this.obstacles.push({ min: new THREE.Vector2(W / 2 - 0.25, -D / 2 - 1), max: new THREE.Vector2(W / 2 + 1, D / 2 + 1) });
    this.obstacles.push({ min: new THREE.Vector2(-W / 2 - 1, -D / 2 - 1), max: new THREE.Vector2(W / 2 + 1, -D / 2 + 0.25) });
    this.obstacles.push({ min: new THREE.Vector2(-W / 2 - 1, D / 2 - 0.25), max: new THREE.Vector2(W / 2 + 1, D / 2 + 1) });
    // 门（前墙右侧，装饰）
    // 门挂在前墙上，前墙隐藏时一起隐藏（前墙旋转了 180°，局部 x = -世界 x）
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.05, 0.05), toon(0xb98a5e)); door.position.set(-1.7, 1.025, 0.03); front.add(door);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.03), toon(0xd9c27a)); knob.position.set(-1.35, 1.0, 0.07); front.add(knob);

    // ---- 光 ----
    this.scene.add(new THREE.HemisphereLight(0xfff0e2, 0x6a5a58, 1.15));
    const sun = new THREE.DirectionalLight(0xffc08c, 2.3);
    sun.position.set(-6, 3.2, -0.6); sun.target.position.set(0.5, 0, 0.2);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
    Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 3, bottom: -3, near: 0.5, far: 14 });
    this.scene.add(sun, sun.target);
    const fill = new THREE.PointLight(0xffe2c0, 1.1, 6, 1.6); fill.position.set(1.2, 2.2, 0.6); this.scene.add(fill);
    const bounce = new THREE.PointLight(0xffc896, 1.2, 5, 2); bounce.position.set(-1.5, 0.3, -0.2); this.scene.add(bounce);
    // 光柱：从窗口斜射进来的几片加色平面
    const shaftTex = canvasTex(64, 256, c => {
      const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(255,214,160,0.55)'); g.addColorStop(1, 'rgba(255,214,160,0)');
      c.fillStyle = g; c.fillRect(0, 0, 64, 256);
    });
    for (let i = 0; i < 4; i++) {
      const sh = new THREE.Mesh(new THREE.PlaneGeometry(0.35 + i * 0.05, 3.6), new THREE.MeshBasicMaterial({ map: shaftTex, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
      sh.position.set(-1.4, 1.15, win.z - 0.6 + i * 0.4); sh.rotation.set(0, Math.PI / 2, -1.12);
      this.scene.add(sh);
    }
    // 灰尘
    const n = 260, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pos[i * 3] = -2.4 + rnd() * 2.6; pos[i * 3 + 1] = 0.2 + rnd() * 2; pos[i * 3 + 2] = -1.4 + rnd() * 2.2; }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const dotTex = canvasTex(32, 32, c => { const g = c.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,240,210,1)'); g.addColorStop(1, 'rgba(255,240,210,0)'); c.fillStyle = g; c.fillRect(0, 0, 32, 32); });
    this.dust = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.022, map: dotTex, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    this.scene.add(this.dust);
  }

  private async loadFurniture() {
    const loader = new GLTFLoader();
    const get = async (name: string) => {
      const g = await loader.loadAsync(`${BASE}room/${name}.gltf`);
      g.scene.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.material = toonify(m.material as THREE.Material); (m.material as THREE.MeshToonMaterial).alphaTest = 0; } });
      return g.scene;
    };
    const K = 0.62; // KayKit 的家具比真实尺寸大一半多，统一缩到真实比例
    const place = async (name: string, x: number, z: number, ry = 0, s = 1, block = true) => {
      const o = await get(name); o.position.set(x, 0, z); o.rotation.y = ry; o.scale.setScalar(s * K); this.scene.add(o);
      if (block) {
        const b = new THREE.Box3().setFromObject(o);
        this.obstacles.push({ min: new THREE.Vector2(b.min.x - 0.05, b.min.z - 0.05), max: new THREE.Vector2(b.max.x + 0.05, b.max.z + 0.05) });
      }
      return o;
    };
    await Promise.all([
      place('bed_single_A', -1.95, -1.45, Math.PI / 2),
      place('rug_rectangle_stripes_A', 0.1, 0.4, 0, 1, false),
      place('table_medium', 1.15, -1.85, 0),
      place('chair_A_wood', 1.15, -1.25, Math.PI),
      place('lamp_standing', 2.4, -1.85, 0),
      place('cabinet_small', -0.55, -1.95, 0),
      place('cactus_medium_A', -2.45, 1.4, 0, 1),
    ]);
    // 书架（自己搭的木书架）：一开始是散在地上的板子，递完螺丝才立起来
    const boardMat = toon(0xc9a27a), backMat = toon(0xb08860);
    const shelf = new THREE.Group();
    const bw = 0.85, bh = 1.6, bd = 0.32, t = 0.025;
    const add = (w: number, h: number, d: number, x: number, y: number, z: number, m = boardMat) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; shelf.add(b); };
    add(t, bh, bd, -bw / 2, bh / 2, 0); add(t, bh, bd, bw / 2, bh / 2, 0); add(bw, t, bd, 0, bh, 0); add(bw, t, bd, 0, 0.06, 0);
    for (let i = 1; i < 4; i++) add(bw - t, t, bd, 0, 0.06 + i * 0.38, 0);
    add(bw, bh, 0.01, 0, bh / 2, -bd / 2, backMat);
    // 书：装好以后才看得到（第二层留空，以后放熊猫）
    const bookColors = [0x6f8fd6, 0xe9b44c, 0xd96c6c, 0x7cbf8e, 0xf2efe6, 0x9a7ad1, 0x3c4a6b];
    for (const level of [0, 2, 3]) {
      let x = -bw / 2 + 0.04;
      while (x < bw / 2 - 0.08) {
        const w = 0.025 + rnd() * 0.03, h = 0.2 + rnd() * 0.1;
        const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.18), toon(bookColors[Math.floor(rnd() * bookColors.length)]));
        b.position.set(x + w / 2, 0.06 + t / 2 + level * 0.38 + h / 2, 0.02); if (rnd() < 0.12) b.rotation.z = 0.25;
        shelf.add(b); x += w + 0.004;
        if (rnd() < 0.08) x += 0.12;
      }
    }
    shelf.position.set(2.55, 0, 0.55); shelf.rotation.y = -Math.PI / 2; this.scene.add(shelf);
    this.shelfBuilt = shelf; shelf.visible = false;
    this.obstacles.push({ min: new THREE.Vector2(2.35, 0.1), max: new THREE.Vector2(2.8, 1.0) });
    this.shelfParts = new THREE.Group();
    for (let i = 0; i < 5; i++) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.025, 0.3), boardMat); b.castShadow = b.receiveShadow = true;
      b.position.set(2.35 + (i % 2) * 0.05, 0.013 + i * 0.026, 0.1 + i * 0.22); b.rotation.y = -Math.PI / 2 + (rnd() - 0.5) * 0.4; this.shelfParts.add(b);
    }
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.6, 0.025), boardMat); side.position.set(2.55, 0.8, 0.95); side.rotation.x = 0.12; side.castShadow = true; this.shelfParts.add(side);
    this.scene.add(this.shelfParts);
    const pf = await get('pictureframe_medium'); pf.position.set(0.9, 1.45, -2.24); pf.scale.setScalar(0.62); this.scene.add(pf);

    // ---- 箱子和要放的东西 ----
    const deco = [[1.9, 1.6, 0.5, 0.45, 0.4], [1.95, 1.62, 0.45, 0.35, 0.36], [-2.1, 0.55, 0.55, 0.4, 0.45], [2.2, -0.65, 0.4, 0.3, 0.35]];
    for (const [x, z, w, h, d] of deco) {
      const b = makeBox(w, h, d); b.position.set(x, 0, z); b.rotation.y = rnd() * 0.5; this.scene.add(b);
      this.obstacles.push({ min: new THREE.Vector2(x - w / 2 - 0.05, z - d / 2 - 0.05), max: new THREE.Vector2(x + w / 2 + 0.05, z + d / 2 + 0.05) });
    }
    // 叠在 (1.9,1.6) 上的一只
    const top = makeBox(0.4, 0.3, 0.32); top.position.set(1.92, 0.45, 1.58); top.rotation.y = 0.3; this.scene.add(top);
    // 结尾坐的两只箱子
    for (const dx of [-0.28, 0.28]) {
      const b = makeBox(0.5, 0.4, 0.42); b.position.set(this.seat.x + dx, 0, this.seat.z - 0.05); this.scene.add(b);
    }
    this.obstacles.push({ min: new THREE.Vector2(this.seat.x - 0.6, this.seat.z - 0.3), max: new THREE.Vector2(this.seat.x + 0.6, this.seat.z + 0.2) });

    const items: { id: string; label: string; boxPos: [number, number]; make: () => THREE.Object3D; spot: { label: string; pos: THREE.Vector3; rot: number } }[] = [
      { id: 'plush', label: '熊猫', boxPos: [-0.85, 0.95], make: () => { const p = pandaDoll(0.16); return p; }, spot: { label: '放到窗台上', pos: new THREE.Vector3(-2.62, 0.95, -0.55), rot: Math.PI / 2 } },
      { id: 'clock', label: '闹钟', boxPos: [0.75, 1.25], make: () => { const c = makeClock(); c.scale.setScalar(1.5); return c; }, spot: { label: '挂到墙上', pos: new THREE.Vector3(-0.55, 1.95, -2.2), rot: 0 } },
      { id: 'mic', label: '直播用', boxPos: [-1.45, 1.55], make: makeMic, spot: { label: '摆到桌上', pos: new THREE.Vector3(1.0, 0.0, -1.9), rot: 0.3 } },
    ];
    // 桌面高度
    const deskTop = new THREE.Box3().setFromObject(this.scene.children.find(o => o.position.x === 1.15 && o.position.z === -1.85)!).max.y;
    items[2].spot.pos.y = deskTop;
    for (const it of items) {
      const box = makeBox(0.55, 0.42, 0.45, it.label);
      box.position.set(it.boxPos[0], 0, it.boxPos[1]); box.rotation.y = (rnd() - 0.5) * 0.6; this.scene.add(box);
      this.obstacles.push({ min: new THREE.Vector2(it.boxPos[0] - 0.32, it.boxPos[1] - 0.28), max: new THREE.Vector2(it.boxPos[0] + 0.32, it.boxPos[1] + 0.28) });
      const item = it.make(); item.visible = false; this.scene.add(item);
      item.traverse(o => { (o as THREE.Mesh).castShadow = true; });
      let opened = false;
      const spotMarker = makeMarker(); spotMarker.visible = false;
      spotMarker.position.copy(it.spot.pos).add(new THREE.Vector3(0, 0.012, 0));
      if (it.id === 'clock') { spotMarker.position.z += 0.02; } else spotMarker.rotation.x = -Math.PI / 2;
      this.scene.add(spotMarker);
      const spot: Spot = {
        id: it.id, label: it.spot.label, pos: it.spot.pos, marker: spotMarker, item: it.id,
        place: (obj) => {
          this.scene.attach(obj);
          const from = obj.position.clone(), to = it.spot.pos.clone();
          if (it.id === 'clock') to.z += 0.04;
          const q0 = obj.quaternion.clone(), q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, it.spot.rot, 0));
          this.tween(0.6, k => { obj.position.lerpVectors(from, to, ease(k)); obj.position.y += Math.sin(k * Math.PI) * 0.15; obj.quaternion.slerpQuaternions(q0, q1, ease(k)); });
        },
      };
      this.spots.push(spot);
      this.interactables.push({
        pos: new THREE.Vector3(it.boxPos[0], 0, it.boxPos[1]), r: 0.85,
        label: () => (!opened && !this.carrying ? `E 打开「${it.label}」箱子` : null),
        act: () => {
          opened = true;
          this.face(box.position);
          this.oneShot('Chest_Open', 1.3, () => {
            item.visible = true; this.pickUp(item, it.id);
          });
          this.tween(0.7, k => openFlaps(box, k));
        },
      });
      const spotPos = it.spot.pos.clone(); spotPos.y = 0;
      if (it.id === 'plush') spotPos.x += 0.45;
      if (it.id === 'clock') spotPos.z += 0.55;
      if (it.id === 'mic') spotPos.z += 0.65;
      this.interactables.push({
        pos: spotPos, r: 0.9,
        label: () => (this.carryId === it.id ? `E ${it.spot.label}` : null),
        act: () => {
          const obj = this.carrying!; this.carrying = null; this.carryId = ''; spotMarker.visible = false;
          this.face(it.spot.pos);
          this.oneShot('PickUp_Table', 1.0, () => {});
          this.after(0.35, () => { spot.place(obj); this.markDone(it.id); });
        },
      });
    }
    // 工具箱 → 螺丝 → 小室
    const tb = makeToolbox(); tb.position.set(1.85, 0, -0.95); tb.rotation.y = 0.4; this.scene.add(tb);
    this.obstacles.push({ min: new THREE.Vector2(1.6, -1.12), max: new THREE.Vector2(2.08, -0.78) });
    let tookScrews = false;
    this.interactables.push({
      pos: new THREE.Vector3(1.75, 0, -0.65), r: 0.8,
      label: () => (!tookScrews && !this.carrying ? 'E 拿一袋螺丝' : null),
      act: () => { tookScrews = true; this.face(tb.position); this.oneShot('Interact', 0.9, () => { const s = makeScrews(); this.scene.add(s); this.pickUp(s, 'screws'); }); },
    });
    this.interactables.push({
      pos: new THREE.Vector3(1.55, 0, 0.55), r: 0.9,
      label: () => (this.carryId === 'screws' ? 'E 把螺丝递给小室' : null),
      act: () => {
        const s = this.carrying!; this.carrying = null; this.carryId = '';
        this.face(this.shitsu.object.position);
        this.oneShot('Interact', 0.9, () => {});
        this.after(0.3, () => {
          s.removeFromParent();
          this.say('嗯');
          this.shitsu.play('Yes', { loop: false, done: () => {
            // 书架立起来
            this.shelfParts.visible = false; this.shelfBuilt.visible = true;
            const y0 = this.shelfBuilt.scale.y; this.shelfBuilt.scale.y = 0.01;
            this.tween(0.5, k => { this.shelfBuilt.scale.y = Math.max(0.01, y0 * ease(k)); });
            this.puff(new THREE.Vector3(2.4, 0.1, 0.55));
            this.shitsuState = 'follow'; this.shitsu.play('Idle_Loop');
            this.markDone('shelf');
          } });
        });
      },
    });
    // 结尾坐下
    this.interactables.push({
      pos: this.seat.clone().add(new THREE.Vector3(0.28, 0, 0.45)), r: 0.75,
      label: () => (this.phase === 'gather' && !this.carrying ? 'E 坐下' : null),
      act: () => this.sitDown(),
    });
    this.updateObjectives();
  }

  // ---------- 交互 ----------
  private pickUp(obj: THREE.Object3D, id: string) {
    this.carrying = obj; this.carryId = id;
    this.dousha.object.add(obj);
    obj.position.set(0, id === 'screws' ? 0.95 : id === 'clock' ? 0.98 : 0.92, 0.32);
    obj.rotation.set(0, 0, 0);
    if (id === 'plush') obj.position.y = 0.85;
    for (const s of this.spots) s.marker.visible = s.item === id;
  }
  private oneShot(clip: Parameters<Actor['play']>[0], dur: number, then: () => void) {
    this.busy = dur;
    this.dousha.play(clip, { loop: false, fade: 0.15 });
    this.after(dur * 0.6, then);
  }
  private face(p: THREE.Vector3) {
    const o = this.dousha.object.position;
    this.dousha.object.rotation.y = Math.atan2(p.x - o.x, p.z - o.z);
  }
  private markDone(id: string) {
    this.done.add(id); this.updateObjectives();
    if (['plush', 'clock', 'mic', 'shelf'].every(k => this.done.has(k)) && this.phase === 'play') {
      this.phase = 'gather';
      this.after(1.2, () => { this.say('过来'); this.shitsuState = 'toSeat'; this.updateObjectives(); });
    }
  }
  private updateObjectives() {
    const n = ['plush', 'clock', 'mic'].filter(k => this.done.has(k)).length;
    const list = [
      { text: `把箱子里的东西放好（${n}/3）`, done: n === 3 },
      { text: '小室的书架少了螺丝', done: this.done.has('shelf') },
    ];
    if (this.phase !== 'play') list.push({ text: '和小室坐一会儿', done: this.phase === 'photo' || this.phase === 'done' });
    const key = JSON.stringify(list); if (key !== this.lastObj) { this.lastObj = key; this.ui.objectives(list); }
  }
  private say(text: string) { this.bubbleText = text; this.bubbleTimer = 2.4; }
  private puff(at: THREE.Vector3) {
    const g = new THREE.Group(); this.scene.add(g);
    const mat = new THREE.MeshBasicMaterial({ color: 0xfff3e0, transparent: true, opacity: 0.8, depthWrite: false });
    const parts: { m: THREE.Mesh; v: THREE.Vector3 }[] = [];
    for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.06 + rnd() * 0.05, 8, 6), mat); m.position.copy(at); g.add(m); parts.push({ m, v: new THREE.Vector3(rnd() - 0.5, rnd() * 0.6, rnd() - 0.5).multiplyScalar(1.4) }); }
    this.tween(0.8, k => { for (const p of parts) { p.m.position.addScaledVector(p.v, 0.016); p.m.scale.setScalar(1 + k * 1.5); } mat.opacity = 0.8 * (1 - k); }, () => this.scene.remove(g));
  }
  private tween(dur: number, fn: (k: number) => void, end?: () => void) { this.tweens.push({ t: 0, dur, fn, end }); }
  /** 按游戏时间延迟（和动画同一个时钟，掉帧时也对得上） */
  private after(sec: number, fn: () => void) { this.tween(sec, () => {}, fn); }

  private sitDown() {
    this.phase = 'sit'; this.goal = null;
    const d = this.dousha, s = this.shitsu;
    d.object.position.set(this.seat.x + 0.28, 0, this.seat.z + 0.12); d.object.rotation.y = 0;
    s.object.position.set(this.seat.x - 0.28, 0, this.seat.z + 0.12); s.object.rotation.y = 0;
    d.settle(); s.settle();
    d.play('Sitting_Enter', { loop: false, fade: 0.2, done: () => d.play('Sitting_Idle_Loop') });
    s.play('Sitting_Enter', { loop: false, fade: 0.2, done: () => s.play('Sitting_Idle_Loop') });
    this.shitsuState = 'sit';
    this.updateObjectives();
    // 镜头慢慢移到正前方
    const from = { yaw: this.camYaw, pitch: this.camPitch, dist: this.camDist };
    this.tween(2.2, k => { const e = ease(k); this.camYaw = from.yaw * (1 - e); this.camPitch = from.pitch + (0.1 - from.pitch) * e; this.camDist = from.dist + (1.75 - from.dist) * e; }, () => {
      this.phase = 'photo'; this.ui.viewfinder(true); this.ui.prompt('E / 点击 按下快门');
    });
  }
  private shutter() {
    if (this.phase !== 'photo') return;
    this.phase = 'done'; this.ui.prompt(null);
    this.ui.viewfinder(false);
    this.composer.render();
    const url = this.renderer.domElement.toDataURL('image/jpeg', 0.92);
    this.ui.flash();
    this.after(0.45, () => this.ui.photo(url, '搬进来的第一天，箱子比家具多。'));
    this.updateObjectives();
  }

  private interact() {
    if (this.phase === 'photo') { this.shutter(); return; }
    if (this.busy > 0 || this.phase === 'sit' || this.phase === 'done') return;
    const it = this.nearest(); if (it) it.act();
  }
  private nearest() {
    const p = this.dousha.object.position; let best: (typeof this.interactables)[number] | null = null, bd = 1e9;
    for (const it of this.interactables) {
      if (!it.label()) continue;
      const d = Math.hypot(it.pos.x - p.x, it.pos.z - p.z);
      if (d < it.r && d < bd) { bd = d; best = it; }
    }
    return best;
  }

  // ---------- 输入 ----------
  private bindInput() {
    const el = this.renderer.domElement;
    const kd = (e: KeyboardEvent) => {
      this.keys.add(e.code);
      if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); this.interact(); }
      if (e.code === 'Escape') this.onExit(false);
    };
    const ku = (e: KeyboardEvent) => this.keys.delete(e.code);
    let drag: { x: number; y: number; moved: number } | null = null;
    const pd = (e: PointerEvent) => { drag = { x: e.clientX, y: e.clientY, moved: 0 }; el.setPointerCapture(e.pointerId); };
    const pm = (e: PointerEvent) => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
      if (this.phase === 'play' || this.phase === 'gather') { this.camYaw -= dx * 0.006; this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.004, 0.05, 0.9); }
    };
    const pu = (e: PointerEvent) => {
      if (!drag) return;
      const click = drag.moved < 6; drag = null;
      if (!click) return;
      if (this.phase === 'photo') { this.shutter(); return; }
      // 点击：点到可交互的东西附近 = 走过去并交互；点地板 = 走过去
      const r = el.getBoundingClientRect();
      const m = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      const ray = new THREE.Raycaster(); ray.setFromCamera(m, this.camera);
      const hit = new THREE.Vector3();
      if (ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit)) {
        const near = this.nearest();
        if (near && Math.hypot(near.pos.x - hit.x, near.pos.z - hit.z) < 0.7) { this.interact(); return; }
        this.goal = hit;
      }
    };
    const wheel = (e: WheelEvent) => { this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.002, 1.6, 3.6); };
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
    el.addEventListener('pointerdown', pd); el.addEventListener('pointermove', pm); el.addEventListener('pointerup', pu);
    el.addEventListener('wheel', wheel, { passive: true });
    const rs = () => this.resize(); window.addEventListener('resize', rs);
    this.unbind = () => {
      window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('resize', rs);
      el.removeEventListener('pointerdown', pd); el.removeEventListener('pointermove', pm); el.removeEventListener('pointerup', pu); el.removeEventListener('wheel', wheel);
    };
  }
  private unbind = () => {};

  private setupPost() {
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(512, 512), 0.35, 0.5, 0.88));
    this.composer.addPass(new OutputPass());
  }
  resize() {
    const w = this.host.clientWidth || innerWidth, h = this.host.clientHeight || innerHeight;
    this.renderer.setSize(w, h, false); this.composer?.setSize(w, h);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }

  // ---------- 主循环 ----------
  start() { this.clock.start(); const loop = () => { this.raf = requestAnimationFrame(loop); this.step(Math.min(0.05, this.clock.getDelta())); }; loop(); }
  /** 测试用：不渲染地快进游戏时间 */
  fastForward(sec: number) { this.noRender = true; for (let t = 0; t < sec; t += 1 / 30) this.step(1 / 30); this.noRender = false; }
  private noRender = false;
  step(dt: number) {
    for (const tw of [...this.tweens]) { tw.t += dt; const k = Math.min(1, tw.t / tw.dur); tw.fn(k); if (k >= 1) { this.tweens.splice(this.tweens.indexOf(tw), 1); tw.end?.(); } }
    this.busy = Math.max(0, this.busy - dt);
    this.movePlayer(dt);
    this.moveShitsu(dt);
    this.dousha.update(dt); this.shitsu.update(dt);
    // 灰尘慢慢飘
    const p = this.dust.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { let y = p.getY(i) + dt * 0.03; if (y > 2.3) y = 0.2; p.setY(i, y); p.setX(i, p.getX(i) + Math.sin(y * 3 + i) * dt * 0.01); }
    p.needsUpdate = true;
    for (const s of this.spots) if (s.marker.visible) { const k = 1 + Math.sin(performance.now() / 250) * 0.12; s.marker.scale.setScalar(k); }
    this.updateCamera(dt);
    // 提示与对话气泡
    const near = this.busy > 0 ? null : this.nearest();
    if (this.phase === 'play' || this.phase === 'gather') this.ui.prompt(near ? near.label() : null);
    if (this.bubbleTimer > 0) {
      this.bubbleTimer -= dt;
      const head = this.shitsu.object.position.clone().add(new THREE.Vector3(0, this.shitsuState === 'build' ? 1.15 : 1.7, 0)).project(this.camera);
      this.ui.bubble('shitsu', this.bubbleTimer > 0 ? this.bubbleText : null, { x: (head.x + 1) / 2, y: (1 - head.y) / 2 });
    }
    if (!this.noRender) this.composer.render();
  }

  private movePlayer(dt: number) {
    const d = this.dousha;
    if (this.phase === 'sit' || this.phase === 'photo' || this.phase === 'done') return;
    let ix = 0, iz = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) iz -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) iz += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ix -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ix += 1;
    const dir = new THREE.Vector3();
    if (ix || iz) {
      this.goal = null;
      const fwd = new THREE.Vector3(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw)), right = new THREE.Vector3(-fwd.z, 0, fwd.x);
      dir.addScaledVector(fwd, -iz).addScaledVector(right, ix).normalize();
    } else if (this.goal) {
      dir.set(this.goal.x - d.object.position.x, 0, this.goal.z - d.object.position.z);
      if (dir.length() < 0.08) { this.goal = null; dir.set(0, 0, 0); } else dir.normalize();
    }
    const run = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const carrying = !!this.carrying;
    if (this.busy > 0) return;
    if (dir.lengthSq() > 0) {
      const speed = carrying ? 1.1 : run ? 2.4 : 1.25;
      const next = d.object.position.clone().addScaledVector(dir, speed * dt);
      this.collide(next, 0.22);
      d.object.position.copy(next);
      const target = Math.atan2(dir.x, dir.z);
      let diff = target - d.object.rotation.y; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      d.object.rotation.y += diff * Math.min(1, dt * 12);
      d.play(carrying ? 'Walk_Carry_Loop' : run ? 'Jog_Fwd_Loop' : 'Walk_Loop', { fade: 0.2, speed: carrying ? 1 : run ? 1 : 1.05 });
    } else {
      d.play(carrying ? 'Walk_Carry_Loop' : 'Idle_Loop', { fade: 0.25, speed: carrying ? 0 : 1 });
    }
  }
  private collide(p: THREE.Vector3, r: number) {
    for (const o of this.obstacles) {
      const cx = THREE.MathUtils.clamp(p.x, o.min.x, o.max.x), cz = THREE.MathUtils.clamp(p.z, o.min.y, o.max.y);
      const dx = p.x - cx, dz = p.z - cz, dd = Math.hypot(dx, dz);
      if (dd < r) {
        if (dd > 1e-5) { p.x = cx + dx / dd * r; p.z = cz + dz / dd * r; }
        else { // 在盒子里面：推到最近的边
          const opts = [[o.min.x - r - p.x, 0], [o.max.x + r - p.x, 0], [0, o.min.y - r - p.z], [0, o.max.y + r - p.z]];
          opts.sort((a, b) => Math.abs(a[0] + a[1]) - Math.abs(b[0] + b[1])); p.x += opts[0][0]; p.z += opts[0][1];
        }
      }
    }
  }
  private moveShitsu(dt: number) {
    const s = this.shitsu; if (this.shitsuState === 'build' || this.shitsuState === 'sit') return;
    let target: THREE.Vector3;
    if (this.shitsuState === 'toSeat') target = this.seat.clone().add(new THREE.Vector3(-0.28, 0, 0.45));
    else { // 跟在豆沙身后半步
      const d = this.dousha.object;
      target = d.position.clone().add(new THREE.Vector3(-Math.sin(d.rotation.y) * 0.9 + Math.cos(d.rotation.y) * 0.45, 0, -Math.cos(d.rotation.y) * 0.9 - Math.sin(d.rotation.y) * 0.45));
    }
    const to = target.clone().sub(s.object.position); to.y = 0;
    const dist = to.length();
    if ((this.shitsuState === 'follow' && dist > 0.6) || (this.shitsuState === 'toSeat' && dist > 0.1)) {
      to.normalize();
      const speed = dist > 2 ? 2.2 : 1.2;
      const next = s.object.position.clone().addScaledVector(to, Math.min(dist, speed * dt));
      this.collide(next, 0.2);
      s.object.position.copy(next);
      let diff = Math.atan2(to.x, to.z) - s.object.rotation.y; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      s.object.rotation.y += diff * Math.min(1, dt * 10);
      s.play(speed > 2 ? 'Jog_Fwd_Loop' : 'Walk_Loop', { fade: 0.25 });
    } else {
      if (this.shitsuState === 'toSeat') { // 到了：转身等着
        let diff = 0 - s.object.rotation.y; diff = Math.atan2(Math.sin(diff), Math.cos(diff)); s.object.rotation.y += diff * Math.min(1, dt * 6);
      } else { // 看着豆沙
        const d = this.dousha.object.position;
        const want = Math.atan2(d.x - s.object.position.x, d.z - s.object.position.z);
        let diff = want - s.object.rotation.y; diff = Math.atan2(Math.sin(diff), Math.cos(diff)); s.object.rotation.y += diff * Math.min(1, dt * 4);
      }
      s.play('Idle_Loop', { fade: 0.3 });
    }
  }
  private updateCamera(dt: number) {
    const d = this.dousha.object.position;
    const focus = this.phase === 'sit' || this.phase === 'photo' || this.phase === 'done'
      ? this.seat.clone().add(new THREE.Vector3(0, 0.75, 0.1)) : d.clone().add(new THREE.Vector3(0, 1.15, 0));
    const want = new THREE.Vector3(
      focus.x + Math.sin(this.camYaw) * Math.cos(this.camPitch) * this.camDist,
      focus.y + Math.sin(this.camPitch) * this.camDist,
      focus.z + Math.cos(this.camYaw) * Math.cos(this.camPitch) * this.camDist);
    // 镜头不出房间
    want.y = THREE.MathUtils.clamp(want.y, 0.35, 2.55);
    this.camera.position.lerp(want, Math.min(1, dt * 6));
    this.camera.lookAt(focus);
    // 镜头跑到墙外时，挡在中间的那面墙（和它的踢脚线）暂时隐藏，像娃娃屋一样看进去
    for (const w of this.walls) w.mesh.visible = this.camera.position.clone().sub(w.mesh.position).dot(w.n) > -0.02;
  }

  dispose() {
    cancelAnimationFrame(this.raf); this.unbind();
    this.scene.traverse(o => { const m = o as THREE.Mesh; m.geometry?.dispose(); });
    this.composer?.dispose(); this.renderer.dispose(); this.renderer.domElement.remove();
  }
}
