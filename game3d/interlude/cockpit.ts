// ============================================================
// 豆沙船：开播以后，厕所直播间在豆沙眼里变成了一艘飞船。
//   马桶 = 船头操控台（盖子上放着笔记本，旁边是麦克风），粉色电竞椅 = 驾驶座，豆沙本人坐在上面。
//   平时是第三人称的斜俯视（双摇杆射击），按 V 切到第一人称，从豆沙的眼睛看出去：
//   前面就是马桶盖 + 笔记本 + 麦克风，四周是驾驶舱骨架，弹幕从舷窗外面飞过来。
// 弹幕的逻辑还在 danmaku.ts 的平面上算（960×600），这里只负责把它画成 3D。
// ============================================================
import * as THREE from 'three';
import { toon, box, canvasTex, makeCrown, makeHeadphones } from './props';
import { pandaDoll } from './doushaAcc';
import { iconTex, IconKind } from './icons';
import type { StreamRun } from './danmaku';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };
/** 弹幕平面 → 3D：40 像素 = 1 米，画面中心在原点，平面往上（y 变小）= 往前（-z） */
export const U = 40, PW = 960, PH = 600;
const wx = (x: number) => (x - PW / 2) / U, wz = (y: number) => (y - PH / 2) / U;
const SHIP_S = 0.85;            // 船（含豆沙）整体缩放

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
  private kimo!: THREE.Group; private kimoStar!: THREE.Mesh;
  private planets: THREE.Object3D[] = [];
  private shake = 0; private t = 0; private layer = 0; private roll = 0; private lastX = PW / 2;
  // 弹幕的 3D 外观
  private dotGeo = new THREE.SphereGeometry(1, 14, 10);
  private barGeo = new THREE.CapsuleGeometry(0.5, 1, 4, 10);
  private matCache = new Map<string, THREE.Material>();
  private bullets!: Pool<THREE.Mesh>; private bars!: Pool<THREE.Mesh>; private foes!: Pool<THREE.Group>;
  private shots!: Pool<THREE.Mesh>; private beams!: Pool<THREE.Group>; private picks!: Pool<THREE.Sprite>; private puffs!: Pool<THREE.Mesh>;
  private grid!: THREE.Mesh; private aimRing!: THREE.Mesh; private hitDot!: THREE.Mesh; private shieldBall!: THREE.Mesh;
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
    this.foes = new Pool(root, () => {
      const g = new THREE.Group();
      const pill = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 1, 4, 12), toon(0xffffff)); pill.rotation.z = Math.PI / 2; pill.name = 'pill'; g.add(pill);
      const av = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 10), toon(0xffffff)); av.name = 'av'; g.add(av);
      for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.02), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })); l.name = 'line' + i; g.add(l); }
      const hp = new THREE.Mesh(new THREE.BoxGeometry(1, 0.06, 0.06), new THREE.MeshBasicMaterial({ color: 0xff5a7a, toneMapped: false })); hp.name = 'hp'; g.add(hp);
      return g;
    });
    // 豆沙的子弹：蓝色菱形星星（拉长的八面体），激光是一道细长的光
    const gemGeo = new THREE.OctahedronGeometry(0.5, 0); gemGeo.scale(0.22, 0.22, 0.5);
    this.shots = new Pool(root, () => new THREE.Mesh(gemGeo, mat('#4aa8ff')));
    const beamGeo = new THREE.BoxGeometry(1, 1, 1); beamGeo.translate(0.5, 0, 0);
    this.beams = new Pool(root, () => { const g = new THREE.Group(); const outer = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: 0x8fe0ff, transparent: true, toneMapped: false, depthWrite: false })); outer.name = 'o'; const inner = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, toneMapped: false, depthWrite: false })); inner.name = 'i'; g.add(outer, inner); return g; });
    this.picks = new Pool(root, () => new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, toneMapped: false })));
    this.puffs = new Pool(root, () => { const m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 40), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, side: THREE.DoubleSide, depthWrite: false })); m.rotation.x = -Math.PI / 2; return m; });
    // 场地：淡淡的网格平面（直播画面的边框）
    this.grid = mesh(new THREE.PlaneGeometry(PW / U, PH / U), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false, map: canvasTex(960, 600, c => {
      c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 2; for (let x = 0; x <= 960; x += 40) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 600); c.stroke(); } for (let y = 0; y <= 600; y += 40) { c.beginPath(); c.moveTo(0, y); c.lineTo(960, y); c.stroke(); }
      c.strokeStyle = 'rgba(255,170,210,.8)'; c.lineWidth = 6; c.setLineDash([30, 20]); c.strokeRect(4, 4, 952, 592);
    }) }), 0, -0.6, 0);
    this.grid.rotation.x = -Math.PI / 2; this.scene.add(this.grid);
    this.aimRing = mesh(new THREE.RingGeometry(0.22, 0.3, 32), mat('#ffffff', 0.8)); this.aimRing.rotation.x = -Math.PI / 2; this.scene.add(this.aimRing);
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

  private buildKimo() {
    this.kimo = pandaDoll(2.6);
    const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 0.08 : 0.19; i ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    this.kimoStar = mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color: 0x4a8bff, toneMapped: false, side: THREE.DoubleSide }), 0.58, 1.66, 1.12);
    this.kimoStar.rotation.y = 0.45; this.kimo.add(this.kimoStar);
    this.kimo.visible = false; this.scene.add(this.kimo);
  }

  /** 豆沙坐上船（从家里的场景借过来） */
  seatActor(obj: THREE.Object3D) { obj.position.set(0, 0, 0); obj.rotation.set(0, Math.PI, 0); this.seat.add(obj); }
  resize(w: number, h: number) { this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
  setLayer(l: number) { this.layer = l; this.shake = Math.max(this.shake, 0.3); this.starSpeed = 50; }
  bump(n = 0.3) { this.shake = Math.max(this.shake, n); }
  toggleView() { this.fp = !this.fp; }
  /** 鼠标 → 弹幕平面上的坐标 */
  aimAt(ndcX: number, ndcY: number): { x: number; y: number } | null {
    this.ray.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);
    const p = V3(); if (!this.ray.ray.intersectPlane(this.plane, p)) return null;
    return { x: p.x * U + PW / 2, y: p.z * U + PH / 2 };
  }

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
    if (run) this.sync(dt, run);
    this.placeCamera(dt);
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
    const a = r.aimAngle; this.aimRing.position.set(tx + Math.cos(a) * 2.2, -0.55, tz + Math.sin(a) * 2.2);
    // 弹幕
    this.bullets.begin(); this.bars.begin();
    for (const b of r.bullets) {
      const own = b.layer === r.layer;
      const col = b.layer ? '#141414' : b.kind === 'q' ? '#ffffff' : b.kind === 'star' ? '#ffd25a' : b.color;
      if (b.kind === 'bar') {
        const m = this.bars.next(); m.material = mat(col, own ? 1 : 0.18);
        m.scale.set(b.h / U, b.w / U / 2, b.h / U); m.position.set(wx(b.x), 0.1, wz(b.y));
      } else {
        const m = this.bullets.next(); m.material = mat(col, own ? 1 : 0.18);
        m.scale.setScalar((b.r + 1) / U); m.position.set(wx(b.x), 0.1 + (b.kind === 'star' ? Math.sin(b.t * 8) * 0.05 : 0), wz(b.y));
      }
    }
    this.bullets.end(); this.bars.end();
    // 观众（会发弹幕的评论条）
    this.foes.begin();
    for (const f of r.foes) {
      const g = this.foes.next(), own = f.layer === r.layer || r.riftT > 0;
      g.position.set(wx(f.x), 0.15, wz(f.y));
      const len = f.w / U;
      const pill = g.getObjectByName('pill') as THREE.Mesh; pill.scale.set(1, Math.max(0.1, len - 0.64), 1);
      const pm = pill.material as THREE.MeshToonMaterial; pm.color.set(f.layer ? '#151515' : f.color); pm.transparent = !own; pm.opacity = own ? 1 : 0.2;
      const av = g.getObjectByName('av') as THREE.Mesh; av.position.x = -len / 2 + 0.1; (av.material as THREE.MeshToonMaterial).color.set(f.layer ? '#ffffff' : ['#ffffff', '#ffe08a', '#1b1b22', '#ff8fb0'][f.icon]);
      for (let i = 0; i < 3; i++) { const l = g.getObjectByName('line' + i)!; l.position.set(-len / 2 + 0.5 + i * (len - 0.7) / 3, 0, 0.33); l.visible = own; }
      const hp = g.getObjectByName('hp')!; hp.scale.x = Math.max(0.01, len * f.hp / f.max); hp.position.set(-len / 2 + hp.scale.x / 2, 0, 0.45);
    }
    this.foes.end();
    // 星星
    this.shots.begin();
    for (const s of r.myShots) { const m = this.shots.next(); m.material = mat(r.riftT > 0 ? `hsl(${Math.floor((this.t * 400 + s.x) % 360)},90%,65%)` : r.layer ? '#333333' : '#4aa8ff'); m.position.set(wx(s.x), 0.12, wz(s.y)); m.rotation.set(0, -Math.atan2(s.vx, -s.vy), this.t * 12); }
    this.shots.end();
    this.beams.begin();
    for (const b of r.beams) {
      const g = this.beams.next(), k = 1 - b.t / 0.35, w = b.w / U;
      g.position.set(wx(b.x), 0.15, wz(b.y)); g.rotation.set(0, -b.a, 0);
      const o = g.getObjectByName('o') as THREE.Mesh, i = g.getObjectByName('i') as THREE.Mesh;
      o.scale.set(40, w * (0.6 + k * 0.4), w * (0.6 + k * 0.4)); i.scale.set(40, w * 0.3, w * 0.3);
      (o.material as THREE.MeshBasicMaterial).opacity = 0.75 * k; (o.material as THREE.MeshBasicMaterial).color.set(r.layer ? 0x222222 : 0x8fe0ff);
      (i.material as THREE.MeshBasicMaterial).opacity = k;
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
    for (const p of r.puffs) { const m = this.puffs.next(); const k = p.t / 0.6; m.scale.setScalar(p.r / U * (0.4 + p.t)); m.position.set(wx(p.x), 0.05, wz(p.y)); const mm = m.material as THREE.MeshBasicMaterial; mm.color.set(p.color); mm.opacity = Math.max(0, 1 - k); }
    this.puffs.end();
    // Kimo熊
    const b = r.boss;
    this.kimo.visible = !!b;
    if (b) {
      const target = V3(wx(b.x), 0.6 + Math.sin(this.t * 1.5) * 0.3, wz(b.y) - 0.5);
      this.kimo.position.lerp(target, Math.min(1, dt * 8));
      this.kimo.rotation.set(0.25, Math.sin(this.t * 0.8) * 0.3, Math.sin(this.t * 2) * 0.08);
      const ghost = b.layer !== r.layer && r.riftT <= 0;
      this.kimo.traverse(o => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m && !(m as any).isShaderMaterial) { m.transparent = ghost; m.opacity = ghost ? 0.3 : 1; } });
    }
  }

  private camPos = V3(0, 14, 11); private camLook = V3(0, 0, -1);
  private placeCamera(dt: number) {
    this.fpK += ((this.fp ? 1 : 0) - this.fpK) * Math.min(1, dt * 6);
    this.cockpitOnly.visible = this.fpK > 0.5; this.seat.visible = this.fpK < 0.5;
    const s = this.ship.position;
    // 第三人称：斜俯视，镜头轻轻跟着船
    const tp = V3(s.x * 0.4, 12.5, 9.5 + s.z * 0.3), tl = V3(s.x * 0.45, 0, -1.0 + s.z * 0.35);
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
      for (const b of r.bullets) { if (b.layer !== r.layer) continue; const dx = (b.x - r.px) / 4, dy = (b.y - r.py) / 4; if (dx * dx + dy * dy < 9800) c.fillRect(380 + dx - 2, 200 + dy - 2, 4, 4); }
      c.fillStyle = '#6fe0a0'; c.fillRect(376, 196, 8, 8);
    }
    this.screenTex.needsUpdate = true;
  }
  dispose() { this.screenTex.dispose(); }
}
