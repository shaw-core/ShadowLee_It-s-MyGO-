// ============================================================
// 打牌的 3D 桌面。第一人称坐在桌子前面，平视对面的人：
//   · 屋里的灯压下去，只剩头顶一盏吊灯和一根蜡烛；桌上铺一块绒布
//   · 自己的牌拿在眼前；对面的人把牌竖在手里，手留在桌边（动作在 tablecast.ts）
//   · 名牌、木牌按钮、小黑板（tableui.ts）、筹码、心、规则卡都是桌上的东西
//   · 鼠标往哪边移，头就往哪边偏一点；W 抬头，S 低头看桌面；轮到谁、谁出牌，目光会跟过去
// 规则和对手怎么打都在各个游戏文件里，这里只管画和点。
// ============================================================
import * as THREE from 'three';
import { emoteUrl } from '../../core/fanAssets';
import { kimoFace } from './kimo';

export type V = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
/** 牌面的样子：下标 0 是自己，1…n 是对手 */
export interface TableSnap {
  hands: V[][]; known: boolean[]; discs: V[][]; deck: number; faceUp: V[]; tok: number[]; goal: number; prot: boolean[]; turn: number; canPlay: boolean;
}
export type ActKind = 'draw' | 'play' | 'tap' | 'stop';
export interface TableHost {
  scene: THREE.Scene; dom: HTMLElement;
  /** 桌面中心（桌面高度上） */ center: THREE.Vector3;
  /** 每个对手的头 */ heads: THREE.Vector3[]; /** 每个对手坐的方向：从正对面往右数的角度 */ angs: number[];
  colors: Record<V, string>; emote: Record<V, string>; icons: Record<V, string>; counts: Record<V, number>;
  tip(v: V | null): void;
  /** 第 k 个人摸牌 / 出牌 / 敲桌子（at 是世界坐标） */ act?(k: number, kind: ActKind, at: THREE.Vector3): void; /** 手里有几张牌 */ holding?(k: number, n: number): void; /** 出局 / 回来 */ out?(k: number, on: boolean): void; /** 轮到谁 */ turn?(k: number): void;
}

const CW = 0.085, CH = 0.123;               // 牌的大小（米）
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const wait = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
const D2R = Math.PI / 180, ease = (k: number) => 1 - Math.exp(-k);
/** n 个对手怎么坐（从左到右的角度） */
export const SEAT_ANGS: Record<number, number[]> = { 1: [0], 2: [-33, 33], 3: [-53, 0, 53], 4: [-66, -23, 23, 66] };
/** 桌上的灯离桌面多高 */ export const LAMP_Y = 1.2;
export type Feel = 'letter' | 'tenhalf' | 'hanami' | 'carve';
const CLOTH: Record<Feel, [string, string, string]> = { letter: ['#6e1f33', '#3f0f20', '#e0b46a'], tenhalf: ['#1e5a40', '#0f3527', '#e0c06a'], hanami: ['#33386e', '#1b1d42', '#e8b8a0'], carve: ['#4a3626', '#2a1c13', '#c9a77a'] };
interface Card { g: THREE.Group; v: V; face: boolean; tp: THREE.Vector3; tq: THREE.Quaternion; ts: number; seen: boolean; }
interface Hot { o: THREE.Object3D; over?(): void; tick?(dt: number, on: boolean): void; click(): void }

export class CardTable {
  readonly root = new THREE.Group();
  plush!: THREE.Group;
  /** 别的牌桌游戏接管点击和每帧更新 */
  ext: { click(ray: THREE.Raycaster, button: number): void; update(dt: number, ray: THREE.Raycaster | null): void } | null = null;
  private cards = new Map<string, Card>();
  private faceTex = new Map<V, THREE.Texture>(); private backTex!: THREE.Texture; private edgeMat = new THREE.MeshBasicMaterial({ color: 0xb8a486 });
  private geo = new THREE.BoxGeometry(CW, 0.0016, CH);
  private candle!: THREE.PointLight; private flame!: THREE.Mesh; private lamp = new THREE.PointLight(0xffc68a, 2.6, 5, 1.5); private halo!: THREE.Sprite; private cone!: THREE.Mesh; private dust!: THREE.Points; /** 灯轻轻晃，光也跟着晃 */ sway = V3(); private cloth!: THREE.Mesh; private clothTex = new Map<Feel, THREE.Texture>();
  private tokens: THREE.Mesh[][] = []; private shields: THREE.Mesh[] = []; private bodies: THREE.Mesh[] = [];
  private snap: TableSnap | null = null;
  private hold: { who: number } | null = null; private revealing: number[] | null = null;
  private picking: { keys: string[]; resolve: (v: V) => void } | null = null;
  private hover: string | null = null; private shakeKey: string | null = null; private shakeT = 0; private hots: Hot[] = []; private hotOn: Hot | null = null; private shades: { o: THREE.Object3D; m: THREE.Mesh; h: number }[] = [];
  private ray = new THREE.Raycaster(); private mouse = new THREE.Vector2(-9, -9); private lookM = new THREE.Vector2(); private mouseY01 = 0.5;
  private keysUp = false; private keysDown = false; private t = 0; private yawK = 0; private pitK = 0; private foc: { k: number; t: number } | null = null; private turnK = -1; private jolt = 0; private in_ = 0;
  /** 低头多少度：看人为主的牌桌 15，看棋盘为主的 25 */ pitch = 15; eye = V3(); private rest = { p: 0, y: .5, z: .84, fov: 54, w: 1 };
  onHand: ((i: number) => void) | null = null; onRules: (() => void) | null = null;
  private ruleCard!: THREE.Mesh;
  private unbind: () => void;

