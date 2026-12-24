// ============================================================
// 豆沙船：开播以后，厕所直播间在豆沙眼里变成了一艘飞船。
//   马桶 = 船头操控台（盖子上放着笔记本，旁边是麦克风），粉色电竞椅 = 驾驶座，豆沙本人坐在上面。
//   平时是第三人称的斜俯视（双摇杆射击），按 V 切到第一人称，从豆沙的眼睛看出去：
//   前面就是马桶盖 + 笔记本 + 麦克风，四周是驾驶舱骨架，弹幕从舷窗外面飞过来。
// 弹幕的逻辑还在 danmaku.ts 的平面上算（1100×900），这里只负责把它画成 3D。
// ============================================================
import * as THREE from 'three';
import { toon, box, canvasTex, makeCrown } from './props';
import { pandaDoll, pandaHead } from './doushaAcc';
import { KIMO_FANS, fanAvatar } from './kimoFans';
import { iconTex, IconKind } from './icons';
import type { StreamRun } from './danmaku';
import { Inst, makeHalos, beamMaterial, beamGeometry, ringMaterial, Sparks, hdr } from './shipfx';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };
/** 弹幕平面 → 3D：40 像素 = 1 米，画面中心在原点，平面往上（y 变小）= 往前（-z） */
export const U = 40, PW = 1100, PH = 900;
const wx = (x: number) => (x - PW / 2) / U, wz = (y: number) => (y - PH / 2) / U;
const SHIP_S = 0.85;            // 船（含豆沙）整体缩放
// 特效用的常量颜色（HDR，超过 1 的部分会被辉光点亮）
const _flash = new THREE.Color(), _p3 = new THREE.Vector3();
const _sparkC = hdr(0xfff2c8, 2.2), _eFlare = hdr(0xff4f86, 1.6, 0.2), _eSpark = hdr(0xff8fb0, 2.2, 0.3);
const _bFlare = hdr(0x8fe0ff, 0.7, 0.2), _bSpark = hdr(0xbff0ff, 2.4, 0.4), _shotHalo = hdr(0x4aa8ff, 0.9);
const _trail = hdr(0xff8fc8, 1.8, 0.2), _trailM = hdr(0xdddddd, 1.6);

class Pool<T extends THREE.Object3D> {
  items: T[] = []; used = 0;
  constructor(private parent: THREE.Object3D, private make: () => T) {}
  begin() { this.used = 0; }
  next() { if (this.used >= this.items.length) { const o = this.make(); this.items.push(o); this.parent.add(o); } const o = this.items[this.used++]; o.visible = true; return o; }
  end() { for (let i = this.used; i < this.items.length; i++) this.items[i].visible = false; }
}

export class DoushaShip {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(50, 1, 0.05, 600);
  readonly ship = new THREE.Group();
  private model = new THREE.Group();      // 船体（缩放过）
  private seat = new THREE.Group();       // 豆沙坐的位置
  private cockpitOnly = new THREE.Group(); // 只在第一人称显示的驾驶舱骨架
  fp = false; private fpK = 0;
  private stars!: THREE.Points; private starSpeed = 10;
  private skyMat!: THREE.ShaderMaterial;
  private screenCv = document.createElement('canvas'); private screenTex!: THREE.CanvasTexture;
  private leds: THREE.Mesh[] = []; private flames: THREE.Mesh[] = [];
  private kimo!: THREE.Group; private kimoArms: THREE.Object3D[] = []; private kimoBrows!: THREE.Object3D; private kimoMats: THREE.Material[] = [];
  private fanBoss!: THREE.Group; private fanBossHead!: THREE.Group; private fanBossCrown!: THREE.Object3D; private fanPlate!: THREE.Sprite; private plateKey = '';
  private eBeams!: Pool<THREE.Group>; private wavesP!: Pool<THREE.Mesh>; private dronesP!: Pool<THREE.Sprite>; private plates = new Map<string, THREE.Texture>();
  private planets: THREE.Object3D[] = [];
  private shake = 0; private t = 0; private layer = 0; private roll = 0; private lastX = PW / 2;
  // 弹幕的 3D 外观
  private dotGeo = new THREE.SphereGeometry(1, 14, 10);
  private barGeo = new THREE.CapsuleGeometry(0.5, 1, 4, 10);
  private matCache = new Map<string, THREE.Material>();
  private bullets!: Pool<THREE.Mesh>; private bars!: Pool<THREE.Mesh>; private foes!: Pool<THREE.Group>;
  private shots!: Pool<THREE.Mesh>; private beams!: Pool<THREE.Group>; private picks!: Pool<THREE.Sprite>; private puffs!: Pool<THREE.Mesh>;
  private grid!: THREE.Mesh; private hitDot!: THREE.Mesh; private shieldBall!: THREE.Mesh;
  // 特效层（shipfx.ts）：实例化的弹幕核心 + 光晕、火花、冲击波
  private cores!: Inst; private coresGhost!: Inst; private barsI!: Inst; private barsGhost!: Inst; private halos!: Inst; private sparks!: Sparks;
  private colCache = new Map<string, { core: THREE.Color; halo: THREE.Color }>();
  private prevHit = new WeakMap<object, number>(); private seenPuff = new WeakSet<object>();
  /** 屏幕空间冲击波（次元转移/清屏/破卡）：t 从 0 涨到 1，x/y 是屏幕 UV。home.ts 的后期 pass 读它 */
  readonly shock = { t: 1, x: 0.5, y: 0.5, k: 1 };
  private wall: THREE.Mesh | null = null;
  private ray = new THREE.Raycaster(); private plane = new THREE.Plane(V3(0, 1, 0), 0);

