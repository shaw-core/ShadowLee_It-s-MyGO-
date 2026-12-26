// ============================================================
// 间章 · 她们的家（日式一户建 + 门外的小镇）——「直播救火」
//
// 房子和街道是 Comicaroid 的 CC BY 模型（见 homeScene.ts）。
// 豆沙坐在厕所门口的椅子上，笔记本放在马桶盖上，对着马桶直播（厕所女王）。
// 坐着时节奏打礼物涨热度；家里和门外会出状况：锅溢了、闹钟响了、窗帘被风吹起来、
// 网线松了、卷纸用完、熊猫从电视柜上掉下来、小室想吃橘子、门铃响了有快递……
// 图标会标出在哪里，跑去处理再赶回来。进度环走满一圈下播，观众峰值决定星星。
// 下播以后和小室坐在沙发上拍一张合照。餐桌上可以随时和小室打牌。
//
// 整段没有字：提示是图标，只有「查看」物品时有一两句说明。
// ============================================================
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Line3 } from 'three';
import { Actor, loadDousha, loadShitsu, rimDir } from './cast';
import { pandaDoll } from './doushaAcc';
import { toon, box, rgeo, loadProp, rnd, ease, loadSkyTex, makeGamingChair, makeBox, makeClock, makeTangerines, makeCrown, makeHeadphones, makeLedStrip, canvasTex } from './props';
import { iconSprite, iconURL, keycap, IconKind } from './icons';
import { RhythmLane, ensureStyles, CROWN_SVG } from './stream';
import { CardGame, COLOR as CARD_COLOR, EMOTE as CARD_EMOTE, ICON as CARD_ICON, COUNTS as CARD_COUNTS } from './cards';
import { CardTable } from './cardTable';
import { openCardMenu, addRecord } from './cardMenu';
import { CarveGame } from './carve';
import { HanamiGame } from './hanami';
import { TenHalfGame } from './tenhalf';
import { StreamRun, openTitle, RunResult, ReactKind } from './danmaku';
import { makeMangaPass, makeGradePass } from './mangaPass';
import { DoushaShip } from './cockpit';
import { loadMeta, Meta } from './streamMeta';
import { makeBouncePass } from './bounce';
import { addLivingDetails } from './roomDetails';
import { lightArea } from './lighting';
import { makeSunShafts, makeContactShadow } from './atmos';
import { INTERLUDE_SHITSU_BARKS as SB, INTERLUDE_EXAMINE as EX } from '../../story/interlude_barks';
import { loadHome, loadArea, HomeScene, AreaId, UP_ORIGIN, FLOOR as F } from './homeScene';
import { STREET_INTERACT_SPOTS } from './streetProps';
import { OutdoorGame } from './outdoor/game';
import { outdoor } from './outdoor/state';
import { makeCat } from './outdoor/placesNear';
import { synthTone, synthNoise, sfx } from '../../core/audio';
import { score } from '../../core/score';

const V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** 太阳相对角色的位置：傍晚低角度，从西南边照进来。改这里要同步改 tools/interlude/bake_home.py */
const SUN_OFS = V3(-14, 10, 10);
const STREAM_LEN = 150;
const R = 0.24, HEIGHT = 1.55;      // 角色碰撞胶囊

export interface VillaHooks { progress(p: number): void; photo(url: string): void; exit(): void; }
interface Inter { pos: THREE.Vector3; r: number; icon: IconKind; ok: () => boolean; act: () => void; }
interface Inc {
  id: string; icon: IconKind; level: number; where: THREE.Vector3;
  active: boolean; t: number; sprite: THREE.Sprite; card?: HTMLDivElement;
  start: () => void; stop: () => void; tick?: (dt: number) => void;
}
type Carry = 'roll' | 'panda' | 'orange' | 'parcel';

// 关键位置（世界坐标，一楼地板 y = F）
/** 二楼卧室入口（北墙门内侧，面朝南窗与房间主体） */
const UP_SPAWN = new THREE.Vector3(0.3, 0, -6.65);
const P = {
  spawn: V3(10.4, F, -2.9),
  // 前门在西墙 x≈6.06、z -7.66~-6.73（模型里的门板）；门里是低一级的玄关（y 0.97），门外是同高的门廊
  doorIn: V3(6.5, F, -7.2), doorOut: V3(5.55, 0.97, -7.2),
  chair: V3(13.25, F, -5.78),                                  // 厕所门口的椅子
  toilet: V3(13.22, F, -7.35),
  sofaD: V3(9.38, F, -4.55), sofaS: V3(9.38, F, -3.75),        // 沙发上两个位置（面朝电视 -x）
  table: V3(11.6, F, -4.1),
  // 楼梯：模型里是一段 U 形楼梯，第一级在 (8.1, -7.95)，往北上、转到东边再折回，顶在 (9.46, -8.65) 接二楼地板
  stairs: V3(8.1, F, -7.45),
};

export class Villa {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(55, 1, 0.05, 400);
  composer!: EffectComposer;
  private home!: HomeScene;
  private sun!: THREE.DirectionalLight; private fill!: THREE.DirectionalLight;
  private raf = 0; private last = 0;
  private keys = new Set<string>();
  private dousha!: Actor; private shitsu!: Actor;
  private camYaw = 1.82; private camPitch = 0.32; private camDist = 3.2;
  private camOverride: { pos: THREE.Vector3; look: THREE.Vector3 } | null = null;
  // 直播时摄像头里的豆沙
  private bouncePass = makeBouncePass();
  private renderPass!: RenderPass; private ship: DoushaShip | null = null;
  private manga = makeMangaPass(); private grade = makeGradePass(); private bloom!: UnrealBloomPass; private mangaTarget = 0; private camShake = 0; private fovKick = 0;
  private faceT = 0; private faceBase: Record<string, number> = {}; private talkT = 0; private runViewers = 7; private grazeCd = 0;
  private inters: Inter[] = [];
  private tweens: { t: number; dur: number; fn: (k: number) => void; end?: () => void }[] = [];
  private busy = 0; private goal: THREE.Vector3 | null = null;
  private carry: { kind: Carry; obj: THREE.Object3D } | null = null;
  private vel = V3(0, 0, 0); private onGround = false;
  private camLook = V3(6.5, F + 1.2, -7);

  // 直播
  private lane!: RhythmLane;
  private streamOn = false; private streamT = 0; private streamDone = false;
  private seated = false;
  private hype = 50; private viewers = 7; private peak = 7;
  private incs: Inc[] = []; private nextInc = 12;
  private studio = new THREE.Group(); private crownOnHead!: THREE.Object3D; private phonesOnHead!: THREE.Object3D;
  private studioCrown!: THREE.Object3D; private studioPhones!: THREE.Object3D;
  private toiletLight!: THREE.PointLight; private leds: THREE.Mesh[] = [];
  private stars = 0;
  private phase: 'play' | 'after' | 'sit' | 'photo' | 'done' = 'play';
  private shitsuSpot = 0;
  private glowDots: THREE.Mesh[] = [];
  private sofaHint!: THREE.Sprite; private thronHint!: THREE.Sprite;
  private examined = new Set<string>();
  private extraTick: ((dt: number) => void)[] = [];
  private cards: CardGame | null = null; private cardTable: CardTable | null = null; private cardHead: (() => void) | null = null;
  private run: StreamRun | null = null; private studioOpen = false; private meta: Meta = loadMeta();
  private lapPanda!: THREE.Group;