  /** 几个人 */ get n() { return this.h.heads.length + 1; }
  /** 袖子特别长的人，牌要拿高一点才不会被袖口挡住 */
  readonly lift: number[] = [];
  yaw(k: number) { return k ? Math.PI - this.h.angs[k - 1] * D2R : 0; }
  /** 第 k 个人面前：lz 离桌子中心多远，lx 往自己的右手边多远 */
  at(k: number, lx: number, y: number, lz: number) { const f = this.yaw(k), c = Math.cos(f), q = Math.sin(f); return V3(lx * c + lz * q, y, -lx * q + lz * c); }
  /** 人多的时候往桌边挪 */
  private get far() { return this.n > 2; }

  constructor(private h: TableHost) {
    this.root.position.copy(h.center); h.scene.add(this.root); this.backTex = this.makeBack(); this.setView('letter');
    // 绒布
    this.cloth = new THREE.Mesh(new THREE.CircleGeometry(.565, 72), new THREE.MeshLambertMaterial({ map: this.clothOf('letter') })); this.cloth.rotation.x = -Math.PI / 2; this.cloth.position.y = .0012; this.root.add(this.cloth);
    // 蜡烛
    const candle = new THREE.Group();
    candle.add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.058, 0.012, 24), new THREE.MeshLambertMaterial({ color: 0xa8803a })));
    const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.021, 0.085, 16), new THREE.MeshLambertMaterial({ color: 0xf6e2bc, emissive: 0x4a2c10 })); wax.position.y = 0.05; candle.add(wax);
    this.flame = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.7, .55), toneMapped: false })); this.flame.scale.y = 2; this.flame.position.y = 0.108; candle.add(this.flame);
    this.candle = new THREE.PointLight(0xff9a48, .5, 1.6, 1.4); this.candle.position.y = 0.15; candle.add(this.candle);
    this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot(), color: new THREE.Color(.55, .26, .08), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); this.halo.scale.setScalar(.26); this.halo.position.y = .11; candle.add(this.halo);
    { const c = this.props().c; candle.position.set(c[0], c[1], c[2]); } this.root.add(candle); this.candleG = candle;
    // 吊灯的光：一盏点光源（给桌上的东西）+ 一锥看得见的光 + 光里的灰
    this.lamp.position.set(0, LAMP_Y - .06, 0); this.root.add(this.lamp);
    this.cone = new THREE.Mesh(new THREE.CylinderGeometry(.16, 1.0, LAMP_Y + .1, 40, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 }, t: { value: 0 } }, vertexShader: 'varying vec3 n,v; varying float y; void main(){ y = uv.y; vec4 p = modelViewMatrix * vec4(position, 1.); n = normalMatrix * normal; v = -p.xyz; gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec3 n,v; varying float y; uniform float k,t; void main(){ float f = pow(abs(dot(normalize(n), normalize(v))), 1.8); gl_FragColor = vec4(vec3(1., .62, .3) * f * (pow(y, 1.7) * .15 + .007) * k * (1. + .06 * sin(t * 2. + y * 9.)), 1.); }' })); this.cone.position.y = LAMP_Y / 2 - .04; this.cone.renderOrder = 5; this.root.add(this.cone);
    { const N = 70, p = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const a = Math.random() * 7, r = Math.sqrt(Math.random()) * .75; p.set([Math.cos(a) * r, .05 + Math.random() * .85, Math.sin(a) * r], i * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); this.dust = new THREE.Points(g, new THREE.PointsMaterial({ map: dot(), color: new THREE.Color(.5, .34, .2), size: .0085, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); this.root.add(this.dust); }
    this.root.add(new THREE.HemisphereLight(0xffdcb8, 0x3a2448, .55));
    // Kimo熊：小室的熊猫玩偶，坐在桌上（右脸一颗蓝星星）
    const kimo = new THREE.Group(), doll = new THREE.Group(); doll.scale.setScalar(.062); doll.position.y = -.061; kimo.add(doll); for (const p of kimoFace({ star: true })) doll.add(new THREE.Mesh(p.g, new THREE.MeshLambertMaterial({ color: new THREE.Color(p.c).multiplyScalar(p.k === 'glow' ? .8 : .62) }))); this.root.add(kimo); this.plush = kimo; this.plushHome();
    // 规则参考卡：放在自己左手边，点一下翻开规则
    this.ruleCard = new THREE.Mesh(new THREE.PlaneGeometry(CW * .9, CH * .9), new THREE.MeshBasicMaterial({ color: 0xb09c7e, map: (() => {
      const c = document.createElement('canvas'); c.width = 256; c.height = 372; const x = c.getContext('2d')!;
      x.fillStyle = '#fffaf0'; x.fillRect(0, 0, 256, 372); x.strokeStyle = '#c9a77a'; x.lineWidth = 10; x.strokeRect(5, 5, 246, 362);
      const cols = ['#ff8fa8', '#e8d9b0', '#f29bb5', '#f7c96b', '#b7a6e8', '#f2a07a', '#9fd6c0', '#8fb8e8'];
      for (let i = 0; i < 8; i++) { x.fillStyle = cols[i]; x.beginPath(); x.arc(46, 40 + i * 41, 15, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = '900 18px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(8 - i), 46, 41 + i * 41); x.fillStyle = '#c9b8a6'; x.fillRect(76, 36 + i * 41, 140 - (i * 37) % 50, 8); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    })() }));
    this.ruleCard.rotation.set(-Math.PI / 2, 0, 0.22); this.ruleCard.position.set(this.far ? -.4 : -.38, 0.002, this.far ? .28 : 0.13); this.root.add(this.ruleCard);
    // 心形筹码（各自右手边），护盾（躲）光圈
    const hs = new THREE.Shape(); hs.moveTo(0, -0.5); hs.bezierCurveTo(-0.9, 0.1, -0.4, 0.8, 0, 0.3); hs.bezierCurveTo(0.4, 0.8, 0.9, 0.1, 0, -0.5);
    const hg = new THREE.ExtrudeGeometry(hs, { depth: 0.18, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2 }); hg.rotateX(-Math.PI / 2); hg.scale(0.035, 0.035, 0.035);
    for (let k = 0; k < this.n; k++) {
      const list: THREE.Mesh[] = []; for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(hg, new THREE.MeshLambertMaterial({ color: 0x7a5a48 })); m.position.copy(k === 0 ? this.mine('heart').add(V3(i * .052, 0, 0)) : this.at(k, 0.15 + i * 0.045, 0.006, 0.42)); m.rotation.y = this.yaw(k); m.scale.setScalar(.82); this.root.add(m); list.push(m); } this.tokens.push(list);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(.115, .0032, 8, 56), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, 1.1, 2.4), transparent: true, opacity: 0.9, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.position.copy(this.at(k, 0, 0.004, k ? .43 : .22)); ring.visible = false; this.root.add(ring); this.shields.push(ring);
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(.19, .3, 4, 10), new THREE.MeshBasicMaterial()); body.visible = false; body.position.copy(this.at(k, 0, .3, .88)); this.root.add(body); this.bodies.push(body);
    }
    // 输入
    const mm = (e: PointerEvent) => { const r = h.dom.getBoundingClientRect(); this.mouse.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); this.lookM.copy(this.mouse); this.mouseY01 = (e.clientY - r.top) / r.height; };
    const md = (e: PointerEvent) => { if (e.target instanceof Element && e.target.closest('.tu-ic,.tu-mask,.iw-ex')) return; mm(e); if (this.cam) { this.ray.setFromCamera(this.mouse, this.cam); if (e.button === 0) { const q = this.hitHot(); if (q) { q.click(); return; } } if (this.ext) { this.ext.click(this.ray, e.button); return; } } if (e.button !== 0) return; if (e.pointerType === 'touch') this.hover = this.cam ? this.hit() : null; this.click(); };
    const key = (d: boolean) => (e: KeyboardEvent) => { if (e.code === 'KeyW' || e.code === 'ArrowUp') this.keysUp = d; if (e.code === 'KeyS' || e.code === 'ArrowDown') this.keysDown = d; }, kd = key(true), ku = key(false);
    const cm = (e: Event) => e.preventDefault();   // 右键是取消，别弹浏览器菜单
    window.addEventListener('contextmenu', cm); window.addEventListener('pointermove', mm); window.addEventListener('pointerdown', md); window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
    this.unbind = () => { window.removeEventListener('contextmenu', cm); window.removeEventListener('pointermove', mm); window.removeEventListener('pointerdown', md); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); };
  }
  private candleG: THREE.Group;
  /** 换一个游戏：桌布、坐姿高低 */
  private props() { const n = this.n, P = (a: number, r: number): [number, number, number] => [Math.sin(a * D2R) * r, 0, -Math.cos(a * D2R) * r]; return this.pitch > 20 ? { c: [-.48, 0, -.2], k: [0, 0, 0] } : n < 3 ? { c: [-.36, 0, -.32], k: [.37, 0, -.32] } : n === 3 ? { c: P(-4, .45), k: P(76, .47) } : n === 4 ? { c: P(-26, .47), k: P(26, .47) } : { c: P(-101, .5), k: P(0, .6) }; }
  setView(f: Feel) { const board = f === 'hanami' || f === 'carve'; this.pitch = board ? 25 : this.far ? 16 : 14.5; this.rest.y = board ? .64 : this.far ? .56 : .50; this.rest.z = board ? .80 : this.far ? .98 : .86; this.rest.p = this.pitch * D2R; if (this.cloth) (this.cloth.material as THREE.MeshLambertMaterial).map = this.clothOf(f); if (this.candleG) { const c = this.props().c; this.candleG.position.set(c[0], c[1], c[2]); } }
  private clothOf(f: Feel) {
    const had = this.clothTex.get(f); if (had) return had; const N = 1024, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d')!, [a, b, gold] = CLOTH[f], m = N / 2; const g = x.createRadialGradient(m, m, 0, m, m, m); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 26000; i++) { x.fillStyle = Math.random() < .5 ? 'rgba(0,0,0,.09)' : 'rgba(255,235,215,.05)'; x.fillRect(Math.random() * N, Math.random() * N, 2, 2); }
    x.strokeStyle = gold; x.globalAlpha = .8; const ring = (r: number, w: number) => { x.lineWidth = w; x.beginPath(); x.arc(m, m, r, 0, 7); x.stroke(); }; ring(500, 9); ring(474, 2.5); if (f !== 'hanami' && f !== 'carve') ring(150, 2);
    // 一圈竹叶
    for (let i = 0; i < 36; i++) { x.save(); x.translate(m, m); x.rotate(i / 36 * Math.PI * 2); x.translate(0, -446); x.fillStyle = gold; for (const s of [-1, 1]) { x.save(); x.rotate(s * .75 + Math.PI / 2 - s * .2); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(12, -8, 34, 0); x.quadraticCurveTo(12, 8, 0, 0); x.fill(); x.restore(); } x.restore(); }
    if (f === 'letter' || f === 'tenhalf') { x.fillStyle = gold; x.globalAlpha = .42; const e = (px: number, py: number, rx: number, ry: number, r = 0) => { x.beginPath(); x.ellipse(m + px, m + py, rx, ry, r, 0, 7); x.fill(); }; e(-62, -66, 30, 30); e(62, -66, 30, 30); x.lineWidth = 9; x.beginPath(); x.ellipse(m, m, 88, 78, 0, 0, 7); x.stroke(); e(-34, -4, 17, 23, .5); e(34, -4, 17, 23, -.5); e(0, 28, 12, 8); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; this.clothTex.set(f, t); return t;
  }

  // ---------------- 桌上摆东西的位置 ----------------
  /** 名牌：立在第 k 个人面前，冲着自己的眼睛 */
  standAt(o: THREE.Object3D, k: number) { o.visible = k > 0 || this.pitch < 20; const p = k ? this.at(k, 0, .036, this.far ? .5 : .455) : V3((this.far ? -.38 : -.33) - this.big * .04, .03, this.far ? .27 : .15 - this.big * .11); o.position.copy(p); o.rotation.set(0, 0, 0); o.rotation.order = 'YXZ'; o.rotation.y = Math.atan2(-p.x, this.rest.z - p.z) * (k ? .8 : .5); o.rotation.x = k ? -.32 : -.75; }
  standBoard(o: THREE.Object3D, h: number) { const p = this.pitch > 20 ? V3(.46, h / 2 + .006, -.26) : V3(this.far ? .42 : .38, h / 2 + .006, this.far ? .16 : 0); o.position.copy(p); o.rotation.order = 'YXZ'; o.rotation.y = Math.atan2(-p.x, this.rest.z - p.z) * .85; o.rotation.x = -.28; }
  /** 小屏幕上牌子放大了多少（tableui.ts 定）：0 = 没放大，1 = 放到最大 */ big = 0;
  /** 自己的筹码、心码在哪 */
  mine(kind: 'chip' | 'heart') { return kind === 'chip' ? V3((this.far ? .345 : .3) + this.big * .06, 0, this.far ? .27 : .13) : V3(.25, .006, this.far ? .25 : .12); }
  private rowW: number[] = [];
  /** 自己面前那排木牌 */
  tileAt(o: THREE.Object3D, i: number, n: number, w: number) { if (!i) this.rowW = []; this.rowW[i] = w; const step = n === 2 ? Math.max(.34, w + .2) : w + .034; o.position.set((i - (n - 1) / 2) * step, .026, this.far ? .33 : .17); if (this.pitch > 20) o.position.set(.41, .03, .13); o.rotation.set(-.62, 0, 0); }
  /** 手里第 i 张牌（一共 n 张）：在眼前摊成扇形。side 往一边挪 */
  inHand(i: number, n: number, o: { up?: number; size?: number; side?: number } = {}) { const r = this.rest, d = .47, half = Math.tan(r.fov * D2R / 2) * d, asp = this.cam?.aspect ?? 1.7, sz = (o.size ?? 1) * 1.02, R = n > 4 ? 1.25 : .62 /* 牌多的时候摊平一点，两头的名字才露得出来 */, da = Math.min(.0837 / R, Math.min(.3844 / R, half * asp * 1.25 / R) / Math.max(1, n - 1)), th = (i - (n - 1) / 2) * da, up = (o.up ?? 0) + (n > 4 ? (1 - Math.cos(da * (n - 1) / 2)) * R * .5 + .02 : 0); return this.frame(Math.sin(th) * R + (o.side ?? 0), (Math.cos(th) - 1) * R - half + CH * sz * .47 + up, d - i * .0024, -th, sz); }
  /** 浮在眼前中间一排（挑牌、赠予、亮出来比） */
  inFront(i: number, n: number, o: { gap?: number; y?: number; d?: number; size?: number } = {}) { const d = o.d ?? .62, asp = this.cam?.aspect ?? 1.7, half = Math.tan(this.rest.fov * D2R / 2) * d * asp, gap = Math.min(o.gap ?? .1, half * 1.7 / Math.max(1, n)), x = (i - (n - 1) / 2) * gap; return this.frame(x, (o.y ?? .02) - x * x * .25, d - i * .001, -x * .35, (o.size ?? 1) * Math.min(1, gap / ((o.gap ?? .1) * .8))); }
  /** 相对休息视线的一个位置：右 x、上 y、前 d；牌面正对眼睛 */
  private frame(x: number, y: number, d: number, roll: number, s: number) { const r = this.rest, S = Math.sin(r.p), C = Math.cos(r.p); const p = V3(x, r.y + y * C - d * S, r.z - y * S - d * C); const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V3(1, 0, 0), V3(0, S, C), V3(0, -C, S))); q.premultiply(new THREE.Quaternion().setFromAxisAngle(V3(0, S, C), roll)); return { p, q, s }; }
  /** 对面第 k 个人手里的牌：竖着，背冲着我们 */
  theirHand(k: number, i: number, n: number, face = false) { const off = i - (n - 1) / 2, a = 62 * D2R; const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(face ? -(Math.PI - a) + .25 : a, 0, 0)); if (face) q.multiply(new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), Math.PI)); const roll = new THREE.Quaternion().setFromAxisAngle(V3(0, Math.cos(a), Math.sin(a)), -off * .13); return { p: this.at(k, off * Math.min(.042, .17 / Math.max(1, n)) - .05, (this.lift[k] || 0) + .168 - Math.abs(off) * .004, .635 + i * .0016), q: new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), this.yaw(k)).multiply(roll).multiply(q) }; }
  /** 平放：正面朝上 / 朝下；toward：对着第几个人读 */
  flat(faceUp: boolean, toward: number, yaw = 0) { return new THREE.Quaternion().setFromEuler(new THREE.Euler(0, this.yaw(toward) + yaw, faceUp ? 0 : Math.PI)); }
  plushHome() { const k = this.props().k; this.plush.position.set(k[0], .062, k[2]); this.plush.rotation.y = -k[0] * 1.2; }

  // ---------------- 人 ----------------
  act(k: number, kind: ActKind, at: THREE.Vector3) { this.h.act?.(k, kind, this.root.localToWorld(at.clone())); if (k && kind !== 'tap') this.focus(k, 900); }
  holding(k: number, n: number) { this.h.holding?.(k, n); }
  out(k: number, on: boolean) { this.h.out?.(k, on); }
  turnTo(k: number) { if (this.turnK === k) return; this.turnK = k; this.h.turn?.(k); if (k) this.focus(k, 1100); }
  /** 目光转向第 k 个人一会儿 */
  focus(k: number, ms = 1200) { this.foc = k ? { k, t: ms / 1000 } : null; }
  bump(a: number) { this.jolt = Math.max(this.jolt, a); }
  /** 第 k 个人的头边在屏幕上的位置 */
  headScreen(k: number) { const r = this.h.dom.getBoundingClientRect(); if (!k || !this.cam) return { x: r.width / 2, y: r.height * .56 }; const p = this.h.heads[k - 1].clone().add(V3(0, .05, 0)).project(this.cam), x = (p.x + 1) / 2 * r.width, y = (1 - p.y) / 2 * r.height; return { x: Math.max(90, Math.min(r.width - 90, x + (this.n < 3 ? r.height * .21 : 0))), y: Math.max(70, Math.min(r.height - 80, y - (this.n < 3 ? 0 : r.height * .13))) }; }
  /** 让第 k 个人可以被点：头顶一个往下指的小箭头 */
  pickSeat(k: number, plate: THREE.Object3D, done: () => void) {
    const g = new THREE.Group(), m = new THREE.Mesh(new THREE.ConeGeometry(.026, .05, 4), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.3, .4), toneMapped: false })); m.rotation.x = Math.PI; g.add(m); if (k) g.position.copy(this.root.worldToLocal(this.h.heads[k - 1].clone())).add(V3(0, .27, 0)); else g.position.copy(plate.position).add(V3(0, .075, 0)); this.root.add(g); this.arrows.add(g); const y = g.position.y; let on = false;
    const spec = { over: () => { if (k) this.focus(k, 700); }, click: done }, a = this.addHot(this.bodies[k], { ...spec, tick: (dt: number, h: boolean) => { on = h || this.hotOn?.o === plate; g.position.y = y + Math.sin(this.t * 6) * .008; g.scale.setScalar(on ? 1.5 : 1); m.rotation.y += dt * 2; } }), b = this.addHot(plate, spec); return () => { a(); b(); this.arrows.delete(g); this.root.remove(g); };
  }
  private arrows = new Set<THREE.Object3D>();
  /** 一局收场（打完或者中途走）：选人的箭头、能点的地方、谁趴着、轮到谁，都不带进下一局 */
  tidy() { for (const g of this.arrows) this.root.remove(g); this.arrows.clear(); this.hots = []; this.hotOn = null; this.h.dom.style.cursor = ''; this.foc = null; this.turnK = -1; this.h.turn?.(-1); for (let k = 0; k < this.n; k++) { this.holding(k, 0); this.out(k, false); } }
  addHot(o: THREE.Object3D, h: Omit<Hot, 'o'>) { const q: Hot = { o, ...h }; this.hots.push(q); return () => { const i = this.hots.indexOf(q); if (i >= 0) this.hots.splice(i, 1); if (this.hotOn === q) this.hotOn = null; }; }
  private hitHot(): Hot | null { let b: Hot | null = null, d = 1e9; for (const h of this.hots) { const q = this.ray.intersectObject(h.o, true)[0]; if (q && q.distance < d) { d = q.distance; b = h; } } return b; }
  /** 给一个会动的东西配一片贴在桌上的软影子 */
  shade(o: THREE.Object3D, w = CW, h = CH) { const m = new THREE.Mesh(shadeGeo, new THREE.MeshBasicMaterial({ map: blur(), color: 0x000000, transparent: true, depthWrite: false, opacity: .5 })); m.rotation.order = 'YXZ'; m.rotation.x = -Math.PI / 2; m.scale.set(w * 1.5, h * 1.42, 1); m.renderOrder = 1; this.root.add(m); this.shades.push({ o, m, h: 0 }); }

  // ---------------- 牌面贴图 ----------------
  private makeBack() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 372; const x = c.getContext('2d')!;
    x.fillStyle = '#fffaf0'; x.fillRect(0, 0, 256, 372);
    x.save(); x.beginPath(); x.roundRect(10, 10, 236, 352, 16); x.clip();
    for (let i = -400; i < 400; i += 22) { x.fillStyle = (i / 22) % 2 ? '#2b3d7a' : '#33478a'; x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 22, 0); x.lineTo(i + 22 + 372, 372); x.lineTo(i + 372, 372); x.fill(); }
    x.restore();
    x.fillStyle = '#fffaf0'; x.beginPath(); x.roundRect(68, 140, 120, 90, 10); x.fill();
    x.strokeStyle = '#d9c9b4'; x.lineWidth = 6; x.beginPath(); x.moveTo(70, 146); x.lineTo(128, 190); x.lineTo(186, 146); x.stroke();
    x.fillStyle = '#ff5a7a'; x.beginPath(); x.moveTo(128, 220); x.bezierCurveTo(100, 200, 100, 180, 116, 176); x.bezierCurveTo(124, 174, 128, 180, 128, 184); x.bezierCurveTo(128, 180, 132, 174, 140, 176); x.bezierCurveTo(156, 180, 156, 200, 128, 220); x.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  private face(v: V) {
    if (this.faceTex.has(v)) return this.faceTex.get(v)!;
    const c = document.createElement('canvas'); c.width = 256; c.height = 372; const x = c.getContext('2d')!;
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const col = this.h.colors[v];
    const paint = (img?: HTMLImageElement, icon?: HTMLImageElement) => {
      x.fillStyle = col; x.fillRect(0, 0, 256, 372);
      x.fillStyle = '#fffaf0'; x.beginPath(); x.roundRect(8, 8, 240, 356, 14); x.fill();
      if (img) { x.save(); x.beginPath(); x.roundRect(8, 8, 240, 262, [14, 14, 0, 0]); x.clip(); const s = Math.max(240 / img.width, 262 / img.height); x.drawImage(img, 128 - img.width * s / 2, 139 - img.height * s / 2, img.width * s, img.height * s); x.restore(); }
      x.fillStyle = col + '44'; x.fillRect(8, 270, 240, 94);
      x.fillStyle = col; x.beginPath(); x.arc(44, 44, 30, 0, 7); x.fill(); x.lineWidth = 6; x.strokeStyle = '#fff'; x.stroke();
      x.fillStyle = '#fff'; x.font = '900 40px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(v), 44, 46);
      if (icon) x.drawImage(icon, 60, 290, 56, 56);
      x.fillStyle = '#4a3b33'; x.globalAlpha = 0.55; for (let i = 0; i < this.h.counts[v]; i++) { x.beginPath(); x.arc(140 + i * 18, 318, 6, 0, 7); x.fill(); } x.globalAlpha = 1;
      t.needsUpdate = true;
    };
    paint();
    const img = new Image(); img.crossOrigin = 'anonymous'; img.src = emoteUrl(this.h.emote[v], false);
    let svg = this.h.icons[v]; if (!svg.includes('xmlns')) svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    const icon = new Image(); icon.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
    let n = 0; const done = () => { if (++n === 2) paint(img, icon); };
    img.onload = done; icon.onload = done; img.onerror = done; icon.onerror = done;
    this.faceTex.set(v, t); return t;
  }
  private makeCard(v: V): THREE.Group {
    const g = new THREE.Group();
    // 牌面不吃灯光，但颜色压到和桌上的灯一致
    const front = new THREE.MeshBasicMaterial({ map: this.face(v), color: PAPER }), back = new THREE.MeshBasicMaterial({ map: this.backTex, color: 0xa08a74 });
    const m = new THREE.Mesh(this.geo, [this.edgeMat, this.edgeMat, front, back, this.edgeMat, this.edgeMat]); m.name = 'card';
    g.add(m); this.root.add(g); this.shade(g); return g;
  }

  // ---------------- 布局（情书对决） ----------------
  readonly deckAt = V3(-.2, 0, -.06);
  sync(s: TableSnap) {
    const was = this.snap; this.snap = s; const rv = this.revealing;
    const want = new Map<string, { v: V; face: boolean; p: THREE.Vector3; q: THREE.Quaternion; s?: number; from?: THREE.Vector3 }>();
    const deckPos = (i: number) => V3(this.deckAt.x, 0.002 + i * 0.0018, this.deckAt.z);
    const count = (arr: V[]) => { const n: Record<number, number> = {}; return arr.map(v => `${v}.${n[v] = (n[v] ?? 0) + 1}`); };
    for (let i = 0; i < Math.min(s.deck, 14); i++) want.set('deck' + i, { v: 1, face: false, p: deckPos(i), q: this.flat(false, 0, (i % 3 - 1) * 0.02), s: .9 });
    const fromDeck = deckPos(Math.min(s.deck, 14)).add(V3(0, 0.01, 0));
    s.faceUp.forEach((v, i) => want.set('fu' + i, { v, face: true, p: V3(-.09 + i * 0.09, 0.002, -0.06), q: this.flat(true, 0), s: .9, from: fromDeck }));
    s.hands.forEach((hand, k) => {
      const key = count(hand), n = hand.length, up = !!rv?.includes(k) && n === 1; if (was && was.hands[k] && n > was.hands[k].length) this.act(k, 'draw', fromDeck); this.holding(k, n);
      hand.forEach((v, i) => {
        if (up) { const r = this.inFront(rv!.indexOf(k), rv!.length, { gap: .15, y: .03, d: .6, size: 1.05 }); want.set(`${k ? 'o' + k + '_' : 'm'}${key[i]}`, { v, face: true, ...r, from: fromDeck }); return; }
        if (k === 0) { want.set('m' + key[i], { v, face: true, ...this.inHand(i, n, { size: 1.12 }), from: fromDeck }); return; }
        const shown = s.known[k] && n === 1; want.set(`o${k}_${key[i]}`, { v, face: shown, ...this.theirHand(k, i, n, shown), s: .82, from: fromDeck });
      });
    });
    // 弃牌：一排压一点，打出的那张先停在桌子中间亮出来
    s.discs.forEach((d, k) => d.forEach((v, i) => {
      const last = i === d.length - 1 && this.hold?.who === k, sh = last ? this.inFront(0, 1, { y: this.n > 2 ? -.02 : -.05, d: .74, size: 1.35 }) : null;
      want.set(`d${k}.${i}`, { v, face: true, p: sh ? sh.p : k ? this.at(k, -.17 + i * .04, .002 + i * .0008, .32) : V3(-.2 + i * .05, .002 + i * .0008, this.far ? .3 : .16), q: sh ? sh.q : this.flat(true, 0, k ? .05 : -.05), s: sh ? sh.s : .78, from: k ? this.theirHand(k, 0, 1).p : this.inHand(0, 1).p });
    }));
    // 对齐：新的从 from 飞出来，没了的直接收走
    for (const [k, c] of this.cards) if (!want.has(k) && !(this.picking?.keys.includes(k))) { this.root.remove(c.g); this.cards.delete(k); }
    for (const [k, w] of want) {
      let c = this.cards.get(k);
      if (!c || c.v !== w.v) {
        if (c) this.root.remove(c.g);
        const g = this.makeCard(w.v); const f = w.from ?? w.p; g.position.copy(f); g.quaternion.copy(w.from ? this.flat(false, 0) : w.q);
        c = { g, v: w.v, face: w.face, tp: w.p, tq: w.q, ts: w.s ?? 1, seen: false }; this.cards.set(k, c);
      }
      c.tp = w.p; c.tq = w.q; c.ts = w.s ?? 1; c.face = w.face;
    }
    this.tokens.forEach((t, k) => t.forEach((m, i) => { const mt = m.material as THREE.MeshLambertMaterial, on = i < s.tok[k]; m.visible = i < s.goal; mt.color.set(on ? 0xff3d5d : 0x7a5a48); mt.emissive.set(on ? 0x8a1830 : 0x000000); }));
    this.shields.forEach((r, k) => r.visible = s.prot[k]);
  }

  // ---------------- 动画 ----------------
  async showPlay(who: number, ms = 1250) { this.act(who, 'play', V3(0, .02, .02)); this.hold = { who }; if (this.snap) this.sync(this.snap); setTimeout(() => this.bump(.35), 260); await wait(ms); this.hold = null; if (this.snap) this.sync(this.snap); }
  /** 几个人一起亮牌 */
  async reveal(ks: number[], ms = 1800) { this.revealing = ks; if (this.snap) this.sync(this.snap); await wait(ms); this.revealing = null; if (this.snap) this.sync(this.snap); }
  shake(i: number) { const s = this.snap; if (!s) return; const k = [...this.cards.keys()].filter(k => k.startsWith('m'))[i]; this.shakeKey = k ?? null; this.shakeT = 0.4; }
  /** 猜牌：七张牌浮在眼前，点一张 */
  chooseCard(vals: V[]): Promise<V> {
    return new Promise(res => {
      const keys: string[] = [];
      vals.forEach((v, i) => { const k = 'pick' + i, r = this.inFront(i, vals.length, { gap: .092, y: -.012, d: .6 }), g = this.makeCard(v); g.position.set(0, 0.02, 0.05); g.quaternion.copy(this.flat(false, 0)); this.cards.set(k, { g, v, face: true, tp: r.p, tq: r.q, ts: r.s, seen: false }); keys.push(k); });
      this.picking = { keys, resolve: v => { for (const k of keys) { const c = this.cards.get(k); if (c) this.root.remove(c.g); this.cards.delete(k); } this.picking = null; res(v); } };
    });
  }
  private hit(): string | null {
    this.ray.setFromCamera(this.mouse, this.cam!);
    const keys = [...this.cards.keys()];
    const objs = keys.map(k => this.cards.get(k)!.g.getObjectByName('card')!);
    const hits = this.ray.intersectObjects(objs, false);
    if (!hits.length) return null;
    const i = objs.indexOf(hits[0].object); return keys[i];
  }
  private click() {
    if (this.cam && !this.picking) { this.ray.setFromCamera(this.mouse, this.cam); if (this.ray.intersectObject(this.ruleCard).length) { this.onRules?.(); return; } }
    const k = this.hover; if (!k) return;
    if (this.picking) { if (this.picking.keys.includes(k)) this.picking.resolve(this.cards.get(k)!.v); return; }
    if (k.startsWith('m') && this.snap?.canPlay) {
      const i = [...this.cards.keys()].filter(x => x.startsWith('m')).indexOf(k);
      // 手牌的顺序：按 snap.hands[0] 的顺序找
      const c = this.cards.get(k)!; const idx = this.snap.hands[0].indexOf(c.v);
      this.onHand?.(idx >= 0 ? idx : i);
    }
  }

  private cam: THREE.PerspectiveCamera | null = null;
  /** 镜头：就是自己的眼睛。平视对面，头跟着鼠标偏一点，目光会被正在动的人带过去 */
  applyCamera(cam: THREE.PerspectiveCamera, dt: number) {
    const r = this.rest, asp = cam.aspect; this.cam = cam; const want = asp > 1.35 ? (this.pitch > 20 ? 54 : this.far ? 52 : 47) : Math.min(76, 2 * Math.atan(Math.tan(34 * D2R) / Math.max(asp, .2) * .72) / D2R); if (Math.abs(r.fov - want) > .4 && this.snap) { r.fov = want; this.sync(this.snap); } r.fov = want;
    let yaw = -this.lookM.x * (asp < 1 ? 26 : 9) * D2R, pit = r.p - THREE.MathUtils.clamp(this.lookM.y, -1, 1) * 3.2 * D2R; if (this.lookM.x < -5) yaw = 0;
    if (this.foc && (this.foc.t -= dt) > 0) { const p = this.at(this.foc.k, 0, .4, .88), a = Math.atan2(-p.x, r.z - p.z); yaw += (a - yaw) * (asp < 1 ? .85 : .4); pit -= 1.2 * D2R; } else this.foc = null;
    if (!this.picking) { if (this.keysUp || this.mouseY01 < .05) pit = 1 * D2R; else if (this.keysDown) pit = r.p + 17 * D2R; }
    this.yawK += (yaw - this.yawK) * ease(dt * 3.6); this.pitK += (pit - this.pitK) * ease(dt * 4.2); this.in_ += (1 - this.in_) * ease(dt * 2.2); this.jolt *= Math.exp(-dt * 7); const j = this.jolt * Math.sin(this.t * 58) * .006, lean = this.keysDown ? 1 : 0; this.eye.set(Math.sin(-this.yawK) * .05 + Math.sin(this.t * .7) * .003, r.y + Math.sin(this.t * 1.1) * .0025 + j + lean * .04 + (1 - this.in_) * .22, r.z - lean * .12 + (1 - this.in_) * .3);
    cam.position.copy(this.root.localToWorld(this.eye.clone())); cam.rotation.set(-this.pitK + j * .4, this.yawK, Math.sin(this.t * .5) * .002, 'YXZ'); cam.updateMatrixWorld(); if (Math.abs(cam.fov - r.fov) > 0.01) { cam.fov = r.fov; cam.updateProjectionMatrix(); }
  }

  update(dt: number) {
    this.t += dt; const t = this.t, fl = Math.sin(t * 13) * .1 + Math.sin(t * 7.3) * .12 + (Math.random() - .5) * .12; this.candle.intensity = .5 * (1 + fl); this.halo.material.opacity = .8 + fl * .6; this.flame.scale.set(1 + Math.sin(t * 17) * 0.1, 2 + Math.sin(t * 11) * 0.3, 1);
    this.sway.set(Math.sin(t * .83) * .035, 0, Math.sin(t * .61 + 1) * .024); this.lamp.position.x = this.sway.x; this.lamp.position.z = this.sway.z; this.cone.rotation.set(-this.sway.z * .5, 0, this.sway.x * .5); const cu = (this.cone.material as THREE.ShaderMaterial).uniforms; cu.k.value = this.in_; cu.t.value = t; this.dust.rotation.y = t * .02; this.dust.position.y = Math.sin(t * .2) * .04;
    if (this.cam) this.ray.setFromCamera(this.mouse, this.cam);
    const hot = this.cam && this.hots.length ? this.hitHot() : null; if (hot !== this.hotOn) { this.hotOn = hot; hot?.over?.(); this.h.dom.style.cursor = hot ? 'pointer' : ''; } for (const h of this.hots) h.tick?.(dt, h === hot);
    if (this.ext) this.ext.update(dt, this.cam && !hot ? this.ray : null); else this.moveCards(dt, !!hot);
    this.shades = this.shades.filter(s => { let o: THREE.Object3D | null = s.o; while (o && o !== this.root) o = o.parent; if (!o) { this.root.remove(s.m); (s.m.material as THREE.Material).dispose(); return false; } const p = this.root.worldToLocal(s.o.getWorldPosition(_p)), y = Math.max(0, p.y), k = Math.max(0, 1 - y / .16), r = Math.hypot(p.x, p.z); s.m.visible = k > .02 && r < .57 && s.o.visible; if (s.m.visible) { s.m.position.set(p.x * (1 + y * .8), .0017, p.z * (1 + y * .8)); s.m.rotation.y = Math.atan2(_x.set(1, 0, 0).applyQuaternion(s.o.getWorldQuaternion(_q)).z, _x.x) * -1; (s.m.material as THREE.MeshBasicMaterial).opacity = .55 * k; } return true; });
  }
  private moveCards(dt: number, busy: boolean) {
    if (this.cam) {
      const k = busy ? null : this.hit();
      const hk = k && (k.startsWith('m') || k.startsWith('pick') || this.cards.get(k)!.face) ? k : null;
      if (hk !== this.hover) { this.hover = hk; this.h.tip(hk ? this.cards.get(hk)!.v : null); if (!busy) this.h.dom.style.cursor = hk && (hk.startsWith('pick') || (hk.startsWith('m') && this.snap?.canPlay)) ? 'pointer' : ''; }
    }
    this.shakeT = Math.max(0, this.shakeT - dt); const lift = V3();
    for (const [k, c] of this.cards) {
      lift.set(0, 0, 0); const mine = k.startsWith('m'), active = k === this.hover && (k.startsWith('pick') || (mine && this.snap?.canPlay)), dim = mine && !this.snap?.canPlay && !this.revealing;
      if (active) lift.set(0, .03, .012); if (dim) lift.y -= .022; if (k === this.shakeKey && this.shakeT > 0) lift.x = Math.sin(this.shakeT * 60) * 0.01;
      const a = ease(dt * 8.5); c.g.position.lerp(lift.add(c.tp), a); c.g.quaternion.slerp(c.tq, a); const sc = c.ts * (active ? 1.1 : 1); c.g.scale.setScalar(c.g.scale.x + (sc - c.g.scale.x) * a);
    }
  }
  /** 情书对决专用的桌面道具（心、护盾圈、规则卡）显示 / 隐藏 */
  letterProps(on: boolean) { for (const t of this.tokens) for (const m of t) m.visible = on; this.ruleCard.visible = on; if (!on) for (const s of this.shields) s.visible = false; }
  /** 一局打完：桌上的牌全收走 */
  reset() { for (const c of this.cards.values()) this.root.remove(c.g); this.cards.clear(); this.snap = null; this.picking = null; this.hold = null; this.revealing = null; this.h.tip(null); for (let k = 0; k < this.n; k++) this.holding(k, 0); for (const s of this.shields) s.visible = false; for (const t of this.tokens) for (const m of t) { const mt = m.material as THREE.MeshLambertMaterial; mt.color.set(0x7a5a48); mt.emissive.set(0); } }
  dispose() { this.unbind(); this.h.scene.remove(this.root); this.h.tip(null); this.h.dom.style.cursor = ''; for (const t of this.clothTex.values()) t.dispose(); }
}
/** 纸在灯下的颜色 */ export const PAPER = 0xcab79a;
const _p = V3(), _x = V3(), _q = new THREE.Quaternion(), shadeGeo = new THREE.PlaneGeometry(1, 1);
let _dot: THREE.Texture | null = null, _blur: THREE.Texture | null = null;
const dot = () => _dot ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!, g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.25, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const blur = () => _blur ??= (() => { const c = document.createElement('canvas'); c.width = 96; c.height = 128; const x = c.getContext('2d')!, d = x.createImageData(96, 128); for (let j = 0; j < 128; j++) for (let i = 0; i < 96; i++) { const u = Math.max(0, Math.abs(i / 95 - .5) * 2 - .56) / .44, v = Math.max(0, Math.abs(j / 127 - .5) * 2 - .6) / .4, q = Math.max(0, 1 - Math.hypot(u, v)); d.data[(j * 96 + i) * 4 + 3] = q * q * (3 - 2 * q) * 255; } x.putImageData(d, 0, 0); return new THREE.CanvasTexture(c); })();
