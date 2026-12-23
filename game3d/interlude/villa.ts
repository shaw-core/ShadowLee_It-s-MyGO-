// ============================================================
// 间章 · 三层尖顶别墅（带阁楼）——「直播救火」
//
// 豆沙在一楼厕所开播（厕所女王）。坐上王座，节奏轨道出现，打礼物涨热度。
// 播着播着，别墅里到处出状况：锅溢了、闹钟响了、窗被吹开、网线松了、卷纸用完、
// 阁楼的熊猫掉下窗台、小室想吃橘子……图标会穿过楼板告诉你在哪层。
// 站起来就去处理，处理完赶回王座；没人在镜头前热度会掉，状况拖久了也会掉。
// 进度环走满一圈下播，观众峰值决定星星。
// 下播以后去阁楼，和小室坐在窗边拍一张合照。
//
// 整段没有字：提示是图标，只有「查看」物品时有一两句说明。
// ============================================================
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Actor, loadDousha, loadShitsu, toonify } from './cast';
import { pandaDoll } from './doushaAcc';
import {
  toon, box, canvasTex, rnd, ease, woodFloor, wallpaper, tiles, siding, roofTiles, grass, skyTex,
  makeBox, makeClock, makeTangerines, makePiano, makeScissors, makeToiletStudio, makeLedStrip, makeCrown, makeHeadphones,
} from './props';
import { iconSprite, iconURL, keycap, IconKind } from './icons';
import { RhythmLane, ensureStyles, CROWN_SVG } from './stream';
import { CardGame } from './cards';
import { synthTone, synthNoise, sfx } from '../../core/audio';

const BASE = import.meta.env.BASE_URL + 'interlude/';
const FH = 2.8, SLAB = 0.18, HW = 6, HD = 4.5;
const ST = { x: 3.6, z: -2.0, r0: 0.3, r1: 1.4, turns: 3 };
const LY = (l: number) => l * FH;
const V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const STREAM_LEN = 150;

export interface VillaHooks { progress(p: number): void; photo(url: string): void; exit(): void; }

interface Flat { x0: number; x1: number; z0: number; z1: number; y: number; stairHole?: boolean; }
interface Obs { x0: number; x1: number; z0: number; z1: number; y: number; }
interface Inter { pos: THREE.Vector3; r: number; icon: IconKind; ok: () => boolean; act: () => void; }
interface Inc {
  id: string; icon: IconKind; level: number; where: THREE.Vector3;
  active: boolean; t: number; sprite: THREE.Sprite; card?: HTMLDivElement;
  start: () => void; stop: () => void; tick?: (dt: number) => void;
}
type Carry = 'roll' | 'panda' | 'orange';

export class Villa {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(52, 1, 0.05, 140);
  composer!: EffectComposer;
  private sun!: THREE.DirectionalLight;
  private lights: THREE.PointLight[] = [];
  private raf = 0; private last = 0;
  private keys = new Set<string>();
  private dousha!: Actor; private shitsu!: Actor;
  private camYaw = 0.5; private camPitch = 0.5; private camDist = 4.6;
  private camOverride: { pos: THREE.Vector3; look: THREE.Vector3 } | null = null;
  private lv: THREE.Group[] = [0, 1, 2, 3].map(() => new THREE.Group());
  private roof = new THREE.Group();
  private occluders: { obj: THREE.Object3D; l: number }[] = [];
  private flats: Flat[] = [];
  private obstacles: Obs[] = [];
  private inters: Inter[] = [];
  private tweens: { t: number; dur: number; fn: (k: number) => void; end?: () => void }[] = [];
  private busy = 0; private goal: THREE.Vector3 | null = null;
  private shownLevel = -1;
  private carry: { kind: Carry; obj: THREE.Object3D } | null = null;

  // 直播
  private lane!: RhythmLane;
  private streamOn = false; private streamT = 0; private streamDone = false;
  private seated = false;
  private hype = 50; private viewers = 7; private peak = 7;
  private incs: Inc[] = []; private nextInc = 12;
  private studio!: THREE.Group; private crownOnHead!: THREE.Object3D; private phonesOnHead!: THREE.Object3D;
  private toiletLight!: THREE.PointLight; private leds: THREE.Mesh[] = [];
  private stars = 0;
  private phase: 'play' | 'after' | 'sit' | 'photo' | 'done' = 'play';
  private seats = { d: V3(-3.5, LY(3), 0.38), s: V3(-3.5, LY(3), -0.38) };
  private shitsuSpot = 0;
  private hintT = 0; private glowDots: THREE.Mesh[] = [];
  private atticHint!: THREE.Sprite; private thronHint!: THREE.Sprite;
  private examined = new Set<string>();

  // HUD
  private hud!: HTMLDivElement; private promptEl!: HTMLDivElement; private cardEl!: HTMLDivElement;
  private liveEl!: HTMLDivElement; private viewersEl!: HTMLSpanElement; private hypeBar!: HTMLDivElement; private clockHand!: HTMLDivElement;
  private incCol!: HTMLDivElement; private bubbleEl!: HTMLImageElement; private carryEl!: HTMLImageElement;
  private finder!: HTMLDivElement; private flashEl!: HTMLDivElement; private helpEl!: HTMLDivElement;
  private cardTimer = 0; private bubbleTimer = 0;
  private unbind = () => {};

  constructor(private host: HTMLElement, private hooks: VillaHooks) {
    (window as any).__villa = this;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NeutralToneMapping; this.renderer.toneMappingExposure = 1.0;
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFShadowMap;
    host.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.cssText = 'width:100%;height:100%;display:block;touch-action:none';
  }

  async load() {
    this.hooks.progress(0.05);
    for (const g of this.lv) this.scene.add(g);
    this.scene.add(this.roof);
    this.buildWorld();
    this.buildHouse();
    this.hooks.progress(0.2);
    await this.furnish();
    this.hooks.progress(0.4);
    const [d, s] = await Promise.all([loadDousha(), loadShitsu()]);
    this.dousha = d; this.shitsu = s;
    this.hooks.progress(0.9);
    d.object.position.set(0.3, 0, 3.3); d.object.rotation.y = Math.PI;
    this.scene.add(d.object, s.object);
    this.placeShitsu(0);
    d.settle();
    this.setupCrown();
    this.buildIncidents();
    this.buildHud();
    this.setupPost();
    this.bindInput();
    this.resize();
    this.updateLevel(true);
    this.hooks.progress(1);
  }

