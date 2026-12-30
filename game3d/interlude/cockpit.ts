// ============================================================
// 豆沙船：开播以后，厕所直播间在豆沙眼里变成了一艘飞船。
//   马桶 = 船头操控台（盖子上放着笔记本，旁边是麦克风），粉色电竞椅 = 驾驶座，坐着的是选好的主控。
//   平时是第三人称的斜俯视，按 V 切到第一人称。
// 弹幕的逻辑在 danmaku.ts 的平面上算（1100×900），这里把它画成 3D：
//   模型 shipmodel.ts、背景 shipbg.ts、子弹 shipbullets.ts、激光/法阵 shipshade.ts、火花 shipfx.ts。
// ============================================================
import * as THREE from 'three';
import { KIMO_FANS, fanAvatar } from './kimoFans';
import { iconTex, type IconKind } from './icons';
import type { StreamRun } from './danmaku';
import type { Actor } from './cast';
import { Inst, makeHalos, ringMaterial, Sparks, hdr } from './shipfx';
import { BulletLayer, Shards, CELL, type Shape } from './shipbullets';
import { Backdrop, type Motif } from './shipbg';
import { Laser, WaveArc, Sigil } from './shipshade';
import { buildShip, buildKimo, buildFan, buildFoe, envScene, foeCol, pbr, type Foe3 } from './shipmodel';
import { studioLight } from './gfx/toon';
import { buildMascot, buildGear, type Look, type Gear } from './mascots';
import { makeCrown } from './props';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** 弹幕平面 → 3D：40 像素 = 1 米，画面中心在原点，平面往上（y 变小）= 往前（-z） */
export const U = 40, PW = 1100, PH = 900;
const wx = (x: number) => (x - PW / 2) / U, wz = (y: number) => (y - PH / 2) / U;
const SHIP_S = .85, RIVAL_S = 2.7;
const _p3 = new THREE.Vector3(), _flash = new THREE.Color();
const C_ENEMY = new THREE.Color(0xff3d7a), C_MINE = new THREE.Color(0x59b8ff), C_GOLD = new THREE.Color(0xffc83d), C_WHITE = new THREE.Color(0xffffff), C_HIT = new THREE.Color(0xff3158);
const SPARK = hdr(0xfff2c8, 1.8), TRAIL = hdr(0x7fb8ff, 1.3, .2), TRAILM = hdr(0xdddddd, 1.2), FLARE = hdr(0xff4f86, 1.1, .2);
/** 每个对手的符卡背景：图案、底色、亮色、线条色、法阵几角星 */
const THEME: Record<string, { m: Motif; a: number; b: number; c: number; n: number }> = {
  shitsu: { m: 'cat', a: 0x1c0b1c, b: 0x5c1f38, c: 0xffb45c, n: 5 }, kaoru: { m: 'clover', a: 0x0b1850, b: 0x2a55ad, c: 0xffb0dc, n: 8 }, dousha: { m: 'star', a: 0x101a48, b: 0x3048a4, c: 0xffd25a, n: 5 }, ludis: { m: 'pill', a: 0x180f36, b: 0x523494, c: 0xff8fc0, n: 6 },
  rinco: { m: 'maple', a: 0x300c18, b: 0x94301f, c: 0xffc24a, n: 6 }, nanting: { m: 'lens', a: 0x0e162c, b: 0x2a4680, c: 0xffd9a0, n: 7 }, ling: { m: 'ticket', a: 0x0c262a, b: 0x267672, c: 0xe8fff8, n: 8 }, kimo: { m: 'paw', a: 0x1c0a30, b: 0x64203f, c: 0xffd25a, n: 7 }, fan: { m: 'paw', a: 0x10123e, b: 0x30307e, c: 0xff8fc8, n: 5 },
  pumpkin: { m: 'leaf', a: 0x2a1408, b: 0x8a4316, c: 0xffc46a, n: 6 }, jelly: { m: 'wave', a: 0x0e1c4a, b: 0x3a6ab8, c: 0xffb8e0, n: 8 }, drip: { m: 'pill', a: 0x1a1440, b: 0x5a4aa8, c: 0xd8c8ff, n: 6 }, cat: { m: 'flake', a: 0x141e42, b: 0x3c62a4, c: 0xffffff, n: 6 }, foam: { m: 'foam', a: 0x2a2468, b: 0x6a5cc8, c: 0xd8d0ff, n: 4 },
};
const FAN_COL = [0xff5a8a, 0x4f7cff, 0xffa02e, 0x2fbf8f, 0xa35cff, 0xffd25a];

