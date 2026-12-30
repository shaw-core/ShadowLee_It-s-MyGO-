// ============================================================
// 间章主控：一次只放一个区域在场景里，走路、镜头、进出门、互动、小游戏都从这里过。
//  - 场景来自 tools/studio 离线烘焙的区域包（public/interlude/areas）
//  - 每个地方的互动写在 home.ts / town.ts / far.ts，小游戏各自一个文件，用到才下载
//  - 画面上不出现系统文字：提示是图标，只有查看物品时有一两句说明
// ============================================================
import * as THREE from 'three';
import { Stage } from '../gfx/stage';
import { U, dropTex, loadArea, setTier as texTier, type AreaScene, type Tier } from '../gfx/env';
import { freeTree } from '../gfx/free';
import { updateCharLight } from '../gfx/toon';
import { loadDousha, loadShitsu, type Actor, type Clip } from '../cast';
import { makeCrown, makeHeadphones } from '../props';
import { Satchel } from './satchel';
import { Wear } from './wear';
import type { IconKind } from '../icons';
import { outdoor, saveOutdoor, type SkyMode } from '../outdoor/state';
import { synthNoise, synthTone, sfx } from '../../../core/audio';
import { score } from '../../../core/score';
import { openWalkman } from '../../../components/Walkman';
import { Ui, openMenu, openMap, el, C, type Row, type Place } from './ui';
import { AREA_NAME, PLACE_NAME, labelOf } from './labels';
import { Wipe } from './wipe';
import type { Glyph } from './glyph';
import type { Who } from '../people';
import { Player } from './player';
import { Npcs } from './npc';
import { setupHome, type HomeCtl } from './home';
import { setupTown, type TownCtl } from './town';
import { setupGugu } from './gugu';
import { retexToys } from './toys';
import { setupFar, type FarCtl } from './far';
import { SET, PARTY } from './texts';
import { initDay } from './day';
import { setupBeach } from './beach';
import { setupPlay } from './play';
import { setupFlames } from './flame';
import { setupQuilts } from './quilt';
import { setupShutters } from './shutters';
import { openSettings } from './settings';
import { setupTime, type TimeCtl } from './time';
import { at, clock, dark, setWeather, type Weather } from '../outdoor/clock';
import { SHOOT } from './texts';
import { openCamera } from './camera';

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const D2R = Math.PI / 180;
export const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
export const isNight = () => dark();

export interface VillaHooks { progress(p: number): void; photo(url: string): void; exit(): void }
/** 进行中的小游戏 / 坐下 / 看东西。没写 free 就不能走路 */
export interface Modal {
  update?(dt: number): void; press?(): void; key?(code: string, down: boolean, e: KeyboardEvent): boolean | void; esc?(): void; /** 点右上角「退出」做什么；不写就和 esc 一样 */ out?(): void; end?(): void; free?: boolean; hud?: boolean; /** false = 有自己的按键提示，走路的那排收起来 */ keys?: boolean; /** 镜头贴着机器看，豆沙先不画 */ solo?: boolean;
  /** 自己的 3D 场景（赛车、豆沙船） */ view?(): { scene: THREE.Scene; cam: THREE.PerspectiveCamera } | null;
  /** 只有 2D 屏幕在动时，3D 画面每秒画几次就够 */ calm?: boolean; /** 返回 true 时后面的世界整个停住：不算人、不算镜头、不重画（音游打歌的时候） */ still?(): boolean; music?: string | null;
}
interface Inter { a: string; p: () => THREE.Vector3 | null | undefined; r: number; icon: IconKind | (() => IconKind); ok: () => boolean; act: () => void; h: number; key: string; /** 图标旁边的名字；不写就查 labels.ts */ name?: string | (() => string) }
export type Carry = 'orange' | 'parcel' | 'paper' | 'panda';

/** 每个区域的图形和落脚朝向 */
export const AREAS: Record<string, { g: Glyph; ry: number }> = {
  house: { g: 'house', ry: -90 }, base: { g: 'play', ry: 90 }, cell: { g: 'panda', ry: -90 }, up: { g: 'bed', ry: 0 }, roof: { g: 'roof', ry: 0 }, guest: { g: 'bed', ry: 90 }, town: { g: 'town', ry: 90 }, river: { g: 'river', ry: 180 }, subway: { g: 'subway', ry: 180 }, car: { g: 'subway', ry: 90 }, terminus: { g: 'terminus', ry: 0 },
  shotengai: { g: 'shotengai', ry: 180 }, cafe: { g: 'shotengai', ry: 180 }, record: { g: 'phones', ry: 180 }, arcade: { g: 'arcade', ry: 180 }, beach: { g: 'beach', ry: 180 }, backstage: { g: 'backstage', ry: 180 },
  gugu: { g: 'dove', ry: -90 }, clinic: { g: 'clinic', ry: 180 }, lab: { g: 'lab', ry: -90 }, office: { g: 'clinic', ry: 90 }, agency: { g: 'lens', ry: 0 }, crema: { g: 'flame', ry: -90 },
};
/** 走路就能到的地方：菜单里有地图、能调天色 */
const LOCAL = ['house', 'base', 'cell', 'up', 'roof', 'guest', 'town', 'river', 'gugu', 'clinic', 'office', 'lab', 'agency', 'crema'];
const NEAR: Record<string, string[]> = { guest: ['house'], house: ['town', 'up'], up: ['house'], roof: ['up'], base: ['house'], cell: ['base'], town: ['house'], river: ['town'], subway: ['car'], car: ['subway'], shotengai: ['cafe'], cafe: ['shotengai'], record: ['shotengai'], arcade: [], beach: [], backstage: [], terminus: [], gugu: ['clinic'], clinic: ['gugu', 'office'], office: ['clinic'], lab: ['clinic'], agency: ['gugu'], crema: ['gugu'] };
/** 家附近可以从地图直接过去的地方：[区域, 落脚点, 朝向] */
const TRAVEL: Record<string, [string, string, number]> = { house: ['house', 'doorIn', 90], roof: ['roof', 'spawn', 0], konbini: ['town', 'k_front', 0], park: ['town', 'p_bench', 0], shrine: ['town', 's_front', 180], river: ['river', 'spawn', 180], subway: ['subway', 'spawn', 180], bus: ['town', 'busStop', 90], gugu: ['gugu', 'spawn', -90] };
const PLACES: Place[] = [{ id: 'house', g: 'house', x: -19.6, y: 6.4, c: C.CORAL }, { id: 'konbini', g: 'konbini', x: -5.3, y: -15, c: '#35a86a' }, { id: 'park', g: 'park', x: 12, y: 6, c: '#5da84a' }, { id: 'shrine', g: 'shrine', x: -22.2, y: -24, c: '#e0543c' }, { id: 'gugu', g: 'dove', x: -41, y: -11.4, c: '#22b2a6' }, { id: 'river', g: 'river', x: 23, y: -30, c: '#1fa8e8' }, { id: 'subway', g: 'subway', x: 14.6, y: -12.4, c: '#ff8a1f' }, { id: 'bus', g: 'bus', x: 23, y: 1.6, c: '#2fa88a' }];