  // HUD
  private hud!: HTMLDivElement; private areaFade!: HTMLDivElement; private promptEl!: HTMLDivElement; private cardEl!: HTMLDivElement;
  private liveEl!: HTMLDivElement; private viewersEl!: HTMLSpanElement; private hypeBar!: HTMLDivElement; private clockHand!: HTMLDivElement;
  private incCol!: HTMLDivElement; private bubbleEl!: HTMLImageElement; private carryEl!: HTMLImageElement;
  private finder!: HTMLDivElement; private flashEl!: HTMLDivElement; private helpEl!: HTMLDivElement;
  private cardTimer = 0; private bubbleTimer = 0; private sayEl!: HTMLDivElement; private saying = false;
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
    const homeP = loadHome();
    const castP = Promise.all([loadDousha(), loadShitsu()]);
    this.home = await homeP; this.areas.house = this.home;
    this.scene.add(this.home.root);
    this.hooks.progress(0.35);
    this.buildWorld();
    this.furnish();
    const [d, s] = await castP;
    this.dousha = d; this.shitsu = s;
    this.hooks.progress(0.9);
    d.object.position.copy(P.spawn); d.object.rotation.y = Math.PI;
    this.scene.add(d.object, s.object);
    d.object.add(makeContactShadow(0.4)); s.object.add(makeContactShadow(0.36));
    this.placeShitsu(0);
    d.settle();
    this.setupCrown();
    this.buildIncidents();
    this.buildHud();
    this.setupPost();
    this.applyAreaLights(this.area);
    this.bindInput();
    this.resize();
    this.updateCamera(0.1);
    this.hooks.progress(1);
  }

  // ======================================================== 世界：天、光
  private hemi!: THREE.HemisphereLight;
  skyMat!: THREE.MeshBasicMaterial; private skyMesh!: THREE.Mesh;
  /** 室外玩法（入口、地铁、彩蛋、小游戏、天色） */
  outdoor!: OutdoorGame;
  private homeCat: THREE.Group | null = null;
  private shaftStrength = 0;
  /** 挂历即时换光，不重置交互、镜头或小游戏。 */
  refreshLighting() {
    const look = lightArea(this.scene, this.home, this.area, outdoor().mode, {
      hemi: this.hemi, fill: this.fill, sun: this.sun, sky: this.skyMat,
    });
    this.renderer.toneMappingExposure = look.exposure;
    this.grade.uniforms.warmth.value = look.warmth;
    this.shaftStrength = look.shafts;
  }
  private applyAreaLights(id: AreaId) {
    this.refreshLighting();
    const inHouse = id === 'house';
    if (this.thronHint) this.thronHint.visible = inHouse && !this.seated && !this.run && (this.phase === 'play' || this.phase === 'after');
    if (this.sofaHint) this.sofaHint.visible = inHouse && this.phase === 'after';
    for (const dot of this.glowDots) dot.visible = inHouse;
    this.outdoor?.applyArea(id);
    // 跟回家的流浪猫睡在沙发上
    if (inHouse && outdoor().catHome && !this.homeCat) { this.homeCat = makeCat(0x9a9aa2); this.homeCat.position.set(9.55, F + 0.43, -4.35); this.homeCat.rotation.y = 0.6; this.homeCat.scale.setScalar(0.95); this.scene.add(this.homeCat); }
    if (this.homeCat) this.homeCat.visible = inHouse;
    if (inHouse) { const line = this.outdoor?.canBark(); if (line) setTimeout(() => this.say([line]), 1200); }
  }
  private buildWorld() {
    this.scene.background = new THREE.Color(0x8fa6d8);
    this.scene.fog = new THREE.Fog(0xc8b8c8, 60, 180);
    const skyMat = new THREE.MeshBasicMaterial({ side: THREE.BackSide, toneMapped: false, fog: false });
    skyMat.map = loadSkyTex(t => { skyMat.map = t; skyMat.needsUpdate = true; });
    const sky = new THREE.Mesh(new THREE.CylinderGeometry(150, 150, 110, 48, 1, true), skyMat);
    sky.position.y = 32; this.scene.add(sky); this.skyMat = skyMat; this.skyMesh = sky;
    // 人景分离：一楼的墙和家具是烘焙好的光影（不吃这里的灯），这些灯主要照角色和道具
    //  - 太阳：傍晚低角度的暖光，方向和烘焙一致（SUN_OFS），投软阴影——站到窗边的光斑里会被照亮
    //  - 天光：很低的冷暖半球光，只托住暗部
    //  - 补光：跟着镜头的柔和正面光（不投影），屋里没被太阳照到时角色也不会黑成一团
    this.hemi = new THREE.HemisphereLight(0xd8e0ff, 0xa08878, 0.6); this.scene.add(this.hemi);
    const sun = new THREE.DirectionalLight(0xffd8b4, 2.2);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
    Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 90 });
    this.scene.add(sun, sun.target); this.sun = sun;
    this.fill = new THREE.DirectionalLight(0xf6f4ff, 1.15);
    this.scene.add(this.fill, this.fill.target);
  }

  // ======================================================== 小工具：在家具表面放东西
  /** 从上往下找 (x, z) 处的表面高度（maxY 以下第一个） */
  private surfaceY(x: number, z: number, maxY = F + 1.6) {
    const ray = new THREE.Ray(V3(x, maxY, z), V3(0, -1, 0));
    const hit = this.home.bvh.raycastFirst(ray, THREE.DoubleSide);
    return hit ? hit.point.y : F;
  }
  private put(o: THREE.Object3D, x: number, z: number, ry = 0, maxY?: number, dy = 0) {
    o.position.set(x, this.surfaceY(x, z, maxY) + dy, z); o.rotation.y = ry; this.scene.add(o);
    o.traverse(c => { const m = c as THREE.Mesh; if (m.isMesh) { m.castShadow = m.receiveShadow = true; } });
    return o;
  }

  private pot!: THREE.Group; private steam: THREE.Mesh[] = [];
  private alarm!: THREE.Group; private router!: THREE.Group; private routerLed!: THREE.Mesh;
  private holderRoll!: THREE.Mesh; private panda!: THREE.Group; private pandaHome = V3(0, 0, 0);
  private winOpen = 0; private curtains: THREE.Mesh[] = [];
  private shafts!: ReturnType<typeof makeSunShafts>;
  private bowl!: THREE.Object3D; private parcel!: THREE.Object3D; private parcelSpot = V3(4.55, 0.82, -6.25);

  // ======================================================== 家里的小东西（MV 物件 + 直播间）
  private furnish() {
    addLivingDetails(this.home.root);
    // ---- 厕所直播间：马桶盖放下当桌子，笔记本对着门口；门口一把椅子 ----
    const st = this.studio; this.scene.add(st);
    const seatY = this.surfaceY(P.toilet.x, P.toilet.z, F + 0.75);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.03, 28), toon(0x6fa6ee)); lid.scale.z = 1.15; lid.position.set(P.toilet.x, seatY + 0.03, P.toilet.z + 0.02); st.add(lid);
    const lap = new THREE.Group();
    lap.add(box(0.34, 0.018, 0.24, 0xd8dce4, 0, 0.009, 0));
    const lidL = new THREE.Group(); lidL.position.set(0, 0.018, -0.12); lidL.rotation.x = -0.32;
    lidL.add(box(0.34, 0.23, 0.012, 0xd8dce4, 0, 0.115, 0));
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.2), new THREE.MeshBasicMaterial({ toneMapped: false, map: canvasTex(256, 160, c => {
      const gr = c.createLinearGradient(0, 0, 256, 160); gr.addColorStop(0, '#2b3d7a'); gr.addColorStop(1, '#6fa6ee'); c.fillStyle = gr; c.fillRect(0, 0, 256, 160);
      c.fillStyle = 'rgba(255,255,255,0.18)'; c.fillRect(14, 14, 150, 110);
      c.fillStyle = 'rgba(255,255,255,0.85)'; for (let i = 0; i < 8; i++) c.fillRect(176, 18 + i * 16, 20 + rnd() * 54, 6);
      c.fillStyle = '#ff5a6a'; c.beginPath(); c.arc(24, 24, 6, 0, 7); c.fill();
    }) }));
    scr.position.set(0, 0.115, 0.007); lidL.add(scr); lap.add(lidL);
    lap.position.set(P.toilet.x, seatY + 0.045, P.toilet.z + 0.04); st.add(lap);
    // 桌面麦克风
    const mic = new THREE.Group();
    mic.add(box(0.08, 0.012, 0.08, 0x2a2a32, 0, 0.006, 0));
    mic.add(box(0.012, 0.15, 0.012, 0x9aa0aa, 0, 0.08, 0));
    const mh = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.05, 6, 16), toon(0x35353d)); mh.position.set(0, 0.18, 0.01); mh.rotation.x = 0.45; mic.add(mh);
    mic.position.set(P.toilet.x - 0.14, seatY + 0.045, P.toilet.z + 0.17); mic.rotation.y = 0.2; st.add(mic);
    // 水箱上：耳机、王冠
    const tankY = this.surfaceY(P.toilet.x, -7.8, F + 1.2);
    this.studioPhones = makeHeadphones(); this.studioPhones.position.set(P.toilet.x - 0.1, tankY + 0.1, -7.8); this.studioPhones.rotation.z = 0.25; st.add(this.studioPhones);
    this.studioCrown = makeCrown(); this.studioCrown.position.set(P.toilet.x + 0.12, tankY + 0.03, -7.8); st.add(this.studioCrown);
    // 环形补光灯（厕所角落，照着门口）
    st.add(box(0.02, 1.35, 0.02, 0x30303a, 13.52, F + 0.68, -7.72));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.02, 10, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff6e8).multiplyScalar(2.2), toneMapped: false }));
    ring.position.set(13.48, F + 1.38, -7.7); st.add(ring);
    // 灯带（门框上沿）
    for (const [c, z] of [[0xff7ab0, -6.29], [0x6fa6ee, -6.27]] as const) { const led = makeLedStrip(0.66, c); led.position.set(13.26, F + 2.2, z); st.add(led); this.leds.push(led); }
    // 椅子（精致版粉色电竞椅，背对客厅，面朝厕所）
    const chair = makeGamingChair();
    chair.position.set(P.chair.x, F, P.chair.z + 0.05); st.add(chair);
    st.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) m.castShadow = true; });
    this.toiletLight = new THREE.PointLight(0xffd8f0, 0.25, 4, 1.6); this.toiletLight.position.set(13.25, F + 2.0, -5.3); this.scene.add(this.toiletLight);
    // 厕所墙上的卷纸
    this.holderRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.1, 16), toon(0xffffff)); this.holderRoll.rotation.x = Math.PI / 2;
    this.holderRoll.position.set(12.93, F + 0.68, -6.94); this.holderRoll.rotation.set(0, 0, Math.PI / 2); this.scene.add(this.holderRoll);
    // 洗衣机上的一摞卷纸（拿去补）
    const rolls = new THREE.Group();
    for (let i = 0; i < 6; i++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.1, 14), toon(0xffffff)); r.position.set((i % 3) * 0.12 - 0.12, Math.floor(i / 3) * 0.1 + 0.05, 0); rolls.add(r); }
    this.put(rolls, 14.95, -5.3, 0);

    // ---- 厨房：锅 ----
    this.pot = new THREE.Group();
    loadProp('pot_enamel_01', 0.3).then(o => this.pot.add(o));
    this.put(this.pot, 11.58, -7.35, 0);
    for (let i = 0; i < 6; i++) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
      this.scene.add(s); this.steam.push(s);
    }
    // ---- 餐桌：一碗橘子、剪刀 ----
    this.bowl = makeTangerines(); this.put(this.bowl, 11.85, -4.05, 0.3);
    // ---- 熊猫闹钟（停在七点）挂在厨房墙上 ----
    const clock = makeClock(); clock.position.set(10.6, F + 1.95, -7.6); this.scene.add(clock);
    // ---- 东墙柜子上：闹钟（会响的那只） ----
    this.alarm = makeClock(); this.alarm.scale.setScalar(0.85); this.put(this.alarm, 13.86, -2.9, -Math.PI / 2, F + 1.6, 0.15);
    // ---- 电视柜：路由器、窗台熊猫 ----
    this.router = new THREE.Group();
    this.router.add(box(0.3, 0.05, 0.2, 0xf4f4f8, 0, 0.025, 0));
    for (const s of [-1, 1]) { const ant = box(0.015, 0.18, 0.015, 0xf4f4f8, s * 0.12, 0.12, -0.08); ant.rotation.z = s * 0.2; this.router.add(ant); }
    this.routerLed = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), new THREE.MeshBasicMaterial({ color: 0x5aff8a, toneMapped: false })); this.routerLed.position.set(0.08, 0.052, 0.1); this.router.add(this.routerLed);
    this.put(this.router, 7.65, -4.85, Math.PI / 2, F + 1.0);
    // 电视柜上的毛绒熊猫：优先加载真实 CC0 模型 plush-panda-toy.glb，加载前用程序熊猫兜底
    this.panda = new THREE.Group();
    const fallbackPanda = pandaDoll(0.13);
    fallbackPanda.position.y = 0.1;
    const glasses = new THREE.Group();
    for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.01, 14), toon(0x1a1a22)); l.rotation.x = Math.PI / 2; l.position.set(s * 0.032, 0, 0); glasses.add(l); }
    glasses.position.set(0, 0.115, 0.06); fallbackPanda.add(glasses);
    this.panda.add(fallbackPanda);
    loadProp('plush-panda-toy', 0.26).then(o => {
      const b = new THREE.Box3().setFromObject(o);
      o.position.y -= b.min.y;
      fallbackPanda.visible = false;
      this.panda.add(o);
    }).catch(() => { /* 保持程序熊猫兜底 */ });
    this.put(this.panda, 7.65, -3.25, Math.PI / 2, F + 1.0, 0.0); this.pandaHome.copy(this.panda.position);
    // ---- 玄关、客厅角落：爪印纸箱 ----
    for (const [x, z, w, h, d, r, ic] of [[7.6, -2.6, 0.6, 0.45, 0.5, 0.2, 'paw']] as const) {
      const b = makeBox(w, h, d, ic); this.put(b, x, z, r, F + 0.3);
    }
    // ---- 客厅南窗：窗帘（会被风吹起来） ----
    const curtainMat = new THREE.MeshToonMaterial({ color: 0xf6e2c8, side: THREE.DoubleSide });
    for (const x of [9.35, 13.55]) {
      const geo = new THREE.PlaneGeometry(0.6, 2.1, 12, 8);
      const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 40) * 0.03);
      geo.computeVertexNormals(); geo.userData.base = (p.array as Float32Array).slice();
      const c = new THREE.Mesh(geo, curtainMat); c.position.set(x, F + 1.1, -2.05); c.castShadow = true; this.scene.add(c); this.curtains.push(c);
    }
    // ---- 客厅的几件真实道具（Poly Haven CC0）：绿植、台灯、手柄；厕所直播间的小黄鸭 ----
    loadProp('potted_plant_02', 0.95).then(o => this.put(o, 8.9, -2.25, 0.6));
    loadProp('desk_lamp_arm_01', 0.62).then(o => this.put(o, 7.62, -3.55, Math.PI * 0.6, F + 1.0));
    loadProp('gamepad', 0.22).then(o => this.put(o, 7.7, -4.3, 0.4, F + 1.0));
    loadProp('rubber_duck_toy', 0.11).then(o => this.put(o, P.toilet.x - 0.27, -7.82, 0.5, F + 1.2));
    // ---- 南边落地窗照进来的光柱 + 灰尘 ----
    this.shafts = makeSunShafts([9.3, 10.88, 12.01, 12.79].map((x0, i) => ({ x0, x1: [10.85, 11.74, 12.76, 13.55][i], y0: 1.16, y1: 3.27, z: -1.76 })), SUN_OFS, F);
    this.scene.add(this.shafts.group);
    // ---- 门外的快递（门铃响了才出现） ----
    this.parcel = makeBox(0.45, 0.32, 0.38, 'paw'); this.parcel.visible = false;
    this.put(this.parcel, this.parcelSpot.x, this.parcelSpot.z, 0.4, 1.5);
    this.parcelSpot.y = this.parcel.position.y;
    // 门口外的落脚点：从门廊顶下面往下找地面
    P.doorOut.y = this.surfaceY(P.doorOut.x, P.doorOut.z, F + 0.8);
  }

  // ======================================================== 演员
  private shitsuSpots = [
    { p: P.sofaS, ry: -Math.PI / 2, clip: 'Sitting_Idle_Loop' as const },                 // 沙发
    { p: V3(11.6, F, -4.72), ry: 0, clip: 'Sitting_Idle_Loop' as const },                  // 餐桌北侧
    { p: V3(11.4, F, -6.6), ry: Math.PI, clip: 'Idle_Talking_Loop' as const },             // 厨房
    { p: V3(12.0, F, -2.6), ry: Math.PI, clip: 'Idle_Loop' as const },                     // 南窗前
    { p: V3(7.2, F, -6.9), ry: Math.PI / 2, clip: 'Idle_Loop' as const },                  // 玄关
  ];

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
  private placeShitsu(i: number) {
    const sp = this.shitsuSpots[i]; this.shitsuSpot = i;
    const s = this.shitsu.object; s.position.copy(sp.p); s.rotation.y = sp.ry;
    if (sp.clip === 'Sitting_Idle_Loop' && i === 0) s.position.add(V3(0.08, 0, 0));
    this.shitsu.play(sp.clip, { fade: 0 }); this.shitsu.settle();
    // 坐着的时候怀里抱一只熊猫（裙子坐下会张开，熊猫正好挡在腿上）
    if (!this.lapPanda) { this.lapPanda = pandaDoll(0.17); this.lapPanda.position.set(0, 0.6, 0.3); this.shitsu.object.add(this.lapPanda); }
    this.lapPanda.visible = sp.clip === 'Sitting_Idle_Loop';
  }
  private inter(pos: THREE.Vector3, r: number, icon: IconKind, ok: () => boolean, act: () => void) { this.inters.push({ pos, r, icon, ok, act }); }
  private examine(id: string, pos: THREE.Vector3, r: number, text: string | (() => string), icon: IconKind = 'eye') {
    const area = id.startsWith('up') ? 'up' : 'house';
    this.inter(pos, r, icon, () => this.area === area && !this.carry, () => { this.examined.add(id); this.showCard(typeof text === 'string' ? text : text()); this.face(pos); this.oneShot('Interact', 0.8); });
  }
  private makeOrange() { const g = new THREE.Group(); const o = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), toon(0xf08a24)); o.scale.y = 0.85; g.add(o); const lf = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 4), toon(0x4f9a4a)); lf.position.y = 0.045; lf.scale.set(1.6, 0.5, 0.8); g.add(lf); return g; }
  private pickUp(kind: Carry, obj: THREE.Object3D) {
    this.carry = { kind, obj };
    this.dousha.object.add(obj); obj.position.set(0, kind === 'panda' ? 0.85 : 0.95, 0.3); obj.rotation.set(0, 0, 0);
    obj.traverse(o => { o.layers.set(0); });
    this.carryEl.src = iconURL(kind === 'roll' ? 'paper' : kind === 'parcel' ? 'paw' : kind); this.carryEl.style.display = '';
    sfx('pat');
  }
  private dropCarry() {
    if (!this.carry) return;
    const { kind, obj } = this.carry; this.carry = null; this.carryEl.style.display = 'none';
    if (kind === 'panda') {
      this.scene.attach(obj);
      const from = obj.position.clone(), to = this.pandaHome.clone();
      this.tween(0.5, k => { obj.position.lerpVectors(from, to, ease(k)); obj.position.y += Math.sin(k * Math.PI) * 0.15; obj.rotation.set(0, Math.PI / 2 * k, 0); });
    } else if (kind === 'parcel') {
      this.scene.attach(obj);
      const from = obj.position.clone(), to = V3(7.3, F, -6.3);
      this.tween(0.5, k => { obj.position.lerpVectors(from, to, ease(k)); obj.position.y += Math.sin(k * Math.PI) * 0.15; });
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
    const lines = (SB.incident as Record<string, readonly string[]>)[inc.id]; if (lines) this.say(lines, 3);
    inc.card = document.createElement('div');
    inc.card.style.cssText = 'display:flex;align-items:center;gap:6px;background:rgba(30,22,40,.6);border-radius:14px;padding:4px 10px 4px 4px;box-shadow:0 2px 8px rgba(0,0,0,.3)';
    inc.card.innerHTML = `<img src="${iconURL(inc.icon, '#ff6b6b')}" style="width:48px;height:48px;flex:none;animation:vshake .4s infinite"/>` + '<div style="width:44px;height:6px;border-radius:3px;background:rgba(255,255,255,.2);overflow:hidden"><div class="t" style="height:100%;width:0;background:#ffd25a"></div></div>';
    this.incCol.appendChild(inc.card);
    synthTone(880, 0.12, 'square', 0.05); synthTone(660, 0.16, 'square', 0.05, undefined, 0.12);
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
    for (const [i, l] of this.leds.entries()) (l.material as THREE.MeshBasicMaterial).color.setHSL((hue + i * 0.3) % 1, 0.8, 0.55 + this.hype / 400).multiplyScalar(2.4);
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
  private shutter() {
    if (this.phase !== 'photo') return;
    this.phase = 'done'; this.finder.style.display = 'none'; this.promptEl.style.display = 'none';
    this.hud.style.visibility = 'hidden';
    this.renderScene();
    const url = this.renderer.domElement.toDataURL('image/jpeg', 0.92);
    this.hud.style.visibility = '';
    this.flashEl.style.display = ''; this.flashEl.style.opacity = '1';
    synthNoise(0.08, 0.12, 3000, 1); synthTone(1200, 0.05, 'square', 0.04, undefined, 0.05);
    setTimeout(() => { this.flashEl.style.opacity = '0'; }, 80);
    setTimeout(() => this.hooks.photo(url), 500);
  }
  private bounce() {
    const d = this.dousha.object, y0 = d.position.y;
    this.busy = 1.1;
    this.tween(1.0, k => { d.position.y = y0 + Math.abs(Math.sin(k * Math.PI * 2)) * 0.35 * (1 - k * 0.4); }, () => { d.position.y = y0; });
    sfx('bounce'); this.after(0.5, () => sfx('bounce'));
    if (Math.random() < 0.6) this.after(0.6, () => this.say(SB.sofaBounce));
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
    this.promptEl = el('position:absolute;display:none;align-items:center;gap:6px;transform:translate(-50%,-100%);animation:vbob 1.2s infinite;pointer-events:auto;cursor:pointer');
    this.promptEl.addEventListener('click', () => this.press());
    // 查看物品的说明（唯一的文字）
    this.cardEl = el('position:absolute;left:50%;bottom:64px;transform:translateX(-50%);max-width:min(80vw,520px);background:#fbf7ef;color:#4a3b33;padding:10px 18px;border-radius:12px;box-shadow:0 6px 24px rgba(0,0,0,.3);font:16px/1.6 "Klee One","KaiTi",serif;display:none');
    // 小室头上的图标
    this.bubbleEl = document.createElement('img'); this.bubbleEl.style.cssText = 'position:absolute;width:46px;height:46px;transform:translate(-50%,-100%);display:none;filter:drop-shadow(0 2px 4px rgba(0,0,0,.3))'; h.appendChild(this.bubbleEl);
    this.sayEl = document.createElement('div');
    this.sayEl.style.cssText = 'position:absolute;transform:translate(-50%,-100%);display:none;max-width:260px;padding:6px 12px;border-radius:14px;background:#fffaf2;color:#4a3b33;font:700 15px/1.45 "Klee One",system-ui;box-shadow:0 3px 10px rgba(0,0,0,.25);white-space:nowrap;pointer-events:none';
    h.appendChild(this.sayEl);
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
    this.areaFade = el('position:absolute;inset:0;display:grid;place-items:center;background:#1b1622;opacity:0;transition:opacity .22s ease-in-out');
    this.lane = new RhythmLane(this.host, { hit: (p, c) => this.onHit(p, c), miss: () => this.onMiss() });
  }
  private showCard(text: string) { this.cardEl.textContent = text; this.cardEl.style.display = ''; this.cardTimer = 3.5; }
  private bubble(kind: IconKind, sec: number) { this.bubbleEl.src = iconURL(kind); this.bubbleEl.style.display = ''; this.sayEl.style.display = 'none'; this.saying = false; this.bubbleTimer = sec; }
  /** 小室头顶的短句（story/interlude_barks.ts）；同一时间只显示一句，盖掉图标气泡 */
  private say(lines: readonly string[], sec = 2.8) {
    if (!lines.length) return;
    this.sayEl.textContent = lines[Math.floor(Math.random() * lines.length)];
    this.sayEl.style.display = ''; this.bubbleEl.style.display = 'none'; this.bubbleTimer = sec; this.saying = true;
  }
  private bindInput() {
    const el = this.renderer.domElement;
    const kd = (e: KeyboardEvent) => {
      if (this.cards || this.cardTable || this.run || this.studioOpen) return;
      if (this.outdoor.menuKey(e) || this.transitioning) return;
      this.keys.add(e.code);
      if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (!e.repeat || this.seated) this.press(); }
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
      if (!click || this.transitioning || this.outdoor.lock) return;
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
    const blur = () => { this.keys.clear(); this.goal = null; drag = null; };
    window.addEventListener('blur', blur);
    const rs = () => this.resize(); window.addEventListener('resize', rs);
    this.unbind = () => {
      window.removeEventListener('blur', blur);
      window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('resize', rs);
      el.removeEventListener('pointerdown', pd); el.removeEventListener('pointermove', pm); el.removeEventListener('pointerup', pu); el.removeEventListener('wheel', wheel);
    };
  }
  private press() {
    if (this.transitioning || this.outdoor?.onPress() || this.outdoor?.lock) return;
    if (this.phase === 'photo') { this.shutter(); return; }
    if (this.seated) { this.lane.hit(); return; }
    if (this.busy > 0 || this.phase === 'sit' || this.phase === 'done') return;
    const it = this.nearest(); if (it) { this.goal = null; it.act(); }
  }
  private nearest() {
    const p = this.dousha.object.position; let best: Inter | null = null, bd = 1e9;
    for (const it of this.inters) {
      if (!it.ok() || Math.abs(it.pos.y - p.y) > 1.0) continue;
      const d = Math.hypot(it.pos.x - p.x, it.pos.z - p.z);
      if (d < it.r && d < bd) { bd = d; best = it; }
    }
    return best;
  }
  private setupPost() {
    // 后期管线：HDR（半浮点）+ WebGL2 4× MSAA 的离屏缓冲 → 接触阴影与回光 → 高阈值辉光 → 色调映射 → 暖调暗角 + 冲击波扭曲 → 漫画网点
    //  - 辉光阈值 1.34（线性亮度）：只有灯带、补光环、弹幕、激光、窗边阳光这些 HDR 高光会发光，皮肤和白墙不会被糊白
    const sz = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    const rt = new THREE.WebGLRenderTarget(sz.x, sz.y, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(sz.x, sz.y) });
    this.composer = new EffectComposer(this.renderer, rt);
    this.renderPass = new RenderPass(this.scene, this.camera); this.composer.addPass(this.renderPass);
    this.composer.addPass(this.bouncePass);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(sz.x / 2, sz.y / 2), 0.31, 0.36, 1.34);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.composer.addPass(this.grade);
    this.composer.addPass(this.manga);
  }
  private renderScene() {
    this.bouncePass.enabled = this.renderPass.scene === this.scene && !this.cardTable && !this.run;
    if (this.bouncePass.enabled) {
      const u = this.bouncePass.uniforms, { near, far, projectionMatrix } = this.camera;
      u.tDepth.value = this.composer.readBuffer.depthTexture;
      u.frustum.value.set(1 / projectionMatrix.elements[0], 1 / projectionMatrix.elements[5], near, far);
      u.strength.value = this.area === 'house' ? 0.5 : 1;
    }
    this.composer.render();
  }
  resize() {
    const w = this.host.clientWidth || innerWidth, h = this.host.clientHeight || innerHeight;
    this.renderer.setSize(w, h, false); this.composer?.setSize(w, h); this.manga.uniforms.res.value.set(w, h); this.grade.uniforms.aspect.value = w / h; this.ship?.resize(w, h); this.shafts?.setViewport(h);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }
  start() { this.last = performance.now(); const loop = () => { this.raf = requestAnimationFrame(loop); const now = performance.now(); this.step(Math.min(0.05, (now - this.last) / 1000)); this.last = now; }; loop(); }
  pause() { cancelAnimationFrame(this.raf); }
  frame(n = 1) { for (let i = 0; i < n; i++) this.step(1 / 30); }
  fastForward(sec: number) { this.noRender = true; for (let t = 0; t < sec; t += 1 / 30) this.step(1 / 30); this.noRender = false; }

  private buildIncidents() {
    this.outdoor = new OutdoorGame(this); this.outdoor.setup();
    // ---- 查看（唯一出现文字的地方）----
    this.examine('clock', V3(10.6, F, -6.9), 0.7, EX.clock);
    this.examine('boxes', V3(7.9, F, -3.0), 0.7, EX.boxes);
    this.examine('tv', V3(8.3, F, -4.1), 0.6, EX.tv);
    // 上二楼：二楼是精装卧室，走到楼梯口按 E 切换
    this.inter(P.stairs, 0.85, 'hand', () => this.area === 'house' && !this.carry, () => this.goArea('up', UP_ORIGIN.clone().add(UP_SPAWN), 0));
    this.inter(UP_ORIGIN.clone().add(V3(0.3, 0, -8.35)), 0.85, 'hand', () => this.area === 'up', () => this.goArea('house', P.stairs.clone().add(V3(0, 0, 0.4)), 0));
    this.examine('bath', V3(14.4, F, -6.6), 0.7, EX.bath);
    // 床——一楼沙发上蹦一下
    this.inter(V3(9.9, F, -4.2), 0.5, 'bed', () => this.area === 'house' && !this.carry && this.phase === 'play' && this.shitsuSpot !== 0, () => this.bounce());
    // 冰箱（厨房最里面）：拿橘子
    this.inter(V3(10.1, F, -6.7), 0.6, 'fridge', () => this.area === 'house' && !this.carry, () => {
      this.face(V3(10.1, F, -7.4)); this.oneShot('Chest_Open', 0.9, () => this.pickUp('orange', this.makeOrange()));
    });
    // 王座（厕所门口的椅子）
    this.inter(V3(P.chair.x, F, P.chair.z + 0.55), 0.7, 'crown', () => this.area === 'house' && !this.carry && !this.seated && !this.run && (this.phase === 'play' || this.phase === 'after'), () => this.sitThrone());
    this.thronHint = iconSprite('crown', '#fffaf0', 0.36); this.thronHint.position.set(P.chair.x, F + 1.75, P.chair.z); this.scene.add(this.thronHint);

    // 二楼精装卧室 5 处真实坐标互动（x ∈ [-2.4, 2.4], z ∈ [-8.6, -3.8]）
    const up = (x: number, z: number) => UP_ORIGIN.clone().add(V3(x, 0, z));
    const exAny = EX as Record<string, string>;
    this.inter(up(0.45, -5.2), 0.95, 'bed', () => this.area === 'up' && !this.carry, () => {
      this.examined.add('upBed');
      this.showCard(exAny.upBed ?? '软乎乎的双人床。床头靠着一只毛绒熊猫，怎么蹭都不塌。');
      this.face(up(1.4, -5.2));
      this.bounce();
    });
    this.examine('upDesk', up(-1.55, -6.1), 0.9, exAny.upDesk ?? '二楼的电脑桌。直播预览画面还开着，便签上歪歪扭扭画了颗蓝星星。');
    this.examine('upBooks', up(1.65, -8.05), 0.85, exAny.upBooks ?? '一排漫画和设定集。最上面那格留着给两人的合影。');
    this.examine('upWardrobe', up(-1.6, -7.95), 0.85, exAny.upWardrobe ?? '挂满宝蓝色外套和奶油色毛衣，衣架都快挤不下了。');

    // 门外街道 3 处轻互动（红邮筒 / 傍晚发光自动贩卖机 / 街角公交站牌）
    this.inter(STREET_INTERACT_SPOTS.postbox, 1.0, 'eye', () => this.area === 'street' && !this.carry, () => {
      if (this.outdoor?.postbox()) { this.face(STREET_INTERACT_SPOTS.postbox); return; }   // 晚上：翻到粉丝来信
      this.examined.add('streetPostbox');
      this.showCard(exAny.streetPostbox ?? '路口的老式圆筒红邮筒。上次寄给粉丝的明信片就是在这儿投的。');
      this.face(STREET_INTERACT_SPOTS.postbox);
      this.oneShot('Interact', 0.7);
    });
    this.inter(STREET_INTERACT_SPOTS.vending, 1.15, 'hand', () => this.area === 'street' && !this.carry, () => {
      // 第一次是查看；之后每按一次投 1 枚熊猫币扭一罐
      if (this.examined.has('streetVending')) { this.face(STREET_INTERACT_SPOTS.vending.clone().add(V3(0.6, 0, 0))); this.outdoor.gacha(); return; }
      setTimeout(() => this.outdoor?.hint('再按 E 投币扭一罐（1 枚熊猫币）'), 2400);
      this.examined.add('streetVending');
      this.showCard(exAny.streetVending ?? '傍晚亮着暖灯的自动贩卖机。最上排那罐蓝白包装的汽水，越看越眼熟。');
      this.face(STREET_INTERACT_SPOTS.vending.clone().add(V3(0.6, 0, 0)));
      this.oneShot('Interact', 0.7);
      // 模拟投币 + 易拉罐咚铛落下的清脆反馈音效
      synthTone(1320, 0.07, 'sine', 0.06);
      synthTone(1760, 0.09, 'sine', 0.05, undefined, 0.08);
      synthTone(240, 0.14, 'triangle', 0.08, 120, 0.34);
    });
    this.inter(STREET_INTERACT_SPOTS.busStop, 1.1, 'eye', () => this.area === 'street' && !this.carry && !this.outdoor?.busWaiting, () => {
      this.examined.add('streetBusStop');
      this.showCard(exAny.streetBusStop ?? '街角公交站牌。末班车还早，吹会儿傍晚的风也不错。');
      this.face(STREET_INTERACT_SPOTS.busStop);
      this.oneShot('Interact', 0.7);
    });

    // 出门：外面的街道是单独的场景，第一次出门时才加载
    this.inter(P.doorIn, 0.85, 'hand', () => this.area === 'house' && this.carry?.kind !== 'parcel', () => this.goArea('street', P.doorOut.clone().add(V3(-0.35, 0, 0)), -Math.PI / 2));
    this.inter(P.doorOut, 0.9, 'hand', () => this.area === 'street', () => this.goArea('house', P.doorIn.clone().add(V3(0.35, 0, 0)), Math.PI / 2).then(arrived => { if (arrived) this.say(SB.returnHome); }));
    // 餐桌：和小室打牌
    this.inter(V3(11.6, F, -3.35), 0.7, 'cards', () => this.area === 'house' && !this.carry && !this.seated && !this.cards && !this.cardTable && (this.phase === 'play' || this.phase === 'after'), () => {
      if (this.shitsuSpot !== 1) { this.puff(this.shitsu.object.position.clone().add(V3(0, 0.8, 0))); this.placeShitsu(1); }
      this.face(P.table); this.goal = null; this.keys.clear();
      this.startCards();
    });

    // ---- 状况 ----
    const mk = (id: string, icon: IconKind, where: THREE.Vector3, start: () => void, stop: () => void, tick?: (dt: number) => void): Inc => {
      const sprite = iconSprite(icon, '#ff6b6b', 0.42); sprite.position.copy(where); sprite.visible = false; this.scene.add(sprite);
      const inc: Inc = { id, icon, level: 0, where, active: false, t: 0, sprite, start, stop, tick };
      this.incs.push(inc); return inc;
    };
    const fixAt = (inc: Inc, pos: THREE.Vector3, need?: Carry) =>
      this.inter(pos, 0.75, need ? ({ orange: 'orange', roll: 'paper', panda: 'panda', parcel: 'paw' } as const)[need] as IconKind : 'hand',
        () => inc.active && (need ? this.carry?.kind === need : !this.carry),
        () => { this.face(inc.where); this.oneShot(need ? 'PickUp_Table' : 'Interact', 0.8, () => { if (need) this.dropCarry(); this.resolve(inc); }); });

    // 锅
    let potBeep = 0;
    const potTop = this.pot.position.clone();
    const pot = mk('pot', 'pot', potTop.clone().add(V3(0, 0.7, 0)), () => {}, () => this.steam.forEach(s => ((s.material as THREE.MeshBasicMaterial).opacity = 0)), () => {
      const k = Math.min(1, pot.t / 20);
      if (this.pot.children[1]) this.pot.children[1].position.y = 0.19 + Math.abs(Math.sin(performance.now() / 60)) * 0.02 * (0.5 + k);
      this.steam.forEach((s, i) => { const ph = (performance.now() / 1000 * 0.8 + i / 6) % 1; s.position.set(potTop.x + Math.sin(i * 2 + ph * 3) * 0.1, potTop.y + 0.25 + ph * 0.8, potTop.z); s.scale.setScalar(0.8 + ph * 1.5 + k); const m = s.material as THREE.MeshBasicMaterial; m.opacity = (1 - ph) * 0.55; m.color.setHex(pot.t > 20 ? 0x555555 : 0xffffff); });
      potBeep -= 1 / 30; if (potBeep < 0) { potBeep = 0.6; this.near(pot.where, d => synthNoise(0.25, 0.05 * d, 900, 0.6)); }
    });
    fixAt(pot, V3(potTop.x, F, potTop.z + 0.75));
    // 闹钟
    let ring = 0;
    const alarm = mk('alarm', 'alarm', this.alarm.position.clone().add(V3(0, 0.6, 0)), () => {}, () => { this.alarm.rotation.z = 0; }, dt => {
      this.alarm.rotation.z = Math.sin(performance.now() / 30) * 0.15;
      ring -= dt; if (ring < 0) { ring = 0.28; this.near(alarm.where, d => synthTone(1800, 0.08, 'square', 0.04 * d)); }
    });
    fixAt(alarm, V3(this.alarm.position.x - 0.6, F, this.alarm.position.z));
    // 南窗：风把窗帘吹起来
    let gust = 0;
    const win = mk('window', 'window', V3(11.45, F + 2.3, -2.1), () => {}, () => { this.winOpen = 0; }, dt => {
      this.winOpen = Math.min(1, this.winOpen + dt * 2);
      gust -= dt; if (gust < 0) { gust = 1.4; this.near(win.where, d => synthNoise(0.9, 0.07 * d, 500, 0.4)); }
    });
    fixAt(win, V3(11.45, F, -2.75));
    // 网线
    const wifi = mk('wifi', 'wifi', this.router.position.clone().add(V3(0, 0.7, 0)), () => { this.lane.lag = true; }, () => { this.lane.lag = false; (this.routerLed.material as THREE.MeshBasicMaterial).color.setHex(0x5aff8a); }, () => {
      (this.routerLed.material as THREE.MeshBasicMaterial).color.setHex(Math.floor(performance.now() / 250) % 2 ? 0xff3344 : 0x330000);
    });
    fixAt(wifi, V3(8.3, F, -4.85));
    // 卷纸用完：去洗衣机上拿一卷
    const paper = mk('paper', 'paper', V3(12.95, F + 1.4, -6.94), () => { this.holderRoll.visible = false; }, () => { this.holderRoll.visible = true; });
    this.inter(V3(14.6, F, -5.3), 0.65, 'paper', () => paper.active && !this.carry, () => { this.face(V3(14.95, F, -5.3)); this.oneShot('PickUp_Table', 0.8, () => { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.1, 14), toon(0xffffff)); this.pickUp('roll', r); }); });
    fixAt(paper, V3(13.25, F, -6.55), 'roll');
    // 熊猫从电视柜上掉下来
    const pandaFloor = V3(8.15, F, -3.0);
    const pnd = mk('panda', 'panda', V3(7.65, F + 1.3, -3.25), () => {
      const from = this.panda.position.clone();
      this.tween(0.5, k => { this.panda.position.lerpVectors(from, V3(pandaFloor.x, F + 0.1, pandaFloor.z), k); this.panda.position.y += Math.sin(k * Math.PI) * 0.2; this.panda.rotation.z = k * 1.3; });
    }, () => { if (this.panda.parent === this.scene) { this.panda.position.copy(this.pandaHome); this.panda.rotation.set(0, Math.PI / 2, 0); } });
    this.inter(V3(8.6, F, -3.0), 0.6, 'panda', () => pnd.active && !this.carry && this.panda.parent !== this.dousha.object, () => {
      this.face(pandaFloor); this.oneShot('PickUp_Table', 0.8, () => { this.panda.rotation.set(0, 0, 0); this.pickUp('panda', this.panda); });
    });
    fixAt(pnd, V3(8.3, F, -3.3), 'panda');
    // 门铃：快递放在门外，拿进玄关
    let bell = 0;
    const parcel = mk('parcel', 'bang', V3(P.doorOut.x, P.doorOut.y + 1.8, P.doorOut.z), () => { this.scene.attach(this.parcel); this.parcel.visible = true; this.parcel.rotation.set(0, 0.4, 0); this.parcel.position.copy(this.parcelSpot); bell = 0; }, () => { this.parcel.visible = false; }, dt => {
      bell -= dt; if (bell < 0) { bell = 4; this.near(parcel.where, d => { synthTone(988, 0.35, 'sine', 0.06 * d); synthTone(784, 0.5, 'sine', 0.06 * d, undefined, 0.35); }); }
    });
    this.inter(this.parcelSpot.clone().add(V3(0.5, 0, 0)), 0.8, 'paw', () => parcel.active && !this.carry && this.parcel.parent === this.scene && this.parcel.visible, () => {
      this.face(this.parcelSpot); this.oneShot('PickUp_Table', 0.8, () => { this.pickUp('parcel', this.parcel); });
    });
    fixAt(parcel, V3(7.0, F, -6.6), 'parcel');
    // 小室想吃橘子
    const want = mk('shitsu', 'orange', V3(0, 0, 0), () => {
      this.puff(this.shitsu.object.position.clone().add(V3(0, 0.8, 0)));
      this.placeShitsu([1, 2, 3][Math.floor(rnd() * 3)]);
      this.bubble('orange', 999);
    }, () => { this.say(SB.gotOrange); this.shitsu.play('Yes', { loop: false, done: () => this.shitsu.play(this.shitsuSpots[this.shitsuSpot].clip) }); });
    this.inter(V3(0, 0, 0), 1.1, 'orange', () => want.active && this.carry?.kind === 'orange', () => {
      this.face(this.shitsu.object.position); this.oneShot('Interact', 0.8, () => { this.dropCarry(); this.resolve(want); });
    });
    const giveInter = this.inters[this.inters.length - 1];
    want.tick = () => { want.where.copy(this.shitsu.object.position).add(V3(0, 2.0, 0)); giveInter.pos.copy(this.shitsu.object.position); };
    const anyGive: Inter = { pos: V3(0, 0, 0), r: 1.1, icon: 'orange', ok: () => !want.active && this.carry?.kind === 'orange', act: () => {
      this.face(this.shitsu.object.position); this.oneShot('Interact', 0.8, () => { this.dropCarry(); this.bubble('heart', 2); this.hype = Math.min(100, this.hype + 2); });
    } };
    this.inters.push(anyGive);
    this.extraTick.push(() => anyGive.pos.copy(this.shitsu.object.position));

    // ---- 下播以后：沙发合照 ----
    this.inter(V3(9.95, F, -4.6), 0.7, 'camera', () => this.phase === 'after' && !this.carry, () => this.sitDown());
    this.sofaHint = iconSprite('camera', '#ffd25a', 0.42); this.sofaHint.position.set(9.4, F + 1.7, -4.15); this.sofaHint.visible = false; this.scene.add(this.sofaHint);
  }

  /** 换场景：淡出 → （没加载过就加载）→ 换掉场景里的建筑和碰撞 → 把豆沙放到入口 → 淡入 */
  private areas: Partial<Record<AreaId, HomeScene>> = {};
  area: AreaId = 'house';
  private transitioning = false;
  private async goArea(id: AreaId, spawn?: THREE.Vector3 | string, yaw?: number, travelMs = 0) {
    if (this.transitioning || this.busy > 0 || id === this.area) return false;
    this.transitioning = true; this.goal = null; this.keys.clear();
    this.promptEl.style.display = 'none';
    const fade = this.areaFade;
    fade.style.opacity = '1';
    synthNoise(0.3, 0.06, 600, 1);
    try {
      // 先让淡出画完再搭建新场景。乘车时，加载和车厢声同时进行。
      const arrival = new Promise(resolve => setTimeout(resolve, travelMs));
      await new Promise(resolve => setTimeout(resolve, 220));
      if (!this.hud.isConnected) return false;
      if (!this.areas[id]) {
        fade.innerHTML = '<div style="width:36px;height:36px;border-radius:50%;border:4px solid #ffffff40;border-top-color:#fff;animation:areaSpin .8s linear infinite"></div><style>@keyframes areaSpin{to{transform:rotate(360deg)}}</style>';
        try { this.areas[id] = await loadArea(id); }
        catch (error) { console.warn('间章场景加载失败', id, error); return false; }
        fade.replaceChildren();
      }
      await arrival;
      if (!this.hud.isConnected) return false;
      const next = this.areas[id]!;
      const target = typeof spawn === 'string' ? next.place!.spots[spawn] : spawn ?? next.place!.spawn;
      const facing = yaw ?? next.place!.yaw;
      const hit = next.bvh.raycastFirst(new THREE.Ray(target.clone().add(V3(0, 1.5, 0)), V3(0, -1, 0)), THREE.DoubleSide);
      const previous = this.area;
      this.scene.remove(this.home.root);
      this.home = next; this.area = id;
      this.scene.add(next.root); next.root.updateMatrixWorld(true);
      this.applyAreaLights(id);
      const d = this.dousha.object;
      d.position.copy(target); if (hit) d.position.y = hit.point.y;
      d.rotation.y = facing;
      this.vel.set(0, 0, 0); this.onGround = false; this.dousha.settle();
      // 入场时从开阔的一侧看向去路。返程保留各出口约定的朝向。
      const view: Partial<Record<AreaId, number>> = {
        arcade: 1.94, terminus: -1.36, subway: -2.1, river: 3.57, konbini: -1.09,
        park: 0.14, roof: 1.58, beach: 3.46,
      };
      this.camYaw = id === 'street' && previous === 'house' ? -2.75
        : id === 'up' && facing === 0 ? 2.72 : spawn == null ? view[id] ?? facing + Math.PI : facing + Math.PI;
      this.camPitch = id === 'shrine' ? 0.10 : id === 'house' || id === 'up' ? 0.27 : id === 'roof' ? 0.25 : 0.19;
      this.updateCamera(0.1);
      return true;
    } finally {
      fade.replaceChildren(); fade.style.opacity = '0';
      this.transitioning = false;
    }
  }


  // ======================================================== 直播
  private sitThrone() {
    this.seated = true; this.goal = null; this.keys.clear();
    this.say(SB.sitThrone);
    const d = this.dousha;
    d.object.position.copy(P.chair); d.object.rotation.y = Math.PI; d.settle();
    d.play('Sitting_Enter', { loop: false, fade: 0.15, done: () => d.play('Sitting_Idle_Loop') });
    this.studioPhones.visible = false; this.phonesOnHead.visible = true;
    this.thronHint.visible = false; this.helpEl.style.opacity = '0';
    // 笔记本摄像头的视角（从马桶上往门口看）
    this.camOverride = { pos: V3(P.toilet.x, F + 1.12, P.toilet.z + 0.2), look: V3(P.chair.x, F + 1.02, P.chair.z) };
    this.camera.fov = 52; this.camera.updateProjectionMatrix();
    this.toiletLight.intensity = 0.6;
    this.faceBase = { ...this.dousha.face };
    // 一坐下就进豆沙船：先是标题界面（开播 / 直播间 / 排行榜 / 怎么玩 / 离开）
    this.enterShip();
    this.showStreamTitle();
  }
  private showStreamTitle() {
    this.studioOpen = true;
    openTitle(this.host, this.meta, {
      start: () => {
        this.studioOpen = false;
        this.run = new StreamRun(this.host, this.meta, r => { this.run = null; this.dousha.face = { ...this.faceBase }; this.faceT = 0; this.afterRunBack(r); }, {
          react: k => { this.streamReact(k); if (k === 'hit') this.ship?.bump(0.6); if (k === 'bomb' || k === 'phase') this.ship?.bump(0.35); },
          layer: l => { this.mangaTarget = l; this.ship?.setLayer(l); },
          heat: v => { this.runViewers = v; },
          view: () => this.ship?.toggleView(),
        });
      },
      exit: () => { this.studioOpen = false; this.afterRun(this.lastRun ?? { won: false, gifts: 0, peak: 0 }); },
    });
  }
  private lastRun: RunResult | null = null;
  /** 一场打完：回到标题（还在船上） */
  private afterRunBack(r: RunResult) {
    this.lastRun = r; this.ship!.fp = false;
    if (this.meta.wins > 0) { this.crownOnHead.visible = true; this.studioCrown.visible = false; }
    this.showStreamTitle();
  }
  /** 弹幕里发生的事 → 摄像头里豆沙的表情和动作 */
  private streamReact(k: ReactKind) {
    const d = this.dousha;
    const face = (f: Record<string, number>, t: number) => { d.face = { ...f }; this.faceT = t; };
    const talk = (t: number) => { this.talkT = t; if (d.current === 'Sitting_Idle_Loop') d.play('Sitting_Talking_Loop', { fade: 0.2 }); };
    switch (k) {
      case 'hit': face({ Fcl_EYE_Sorrow: 1, Fcl_MTH_Sorrow: 0.9 }, 0.9); this.camShake = 0.35; this.fovKick = -5; break;
      case 'bomb': face({ Fcl_EYE_Fun: 1, Fcl_MTH_Large: 1 }, 1.8); talk(1.8); this.fovKick = 6; this.camShake = 0.2; break;
      case 'dodge': face({ Fcl_EYE_Surprised: 1, Fcl_EYE_Spread: 0.6, Fcl_MTH_Surprised: 0.9 }, 0.7); this.fovKick = 4; break;
      case 'kill': if (this.faceT <= 0) face({ Fcl_EYE_Fun: 0.6, Fcl_MTH_Joy: 0.9 }, 0.35); break;
      case 'graze': if (this.grazeCd <= 0 && this.faceT <= 0) { face({ Fcl_EYE_Surprised: 0.6, Fcl_MTH_Small: 0.8 }, 0.25); this.grazeCd = 0.6; } break;
      case 'boss': face({ Fcl_EYE_Angry: 0.8, Fcl_MTH_Angry: 0.7 }, 2); talk(1.5); this.camShake = 0.25; break;
      case 'phase': face({ Fcl_EYE_Fun: 1, Fcl_MTH_Fun: 1 }, 1.2); talk(1); break;
      case 'heal': case 'gift': face({ Fcl_EYE_Fun: 1, Fcl_MTH_Joy: 1 }, 1.2); talk(1.2); break;
      case 'skill': face({ Fcl_EYE_Angry: 0.4, Fcl_MTH_Fun: 0.8 }, 0.6); this.fovKick = 3; break;
      case 'event': face({ Fcl_EYE_Surprised: 1, Fcl_MTH_Surprised: 1 }, 0.8); break;
      case 'win': face({ Fcl_EYE_Fun: 1, Fcl_MTH_Joy: 1 }, 99); d.play('Sitting_Talking_Loop', { fade: 0.2 }); this.talkT = 0; break;
      case 'lose': face({ Fcl_EYE_Sorrow: 1, Fcl_MTH_Sorrow: 1 }, 99); break;
    }
  }
  /** 每帧：表情回落、漫画滤镜渐变、镜头抖动、灯带跟着人气闪 */
  private streamTick(dt: number) {
    const m = this.manga.uniforms;
    m.amount.value += (this.mangaTarget - m.amount.value) * Math.min(1, dt * 10);
    if (this.faceT > 0) { this.faceT -= dt; if (this.faceT <= 0) this.dousha.face = { ...this.faceBase }; }
    if (this.talkT > 0) { this.talkT -= dt; if (this.talkT <= 0 && this.dousha.current === 'Sitting_Talking_Loop') this.dousha.play('Sitting_Idle_Loop', { fade: 0.3 }); }
    this.grazeCd -= dt;
    this.camShake = Math.max(0, this.camShake - dt);
    this.fovKick *= Math.max(0, 1 - dt * 6);
    if (this.run || this.studioOpen) {
      this.camera.fov = 52 + this.fovKick; this.camera.updateProjectionMatrix();
      if (this.camShake > 0) this.camera.position.add(V3(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(this.camShake * 0.06));
      const hue = (performance.now() / 3000) % 1, heat = Math.min(1, Math.log10(Math.max(10, this.runViewers)) / 4);
      for (const [i, l] of this.leds.entries()) (l.material as THREE.MeshBasicMaterial).color.setHSL((hue + i * 0.3) % 1, this.mangaTarget ? 0 : 0.85, 0.45 + heat * 0.3).multiplyScalar(2.4);
      this.toiletLight.color.setHSL((hue + 0.1) % 1, 0.5, 0.75); this.toiletLight.intensity = 0.5 + heat * 0.6;
    }
  }
  /** 和小室打牌：坐到餐桌南边，第一人称看桌面（抬头看小室） */
  private startCards() {
    const ray = new THREE.Ray(V3(11.6, F + 1.6, -4.05), V3(0, -1, 0));
    const hit = this.home.bvh.raycastFirst(ray, THREE.DoubleSide);
    const top = hit ? F + 1.6 - hit.distance : F + 0.72;
    const vrm = (this.shitsu as any).char?.vrm;
    const headNode: THREE.Object3D | undefined = vrm?.humanoid?.getRawBoneNode('head') ?? undefined;
    this.shitsu.object.updateMatrixWorld(true);
    const oppHead = headNode ? headNode.getWorldPosition(new THREE.Vector3()).add(V3(0, 0.05, 0)) : this.shitsu.object.position.clone().add(V3(0, 1.2, 0));
    this.dousha.object.visible = false; this.bowl.visible = false; this.helpEl.style.opacity = '0';
    if (this.lapPanda) this.lapPanda.visible = false;   // 熊猫放到桌上去
    // 关灯，只留桌上的蜡烛
    const lights: [THREE.Light, number][] = [];
    this.scene.traverse(o => { const l = o as THREE.Light; if (l.isLight) { lights.push([l, l.intensity]); l.intensity *= 0.18; } });
    const hidden: THREE.Object3D[] = []; this.scene.traverse(o => { if ((o as THREE.Sprite).isSprite && o.visible) { o.visible = false; hidden.push(o); } });
    const exp0 = this.renderer.toneMappingExposure;
    let game!: CardGame;
    const table = new CardTable({ scene: this.scene, dom: this.renderer.domElement, center: V3(11.6, top + 0.001, -4.05), oppHead,
      colors: CARD_COLOR, emote: CARD_EMOTE, icons: CARD_ICON, counts: CARD_COUNTS, tip: v => game?.showTipPublic(v) });
    this.cardTable = table;
    // 坐下以后头的位置才对：每帧跟着头骨更新
    this.cardHead = headNode ? () => headNode.getWorldPosition(oppHead).add(V3(0, 0.03, 0)) : null;
    const em = vrm?.expressionManager;
    const mood = (who: 0 | 1, m: 'idle' | 'happy' | 'sad' | 'think') => {
      if (who !== 1 || !em) return;
      for (const e of ['happy', 'sad', 'relaxed', 'surprised', 'angry']) em.setValue(e, 0);
      if (m === 'happy') { em.setValue('happy', 1); this.shitsu.play('Sitting_Talking_Loop', { fade: 0.3 }); }
      else { this.shitsu.play('Sitting_Idle_Loop', { fade: 0.3 }); if (m === 'sad') em.setValue('sad', 0.9); if (m === 'think') em.setValue('relaxed', 0.6); }
    };
    let wonAny = false;
    const leave = () => {
      this.cards = null; this.cardTable = null; this.cardMenuOpen = false; mood(1, 'idle'); table.dispose();
      this.dousha.object.visible = true; this.bowl.visible = true; if (this.lapPanda) this.lapPanda.visible = this.shitsu.current === 'Sitting_Idle_Loop' || this.shitsu.current === 'Sitting_Talking_Loop'; this.renderer.toneMappingExposure = exp0; this.helpEl.style.opacity = '';
      for (const [l, i] of lights) l.intensity = i;
      for (const o of hidden) o.visible = true;
      this.camera.fov = 55; this.camera.updateProjectionMatrix();
      this.say(wonAny ? SB.cardLose : SB.cardWin);   // 豆沙赢 → 小室嘴硬不服；豆沙输 → 小室嘲讽
    };
    const w = () => this.host.clientWidth || innerWidth, h = () => this.host.clientHeight || innerHeight;
    // 先选玩什么（菜单 + 战绩），打完回到菜单
    const menu = () => {
      this.cardMenuOpen = true; this.cards = null;
      openCardMenu(this.host, {
        pick: id => {
          this.cardMenuOpen = false; this.cardId = id;
          const done = (won: boolean, me: number, her: number) => { wonAny = wonAny || won; addRecord({ game: id, won, me, her, date: Date.now() }); this.cards = null; menu(); };
          if (id === 'carve') { this.cards = new CarveGame(this.host, table, done, mood) as any; return; }
          if (id === 'hanami') { this.cards = new HanamiGame(this.host, table, done, mood) as any; return; }
          if (id === 'tenhalf') { this.cards = new TenHalfGame(this.host, table, done, mood) as any; return; }
          if (id !== 'letter') { menu(); return; }
          game = new CardGame(this.host, done, table, mood);
          game.bubbleAt = who => table.screenOf(who, this.camera, w(), h());
          this.cards = game;
        },
        exit: leave,
      });
    };
    menu();
  }
  private cardMenuOpen = false;
  /** 正在玩的桌游（决定配乐） */
  private cardId: string | null = null;
  private bgm: string | null = null;
  /** 间章配乐：家 / 厕所大战（标题·道中·Boss）/ 各桌游 */
  private musicTick() {
    let id = 'interlude';
    const run = this.run as any;
    if (run) id = run.boss && !run.boss.def.elite ? 'stream_boss' : 'stream_battle';
    else if (this.ship && this.renderPass.scene === this.ship.scene) id = 'stream_title';
    else if (this.cards && this.cardId) id = 'card_' + this.cardId;
    else if (this.outdoor?.musicHold) return;
    else { const o = this.outdoor?.bgmFor(this.area); if (o) id = o; }
    if (id !== this.bgm) { this.bgm = id; score.scene(id); }
  }
  /** 开播：厕所一闪，变成豆沙船 */
  private enterShip() {
    if (!this.ship) { this.ship = new DoushaShip(); }
    const w = this.host.clientWidth || innerWidth, h = this.host.clientHeight || innerHeight; this.ship.resize(w, h);
    this.flash();
    this.bloom.strength = 0.55; this.bloom.radius = 0.55; this.bloom.threshold = 1.25;
    this.grade.uniforms.warmth.value = 0.035;
    this.ship.seatActor(this.dousha.object); this.dousha.play('Sitting_Idle_Loop', { fade: 0 }); this.dousha.settle();
    this.ship.fp = false;
    this.renderPass.scene = this.ship.scene; this.renderPass.camera = this.ship.camera;
    synthTone(220, 0.6, 'sawtooth', 0.04, 880); synthNoise(0.5, 0.05, 2000, 0.3);
  }
  private leaveShip() {
    this.flash();
    this.renderPass.scene = this.scene; this.renderPass.camera = this.camera;
    this.bloom.strength = 0.31; this.bloom.radius = 0.36; this.bloom.threshold = 1.34;
    this.refreshLighting();
    const d = this.dousha;
    this.scene.add(d.object); d.object.position.copy(P.chair); d.object.rotation.set(0, Math.PI, 0); d.settle();
  }
  private flash() {
    const f = document.createElement('div'); f.style.cssText = 'position:absolute;inset:0;background:#fff;z-index:60;pointer-events:none;transition:opacity .6s';
    this.host.appendChild(f); requestAnimationFrame(() => requestAnimationFrame(() => { f.style.opacity = '0'; })); setTimeout(() => f.remove(), 700);
  }
  /** 一场直播结束 */
  private afterRun(r: RunResult) {
    this.leaveShip();
    this.dousha.face = { ...this.faceBase }; this.faceT = 0; this.mangaTarget = 0; this.manga.uniforms.amount.value = 0;
    this.standUp();
    this.phonesOnHead.visible = false; this.studioPhones.visible = true;
    if (this.meta.wins > 0) { this.crownOnHead.visible = true; this.studioCrown.visible = false; }
    this.thronHint.visible = true;
    this.say(r.won ? SB.streamWin : SB.streamLose);
    if (this.phase === 'play') {
      // 第一场播完：小室在沙发上等你，沿路亮起小光点（MV 里门缝的金光）
      this.puff(this.shitsu.object.position.clone().add(V3(0, 0.8, 0)));
      this.placeShitsu(0);
      this.phase = 'after'; this.sofaHint.visible = true;
      for (let i = 0; i < 12; i++) {
        const t = i / 11, p = V3(P.chair.x + (10.0 - P.chair.x) * t, F + 0.02, P.chair.z + 0.6 + (-4.6 - P.chair.z - 0.6) * t + Math.sin(t * 6) * 0.15);
        const dot = new THREE.Mesh(new THREE.CircleGeometry(0.06, 12), new THREE.MeshBasicMaterial({ color: 0xffd890, transparent: true, opacity: 0, toneMapped: false }));
        dot.rotation.x = -Math.PI / 2; dot.position.copy(p); this.scene.add(dot); this.glowDots.push(dot);
      }
    }
  }
  private standUp() {
    if (!this.seated) return;
    this.seated = false; this.lane.hide(); this.camOverride = null;
    this.dousha.object.position.set(P.chair.x, F, P.chair.z + 0.6); this.dousha.play('Idle_Loop', { fade: 0.2 });
    this.toiletLight.intensity = 0.25; this.camera.fov = 55; this.camera.updateProjectionMatrix();
    this.camYaw = 0; this.camPitch = 0.35;
  }
  private endStream() {
    this.streamDone = true;
    this.standUp();
    for (const inc of this.incs) if (inc.active) { inc.active = false; inc.sprite.visible = false; inc.stop(); inc.card?.remove(); }
    this.dropCarry();
    this.lane.lag = false;
    this.stars = this.peak >= 4500 ? 3 : this.peak >= 2000 ? 2 : this.peak >= 600 ? 1 : 0;
    this.phonesOnHead.visible = false; this.studioPhones.visible = true;
    if (this.stars > 0) { this.crownOnHead.visible = true; this.studioCrown.visible = false; }
    this.liveEl.style.display = 'none'; this.incCol.innerHTML = '';
    const res = document.createElement('div');
    res.style.cssText = 'position:absolute;left:50%;top:42%;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:10px;animation:vpop .5s;pointer-events:none';
    res.innerHTML = `<div style="width:150px;filter:drop-shadow(0 4px 16px rgba(255,210,90,.7))">${CROWN_SVG}</div>`
      + `<div style="display:flex;gap:6px">${[0, 1, 2].map(i => `<svg viewBox="0 0 40 40" width="44" height="44"><path d="M20 4l4.7 10 11 1.3-8.1 7.5 2.2 10.9L20 28.3 10.2 33.7l2.2-10.9L4.3 15.3l11-1.3z" fill="${i < this.stars ? '#ffd25a' : 'rgba(255,255,255,.18)'}" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>`).join('')}</div>`
      + `<div style="display:flex;align-items:center;gap:8px;color:#fff;font:800 22px system-ui;text-shadow:0 2px 8px rgba(0,0,0,.5)"><img src="${iconURL('eye')}" style="width:30px"/>${Math.round(this.peak)}</div>`;
    this.hud.appendChild(res);
    [523, 659, 784, 1046, 1318].forEach((f, i) => synthTone(f, 0.35, 'triangle', 0.07, undefined, i * 0.1));
    setTimeout(() => { res.style.transition = 'opacity .6s'; res.style.opacity = '0'; setTimeout(() => res.remove(), 700); }, 3200);
    // 小室回到沙发上等你，沿路亮起小光点（MV 里门缝的金光）
    this.after(2.0, () => {
      this.puff(this.shitsu.object.position.clone().add(V3(0, 0.8, 0)));
      this.placeShitsu(0);
      this.say(SB.waitPhoto, 3.2);
      this.phase = 'after'; this.sofaHint.visible = true;
      for (let i = 0; i < 12; i++) {
        const t = i / 11, p = V3(P.chair.x + (10.0 - P.chair.x) * t, F + 0.02, P.chair.z + 0.6 + (-4.6 - P.chair.z - 0.6) * t + Math.sin(t * 6) * 0.15);
        const dot = new THREE.Mesh(new THREE.CircleGeometry(0.06, 12), new THREE.MeshBasicMaterial({ color: 0xffd890, transparent: true, opacity: 0, toneMapped: false }));
        dot.rotation.x = -Math.PI / 2; dot.position.copy(p); this.scene.add(dot); this.glowDots.push(dot);
      }
    });
  }

  // ======================================================== 结尾合照（沙发）
  private sitDown() {
    this.phase = 'sit'; this.goal = null; this.sofaHint.visible = false;
    const d = this.dousha;
    d.object.position.copy(P.sofaD); d.object.rotation.y = -Math.PI / 2; d.settle();
    d.play('Sitting_Enter', { loop: false, fade: 0.2, done: () => d.play('Sitting_Idle_Loop') });
    this.tween(2.0, () => {}, () => {
      this.phase = 'photo'; this.finder.style.display = '';
      this.promptEl.innerHTML = keycap('E') + `<img src="${iconURL('camera')}" style="width:34px"/>`; this.promptEl.style.left = '50%'; this.promptEl.style.top = '82%'; this.promptEl.style.display = 'flex';
    });
    this.camOverride = { pos: V3(7.95, F + 1.15, -4.15), look: V3(9.3, F + 0.85, -4.15) };
    this.helpEl.style.opacity = '0';
  }

  // ======================================================== 移动 / 碰撞（胶囊 vs 场景 BVH）
  private seg = new Line3(); private tmpBox = new THREE.Box3(); private triPt = V3(0, 0, 0); private capPt = V3(0, 0, 0);
  private collideCapsule(pos: THREE.Vector3) {
    const seg = this.seg;
    seg.start.set(pos.x, pos.y + R, pos.z); seg.end.set(pos.x, pos.y + HEIGHT - R, pos.z);
    for (let iter = 0; iter < 3; iter++) {
      this.tmpBox.makeEmpty(); this.tmpBox.expandByPoint(seg.start); this.tmpBox.expandByPoint(seg.end);
      this.tmpBox.min.addScalar(-R); this.tmpBox.max.addScalar(R);
      let hit = false;
      this.home.bvh.shapecast({
        intersectsBounds: b => b.intersectsBox(this.tmpBox),
        intersectsTriangle: tri => {
          const dist = tri.closestPointToSegment(seg, this.triPt, this.capPt);
          if (dist < R) {
            const depth = R - dist, dir = this.capPt.clone().sub(this.triPt).normalize();
            seg.start.addScaledVector(dir, depth); seg.end.addScaledVector(dir, depth); hit = true;
          }
          return false;
        },
      });
      if (!hit) break;
    }
    return V3(seg.start.x, seg.start.y - R, seg.start.z);
  }
  private movePlayer(dt: number) {
    const d = this.dousha;
    if (this.transitioning || this.seated || this.phase === 'sit' || this.phase === 'photo' || this.phase === 'done' || this.cards || this.cardTable || this.run || this.outdoor?.lock) { this.vel.set(0, 0, 0); return; }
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
      if (dir.length() < 0.1) { this.goal = null; dir.set(0, 0, 0); } else dir.normalize();
    }
    const carrying = !!this.carry;
    if (this.busy > 0) dir.set(0, 0, 0);
    const run = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || (this.streamOn && !this.streamDone);
    const speed = carrying ? 2.0 : run ? 3.2 : 1.45;
    // 重力 + 水平移动，然后把胶囊从墙、家具里推出来
    this.vel.y = this.onGround ? -0.5 : Math.max(-20, this.vel.y - 18 * dt);
    const cur = d.object.position;
    const want = cur.clone().addScaledVector(dir, speed * dt); want.y += this.vel.y * dt;
    const got = this.collideCapsule(want);
    const pushedUp = got.y - want.y;
    this.onGround = pushedUp > Math.abs(this.vel.y * dt) * 0.25 - 1e-4;
    if (this.onGround) this.vel.y = 0;
    // 小台阶：脚前面有不高于 0.3 的台面就直接踩上去
    if (dir.lengthSq() > 0 && this.onGround) {
      const ahead = got.clone().addScaledVector(dir, R + 0.06);
      const top = this.surfaceY(ahead.x, ahead.z, got.y + 0.32);
      if (top > got.y + 0.03 && top < got.y + 0.31) got.y = top + 0.01;
    }
    // 掉出世界就按当前区域安全送回对应出生点（不再一律传回一楼导致无限坠落）
    if (got.y < -5) {
      this.vel.set(0, 0, 0); this.goal = null; this.onGround = false;
      if (this.home.place) got.copy(this.home.place.spawn);
      else if (this.area === 'up') got.copy(UP_ORIGIN).add(UP_SPAWN);
      else if (this.area === 'street') got.copy(P.doorOut).add(V3(-0.35, 0, 0));
      else got.copy(P.spawn);
    }
    cur.copy(got);
    if (dir.lengthSq() > 0) {
      const target = Math.atan2(dir.x, dir.z);
      let diff = target - d.object.rotation.y; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      d.object.rotation.y += diff * Math.min(1, dt * 12);
      d.play(carrying ? 'Walk_Carry_Loop' : run ? 'Jog_Fwd_Loop' : 'Walk_Loop', { fade: 0.2, speed: carrying ? 1.5 : 1.05 });
    } else if (this.busy <= 0) d.play(carrying ? 'Walk_Carry_Loop' : 'Idle_Loop', { fade: 0.25, speed: carrying ? 0 : 1 });
  }

  // ======================================================== 镜头（弹簧臂，碰到墙就往里收）
  private updateCamera(dt: number) {
    const d = this.dousha.object.position;
    let pos: THREE.Vector3, look: THREE.Vector3;
    if (this.cardTable) { this.cardTable.applyCamera(this.camera, dt); this.aimLights(d); return; }
    if (this.camOverride) { pos = this.camOverride.pos; look = this.camOverride.look; }
    else {
      look = d.clone().add(V3(0, 1.10, 0));
      const dir = V3(Math.sin(this.camYaw) * Math.cos(this.camPitch), Math.sin(this.camPitch), Math.cos(this.camYaw) * Math.cos(this.camPitch));
      const ray = new THREE.Ray(look, dir);
      const hit = this.home.cameraBvh.raycastFirst(ray, THREE.DoubleSide);
      let dist = this.camDist;
      if (hit && hit.distance < dist + 0.2) dist = Math.max(0.35, hit.distance - 0.2);
      pos = look.clone().addScaledVector(dir, dist);
    }
    const k = Math.min(1, dt * (this.camOverride ? 3 : 10));
    this.camera.position.lerp(pos, k);
    this.camLook.lerp(look, k);
    this.camera.lookAt(this.camLook);
    this.aimLights(d);
  }
  /** 太阳跟着角色走（阴影只算附近）；补光从镜头上方打过来；边缘光方向换到视空间 */
  private aimLights(d: THREE.Vector3) {
    this.sun.position.copy(d).add(SUN_OFS); this.sun.target.position.copy(d);
    this.fill.position.copy(this.camera.position).add(V3(0, 1.5, 0)); this.fill.target.position.copy(d);
    this.camera.updateMatrixWorld();
    rimDir.copy(SUN_OFS).normalize().transformDirection(this.camera.matrixWorldInverse);
  }

  // ======================================================== 主循环
  step(dt: number) {
    for (const tw of [...this.tweens]) { tw.t += dt; const k = Math.min(1, tw.t / tw.dur); tw.fn(k); if (k >= 1) { this.tweens.splice(this.tweens.indexOf(tw), 1); tw.end?.(); } }
    this.busy = Math.max(0, this.busy - dt);
    this.movePlayer(dt);
    this.updateStream(dt);
    this.shafts.group.visible = this.area === 'house' && this.shaftStrength > 0;
    if (this.shafts.group.visible) this.shafts.update(dt, this.shaftStrength);
    for (const f of this.extraTick) f(dt);
    this.outdoor?.tick(dt);
    if (this.skyMesh) { this.skyMesh.position.x = this.camera.position.x; this.skyMesh.position.z = this.camera.position.z; }
    this.musicTick();
    if (this.run && this.ship) this.run.fpHit = this.ship.fp;   // 第一视角：判定放在马桶上
    this.dousha.update(dt); this.shitsu.update(dt);
    // 窗帘
    for (const [ci, c] of this.curtains.entries()) {
      const p = c.geometry.attributes.position as THREE.BufferAttribute, base = c.geometry.userData.base as Float32Array;
      for (let i = 0; i < p.count; i++) {
        const y = base[i * 3 + 1], low = (1.05 - y) / 2.1;
        p.setZ(i, base[i * 3 + 2] - this.winOpen * low * (0.35 + Math.sin(performance.now() / 180 + y * 3 + ci) * 0.2));
      }
      p.needsUpdate = true;
    }
    for (const [i, dot] of this.glowDots.entries()) (dot.material as THREE.MeshBasicMaterial).opacity = 0.35 + 0.35 * Math.sin(performance.now() / 300 - i * 0.6);
    if (this.sofaHint.visible) this.sofaHint.scale.setScalar(0.42 + Math.sin(performance.now() / 200) * 0.04);
    if (this.thronHint.visible) this.thronHint.position.y = F + 1.75 + Math.sin(performance.now() / 300) * 0.05;
    this.updateCamera(dt);
    const near = this.transitioning || this.outdoor.lock || this.busy > 0 || this.seated || this.cards || this.cardTable || this.phase !== 'play' && this.phase !== 'after' ? null : this.nearest();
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
      const visible = this.bubbleTimer > 0 && hpos.z < 1 && !this.cards && !this.cardTable;
      const el = this.saying ? this.sayEl : this.bubbleEl;
      el.style.display = visible ? '' : 'none';
      el.style.left = `${(hpos.x + 1) / 2 * 100}%`; el.style.top = `${(1 - hpos.y) / 2 * 100}%`;
      if (this.bubbleTimer <= 0) { this.sayEl.style.display = 'none'; this.saying = false; }
    }
    this.streamTick(dt); this.manga.uniforms.time.value += dt;
    if (this.ship && this.renderPass.scene === this.ship.scene) {
      this.ship.update(dt, this.run);
      const g = this.grade.uniforms, sh = this.ship.shock; g.shockT.value = sh.t; g.shockC.value.set(sh.x, sh.y); g.shockK.value = sh.k;
    } else this.grade.uniforms.shockT.value = 1;
    if (this.cardTable) { this.cardHead?.(); this.cardTable.update(dt); }
    // 普通场景由调色通道直接输出，省掉全屏漫画通道的空拷贝。
    this.manga.enabled = this.manga.uniforms.amount.value > 0.001;
    if (!this.noRender) this.renderScene();
  }
  private noRender = false;
  tp(x: number, y: number, z: number, yaw?: number) { this.dousha.object.position.set(x, y, z); if (yaw !== undefined) this.camYaw = yaw; this.vel.set(0, 0, 0); this.dousha.settle(); for (let i = 0; i < 40; i++) this.updateCamera(0.05); }

  dispose() {
    cancelAnimationFrame(this.raf); this.unbind();
    this.outdoor?.dispose(); this.lane?.dispose(); this.hud?.remove(); this.cards?.dispose(); this.run?.dispose();
    this.scene.traverse(o => { const m = o as THREE.Mesh; m.geometry?.dispose(); });
    this.bouncePass.dispose(); this.composer?.dispose(); this.renderer.dispose(); this.renderer.domElement.remove();
  }
}