class Pool<T extends THREE.Object3D> {
  items: T[] = []; used = 0;
  constructor(private parent: THREE.Object3D, private make: () => T) {}
  begin() { this.used = 0; }
  next() { if (this.used >= this.items.length) { const o = this.make(); this.items.push(o); this.parent.add(o); } const o = this.items[this.used++]; o.visible = true; return o; }
  end() { for (let i = this.used; i < this.items.length; i++) this.items[i].visible = false; }
}
const ICONS: IconKind[] = ['paw', 'heart', 'orange', 'mic', 'cat', 'crown', 'star', 'shield'];
const iconAtlas = () => { const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const x = c.getContext('2d')!; ICONS.forEach((k, i) => x.drawImage(iconTex(k, 'none').image as HTMLCanvasElement, i * 128 + 6, 6, 116, 116)); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

export class DoushaShip {
  readonly scene = new THREE.Scene(); readonly camera = new THREE.PerspectiveCamera(50, 1, .05, 600);
  readonly ship = new THREE.Group(); private model = new THREE.Group(); private seat = new THREE.Group(); private cockpitOnly = new THREE.Group();
  fp = false; private fpK = 0; private shake = 0; private t = 0; private layer = 0; private mangaK = 0; private roll = 0; private pitch = 0; private lastX = PW / 2; private lastY = PH - 90; private focusK = 0;
  private bg: Backdrop; private hull; private kimo; private fan; private looks: Partial<Record<Look, ReturnType<typeof buildMascot>>> = {}; private gears: Partial<Record<Gear, THREE.Group>> = {}; private key!: THREE.DirectionalLight; private rimL!: THREE.DirectionalLight; private hemi!: THREE.HemisphereLight;
  private screenCv = document.createElement('canvas'); private screenTex: THREE.CanvasTexture;
  private bullets: BulletLayer; private mine: BulletLayer; private icons: BulletLayer; private dot: BulletLayer; private halos: Inst; private sparks: Sparks; private shards: Shards;
  private foes: Pool<THREE.Group>; private lasers: Pool<Laser>; private beams: Pool<Laser>; private waves: Pool<WaveArc>; private puffs: Pool<THREE.Mesh>; private wall = new WaveArc(); private sigil = new Sigil(8.2); private focus = new Sigil(3.1, true); private shield: THREE.Mesh;
  private plates = new Map<string, THREE.Texture>(); private cols = new Map<string, THREE.Color>(); private prevHit = new WeakMap<object, number>(); private seenPuff = new WeakSet<object>(); private seenFoe = new Set<object>(); private cardKey = ''; private bossV = V3();
  /** 屏幕空间冲击波（次元转移/清屏/破卡）：t 从 0 涨到 1，x/y 是屏幕 UV */
  readonly shock = { t: 1, x: .5, y: .5, k: 1 };
  /** 对手（真的把角色请到场上） */
  rivalActor: Actor | null = null; private rivalWho: string | null = null; private rival = new THREE.Group(); private rivalT = 0;

  constructor(low = false) {
    const S = this.scene; this.bg = new Backdrop(S, low); this.bg.set(0);
    this.screenCv.width = 512; this.screenCv.height = 320; this.screenTex = new THREE.CanvasTexture(this.screenCv); this.screenTex.colorSpace = THREE.SRGBColorSpace;
    this.hemi = new THREE.HemisphereLight(0xcfd8ff, 0x5a3a8a, .55); S.add(this.hemi); const k = this.key = new THREE.DirectionalLight(0xfff2e0, 2.4); k.position.set(-3, 7, 4); k.castShadow = true; k.shadow.mapSize.set(1024, 1024); Object.assign(k.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: .5, far: 16 }); k.shadow.normalBias = .02; k.shadow.bias = -.0006; S.add(k, k.target); this.rimL = new THREE.DirectionalLight(0x7fb0ff, 1.7); this.rimL.position.set(5, 3, -8); S.add(this.rimL);
    this.hull = buildShip(this.screenTex); this.model.add(this.hull.root); this.model.scale.setScalar(SHIP_S); this.ship.add(this.model); this.seat.position.set(0, .085, .78); this.model.add(this.seat); this.buildFrame(); S.add(this.ship);
    this.shield = new THREE.Mesh(new THREE.SphereGeometry(1.9, 40, 24), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uA: { value: 0 }, uT: { value: 0 } }, vertexShader: 'varying vec3 vN, vV, vP; void main(){ vP = position; vN = normalize(normalMatrix * normal); vec4 m = modelViewMatrix * vec4(position, 1.); vV = -normalize(m.xyz); gl_Position = projectionMatrix * m; }', fragmentShader: 'varying vec3 vN, vV, vP; uniform float uA, uT; void main(){ float f = pow(max(0., 1. - abs(dot(vN, vV))), 2.2); vec2 h = vec2(atan(vP.x, vP.z) * 5., vP.y * 4.); h.x += step(1., mod(h.y, 2.)) * .5; vec2 q = abs(fract(h) - .5); float e = smoothstep(.40, .5, max(q.x, q.y)); float s = smoothstep(.2, 0., abs(fract(vP.y * .4 - uT * .6) - .5)); gl_FragColor = vec4(vec3(.35, .65, 1.2) * (f * 1.3 + e * (.18 + s * .5)) * uA, 1.); }' })); this.shield.position.y = .4; this.shield.renderOrder = 7; this.ship.add(this.shield);
    this.kimo = buildKimo(); this.kimo.root.visible = false; S.add(this.kimo.root); this.fan = buildFan(); this.fan.root.visible = false; S.add(this.fan.root); this.rival.visible = false; this.rival.scale.setScalar(RIVAL_S); S.add(this.rival);
    const root = new THREE.Group(); S.add(root); this.sigil.visible = false; root.add(this.sigil, this.focus, this.wall); this.wall.material.uniforms.uWall.value = 1; this.wall.material.uniforms.uArc.value = 2; this.wall.visible = false;
    this.halos = makeHalos(root, 200); this.halos.mesh.renderOrder = 7; this.sparks = new Sparks(root, 1400); this.sparks.points.renderOrder = 17; this.shards = new Shards(root);
    this.mine = new BulletLayer(root, 500, { halo: .34, pad: .22, alpha: .82, order: 9, born: 0 }); this.icons = new BulletLayer(root, 900, { halo: .3, pad: .2, order: 14, born: 0, tex: iconAtlas() }); this.bullets = new BulletLayer(root, 1700, { halo: .36, pad: .26, order: 20 }); this.dot = new BulletLayer(root, 6, { halo: .7, pad: .22, order: 40, born: 0 });
    this.foes = new Pool(root, () => { const f = buildFoe(); f.root.userData.f = f; return f.root; }); this.lasers = new Pool(root, () => new Laser(18)); this.beams = new Pool(root, () => new Laser(8)); this.waves = new Pool(root, () => new WaveArc());
    const rg = new THREE.PlaneGeometry(2, 2); rg.rotateX(-Math.PI / 2); this.puffs = new Pool(root, () => { const m = new THREE.Mesh(rg, ringMaterial()); m.renderOrder = 15; return m; });
  }
  private ready = false;
  /** 第一次用时：烘一张环境反射，打开船身自己的阴影 */
  init(r: THREE.WebGLRenderer) { if (this.ready) return; this.ready = true; const env = () => { const p = new THREE.PMREMGenerator(r); this.scene.environment = p.fromScene(envScene(), .02, .1, 60).texture; p.dispose(); }; env(); r.domElement.addEventListener('webglcontextrestored', env); /* 显卡重置以后重烘 */ this.scene.environmentIntensity = .85; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; }
  /** 第一人称才看得见的驾驶舱骨架 */
  private buildFrame() {
    const g = this.cockpitOnly, F = pbr(0x353a6e), P = pbr(0xff86b4); const add = (q: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, rz = 0) => { const o = new THREE.Mesh(q, m); o.position.set(x, y, z); o.rotation.z = rz; g.add(o); return o; };
    for (const z of [-1.7, .1]) { add(new THREE.TorusGeometry(1.75, .032, 12, 60, Math.PI), F, 0, -.05, z); const l = new THREE.MeshBasicMaterial({ color: 0x6fa6ee, toneMapped: false }); this.hull.leds.push(l); add(new THREE.TorusGeometry(1.695, .012, 6, 60, Math.PI), l, 0, -.05, z + .02); }
    for (const s of [-1, 1]) { const b = add(new THREE.CapsuleGeometry(.022, 1.8, 6, 14), F, s * .98, 1.38, -.8); b.rotation.set(Math.PI / 2, 0, 0); } this.charm = new THREE.Group(); this.charm.position.set(-.42, 1.5, -1.3); const st = new THREE.Mesh(new THREE.CylinderGeometry(.004, .004, .26, 6), F); st.position.y = -.13; const pd = buildFoe(); pd.root.scale.setScalar(.16); pd.root.position.y = -.34; pd.plate.visible = false; Object.values(pd.acc).forEach(a => a.visible = false); pd.cool.visible = false; this.charm.add(st, pd.root); g.add(this.charm); g.visible = false; this.model.add(g);
  }
  private charm!: THREE.Group;
  private plate(name: string, avatar: number) {
    const key = name + avatar; if (this.plates.has(key)) return this.plates.get(key)!; const c = document.createElement('canvas'); c.width = 384; c.height = 96; const x = c.getContext('2d')!;
    x.fillStyle = 'rgba(28,21,48,.86)'; x.beginPath(); x.moveTo(40, 20); x.lineTo(378, 26); x.lineTo(364, 78); x.lineTo(34, 76); x.fill(); x.save(); x.beginPath(); x.moveTo(12, 8); x.lineTo(86, 14); x.lineTo(80, 88); x.lineTo(6, 82); x.closePath(); x.fillStyle = '#fff6e6'; x.fill(); x.clip(); x.drawImage(fanAvatar(avatar), 8, 10, 78, 78); x.restore();
    x.fillStyle = '#fff6e6'; x.font = '900 31px system-ui'; x.textBaseline = 'middle'; x.fillText(name, 100, 52, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; this.plates.set(key, t); return t;
  }
  private col(c: string) { let v = this.cols.get(c); if (!v) this.cols.set(c, v = new THREE.Color(c)); return v; }

  seatActor(o: THREE.Object3D) { o.position.set(0, 0, 0); o.rotation.set(0, Math.PI, 0); this.seat.add(o); }
  setRival(a: Actor | null, who: string | null) { if (this.rivalActor && this.rivalActor !== a) this.rival.remove(this.rivalActor.object); this.rivalActor = a; this.rivalWho = who; if (!a) return; a.object.position.set(0, 0, 0); a.object.rotation.set(0, 0, 0); a.object.visible = true; this.rival.add(a.object); a.current = ''; a.play('Idle_Loop', { fade: 0 }); a.settle(); studioLight(a.light, 0xb4acd8, 0xfff0e0, V3(-.4, .8, .7)); }
  resize(w: number, h: number) { this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.sparks.setViewport(h); }
  setLayer(l: number) { this.layer = l; this.shake = Math.max(this.shake, .3); this.bg.speed = 60; }
  bump(n = .3) { this.shake = Math.max(this.shake, n); }
  toggleView() { this.fp = !this.fp; }

  update(dt: number, run: StreamRun | null) {
    this.t += dt; const t = this.t; this.mangaK += (this.layer - this.mangaK) * Math.min(1, dt * 10); this.bg.speed += ((run?.boss ? 6 : 9) - this.bg.speed) * Math.min(1, dt * 2.2); this.bg.set(run ? run.scene : 0); this.bg.hideUnder = this.fpK < .01; this.bg.update(run?.paused ? dt * .35 : dt, t, this.mangaK);
    this.hull.leds.forEach((m, i) => m.color.setHSL((t * .12 + i * .09) % 1, this.layer ? 0 : .85, .64).multiplyScalar(1.25)); this.hull.flames.forEach(f => { f.uniforms.uT.value = t; }); this.hull.flameO.forEach((o, i) => { o.scale.set(1, .85 + .15 * Math.sin(t * 40 + i * 2) + (this.bg.speed - 9) * .012, 1); });
    this.shake = Math.max(0, this.shake - dt); this.shock.t = Math.min(1, this.shock.t + dt / .55);
    const act = run ? run.scene : 0; this.key.color.set([0xfff2e0, 0xffe0f0, 0xffdcb0, 0xfff0ea, 0xffd9b0, 0xffe2b8][act]); this.rimL.color.set([0x7fb0ff, 0x8a5cff, 0xff6a5a, 0xa890ff, 0x7f9cff, 0xffa06a][act]); this.key.position.copy(this.ship.position).add(V3(-3, 7, 4)); this.key.target.position.copy(this.ship.position); this.key.target.updateMatrixWorld();
    this.key.intensity = run && !this.fp ? 1.45 : 2.4; this.scene.environmentIntensity = run && !this.fp ? .62 : .85;
    if (run) { this.sync(dt, run); this.placeCamera(dt, run); _p3.copy(this.ship.position).project(this.camera); run.screen.x = _p3.x * .5 + .5; run.screen.y = .5 - _p3.y * .5; } else this.attract(); this.sparks.update(dt); this.shards.update(run?.paused ? 0 : dt); this.drawScreen(run);
  }
  private depth() { const on = this.fpK > .5; if (this.bullets.mat.depthTest === on) return; for (const l of [this.bullets, this.mine, this.icons]) l.mat.depthTest = on; this.shards.depth(on); }

  private sync(dt: number, r: StreamRun) {
    this.depth(); const t = this.t, tx = wx(r.px), tz = wz(r.py), k = Math.max(dt, 1e-3), vx = (r.px - this.lastX) / k, vy = (r.py - this.lastY) / k; this.lastX = r.px; this.lastY = r.py; const cl = THREE.MathUtils.clamp; this.roll += (cl(-vx / 760, -.42, .42) - this.roll) * Math.min(1, dt * 7); this.pitch += (cl(vy / 1500, -.16, .16) - this.pitch) * Math.min(1, dt * 7);
    this.ship.position.set(tx, Math.sin(t * 2) * .05, tz); this.ship.rotation.set(this.pitch * (1 - this.fpK), 0, this.roll); const blink = r.inv > 0 && Math.floor(t * 15) % 2 === 1; this.model.visible = !blink || this.fp; const sh = (this.shield.material as THREE.ShaderMaterial).uniforms; sh.uT.value = t; const sa = r.shieldT > 0 ? 1.1 : r.shield > 0 ? .42 : 0; sh.uA.value += (sa - sh.uA.value) * Math.min(1, dt * 8); this.shield.visible = sh.uA.value > .01 && !this.fp;
    const fo = !this.fp && (r.focus || r.inv > 0) ? 1 : 0; this.focusK += (fo - this.focusK) * Math.min(1, dt * 12); this.focus.visible = this.focusK > .01; this.focus.position.set(tx, .42, tz); this.focus.scale.setScalar(3.1 * (1.5 - .5 * this.focusK)); const fu = this.focus.material.uniforms; fu.uT.value = t; fu.uA.value = this.focusK * .85; fu.uC.value.set(0xff9ec8);
    this.dot.begin(); if (!this.fp) this.dot.add(tx, .42, tz, 0, C_HIT, CELL.dot, .105 + this.focusK * .025, .105 + this.focusK * .025, 9, 0); this.dot.end();
    // 敌弹
    const B = this.bullets, blinkBack = Math.floor(t * 14) % 2 === 0; B.begin(); B.mat.uniforms.uHalo.value = .4 / (1 + r.bullets.length / 420);
    for (const b of r.bullets) {
      const ghost = b.ghost > 0 ? (b.ghost < .6 && blinkBack ? .35 : 1) : 0, x = wx(b.x), z = wz(b.y), c = this.col(b.color); let cell = CELL[(b.shape ?? (b.kind === 'big' ? 'big' : b.kind)) as Shape] ?? 0;
      if (b.kind === 'bar') { const up = b.h > b.w; B.add(x, .1, z, up ? Math.PI / 2 : 0, c, cell, (up ? b.h : b.w) / U / 2 + .02, (up ? b.w : b.h) / U / 2 + .02, b.t, ghost); continue; }
      const R = (b.r + 1.6) / U; let a = b.ang, l = R, w = R; switch (b.shape ?? b.kind) { case 'q': a = 0; break; case 'star': case 'cross': case 'plus': case 'clover': a = b.t * (b.ang > 1.57 ? 2.4 : -2.4); l = w = R * 1.24; break; case 'maple': a = Math.sin(b.t * 2 + b.x) * .8; l = w = R * 1.5; break; case 'note': case 'heart': case 'slice': a = Math.sin(b.t * 3 + b.x) * .25; l = w = R * 1.3; break; case 'scale': l = R * 1.5; w = R * .98; break; case 'petal': l = R * 1.35; w = R * 1.05; break; case 'ofuda': l = R * 1.6; w = R * 1.05; break; case 'claw': l = R * 1.8; w = R * 1.4; break; case 'drop': l = R * 1.45; w = R * 1.05; break; }
      B.add(x, .1, z, a, c, cell, l, w, b.t, ghost);
    }
    B.end();
    // 自己的子弹
    const M = this.mine; M.begin(); const mc = r.evolved ? C_GOLD : C_MINE; for (const s of r.myShots) M.add(wx(s.x), .12, wz(s.y), Math.atan2(s.vy, s.vx), s.homing ? C_GOLD : mc, s.homing ? CELL.star : CELL.dart, s.homing ? .2 : .34, s.homing ? .2 : .13); M.end();
    // 礼物、心、猫爪僚机
    const I = this.icons; I.begin(); for (const p of r.picks) { const i = p.kind === 'orange' ? 2 : p.kind === 'bomb' ? 3 : p.kind === 'heart' ? 1 : 0, s = p.kind === 'big' ? .78 : p.kind === 'heart' ? .17 : p.kind === 'gift' ? .27 : .46; I.add(wx(p.x), .4 + Math.sin(t * 4 + p.x) * .08, wz(p.y), p.kind === 'heart' ? 0 : Math.sin(t * 3 + p.x) * .25, i === 1 ? this.col('#ff8fb0') : i === 0 ? C_GOLD : C_WHITE, i, s, s); } for (const d of r.drones) I.add(wx(d.x), .5, wz(d.y), Math.sin(t * 5 + d.x) * .2, this.col('#ff9f5a'), 4, .46, .46); I.end();
    this.halos.begin(); this.syncFoes(r); this.syncBoss(dt, r);
    // 音波 / 音墙
    this.waves.begin(); for (const w of r.waves) { const m = this.waves.next(), u = m.material.uniforms, R = w.r / U; m.position.set(wx(w.x), .13, wz(w.y)); m.rotation.set(0, -(w.a + Math.PI / 2), 0); m.scale.set(R * 2, 1, R * 2); u.uArc.value = w.arc; u.uA.value = Math.max(0, 1 - w.t / w.life) * .9; u.uT.value = t; u.uC.value.copy(w.full ? C_GOLD : C_MINE); } this.waves.end();
    this.wall.visible = r.wallOn; if (r.wallOn) { const R = 62 / U * 2; this.wall.scale.set(R, 1, R); this.wall.position.set(tx, .2, tz); const u = this.wall.material.uniforms; u.uA.value = .9 + Math.sin(t * 20) * .1; u.uT.value = t; u.uC.value.copy(C_MINE); }
    // 激光
    this.lasers.begin(); for (const e of r.eBeams) { const live = e.t > e.warn && e.dur > 0, g = Math.min(1, Math.max(0, e.t - e.warn) * 7) * (live ? Math.min(1, (e.warn + e.dur - e.t) * 6 + .05) : 1), w = e.w / U; this.lasers.next().put(wx(e.x), .16, wz(e.y), e.a, Math.max(.02, w * g), live, t, live ? 1 : .55 + .35 * Math.sin(t * 22), C_ENEMY); if (live) { this.halos.add(wx(e.x), .2, wz(e.y), w * 4 + .8, 1, w * 4 + .8, FLARE); if (Math.random() < .4) this.sparks.burst(wx(e.x), .25, wz(e.y), hdr(0xff8fb0, 1.8, .3), 1, 4, .3, .09); } } this.lasers.end();
    this.beams.begin(); const nw = new Map<string, typeof r.beams[number]>(); for (const b of r.beams) { const q = b.w + '|' + b.a.toFixed(3), o = nw.get(q); if (!o || b.t < o.t) nw.set(q, b); }
    for (const b of nw.values()) { const w = b.w / U, a = Math.max(0, 1 - b.t / .35); this.beams.next().put(wx(b.x), .14, wz(b.y), b.a, w * .82, true, t, .62 * a, r.evolved ? C_GOLD : C_MINE); if (Math.random() < .2) this.sparks.burst(wx(b.x), .2, wz(b.y), hdr(0xbff0ff, 1.8, .4), 1, 4, .22, .07); } this.beams.end();
    // 冲击环
    this.puffs.begin(); for (const p of r.puffs) { const m = this.puffs.next(), q = p.t / .6; m.scale.setScalar(p.r / U * (.35 + 1.05 * (1 - (1 - q) ** 3))); m.position.set(wx(p.x), .05, wz(p.y)); const u = (m.material as THREE.ShaderMaterial).uniforms; u.uColor.value.set(p.color).multiplyScalar(1.25); u.uOpacity.value = Math.max(0, 1 - q) ** 1.4; u.uThick.value = p.r > 300 ? .05 : .13; if (!this.seenPuff.has(p)) { this.seenPuff.add(p); if (p.r < 300) { const c = this.col(p.color); this.sparks.burst(m.position.x, .3, m.position.z, hdr(p.color, 1.6, .3), Math.min(22, 6 + p.r / 9), 4 + p.r / 30, .5, .15); this.shards.burst(m.position.x, m.position.z, Math.min(26, 4 + Math.round(p.r / 9)), 3 + p.r / 26, [c, C_WHITE, C_GOLD], [CELL.shard, CELL.shard, CELL.star], .1 + p.r / 1500, .75); } } } this.puffs.end(); this.halos.end();
    if (this.model.visible && !r.paused) for (const s of [-1, 1]) { const e = this.ship.localToWorld(_p3.set(s * .46 * SHIP_S, -.1, 2.6 * SHIP_S)); this.sparks.emit(e.x + (Math.random() - .5) * .1, e.y, e.z, (Math.random() - .5) * .5, .2, 7 + Math.random() * 4, this.layer ? TRAILM : TRAIL, .34, .2, .5); }
    for (const e of r.vfx) { const x = wx(e.x), z = wz(e.y); if (e.kind === 'warp' || e.kind === 'bomb' || e.kind === 'break') { _p3.set(x, .2, z).project(this.camera); Object.assign(this.shock, { t: 0, x: _p3.x * .5 + .5, y: _p3.y * .5 + .5, k: e.kind === 'warp' ? 1 : 1.4 }); }
      if (e.kind === 'break' || e.kind === 'bomb') { this.sparks.burst(x, .5, z, hdr(0xffd25a, 1.9, .3), 60, 12, .8, .22); this.shards.burst(x, z, 90, 13, [C_GOLD, this.col('#ff4f86'), this.col('#4f7cff'), C_WHITE], [CELL.shard, CELL.star, CELL.shard, CELL.paw], .26, 1.3); } if (e.kind === 'hurt') { this.sparks.burst(x, .5, z, hdr(0xff5a7a, 1.9, .2), 30, 8, .5, .18); this.shards.burst(x, z, 24, 7, [C_HIT, C_WHITE], [CELL.shard], .2, .7); } if (e.kind === 'hitstop') this.sparks.burst(x, .5, z, hdr(0x9fe8ff, 1.9, .4), 24, 7, .5, .15); }
    r.vfx.length = 0;
  }
  private syncFoes(r: StreamRun) {
    const t = this.t, live = new Set<object>(); this.foes.begin();
    for (const f of r.foes) { const g = this.foes.next(), q = g.userData.f as Foe3; live.add(f); g.position.set(wx(f.x), .35 + Math.sin(t * 2.4 + f.fan) * .08, wz(f.y)); const hit = f.hitT > 0; q.body.scale.setScalar(hit ? 1.14 : 1); q.body.position.x = f.type === 'dash' && f.state === 1 ? Math.sin(t * 60) * .09 : 0; q.body.rotation.set(f.type === 'dash' && f.state === 2 ? .5 : 0, Math.sin(t * 1.3 + f.fan) * .3, Math.sin(t * 2.6 + f.fan) * .12); q.rim.color.set(foeCol(f.type)).multiplyScalar(hit ? 2.4 : 1.35); q.plain.visible = f.type !== 'sniper'; q.cool.visible = f.type === 'sniper'; for (const k in q.acc) q.acc[k].visible = k === f.type;
      const id = KIMO_FANS[f.fan % KIMO_FANS.length].id, tex = this.plate(id, f.fan); if (q.plate.material.map !== tex) { q.plate.material.map = tex; q.plate.material.needsUpdate = true; } if (hit) this.halos.add(g.position.x, .5, g.position.z, 2.4, 1, 2.4, _flash.setScalar(f.hitT * 8)); const ph = this.prevHit.get(f) ?? 0; if (f.hitT > ph + .02) this.sparks.burst(g.position.x, .5, g.position.z, SPARK, 3, 5, .3, .11); this.prevHit.set(f, f.hitT); }
    this.foes.end(); this.seenFoe = live;
  }
  private syncBoss(dt: number, r: StreamRun) {
    const b = r.boss, t = this.t, who = b?.def.who && b.def.who === this.rivalWho && this.rivalActor ? b.def.who : null; this.kimo.root.visible = !!b && b.def.kimo; this.rival.visible = !!b && !!who; const look = b?.def.look; if (look && !this.looks[look]) { const m = this.looks[look] = buildMascot(look); this.scene.add(m.root); } for (const k in this.looks) this.looks[k as Look]!.root.visible = k === look; this.fan.root.visible = !!b && !b.def.kimo && !who && !look; const key = b && !b.entering && b.timer < 900 ? b.def.name + b.ci : '';
    const th = THEME[b?.def.who ?? b?.def.look ?? (b?.def.kimo ? 'kimo' : 'fan')] ?? THEME.fan; if (key !== this.cardKey) { this.cardKey = key; this.bg.card(key ? { ...th, x: wx(b!.x), z: wz(b!.y) } : null); if (key && who) { this.rivalActor!.play(['Wave', 'Cheer', 'Interact', 'Cheer'][b!.ci % 4] as any, { fade: .15 }); this.rivalT = 1.9; } }
    const su = this.sigil.material.uniforms; su.uA.value += ((b && !b.entering ? 1 : 0) - su.uA.value) * Math.min(1, dt * 5); this.sigil.visible = su.uA.value > .01; su.uT.value = t; if (!b) return;
    const flash = b.hitT > 0, target = V3(wx(b.x), .3 + Math.sin(t * 1.5) * .22, wz(b.y)); if (this.bossV.distanceTo(target) > 14 || b.entering && b.y < -100) this.bossV.copy(target); this.bossV.lerp(target, Math.min(1, dt * 8)); const P = this.bossV; this.sigil.position.set(P.x, -.25, P.z); su.uC.value.set(th.c); su.uD.value.set(b.def.elite ? 0xffd25a : 0xff5a86); su.uN.value = th.n; su.uHp.value = Math.max(0, b.hp / b.max); su.uTm.value = Math.max(0, Math.min(1, b.timer / (b.def.cards[Math.min(b.ci, b.def.cards.length - 1)].time * (b.def.cards[Math.min(b.ci, b.def.cards.length - 1)].survive ? 1 : 1.5))));
    if (flash) this.halos.add(P.x, 1, P.z, 5, 1, 5, _flash.setScalar(.28));
    if (look) { const q = this.looks[look]!, k = q.root, sq = Math.sin(t * 3) * .03; k.position.set(P.x, P.y + 1.35, P.z - .5); k.rotation.set(-.42 + .34 * this.fpK, Math.sin(t * .8) * .26, Math.sin(t * 1.9) * .06); k.scale.setScalar((b.def.elite ? .7 : .86) * (flash ? 1.04 : 1)); q.head.rotation.set(-.12 + Math.sin(t * 1.6) * .05, Math.sin(t * 1.1) * .14, Math.sin(t * 1.3) * .07); q.head.scale.set(1 - sq * .7, 1 + sq, 1 - sq * .7); }
    else if (b.def.kimo) { const q = this.kimo, k = q.root; k.position.set(P.x, P.y + 1.5, P.z - .9); k.rotation.set(-.42 + .34 * this.fpK, Math.sin(t * .8) * .22, Math.sin(t * 2) * .05); k.scale.setScalar(.98 * (flash ? 1.03 : 1)); const sp = b.slam > 0 ? 1 - b.slam / .7 : 1, sl = sp < 1 ? Math.sin(sp * Math.PI * 3) * Math.exp(-sp * 2.2) * 1.35 : 0; q.brows.visible = b.ci >= 2; q.head.rotation.set(-.14 + Math.sin(t * 1.7) * .05, Math.sin(t * 1.1) * .16, Math.sin(t * 1.4) * .08); const sq = Math.sin(t * 3.4) * .025 - sl * .42; k.position.y += Math.max(0, -sl) * 1.6; q.head.scale.set(1 - sq * .75, 1 + sq, 1 - sq * .75); }
    else if (who) { const a = this.rivalActor!; this.rival.position.set(P.x, P.y + .25, P.z + 1.3 * (1 - this.fpK)); const vx = wx(b.tx) - P.x; this.rival.rotation.set(-.86 + .74 * this.fpK, Math.max(-.5, Math.min(.5, vx * .12)), Math.max(-.14, Math.min(.14, -vx * .04))); if (this.rivalT > 0 && (this.rivalT -= dt) <= 0) a.play('Idle_Loop', { fade: .35 }); }
    else { const q = this.fan, g = q.root; g.position.set(P.x, P.y + .7, P.z - .1); g.scale.setScalar((b.def.elite ? .8 : 1) * (flash ? 1.05 : 1)); g.rotation.set(-.34 + .28 * this.fpK, Math.sin(t * .9) * .3, Math.sin(t * 2.2) * .07); const gr = b.def.gear as Gear | undefined, cool = gr === 'glasses'; q.plain.visible = !cool; q.cool.visible = cool; if (gr && !cool && !this.gears[gr]) q.head.add(this.gears[gr] = buildGear(gr, makeCrown)); for (const k in this.gears) this.gears[k as Gear]!.visible = k === gr; q.badge.visible = b.def.elite && !gr; const c = FAN_COL[(b.def.fan + 6) % 6]; q.cape.color.set(c); q.rim.color.set(c).multiplyScalar(1.5); q.head.rotation.set(-.42, Math.sin(t * 1.2) * .2, Math.sin(t * 1.9) * .1); }
  }
  /** 标题界面：没在打的时候，镜头绕着船慢慢转 */
  private attract() {
    const t = this.t; this.ship.position.set(0, Math.sin(t * 1.5) * .12, 0); this.ship.rotation.set(Math.sin(t * .9) * .03, 0, Math.sin(t * .7) * .07); this.kimo.root.visible = this.fan.root.visible = this.rival.visible = false; for (const k in this.looks) this.looks[k as Look]!.root.visible = false; this.sigil.visible = this.focus.visible = this.shield.visible = this.wall.visible = false; this.model.visible = true; if (this.cardKey) { this.cardKey = ''; this.bg.card(null); } this.sigil.material.uniforms.uA.value = 0;
    for (const p of [this.foes, this.lasers, this.beams, this.waves, this.puffs]) { p.begin(); p.end(); } for (const l of [this.bullets, this.mine, this.icons, this.dot]) { l.begin(); l.end(); } this.halos.begin(); this.halos.end();
    const a = -1.02 + Math.sin(t * .16) * .3, d = this.camera.aspect > 1 ? 6.1 : 9; this.camera.up.set(0, 1, 0); this.camera.position.set(Math.sin(a) * -d, 2.15 + Math.sin(t * .22) * .3, -Math.cos(a) * d); const off = this.camera.aspect > 1 ? .75 : 0; this.camera.lookAt(0, 1.12, 0); this.camera.translateX(off); if (Math.abs(this.camera.fov - 40) > .01) { this.camera.fov = 40; this.camera.updateProjectionMatrix(); } this.cockpitOnly.visible = false; this.seat.visible = true; this.fpK = 0;
    for (const s of [-1, 1]) { const e = this.ship.localToWorld(_p3.set(s * .46 * SHIP_S, -.1, 2.6 * SHIP_S)); this.sparks.emit(e.x, e.y, e.z, (Math.random() - .5) * .5, .1, 5 + Math.random() * 4, TRAIL, .4, .14, .5); }
  }
  private camPos = V3(0, 14, 11); private camLook = V3(0, 0, -1);
  private placeCamera(dt: number, r: StreamRun) {
    this.fpK += ((this.fp ? 1 : 0) - this.fpK) * Math.min(1, dt * 6); this.cockpitOnly.visible = this.fpK > .5; this.seat.visible = this.fpK < .5; const s = this.ship.position, pt = this.camera.aspect < 1 ? 1.5 : 1;
    const tp = V3(s.x * .28, 20.6 * pt, 12.4 * pt + s.z * .2), tl = V3(s.x * .32, 0, -.75 + s.z * .22), eye = this.ship.localToWorld(V3(0, 1.32 * SHIP_S, .7 * SHIP_S)), fl = eye.clone().add(V3(0, -.9, -6)); this.camPos.lerpVectors(tp, eye, this.fpK); this.camLook.lerpVectors(tl, fl, this.fpK); this.camera.position.copy(this.camPos);
    if (this.shake > 0) this.camera.position.add(V3(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(this.shake * (this.fp ? .05 : .22))); this.camera.up.set(0, 1, 0); this.camera.lookAt(this.camLook); if (this.fpK > .01) this.camera.rotateZ(this.roll * this.fpK); const fov = 46 + this.fpK * 26; if (Math.abs(this.camera.fov - fov) > .01) { this.camera.fov = fov; this.camera.updateProjectionMatrix(); } this.charm.rotation.z = Math.sin(this.t * 2.2) * .22 - this.roll * 1.6; void r;
  }
  private lastDraw = -1;
  /** 笔记本屏幕：观众数、血、雷达 */
  private drawScreen(r: StreamRun | null) {
    if (this.t - this.lastDraw < .12) return; this.lastDraw = this.t; const c = this.screenCv.getContext('2d')!, w = 512, h = 320, g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, this.layer ? '#222' : '#1c1f58'); g.addColorStop(1, this.layer ? '#777' : '#4f7cff'); c.fillStyle = g; c.fillRect(0, 0, w, h); const v = r ? r.viewers : 7, hp = r ? r.hp : 3, mx = r ? Math.max(r.maxHp, r.hp) : 3;
    c.fillStyle = '#ff3d5a'; c.beginPath(); c.moveTo(0, 0); c.lineTo(250, 0); c.lineTo(222, 66); c.lineTo(0, 66); c.fill(); c.fillStyle = Math.sin(this.t * 6) > 0 ? '#fff' : '#ffb0bc'; c.beginPath(); c.arc(32, 33, 12, 0, 7); c.fill(); c.font = '900 46px system-ui'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText(String(Math.round(v)), 58, 36); for (let i = 0; i < mx; i++) { c.fillStyle = i < hp ? '#ff5a7a' : 'rgba(255,255,255,.22)'; const x = 40 + i * 48, y = 118; c.beginPath(); c.moveTo(x, y + 16); c.bezierCurveTo(x - 30, y - 4, x - 12, y - 26, x, y - 8); c.bezierCurveTo(x + 12, y - 26, x + 30, y - 4, x, y + 16); c.fill(); }
    c.save(); c.translate(384, 196); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 2; for (const q of [100, 66, 33]) { c.beginPath(); c.arc(0, 0, q, 0, 7); c.stroke(); } c.rotate(this.t * 3); const sw = c.createLinearGradient(0, 0, 0, 100); sw.addColorStop(0, 'rgba(120,255,200,.5)'); sw.addColorStop(1, 'rgba(120,255,200,0)'); c.fillStyle = sw; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 100, 0, .8); c.fill(); c.restore(); if (r) { c.fillStyle = this.layer ? '#fff' : '#ffb3c4'; for (const b of r.bullets) { if (b.ghost > 0) continue; const dx = (b.x - r.px) / 4, dy = (b.y - r.py) / 4; if (dx * dx + dy * dy < 9800) c.fillRect(384 + dx - 2, 196 + dy - 2, 4, 4); } c.fillStyle = '#6fe0a0'; c.fillRect(380, 192, 8, 8); } this.screenTex.needsUpdate = true;
  }
  dispose() { this.screenTex.dispose(); this.bg.dispose(); }
}