export const TIERKEY = 'shadowlee.interlude.quality';
function autoTier(): Tier {
  let s: string | null = null; try { s = localStorage.getItem(TIERKEY); } catch { /* 浏览器不让用本地存储：按显卡自动挑 */ } if (s === 'high' || s === 'medium' || s === 'low') return s;
  let gpu = ''; try { const g = document.createElement('canvas').getContext('webgl2')!; const x = g.getExtension('WEBGL_debug_renderer_info'); gpu = String(x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER)); g.getExtension('WEBGL_lose_context')?.loseContext(); } catch { /* 拿不到就按中档 */ }
  const mem = (navigator as any).deviceMemory ?? 8; if (/SwiftShader|llvmpipe|Software/i.test(gpu)) return 'low'; if (matchMedia('(pointer:coarse)').matches) return /Apple (A1[5-9]|M\d)|Adreno.*7[3-9]\d|Apple GPU/i.test(gpu) ? 'medium' : 'low';
  if (/RTX|RX [5-9]\d{3}|Radeon Pro|Apple M\d|GTX 1[06-9]|Arc/i.test(gpu) && mem >= 8) return 'high'; if (/Intel|HD Graphics|Mali|Adreno/i.test(gpu)) return /Iris|Xe/i.test(gpu) ? 'medium' : 'low'; return 'medium';
}

const GUGU_BGM: Record<string, string> = { gugu: 'gugu', clinic: 'pt_clinic', office: 'pt_clinic', agency: 'pt_detective', lab: 'pt_basement', crema: 'pt_crema', cell: 'gugu_b' };
export class World {
  stage!: Stage; ui: Ui; wipe: Wipe; tier: Tier = autoTier(); A: AreaScene | null = null; area = ''; player = new Player(this); npcs = new Npcs(this); t = 0;
  dousha!: Actor; shitsu!: Actor; /** 客人：见过面、用到了才加载 */ guests = new Map<Who, Actor>(); /** 除了豆沙以外的人 */ get others() { return [this.shitsu, ...this.guests.values()]; } keys = new Set<string>(); busy = 0; carry: { kind: Carry; obj: THREE.Object3D } | null = null; modal: Modal | null = null; private overlay = 0;
  private inters: Inter[] = []; private ticks: { a: string; f: (dt: number) => void }[] = []; private tweens: { t: number; d: number; f: (k: number) => void; end?: () => void }[] = []; private timers: { t: number; f: () => void }[] = []; private cache = new Map<string, Promise<AreaScene>>(); private order: string[] = [];
  private raf = 0; private last = 0; private unbind = () => {}; private going = false; private bgm: string | null = null; private quiet = 0; private slow = 0; private frames = 0; private dead = false; private calmT = 0; private preT = 5;
  home!: HomeCtl; town!: TownCtl; far!: FarCtl; time!: TimeCtl; crown!: THREE.Object3D; phones!: THREE.Object3D; private enterCbs: ((id: string) => void)[] = []; noRender = false;
  constructor(public host: HTMLElement, public hooks: VillaHooks) {
    (window as any).__villa = this; host.style.touchAction = 'none'; this.stage = new Stage(host, this.tier); this.ui = new Ui(host, { press: () => this.press(), exit: () => this.menu(), menu: () => this.corner(), clock: () => { if (!this.modal && !this.overlay) this.time.open(); } }); this.wipe = new Wipe(host);
  }
  get me() { return this.dousha.object.position; }
  get going2() { return this.going; }
  /** 牌桌自己管镜头 */ modalCam: ((c: THREE.PerspectiveCamera, dt: number) => void) | null = null; /** 阁楼唱片机选的曲子 */ houseMusic = '';
  get S() { return this.A!.spots; }
  get covered() { return this.overlay > 0; }
  get locked() { return this.going || (!!this.modal && !this.modal.free) || this.overlay > 0; }
  dyn(n: string) { return this.A?.dyn[n] as THREE.Group | undefined; }