  // ======================================================== 世界
  private buildWorld() {
    this.scene.background = new THREE.Color(0x4a5a8f);
    this.scene.fog = new THREE.Fog(0x8c7fa6, 30, 110);
    const g = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), toon(0xffffff, grass()));
    g.rotation.x = -Math.PI / 2; g.position.y = -0.2; g.receiveShadow = true; this.scene.add(g);
    // 天：圆筒贴夕阳 + 远处的小城
    const sky = new THREE.Mesh(new THREE.CylinderGeometry(80, 80, 60, 48, 1, true), new THREE.MeshBasicMaterial({ map: skyTex(), side: THREE.BackSide, toneMapped: false, fog: false }));
    (sky.material as THREE.MeshBasicMaterial).map!.wrapS = THREE.RepeatWrapping; (sky.material as THREE.MeshBasicMaterial).map!.repeat.x = 2;
    sky.position.y = 22; this.scene.add(sky);
    // 邻居家的房子和树（只是剪影级别）
    const house = (x: number, z: number, w: number, d: number, h: number, c: number) => {
      const b = box(w, h, d, c, x, h / 2 - 0.2, z); this.scene.add(b);
      const r = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.75, h * 0.5, 4), toon(0x6a4a5a)); r.position.set(x, h - 0.2 + h * 0.25, z); r.rotation.y = Math.PI / 4; this.scene.add(r);
    };
    house(-20, -14, 8, 7, 6, 0xe8d6c0); house(18, -16, 7, 8, 8, 0xd8e0e8); house(-22, 12, 7, 7, 5, 0xf0e0d0); house(22, 14, 9, 7, 6, 0xe0d0e0); house(0, -26, 10, 8, 9, 0xe8e0d0);
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2 + rnd() * 0.2, r = 11 + rnd() * 5;
      const x = Math.cos(a) * r * 1.2, z = Math.sin(a) * r;
      const t = new THREE.Group();
      t.add(box(0.3, 1.6, 0.3, 0x7a5a40, 0, 0.6, 0));
      const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(1.2 + rnd() * 0.5, 0), toon(rnd() < 0.5 ? 0x6e9c5a : 0x86ad66)); leaf.position.y = 2.2; leaf.castShadow = true; t.add(leaf);
      t.position.set(x, -0.2, z); this.scene.add(t);
    }
    // 光
    this.scene.add(new THREE.HemisphereLight(0xffeedd, 0x6a5a62, 1.25));
    const sun = new THREE.DirectionalLight(0xffc596, 2.4);
    sun.position.set(-16, 9, 4); sun.target.position.set(0, 3, 0);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
    Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -6, near: 1, far: 40 });
    sun.shadow.camera.layers.enable(1); // 藏起来的楼层（layer 1）还要投影，窗口才有光斑
    this.scene.add(sun, sun.target); this.sun = sun;
    for (let i = 0; i < 4; i++) { const p = new THREE.PointLight(0xffe0bc, 1.3, 8, 1.4); this.lights.push(p); this.scene.add(p); }
  }

  // ======================================================== 房子
  private mIn: THREE.Material[] = [];
  private buildHouse() {
    const wp = (base: string, dot: string) => { const t = wallpaper(base, dot); t.repeat.set(0.5, 0.5); return t; };
    this.mIn = [toon(0xffffff, wp('#f3e9da', 'rgba(200,170,140,0.2)')), toon(0xffffff, wp('#e8f1e6', 'rgba(120,160,130,0.2)')),
      toon(0xffffff, wp('#e6ecf6', 'rgba(120,140,190,0.2)')), toon(0xffffff, woodFloor([0.4, 0.4], [10, 0, -10]))];
    const mOut = toon(0xffffff, siding([0.5, 0.5]));
    const mTile = toon(0xffffff, tiles([0.6, 0.6]));
    const floorTex = [woodFloor([0.35, 0.35]), woodFloor([0.35, 0.35], [-10, 5, 10]), woodFloor([0.35, 0.35], [15, 5, -5]), woodFloor([0.4, 0.4], [20, 0, -20])];
    const edge = toon(0xd8c8b0);

    // ---- 楼板 ----
    for (let l = 0; l < 4; l++) {
      const shape = new THREE.Shape(); shape.moveTo(-HW, -HD); shape.lineTo(HW, -HD); shape.lineTo(HW, HD); shape.lineTo(-HW, HD); shape.closePath();
      if (l > 0) { const h = new THREE.Path(); h.absarc(ST.x, -ST.z, ST.r1 + 0.02, 0, Math.PI * 2, true); shape.holes.push(h); }
      const geo = new THREE.ExtrudeGeometry(shape, { depth: SLAB, bevelEnabled: false, curveSegments: 40 });
      const m = new THREE.Mesh(geo, [toon(0xffffff, floorTex[l]), edge]);
      m.rotation.x = -Math.PI / 2; m.position.y = LY(l) - SLAB; m.receiveShadow = true; m.castShadow = true;
      this.lv[l].add(m);
      // 厕所铺瓷砖
      if (l === 0) { const t = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.5), mTile); t.rotation.x = -Math.PI / 2; t.position.set(-4.7, 0.004, -3.25); t.receiveShadow = true; this.lv[0].add(t); }
      this.flats.push({ x0: -HW, x1: HW, z0: l === 3 ? -2.75 : -HD, z1: l === 3 ? 2.75 : HD, y: LY(l), stairHole: true });
      // 外墙腰线
      if (l > 0) for (const [w, d, x, z] of [[12.3, 0.1, 0, HD + 0.08], [12.3, 0.1, 0, -HD - 0.08], [0.1, 9.3, HW + 0.08, 0], [0.1, 9.3, -HW - 0.08, 0]] as const)
        this.lv[l - 1].add(box(w, 0.22, d, 0xfaf6ee, x, LY(l) - 0.05, z));
    }

    // ---- 外墙 ----
    const W = (l: number, a: [number, number], b: [number, number], o: WallOpt = {}) => this.wall(l, a, b, { ...o, out: mOut });
    // 一楼：前门、窗
    const front = W(0, [-HW, HD], [HW, HD], { doors: [[5.4, 6.6]], wins: [[1.4, 3.4, 0.9, 2.1], [8.6, 10.6, 0.9, 2.1]] });
    W(0, [-HW, -HD], [HW, -HD], { wins: [[0.9, 1.6, 1.6, 2.1], [4.6, 6.2, 1.0, 2.1], [9.6, 11.0, 1.0, 2.1]] });
    W(0, [-HW, -HD], [-HW, HD], { wins: [[7.2, 8.7, 0.9, 2.1]] });
    W(0, [HW, -HD], [HW, HD], { wins: [[5.6, 7.6, 1.0, 2.1]] });
    // 二楼
    W(1, [-HW, HD], [HW, HD], { wins: [[1.4, 3.4, 0.9, 2.1], [8.0, 10.0, 0.9, 2.1]] });
    W(1, [-HW, -HD], [HW, -HD], { wins: [[1.4, 3.0, 1.0, 2.1]] });
    W(1, [-HW, -HD], [-HW, HD], { wins: [[1.2, 3.2, 0.9, 2.1], [5.9, 7.5, 0.6, 2.3]] });
    const hallWin = W(1, [HW, -HD], [HW, HD], { wins: [[5.5, 7.5, 0.9, 2.1]] });
    // 三楼
    W(2, [-HW, HD], [HW, HD], { wins: [[2.0, 4.0, 0.9, 2.1], [10.0, 11.4, 1.0, 2.0]] });
    W(2, [-HW, -HD], [HW, -HD], { wins: [[1.0, 3.0, 1.0, 2.1], [5.0, 7.0, 1.0, 2.1]] });
    W(2, [-HW, -HD], [-HW, HD], { wins: [[3.5, 5.5, 0.8, 2.2]] });
    W(2, [HW, -HD], [HW, HD], { wins: [[6.6, 8.0, 1.0, 2.0]] });

    // ---- 内墙 ----
    // 前门挂在前墙上：前墙被镜头隐藏时一起隐藏
    front.attach(this.doorLeaf(0, -0.6, HD - 0.02, 0, 1.2, 0, 0x9a6a46));
    const I = (l: number, a: [number, number], b: [number, number], o: WallOpt = {}) => this.wall(l, a, b, o);
    I(0, [-3.4, -HD], [-3.4, -2.0], { doors: [[0.95, 1.75]], mat: mTile }); // 厕所
    I(0, [-HW, -2.0], [-3.4, -2.0], { mat: mTile });
    I(1, [-1.0, -HD], [-1.0, HD], { doors: [[1.8, 2.7], [6.3, 7.2]] });
    I(1, [-HW, 0], [-1.0, 0]);
    I(2, [2.4, 1.5], [2.4, HD], { doors: [[1.1, 1.9]] }); // 储物间
    I(2, [2.4, 1.5], [HW, 1.5]);
    // 厕所门（开着一半）
    this.doorLeaf(0, -3.4, -3.55, Math.PI / 2, 0.8, -1.2);
    this.hallWindow = hallWin;

    // ---- 阁楼 ----
    const LA = LY(3), ridge = 3.6, knee = 0.5;
    const gable = (x: number) => {
      const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(2 * HD, 0); s.lineTo(2 * HD, knee); s.lineTo(HD, ridge); s.lineTo(0, knee); s.closePath();
      const h = new THREE.Path(); h.absarc(HD, 1.55, 0.6, 0, Math.PI * 2, true); s.holes.push(h);
      const g = new THREE.Group(); g.position.set(x, LA, -HD); g.rotation.y = -Math.PI / 2;
      const inward = x < 0 ? -1 : 1;
      for (const [mat, z0, d] of [[this.mIn[3], inward > 0 ? 0 : -0.06, 0.06], [mOut, inward > 0 ? -0.1 : 0, 0.1]] as const) {
        const geo = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 32 }); geo.translate(0, 0, z0);
        const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; g.add(m);
      }
      // 圆窗框 + 玻璃
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.06, 8, 40), toon(0xfaf6ee)); ring.position.set(HD, 1.55, 0); g.add(ring);
      const bar1 = box(1.2, 0.04, 0.04, 0xfaf6ee, HD, 1.55, 0); const bar2 = box(0.04, 1.2, 0.04, 0xfaf6ee, HD, 1.55, 0); g.add(bar1, bar2);
      const glass = new THREE.Mesh(new THREE.CircleGeometry(0.6, 32), new THREE.MeshBasicMaterial({ color: 0xffe9c8, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide })); glass.position.set(HD, 1.55, 0); g.add(glass);
      const sill = box(1.0, 0.05, 0.3, 0xe9dccb, HD, 0.93, inward * 0.12); g.add(sill);
      this.lv[3].add(g); this.occluders.push({ obj: g, l: 3 });
      this.obstacles.push({ x0: x - 0.15, x1: x + 0.15, z0: -HD, z1: HD, y: LA });
    };
    gable(-HW); gable(HW);
    // 屋顶两坡（外面瓦，里面木板）
    const tiles2 = toon(0xffffff, roofTiles([3, 1.4])), under = toon(0xffffff, woodFloor([0.5, 0.5], [25, 5, -15])), redge = toon(0x3c4a70);
    for (const s of [-1, 1]) {
      const run = HD + 0.55, drop = 0.55 * (ridge - knee) / HD, rise = ridge - knee + drop;
      const len = Math.hypot(run, rise) + 0.1, ang = Math.atan2(rise, run);
      const r = new THREE.Mesh(new THREE.BoxGeometry(2 * HW + 0.8, 0.14, len), [redge, redge, tiles2, under, redge, redge]);
      r.position.set(0, LA + knee - drop + rise / 2 + 0.07, s * run / 2); r.rotation.x = s * ang; r.castShadow = r.receiveShadow = true;
      const g = new THREE.Group(); g.add(r); this.roof.add(g); this.occluders.push({ obj: g, l: 4 });
    }
    const ch = box(0.6, 1.6, 0.6, 0xa8604a, -3.2, LA + 3.2, 1.6); this.roof.add(ch);
    // 阁楼矮墙（屋顶太低的地方走不过去）
    for (const s of [-1, 1]) {
      const kw = box(2 * HW, 1.35, 0.08, 0xc9a27a, 0, LA + 0.675, s * 2.85); this.lv[3].add(kw);
      this.obstacles.push({ x0: -HW, x1: HW, z0: s * 2.85 - 0.1, z1: s * 2.85 + 0.1, y: LA });
    }

    // ---- 螺旋楼梯 ----
    const per = 18, n = per * ST.turns;
    const stepMat = toon(0xc9a27a), poleMat = toon(0xf4efe6), railMat = toon(0x6a4a3a);
    for (let i = 0; i < n; i++) {
      const th0 = (i / per) * Math.PI * 2, top = ((i + 0.5) / per) * FH + 0.03;
      const geo = new THREE.CylinderGeometry(ST.r1, ST.r1, 0.07, 6, 1, false, th0, Math.PI * 2 / per);
      const m = new THREE.Mesh(geo, stepMat); m.position.set(ST.x, top - 0.035, ST.z); m.castShadow = m.receiveShadow = true;
      // 外沿栏杆柱
      const a = th0 + Math.PI / per;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 6), railMat); post.position.set(ST.x + Math.sin(a) * (ST.r1 - 0.05), top + 0.45, ST.z + Math.cos(a) * (ST.r1 - 0.05));
      const l = Math.min(3, Math.floor((top - 0.1) / FH));
      this.lv[l].add(m, post);
    }
    // 外沿扶手（每层一圈螺旋）
    for (let t = 0; t < ST.turns; t++) {
      const pts = Array.from({ length: 37 }, (_, i) => { const th = i / 36 * Math.PI * 2; return V3(ST.x + Math.sin(th) * (ST.r1 - 0.05), (t + i / 36) * FH + 0.95, ST.z + Math.cos(th) * (ST.r1 - 0.05)); });
      const rail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 72, 0.025, 6), railMat); this.lv[t].add(rail);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(ST.r0 - 0.05, ST.r0 - 0.05, FH, 16), poleMat); pole.position.set(ST.x, LY(t) + FH / 2, ST.z); this.lv[t].add(pole);
    }
    // 楼层上的洞口围栏（留出楼梯出口 ±60°）
    for (let l = 1; l <= 3; l++) {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 24; i++) {
        const th = (60 + i * 10) * Math.PI / 180;
        const p = V3(ST.x + Math.sin(th) * (ST.r1 + 0.06), LY(l) + 0.95, ST.z + Math.cos(th) * (ST.r1 + 0.06)); pts.push(p);
        if (i % 3 === 0) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.95, 6), railMat); post.position.set(p.x, LY(l) + 0.475, p.z); this.lv[l].add(post); }
      }
      this.lv[l].add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.03, 6), railMat));
    }
  }

  private hallWindow!: THREE.Group;
  private winLeaf!: THREE.Group;

  /** 一面墙：从 a 到 b（轴对齐），沿墙的 u 坐标给门洞和窗洞 */
  private wall(l: number, a: [number, number], b: [number, number], o: WallOpt) {
    const y = LY(l), h = FH - SLAB;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const g = new THREE.Group(); g.position.set(a[0], y, a[1]); g.rotation.y = -ang;
    const lz = V3(-Math.sin(ang), 0, Math.cos(ang));
    const mid = V3((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2);
    const inward = lz.dot(mid.clone().negate()) > 0 ? 1 : -1;
    const doors = [...(o.doors ?? [])].sort((p, q) => p[0] - q[0]);
    const pieces: [number, number][] = []; let u = 0;
    for (const [d0, d1] of doors) { if (d0 > u) pieces.push([u, d0]); u = d1; }
    if (u < len) pieces.push([u, len]);
    const layers: [THREE.Material, number, number, number][] = o.out
      ? [[o.mat ?? this.mIn[l], inward > 0 ? 0 : -0.06, 0.06, h], [o.out, inward > 0 ? -0.1 : 0, 0.1, FH]]
      : [[o.mat ?? this.mIn[l], -0.06, 0.12, h]];
    for (const [u0, u1] of pieces) {
      for (const [mat, z0, d, hh] of layers) {
        const s = new THREE.Shape(); s.moveTo(u0, 0); s.lineTo(u1, 0); s.lineTo(u1, hh); s.lineTo(u0, hh); s.closePath();
        for (const [w0, w1, y0, y1] of o.wins ?? []) if (w0 >= u0 && w1 <= u1) { const p = new THREE.Path(); p.moveTo(w0, y0); p.lineTo(w0, y1); p.lineTo(w1, y1); p.lineTo(w1, y0); p.closePath(); s.holes.push(p); }
        const geo = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); geo.translate(0, 0, z0);
        const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; g.add(m);
      }
      // 碰撞
      const p0 = V3(a[0], 0, a[1]).addScaledVector(V3(Math.cos(ang), 0, Math.sin(ang)), u0), p1 = V3(a[0], 0, a[1]).addScaledVector(V3(Math.cos(ang), 0, Math.sin(ang)), u1);
      this.obstacles.push({ x0: Math.min(p0.x, p1.x) - 0.1, x1: Math.max(p0.x, p1.x) + 0.1, z0: Math.min(p0.z, p1.z) - 0.1, z1: Math.max(p0.z, p1.z) + 0.1, y });
      // 踢脚线
      g.add(box(u1 - u0, 0.09, 0.14, 0x8a6040, (u0 + u1) / 2, 0.045, o.out ? inward * 0.02 : 0));
    }
    const depth = o.out ? 0.16 : 0.12, cz = o.out ? (inward > 0 ? -0.02 : 0.02) : 0;
    for (const [d0, d1] of doors) {
      g.add(box(d1 - d0, h - 2.15, depth, 0xf4efe6, (d0 + d1) / 2, (2.15 + h) / 2, cz));
      for (const x of [d0, d1]) g.add(box(0.06, 2.15, depth + 0.02, 0xfaf6ee, x, 1.075, cz));
      g.add(box(d1 - d0 + 0.12, 0.06, depth + 0.02, 0xfaf6ee, (d0 + d1) / 2, 2.15, cz));
      if (o.out) g.add(box(d1 - d0 + 0.12, h + 0.18 - 2.15, 0.1, 0xf2e6d4, (d0 + d1) / 2, (2.15 + h + 0.18) / 2, -inward * 0.05));
    }
    const fm = toon(0xfaf6ee);
    for (const [w0, w1, y0, y1] of o.wins ?? []) {
      const fr = (w: number, hh: number, x: number, yy: number) => { const b2 = new THREE.Mesh(new THREE.BoxGeometry(w, hh, depth + 0.04), fm); b2.position.set(x, yy, cz); b2.castShadow = true; g.add(b2); };
      fr(w1 - w0 + 0.12, 0.06, (w0 + w1) / 2, y1 + 0.03); fr(w1 - w0 + 0.12, 0.06, (w0 + w1) / 2, y0 - 0.03);
      fr(0.06, y1 - y0, w0 - 0.03, (y0 + y1) / 2); fr(0.06, y1 - y0, w1 + 0.03, (y0 + y1) / 2); fr(0.04, y1 - y0, (w0 + w1) / 2, (y0 + y1) / 2);
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(w1 - w0, y1 - y0), new THREE.MeshBasicMaterial({ color: 0xffeccc, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }));
      glass.position.set((w0 + w1) / 2, (y0 + y1) / 2, cz); g.add(glass);
      const sill = box(w1 - w0 + 0.2, 0.04, 0.26, 0xe9dccb, (w0 + w1) / 2, y0 - 0.06, inward * 0.1); g.add(sill);
    }
    this.lv[l].add(g); this.occluders.push({ obj: g, l });
    return g;
  }
  private doorLeaf(l: number, x: number, z: number, ry: number, w: number, open: number, color = 0xffffff) {
    const pivot = new THREE.Group(); pivot.position.set(x, LY(l), z); pivot.rotation.y = ry + open;
    const leaf = box(w, 2.1, 0.05, color, w / 2, 1.05, 0); pivot.add(leaf);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), toon(0xd9c27a)); knob.position.set(w - 0.1, 1.0, 0.05); pivot.add(knob);
    this.lv[l].add(pivot); this.occluders.push({ obj: pivot, l });
    return pivot;
  }

  // ======================================================== 家具
  private kay = new GLTFLoader();
  private async kk(name: string) {
    const g = await this.kay.loadAsync(`${BASE}room/${name}.gltf`);
    g.scene.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.material = toonify(m.material as THREE.Material); (m.material as THREE.MeshToonMaterial).alphaTest = 0; } });
    return g.scene;
  }
  /** KayKit 家具（比真实大一半多，统一缩到 0.62） */
  private async put(name: string, l: number, x: number, z: number, ry = 0, s = 1, block = true) {
    const o = await this.kk(name); o.position.set(x, LY(l), z); o.rotation.y = ry; o.scale.setScalar(s * 0.62); this.lv[l].add(o);
    o.updateMatrixWorld(true);
    if (block) this.blockBox(o, l);
    return o;
  }
  private blockBox(o: THREE.Object3D, l: number, pad = 0.04) {
    o.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(o);
    this.obstacles.push({ x0: b.min.x - pad, x1: b.max.x + pad, z0: b.min.z - pad, z1: b.max.z + pad, y: LY(l) });
    return b;
  }
  private add(l: number, o: THREE.Object3D, x: number, z: number, y = 0, ry = 0, block = false) {
    o.position.set(x, LY(l) + y, z); o.rotation.y = ry; this.lv[l].add(o);
    o.traverse(c => { const m = c as THREE.Mesh; if (m.isMesh) { m.castShadow = m.receiveShadow = true; } });
    if (block) this.blockBox(o, l);
    return o;
  }
  private topOf(o: THREE.Object3D) { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o).max.y; }

  private pot!: THREE.Group; private steam: THREE.Mesh[] = [];
  private alarm!: THREE.Group; private router!: THREE.Group; private routerLed!: THREE.Mesh;
  private holderRoll!: THREE.Mesh; private panda!: THREE.Group; private pandaSill = V3(-5.72, LY(3) + 0.98, 0);
  private winOpen = 0; private curtains: THREE.Mesh[] = [];
  private bowl!: THREE.Object3D;

  private async furnish() {
    // ---------------- 一楼 ----------------
    const [couch, , , tbl] = await Promise.all([
      this.put('couch_pillows', 0, -2.6, 1.6, -Math.PI / 2),
      this.put('rug_oval_A', 0, -4.0, 1.6, Math.PI / 2, 1.3, false),
      this.put('armchair_pillows', 0, -4.0, 3.7, Math.PI),
      this.put('table_medium_long', 0, 3.4, 2.9, 0),
      this.put('chair_A_wood', 0, 2.7, 2.2, 0), this.put('chair_A_wood', 0, 4.1, 2.2, 0),
      this.put('chair_A_wood', 0, 2.7, 3.6, Math.PI), this.put('chair_A_wood', 0, 4.1, 3.6, Math.PI),
      this.put('lamp_standing', 0, -5.5, 3.9, 0),
      this.put('cactus_medium_A', 0, 1.3, -4.1, 0),
      this.put('rug_rectangle_stripes_A', 0, 0, 3.4, 0, 1, false),
      this.put('shelf_B_large_decorated', 0, -0.2, -4.15, 0),
    ]);
    void couch;
    // 电视（西墙）
    const tv = new THREE.Group();
    tv.add(box(0.45, 0.5, 1.6, 0x6a4a3a, 0, 0.25, 0));
    tv.add(box(0.06, 0.78, 1.32, 0x1d1f2a, 0.05, 0.95, 0));
    this.add(0, tv, -5.7, 1.6, 0, 0, true);
    // 钢琴（北墙，MV 里搬进来那天弹的第一个音）
    const piano = makePiano(); this.add(0, piano, -1.9, -4.0, 0, 0, true);
    // 熊猫闹钟（停在七点）
    const clock = makeClock(); this.add(0, clock, -1.9, -4.42, 1.95);
    // 爪印纸箱
    for (const [x, z, w, h, d, r, ic] of [[1.9, 3.75, 0.6, 0.45, 0.5, 0.2, 'paw'], [2.5, 4.05, 0.5, 0.4, 0.4, -0.3, 'panda'], [-1.6, 4.0, 0.55, 0.42, 0.45, 0.1, 'paw']] as const) {
      const b = makeBox(w, h, d, ic); this.add(0, b, x, z, 0, r, true);
    }
    const stack = makeBox(0.45, 0.35, 0.38, 'paw'); this.add(0, stack, 1.92, 3.72, 0.45, 0.5);
    // 厨房：灶台 + 冰箱
    const counter = new THREE.Group();
    counter.add(box(0.62, 0.9, 3.4, 0xf4efe6, 0, 0.45, 0)); counter.add(box(0.66, 0.05, 3.44, 0x7a6a62, 0, 0.92, 0));
    for (let i = 0; i < 4; i++) counter.add(box(0.02, 0.6, 0.7, 0xe0d8cc, -0.31, 0.45, -1.3 + i * 0.85));
    const stove = new THREE.Group(); stove.add(box(0.5, 0.02, 0.6, 0x2a2a30, 0, 0.955, 0));
    for (const dz of [-0.14, 0.14]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.012, 6, 20), toon(0x555560)); r.rotation.x = Math.PI / 2; r.position.set(0, 0.97, dz); stove.add(r); }
    counter.add(stove); stove.position.z = -0.6;
    this.add(0, counter, 5.65, 2.55, 0, 0, true);
    this.pot = new THREE.Group();
    this.pot.add(box(0.26, 0.18, 0.26, 0x8a96a8, 0, 0.09, 0)); this.pot.add(box(0.28, 0.025, 0.28, 0x6a7686, 0, 0.19, 0));
    this.add(0, this.pot, 5.65, 1.81, 0.97);
    for (let i = 0; i < 6; i++) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
      s.position.set(5.65, 1.2, 1.81); this.lv[0].add(s); this.steam.push(s);
    }
    const fridge = new THREE.Group();
    fridge.add(box(0.68, 1.8, 0.66, 0xe8eef2, 0, 0.9, 0)); fridge.add(box(0.02, 0.02, 0.6, 0xc0c8d0, -0.345, 1.15, 0));
    fridge.add(box(0.03, 0.35, 0.03, 0x9aa4ae, -0.36, 1.45, 0.24)); fridge.add(box(0.03, 0.5, 0.03, 0x9aa4ae, -0.36, 0.7, 0.24));
    const magnet = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), toon(0xf08a24)); magnet.position.set(-0.35, 1.6, -0.1); fridge.add(magnet);
    this.add(0, fridge, 5.62, 0.25, 0, 0, true);
    // 餐桌上：一碗橘子、剪刀
    const tableTop = this.topOf(tbl);
    this.bowl = makeTangerines(); this.add(0, this.bowl, 3.2, 2.9, tableTop);
    const sc = makeScissors(); this.add(0, sc, 3.85, 2.75, tableTop + 0.005, 0.6);
    // 厕所直播间（厕所女王）
    this.studio = makeToiletStudio(); this.add(0, this.studio, -4.7, -4.05, 0, 0);
    this.obstacles.push({ x0: -5.0, x1: -4.4, z0: -4.5, z1: -3.7, y: 0 });   // 水箱 + 马桶
    this.obstacles.push({ x0: -4.38, x1: -4.18, z0: -4.35, z1: -4.1, y: 0 }); // 卷纸堆
    this.obstacles.push({ x0: -5.3, x1: -5.1, z0: -4.25, z1: -4.0, y: 0 });   // 补光灯
    this.obstacles.push({ x0: -4.95, x1: -4.45, z0: -3.25, z1: -2.75, y: 0 }); // 椅子
    for (const [x0, z0, x1, z1, c] of [[-5.95, -2.08, -3.45, -2.08, 0xff7ab0], [-5.92, -4.42, -5.92, -2.1, 0x6fa6ee]] as const) {
      const len = Math.hypot(x1 - x0, z1 - z0), led = makeLedStrip(len, c);
      led.position.set((x0 + x1) / 2, 2.5, (z0 + z1) / 2); led.rotation.y = -Math.atan2(z1 - z0, x1 - x0); this.lv[0].add(led); this.leds.push(led);
    }
    // 卷纸架（墙上）
    const holder = new THREE.Group(); holder.add(box(0.2, 0.02, 0.06, 0xc0c8d0, 0, 0.12, 0));
    this.holderRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.11, 16), toon(0xffffff)); this.holderRoll.rotation.z = Math.PI / 2; this.holderRoll.position.y = 0.06; holder.add(this.holderRoll);
    this.add(0, holder, -3.55, -3.9, 0.7, Math.PI / 2);
    this.toiletLight = new THREE.PointLight(0xffd8f0, 0, 4, 1.6); this.toiletLight.position.set(-4.7, 1.7, -3.3); this.lv[0].add(this.toiletLight);

    // ---------------- 二楼 ----------------
    const L1 = 1;
    const [, , nst] = await Promise.all([
      this.put('bed_double_A', L1, -4.5, -3.05, 0),
      this.put('rug_rectangle_B', L1, -3.6, -1.2, 0, 1, false),
      this.put('cabinet_small', L1, -2.55, -4.15, 0),
      this.put('table_small', L1, -1.6, -1.0, 0),
      this.put('lamp_table', L1, -5.6, -0.4, 0, 1, false),
      this.put('bed_single_B', L1, -5.15, 3.2, 0),
      this.put('cabinet_medium_decorated', L1, -1.55, 4.15, Math.PI),
      this.put('rug_oval_A', L1, -3.3, 2.0, 0, 1, false),
      this.put('table_small', L1, -3.0, 4.05, 0),
      this.put('rug_rectangle_stripes_A', L1, 2.0, 2.2, Math.PI / 2, 1.2, false),
      this.put('table_low', L1, 1.6, 2.2, 0),
      this.put('pillow_A', L1, 1.6, 1.4, 0, 1.3, false), this.put('pillow_B', L1, 1.6, 3.0, 0, 1.3, false),
      this.put('cactus_small_A', L1, 5.6, 4.1, 0),
      this.put('armchair', L1, 5.3, -0.2, -Math.PI / 2),
    ]);
    // 闹钟（床头柜上）
    this.alarm = makeClock(); this.alarm.scale.setScalar(0.9); this.add(L1, this.alarm, -2.55, -4.15, this.topOf(nst) - LY(1) + 0.16, 0);
    // 小室桌上的猫耳发箍
    for (let i = 0; i < 3; i++) {
      const hb = new THREE.Group();
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.008, 6, 20, Math.PI), toon([0xf08a24, 0xffb3c4, 0x2a2a30][i])); hb.add(arc);
      for (const s of [-1, 1]) { const ear = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.05, 4), toon([0xf08a24, 0xffb3c4, 0x2a2a30][i])); ear.position.set(s * 0.05, 0.075, 0); hb.add(ear); }
      this.add(L1, hb, -3.25 + i * 0.22, 4.1, 0.62, 0.2);
    }
    // 照片墙（北墙走廊）
    const pw = new THREE.Group();
    const frameCols = [0xfaf6ee, 0xc9a27a, 0x2a2a30];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
      if ((r + c) % 5 === 4) continue;
      const w = 0.32 + ((r * 3 + c) % 3) * 0.06, h = 0.26 + ((r + c * 2) % 3) * 0.05;
      const f = box(w, h, 0.03, frameCols[(r + c) % 3], c * 0.55, r * 0.48, 0); pw.add(f);
      const filled = (r * 4 + c) % 3 === 0;
      const img = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.06, h - 0.06), filled ? toon(0xffffff, canvasTex(64, 64, cx => {
        const gr = cx.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, ['#f6c79a', '#a8d2ff', '#ffc4d4'][c % 3]); gr.addColorStop(1, '#fff'); cx.fillStyle = gr; cx.fillRect(0, 0, 64, 64);
        cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(24, 40, 8, 0, 7); cx.arc(40, 40, 8, 0, 7); cx.fill();
      })) : toon(0xf1ebe0));
      img.position.set(c * 0.55, r * 0.48, 0.017); pw.add(img);
    }
    this.add(L1, pw, -0.4, -4.4, 1.05);
    // 走廊窗（会被风吹开）
    this.winLeaf = new THREE.Group();
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.2, 1.0), new THREE.MeshToonMaterial({ color: 0xd6ebff, transparent: true, opacity: 0.55, gradientMap: undefined }));
    leaf.position.z = 0.5; this.winLeaf.add(leaf, box(0.06, 1.2, 0.05, 0xfaf6ee, 0, 0, 0.98), box(0.06, 0.05, 1.0, 0xfaf6ee, 0, 0.6, 0.5), box(0.06, 0.05, 1.0, 0xfaf6ee, 0, -0.6, 0.5));
    this.add(L1, this.winLeaf, 5.88, 1.0, 1.5, 0);
    const curtainMat = new THREE.MeshToonMaterial({ color: 0xf6e2c8, side: THREE.DoubleSide });
    for (const sz of [-1, 1]) {
      const geo = new THREE.PlaneGeometry(0.5, 1.9, 12, 8);
      const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 40) * 0.025);
      geo.computeVertexNormals(); geo.userData.base = (p.array as Float32Array).slice();
      const c = new THREE.Mesh(geo, curtainMat); c.rotation.y = -Math.PI / 2; c.position.set(5.8, LY(1) + 1.45, 2.0 + sz * 1.25); this.lv[1].add(c); this.curtains.push(c);
    }

    // ---------------- 三楼 ----------------
    const L2 = 2;
    const [, , , , cab] = await Promise.all([
      this.put('shelf_B_large_decorated', L2, -5.7, -2.6, Math.PI / 2),
      this.put('shelf_B_large_decorated', L2, -5.7, 2.4, Math.PI / 2),
      this.put('armchair_pillows', L2, -2.4, -1.4, Math.PI / 4),
      this.put('rug_rectangle_A', L2, -2.5, 0, 0, 1.4, false),
      this.put('cabinet_medium', L2, -2.0, -4.15, 0),
      this.put('table_low', L2, -2.6, 0.3, 0),
      this.put('chair_stool_wood', L2, 0.8, -4.0, 0),
      this.put('shelf_B_large_decorated', L2, 5.65, 3.0, -Math.PI / 2),
      this.put('lamp_standing', L2, -0.5, 4.0, 0),
      this.put('pictureframe_large_A', L2, -2.5, 4.42, Math.PI, 1, false),
    ]);
    // 豆子袋沙发
    for (const [x, z, c] of [[-3.6, 1.6, 0xff9fb6], [-1.4, 1.5, 0x9fc6ff]] as const) {
      const bb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 12), toon(c)); bb.scale.set(1, 0.6, 1); this.add(L2, bb, x, z, 0.25, 0, true);
    }
    // 路由器（网线会松）
    this.router = new THREE.Group();
    this.router.add(box(0.3, 0.05, 0.2, 0xf4f4f8, 0, 0.025, 0));
    for (const s of [-1, 1]) { const ant = box(0.015, 0.18, 0.015, 0xf4f4f8, s * 0.12, 0.12, -0.08); ant.rotation.z = s * 0.2; this.router.add(ant); }
    this.routerLed = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), new THREE.MeshBasicMaterial({ color: 0x5aff8a, toneMapped: false })); this.routerLed.position.set(0.08, 0.052, 0.1); this.router.add(this.routerLed);
    this.add(L2, this.router, -2.0, -4.15, this.topOf(cab) - LY(2));
    // 望远镜（西窗）
    const tele = new THREE.Group();
    for (const a of [0, 2.1, 4.2]) { const leg = box(0.025, 1.1, 0.025, 0x3a3a44, Math.sin(a) * 0.18, 0.5, Math.cos(a) * 0.18); leg.rotation.set(Math.cos(a) * 0.18, 0, -Math.sin(a) * 0.18); tele.add(leg); }
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.045, 0.75, 16), toon(0xf4efe6)); tube.rotation.z = Math.PI / 2 - 0.25; tube.position.set(-0.1, 1.12, 0); tube.castShadow = true; tele.add(tube);
    this.add(L2, tele, -5.1, -0.5, 0, 0, true);
    // 储物间：一排卷纸 + 纸箱
    const rolls = new THREE.Group();
    for (let i = 0; i < 9; i++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.11, 14), toon(0xffffff)); r.position.set((i % 3) * 0.14, Math.floor(i / 3) * 0.115 + 0.055, 0); rolls.add(r); }
    this.add(L2, rolls, 5.2, 4.25, 0.0);
    for (const [x, z, s, ic] of [[3.0, 4.0, 0.6, 'paw'], [3.6, 4.1, 0.5, 'clock'], [3.1, 2.1, 0.55, 'mic'], [5.2, 2.0, 0.6, 'panda']] as const) { const b = makeBox(s, s * 0.8, s * 0.85, ic); this.add(L2, b, x, z, 0, rnd(), true); }

    // ---------------- 阁楼 ----------------
    const L3 = 3;
    // 窗台上的熊猫（MV：一年四季都坐在那里）
    this.panda = pandaDoll(0.13); this.add(L3, this.panda, this.pandaSill.x, this.pandaSill.z, this.pandaSill.y - LY(3), Math.PI / 2);
    const glasses = new THREE.Group();
    for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.01, 14), toon(0x1a1a22)); l.rotation.x = Math.PI / 2; l.position.set(s * 0.032, 0, 0); glasses.add(l); }
    glasses.position.set(0, 0.115, 0.06); this.panda.add(glasses);
    // 坐着拍照的两只箱子 + 中间一只小箱子
    for (const p of [this.seats.d, this.seats.s]) { const b = makeBox(0.5, 0.4, 0.42, 'paw'); this.add(L3, b, p.x + 0.05, p.z, 0, Math.PI / 2); }
    this.obstacles.push({ x0: -3.85, x1: -3.2, z0: -0.7, z1: 0.7, y: LY(3) });
    for (const [x, z, s] of [[-2.0, -2.2, 0.6], [-1.3, -2.3, 0.45], [1.0, 2.2, 0.55], [-0.6, 2.25, 0.5], [5.0, 2.1, 0.5]] as const) { const b = makeBox(s, s * 0.8, s * 0.85, 'paw'); this.add(L3, b, x, z, 0, rnd(), true); }
    // 屋脊下的一串小灯
    const bulbs = new THREE.Group();
    for (let i = 0; i <= 40; i++) {
      const x = -5.6 + i * 0.28, y = LY(3) + 3.0 - 0.25 * Math.abs(Math.sin(i * Math.PI / 8));
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ color: i % 3 ? 0xffd890 : 0xffb0c0, toneMapped: false })); b.position.set(x, y, 0.15 * Math.sin(i)); bulbs.add(b);
    }
    this.lv[3].add(bulbs);
    await this.put('rug_oval_A', L3, -3.2, 0, Math.PI / 2, 1.3, false);
  }

  // ======================================================== 演员 / 王冠
  private shitsuSpots = [
    { p: V3(-2.6, 0, 1.6), ry: -Math.PI / 2, clip: 'Sitting_Idle_Loop' as const },         // 一楼沙发
    { p: V3(-2.3, LY(2), -1.3), ry: Math.PI / 4, clip: 'Sitting_Idle_Loop' as const }, // 三楼扶手椅
    { p: V3(-3.4, LY(1), 2.2), ry: Math.PI, clip: 'Idle_Talking_Loop' as const },            // 二楼自己房间
    { p: V3(1.6, LY(1), 0.85), ry: 0, clip: 'Idle_Talking_Loop' as const },                  // 二楼矮桌边
    { p: V3(0.5, LY(3), 0.6), ry: -Math.PI / 2, clip: 'Idle_Loop' as const },                // 阁楼
  ];
  private placeShitsu(i: number) {
    const sp = this.shitsuSpots[i]; this.shitsuSpot = i;
    const s = this.shitsu.object; s.position.copy(sp.p); s.rotation.y = sp.ry;
    if (sp.clip === 'Sitting_Idle_Loop' && i === 0) s.position.add(V3(0.08, 0, 0));
    this.shitsu.play(sp.clip, { fade: 0 }); this.shitsu.settle();
    // 坐着的时候怀里抱一只熊猫（裙子坐下会张开，熊猫正好挡在腿上）
    if (!this.lapPanda) { this.lapPanda = pandaDoll(0.17); this.lapPanda.position.set(0, 0.6, 0.3); this.shitsu.object.add(this.lapPanda); }
    this.lapPanda.visible = sp.clip === 'Sitting_Idle_Loop';
  }
  private lapPanda!: THREE.Group;
  private setupCrown() {
    let head: THREE.Object3D | null = null;
    this.dousha.body.traverse(o => { if (!head && o.name === 'Head') head = o; });
    this.crownOnHead = makeCrown(); this.crownOnHead.scale.setScalar(1.15); this.crownOnHead.visible = false;
    this.phonesOnHead = makeHeadphones(); this.phonesOnHead.visible = false;
    if (head) {
      this.dousha.object.updateMatrixWorld(true);
      const hp = new THREE.Vector3(); (head as THREE.Object3D).getWorldPosition(hp);
      this.scene.add(this.crownOnHead);
      this.crownOnHead.position.copy(hp).add(V3(0.03, 0.27, 0.0)); this.crownOnHead.rotation.set(0, 0, 0.18);
      (head as THREE.Object3D).attach(this.crownOnHead);
      this.scene.add(this.phonesOnHead);
      this.phonesOnHead.position.copy(hp).add(V3(0, 0.095, -0.01)); this.phonesOnHead.scale.set(1.5, 1.35, 1.35);
      (head as THREE.Object3D).attach(this.phonesOnHead);
    }
  }

  // ======================================================== 交互
  private inter(pos: THREE.Vector3, r: number, icon: IconKind, ok: () => boolean, act: () => void) { this.inters.push({ pos, r, icon, ok, act }); }
  private examine(id: string, pos: THREE.Vector3, r: number, text: string | (() => string), icon: IconKind = 'eye') {
    this.inter(pos, r, icon, () => !this.carry, () => { this.examined.add(id); this.showCard(typeof text === 'string' ? text : text()); this.face(pos); this.oneShot('Interact', 0.8); });
  }

  private buildIncidents() {
    // ---- 查看（唯一出现文字的地方）----
    this.examine('clock', V3(-1.9, 0, -3.1), 0.8, '熊猫闹钟。指针一直停在七点。');
    this.examine('scissors', V3(3.85, 0, 2.2), 0.7, '橘色柄的小剪刀。剪纸用的。');
    this.examine('boxes', V3(1.6, 0, 3.0), 0.75, '纸箱上按着一个爪印。谁按的？');
    this.examine('tv', V3(-5.0, 0, 1.6), 0.8, '电视还没插电。');
    this.examine('photos', V3(0.4, LY(1), -3.6), 0.9, '空相框比照片多。以后会挂满的。');
    this.examine('headband', V3(-3.0, LY(1), 3.5), 0.75, '桌上一排猫耳发箍。今天戴哪个？');
    this.examine('scope', V3(-4.5, LY(2), -0.5), 0.75, '远处的楼一层叠一层，像纸折出来的。');
    this.examine('shelf', V3(-5.0, LY(2), 2.4), 0.8, '游戏攻略、菜谱，还有一本《如何在厕所里开播》。');
    this.examine('panda', V3(-5.1, LY(3), 0.0), 0.75, () => '窗台上的熊猫，戴着一副墨镜。');
    // 钢琴：每按一下弹下一个音
    const melody = [659, 784, 880, 784, 659, 587, 523, 587, 659, 659, 587, 523, 587, 659, 784, 659];
    let mi = 0;
    this.inter(V3(-1.9, 0, -3.0), 0.7, 'note', () => !this.carry, () => {
      synthTone(melody[mi % melody.length], 0.9, 'triangle', 0.09); synthTone(melody[mi % melody.length] / 2, 0.9, 'sine', 0.05);
      this.floatIcon('note', V3(-1.9 + (rnd() - 0.5) * 0.8, 1.4, -3.9)); mi++;
      this.face(V3(-1.9, 0, -4)); this.oneShot('Interact', 0.35);
    });
    // 床：蹦一下
    for (const p of [V3(-4.5, LY(1), -2.0), V3(-5.15, LY(1), 2.2)]) this.inter(p, 0.8, 'bed', () => !this.carry, () => this.bounce());
    // 冰箱：拿橘子
    this.inter(V3(4.95, 0, 0.25), 0.75, 'fridge', () => !this.carry, () => {
      this.face(V3(5.6, 0, 0.25)); this.oneShot('Chest_Open', 0.9, () => this.pickUp('orange', this.makeOrange()));
    });
    // 王座
    this.inter(V3(-4.7, 0, -2.45), 0.9, 'crown', () => !this.carry && !this.streamDone && !this.seated, () => this.sitThrone());
    this.thronHint = iconSprite('crown', '#fffaf0', 0.42); this.thronHint.position.set(-4.7, 1.6, -3.9); this.scene.add(this.thronHint);

    // ---- 状况 ----
    const mk = (id: string, icon: IconKind, level: number, where: THREE.Vector3, start: () => void, stop: () => void, tick?: (dt: number) => void): Inc => {
      const sprite = iconSprite(icon, '#ff6b6b', 0.5); sprite.position.copy(where); sprite.visible = false; this.scene.add(sprite);
      const inc: Inc = { id, icon, level, where, active: false, t: 0, sprite, start, stop, tick };
      this.incs.push(inc); return inc;
    };
    const fixAt = (inc: Inc, pos: THREE.Vector3, need?: Carry, extra?: () => boolean) =>
      this.inter(pos, 0.85, need ? need === 'orange' ? 'orange' : need === 'roll' ? 'paper' : 'panda' : 'hand',
        () => inc.active && (need ? this.carry?.kind === need : !this.carry) && (extra ? extra() : true),
        () => { this.face(inc.where); this.oneShot(need ? 'PickUp_Table' : 'Interact', 0.8, () => { if (need) this.dropCarry(); this.resolve(inc); }); });

    // 锅
    let potBeep = 0;
    const pot = mk('pot', 'pot', 0, V3(5.65, 1.7, 1.81), () => {}, () => this.steam.forEach(s => ((s.material as THREE.MeshBasicMaterial).opacity = 0)), dt => {
      const k = Math.min(1, pot.t / 20);
      this.pot.children[1].position.y = 0.19 + Math.abs(Math.sin(performance.now() / 60)) * 0.02 * (0.5 + k);
      this.steam.forEach((s, i) => { const ph = (performance.now() / 1000 * 0.8 + i / 6) % 1; s.position.set(5.65 + Math.sin(i * 2 + ph * 3) * 0.1, 1.2 + ph * 0.9, 1.81); s.scale.setScalar(0.8 + ph * 1.5 + k); const m = s.material as THREE.MeshBasicMaterial; m.opacity = (1 - ph) * 0.55; m.color.setHex(pot.t > 20 ? 0x555555 : 0xffffff); });
      potBeep -= dt; if (potBeep < 0) { potBeep = 0.6; this.near(pot.where, d => synthNoise(0.25, 0.05 * d, 900, 0.6)); }
    });
    fixAt(pot, V3(4.95, 0, 1.81));
    // 闹钟
    let ring = 0;
    const alarm = mk('alarm', 'alarm', 1, V3(-2.55, LY(1) + 1.1, -4.15), () => {}, () => { this.alarm.rotation.z = 0; }, dt => {
      this.alarm.rotation.z = Math.sin(performance.now() / 30) * 0.15;
      ring -= dt; if (ring < 0) { ring = 0.28; this.near(alarm.where, d => synthTone(1800, 0.08, 'square', 0.04 * d)); }
    });
    fixAt(alarm, V3(-2.55, LY(1), -3.4));
    // 窗被风吹开
    let gust = 0;
    const win = mk('window', 'window', 1, V3(5.7, LY(1) + 2.3, 1.5), () => {}, () => { this.winOpen = 0; }, dt => {
      this.winOpen = Math.min(1, this.winOpen + dt * 2);
      gust -= dt; if (gust < 0) { gust = 1.4; this.near(win.where, d => synthNoise(0.9, 0.07 * d, 500, 0.4)); }
    });
    fixAt(win, V3(5.1, LY(1), 1.6));
    // 网线
    const wifi = mk('wifi', 'wifi', 2, V3(-2.0, LY(2) + 1.4, -4.15), () => { this.lane.lag = true; }, () => { this.lane.lag = false; (this.routerLed.material as THREE.MeshBasicMaterial).color.setHex(0x5aff8a); }, () => {
      (this.routerLed.material as THREE.MeshBasicMaterial).color.setHex(Math.floor(performance.now() / 250) % 2 ? 0xff3344 : 0x330000);
    });
    fixAt(wifi, V3(-2.0, LY(2), -3.45));
    // 卷纸用完：去三楼储物间拿
    const paper = mk('paper', 'paper', 0, V3(-3.6, 1.3, -3.9), () => { this.holderRoll.visible = false; }, () => { this.holderRoll.visible = true; });
    this.inter(V3(5.2, LY(2), 3.6), 0.8, 'paper', () => !this.carry, () => { this.face(V3(5.2, LY(2), 4.3)); this.oneShot('PickUp_Table', 0.8, () => { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.11, 14), toon(0xffffff)); this.pickUp('roll', r); }); });
    fixAt(paper, V3(-4.0, 0, -3.5), 'roll');
    // 熊猫掉下窗台
    const pandaFloor = V3(-5.1, LY(3), 0.75);
    const pnd = mk('panda', 'panda', 3, V3(-5.6, LY(3) + 1.5, 0.3), () => {
      const from = this.panda.position.clone();
      this.tween(0.5, k => { this.panda.position.lerpVectors(from, V3(pandaFloor.x, pandaFloor.y + 0.1, pandaFloor.z), k); this.panda.position.y += Math.sin(k * Math.PI) * 0.2; this.panda.rotation.z = k * 1.3; });
    }, () => { if (this.panda.parent === this.lv[3]) { this.panda.position.copy(this.pandaSill); this.panda.rotation.set(0, Math.PI / 2, 0); } });
    this.inter(V3(-4.6, LY(3), 0.95), 0.7, 'panda', () => pnd.active && !this.carry && this.panda.parent !== this.dousha.object, () => {
      this.face(pandaFloor); this.oneShot('PickUp_Table', 0.8, () => { this.panda.rotation.set(0, 0, 0); this.pickUp('panda', this.panda); });
    });
    fixAt(pnd, V3(-5.15, LY(3), 0.0), 'panda');
    // 小室想吃橘子
    const want = mk('shitsu', 'orange', 1, V3(0, 0, 0), () => {
      this.puff(this.shitsu.object.position.clone().add(V3(0, 0.8, 0)));
      this.placeShitsu([2, 3, 4][Math.floor(rnd() * 3)]);
      want.level = Math.round(this.shitsu.object.position.y / FH);
      this.bubble('orange', 999);
    }, () => { this.bubble('heart', 2); this.shitsu.play('Yes', { loop: false, done: () => this.shitsu.play(this.shitsuSpots[this.shitsuSpot].clip) }); });
    this.inter(V3(0, 0, 0), 1.1, 'orange', () => want.active && this.carry?.kind === 'orange', () => {
      this.face(this.shitsu.object.position); this.oneShot('Interact', 0.8, () => { this.dropCarry(); this.resolve(want); });
    });
    const giveInter = this.inters[this.inters.length - 1];
    want.tick = () => { want.where.copy(this.shitsu.object.position).add(V3(0, 2.0, 0)); giveInter.pos.copy(this.shitsu.object.position); };
    // 平时也能把橘子递给小室
    const anyGive: Inter = { pos: V3(0, 0, 0), r: 1.1, icon: 'orange', ok: () => !want.active && this.carry?.kind === 'orange', act: () => {
      this.face(this.shitsu.object.position); this.oneShot('Interact', 0.8, () => { this.dropCarry(); this.bubble('heart', 2); this.hype = Math.min(100, this.hype + 2); });
    } };
    this.inters.push(anyGive);
    this.extraTick.push(() => anyGive.pos.copy(this.shitsu.object.position));

    // ---- 二楼走廊矮桌：和小室打牌 ----
    this.inter(V3(1.6, LY(1), 2.85), 0.9, 'cards', () => !this.carry && !this.seated && !this.cards && this.phase === 'play' || this.phase === 'after' && !this.cards && !this.carry, () => {
      if (this.shitsuSpot !== 3) { this.puff(this.shitsu.object.position.clone().add(V3(0, 0.8, 0))); this.placeShitsu(3); }
      this.face(V3(1.6, LY(1), 2.2)); this.goal = null; this.keys.clear();
      this.cards = new CardGame(this.host, won => {
        this.cards = null; this.bubble(won ? 'heart' : 'note', 2.5);
        if (this.streamOn && !this.streamDone) this.hype = Math.min(100, this.hype + (won ? 8 : 3));
      });
    });
    // ---- 下播以后：阁楼合照 ----
    this.inter(V3(-2.8, LY(3), 0.45), 0.8, 'camera', () => this.phase === 'after' && !this.carry, () => this.sitDown());
    this.atticHint = iconSprite('camera', '#ffd25a', 0.5); this.atticHint.position.set(-3.5, LY(3) + 1.9, 0); this.atticHint.visible = false; this.scene.add(this.atticHint);
  }
  private extraTick: ((dt: number) => void)[] = [];
  private cards: CardGame | null = null;

  private makeOrange() { const g = new THREE.Group(); const o = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), toon(0xf08a24)); o.scale.y = 0.85; g.add(o); const lf = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 4), toon(0x4f9a4a)); lf.position.y = 0.045; lf.scale.set(1.6, 0.5, 0.8); g.add(lf); return g; }
  private pickUp(kind: Carry, obj: THREE.Object3D) {
    this.carry = { kind, obj };
    this.dousha.object.add(obj); obj.position.set(0, kind === 'panda' ? 0.85 : 0.95, 0.3); obj.rotation.set(0, 0, 0);
    obj.traverse(o => { o.layers.set(0); });
    this.carryEl.src = iconURL(kind === 'roll' ? 'paper' : kind); this.carryEl.style.display = '';
    sfx('pat');
  }
  private dropCarry() {
    if (!this.carry) return;
    const { kind, obj } = this.carry; this.carry = null; this.carryEl.style.display = 'none';
    if (kind === 'panda') {
      this.lv[3].attach(obj);
      const from = obj.position.clone(), to = this.pandaSill.clone();
      this.tween(0.5, k => { obj.position.lerpVectors(from, to, ease(k)); obj.position.y += Math.sin(k * Math.PI) * 0.15; obj.rotation.set(0, Math.PI / 2 * k, 0); });
    } else obj.removeFromParent();
  }
  private resolve(inc: Inc) {
    inc.active = false; inc.sprite.visible = false; inc.stop(); inc.card?.remove(); inc.card = undefined;
    const quick = inc.t < 20;
    this.hype = Math.min(100, this.hype + (quick ? 10 : 5));
    this.viewers += Math.round((quick ? 40 : 15) + this.viewers * 0.05);
    this.puff(inc.where.clone().add(V3(0, -0.4, 0)));
    this.floatIcon('heart', inc.where.clone());
    [784, 988, 1318].forEach((f, i) => synthTone(f, 0.2, 'triangle', 0.06, undefined, i * 0.07));
  }
  private spawnIncident() {
    const free = this.incs.filter(i => !i.active && !(i.id === 'panda' && this.carry?.kind === 'panda'));
    if (!free.length || this.incs.filter(i => i.active).length >= 3) return;
    const inc = free[Math.floor(rnd() * free.length)];
    inc.active = true; inc.t = 0; inc.start(); inc.sprite.visible = true;
    inc.card = document.createElement('div');
    inc.card.style.cssText = 'display:flex;align-items:center;gap:6px;background:rgba(30,22,40,.6);border-radius:14px;padding:4px 10px 4px 4px;box-shadow:0 2px 8px rgba(0,0,0,.3)';
    inc.card.innerHTML = `<img src="${iconURL(inc.icon, '#ff6b6b')}" style="width:48px;height:48px;flex:none;animation:vshake .4s infinite"/>` + floorPips(inc.level) + '<div style="width:44px;height:6px;border-radius:3px;background:rgba(255,255,255,.2);overflow:hidden"><div class="t" style="height:100%;width:0;background:#ffd25a"></div></div>';
    this.incCol.appendChild(inc.card);
    synthTone(880, 0.12, 'square', 0.05); synthTone(660, 0.16, 'square', 0.05, undefined, 0.12);
  }

  // ======================================================== 直播
  private sitThrone() {
    this.seated = true; this.goal = null;
    const d = this.dousha;
    d.object.position.set(-4.7, 0, -3.0); d.object.rotation.y = Math.PI; d.settle();
    d.play('Sitting_Enter', { loop: false, fade: 0.15, done: () => d.play('Sitting_Idle_Loop') });
    this.studio.userData.phones.visible = false; this.phonesOnHead.visible = true;
    this.thronHint.visible = false;
    this.camOverride = { pos: V3(-4.68, 1.08, -3.98), look: V3(-4.7, 0.98, -2.9) }; // 笔记本摄像头的视角
    this.toiletLight.intensity = 0.7; this.camera.fov = 64; this.camera.updateProjectionMatrix();
    if (!this.streamOn) {
      this.streamOn = true; this.liveEl.style.display = 'flex'; this.helpEl.style.opacity = '0';
      this.showCard('马桶盖当桌子刚好。回声也好，适合开播。');
      this.after(0.9, () => { if (this.seated) this.lane.show(); });
    } else this.lane.show();
  }
  private standUp() {
    if (!this.seated) return;
    this.seated = false; this.lane.hide(); this.camOverride = null;
    this.dousha.object.position.set(-4.2, 0, -2.5); this.dousha.play('Idle_Loop', { fade: 0.2 });
    this.toiletLight.intensity = 0.25; this.camera.fov = 52; this.camera.updateProjectionMatrix();
  }
  private updateStream(dt: number) {
    if (!this.streamOn || this.streamDone) return;
    this.streamT += dt;
    this.lane.update(dt);
    // 状况
    this.nextInc -= dt;
    if (this.nextInc <= 0) { this.spawnIncident(); this.nextInc = this.streamT < 70 ? 13 + rnd() * 6 : 8 + rnd() * 5; }
    let drain = this.seated ? 0 : 1.6;
    for (const inc of this.incs) if (inc.active) {
      inc.t += dt; inc.tick?.(dt);
      drain += inc.t > 20 ? 2.4 : 0.7;
      const s = 0.5 + Math.sin(performance.now() / 150) * 0.06; inc.sprite.scale.setScalar(inc.t > 20 ? s * 1.25 : s);
      const bar = inc.card?.querySelector('.t') as HTMLDivElement | null; if (bar) { bar.style.width = `${Math.min(100, inc.t / 20 * 100)}%`; bar.style.background = inc.t > 20 ? '#ff4d5e' : '#ffd25a'; }
    }
    this.hype = THREE.MathUtils.clamp(this.hype - drain * dt, 0, 100);
    const g = (this.hype - 45) / 45;
    if (g > 0) this.viewers += (0.07 * this.viewers * (1 - this.viewers / 6000) + 3) * g * dt;
    else this.viewers += g * (0.04 * this.viewers + 2) * dt;
    this.viewers = Math.max(7, this.viewers); this.peak = Math.max(this.peak, this.viewers);
    this.lane.heat = this.hype / 100;
    // 灯带跟着热度闪
    const hue = (performance.now() / 3000) % 1;
    for (const [i, l] of this.leds.entries()) (l.material as THREE.MeshBasicMaterial).color.setHSL((hue + i * 0.3) % 1, 0.8, 0.55 + this.hype / 400);
    if (this.seated) this.toiletLight.color.setHSL((hue + 0.1) % 1, 0.5, 0.75);
    // HUD
    this.viewersEl.textContent = String(Math.round(this.viewers));
    this.hypeBar.style.width = `${this.hype}%`;
    this.hypeBar.style.background = this.hype > 70 ? '#ff6b8b' : this.hype > 40 ? '#ffd25a' : '#8aa0c0';
    this.clockHand.style.background = `conic-gradient(#ff6b8b ${Math.min(1, this.streamT / STREAM_LEN) * 360}deg,rgba(255,255,255,.25) 0deg)`; // 这一场直播还剩多久（不对应具体几点）
    if (this.streamT >= STREAM_LEN) this.endStream();
  }
  private onHit(perfect: boolean, combo: number) { this.hype = Math.min(100, this.hype + (perfect ? 4.5 : 2.5) + Math.min(3, combo * 0.1)); if (this.hype >= 100) this.viewers += 3; }
  private onMiss() { this.hype = Math.max(0, this.hype - 3); }
  private endStream() {
    this.streamDone = true;
    this.standUp();
    for (const inc of this.incs) if (inc.active) { inc.active = false; inc.sprite.visible = false; inc.stop(); inc.card?.remove(); }
    this.dropCarry();
    this.lane.lag = false;
    this.stars = this.peak >= 4500 ? 3 : this.peak >= 2000 ? 2 : this.peak >= 600 ? 1 : 0;
    // 下播：耳机挂回水箱；拿到星星就戴上王冠——厕所女王
    this.phonesOnHead.visible = false; this.studio.userData.phones.visible = true;
    if (this.stars > 0) { this.crownOnHead.visible = true; this.studio.userData.crown.visible = false; }
    this.liveEl.style.display = 'none'; this.incCol.innerHTML = '';
    const res = document.createElement('div');
    res.style.cssText = 'position:absolute;left:50%;top:42%;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:10px;animation:vpop .5s;pointer-events:none';
    res.innerHTML = `<div style="width:150px;filter:drop-shadow(0 4px 16px rgba(255,210,90,.7))">${CROWN_SVG}</div>`
      + `<div style="display:flex;gap:6px">${[0, 1, 2].map(i => `<svg viewBox="0 0 40 40" width="44" height="44"><path d="M20 4l4.7 10 11 1.3-8.1 7.5 2.2 10.9L20 28.3 10.2 33.7l2.2-10.9L4.3 15.3l11-1.3z" fill="${i < this.stars ? '#ffd25a' : 'rgba(255,255,255,.18)'}" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>`).join('')}</div>`
      + `<div style="display:flex;align-items:center;gap:8px;color:#fff;font:800 22px system-ui;text-shadow:0 2px 8px rgba(0,0,0,.5)"><img src="${iconURL('eye')}" style="width:30px"/>${Math.round(this.peak)}</div>`;
    this.hud.appendChild(res);
    [523, 659, 784, 1046, 1318].forEach((f, i) => synthTone(f, 0.35, 'triangle', 0.07, undefined, i * 0.1));
    setTimeout(() => { res.style.transition = 'opacity .6s'; res.style.opacity = '0'; setTimeout(() => res.remove(), 700); }, 3200);
    // 小室去阁楼窗边等你
    this.after(2.0, () => {
      this.puff(this.shitsu.object.position.clone().add(V3(0, 0.8, 0)));
      this.shitsu.object.position.copy(this.seats.s); this.shitsu.object.rotation.y = -Math.PI / 2; this.shitsu.settle();
      this.shitsu.play('Sitting_Idle_Loop', { fade: 0 });
      this.lapPanda.visible = true;
      this.bubble('heart', 3);
      this.phase = 'after'; this.atticHint.visible = true;
      // 楼梯口到窗边，一路亮起小光点（MV 里门缝的金光）
      for (let i = 0; i < 14; i++) {
        const t = i / 13, p = V3(3.6 + (-2.8 - 3.6) * t, LY(3) + 0.03, -0.6 + (0.45 + 0.6) * t + Math.sin(t * 6) * 0.3);
        const dot = new THREE.Mesh(new THREE.CircleGeometry(0.06, 12), new THREE.MeshBasicMaterial({ color: 0xffd890, transparent: true, opacity: 0, toneMapped: false }));
        dot.rotation.x = -Math.PI / 2; dot.position.copy(p); this.lv[3].add(dot); this.glowDots.push(dot);
      }
    });
  }

  // ======================================================== 结尾合照
  private sitDown() {
    this.phase = 'sit'; this.goal = null; this.atticHint.visible = false;
    const d = this.dousha;
    d.object.position.copy(this.seats.d); d.object.rotation.y = -Math.PI / 2; d.settle();
    d.play('Sitting_Enter', { loop: false, fade: 0.2, done: () => d.play('Sitting_Idle_Loop') });
    this.tween(2.0, () => {}, () => {
      this.phase = 'photo'; this.finder.style.display = '';
      this.promptEl.innerHTML = keycap('E') + `<img src="${iconURL('camera')}" style="width:34px"/>`; this.promptEl.style.left = '50%'; this.promptEl.style.top = '82%'; this.promptEl.style.display = 'flex';
    });
    this.camOverride = { pos: V3(-5.55, LY(3) + 1.1, -0.35), look: V3(-3.5, LY(3) + 0.78, 0.03) }; this.helpEl.style.opacity = '0';
  }
  private shutter() {
    if (this.phase !== 'photo') return;
    this.phase = 'done'; this.finder.style.display = 'none'; this.promptEl.style.display = 'none';
    this.hud.style.visibility = 'hidden';
    this.composer.render();
    const url = this.renderer.domElement.toDataURL('image/jpeg', 0.92);
    this.hud.style.visibility = '';
    this.flashEl.style.display = ''; this.flashEl.style.opacity = '1';
    synthNoise(0.08, 0.12, 3000, 1); synthTone(1200, 0.05, 'square', 0.04, undefined, 0.05);
    setTimeout(() => { this.flashEl.style.opacity = '0'; }, 80);
    setTimeout(() => this.hooks.photo(url), 500);
  }

  // ======================================================== 小动作
  private bounce() {
    const d = this.dousha.object, y0 = d.position.y;
    this.busy = 1.1;
    this.tween(1.0, k => { d.position.y = y0 + Math.abs(Math.sin(k * Math.PI * 2)) * 0.35 * (1 - k * 0.4); }, () => { d.position.y = y0; });
    sfx('bounce'); this.after(0.5, () => sfx('bounce'));
  }
  private oneShot(clip: Parameters<Actor['play']>[0], dur: number, then?: () => void) {
    this.busy = dur; this.dousha.play(clip, { loop: false, fade: 0.15 });
    if (then) this.after(dur * 0.6, then);
  }
  private face(p: THREE.Vector3) { const o = this.dousha.object.position; this.dousha.object.rotation.y = Math.atan2(p.x - o.x, p.z - o.z); }
  private near(p: THREE.Vector3, play: (vol: number) => void) {
    const d = this.dousha.object.position.distanceTo(p); const v = THREE.MathUtils.clamp(1.15 - d / 12, 0.15, 1); play(v);
  }
  private floatIcon(kind: IconKind, at: THREE.Vector3) {
    const s = iconSprite(kind, 'none', 0.3); s.position.copy(at); this.scene.add(s);
    const y0 = at.y;
    this.tween(1.2, k => { s.position.y = y0 + k * 0.7; (s.material as THREE.SpriteMaterial).opacity = 1 - k; }, () => { this.scene.remove(s); });
  }
  private puff(at: THREE.Vector3) {
    const g = new THREE.Group(); this.scene.add(g);
    const mat = new THREE.MeshBasicMaterial({ color: 0xfff3e0, transparent: true, opacity: 0.8, depthWrite: false });
    const parts: { m: THREE.Mesh; v: THREE.Vector3 }[] = [];
    for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.06 + rnd() * 0.05, 8, 6), mat); m.position.copy(at); g.add(m); parts.push({ m, v: V3(rnd() - 0.5, rnd() * 0.6, rnd() - 0.5).multiplyScalar(1.4) }); }
    this.tween(0.8, k => { for (const p of parts) { p.m.position.addScaledVector(p.v, 0.016); p.m.scale.setScalar(1 + k * 1.5); } mat.opacity = 0.8 * (1 - k); }, () => this.scene.remove(g));
  }
  private tween(dur: number, fn: (k: number) => void, end?: () => void) { this.tweens.push({ t: 0, dur, fn, end }); }
  private after(sec: number, fn: () => void) { this.tween(sec, () => {}, fn); }

  // ======================================================== HUD
  private buildHud() {
    ensureStyles();
    const h = this.hud = document.createElement('div');
    h.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:25;font-family:system-ui,sans-serif';
    this.host.appendChild(h);
    const el = (style: string, html = '') => { const d = document.createElement('div'); d.style.cssText = style; d.innerHTML = html; h.appendChild(d); return d; };
    // 直播状态：红点 + 眼睛 + 观众数 / 热度条 / 这场直播的进度环
    this.liveEl = el('position:absolute;left:16px;top:14px;display:none;align-items:center;gap:10px');
    this.liveEl.innerHTML = `<div style="display:flex;align-items:center;gap:8px;background:rgba(0,0,0,.45);padding:6px 12px;border-radius:999px;color:#fff;font-weight:800;font-size:18px"><div style="width:12px;height:12px;border-radius:50%;background:#ff4d5e;animation:vpulse 1s infinite"></div><img src="${iconURL('eye', 'none')}" style="width:22px;filter:invert(1)"/><span class="v">7</span></div>`
      + `<div style="display:flex;align-items:center;gap:6px;background:rgba(0,0,0,.35);padding:6px 10px;border-radius:999px"><img src="${iconURL('heart', 'none')}" style="width:20px"/><div style="width:120px;height:10px;border-radius:5px;background:rgba(255,255,255,.2);overflow:hidden"><div class="h" style="height:100%;width:50%;background:#ffd25a;transition:width .2s"></div></div></div>`
      + `<div class="m" style="width:34px;height:34px;border-radius:50%;background:conic-gradient(#ff6b8b 0deg,rgba(255,255,255,.25) 0deg);box-shadow:0 0 0 3px rgba(0,0,0,.25);display:grid;place-items:center"><div style="width:22px;height:22px;border-radius:50%;background:#2a2230"></div></div>`;
    this.viewersEl = this.liveEl.querySelector('.v')!; this.hypeBar = this.liveEl.querySelector('.h')!; this.clockHand = this.liveEl.querySelector('.m')!;
    this.incCol = el('position:absolute;left:16px;top:70px;display:flex;flex-direction:column;gap:8px');
    // 离开
    const ex = el('position:absolute;right:14px;top:12px;width:36px;height:36px;border-radius:50%;background:rgba(0,0,0,.35);display:grid;place-items:center;cursor:pointer;pointer-events:auto',
      '<svg viewBox="0 0 20 20" width="16" height="16"><path d="M4 4l12 12M16 4L4 16" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/></svg>');
    ex.addEventListener('click', () => this.hooks.exit());
    // 交互提示：键帽 + 图标，跟着物体走
    this.promptEl = el('position:absolute;display:none;align-items:center;gap:6px;transform:translate(-50%,-100%);animation:vbob 1.2s infinite');
    // 查看物品的说明（唯一的文字）
    this.cardEl = el('position:absolute;left:50%;bottom:64px;transform:translateX(-50%);max-width:min(80vw,520px);background:#fbf7ef;color:#4a3b33;padding:10px 18px;border-radius:12px;box-shadow:0 6px 24px rgba(0,0,0,.3);font:16px/1.6 "Klee One","KaiTi",serif;display:none');
    // 小室头上的图标
    this.bubbleEl = document.createElement('img'); this.bubbleEl.style.cssText = 'position:absolute;width:46px;height:46px;transform:translate(-50%,-100%);display:none;filter:drop-shadow(0 2px 4px rgba(0,0,0,.3))'; h.appendChild(this.bubbleEl);
    // 手上拿着的东西
    this.carryEl = document.createElement('img'); this.carryEl.style.cssText = 'position:absolute;left:50%;bottom:18px;width:44px;transform:translateX(-50%);display:none'; h.appendChild(this.carryEl);
    // 操作说明（键帽 + 小图）
    this.helpEl = el('position:absolute;left:50%;bottom:16px;transform:translateX(-50%);display:flex;align-items:center;gap:14px;opacity:.85;transition:opacity 1s',
      `<span style="display:flex;gap:3px">${['W', 'A', 'S', 'D'].map(k => keycap(k)).join('')}</span>`
      + `<span style="display:flex;gap:3px;align-items:center">${keycap('E')}<img src="${iconURL('hand')}" style="width:30px"/></span>`
      + `<span style="display:flex;gap:3px;align-items:center">${keycap('Shift', 50)}<svg width="26" height="20" viewBox="0 0 26 20"><path d="M2 10h18M14 4l6 6-6 6" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/></svg></span>`);
    this.finder = el('position:absolute;inset:8%;display:none',
      ['left:0;top:0;border-left:4px solid;border-top:4px solid', 'right:0;top:0;border-right:4px solid;border-top:4px solid', 'left:0;bottom:0;border-left:4px solid;border-bottom:4px solid', 'right:0;bottom:0;border-right:4px solid;border-bottom:4px solid']
        .map(s => `<span style="position:absolute;width:40px;height:40px;${s};border-color:rgba(255,255,255,.9)"></span>`).join('')
      + '<span style="position:absolute;left:12px;top:8px;width:12px;height:12px;border-radius:50%;background:#ff4d5e;animation:vpulse 1s infinite"></span>');
    this.flashEl = el('position:absolute;inset:0;background:#fff;display:none;opacity:0;transition:opacity .5s');
    this.lane = new RhythmLane(this.host, { hit: (p, c) => this.onHit(p, c), miss: () => this.onMiss() });
  }
  private showCard(text: string) { this.cardEl.textContent = text; this.cardEl.style.display = ''; this.cardTimer = 3.5; }
  private bubble(kind: IconKind, sec: number) { this.bubbleEl.src = iconURL(kind); this.bubbleEl.style.display = ''; this.bubbleTimer = sec; }

  // ======================================================== 输入
  private bindInput() {
    const el = this.renderer.domElement;
    const kd = (e: KeyboardEvent) => {
      if (this.cards) return;
      this.keys.add(e.code);
      if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); this.press(); }
      if (e.code === 'Escape') { if (this.seated) this.standUp(); else this.hooks.exit(); }
      if (this.seated && ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) this.standUp();
    };
    const ku = (e: KeyboardEvent) => this.keys.delete(e.code);
    let drag: { x: number; y: number; moved: number } | null = null;
    const pd = (e: PointerEvent) => { drag = { x: e.clientX, y: e.clientY, moved: 0 }; el.setPointerCapture(e.pointerId); };
    const pm = (e: PointerEvent) => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
      if (!this.camOverride) { this.camYaw -= dx * 0.006; this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.004, 0.08, 1.3); }
    };
    const pu = (e: PointerEvent) => {
      if (!drag) return;
      const click = drag.moved < 6; drag = null;
      if (!click) return;
      if (this.phase === 'photo') { this.shutter(); return; }
      if (this.camOverride) return;
      const r = el.getBoundingClientRect();
      const m = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      const ray = new THREE.Raycaster(); ray.setFromCamera(m, this.camera);
      const y = this.dousha.object.position.y, hit = new THREE.Vector3();
      if (ray.ray.intersectPlane(new THREE.Plane(V3(0, 1, 0), -y), hit)) {
        const near = this.nearest();
        if (near && Math.hypot(near.pos.x - hit.x, near.pos.z - hit.z) < 0.7) { this.press(); return; }
        this.goal = hit;
      }
    };
    const wheel = (e: WheelEvent) => { this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.003, 2.2, 8); };
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
    el.addEventListener('pointerdown', pd); el.addEventListener('pointermove', pm); el.addEventListener('pointerup', pu);
    el.addEventListener('wheel', wheel, { passive: true });
    const rs = () => this.resize(); window.addEventListener('resize', rs);
    this.unbind = () => {
      window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('resize', rs);
      el.removeEventListener('pointerdown', pd); el.removeEventListener('pointermove', pm); el.removeEventListener('pointerup', pu); el.removeEventListener('wheel', wheel);
    };
  }
  private press() {
    if (this.phase === 'photo') { this.shutter(); return; }
    if (this.seated) { this.lane.hit(); return; }
    if (this.busy > 0 || this.phase === 'sit' || this.phase === 'done') return;
    const it = this.nearest(); if (it) it.act();
  }
  private nearest() {
    const p = this.dousha.object.position; let best: Inter | null = null, bd = 1e9;
    for (const it of this.inters) {
      if (Math.abs(it.pos.y - p.y) > 1.0 || !it.ok()) continue;
      const d = Math.hypot(it.pos.x - p.x, it.pos.z - p.z);
      if (d < it.r && d < bd) { bd = d; best = it; }
    }
    return best;
  }

  private setupPost() {
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(512, 512), 0.4, 0.5, 0.86));
    this.composer.addPass(new OutputPass());
  }
  resize() {
    const w = this.host.clientWidth || innerWidth, h = this.host.clientHeight || innerHeight;
    this.renderer.setSize(w, h, false); this.composer?.setSize(w, h);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }

  // ======================================================== 地面 / 碰撞
  private heightsAt(x: number, z: number) {
    const out: number[] = [];
    const dx = x - ST.x, dz = z - ST.z, r = Math.hypot(dx, dz), inStair = r < ST.r1;
    for (const f of this.flats) {
      if (x < f.x0 || x > f.x1 || z < f.z0 || z > f.z1) continue;
      if (f.stairHole && inStair) continue;
      out.push(f.y);
    }
    if (inStair && r > ST.r0) {
      let th = Math.atan2(dx, dz); if (th < 0) th += Math.PI * 2;
      for (let k = 0; k < ST.turns; k++) out.push((th / (Math.PI * 2) + k) * FH);
      // 顶端和底端的接缝：多给一小段平台，走过 0° 不会卡住
      if (th < 1.0) out.push(ST.turns * FH);
      if (th > Math.PI * 2 - 1.0) out.push(0);
    }
    return out;
  }
  private ground(x: number, z: number, y: number) {
    let best: number | null = null, bd = 0.42;
    for (const h of this.heightsAt(x, z)) { const d = Math.abs(h - y); if (d < bd) { bd = d; best = h; } }
    return best;
  }
  private collide(p: THREE.Vector3, r: number) {
    for (const o of this.obstacles) {
      if (p.y < o.y - 0.5 || p.y > o.y + 2.4) continue;
      const cx = THREE.MathUtils.clamp(p.x, o.x0, o.x1), cz = THREE.MathUtils.clamp(p.z, o.z0, o.z1);
      const dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz);
      if (d < r) {
        if (d > 1e-5) { p.x = cx + dx / d * r; p.z = cz + dz / d * r; }
        else { // 在盒子里面：沿最近的边推出去
          const opts = [[o.x0 - r - p.x, 0], [o.x1 + r - p.x, 0], [0, o.z0 - r - p.z], [0, o.z1 + r - p.z]];
          opts.sort((a, b) => Math.abs(a[0] + a[1]) - Math.abs(b[0] + b[1])); p.x += opts[0][0]; p.z += opts[0][1];
        }
      }
    }
  }
  private movePlayer(dt: number) {
    const d = this.dousha;
    if (this.seated || this.phase === 'sit' || this.phase === 'photo' || this.phase === 'done') return;
    let ix = 0, iz = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) iz -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) iz += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ix -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ix += 1;
    const dir = new THREE.Vector3();
    if (ix || iz) {
      this.goal = null; this.helpEl.style.opacity = '0';
      const fwd = V3(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw)), right = V3(-fwd.z, 0, fwd.x);
      dir.addScaledVector(fwd, -iz).addScaledVector(right, ix).normalize();
    } else if (this.goal) {
      dir.set(this.goal.x - d.object.position.x, 0, this.goal.z - d.object.position.z);
      if (dir.length() < 0.08) { this.goal = null; dir.set(0, 0, 0); } else dir.normalize();
    }
    const carrying = !!this.carry;
    if (this.busy > 0) return;
    const run = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || (this.streamOn && !this.streamDone);
    if (dir.lengthSq() > 0) {
      const speed = carrying ? 2.0 : run ? 3.0 : 1.4;
      const cur = d.object.position;
      const tryMove = (nx: number, nz: number) => {
        const p = V3(nx, cur.y, nz); this.collide(p, 0.22);
        const g = this.ground(p.x, p.z, cur.y); if (g === null) return false;
        cur.set(p.x, g, p.z); return true;
      };
      const nx = cur.x + dir.x * speed * dt, nz = cur.z + dir.z * speed * dt;
      if (!tryMove(nx, nz) && !tryMove(nx, cur.z)) tryMove(cur.x, nz);
      const target = Math.atan2(dir.x, dir.z);
      let diff = target - d.object.rotation.y; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      d.object.rotation.y += diff * Math.min(1, dt * 12);
      d.play(carrying ? 'Walk_Carry_Loop' : run ? 'Jog_Fwd_Loop' : 'Walk_Loop', { fade: 0.2, speed: carrying ? 1.5 : 1.05 });
    } else d.play(carrying ? 'Walk_Carry_Loop' : 'Idle_Loop', { fade: 0.25, speed: carrying ? 0 : 1 });
  }

  // ======================================================== 镜头 / 楼层显示
  private level() {
    if (this.camOverride && this.seated) return 0;
    if (this.phase === 'sit' || this.phase === 'photo' || this.phase === 'done') return 3;
    return THREE.MathUtils.clamp(Math.floor((this.dousha.object.position.y + 0.3) / FH), 0, 3);
  }
  private updateLevel(force = false) {
    const L = this.level();
    if (L === this.shownLevel && !force) return;
    this.shownLevel = L;
    // 上面的楼层：镜头看不见（layer 1），但仍然给太阳投影
    this.lv.forEach((g, i) => g.traverse(o => o.layers.set(i <= L ? 0 : 1)));
    this.roof.traverse(o => o.layers.set(L >= 3 ? 0 : 1));
    const spots: [number, number, number][][] = [
      [[-3, 2.2, 1.5], [3.6, 2.2, 2.8], [-4.7, 2.1, -3.2], [0.5, 2.2, -2.5]],
      [[-3.5, 2.2, -2.2], [-3.5, 2.2, 2.2], [2.5, 2.2, 1.5], [3.5, 2.2, -3.5]],
      [[-3, 2.2, 0], [4.2, 2.2, 3.0], [0, 2.2, -3], [2, 2.2, 0]],
      [[-3.5, 2.6, 1.8], [0, 2.6, 0], [3.5, 2.4, 0], [-4.6, 2.4, -1.8]],
    ];
    spots[L].forEach((p, i) => this.lights[i].position.set(p[0], LY(L) + p[1], p[2]));
  }
  private updateCamera(dt: number) {
    const d = this.dousha.object.position;
    let pos: THREE.Vector3, look: THREE.Vector3;
    if (this.camOverride) { pos = this.camOverride.pos; look = this.camOverride.look; }
    else {
      look = d.clone().add(V3(0, 1.2, 0));
      pos = V3(look.x + Math.sin(this.camYaw) * Math.cos(this.camPitch) * this.camDist, look.y + Math.sin(this.camPitch) * this.camDist, look.z + Math.cos(this.camYaw) * Math.cos(this.camPitch) * this.camDist);
    }
    const k = Math.min(1, dt * (this.camOverride ? 3 : 7));
    this.camera.position.lerp(pos, k);
    this.camLook.lerp(look, k);
    this.camera.lookAt(this.camLook);
    // 挡在镜头和豆沙之间的墙暂时隐藏（娃娃屋）
    const target = this.camOverride ? look : d.clone().add(V3(0, 1.1, 0));
    const dirv = this.camera.position.clone().sub(target), dist = dirv.length(); dirv.normalize();
    const rc = new THREE.Raycaster(target, dirv, 0.05, dist);
    const L = this.shownLevel;
    for (const oc of this.occluders) {
      if (oc.l > L && !(oc.l === 4 && L >= 3)) continue;
      if (oc.l === 4 && L < 3) continue;
      const hits: THREE.Intersection[] = [];
      oc.obj.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) m.raycast(rc, hits); });
      oc.obj.visible = hits.length === 0;
    }
  }
  private camLook = V3(0, 1.2, 3);

  // ======================================================== 主循环
  start() { this.last = performance.now(); const loop = () => { this.raf = requestAnimationFrame(loop); const now = performance.now(); this.step(Math.min(0.05, (now - this.last) / 1000)); this.last = now; }; loop(); }
  /** 测试用：停掉循环 / 瞬移 / 单步渲染 */
  pause() { cancelAnimationFrame(this.raf); }
  tp(x: number, y: number, z: number, yaw?: number) { this.dousha.object.position.set(x, y, z); if (yaw !== undefined) this.camYaw = yaw; this.dousha.settle(); this.updateLevel(); for (let i = 0; i < 40; i++) this.updateCamera(0.05); }
  frame(n = 1) { for (let i = 0; i < n; i++) this.step(1 / 30); }
  fastForward(sec: number) { this.noRender = true; for (let t = 0; t < sec; t += 1 / 30) this.step(1 / 30); this.noRender = false; }
  private noRender = false;
  step(dt: number) {
    for (const tw of [...this.tweens]) { tw.t += dt; const k = Math.min(1, tw.t / tw.dur); tw.fn(k); if (k >= 1) { this.tweens.splice(this.tweens.indexOf(tw), 1); tw.end?.(); } }
    this.busy = Math.max(0, this.busy - dt);
    this.movePlayer(dt);
    this.updateStream(dt);
    for (const f of this.extraTick) f(dt);
    this.dousha.update(dt); this.shitsu.update(dt);
    // 小室在看不见的楼层时一起藏起来
    this.shitsu.object.visible = this.phase === 'sit' || this.phase === 'photo' || this.phase === 'done' || Math.round(this.shitsu.object.position.y / FH) <= this.shownLevel;
    // 窗、窗帘
    this.winLeaf.rotation.y = -this.winOpen * 1.2 + (this.winOpen > 0 ? Math.sin(performance.now() / 120) * 0.08 : 0);
    for (const [ci, c] of this.curtains.entries()) {
      const p = c.geometry.attributes.position as THREE.BufferAttribute, base = c.geometry.userData.base as Float32Array;
      for (let i = 0; i < p.count; i++) {
        const y = base[i * 3 + 1], low = (0.95 - y) / 1.9;
        p.setZ(i, base[i * 3 + 2] + this.winOpen * low * (0.25 + Math.sin(performance.now() / 180 + y * 3 + ci) * 0.15));
      }
      p.needsUpdate = true;
    }
    // 下播后的小光点
    for (const [i, dot] of this.glowDots.entries()) (dot.material as THREE.MeshBasicMaterial).opacity = 0.35 + 0.35 * Math.sin(performance.now() / 300 - i * 0.6);
    if (this.atticHint.visible) this.atticHint.scale.setScalar(0.5 + Math.sin(performance.now() / 200) * 0.05);
    if (this.thronHint.visible) this.thronHint.position.y = 1.6 + Math.sin(performance.now() / 300) * 0.05;
    this.updateLevel();
    this.updateCamera(dt);
    // HUD：提示、卡片、小室的图标
    const near = this.busy > 0 || this.seated || this.phase !== 'play' && this.phase !== 'after' ? null : this.nearest();
    if (this.phase !== 'photo') {
      if (near) {
        const s = near.pos.clone().add(V3(0, 1.75, 0)).project(this.camera);
        this.promptEl.innerHTML = keycap('E') + `<img src="${iconURL(near.icon)}" style="width:34px;height:34px"/>`;
        this.promptEl.style.left = `${(s.x + 1) / 2 * 100}%`; this.promptEl.style.top = `${(1 - s.y) / 2 * 100}%`; this.promptEl.style.display = 'flex';
      } else this.promptEl.style.display = 'none';
    }
    if (this.cardTimer > 0) { this.cardTimer -= dt; if (this.cardTimer <= 0) this.cardEl.style.display = 'none'; }
    if (this.bubbleTimer > 0) {
      this.bubbleTimer -= dt;
      const hpos = this.shitsu.object.position.clone().add(V3(0, this.shitsu.current.startsWith('Sitting') ? 1.45 : 1.85, 0)).project(this.camera);
      const visible = this.bubbleTimer > 0 && hpos.z < 1 && Math.abs(this.shitsu.object.position.y - this.dousha.object.position.y) < 1.5;
      this.bubbleEl.style.display = visible ? '' : 'none';
      this.bubbleEl.style.left = `${(hpos.x + 1) / 2 * 100}%`; this.bubbleEl.style.top = `${(1 - hpos.y) / 2 * 100}%`;
    }
    if (!this.noRender) this.composer.render();
  }

  dispose() {
    cancelAnimationFrame(this.raf); this.unbind();
    this.lane?.dispose(); this.hud?.remove(); this.cards?.dispose();
    this.scene.traverse(o => { const m = o as THREE.Mesh; m.geometry?.dispose(); });
    this.composer?.dispose(); this.renderer.dispose(); this.renderer.domElement.remove();
  }
}

interface WallOpt { doors?: [number, number][]; wins?: [number, number, number, number][]; mat?: THREE.Material; out?: THREE.Material; }

/** 楼层标记：四个小格从下往上叠，亮的那格是状况所在楼层 */
function floorPips(level: number) {
  return '<div style="display:flex;flex-direction:column-reverse;gap:2px;padding:2px">'
    + [0, 1, 2, 3].map(i => `<div style="width:${i === 3 ? 10 : 14}px;height:6px;border-radius:2px;margin:0 auto;background:${i === level ? '#ffd25a' : 'rgba(255,255,255,.25)'}"></div>`).join('') + '</div>';
}