  constructor() {
    this.buildSpace();
    this.buildShip();
    this.buildKimo();
    this.scene.add(new THREE.HemisphereLight(0xffeef8, 0x40306a, 1.3));
    const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(-4, 10, 6); this.scene.add(key);
    const fill = new THREE.PointLight(0xff7ab0, 0.8, 4, 1.5); fill.position.set(0, 1.6, 0.4); this.ship.add(fill);
    const root = new THREE.Group(); this.scene.add(root);
    const mat = (c: string, o = 1) => { const k = c + o; if (!this.matCache.has(k)) this.matCache.set(k, new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: o >= 1, toneMapped: false })); return this.matCache.get(k)!; };
    (this as any).mat = mat;
    this.bullets = new Pool(root, () => new THREE.Mesh(this.dotGeo, mat('#fff')));
    this.bars = new Pool(root, () => { const m = new THREE.Mesh(this.barGeo, mat('#fff')); m.rotation.z = Math.PI / 2; return m; });
    // 弹幕：亮白偏色的核心 + 平面柔光晕（霓虹能量弹），全部实例化
    const coreMat = new THREE.MeshBasicMaterial({ toneMapped: false });
    const ghostMat = new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, opacity: 0.22, depthWrite: false });
    this.cores = new Inst(root, this.dotGeo, coreMat, 1500); this.coresGhost = new Inst(root, this.dotGeo, ghostMat, 1500);
    this.barsI = new Inst(root, this.barGeo, coreMat, 400); this.barsGhost = new Inst(root, this.barGeo, ghostMat, 400);
    this.halos = makeHalos(root, 2400);
    this.sparks = new Sparks(root, 1200);
    // 小兵：捣乱的 Kimo熊（观众）——熊猫头 + 头顶的名字牌
    this.foes = new Pool(root, () => {
      const g = new THREE.Group();
      const body = new THREE.Group(); body.name = 'body'; g.add(body);
      const plain = pandaHead(0.5); plain.name = 'plain'; plain.rotation.x = -0.55; body.add(plain);
      const cool = pandaHead(0.5, true); cool.name = 'cool'; cool.rotation.x = -0.55; body.add(cool);
      const hat = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.4, 14), toon(0xffffff)); hat.name = 'hat'; hat.position.set(0.18, 0.55, -0.15); hat.rotation.z = -0.35; body.add(hat);
      const plate = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, toneMapped: false, depthTest: false })); plate.name = 'plate'; plate.scale.set(3.2, 0.8, 1); plate.position.set(0, 1.15, 0); plate.renderOrder = 25; g.add(plate);
      const hp = new THREE.Mesh(new THREE.BoxGeometry(1, 0.07, 0.07), new THREE.MeshBasicMaterial({ color: 0xff5a7a, toneMapped: false })); hp.name = 'hp'; hp.position.set(0, 0.62, 0.3); g.add(hp);
      return g;
    });
    // 豆沙的音波（一段弧）、猫爪僚机
    this.wavesP = new Pool(root, () => { const m = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 48, 1, 0, Math.PI * 2), new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, toneMapped: false, side: THREE.DoubleSide, depthWrite: false })); m.rotation.x = -Math.PI / 2; return m; });
    this.dronesP = new Pool(root, () => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: iconTex('cat', 'none'), transparent: true, toneMapped: false })); sp.scale.setScalar(0.8); return sp; });
    // 敌人的激光：预警线 + 光柱
    const eGeo = new THREE.BoxGeometry(1, 1, 1); eGeo.translate(0.5, 0, 0);
    const bGeo = beamGeometry();
    // 多层激光：流动电弧的外层（平面 shader）+ 高亮白芯
    this.eBeams = new Pool(root, () => { const g = new THREE.Group(); const o = new THREE.Mesh(bGeo, beamMaterial(hdr(0xff4f86, 1.6))); o.name = 'o'; const i = new THREE.Mesh(eGeo, new THREE.MeshBasicMaterial({ color: hdr(0xffffff, 2.4), transparent: true, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending })); i.name = 'i'; g.add(o, i); return g; });
    // 豆沙的子弹：蓝色菱形星星（拉长的八面体），激光是一道细长的光
    const gemGeo = new THREE.OctahedronGeometry(0.5, 0); gemGeo.scale(0.22, 0.22, 0.5);
    const gemMat = new THREE.MeshBasicMaterial({ color: hdr(0x4aa8ff, 1.9, 0.35), toneMapped: false });
    this.shots = new Pool(root, () => new THREE.Mesh(gemGeo, gemMat));
    const beamGeo = new THREE.BoxGeometry(1, 1, 1); beamGeo.translate(0.5, 0, 0);
    this.beams = new Pool(root, () => { const g = new THREE.Group(); const outer = new THREE.Mesh(bGeo, beamMaterial(hdr(0x8fe0ff, 0.9), 0.3)); outer.name = 'o'; const inner = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: hdr(0xeaffff, 1.25), transparent: true, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending })); inner.name = 'i'; g.add(outer, inner); g.renderOrder = 1; outer.renderOrder = inner.renderOrder = 1; return g; });
    this.picks = new Pool(root, () => new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, toneMapped: false })));
    const ringGeo = new THREE.PlaneGeometry(2, 2); ringGeo.rotateX(-Math.PI / 2);
    this.puffs = new Pool(root, () => { const m = new THREE.Mesh(ringGeo, ringMaterial()); m.renderOrder = 5; return m; });
    // 场地：淡淡的网格平面（直播画面的边框）
    this.grid = mesh(new THREE.PlaneGeometry(PW / U, PH / U), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false, map: canvasTex(1100, 900, c => {
      c.strokeStyle = 'rgba(255,255,255,.1)'; c.lineWidth = 2; for (let x = 0; x <= 1100; x += 50) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 900); c.stroke(); } for (let y = 0; y <= 900; y += 50) { c.beginPath(); c.moveTo(0, y); c.lineTo(1100, y); c.stroke(); }
      c.strokeStyle = 'rgba(255,170,210,.8)'; c.lineWidth = 6; c.setLineDash([30, 20]); c.strokeRect(4, 4, 1092, 892);
    }) }), 0, -0.6, 0);
    this.grid.rotation.x = -Math.PI / 2; this.scene.add(this.grid);
    this.hitDot = mesh(new THREE.SphereGeometry(0.12, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, depthTest: false })); this.hitDot.renderOrder = 30; this.scene.add(this.hitDot);
    this.shieldBall = mesh(new THREE.SphereGeometry(1.25, 24, 16), new THREE.MeshBasicMaterial({ color: 0x6fa6ee, transparent: true, opacity: 0.25, depthWrite: false, toneMapped: false })); this.ship.add(this.shieldBall);
    this.scene.add(this.ship);
  }

  // ---------- 窗外的次元空间 ----------
  private buildSpace() {
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, uniforms: { t: { value: 0 }, manga: { value: 0 } },
      vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `varying vec3 vP; uniform float t; uniform float manga;
        float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164))) * 43758.5453); }
        float n(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
          return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
                     mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
        void main(){
          vec3 p = vP * 2.5 + vec3(0., 0., t * .04);
          float c = n(p) * .55 + n(p * 2.3) * .3 + n(p * 5.) * .15;
          vec3 deep = vec3(.08, .05, .2), pink = vec3(1., .45, .72), blue = vec3(.32, .52, 1.);
          vec3 col = mix(deep, mix(blue, pink, n(p * .7 + 3.)), smoothstep(.42, .85, c) * .85);
          vec3 paper = mix(vec3(.74), vec3(.42), smoothstep(.5, .9, c));
          gl_FragColor = vec4(mix(col, paper, manga), 1.);
        }`,
    });
    this.scene.add(new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), this.skyMat));
    const N = 1200, pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - .5) * 160; pos[i * 3 + 1] = -4 - Math.random() * 60; pos[i * 3 + 2] = (Math.random() - .5) * 260; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.stars = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.3, toneMapped: false, transparent: true, opacity: 0.85 }));
    this.scene.add(this.stars);
    // 远处的星球：橘子星、卷纸星、熊猫月亮
    const orange = new THREE.Group();
    orange.add(mesh(new THREE.SphereGeometry(12, 32, 20), toon(0xff9a2e)));
    const leaf = mesh(new THREE.ConeGeometry(2.5, 5, 6), toon(0x4caf50), 0, 12.5, 0); leaf.rotation.z = 0.5; orange.add(leaf);
    orange.position.set(-90, -35, -150); this.scene.add(orange); this.planets.push(orange);
    const roll = new THREE.Group();
    roll.add(mesh(new THREE.CylinderGeometry(8, 8, 12, 32, 1, true), toon(0xfafafa, null, { side: THREE.DoubleSide })));
    roll.add(mesh(new THREE.CylinderGeometry(3, 3, 12.1, 20, 1, true), toon(0xc8a27a, null, { side: THREE.DoubleSide })));
    const ringM = mesh(new THREE.TorusGeometry(15, 0.7, 8, 48), new THREE.MeshBasicMaterial({ color: 0xffd25a, toneMapped: false })); ringM.rotation.x = 1.2; roll.add(ringM);
    roll.position.set(110, -60, -160); roll.rotation.set(0.5, 0, 0.6); this.scene.add(roll); this.planets.push(roll);
    const moon = pandaDoll(7); moon.position.set(40, -10, -200); this.scene.add(moon); this.planets.push(moon);
  }

  // ---------- 船：马桶 + 笔记本 + 麦克风 + 粉色电竞椅 + 豆沙 ----------
  private buildShip() {
    const m = this.model; m.scale.setScalar(SHIP_S); this.ship.add(m);
    const navy = 0x2a2f4a, pink = 0xff8fb0, white = 0xf6f7fa;
    // 甲板（小飞碟一样的底座）
    const deck = mesh(new THREE.CylinderGeometry(1.15, 0.9, 0.22, 40), toon(navy), 0, -0.11, 0.05); deck.scale.z = 1.45; m.add(deck);
    const rim = mesh(new THREE.TorusGeometry(1.15, 0.035, 8, 60), new THREE.MeshBasicMaterial({ color: pink, toneMapped: false }), 0, 0, 0.05); rim.rotation.x = Math.PI / 2; rim.scale.y = 1.45; m.add(rim); this.leds.push(rim);
    // 机翼
    for (const s of [-1, 1]) {
      const wing = box(1.1, 0.06, 0.55, 0x3a4062, s * 1.35, -0.05, 0.35); wing.rotation.y = s * 0.35; wing.rotation.z = -s * 0.12; m.add(wing);
      const tip = mesh(new THREE.BoxGeometry(1.1, 0.03, 0.04), new THREE.MeshBasicMaterial({ color: 0x6fa6ee, toneMapped: false }), 0, 0.04, -0.27); wing.add(tip); this.leds.push(tip);
      // 推进器
      const eng = mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.5, 16), toon(0x9aa0aa), s * 0.55, 0.05, 1.35); eng.rotation.x = Math.PI / 2; m.add(eng);
      const flame = mesh(new THREE.ConeGeometry(0.15, 0.7, 14), new THREE.MeshBasicMaterial({ color: 0x9fd0ff, transparent: true, opacity: 0.85, toneMapped: false, depthWrite: false }), s * 0.55, 0.05, 1.9);
      flame.rotation.x = Math.PI / 2; m.add(flame); this.flames.push(flame);
    }
    // 马桶（船头）
    const toilet = new THREE.Group();
    const bowl = mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.4, 28), toon(white), 0, 0.2, 0); bowl.scale.z = 1.25; toilet.add(bowl);
    const lid = mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 32), toon(0x6fa6ee), 0, 0.42, 0); lid.scale.z = 1.25; toilet.add(lid);
    toilet.add(box(0.5, 0.44, 0.2, white, 0, 0.62, -0.33));
    const crown = makeCrown(); crown.position.set(0.15, 0.88, -0.33); crown.rotation.z = 0.15; toilet.add(crown);
    toilet.position.set(0, 0, -0.75); toilet.rotation.y = 0; m.add(toilet);
    // 笔记本（屏幕朝驾驶座）
    this.screenCv.width = 512; this.screenCv.height = 320;
    this.screenTex = new THREE.CanvasTexture(this.screenCv); this.screenTex.colorSpace = THREE.SRGBColorSpace;
    const lap = new THREE.Group();
    lap.add(box(0.38, 0.02, 0.26, 0xd8dce4, 0, 0.01, 0));
    const kb = mesh(new THREE.PlaneGeometry(0.33, 0.13), toon(0x3a3d48), 0, 0.021, 0.04); kb.rotation.x = -Math.PI / 2; lap.add(kb);
    const lidL = new THREE.Group(); lidL.position.set(0, 0.02, -0.13); lidL.rotation.x = -0.25;
    lidL.add(box(0.38, 0.25, 0.012, 0xd8dce4, 0, 0.125, 0));
    lidL.add(mesh(new THREE.PlaneGeometry(0.35, 0.22), new THREE.MeshBasicMaterial({ map: this.screenTex, toneMapped: false }), 0, 0.125, 0.007));
    lap.add(lidL); lap.position.set(0, 0.44, -0.62); m.add(lap);
    // 麦克风
    const mic = new THREE.Group();
    mic.add(mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.016, 20), toon(0x222228)));
    mic.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.2, 8), toon(0x9aa0aa), 0, 0.1, 0));
    const head = mesh(new THREE.CapsuleGeometry(0.035, 0.07, 6, 16), toon(0x35353d), 0, 0.24, 0.01); head.rotation.x = 0.5; mic.add(head);
    const ring = mesh(new THREE.TorusGeometry(0.038, 0.006, 6, 24), new THREE.MeshBasicMaterial({ color: pink, toneMapped: false }), 0, 0.23, 0.01); ring.rotation.x = Math.PI / 2 + 0.5; mic.add(ring);
    mic.position.set(-0.17, 0.44, -0.45); mic.rotation.y = 0.4; m.add(mic);
    // 驾驶座 = 粉色电竞椅
    const chair = new THREE.Group();
    chair.add(box(0.46, 0.08, 0.44, pink, 0, 0.47, 0));
    chair.add(box(0.44, 0.62, 0.07, pink, 0, 0.84, 0.21));
    chair.add(box(0.2, 0.22, 0.075, 0xffffff, 0, 0.98, 0.215));
    chair.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 8), toon(0x9aa0aa), 0, 0.23, 0));
    chair.position.set(0, 0, 0.78); m.add(chair);
    this.seat.position.set(0, 0, 0.78); m.add(this.seat);
    // 铭牌：豆沙船（船尾）
    const plate = mesh(new THREE.PlaneGeometry(0.7, 0.18), new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, side: THREE.DoubleSide, map: canvasTex(512, 128, c => {
      c.fillStyle = '#fff4f8'; c.beginPath(); c.roundRect(4, 4, 504, 120, 40); c.fill(); c.lineWidth = 8; c.strokeStyle = '#ff8fb0'; c.stroke();
      c.fillStyle = '#2a2f4a'; c.font = 'bold 76px "Klee One","KaiTi",serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('豆沙船', 256, 68);
    }) }), 0, 0.04, 1.62);
    plate.rotation.x = -1.2; m.add(plate);
    // 第一人称才看得见的驾驶舱骨架 + 舷窗
    const frameM = toon(0x353a58);
    for (const z of [-1.5, 0.1]) {
      this.cockpitOnly.add(mesh(new THREE.TorusGeometry(1.75, 0.04, 8, 40, Math.PI), frameM, 0, -0.1, z));
      const led = mesh(new THREE.TorusGeometry(1.7, 0.01, 4, 40, Math.PI), new THREE.MeshBasicMaterial({ color: 0x6fa6ee, toneMapped: false }), 0, -0.1, z); this.cockpitOnly.add(led); this.leds.push(led);
    }
    for (const s of [-1, 1]) { const top = box(0.05, 0.05, 1.7, 0x353a58, s * 0.85, 1.4, -0.7); top.rotation.z = s * 0.45; this.cockpitOnly.add(top); }
    const charm = pandaDoll(0.07); charm.position.set(-0.35, 1.25, -1.0); this.cockpitOnly.add(charm); (this as any).charm = charm;
    this.cockpitOnly.visible = false; m.add(this.cockpitOnly);
  }

  /** 名字牌（头像 + 名字）的贴图 */
  private plate(name: string, avatar: number, kind: 'foe' | 'elite' | 'boss') {
    const key = name + avatar + kind;
    if (this.plates.has(key)) return this.plates.get(key)!;
    const c = document.createElement('canvas'); c.width = 384; c.height = 96; const x = c.getContext('2d')!;
    x.fillStyle = kind === 'boss' ? 'rgba(160,40,90,.88)' : kind === 'elite' ? 'rgba(180,120,10,.88)' : 'rgba(20,14,30,.7)';
    x.beginPath(); x.roundRect(4, 14, 376, 68, 34); x.fill();
    x.save(); x.beginPath(); x.arc(48, 48, 34, 0, 7); x.clip();
    if (avatar >= 0) x.drawImage(fanAvatar(avatar), 14, 14, 68, 68); else { x.fillStyle = '#fafafa'; x.fillRect(14, 14, 68, 68); }
    x.restore(); x.lineWidth = 4; x.strokeStyle = '#fff'; x.beginPath(); x.arc(48, 48, 34, 0, 7); x.stroke();
    x.fillStyle = '#fff'; x.font = `800 ${kind === 'foe' ? 30 : 32}px system-ui`; x.textBaseline = 'middle';
    x.fillText((kind === 'elite' ? '★ ' : '') + name, 96, 50, 270);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; this.plates.set(key, t); return t;
  }
  private buildKimo() {
    // 关底的观众 Boss：大熊猫头 + 王冠 / 精英是金色星星
    this.fanBoss = new THREE.Group(); this.fanBoss.visible = false; this.scene.add(this.fanBoss);
    this.fanBossHead = pandaHead(1.1, false); this.fanBossHead.rotation.x = -0.45; this.fanBoss.add(this.fanBossHead);
    this.fanBossCrown = makeCrown(); this.fanBossCrown.scale.setScalar(6); this.fanBossCrown.position.set(0, 1.1, -0.2); this.fanBoss.add(this.fanBossCrown);
    this.fanPlate = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, toneMapped: false, depthTest: false })); this.fanPlate.scale.set(4, 1, 1); this.fanPlate.position.set(0, 2.1, 0); this.fanPlate.renderOrder = 26; this.fanBoss.add(this.fanPlate);
    // Kimo熊 本熊：一只大熊猫玩偶。手臂可以拍地，生气时有眉毛，右脸一颗蓝星星
    const k = new THREE.Group(); this.kimo = k;
    const white = toon(0xfbfbff), black = toon(0x1b1b22);
    this.kimoMats = [white, black];
    const body = new THREE.Mesh(new THREE.SphereGeometry(1.5, 32, 24), white); body.scale.set(1, 1.05, 0.85); k.add(body);
    const belly = new THREE.Mesh(new THREE.SphereGeometry(1.0, 24, 16), toon(0xf3eee6)); belly.position.set(0, -0.15, 0.55); belly.scale.set(1, 1, 0.5); k.add(belly);
    const head = pandaHead(1.35); head.position.set(0, 2.1, 0.1); head.rotation.x = -0.3; k.add(head);
    for (const sx of [-1, 1]) {
      const shoulder = new THREE.Group(); shoulder.position.set(sx * 1.25, 0.55, 0.2); k.add(shoulder);
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.9, 6, 14), black); arm.position.set(sx * 0.35, -0.55, 0.25); arm.rotation.z = sx * 0.5; shoulder.add(arm);
      this.kimoArms.push(shoulder);
      const leg = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 12), black); leg.position.set(sx * 0.75, -1.35, 0.35); leg.scale.set(1, 0.8, 1.1); k.add(leg);
    }
    // 眼睛高光 + 生气的眉毛
    for (const sx of [-1, 1]) { const hl = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); hl.position.set(sx * 0.48, 2.22, 1.3); k.add(hl); }
    this.kimoBrows = new THREE.Group();
    for (const sx of [-1, 1]) { const br = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.12), black); br.position.set(sx * 0.5, 2.62, 1.18); br.rotation.z = -sx * 0.45; this.kimoBrows.add(br); }
    k.add(this.kimoBrows);
    // 右脸的蓝星星（脸颊上，眼睛下面）
    const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 0.08 : 0.19; i ? st.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : st.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    const star = mesh(new THREE.ShapeGeometry(st), new THREE.MeshBasicMaterial({ color: 0x4a8bff, toneMapped: false, side: THREE.DoubleSide }), 0.72, 1.82, 1.2); star.rotation.y = 0.5; k.add(star);
    k.visible = false; this.scene.add(k);
  }

  /** 豆沙坐上船（从家里的场景借过来） */
  seatActor(obj: THREE.Object3D) { obj.position.set(0, 0, 0); obj.rotation.set(0, Math.PI, 0); this.seat.add(obj); }
  resize(w: number, h: number) { this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.sparks.setViewport(h); }
  setLayer(l: number) { this.layer = l; this.shake = Math.max(this.shake, 0.3); this.starSpeed = 50; }
  bump(n = 0.3) { this.shake = Math.max(this.shake, n); }
  toggleView() { this.fp = !this.fp; }

  update(dt: number, run: StreamRun | null) {
    this.t += dt;
    this.skyMat.uniforms.t.value = this.t;
    const mg = this.skyMat.uniforms.manga; mg.value += (this.layer - mg.value) * Math.min(1, dt * 10);
    this.starSpeed += (10 - this.starSpeed) * Math.min(1, dt * 2);
    const sp = this.stars.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < sp.count; i++) { let z = sp.getZ(i) + this.starSpeed * dt; if (z > 130) z -= 260; sp.setZ(i, z); }
    sp.needsUpdate = true;
    for (const [i, pl] of this.planets.entries()) pl.rotation.y += dt * (0.05 + i * 0.03);
    const hue = (this.t / 4) % 1;
    for (const [i, l] of this.leds.entries()) (l.material as THREE.MeshBasicMaterial).color.setHSL((hue + i * 0.15) % 1, this.layer ? 0 : 0.8, 0.62);
    for (const f of this.flames) { f.scale.set(1, 0.8 + Math.random() * 0.5, 1); }
    this.shake = Math.max(0, this.shake - dt);
    if (run) { this.sync(dt, run); this.placeCamera(dt); } else this.attract(dt);
    this.sparks.update(dt);
    this.shock.t = Math.min(1, this.shock.t + dt / 0.55);
    this.drawScreen(run);
  }

  private sync(dt: number, r: StreamRun) {
    const mat = (this as any).mat as (c: string, o?: number) => THREE.Material;
    // 船
    const tx = wx(r.px), tz = wz(r.py);
    const vx = (r.px - this.lastX) / Math.max(dt, 1e-3); this.lastX = r.px;
    this.roll += (THREE.MathUtils.clamp(-vx / 900, -0.35, 0.35) - this.roll) * Math.min(1, dt * 6);
    this.ship.position.set(tx, Math.sin(this.t * 2) * 0.05, tz);
    this.ship.rotation.set(0, 0, this.roll);
    const blink = r.inv > 0 && Math.floor(this.t * 15) % 2 === 1;
    this.model.visible = !blink || this.fp;
    (this.shieldBall.material as THREE.MeshBasicMaterial).opacity = r.shieldT > 0 ? 0.35 : r.shield > 0 ? 0.15 : 0;
    this.shieldBall.visible = r.shieldT > 0 || r.shield > 0;
    this.hitDot.visible = !this.fp && (r.focus || r.inv > 0);
    this.hitDot.position.set(tx, 0.4, tz);
    // 弹幕（实例化）：核心 = 颜色往白拉再提亮，光晕 = 原色；送去漫画次元的是灰色半透明，快回来时闪
    this.bullets.begin(); this.bars.begin(); this.bullets.end(); this.bars.end();
    this.cores.begin(); this.coresGhost.begin(); this.barsI.begin(); this.barsGhost.begin(); this.halos.begin();
    const grey = new THREE.Color(0x8a8a96), white = new THREE.Color(2, 2, 2);
    for (const b of r.bullets) {
      const ghost = b.ghost > 0, back = ghost && b.ghost < 0.6 && Math.floor(this.t * 14) % 2 === 0;
      const own = !ghost || back;
      const cc = this.cols(b.kind === 'q' ? '#ffffff' : b.color);
      const core = ghost ? (back ? white : grey) : cc.core;
      const x = wx(b.x), z = wz(b.y);
      if (b.kind === 'bar') {
        const sx = b.h / U, sy = b.w / U / 2;
        (own ? this.barsI : this.barsGhost).add(x, 0.1, z, sx, sy, sx, core, 0, Math.PI / 2);
        if (own) this.halos.add(x, 0.06, z, sy * 2.6 + sx, 1, sx * 2.2 + 0.6, cc.halo);
      } else {
        const R = (b.r + 1) / U, y = 0.1 + (b.kind === 'star' ? Math.sin(b.t * 8) * 0.05 : 0);
        (own ? this.cores : this.coresGhost).add(x, y, z, R * 0.8, R * 0.8, R * 0.8, core);
        if (own) this.halos.add(x, 0.06, z, R * 5.5, 1, R * 5.5, cc.halo);
      }
    }
    this.cores.end(); this.coresGhost.end(); this.barsI.end(); this.barsGhost.end();
    // Kimo熊小兵
    const HAT: Record<string, string | null> = { basic: null, triple: '#ff9f1a', ring: '#ffffff', flood: '#3d8bff', dash: '#e83a3a', sniper: null, gift: '#ffd25a' };
    this.foes.begin();
    for (const f of r.foes) {
      const g = this.foes.next();
      g.position.set(wx(f.x), 0.2, wz(f.y));
      const body = g.getObjectByName('body')!;
      const pulse = f.hitT > 0 ? 1.15 : 1, shake = f.type === 'dash' && f.state === 1 ? Math.sin(this.t * 60) * 0.08 : 0;
      body.scale.setScalar(pulse); body.position.x = shake; body.rotation.z = Math.sin(this.t * 3 + f.fan) * 0.12;
      g.getObjectByName('plain')!.visible = f.type !== 'sniper'; g.getObjectByName('cool')!.visible = f.type === 'sniper';
      const hat = g.getObjectByName('hat') as THREE.Mesh; const hc = HAT[f.type]; hat.visible = !!hc; if (hc) (hat.material as THREE.MeshToonMaterial).color.set(hc);
      const pl = g.getObjectByName('plate') as THREE.Sprite; const tex = this.plate(KIMO_FANS[f.fan % KIMO_FANS.length].id, f.fan, 'foe');
      if (pl.material.map !== tex) { pl.material.map = tex; pl.material.needsUpdate = true; }
      const hp = g.getObjectByName('hp')!; hp.scale.x = Math.max(0.01, f.hp / f.max); hp.position.x = -(1 - hp.scale.x) / 2;
      // 受击：闪白光斑 + 几颗火花（hitT 刚被刷新时）
      if (f.hitT > 0) this.halos.add(g.position.x, 0.3, g.position.z, 2.2, 1, 2.2, _flash.setScalar(f.hitT * 14));
      const ph = this.prevHit.get(f) ?? 0; if (f.hitT > ph + 0.02) this.sparks.burst(g.position.x, 0.4, g.position.z, _sparkC, 3, 5, 0.3, 0.1); this.prevHit.set(f, f.hitT);
    }
    this.foes.end();
    // 音波：按当前半径和张角重建一段环
    this.wavesP.begin();
    for (const w of r.waves) {
      const m = this.wavesP.next(); const R = w.r / U;
      const key = `${Math.round(w.arc * 100)}`;
      if (m.userData.key !== key) { m.geometry.dispose(); m.geometry = new THREE.RingGeometry(0.86, 1, 48, 1, Math.PI / 2 - w.arc / 2, w.arc); m.userData.key = key; }
      // 锁定的音波：朝目标方向转（几何的弧心朝 -z = 弹幕平面的「往前」）
      m.rotation.order = 'YXZ'; m.rotation.set(-Math.PI / 2, -(w.a + Math.PI / 2), 0);
      m.scale.set(R, R, R); m.position.set(wx(w.x), 0.15, wz(w.y));
      const mm = m.material as THREE.MeshBasicMaterial; mm.opacity = Math.max(0, 1 - w.t / w.life) * (w.full ? 0.6 : 0.9); mm.color.set(w.full ? 0xffd25a : 0x9fe8ff);
    }
    this.wavesP.end();
    // 音墙（音波 + Shift）：船头前方一道发光的弧
    if (!this.wall) {
      const arc = 2.0, g = new THREE.RingGeometry(0.82, 1, 48, 1, Math.PI / 2 - arc / 2, arc);
      this.wall = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: hdr(0x9fe8ff, 1.8), transparent: true, opacity: 0.7, toneMapped: false, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
      this.wall.rotation.x = -Math.PI / 2; this.scene.add(this.wall);
    }
    this.wall.visible = r.wallOn;
    if (r.wallOn) { const R = 62 / U; this.wall.scale.set(R, R, R); this.wall.position.set(tx, 0.2, tz); (this.wall.material as THREE.MeshBasicMaterial).opacity = 0.55 + Math.sin(this.t * 20) * 0.15; }
    this.dronesP.begin();
    for (const d of r.drones) { const sp = this.dronesP.next(); sp.position.set(wx(d.x), 0.5, wz(d.y)); }
    this.dronesP.end();
    // 敌人的激光
    this.eBeams.begin();
    for (const e of r.eBeams) {
      const g = this.eBeams.next(); g.position.set(wx(e.x), 0.18, wz(e.y)); g.rotation.set(0, -e.a, 0);
      const o = g.getObjectByName('o') as THREE.Mesh, i = g.getObjectByName('i') as THREE.Mesh;
      const live = e.t > e.warn && e.dur > 0, w = e.w / U;
      const ou = (o.material as THREE.ShaderMaterial).uniforms; ou.uTime.value = this.t;
      if (!live) { o.scale.set(40, 1, 0.12); ou.uOpacity.value = 0.25 + 0.25 * Math.sin(this.t * 30); i.visible = false; }
      else {
        const k = Math.min(1, (e.t - e.warn) * 8); o.scale.set(40, 1, w * k * 2.2); ou.uOpacity.value = 1; i.visible = true; i.scale.set(40, w * 0.3 * k, w * 0.3 * k);
        // 发射口的辉光 + 火星
        this.halos.add(g.position.x, 0.2, g.position.z, w * 6, 1, w * 6, _eFlare);
        if (Math.random() < 0.5) this.sparks.burst(g.position.x, 0.25, g.position.z, _eSpark, 1, 4, 0.3, 0.08);
      }
    }
    this.eBeams.end();
    // 星星
    this.shots.begin();
    for (const s of r.myShots) { const m = this.shots.next(); m.position.set(wx(s.x), 0.12, wz(s.y)); m.rotation.set(0, -Math.atan2(s.vx, -s.vy), this.t * 12); this.halos.add(m.position.x, 0.06, m.position.z, 0.7, 1, 1.1, _shotHalo); }
    this.shots.end();
    this.beams.begin();
    // 豆沙的激光：每帧都会推一条新的光束，旧的还没消失——只画同一类里最新的一条，否则叠加混合会越叠越亮、糊住弹幕
    const newest = new Map<string, typeof r.beams[number]>();
    for (const b of r.beams) { const key = b.w + '|' + b.a.toFixed(3); const o = newest.get(key); if (!o || b.t < o.t) newest.set(key, b); }
    for (const b of newest.values()) {
      const g = this.beams.next(), k = 1 - b.t / 0.35, w = b.w / U;
      g.position.set(wx(b.x), 0.15, wz(b.y)); g.rotation.set(0, -b.a, 0);
      const o = g.getObjectByName('o') as THREE.Mesh, i = g.getObjectByName('i') as THREE.Mesh;
      // 收敛：外层窄而淡（看得清后面的弹幕），白芯细，发射口光斑小、火星少
      o.scale.set(40, 1, w * 1.3); i.scale.set(40, w * 0.18, w * 0.18);
      const ou = (o.material as THREE.ShaderMaterial).uniforms; ou.uTime.value = this.t; ou.uOpacity.value = 0.45 * k;
      (i.material as THREE.MeshBasicMaterial).opacity = 0.75 * k;
      this.halos.add(g.position.x, 0.2, g.position.z, w * 2.5 + 0.3, 1, w * 2.5 + 0.3, _bFlare);
      if (Math.random() < 0.15) this.sparks.burst(g.position.x, 0.2, g.position.z, _bSpark, 1, 4, 0.2, 0.06);
    }
    this.beams.end();
    // 礼物
    this.picks.begin();
    for (const p of r.picks) {
      const s = this.picks.next(); const k: IconKind = p.kind === 'orange' ? 'orange' : p.kind === 'bomb' ? 'mic' : p.kind === 'heart' ? 'heart' : 'paw';
      const mt = s.material as THREE.SpriteMaterial; const tex = iconTex(k, 'none'); if (mt.map !== tex) { mt.map = tex; mt.needsUpdate = true; }
      const sz = p.kind === 'big' ? 1.4 : p.kind === 'heart' ? 0.3 : p.kind === 'gift' ? 0.5 : 0.8;
      s.scale.setScalar(sz); s.position.set(wx(p.x), 0.4 + Math.sin(this.t * 4 + p.x) * 0.08, wz(p.y));
    }
    this.picks.end();
    this.puffs.begin();
    for (const p of r.puffs) {
      const m = this.puffs.next(); const k = p.t / 0.6; m.scale.setScalar(p.r / U * (0.4 + p.t)); m.position.set(wx(p.x), 0.05, wz(p.y));
      const u = (m.material as THREE.ShaderMaterial).uniforms; u.uColor.value.set(p.color).multiplyScalar(1.6); u.uOpacity.value = Math.max(0, 1 - k) ** 1.5; u.uThick.value = p.r > 300 ? 0.05 : 0.14;
      if (!this.seenPuff.has(p)) { this.seenPuff.add(p); if (p.r < 300) this.sparks.burst(m.position.x, 0.3, m.position.z, hdr(p.color, 2, 0.3), Math.min(26, 8 + p.r / 8), 4 + p.r / 30, 0.5, 0.14); }
    }
    this.puffs.end();
    this.halos.end();
    // 一次性事件：顿帧时的大火花、屏幕冲击波
    for (const e of r.vfx) {
      const x = wx(e.x), z = wz(e.y);
      if (e.kind === 'warp' || e.kind === 'bomb' || e.kind === 'break') {
        _p3.set(x, 0.2, z).project(this.camera); Object.assign(this.shock, { t: 0, x: _p3.x * 0.5 + 0.5, y: _p3.y * 0.5 + 0.5, k: e.kind === 'warp' ? 1 : 1.4 });
      }
      if (e.kind === 'break' || e.kind === 'bomb') this.sparks.burst(x, 0.5, z, hdr(0xffd25a, 2.4, 0.3), 60, 12, 0.8, 0.2);
      if (e.kind === 'hurt') this.sparks.burst(x, 0.5, z, hdr(0xff5a7a, 2.4, 0.2), 30, 8, 0.5, 0.16);
      if (e.kind === 'hitstop') this.sparks.burst(x, 0.5, z, hdr(0x9fe8ff, 2.4, 0.4), 24, 7, 0.5, 0.14);
    }
    r.vfx.length = 0;
    // 引擎尾焰：两道往后流的光粒
    if (this.model.visible && !r.paused) for (const sx of [-1, 1]) {
      const e = this.ship.localToWorld(_p3.set(sx * 0.55 * SHIP_S, 0.05, 2.0 * SHIP_S));
      this.sparks.emit(e.x + (Math.random() - 0.5) * 0.08, e.y, e.z, (Math.random() - 0.5) * 0.4, 0.2, 7 + Math.random() * 3, this.layer ? _trailM : _trail, 0.32, 0.22, 0.5);
    }
    // 精英 / Boss
    const b = r.boss;
    this.kimo.visible = !!b && b.def.kimo; this.fanBoss.visible = !!b && !b.def.kimo;
    if (b) {
      const target = V3(wx(b.x), 0.6 + Math.sin(this.t * 1.5) * 0.25, wz(b.y) - 0.4);
      const flash = b.hitT > 0;
      if (b.def.kimo) {
        const k = this.kimo;
        k.position.lerp(target.add(V3(0, 0.4, -0.6)), Math.min(1, dt * 8));
        k.rotation.set(0.35, Math.sin(this.t * 0.8) * 0.25, Math.sin(this.t * 2) * 0.06);
        k.scale.setScalar(flash ? 1.04 : 1);
        const slam = b.slam > 0 ? Math.sin((0.7 - b.slam) / 0.7 * Math.PI) : 0;
        this.kimoArms.forEach((a, i) => { const sx = i ? 1 : -1; a.rotation.set(-slam * 1.6, 0, sx * (0.2 + Math.sin(this.t * 3 + i) * 0.15) + sx * slam * 0.3); });
        this.kimoBrows.visible = b.ci >= 2;
        for (const m of this.kimoMats) (m as THREE.MeshToonMaterial).emissive?.set(flash ? 0x553344 : 0x000000);
      } else {
        const g = this.fanBoss;
        g.position.lerp(target, Math.min(1, dt * 8));
        g.scale.setScalar((b.def.elite ? 0.75 : 1) * (flash ? 1.06 : 1));
        g.rotation.set(0, Math.sin(this.t * 0.9) * 0.3, Math.sin(this.t * 2.2) * 0.1);
        this.fanBossCrown.visible = !b.def.elite;
        const key = b.def.name + b.def.elite;
        if (this.plateKey !== key) { this.plateKey = key; this.fanPlate.material.map = this.plate(b.def.name, b.def.fan, b.def.elite ? 'elite' : 'boss'); this.fanPlate.material.needsUpdate = true; }
      }
    }
  }
  /** 弹幕颜色 → 核心（往白拉、HDR 提亮）/ 光晕（原色）的缓存 */
  private cols(c: string) {
    let v = this.colCache.get(c);
    if (!v) { v = { core: hdr(c, 2.2, 0.55), halo: hdr(c, 1.25) }; this.colCache.set(c, v); }
    return v;
  }
  resizeFx(h: number) { this.sparks.setViewport(h); }
  /** 标题界面：没在打的时候，镜头绕着豆沙船慢慢转 */
  private attract(dt: number) {
    this.ship.position.set(0, Math.sin(this.t * 1.5) * 0.15, 2.5); this.ship.rotation.set(0, 0, Math.sin(this.t * 0.7) * 0.08);
    this.kimo.visible = false; this.fanBoss.visible = false;
    for (const p of [this.bullets, this.bars, this.foes, this.shots, this.beams, this.picks, this.puffs, this.eBeams, this.wavesP, this.dronesP]) { p.begin(); p.end(); }
    for (const i of [this.cores, this.coresGhost, this.barsI, this.barsGhost, this.halos]) { i.begin(); i.end(); }
    this.hitDot.visible = false; this.shieldBall.visible = false; this.model.visible = true; if (this.wall) this.wall.visible = false;
    const a = this.t * 0.25;
    this.camera.position.set(Math.sin(a) * 5.5, 2.6, 2.5 + Math.cos(a) * 5.5);
    this.camera.up.set(0, 1, 0); this.camera.lookAt(0, 1.2, 2.5);
    if (Math.abs(this.camera.fov - 50) > 0.01) { this.camera.fov = 50; this.camera.updateProjectionMatrix(); }
    this.cockpitOnly.visible = false; this.seat.visible = true; void dt;
  }

  private camPos = V3(0, 14, 11); private camLook = V3(0, 0, -1);
  private placeCamera(dt: number) {
    this.fpK += ((this.fp ? 1 : 0) - this.fpK) * Math.min(1, dt * 6);
    this.cockpitOnly.visible = this.fpK > 0.5; this.seat.visible = this.fpK < 0.5;
    const s = this.ship.position;
    // 第三人称：斜俯视，镜头轻轻跟着船
    const tp = V3(s.x * 0.35, 17.5, 13.5 + s.z * 0.45), tl = V3(s.x * 0.4, 0, -2.5 + s.z * 0.5);
    // 第一人称：豆沙的眼睛（坐着的头大概 1.15 米高），往前看
    const eye = this.ship.localToWorld(V3(0, 1.22 * SHIP_S, 0.72 * SHIP_S));
    const fl = eye.clone().add(V3(0, -0.9, -6));
    this.camPos.lerpVectors(tp, eye, this.fpK); this.camLook.lerpVectors(tl, fl, this.fpK);
    this.camera.position.copy(this.camPos);
    if (this.shake > 0) this.camera.position.add(V3(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(this.shake * (this.fp ? 0.05 : 0.25)));
    this.camera.up.set(0, 1, 0);
    this.camera.lookAt(this.camLook);
    if (this.fpK > 0.01) this.camera.rotateZ(this.roll * this.fpK);
    const fov = 50 + this.fpK * 22; if (Math.abs(this.camera.fov - fov) > 0.01) { this.camera.fov = fov; this.camera.updateProjectionMatrix(); }
    const charm = (this as any).charm as THREE.Object3D; charm.rotation.z = Math.sin(this.t * 2.2) * 0.25 - this.roll * 2;
  }

  private lastDraw = -1;
  private drawScreen(r: StreamRun | null) {
    if (this.t - this.lastDraw < 0.12) return; this.lastDraw = this.t;
    const c = this.screenCv.getContext('2d')!, w = 512, h = 320;
    const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, this.layer ? '#222' : '#2b3d7a'); g.addColorStop(1, this.layer ? '#777' : '#6fa6ee');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    const viewers = r ? r.viewers : 7, hp = r ? r.hp : 3, maxHp = r ? r.maxHp : 3;
    c.fillStyle = Math.sin(this.t * 6) > 0 ? '#ff4d5e' : '#a33'; c.beginPath(); c.arc(34, 34, 14, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.font = 'bold 48px system-ui'; c.textBaseline = 'middle'; c.fillText(String(Math.round(viewers)), 60, 36);
    for (let i = 0; i < maxHp; i++) { c.fillStyle = i < hp ? '#ff5a7a' : 'rgba(255,255,255,.25)'; const x = 40 + i * 50, y = 110; c.beginPath(); c.moveTo(x, y + 16); c.bezierCurveTo(x - 30, y - 4, x - 12, y - 26, x, y - 8); c.bezierCurveTo(x + 12, y - 26, x + 30, y - 4, x, y + 16); c.fill(); }
    // 雷达：画出附近的弹幕
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.beginPath(); c.arc(380, 200, 100, 0, 7); c.stroke(); c.beginPath(); c.arc(380, 200, 50, 0, 7); c.stroke();
    c.beginPath(); c.moveTo(380, 200); c.lineTo(380 + Math.cos(this.t * 3) * 100, 200 + Math.sin(this.t * 3) * 100); c.stroke();
    if (r) {
      c.fillStyle = this.layer ? '#fff' : '#ffb3c4';
      for (const b of r.bullets) { if (b.ghost > 0) continue; const dx = (b.x - r.px) / 4, dy = (b.y - r.py) / 4; if (dx * dx + dy * dy < 9800) c.fillRect(380 + dx - 2, 200 + dy - 2, 4, 4); }
      c.fillStyle = '#6fe0a0'; c.fillRect(376, 196, 8, 8);
    }
    this.screenTex.needsUpdate = true;
  }
  dispose() { this.screenTex.dispose(); }
}