  // ======================================================== 加载
  async load() {
    const P = this.hooks.progress; P(.04); let n = 0; const wait = <T,>(p: Promise<T>) => p.then(x => { P(.06 + .9 * ++n / 3); return x; }); const start = this.getArea('house');
    const [d, s] = await Promise.all([wait(loadDousha()), wait(loadShitsu()), wait(start)]); if (this.dead) return; this.dousha = d; this.shitsu = s; this.stage.scene.add(d.object, s.object);
    this.crown = makeCrown(); this.crown.visible = false; this.crown.position.set(.03, .27, 0); this.crown.rotation.z = .18; this.crown.scale.setScalar(1.15); this.phones = makeHeadphones(); this.phones.visible = false; this.phones.position.set(0, .095, -.01); this.phones.scale.set(1.5, 1.35, 1.35); d.headBone?.add(this.crown, this.phones); this.satchel = new Satchel(d, [.2, .8, .02], 1.15); this.wear = new Wear(this);
    this.time = setupTime(this); this.bind(); this.home = setupHome(this); this.town = setupTown(this); this.far = setupFar(this); setupGugu(this); initDay(this); setupBeach(this); setupPlay(this); setupFlames(this); setupQuilts(this); setupShutters(this); await this.home.ready; this.enter(await start, 'spawn', AREAS.house.ry * D2R); this.stage.renderer.compile(this.stage.scene, this.stage.camera); this.step(1 / 60); P(1);
  }
  getArea(id: string) { let p = this.cache.get(id); if (!p) { p = this.stage.load(id); p.catch(() => this.cache.delete(id)); this.cache.set(id, p); } this.order = [...this.order.filter(x => x !== id), id]; return p; }
  private evict() { const max = this.tier === 'high' ? 3 : 2; while (this.order.length > max) { const id = this.order.find(x => x !== this.area); if (!id) return; this.order = this.order.filter(x => x !== id); const p = this.cache.get(id); this.cache.delete(id); p?.then(a => a !== this.A && a.dispose()); } }
  /** 换到某个区域的某个落脚点（没有动画） */
  enter(a: AreaScene, spot: string | THREE.Vector3, ry: number, camYaw?: number) {
    this.clearProps(); /* 赶在重画太阳阴影之前，不然影子还留着 */ this.A = a; this.area = a.json.id; this.order = [...this.order.filter(x => x !== this.area), this.area]; this.time.sync(); this.stage.setArea(a, outdoor().mode); const p = typeof spot === 'string' ? a.spots[spot] ?? a.spots.spawn : spot; this.player.over = null; this.npcs.setArea(a); this.preT = 5;
    this.player.place(p, ry, camYaw); this.entered(); this.casters(); this.lights(1, true); this.ui.setMode(this.zoneGlyph()); this.ui.title(AREA_NAME[this.area] ?? ''); this.evict();
  }
  casters() { this.stage.casters = [this.dousha, ...this.others].filter(x => x && x.object.visible && x.object.parent === this.stage.scene).map(x => x!.object); }
  onEnter(f: (id: string) => void) { this.enterCbs.push(f); }
  /** 进场时摆的临时东西都从这里放进场景：下次进场（换地方、换时间）先统一收走再重新摆，不会留影，也不会叠两份 */
  prop<T extends THREE.Object3D>(o: T, to: THREE.Object3D = this.A!.root): T { to.add(o); this.props.push(o); return o; } private props: THREE.Object3D[] = [];
  private clearProps() { for (const o of this.props) { o.removeFromParent(); o.traverse(x => { const m = x as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; if (!m.isMesh || (m.material as any).isShaderMaterial /* 小玩具是共用的，留着 */) return; m.geometry.dispose(); m.material.map?.dispose(); m.material.dispose(); }); } this.props = []; }
  /** 通知大家进了新场景。一个出错不连累后面的 */ private entered() { this.clearProps(); for (const f of this.enterCbs) try { f(this.area); } catch (e) { console.error(e); } }
  /** 转场收尾：不管前面顺不顺利，幕布一定要揭开 */ private uncover() { try { this.step(1 / 60); } catch (e) { console.error(e); } this.going = false; void this.wipe.reveal(); }
  /** 走进另一个地方：色带盖上 → 换场景 → 从熊猫头的洞里露出来 */
  async go(id: string, spot: string | THREE.Vector3 = 'spawn', o: { ry?: number; g?: Glyph; door?: boolean; before?: () => void; camYaw?: number } = {}) {
    if (this.going) return; this.going = true; this.player.goal = null; this.ui.showPrompt(null); if (o.door !== false) this.doorSound(); const g = o.g ?? AREAS[id]?.g ?? 'town'; const load = this.getArea(id);
    try { const [a] = await Promise.all([load, this.wipe.cover(g)]); if (this.dead) return; this.endModal(true); this.ui.clear(); this.dropCarry(true); this.enter(a, spot, (o.ry ?? AREAS[id]?.ry ?? 0) * D2R, o.camYaw === undefined ? undefined : o.camYaw * D2R); o.before?.(); this.step(1 / 60); await new Promise(r => setTimeout(r, Wipe.instant ? 0 : 60)); }
    catch (e) { console.error(e); this.ui.pill('……', 120); }
    this.going = false; void this.wipe.reveal();
  }
  /** 画面已经被别的东西盖住时换地方，不放转场 */
  async goQuiet(id: string, spot: string, ry: number) { if (this.going) return; this.going = true; try { const a = await this.getArea(id); if (this.dead) return; this.ui.clear(); this.enter(a, spot, ry * D2R); this.step(1 / 60); } catch (e) { console.error(e); } this.going = false; }
  /** 同一套色带，但只是时间过去（坐车、换天色）。返回 mid 有没有做成（要下载的东西可能没下来），收了钱的地方靠它退 */
  async fade(g: Glyph, mid: () => void | Promise<void>, hold = 0): Promise<boolean> { if (this.going) return false; this.going = true; let ok = true; await this.wipe.cover(g); try { await mid(); } catch (e) { ok = false; console.error(e); this.ui.pill('……', 120); } if (hold && !Wipe.instant) await new Promise(r => setTimeout(r, hold)); if (this.dead) return ok; this.uncover(); return ok; }
  /** 日历翻页的转场，盖住的时候换时间、换天气 */
  async pass(from: SkyMode, to: SkyMode, mid: () => void | Promise<void>) { if (this.going) return; this.going = true; await this.wipe.calendar(from, to); this.clearProps(); try { await mid(); } catch (e) { console.error(e); } if (this.dead) return; this.lights(1, true); this.entered(); this.ui.setMode(this.zoneGlyph()); saveOutdoor(); this.uncover(); }
  /** 直接换到某个时段（日历、测试） */
  async setMode(to: SkyMode) { const T: Record<SkyMode, [number, Weather]> = { morning: [at(7, 30), 'sun'], day: [at(12, 30), 'sun'], dusk: [at(17, 20), 'sun'], night: [at(20, 30), 'sun'], rain: [at(14), 'rain'], festival: [at(19, 20), 'fest'] }; await this.time.to(T[to][0], T[to][1]); }
  doorSound() { synthNoise(.12, .05, 420, 1.4); synthTone(196, .07, 'triangle', .05, 150, .03); synthNoise(.2, .03, 900, .8, .16); }

  // ======================================================== 互动登记
  inter(a: string, p: string | (() => THREE.Vector3 | null | undefined), r: number, icon: IconKind | (() => IconKind), act: () => void, ok: () => boolean = () => true, h = 1.7, name?: string | (() => string)) { this.inters.push({ a, p: typeof p === 'string' ? () => this.A?.spots[p] : p, r, icon, ok, act, h, key: typeof p === 'string' ? a + '/' + p : a, name }); }
  examine(a: string, spot: string, r: number, text: string | (() => string), then?: () => void) { this.inter(a, spot, r, 'eye', () => { this.face(this.S[spot]); this.card(typeof text === 'function' ? text() : text); this.reach(); then?.(); }); }
  tick(a: string, f: (dt: number) => void) { this.ticks.push({ a, f }); }
  private nearest(): Inter | null {
    if (this.modal || this.going || this.busy > 0 || this.overlay) return null; const p = this.me, fx = Math.sin(this.player.heading), fz = Math.cos(this.player.heading); let best: Inter | null = null, bd = 1e9;
    for (const it of this.inters) { if (it.a !== this.area && it.a !== '*') continue; const q = it.p(); if (!q || Math.abs(q.y - p.y) > 1.1 || (this.carry && it.icon !== 'orange' && it.icon !== 'paw')) continue; const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); if (d > it.r || !it.ok()) continue; const s = d + (d > .25 ? (1 - (dx * fx + dz * fz) / d) * .28 : 0); if (s < bd) { bd = s; best = it; } } return best;
  }
  /** 隐藏委托：返回 true 表示这次互动它接过去了 */ hook: ((key: string) => boolean) | null = null;
  press() { if (this.going) return; if (this.modal) { this.modal.press?.(); return; } if (this.overlay || this.busy > 0) return; const it = this.nearest(); if (it) { this.player.goal = null; if (this.hook?.(it.key)) return; it.act(); } }

  // ======================================================== 常用小工具
  card(t: string) { this.ui.caption(t); }
  say(l: readonly string[], sec?: number) { this.ui.say(l, sec); }
  tween(d: number, f: (k: number) => void, end?: () => void) { this.tweens.push({ t: 0, d, f, end }); }
  later(sec: number, f: () => void) { this.timers.push({ t: sec, f }); }
  face(p: THREE.Vector3) { const ry = Math.atan2(p.x - this.me.x, p.z - this.me.z); if (Math.hypot(p.x - this.me.x, p.z - this.me.z) > .1) this.player.heading = ry; const o = this.dousha.object, a = o.rotation.y; this.tween(.18, k => { o.rotation.y = a + Math.atan2(Math.sin(this.player.heading - a), Math.cos(this.player.heading - a)) * k; }); }
  oneShot(c: Clip, sec: number, then?: () => void) { this.busy = sec; this.player.v = 0; this.dousha.current = ''; this.dousha.play(c, { loop: false, fade: .12 }); if (then) this.later(sec * .8, then); }
  reach() { this.oneShot('Interact', .7); }
  coin(n: number) { if (!n) return; const o = outdoor(); o.wallet = Math.max(0, o.wallet + n); saveOutdoor(); this.ui.coin(n); if (n > 0) for (let i = 0; i < Math.min(6, n); i++) synthTone(1500 + i * 130, .05, 'square', .03, undefined, i * .06); }
  /** tell：全屏的小游戏会盖住下面的说明条，自己找地方显示 */
  pay(n: number, tell = (t: string) => this.card(t)) { const o = outdoor(); if (o.wallet < n) { tell(`熊猫币不够了（还剩 ${o.wallet} 枚）。和小室打几局十点半赢点回来吧。`); return false; } o.wallet -= n; saveOutdoor(); this.ui.coin(-n); synthTone(1320, .06, 'square', .05); return true; }
  satchel: Satchel | null = null; wear: Wear | null = null;
  /** 收进背包，返回是不是第一次拿到 */
  gain(id: string, n = 1) { this.satchel?.bump(); const o = outdoor(), b = (o.bag ??= {}); const first = !b[id]; b[id] = (b[id] ?? 0) + n; saveOutdoor(); return first; }
  pickUp(kind: Carry, obj: THREE.Object3D) { this.dropCarry(true); this.carry = { kind, obj }; this.dousha.object.add(obj); obj.position.set(0, .93, .3); this.ui.holding(kind === 'parcel' ? 'paw' : kind); }
  dropCarry(quietly = false) { if (!this.carry) return; this.carry.obj.removeFromParent(); this.carry = null; this.ui.holding(null); if (!quietly) synthTone(300, .06, 'triangle', .05, 200); }
  flash(col = '#fff', k = 1) { const f = el('', '', 'div', `position:absolute;inset:0;background:${col};z-index:60;pointer-events:none;opacity:${k};transition:opacity .5s`); this.host.appendChild(f); requestAnimationFrame(() => requestAnimationFrame(() => { f.style.opacity = '0'; })); setTimeout(() => f.remove(), 600); }
  /** 轻轻的一团烟（换位置用） */
  puff(p: THREE.Vector3) { const g = new THREE.Group(); for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(.09, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff4e2, transparent: true, opacity: .8 })); m.userData.d = new THREE.Vector3().randomDirection().multiplyScalar(.5); g.add(m); } g.position.copy(p); this.stage.scene.add(g); this.tween(.5, k => g.children.forEach(c => { c.position.copy(c.userData.d).multiplyScalar(k); c.scale.setScalar(1 + k * .8); ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = .8 * (1 - k); }), () => { g.removeFromParent(); g.children.forEach(c => { (c as THREE.Mesh).geometry.dispose(); ((c as THREE.Mesh).material as THREE.Material).dispose(); }); }); }
  camTo(pos: THREE.Vector3, look: THREE.Vector3, fov = 44, k = 4.5, cut = false) { const o = this.player.over; if (cut) this.player.snap(); else if (!o || o.pos.distanceTo(pos) > 1 || o.look.distanceTo(look) > 1) { if (this.far1(pos, look)) this.dissolve(); } this.player.over = { pos, look, fov, k }; }
  /** 新镜头和现在差得多不多：要转过大半圈、飞过大半间屋子的，就不让镜头飞了 */ private far1(pos: THREE.Vector3, look: THREE.Vector3) { const c = this.stage.camera, d = c.getWorldDirection(V(0, 0, 0)); return c.position.distanceTo(pos) > 5 || d.angleTo(look.clone().sub(pos)) > .95; }
  private ghost: HTMLCanvasElement | null = null; private ghostT = 0;
  /** 叠化：留住上一格画面慢慢淡掉，镜头直接到新位置，中间不甩 */
  dissolve() { this.player.snap(); if (this.noRender || this.going || this.wipe.busy || this.t - this.ghostT < .12 || this.modal?.view?.()) return; this.ghostT = this.t; const s = this.stage.renderer.domElement, h = this.ghost ??= document.createElement('canvas'), k = Math.min(1, 1440 / s.width); this.stage.render(0, V(this.me.x, this.me.y + .8, this.me.z)); h.width = Math.round(s.width * k); h.height = Math.round(s.height * k); h.getContext('2d')!.drawImage(s, 0, 0, h.width, h.height); h.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;opacity:1;transition:none'; s.after(h); void h.offsetWidth; h.style.transition = 'opacity .36s ease-in-out'; h.style.opacity = '0'; }
  camFree(cut = false) { if (this.player.over && !cut) { const p = this.player, q = Math.cos(p.pitch) * p.dist, a = V(this.me.x, this.me.y + 1.22, this.me.z); if (this.far1(a.clone().add(V(Math.sin(p.yaw) * q, Math.sin(p.pitch) * p.dist, Math.cos(p.yaw) * q)), a)) this.dissolve(); } this.player.over = null; if (cut) this.player.snap(); }
  /** 屏幕坐标（0–1），在镜头后面时返回 null */
  project(p: THREE.Vector3) { const q = p.clone().project(this.stage.camera); return q.z < 1 ? { x: (q.x + 1) / 2, y: (1 - q.y) / 2 } : null; }
  foot(run: boolean) { const out = !!this.A?.json.outdoor; synthNoise(.05, run ? .02 : .012, out ? 700 + Math.random() * 300 : 360 + Math.random() * 120, 1.1); }
  /** 坐下：把人放到座面上（按动作里胯的高度算，不会陷进去也不会悬空） */
  /** 坐到椅面上：先量椅面离地多高，脚踩得到就踩地，踩不到就悬着；坐得太靠里、小腿会穿进坐垫前沿的，自动往前挪一点。Seiza_Loop 是跪坐在垫子上；high 直接指定坐多高（秋千、滑梯这种脚不着地的） */
  sitAt(a: Actor, seat: THREE.Vector3, ry: number, clip: Clip = 'Sitting_Idle_Loop', high?: number) {
    const o = a.object, s = Math.sin(ry), c = Math.cos(ry), low = clip === 'Seiza_Loop'; let h = low ? 0 : high ?? seat.y - this.player.surface(seat.x + s * .4, seat.z + c * .4, seat.y + .25), n = 0; if (!low && high === undefined) { if (!(h > .12 && h < 1.1)) h = a.motion.ankle + .38; n = this.clearShin(a, seat, s, c, h); }
    a.motion.seat = low ? null : h; a.motion.cut(); a.current = ''; a.play(clip, { fade: 0 }); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); a.motion.update(0); o.updateMatrixWorld(true); const hip = a.motion.hipBone.getWorldPosition(new THREE.Vector3()); o.rotation.y = ry; o.position.set(seat.x + s * n - (hip.x * c + hip.z * s), seat.y - h, seat.z + c * n - (hip.z * c - hip.x * s)); a.settle();
    a.light.uSeat.value.set(seat.x + s * n, high === undefined ? this.seatTop(seat, s, c) : 0, seat.z + c * n, high === undefined ? 1 : 0); a.light.uSeatF.value.set(s, c);
  }
  /** 坐垫看得见的那个面有多高（碰撞盒子是简化过的，差几厘米） */
  private tops = new Map<string, number>(); private seatTop(seat: THREE.Vector3, s: number, c: number) { const id = this.area + seat.toArray().map(x => x.toFixed(2)).join(), had = this.tops.get(id); if (had !== undefined) return had; const r = new THREE.Raycaster(); r.far = .5; let y = -9; for (const [f, e] of [[.12, .16], [.12, -.16]]) { r.ray.origin.set(seat.x + s * f + c * e, seat.y + .25, seat.z + c * f - s * e); r.ray.direction.set(0, -1, 0); const h = r.intersectObjects(this.A?.statics ?? [], false)[0]; if (h) y = Math.max(y, h.point.y); } y = Math.abs(y - seat.y) < .16 ? y : seat.y; this.tops.set(id, y); return y; }
  /** 小腿正后方就是坐垫前沿：量一下离得够不够，不够就返回要往前挪多少 */
  private clearShin(a: Actor, seat: THREE.Vector3, s: number, c: number, h: number) { const b = this.A?.bvh; if (!b) return 0; const D = a.motion.thigh * .93 - .05, far = .32; let n = 0; const ray = new THREE.Ray(V(0, 0, 0), V(-s, 0, -c)); for (const k of [.25, .5, .75, .92]) for (const q of [-.09, 0, .09]) { ray.origin.set(seat.x + s * (D + far) + c * q, seat.y - h + h * k, seat.z + c * (D + far) - s * q); const t = b.raycastFirst(ray, THREE.DoubleSide); if (!t || !t.face || t.distance > far + D) continue; const f = D + far - t.distance; if (f > D + .16 || Math.abs(t.face.normal.x * s + t.face.normal.z * c) < .5) continue; n = Math.max(n, f + .095 - D); } return Math.min(.3, n); }
  /** 坐一会儿：按任意键起来 */
  sit(seat: THREE.Vector3, ry: number, back: THREE.Vector3, o: { lines?: readonly string[]; clip?: Clip; high?: number; cam?: { pos: THREE.Vector3; look: THREE.Vector3; fov?: number }; update?: (dt: number) => void; end?: () => void; ask?: () => void; /** 坐着时按 E 会做的事叫什么 */ hint?: string } = {}) {
    this.player.goal = null; this.sitAt(this.dousha, seat, ry, o.clip, o.high); this.player.heading = ry; let i = 0, t = o.lines ? .2 : 0, age = 0; if (o.cam) this.camTo(o.cam.pos, o.cam.look, o.cam.fov ?? 44, 3);
    const up = () => { this.endModal(); }; this.setModal({ hud: true, music: undefined, update: dt => { age += dt; if (o.lines && i < o.lines.length && (t -= dt) <= 0) { this.card(o.lines[i++]); t = 3; } if (o.ask && o.hint && age > .7) this.ui.showPrompt('play', .5, .74, o.hint); o.update?.(dt); }, press: () => { if (o.ask) { if (age > .4) { up(); o.ask(); } } else if (age > .4) up(); }, key: (k, down) => { if (down && age > .4 && /^(Key[WASD]|Arrow|Escape)/.test(k)) { up(); return true; } }, esc: up, end: () => { this.camFree(); this.player.place(back, ry, this.player.yaw); this.player.camera(0); this.dousha.play('Idle_Loop', { fade: .2 }); o.end?.(); } });
  }
  /** 右上角的键：盖着界面就关掉它，在小玩法里就退出，平时打开菜单 */
  private corner() { if (this.going) return; if (this.overlay) { dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape' })); return; } const m = this.modal; if (m) (m.out ?? m.esc)?.(); else this.menu(); }
  private cornerFace() { const m = this.modal; this.ui.covered(this.overlay > 0); this.ui.corner(this.overlay ? '关闭' : !m ? '' : m.out || m.esc ? '退出' : null); }
  setModal(m: Modal) { this.endModal(true); this.modal = m; this.cornerFace(); this.ui.showPrompt(null); this.ui.hud(m.hud ?? false); this.ui.hints(!!m.free || m.keys !== false); this.keys.clear(); }
  endModal(silent = false) { const m = this.modal; if (!m) return; if (!silent && (this.player.over || this.modalCam)) this.dissolve(); this.modal = null; this.modalCam = null; this.cornerFace(); m.end?.(); this.ui.hud(true); this.ui.hints(true); this.keys.clear(); void silent; this.ui.coin(); }
  /** 盖一层界面（菜单、地图、背包）：打开时不能走 */
  cover(open: (close: () => void) => void) { this.overlay++; this.cornerFace(); this.keys.clear(); this.ui.showPrompt(null); this.ui.title(''); let on = true; open(() => { if (on) { on = false; this.overlay--; this.cornerFace(); this.keys.clear(); } }); }
  menu() {
    if (this.going || this.overlay) return; if (this.modal) { this.modal.esc?.(); return; } const near = LOCAL.includes(this.area); sfx('click');
    this.cover(close => { const rows: Row[] = []; if (near) rows.push({ g: 'map', label: '地图', c: C.MINT, act: () => { close(); this.map(); } }); rows.push({ g: 'eye', label: SHOOT.name, c: '#ffd0a0', act: () => { close(); if (!this.modal && !this.carry) openCamera(this); } }, { g: 'album', label: '背包', c: C.LEMON, act: () => { close(); this.bag(); } }, { g: 'clock', label: '时间', c: '#b39cff', act: () => { close(); this.time.open(); } }, ...(this.home.party ? [{ g: 'party' as Glyph, label: PARTY.end, c: '#ffb03a', act: () => { close(); this.home.endParty(); } }] : []), { g: 'phones', label: '随身听', c: '#ff9ac8', act: () => { close(); openWalkman(); } }, { g: 'gear', label: SET.name, c: '#8ab0ff', act: () => { close(); this.cover(c2 => openSettings(this, c2)); } }, { g: 'door', label: '离开', c: C.CORAL, act: () => { close(); this.hooks.exit(); } }); openMenu(this.host, rows, close, 'panda'); });
  }
  map() { if (this.modal || this.going || this.overlay) return; if (!LOCAL.includes(this.area)) return; const here = this.area === 'town' ? this.town.zone() : ['house', 'base', 'cell', 'up', 'roof', 'guest'].includes(this.area) ? 'house' : this.area === 'river' ? 'river' : 'gugu'; this.cover(close => openMap(this.host, here, PLACES.map(p => ({ ...p, n: PLACE_NAME[p.id] })), id => { close(); const t = TRAVEL[id]; if (t) void this.go(t[0], t[1], { ry: t[2], g: PLACES.find(p => p.id === id)!.g, door: false }); }, close)); }
  bag() { if (this.modal || this.going || this.overlay) return; this.cover(close => { void import('./bag').then(async m => { await m.bagReady; m.openBag(this, close); }).catch(() => close()); }); }
  /** 换画质：整个渲染器重建，人物和位置留着。先按新画质把这个地方下载好再拆旧的，没下成就还用原来的 */
  async setTier(t: Tier) {
    const was = this.tier, keep = (v: Tier) => { try { localStorage.setItem(TIERKEY, v); } catch { /* 存不了就只管这一次 */ } }; keep(t); if (t === was) return;
    await this.fade('gear', async () => {
      const at = this.me.clone(), ry = this.player.heading, id = this.area; texTier(t); let next: AreaScene, retoy: () => void; try { [next, retoy] = await Promise.all([loadArea(id, t), retexToys()]); } catch (e) { texTier(was); keep(was); throw e; } if (this.dead) { next.dispose(); return; }
      const old = this.stage, all = [this.dousha, ...this.others]; for (const a of all) { a.object.removeFromParent(); freeTree(a.object); } this.dropCaches(); this.A = null; old.dispose(); retoy(); dropTex(); this.tier = t; this.unbind(); this.stage = new Stage(this.host, t); this.host.prepend(this.stage.renderer.domElement); this.bind(); for (const a of all) this.stage.scene.add(a.object);
      this.cache.set(id, Promise.resolve(next)); this.order = [id]; this.enter(next, at, ry);
    });
  }
  private dropCaches() { for (const p of this.cache.values()) void p.then(a => a.dispose()).catch(() => {}); this.cache.clear(); this.order = []; }

  // ======================================================== 输入
  private bind() {
    this.stage.fx.onBoom = () => synthNoise(.9, .035, 150, 1, .5); const c = this.stage.renderer.domElement; const typing = (e: KeyboardEvent) => /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement)?.tagName ?? '');
    const kd = (e: KeyboardEvent) => {
      if (typing(e) || this.going || this.dead) return; const k = e.code; if (this.modal?.key?.(k, true, e)) { e.preventDefault(); return; } if (this.modal && !this.modal.hud && !this.modal.press && !this.modal.esc && !this.modal.free) return; if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (/^Arrow|^Space$|^Tab$/.test(k)) e.preventDefault(); if (!e.repeat) { if (k === 'KeyE' || k === 'Space' || k === 'Enter') { this.press(); return; } if (k === 'Escape') { if (this.modal) this.modal.esc?.(); else this.menu(); return; } if (k === 'Tab') { this.map(); return; } if (k === 'KeyB') { this.bag(); return; } if (k === 'KeyT' && !this.modal && !this.overlay) { this.time.open(); return; } if (k === 'KeyP' && !this.modal && !this.overlay && !this.going && !this.carry) { openCamera(this); return; } } this.keys.add(k);
    };
    const ku = (e: KeyboardEvent) => { this.keys.delete(e.code); this.modal?.key?.(e.code, false, e); }; const clear = () => this.keys.clear(); let d: { x: number; y: number; m: number; id: number } | null = null;
    const pd = (e: PointerEvent) => { if (d) return; d = { x: e.clientX, y: e.clientY, m: 0, id: e.pointerId }; c.setPointerCapture(e.pointerId); }; const pm = (e: PointerEvent) => { if (!d || e.pointerId !== d.id) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; d.x = e.clientX; d.y = e.clientY; d.m += Math.abs(dx) + Math.abs(dy); if (!this.player.over) this.player.drag(dx, dy); };
    const pu = (e: PointerEvent) => { if (!d || e.pointerId !== d.id) return; const tap = d.m < 7; d = null; if (!tap || this.going || this.overlay) return; if (this.modal) { this.modal.press?.(); return; } if (this.player.over) return; const r = c.getBoundingClientRect(), ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), this.stage.camera); const h = this.A?.bvh?.raycastFirst(ray.ray, THREE.DoubleSide) ?? null; if (!h) return; const n = this.nearest(), q = n?.p(); if (n && q && Math.hypot(q.x - h.point.x, q.z - h.point.z) < .8) this.press(); else if (e.pointerType === 'mouse') this.player.goal = h.point.clone(); };
    const wh = (e: WheelEvent) => { if (!this.player.over && !this.modalCam && !this.modal?.view) this.player.zoom(e.deltaY); }, rs = () => this.stage.resize(), st = () => this.ui.coin(); addEventListener('storage', st); addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('blur', clear); addEventListener('resize', rs); c.addEventListener('pointerdown', pd); c.addEventListener('pointermove', pm); c.addEventListener('pointerup', pu); c.addEventListener('pointercancel', () => { d = null; }); c.addEventListener('wheel', wh, { passive: true });
    this.unbind = () => { removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('blur', clear); removeEventListener('resize', rs); removeEventListener('storage', st); };
  }

  // ======================================================== 每帧
  start() { this.last = performance.now(); const loop = () => { this.raf = requestAnimationFrame(loop); const n = performance.now(), dt = (n - this.last) / 1000; this.last = n; this.pace(dt); this.step(Math.min(.05, dt)); }; loop(); }
  pause() { cancelAnimationFrame(this.raf); }
  /** 屏幕自己多久刷新一次（秒）；0 = 还当它是 60Hz 以上 */ beat = 0; private gaps: number[] | null = null; private last90 = 0;
  /** 掉帧就悄悄降一点分辨率，稳了再升回来。省电模式、50Hz 的屏幕本来就慢，降了也没用：每次降之前先空几帧不画，看刷新有没有变快，没有就是屏幕只有这么快 */
  private pace(dt: number) {
    const probe = this.gaps; if (dt > .25 || this.going || this.wipe.busy || this.modal?.calm) { this.slow = this.frames = 0; if (probe) { this.gaps = null; this.noRender = false; } return; }
    if (probe) { probe.push(dt); if (probe.length < 8) return; this.gaps = null; this.noRender = false; const g = probe.slice(3).sort((a, b) => a - b)[2]; this.beat = g > .0185 ? g : 0; if (this.last90 > Math.max(1 / 42, this.beat * 1.43)) { this.stage.scale *= .86; this.stage.resize(); this.quiet = 0; } return; }
    this.slow += dt; if (++this.frames < 90) return; const f = this.last90 = this.slow / this.frames; this.slow = this.frames = 0; const s = this.stage.scale; if (f < this.beat * .9) { this.beat = 0; return; }   // 比记下的还快：省电模式关了，或者换了屏幕。重新看
    if (f > Math.max(1 / 42, this.beat * 1.43) && s > .56) { this.gaps = []; this.noRender = true; } else if (f < Math.max(1 / 57, this.beat * 1.1) && s < 1 && ++this.quiet > 8) { this.stage.scale = Math.min(1, s * 1.08); this.stage.resize(); this.quiet = 0; }
  }
  frame(n = 1) { for (let i = 0; i < n; i++) this.step(1 / 30); }
  fastForward(sec: number) { this.noRender = true; for (let t = 0; t < sec; t += 1 / 30) this.step(1 / 30); this.noRender = false; }
  private lights(dt: number, snap = false) {
    // 脚边的软影只有 4 份：留给豆沙和离她最近的三个人
    const b = U.uBlob.value as THREE.Vector4[], m = this.player.at; for (const v of b) v.w = 0; const on = [this.dousha, ...this.others].filter(a => a.object.visible && a.object.parent === this.stage.scene); for (const a of on) { const p = a.object.position; updateCharLight(a.light, this.A, V(p.x, p.y + .2, p.z), dt, snap); }
    on.sort((x, y) => x === this.dousha ? -1 : y === this.dousha ? 1 : x.object.position.distanceToSquared(m) - y.object.position.distanceToSquared(m)); on.slice(0, b.length).forEach((a, i) => { const p = a.object.position; b[i].set(p.x, a === this.dousha ? this.player.at.y : p.y, p.z, .27); });
  }
  step(dt: number) {
    this.t += dt; for (const w of [...this.tweens]) { w.t += dt; const k = Math.min(1, w.t / w.d); w.f(k); if (k >= 1) { this.tweens.splice(this.tweens.indexOf(w), 1); w.end?.(); } } for (const x of [...this.timers]) if ((x.t -= dt) <= 0) { this.timers.splice(this.timers.indexOf(x), 1); x.f(); }
    this.busy = Math.max(0, this.busy - dt); this.time.step(dt); this.modal?.update?.(dt); if (this.modal?.still?.() && !this.wipe.busy) { this.music(); return; } const view = this.modal?.view?.() ?? null; if (!view) { this.npcs.tick(dt); this.player.move(dt); this.player.pushers.length = 0; /* 下面各处登记的碰撞，留到下一帧走路时用 */ for (const t of this.ticks) if (t.a === this.area || t.a === '*') t.f(dt); } else for (const t of this.ticks) if (t.a === '*') t.f(dt);
    this.music(); this.dousha.update(dt); this.satchel?.update(dt); if (!view) for (const a of this.others) if (a.object.visible) a.update(dt); if (!view) { if (this.modalCam) { this.player.solid(); this.modalCam(this.stage.camera, dt); } else this.player.camera(dt); } this.dousha.object.visible = view ? true : !this.player.near && !this.home.hidden && !this.modal?.solo; this.lights(dt);
    const it = this.nearest(), q = it?.p(); if (it && q) { const s = this.project(V(q.x, q.y + it.h, q.z)); if (this.player.over && (!s || s.x < .04 || s.x > .96 || s.y < .06 || s.y > .96)) this.ui.showPrompt(null); else { const ic = typeof it.icon === 'function' ? it.icon() : it.icon; this.ui.showPrompt(ic, s?.x ?? .5, s?.y ?? .5, (typeof it.name === 'function' ? it.name() : it.name) ?? labelOf(it.key, ic)); } } else if (!this.modal || this.modal.free) this.ui.showPrompt(null);
    this.ui.update(dt, this.home.bubbleAt(), this.player.moving); if ((this.preT -= dt) < 0 && !this.going) { this.preT = 1e9; if (this.tier !== 'low') for (const n of (NEAR[this.area] ?? []).slice(0, 1)) if (!this.cache.has(n)) void this.getArea(n).then(() => this.evict(), () => {}); }
    if (this.noRender) return; if (this.modal?.calm && !this.wipe.busy) { this.calmT -= dt; if (this.calmT > 0) return; this.calmT = .1; } if (view) this.stage.render(dt, this.me, 3.2, view.scene, view.cam); else { this.stage.camera.updateMatrixWorld(); this.stage.render(dt, V(this.me.x, this.me.y + .8, this.me.z)); }
  }
  /** 立刻画一帧并返回照片 */
  photo(w: number, h: number) { this.stage.render(0, V(this.me.x, this.me.y + .8, this.me.z)); return this.stage.snap(w, h); }
  zoneGlyph(): Glyph { const m = outdoor().mode; return this.A?.json.outdoor ? m : AREAS[this.area]?.g ?? 'panda'; }
  private music() {
    let id: string | null | undefined = this.modal?.music; if (id === null) { if (this.bgm !== null) { this.bgm = null; score.scene(null); } return; }
    if (id === undefined) { const m = outdoor().mode, lit = !dark(), o = m === 'festival' ? 'pt_matsuri' : lit ? 'pt_dusk_walk' : 'pt_night'; id = this.area === 'town' ? this.town.music() ?? o : GUGU_BGM[this.area] ?? this.far.music(this.area) ?? (this.A?.json.outdoor ? o : this.area === 'house' ? this.houseMusic || (lit ? 'pt_home' : 'pt_home_night') : 'interlude'); } if (id !== this.bgm) { this.bgm = id; score.scene(id || null); }
  }
  // ======================================================== 对外（测试和 React 用）
  resize() { this.stage.resize(); }
  tp(x: number, y: number, z: number, yaw?: number) { this.player.place(V(x, y, z), yaw === undefined ? this.player.heading : yaw + Math.PI, yaw); this.player.camera(1); }
  async goto(id: string, spot = 'spawn', ry?: number) { Wipe.instant = true; await this.go(id, spot, { ry }); }
  dispose() { this.dead = true; cancelAnimationFrame(this.raf); this.unbind(); this.modal?.end?.(); this.modal = null; this.home?.dispose(); this.far?.dispose(); this.dropCaches(); for (const a of [this.dousha, ...this.others]) if (a) freeTree(a.object); this.ui.dispose(); this.wipe.dispose(); this.stage.dispose(); this.host.querySelectorAll('.iw-modal,.iw-own').forEach(e => e.remove()); if ((window as any).__villa === this) delete (window as any).__villa; }
}
export { World as Villa };
