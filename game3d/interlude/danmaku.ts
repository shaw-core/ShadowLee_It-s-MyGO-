// ============================================================
// 厕所大战 · 豆沙船（肉鸽弹幕射击）——逻辑层
//
// 直播 = 和一群捣乱的 Kimo熊（观众）对抗：它们发的评论就是子弹。第三幕的关底是 Kimo熊 本熊。
//   · WASD 移动；主武器自动往前打（开局三选一：星星 / 激光 / 音波）
//   · Q / 右键：次元转移——把画面里所有弹幕送去漫画次元，几秒后才回来（回来之前碰不到你）
//   · 空格：开麦（清屏）；J / K：技能；Shift：慢速；V / Tab：第一人称驾驶舱
// 一局 = 三幕，每幕在节点地图上选路：战斗 / 精英 / 事件 / 商店 / 休息 → 关底 Boss。
// 发育：道具（可叠加）、藏品（永久被动）、主武器满级 + 对应藏品进化、同标签凑 3 件触发流派加成。
// 内容表在 danmakuData.ts，画面由 cockpit.ts 画成 3D。
// ============================================================
import { emoteUrl, voiceUrl } from '../../core/fanAssets';
import { synthTone, synthNoise } from '../../core/audio';
import { iconURL, IconKind, keycap } from './icons';
import { ensureStyles } from './stream';
import { Meta, GEARS, saveMeta, pushRecord } from './streamMeta';
import { KIMO_FANS, fanAvatar } from './kimoFans';
import type { Api } from './danmakuData';
import { WEAPONS, WeaponId, ITEMS, ITEM, ItemDef, SETS, Tag, EVENTS, EventDef, C, ACTS, BossDef, FoeType, NodeKind, NODE_INFO, makeMap, DIFFS, DiffId } from './danmakuData';

export const W = 1100, H = 900;              // 场地变大：Kimo熊 在上面，豆沙在下面，中间留出走位空间
const FWD = -Math.PI / 2;
export interface Bullet {
  x: number; y: number; ang: number; sp: number; acc: number; spin: number; minSp: number; maxSp: number;
  r: number; w: number; h: number; kind: 'dot' | 'bar' | 'star' | 'q' | 'big'; color: string; grazed: boolean; t: number; ghost: number;
  reaim: number; split: number; dead?: boolean;
}
export interface Shot { x: number; y: number; vx: number; vy: number; dmg: number; homing: boolean; pierce: number; split?: boolean; assist?: number; }
export type { FoeType };
export interface Foe { x: number; y: number; vx: number; vy: number; r: number; hp: number; max: number; type: FoeType; cd: number; t: number; fan: number; state: number; tx: number; ty: number; hitT: number; }
export interface Pick { x: number; y: number; vx: number; vy: number; kind: 'gift' | 'heart' | 'orange' | 'bomb' | 'big'; }
export interface Puff { x: number; y: number; t: number; color: string; r: number; }
export interface EBeam { x: number; y: number; a: number; t: number; warn: number; dur: number; w: number; spin: number; follow: boolean; }
/** 豆沙的音波：从船往前推的一段弧 */
export interface Wave { x: number; y: number; r: number; t: number; life: number; arc: number; full: boolean; hit: Set<unknown>; a: number; }
export interface Boss {
  def: BossDef; x: number; y: number; tx: number; ty: number; hp: number; max: number; ci: number; timer: number;
  t: number; cd: number; ang: number; ang2: number; sub: number; slam: number; hitT: number; moveT: number; entering: boolean;
}
type SkillId = 'shield' | 'slow' | 'rally' | 'cat' | 'reflect' | 'missile' | 'beam';
const SKILL: Record<SkillId, { icon: IconKind; cd: number; name: string; text: string }> = {
  shield: { icon: 'shield', cd: 12, name: '熊猫护盾', text: '两秒内什么都砸不到你。' },
  slow: { icon: 'alarm', cd: 15, name: '熊猫闹钟', text: '三秒内弹幕和敌人都变慢。' },
  rally: { icon: 'magnet', cd: 13, name: '拉票', text: '把画面里的礼物全吸过来。' },
  cat: { icon: 'cat', cd: 20, name: '小室应援', text: '八秒内猫爪僚机 ×3。' },
  reflect: { icon: 'heart', cd: 12, name: '反射', text: '身边的弹幕全变成星星打回去。' },
  missile: { icon: 'star', cd: 14, name: '星星雨', text: '放出十六颗会追人的星星。' },
  beam: { icon: 'bolt', cd: 18, name: '大激光', text: '三秒内一直往前打一道很粗的激光。' },
};
const SKILL_IDS = Object.keys(SKILL) as SkillId[];
type EventId = 'wifi' | 'pot' | 'alarm' | 'window' | 'orange' | 'parcel';
const EVENT_ICON: Record<EventId, IconKind> = { wifi: 'wifi', pot: 'pot', alarm: 'alarm', window: 'window', orange: 'orange', parcel: 'paw' };
export const BAR_COLORS = ['#ff4f86', '#ff9f1a', '#3d8bff', '#22b573', '#a35cff'];
const VOICES = ['other_06.mp3', 'jiejie_02.mp3', 'other_09.mp3', 'baobao_02.mp3', 'mama_01.mp3', 'other_00.mp3'];
/** 三把主武器的伤害系数（乘在基准 DPS 上）。越容易打中系数越低；用自动躲弹机器人打实战关卡对齐（见 docs/qa） */
/** 主武器都不带自动追踪（追踪只来自藏品「追星手环」）；越难打中系数越高 */
/** E 切换的两种形态名字 */
const FORM_NAME: Record<WeaponId, [string, string]> = { star: ['散射', '集中'], laser: ['直射', '三叉'], wave: ['扇形', '音墙'] };
const STAR_K = 2.0, STAR_ASSIST = 0, LASER_K = 1.6, WAVE_K = 0.85;
/** 敌人血量倍率（普通难度下仍然要认真打）：杂兵 ×1.7，精英 ×2.6，Boss ×2.8；符卡限时相应 ×1.5 */
const MOB_HP = 1.7, ELITE_HP = 2.6, BOSS_HP = 2.8, CARD_TIME = 1.5;
const FOE_HP: Record<FoeType, number> = { basic: 6, triple: 8, ring: 9, flood: 10, dash: 5, sniper: 7, gift: 14 };
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const div = (p: HTMLElement, s: string, h = '') => { const d = document.createElement('div'); d.style.cssText = s; d.innerHTML = h; p.appendChild(d); return d; };
const TIP_CSS = 'position:absolute;left:50%;bottom:22%;transform:translateX(-50%);background:#fbf7ef;color:#4a3b33;padding:8px 16px;border-radius:12px;font:15px/1.5 "Klee One","KaiTi",serif;box-shadow:0 6px 20px rgba(0,0,0,.35);display:none;white-space:nowrap;z-index:12;pointer-events:none';
const PANEL_CSS = 'position:absolute;inset:0;z-index:10;pointer-events:auto;background:rgba(20,14,30,.66);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;animation:vfade .3s';
const CARD_CSS = (c: string) => `width:158px;min-height:208px;padding:12px 10px;box-sizing:border-box;border-radius:16px;background:#fffaf0;box-shadow:0 8px 24px rgba(0,0,0,.4);display:flex;flex-direction:column;align-items:center;gap:7px;cursor:pointer;transition:transform .12s;border:4px solid ${c};animation:cin .3s;color:#4a3b33`;
const RARITY_COLOR = ['', '#c9b8a6', '#6fa6ee', '#ffb02e'];

export interface RunResult { won: boolean; gifts: number; peak: number; }
export type ReactKind = 'hit' | 'bomb' | 'dodge' | 'kill' | 'graze' | 'boss' | 'phase' | 'win' | 'lose' | 'heal' | 'gift' | 'skill' | 'event' | 'warp';
export interface StreamHooks { react?(k: ReactKind): void; layer?(l: 0 | 1): void; heat?(viewers: number): void; view?(): void; }

export class StreamRun {
  private root: HTMLDivElement; private fx: HTMLCanvasElement; private ctx: CanvasRenderingContext2D;
  private hud: Record<string, HTMLDivElement> = {};
  private tip!: HTMLDivElement;
  private raf = 0; private last = 0; private running = true; paused = true;
  private keys = new Set<string>();
  // ---- 玩家 ----
  px = W / 2; py = H - 90;
  hp = 3; maxHp = 3; shield = 0; private bombs = 2; inv = 0;
  weapon: WeaponId = 'star'; wlv = 1; evolved = false;
  private fireT = 0; private waveT = 0; private fullWaveT = 3; 
  private skills: (SkillId | null)[] = [null, null]; private skillCd = [0, 0]; private cdMul = 1;
  shieldT = 0; slowT = 0; catT = 0; beamT = 0; private goldT = 0;
  warpCd = 0; warpMax = 8; private warpCharges = 1; private warpStock = 1; private warpDur = 2.6;
  private dmg = 1; private rate = 1; private multi = 0; private grazeR = 26; private grazeMul = 1; private iTime = 1.2; private speed = 280; private magnetR = 70;
  private tipValue = 1; private cats = 0; private grazeStacks: number[] = []; private grazeCount = 0; private giftCount = 0; private giftSinceRain = 0;
  /** 拿到的道具（id → 层数）和藏品 */
  items: Record<string, number> = {}; relics: string[] = [];
  // ---- 世界 ----
  bullets: Bullet[] = []; myShots: Shot[] = []; foes: Foe[] = []; picks: Pick[] = []; puffs: Puff[] = []; eBeams: EBeam[] = []; waves: Wave[] = [];
  beams: { x: number; y: number; a: number; t: number; w: number; life: number }[] = [];
  drones: { x: number; y: number }[] = [];
  act = 0; step = -1; map: NodeKind[][] = []; node: NodeKind | null = null;
  private segT = 0; private spawnT = 0; private between = true; private segLen = 20;
  boss: Boss | null = null;
  event: EventId | null = null; private wind = 0; private smoke: { x: number; y: number; r: number; vx: number }[] = []; private laggy = false;
  viewers = 7; private peak = 7; gifts = 0; kills = 0; private slowmo = 0; private lvl = DIFFS.normal;
  combo = 0; private comboT = 0;
  time = 0; private magnetBoost = 0;
  aimAngle = FWD; focus = false;
  private ended = false;

  constructor(private host: HTMLElement, private meta: Meta, private onEnd: (r: RunResult) => void, private hooks: StreamHooks = {}) {
    ensureStyles();
    // 难度由开播前选的档位决定（标题界面）；不再按通关次数自动变难
    this.lvl = DIFFS[meta.level ?? 'normal'];
    const g = meta.gear;
    this.dmg = 1 + g.mic * 0.18; this.grazeR = 26 + g.light * 8; this.iTime = 1.2 + g.phones * 0.35; this.speed = 280 + g.chair * 25;
    this.maxHp = this.hp = Math.max(1, 3 + g.heart + this.lvl.life);
    this.root = div(host, 'position:absolute;inset:0;z-index:40;font-family:system-ui,sans-serif;user-select:none;pointer-events:none;animation:vfade .4s');
    this.fx = document.createElement('canvas'); this.fx.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'; this.root.appendChild(this.fx);
    this.ctx = this.fx.getContext('2d')!;
    this.buildHud();
    this.bind();
    this.resize();
    this.last = performance.now();
    if (!meta.tut) this.startTutorial(); else this.chooseWeapon();
    const loop = () => { if (!this.running) return; this.raf = requestAnimationFrame(loop); const now = performance.now(); const dt = Math.min(0.033, (now - this.last) / 1000); this.last = now; if (!this.paused) this.tick(dt); };
    loop();
    (window as any).__run = this;
  }

  // ============================================================ 构筑：道具 / 藏品 / 流派
  has(id: string) { return this.relics.includes(id); }
  lv(id: string) { return this.items[id] ?? 0; }
  private tagCount(t: Tag) {
    let n = 0;
    for (const [id, k] of Object.entries(this.items)) if (ITEM[id]?.tags.includes(t)) n += Math.min(k, 2);
    for (const id of this.relics) if (ITEM[id]?.tags.includes(t)) n += 1;
    if (WEAPONS[this.weapon].tag === t) n += 1;
    return n;
  }
  setOn(t: Tag) { return this.tagCount(t) >= 3; }
  private activeSets() { return (Object.keys(SETS) as Tag[]).filter(t => this.setOn(t)); }
  private gain(def: ItemDef) {
    const before = new Set(this.activeSets());
    if (def.kind === 'relic') { if (!this.relics.includes(def.id)) this.relics.push(def.id); }
    else this.items[def.id] = (this.items[def.id] ?? 0) + 1;
    switch (def.id) {
      case 'wup': this.wlv = Math.min(5, this.wlv + 1); break;
      case 'dmg': this.dmg *= 1.2; break;
      case 'rate': this.rate *= 1.15; break;
      case 'multi': this.multi++; break;
      case 'catgun': this.cats++; break;
      case 'light': this.grazeR *= 1.4; this.grazeMul *= 2; break;
      case 'warpcd': this.warpMax *= 0.75; break;
      case 'warplong': this.warpDur += 1.5; break;
      case 'tip': this.tipValue++; break;
      case 'magnet': this.magnetR *= 2.2; break;
      case 'iframe': this.iTime += 0.5; break;
      case 'pillow': this.shield++; break;
      case 'voice': this.bombs++; break;
      case 'swift': this.speed *= 1.15; break;
      case 'twowarp': this.warpCharges = 2; this.warpStock = 2; break;
      case 'edgeball': this.grazeR *= 1.5; break;
      case 'catclub': this.cats += 2; break;
      case 'orange': this.maxHp++; this.hp++; break;
      case 'glass': this.maxHp = 1; this.hp = 1; break;
    }
    this.checkEvolve();
    const now = this.activeSets().filter(t => !before.has(t));
    for (const t of now) setTimeout(() => this.banner(`流派「${SETS[t]!.name}」`, SETS[t]!.text, true), 400);
    this.renderHud();
  }
  private checkEvolve() {
    const w = WEAPONS[this.weapon];
    if (!this.evolved && this.wlv >= 5 && this.has(w.evoRelic)) { this.evolved = true; setTimeout(() => this.banner(`进化「${w.evo}」`, w.evoText, true), 600); synthTone(523, 0.3, 'triangle', 0.07); synthTone(784, 0.4, 'triangle', 0.07, undefined, 0.15); synthTone(1046, 0.5, 'triangle', 0.07, undefined, 0.3); }
  }
  /** 战斗伤害倍率：王冠、刀尖上跳舞、榜一大哥、金麦克风、玻璃大炮、流派 */
  private dmgMul(src: 'main' | 'cat' | 'other' = 'main') {
    let m = this.dmg;
    if (this.has('crown') && this.hp >= this.maxHp) m *= 1.4;
    if (this.has('glass')) m *= 2;
    if (this.goldT > 0) m *= 2;
    const gs = this.grazeStacks.length; if (gs) m *= 1 + Math.min(0.4, gs * 0.02);
    if (this.setOn('礼物')) m *= 1 + Math.min(0.4, this.giftCount * 0.002);
    if (src === 'main' && this.setOn(WEAPONS[this.weapon].tag)) m *= 1.3;
    if (src === 'cat' && this.has('catclub')) m *= 1.5;
    return m;
  }
  private fireRate() {
    let r = this.rate;
    if (this.lv('combo')) r *= 1 + Math.floor(this.combo / 10) * 0.1 * this.lv('combo');
    if (this.setOn('连击') && this.combo >= 20) r *= 2;
    return r;
  }

  // ============================================================ HUD
  private buildHud() {
    const r = this.root;
    this.hud.top = div(r, 'position:absolute;left:16px;top:12px;display:flex;align-items:center;gap:10px;z-index:3');
    this.hud.wave = div(r, 'position:absolute;left:50%;top:12px;transform:translateX(-50%);display:flex;align-items:center;gap:6px;z-index:3;color:#fff;font:800 13px system-ui;text-shadow:0 1px 4px #000');
    this.hud.boss = div(r, 'position:absolute;left:50%;top:34px;transform:translateX(-50%);width:min(66vw,520px);display:none;flex-direction:column;gap:4px;z-index:3');
    this.hud.bottom = div(r, 'position:absolute;left:16px;bottom:14px;display:flex;align-items:flex-end;gap:12px;z-index:3');
    this.hud.build = div(r, 'position:absolute;right:14px;bottom:14px;display:flex;flex-direction:column;align-items:flex-end;gap:5px;z-index:3;max-width:44vw;pointer-events:auto');
    this.hud.event = div(r, 'position:absolute;right:18px;top:60px;z-index:3');
    this.hud.combo = div(r, 'position:absolute;right:22px;top:42%;transform:translateY(-50%);z-index:3;color:#fff;font:900 34px system-ui;text-shadow:0 3px 10px rgba(0,0,0,.5);text-align:right');
    this.hud.banner = div(r, 'position:absolute;inset:0;z-index:6;display:none;pointer-events:none');
    this.tip = div(r, TIP_CSS);
    const ex = div(r, 'position:absolute;right:14px;top:12px;width:36px;height:36px;border-radius:50%;background:rgba(0,0,0,.35);display:grid;place-items:center;cursor:pointer;z-index:5;pointer-events:auto',
      '<svg viewBox="0 0 20 20" width="16" height="16"><path d="M4 4l12 12M16 4L4 16" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/></svg>');
    ex.addEventListener('click', () => this.finish(false));
  }
  private renderHud() {
    const heart = (on: boolean) => `<svg viewBox="0 0 24 24" width="22" height="22"><path d="M12 21C3 15 2 9 6 6c3-2 5 0 6 2 1-2 3-4 6-2 4 3 3 9-6 15z" fill="${on ? '#ff5a7a' : 'rgba(255,255,255,.2)'}" stroke="#fff" stroke-width="1.4"/></svg>`;
    this.hud.top.innerHTML = `<div style="display:flex;align-items:center;gap:8px;background:rgba(0,0,0,.45);padding:5px 12px;border-radius:999px;color:#fff;font-weight:800;font-size:17px"><span style="width:11px;height:11px;border-radius:50%;background:#ff4d5e;animation:vpulse 1s infinite"></span><img src="${iconURL('eye', 'none')}" style="width:20px;filter:invert(1)"/>${Math.round(this.viewers)}</div>`
      + `<div style="display:flex;gap:1px">${Array.from({ length: this.maxHp }, (_, i) => heart(i < this.hp)).join('')}${this.shield ? `<img src="${iconURL('shield', 'none')}" style="width:20px"/>`.repeat(Math.min(5, this.shield)) : ''}</div>`
      + `<div style="display:flex;align-items:center;gap:4px;background:rgba(0,0,0,.35);padding:4px 10px;border-radius:999px;color:#ffd25a;font:800 15px system-ui"><img src="${iconURL('paw', 'none')}" style="width:20px"/>${this.gifts}</div>`;
    const steps = this.map.map((_, i) => `<span style="width:${i === this.map.length - 1 ? 22 : 12}px;height:8px;border-radius:4px;background:${i < this.step ? '#ffd25a' : i === this.step ? '#fff' : 'rgba(255,255,255,.25)'}"></span>`).join('');
    this.hud.wave.innerHTML = `<span style="margin-right:6px">${ACTS[this.act]?.name ?? ''}</span>${steps}`;
    const slot = (key: string, icon: IconKind | null, cd: number, max: number, accent = '#fffaf0', label = '', extra = '') =>
      `<div style="display:flex;flex-direction:column;align-items:center;gap:3px"><div style="position:relative;width:52px;height:52px;border-radius:14px;background:${icon ? accent : 'rgba(255,255,255,.15)'};display:grid;place-items:center;box-shadow:0 2px 8px rgba(0,0,0,.3)">${icon ? `<img src="${iconURL(icon, 'none')}" style="width:36px;opacity:${cd > 0 ? .35 : 1}"/>` : ''}${icon && cd > 0 ? `<div style="position:absolute;inset:0;border-radius:14px;background:conic-gradient(rgba(20,14,30,.55) ${cd / max * 360}deg,transparent 0)"></div>` : ''}<div style="position:absolute;left:-6px;top:-8px">${keycap(key, 22)}</div>${extra}</div><span style="color:#fff;font:700 11px system-ui;text-shadow:0 1px 3px #000">${label}</span></div>`;
    const w = WEAPONS[this.weapon];
    this.hud.bottom.innerHTML = `<div style="display:flex;flex-direction:column;align-items:center;gap:3px"><div style="width:52px;height:52px;border-radius:14px;background:${this.evolved ? 'linear-gradient(135deg,#ffd25a,#ff8fb0)' : '#fffaf0'};display:grid;place-items:center;position:relative"><img src="${iconURL(w.icon, 'none')}" style="width:36px"/><span style="position:absolute;right:-4px;bottom:-4px;background:#4a3b33;color:#fff;font:800 11px system-ui;padding:1px 5px;border-radius:8px">${this.evolved ? '★' : 'Lv' + this.wlv}</span></div><span style="color:#fff;font:700 11px system-ui;text-shadow:0 1px 3px #000">${this.evolved ? w.evo : w.name}<br><span style="color:${this.altForm ? '#9fe8ff' : '#ffd25a'}">E：${FORM_NAME[this.weapon][this.altForm ? 1 : 0]}</span></span></div>`
      + `<div style="display:flex;flex-direction:column;align-items:center;gap:3px"><div style="display:flex;align-items:center;gap:4px;background:rgba(0,0,0,.35);padding:6px 10px;border-radius:12px">${keycap('␣', 30)}${`<img src="${iconURL('mic', 'none')}" style="width:22px;filter:invert(1)"/>`.repeat(Math.min(6, this.bombs))}</div><span style="color:#fff;font:700 11px system-ui;text-shadow:0 1px 3px #000">开麦</span></div>`
      + slot('Q', 'window', this.warpStock > 0 ? 0 : this.warpCd, this.warpMax, '#e8e4ff', '次元转移', this.warpCharges > 1 ? `<span style="position:absolute;right:-4px;bottom:-4px;background:#6a5acd;color:#fff;font:800 11px system-ui;padding:1px 5px;border-radius:8px">${this.warpStock}</span>` : '')
      + slot('J', this.skills[0] ? SKILL[this.skills[0]].icon : null, this.skillCd[0], this.skills[0] ? SKILL[this.skills[0]].cd * this.cdMul : 1, '#fffaf0', this.skills[0] ? SKILL[this.skills[0]].name : '')
      + slot('K', this.skills[1] ? SKILL[this.skills[1]].icon : null, this.skillCd[1], this.skills[1] ? SKILL[this.skills[1]].cd * this.cdMul : 1, '#fffaf0', this.skills[1] ? SKILL[this.skills[1]].name : '');
    // 右下：藏品、流派
    const sets = this.activeSets();
    this.hud.build.innerHTML = `${sets.length ? `<div style="display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end">${sets.map(t => `<span title="${SETS[t]!.text}" style="background:#ff5a7a;color:#fff;font:800 11px system-ui;padding:2px 8px;border-radius:999px">${SETS[t]!.name}</span>`).join('')}</div>` : ''}
      <div style="display:flex;gap:3px;flex-wrap:wrap;justify-content:flex-end">${this.relics.map(id => `<div title="${ITEM[id].name}：${ITEM[id].text}" style="width:30px;height:30px;border-radius:8px;background:#fffaf0;border:2px solid ${RARITY_COLOR[ITEM[id].rarity]};display:grid;place-items:center"><img src="${iconURL(ITEM[id].icon, 'none')}" style="width:22px"/></div>`).join('')}</div>`;
    this.hud.combo.innerHTML = this.combo >= 5 ? `<div style="font-size:16px;opacity:.8">COMBO</div>×${this.combo}` : '';
    const b = this.boss;
    if (b && !b.entering) {
      const card = b.def.cards[b.ci];
      this.hud.boss.style.display = 'flex';
      const av = b.def.kimo ? `<div style="width:36px;height:36px;flex-shrink:0">${kimoSvg(b.ci >= 2 ? 'angry' : 'idle')}</div>` : `<img src="${fanAvatar(b.def.fan).toDataURL()}" style="width:36px;height:36px;border-radius:50%;flex-shrink:0;box-shadow:0 0 0 2px #fff"/>`;
      this.hud.boss.innerHTML = `<div style="display:flex;align-items:center;gap:8px">${av}<div style="display:flex;flex-direction:column;gap:3px;flex:1">
        <div style="display:flex;justify-content:space-between;color:#fff;font:800 13px system-ui;text-shadow:0 1px 4px #000"><span>${b.def.elite ? '精英 · ' : ''}${b.def.name}</span><span>${Math.ceil(b.timer)}</span></div>
        <div style="height:10px;border-radius:5px;background:rgba(255,255,255,.2);overflow:hidden"><div style="height:100%;width:${Math.max(0, b.hp / b.max) * 100}%;background:${b.def.elite ? '#ffd25a' : '#ff6b8b'}"></div></div></div>
        <div style="display:flex;gap:3px">${b.def.cards.map((_, i) => `<span style="width:9px;height:9px;border-radius:50%;background:${i >= b.ci ? '#ff6b8b' : 'rgba(255,255,255,.25)'}"></span>`).join('')}</div></div>
        <div style="align-self:flex-end;color:#fff;font:700 14px 'Klee One',system-ui;text-shadow:0 1px 4px #000;background:rgba(160,40,90,.55);padding:2px 12px;border-radius:999px">${card.name}</div>`;
    } else this.hud.boss.style.display = 'none';
  }
  private banner(main: string, sub = '', spell = false) {
    const el = this.hud.banner;
    el.style.display = 'block';
    el.innerHTML = spell
      ? `<div style="position:absolute;right:-10px;top:30%;transform:skewX(-12deg);background:linear-gradient(90deg,transparent,rgba(160,40,90,.88) 18%);padding:10px 40px 10px 80px;animation:bslide 2s forwards"><div style="transform:skewX(12deg);color:#fff;font:900 26px 'Klee One',system-ui;text-shadow:0 2px 6px #000">${main}</div><div style="transform:skewX(12deg);color:#ffd9e6;font:700 13px system-ui;text-align:right">${sub}</div></div>`
      : `<div style="position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);text-align:center;animation:cpop .5s"><div style="color:#fff;font:900 46px 'Klee One',system-ui;text-shadow:0 4px 0 #ff6b9a,0 8px 20px rgba(0,0,0,.5)">${main}</div><div style="color:#fff;font:700 16px system-ui;margin-top:8px;text-shadow:0 2px 6px #000">${sub}</div></div>`;
    if (!document.getElementById('bslidestyle')) { const st = document.createElement('style'); st.id = 'bslidestyle'; st.textContent = '@keyframes bslide{0%{transform:translateX(100%) skewX(-12deg);opacity:0}15%{transform:translateX(0) skewX(-12deg);opacity:1}80%{opacity:1}100%{transform:translateX(-20%) skewX(-12deg);opacity:0}}'; document.head.appendChild(st); }
    clearTimeout((el as any)._t); (el as any)._t = setTimeout(() => { el.style.display = 'none'; }, spell ? 2000 : 1600);
  }

  // ============================================================ 输入
  private bind() {
    const kd = (e: KeyboardEvent) => {
      if (this.ended) return;
      this.keys.add(e.code);
      if (['Tab', 'Space', 'KeyQ', 'KeyJ', 'KeyK', 'KeyX', 'Escape', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
      e.stopPropagation();
      if (this.paused) return;
      if (e.code === 'KeyQ' || e.code === 'KeyC') this.warp();
      if (e.code === 'KeyE') { this.altForm = !this.altForm; synthTone(this.altForm ? 520 : 360, 0.06, 'triangle', 0.04); this.renderHud(); }
      if (e.code === 'Space' || e.code === 'KeyX') this.bomb();
      if (e.code === 'KeyJ' || e.code === 'Digit1') this.useSkill(0);
      if (e.code === 'KeyK' || e.code === 'Digit2') this.useSkill(1);
      if (e.code === 'Escape') this.finish(false);
      if (e.code === 'KeyV' || e.code === 'Tab') this.hooks.view?.();
    };
    const ku = (e: KeyboardEvent) => { this.keys.delete(e.code); e.stopPropagation(); };
    const md = (e: MouseEvent) => { if (e.button === 2 && !this.paused) this.warp(); };
    const cm = (e: Event) => e.preventDefault();
    const rs = () => this.resize();
    window.addEventListener('keydown', kd, true); window.addEventListener('keyup', ku, true);
    window.addEventListener('mousedown', md); window.addEventListener('contextmenu', cm); window.addEventListener('resize', rs);
    this.unbind = () => { window.removeEventListener('keydown', kd, true); window.removeEventListener('keyup', ku, true); window.removeEventListener('mousedown', md); window.removeEventListener('contextmenu', cm); window.removeEventListener('resize', rs); };
  }
  private unbind = () => {};
  private resize() {
    const w = this.root.clientWidth || innerWidth, h = this.root.clientHeight || innerHeight, dpr = Math.min(2, devicePixelRatio || 1);
    this.fx.width = w * dpr; this.fx.height = h * dpr; this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // ============================================================ 给符卡用的弹幕工具
  readonly W = W; readonly H = H;
  shoot(x: number, y: number, ang: number, sp: number, o: Partial<Bullet> = {}): Bullet {
    const kind = o.kind ?? 'dot';
    const fast = this.has('nightowl') ? 1.15 : 1;
    const b: Bullet = { x, y, ang, sp: sp * this.lvl.bullet * fast, acc: 0, spin: 0, minSp: 0, maxSp: 700, r: kind === 'big' ? 12 : kind === 'star' ? 8 : 7, w: 0, h: 0, kind, color: '#ff4f86', grazed: false, t: 0, ghost: 0, reaim: 0, split: 0, ...o };
    if (kind === 'bar') { b.w = rand(46, 72); b.h = 12; b.color = o.color ?? pick(BAR_COLORS); }
    this.bullets.push(b); return b;
  }
  ring(x: number, y: number, n: number, off: number, sp: number, kind: string = 'dot', color = '#ff4f86') { for (let i = 0; i < n; i++) this.shoot(x, y, off + i / n * Math.PI * 2, sp, { kind: kind as Bullet['kind'], color }); }
  bars(x: number, y: number, ang: number, sp: number) { this.shoot(x, y, ang, sp, { kind: 'bar' }); }
  beam(x: number, y: number, a: number, warn: number, dur: number, w: number, spin = 0, follow = false) { this.eBeams.push({ x, y, a, t: 0, warn, dur, w, spin, follow }); }
  aimFrom(x: number, y: number) { return Math.atan2(this.py - y, this.px - x); }
  alive(b: unknown) { return !this.ended && this.boss === b; }
  summon(x: number) { if (this.foes.length < 5) { this.addFoe('basic', x - 120, -20); this.addFoe('basic', x + 120, -20); } }
  dropGifts(x: number, n: number) { for (let i = 0; i < n; i++) this.picks.push({ x: x + rand(-30, 30), y: -10, vx: rand(-30, 30), vy: rand(40, 90), kind: 'gift' }); }
  slamAt(tx: number, ty: number) {
    this.puffs.push({ x: tx, y: ty, t: 0, color: '#ff4f86', r: 50 });
    setTimeout(() => { if (this.ended) return; this.ring(tx, ty, 18, Math.random(), 120); this.puffs.push({ x: tx, y: ty, t: 0, color: '#ffffff', r: 90 }); synthNoise(0.25, 0.08, 300); }, 700);
  }

  // ============================================================ 次元转移 / 开麦 / 技能
  private warp() {
    if (this.ended) return;
    if (this.warpStock <= 0 || !this.bullets.length) { synthTone(220, 0.08, 'square', 0.03); return; }
    this.warpStock--; if (this.warpCd <= 0) this.warpCd = this.warpMax;
    const close = this.bullets.some(b => b.ghost <= 0 && this.distTo(b) < 26);
    for (const b of this.bullets) b.ghost = this.warpDur + rand(0, 0.4);
    if (this.setOn('次元')) this.slowT = Math.max(this.slowT, 3);
    this.hooks.layer?.(1); this.hooks.react?.('warp'); setTimeout(() => this.hooks.layer?.(0), 380);
    synthTone(300, 0.25, 'sine', 0.06, 900); synthNoise(0.25, 0.06, 2400, 0.5, 0, 'highpass');
    this.puffs.push({ x: this.px, y: this.py, t: 0, color: '#ffffff', r: 600 });
    this.vfx.push({ kind: 'warp', x: this.px, y: this.py });
    if (close) { this.hooks.react?.('dodge'); this.slowmo = 0.4; this.addViewers(25 + this.viewers * 0.03); this.stop(0.04, 'hitstop'); }
    if (this.tut) this.tut.warped = true;
    this.renderHud();
  }
  private bomb(free = false) {
    if (this.ended) return;
    if (!free) { if (this.bombs <= 0) return; this.bombs--; }
    this.hooks.react?.('bomb'); if (this.tut) this.tut.bombed = true;
    for (const b of this.bullets) this.picks.push({ x: b.x, y: b.y, vx: 0, vy: -40, kind: 'heart' });
    this.bullets = []; this.eBeams = [];
    for (const f of this.foes) { f.hp -= 12 * this.dmgMul('other'); f.hitT = 0.2; }
    if (this.boss) this.damageBoss(14 * this.dmgMul('other'));
    this.inv = Math.max(this.inv, 1.5);
    if (this.has('goldmic')) this.goldT = 3;
    this.puffs.push({ x: this.px, y: this.py, t: 0, color: '#ffffff', r: 700 });
    this.stop(0.045, 'bomb');
    try { const a = new Audio(voiceUrl(pick(VOICES))); a.volume = 0.7; a.play().catch(() => {}); } catch { /* 无声 */ }
    this.renderHud();
  }
  private useSkill(k: number) {
    const s = this.skills[k]; if (!s || this.skillCd[k] > 0 || this.ended) return;
    this.skillCd[k] = SKILL[s].cd * this.cdMul; this.hooks.react?.('skill');
    synthTone(780, 0.15, 'triangle', 0.06); synthTone(1170, 0.2, 'triangle', 0.05, undefined, 0.08);
    if (s === 'shield') this.shieldT = 2;
    if (s === 'slow') this.slowT = 3;
    if (s === 'rally') { for (const p of this.picks) { p.vx = (this.px - p.x) * 3; p.vy = (this.py - p.y) * 3; } this.magnetBoost = 1.2; }
    if (s === 'cat') this.catT = 8;
    if (s === 'missile') this.starBurst(16, 2.5);
    if (s === 'beam') this.beamT = 3;
    if (s === 'reflect') {
      this.bullets = this.bullets.filter(b => {
        if (b.ghost <= 0 && Math.hypot(b.x - this.px, b.y - this.py) < 160) { this.myShots.push({ x: b.x, y: b.y, vx: 0, vy: -540, dmg: 2 * this.dmgMul('other'), homing: true, pierce: 0 }); return false; }
        return true;
      });
      this.puffs.push({ x: this.px, y: this.py, t: 0, color: '#ff8fb0', r: 160 });
    }
  }
  private starBurst(n: number, dmg: number, x = this.px, y = this.py) {
    for (let i = 0; i < n; i++) { const a = FWD + (i / Math.max(1, n - 1) - 0.5) * 2.8; this.myShots.push({ x, y, vx: Math.cos(a) * 400, vy: Math.sin(a) * 400, dmg: dmg * this.dmgMul('other'), homing: true, pierce: 0 }); }
  }

  // ============================================================ 教学（第一次开播）
  private tut: { i: number; t: number; moved: number; lx: number; ly: number; bombed: boolean; warped: boolean; el: HTMLDivElement; skip: HTMLDivElement } | null = null;
  private static TUT = [
    { keys: ['W', 'A', 'S', 'D'], text: '移动豆沙船。主武器会一直往前打。' },
    { keys: ['W', 'A', 'S', 'D'], text: '移到捣乱的 Kimo熊 下面，把它们打下去。' },
    { keys: ['Q'], text: '弹幕压过来了：按 Q（或右键）次元转移，把它们全送去漫画次元。过几秒它们会回来，趁这时候走开。' },
    { keys: ['␣'], text: '弹幕太多就开麦：空格清屏，次数有限。' },
    { keys: ['Shift', 'V'], text: 'Shift 慢速、看清判定点；E 切换武器形态（音波的音墙能挡小弹）；V 切第一人称驾驶舱。之后在地图上选路，打完能拿道具和藏品，凑齐同一流派还有加成。' },
  ];
  private startTutorial() {
    this.paused = false;
    const el = div(this.root, 'position:absolute;left:50%;top:70px;transform:translateX(-50%);display:flex;align-items:center;gap:12px;background:rgba(251,247,239,.95);color:#4a3b33;padding:10px 18px;border-radius:14px;font:16px/1.5 "Klee One","KaiTi",serif;box-shadow:0 6px 20px rgba(0,0,0,.35);z-index:8;max-width:min(80vw,680px)');
    const skip = div(this.root, 'position:absolute;right:14px;top:56px;z-index:9;cursor:pointer;pointer-events:auto;opacity:.85', keycap('跳过教学', 30));
    skip.addEventListener('click', () => this.endTutorial());
    this.tut = { i: -1, t: 0, moved: 0, lx: this.px, ly: this.py, bombed: false, warped: false, el, skip };
    this.between = true;
    this.tutNext();
  }
  private tutNext() {
    const t = this.tut!; t.i++; t.t = 0;
    if (t.i >= StreamRun.TUT.length) { this.endTutorial(); return; }
    const st = StreamRun.TUT[t.i];
    t.el.innerHTML = `<span style="display:flex;gap:4px;flex-shrink:0">${st.keys.map(k => keycap(k, 30)).join('')}</span><span>${st.text}</span>`;
    t.el.style.animation = 'none'; void t.el.offsetWidth; t.el.style.animation = 'cin .3s';
    synthTone(880, 0.1, 'triangle', 0.05);
    if (t.i === 1) for (const x of [0.25, 0.5, 0.75]) { const f = this.addFoe('basic', W * x, -30); f.ty = 160; f.hp = f.max = 4; f.cd = 99; }
    if (t.i === 2) for (let i = 0; i < 40; i++) this.shoot(rand(40, W - 40), rand(-160, 300), Math.PI / 2, 60, { color: pick(BAR_COLORS) });
    if (t.i === 3) { this.bombs = Math.max(this.bombs, 1); for (let i = 0; i < 44; i++) this.shoot(rand(40, W - 40), rand(-200, 200), Math.PI / 2, 50); }
  }
  private tutStep(dt: number) {
    const t = this.tut!; t.t += dt;
    t.moved += Math.hypot(this.px - t.lx, this.py - t.ly); t.lx = this.px; t.ly = this.py;
    const done = [() => t.moved > 260, () => !this.foes.length, () => t.warped && t.t > 2.5, () => t.bombed, () => t.t > 6][t.i];
    if (done?.() && t.t > 0.8) this.tutNext();
  }
  private endTutorial() {
    if (!this.tut) return;
    this.tut.el.remove(); this.tut.skip.remove(); this.tut = null;
    this.meta.tut = true; saveMeta(this.meta);
    this.foes = []; this.bullets = []; this.bombs = 2; this.warpCd = 0; this.warpStock = this.warpCharges;
    this.chooseWeapon();
  }

  // ============================================================ 开局：选主武器 + 起手技能
  private chooseWeapon() {
    this.paused = true;
    const ov = div(this.root, PANEL_CSS);
    div(ov, 'color:#fff;font:900 24px "Klee One",system-ui;text-shadow:0 2px 6px #000', '选一把主武器');
    const row = div(ov, 'display:flex;gap:16px;flex-wrap:wrap;justify-content:center');
    for (const id of Object.keys(WEAPONS) as WeaponId[]) {
      const w = WEAPONS[id];
      const card = div(row, CARD_CSS('#ff8fb0'), `<img src="${iconURL(w.icon, 'none')}" style="width:64px"/><div style="font:900 19px 'Klee One',system-ui">${w.name}</div><div style="font:13px/1.45 'Klee One',system-ui;text-align:center">${w.text}</div><div style="font:12px/1.4 'Klee One',system-ui;text-align:center;color:#c23a5a">满级 + 「${ITEM[w.evoRelic].name}」→ ${w.evo}</div>`);
      this.hoverable(card);
      card.addEventListener('click', () => { ov.remove(); this.weapon = id; synthTone(988, 0.15, 'triangle', 0.06); this.chooseSkill(true); });
    }
  }
  private chooseSkill(opening: boolean) {
    const pool = SKILL_IDS.filter(s => !this.skills.includes(s));
    const ch: SkillId[] = []; while (ch.length < 3 && pool.length) ch.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    const ov = div(this.root, PANEL_CSS);
    div(ov, 'color:#fff;font:900 24px "Klee One",system-ui;text-shadow:0 2px 6px #000', opening ? '挑一个起手技能' : '学一个新技能');
    const row = div(ov, 'display:flex;gap:16px;flex-wrap:wrap;justify-content:center');
    for (const s of ch) {
      const card = div(row, CARD_CSS('#6fa6ee'), `<div style="font:700 11px system-ui;color:#3d6fc0">技能 ${keycap(this.skills[0] ? 'K' : 'J', 18)}</div><img src="${iconURL(SKILL[s].icon, 'none')}" style="width:60px"/><div style="font:900 18px 'Klee One',system-ui">${SKILL[s].name}</div><div style="font:13px/1.45 'Klee One',system-ui;text-align:center">${SKILL[s].text}</div>`);
      this.hoverable(card);
      card.addEventListener('click', () => {
        ov.remove(); const k = this.skills.indexOf(null); if (k >= 0) this.skills[k] = s; else this.skills[1] = s;
        synthTone(988, 0.15, 'triangle', 0.06); this.renderHud();
        if (opening) this.startAct(); else this.openMap();
      });
    }
  }
  private hoverable(el: HTMLElement) { el.addEventListener('mouseenter', () => { el.style.transform = 'translateY(-8px)'; synthTone(1200, 0.03, 'triangle', 0.02); }); el.addEventListener('mouseleave', () => { el.style.transform = ''; }); }

  // ============================================================ 节点地图
  private startAct() {
    this.map = makeMap(); this.step = -1;
    this.banner(ACTS[this.act].name, ACTS[this.act].sub);
    setTimeout(() => this.openMap(), 1300);
  }
  private openMap() {
    if (this.ended) return;
    this.paused = true; this.between = true;
    this.renderHud();
    const next = this.step + 1;
    if (next >= this.map.length) { this.act++; if (this.act >= ACTS.length) { this.finish(true); return; } this.startAct(); return; }
    const ov = div(this.root, PANEL_CSS + ';gap:12px');
    div(ov, 'color:#fff;font:900 24px "Klee One",system-ui;text-shadow:0 2px 6px #000', `${ACTS[this.act].name}　·　选下一站`);
    // 路线预览：后面两步是什么
    const prev = div(ov, 'display:flex;gap:10px;align-items:center;color:#fff;font:700 13px system-ui;opacity:.85');
    prev.innerHTML = this.map.map((row, i) => `<div style="display:flex;flex-direction:column;gap:3px;align-items:center;opacity:${i < next ? .35 : 1}">${row.map(k => `<span style="width:22px;height:22px;border-radius:50%;background:${i === next ? NODE_INFO[k].color : 'rgba(255,255,255,.25)'};display:grid;place-items:center"><img src="${iconURL(NODE_INFO[k].icon, 'none')}" style="width:16px;${i === next ? '' : 'filter:invert(1)'}"/></span>`).join('')}</div>`).join('<span style="opacity:.4">›</span>');
    const row = div(ov, 'display:flex;gap:16px;flex-wrap:wrap;justify-content:center');
    for (const k of this.map[next]) {
      const info = NODE_INFO[k];
      const card = div(row, CARD_CSS(info.color) + ';min-height:180px', `<div style="width:66px;height:66px;border-radius:50%;background:${info.color};display:grid;place-items:center"><img src="${iconURL(info.icon, 'none')}" style="width:42px;filter:brightness(10)"/></div><div style="font:900 20px 'Klee One',system-ui">${info.name}</div><div style="font:13px/1.45 'Klee One',system-ui;text-align:center">${k === 'boss' ? `${ACTS[this.act].boss.name}` : info.text}</div>`);
      this.hoverable(card);
      card.addEventListener('click', () => { ov.remove(); this.step = next; this.enter(k); });
    }
    this.buildStrip(ov);
  }
  /** 地图下方：现在的构筑一览 */
  private buildStrip(parent: HTMLElement) {
    const items = Object.entries(this.items).map(([id, k]) => `<span title="${ITEM[id].text}" style="display:inline-flex;align-items:center;gap:3px;background:#fffaf0;color:#4a3b33;border-radius:8px;padding:2px 7px;font:700 12px system-ui"><img src="${iconURL(ITEM[id].icon, 'none')}" style="width:16px"/>${ITEM[id].name}${k > 1 ? '×' + k : ''}</span>`).join('');
    const tags = (Object.keys(SETS) as Tag[]).map(t => ({ t, n: this.tagCount(t) })).filter(x => x.n > 0);
    div(parent, 'display:flex;flex-direction:column;align-items:center;gap:6px;max-width:86vw;margin-top:6px', `
      <div style="display:flex;gap:5px;flex-wrap:wrap;justify-content:center">${items}</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center;color:#fff;font:700 12px system-ui">${tags.map(x => `<span style="padding:2px 8px;border-radius:999px;background:${x.n >= 3 ? '#ff5a7a' : 'rgba(255,255,255,.18)'}">${x.t} ${Math.min(x.n, 3)}/3${x.n >= 3 ? ' · ' + SETS[x.t]!.name : ''}</span>`).join('')}</div>`);
  }
  private enter(k: NodeKind) {
    this.node = k;
    if (k === 'fight' || k === 'elite' || k === 'boss') this.startBattle(k);
    else if (k === 'event') this.runEvent(pick(EVENTS));
    else if (k === 'shop') this.openShop();
    else if (k === 'rest') this.openRest();
  }

  // ============================================================ 战斗
  private startBattle(k: NodeKind) {
    this.between = false; this.segT = 0; this.spawnT = 1.0; this.paused = false; this.last = performance.now();
    this.px = W / 2; this.py = H - 90;
    this.event = null; this.wind = 0; this.smoke = []; this.hud.event.innerHTML = '';
    this.segLen = 18 + this.act * 2;
    const a = ACTS[this.act];
    if (k === 'elite') this.spawnBoss(pick(a.elites));
    if (k === 'boss') this.spawnBoss(a.boss);
    if (k === 'fight' && Math.random() < 0.55) setTimeout(() => { if (!this.ended && !this.between) this.startEvent(pick(['wifi', 'pot', 'alarm', 'window', 'orange', 'parcel'] as EventId[])); }, 3500);
    if (this.laggy) this.startEvent('wifi');
    this.renderHud();
  }
  private battleDone() {
    this.between = true; this.bullets = []; this.eBeams = []; this.event = null; this.hud.event.innerHTML = ''; this.wind = 0; this.smoke = [];
    const k = this.node; const wasLaggy = this.laggy; this.laggy = false;
    if (wasLaggy) this.gifts += 40;
    setTimeout(() => {
      if (this.ended) return;
      if (k === 'fight') this.offerItems(3 + this.meta.gear.laptop, false);
      else if (k === 'elite') this.offerItems(3, true, this.has('nightowl') ? 2 : 1);
      else if (k === 'boss') {
        if (this.has('orange')) this.hp = this.maxHp;
        if (this.act + 1 >= ACTS.length) { this.finish(true); return; }
        this.offerItems(3, true, 1, () => this.openMap());
      }
    }, 1300);
  }
  private addFoe(type: FoeType, x = rand(90, W - 90), y = -30): Foe {
    const d = this.lvl.hp * (1 + this.act * 0.3) * MOB_HP;
    const f: Foe = { x, y, vx: 0, vy: 0, r: 22, hp: FOE_HP[type] * d, max: FOE_HP[type] * d, type, cd: rand(0.8, 1.6), t: 0,
      fan: Math.floor(Math.random() * KIMO_FANS.length), state: 0, tx: x, ty: rand(90, 330), hitT: 0 };
    if (type === 'flood') { f.x = Math.random() < 0.5 ? -40 : W + 40; f.y = rand(60, 110); f.vx = f.x < 0 ? 120 : -120; f.ty = f.y; }
    if (type === 'sniper') f.ty = rand(60, 110);
    if (type === 'gift') { f.vx = pick([-1, 1]) * 130; f.ty = rand(150, 340); }
    this.foes.push(f); return f;
  }
  private spawnBoss(def: BossDef) {
    const b: Boss = { def, x: W / 2, y: -160, tx: W / 2, ty: def.elite ? 150 : 140, hp: 1, max: 1, ci: 0, timer: def.cards[0].time, t: 0, cd: 1.6, ang: 0, ang2: 0, sub: 0, slam: 0, hitT: 0, moveT: 0, entering: true };
    b.max = b.hp = def.cards[0].hp * this.lvl.hp * (1 + this.act * 0.25) * (def.elite ? ELITE_HP : BOSS_HP);   // 精英比杂兵波难一点
    this.boss = b;
    if (!def.elite) { this.hooks.react?.('boss'); synthTone(110, 0.8, 'sawtooth', 0.05, 330); synthTone(165, 0.8, 'sawtooth', 0.04, 440, 0.2); }
    else synthTone(220, 0.4, 'sawtooth', 0.04, 440);
  }
  bossR() { return this.boss ? (this.boss.def.kimo ? 64 : this.boss.def.elite ? 40 : 50) : 0; }
  private startEvent(e: EventId) {
    this.event = e; this.hooks.react?.('event');
    this.hud.event.innerHTML = `<img src="${iconURL(EVENT_ICON[e], '#ff6b6b')}" style="width:54px;animation:vshake .4s infinite"/>`;
    if (e === 'pot') for (let i = 0; i < 5; i++) this.smoke.push({ x: rand(0, W), y: rand(200, H - 100), r: rand(70, 120), vx: rand(-20, 20) });
    if (e === 'window') this.wind = pick([-1, 1]) * 70;
    if (e === 'orange') this.picks.push({ x: -20, y: rand(H * 0.5, H - 120), vx: 70, vy: 0, kind: 'orange' });
    if (e === 'parcel') this.picks.push({ x: rand(60, W - 60), y: -30, vx: 0, vy: 60, kind: 'big' });
    synthTone(880, 0.12, 'square', 0.05); synthTone(660, 0.16, 'square', 0.05, undefined, 0.12);
  }
  private spawn(dt: number) {
    this.spawnT -= dt; if (this.spawnT > 0) return;
    // 同时在场会开火的杂兵有上限（第一幕 4 只，之后每幕 +1）：打得慢也不会越积越多、弹幕越来越密
    const shooters = this.foes.filter(f => f.type !== 'gift' && f.type !== 'dash').length;
    const cap = Math.max(2, 4 + this.act + this.lvl.cap);
    if (shooters >= cap) { this.spawnT = 0.3; return; }
    const t = pick(ACTS[this.act].foes); this.addFoe(t);
    if (t === 'basic' && Math.random() < 0.4 && shooters + 1 < cap) this.addFoe('basic');
    this.spawnT = (t === 'flood' ? 2.6 : t === 'dash' ? 0.9 : 1.15) / (this.lvl.spawn * Math.sqrt(1 + this.act * 0.25));
  }

  // ============================================================ 三选一（道具 / 藏品）
  private rollItems(n: number, relic: boolean): ItemDef[] {
    // 引导构筑：已经有的流派标签权重更高，主武器的进化藏品优先出现
    const tags = (Object.keys(SETS) as Tag[]).filter(t => this.tagCount(t) > 0);
    const pool = ITEMS.filter(d => (relic ? d.kind === 'relic' && !this.has(d.id) : d.kind === 'item' && (d.max === undefined || this.lv(d.id) < d.max)) && !(d.id === 'wup' && this.wlv >= 5) && !(d.weapon && d.weapon !== this.weapon && Math.random() < 0.7));
    const weight = (d: ItemDef) => (d.tags.some(t => tags.includes(t)) ? 2.5 : 1) * (d.rarity === 3 ? 0.5 : d.rarity === 2 ? 0.8 : 1.2) * (d.weapon === this.weapon ? 3 : 1) * (d.id === 'wup' ? 1.6 : 1);
    const out: ItemDef[] = [];
    while (out.length < n && pool.length) {
      const tot = pool.reduce((s, d) => s + weight(d), 0); let r = Math.random() * tot, i = 0;
      for (; i < pool.length; i++) { r -= weight(pool[i]); if (r <= 0) break; }
      out.push(pool.splice(Math.min(i, pool.length - 1), 1)[0]);
    }
    return out;
  }
  private offerItems(n: number, relic: boolean, times = 1, after?: () => void) {
    this.paused = true;
    const choices = this.rollItems(n, relic);
    if (!choices.length) { (after ?? (() => this.openMap()))(); return; }
    const ov = div(this.root, PANEL_CSS);
    div(ov, 'color:#fff;font:900 24px "Klee One",system-ui;text-shadow:0 2px 6px #000', relic ? '精英掉落 · 挑一个藏品' : '打完了 · 挑一个道具');
    const row = div(ov, 'display:flex;gap:16px;flex-wrap:wrap;justify-content:center;max-width:94vw');
    for (const d of choices) {
      const card = div(row, CARD_CSS(RARITY_COLOR[d.rarity]), this.itemCardHtml(d));
      this.hoverable(card);
      card.addEventListener('click', () => {
        ov.remove(); this.gain(d); synthTone(988, 0.15, 'triangle', 0.06);
        if (times > 1) this.offerItems(n, relic, times - 1, after); else (after ?? (() => this.openMap()))();
      });
    }
    const skip = div(ov, 'padding:6px 18px;border-radius:999px;background:rgba(255,255,255,.18);color:#fff;font:700 13px system-ui;cursor:pointer', '跳过（+15 礼物）');
    skip.addEventListener('click', () => { ov.remove(); this.gifts += 15; (after ?? (() => this.openMap()))(); });
    this.buildStrip(ov);
  }
  private itemCardHtml(d: ItemDef) {
    const kindLabel = d.kind === 'relic' ? '藏品' : '道具';
    const lvl = d.kind === 'item' && this.lv(d.id) ? ` · 已有 ${this.lv(d.id)}` : '';
    const willSet = d.tags.filter(t => SETS[t] && this.tagCount(t) === 2).map(t => `<div style="font:800 11px system-ui;color:#c23a5a">凑齐「${SETS[t]!.name}」</div>`).join('');
    const evo = d.weapon === this.weapon ? `<div style="font:800 11px system-ui;color:#c23a5a">${this.wlv >= 5 ? '拿到就进化！' : '进化钥匙'}</div>` : '';
    return `<div style="font:700 11px system-ui;color:${RARITY_COLOR[d.rarity]}">${kindLabel}${lvl}</div>
      <img src="${iconURL(d.icon, 'none')}" style="width:56px;height:56px"/>
      <div style="font:900 17px 'Klee One',system-ui">${d.name}</div>
      <div style="font:13px/1.45 'Klee One',system-ui;text-align:center;opacity:.88">${d.text}</div>
      <div style="display:flex;gap:4px;flex-wrap:wrap;justify-content:center">${d.tags.map(t => `<span style="font:700 10px system-ui;padding:1px 6px;border-radius:999px;background:#f0e6d8">${t}</span>`).join('')}</div>${willSet}${evo}`;
  }

  // ============================================================ 事件 / 商店 / 休息
  private runEvent(e: EventDef) {
    this.paused = true;
    const ov = div(this.root, PANEL_CSS);
    div(ov, 'display:flex;flex-direction:column;align-items:center;gap:10px;background:#fbf7ef;color:#4a3b33;padding:22px 28px;border-radius:20px;max-width:min(90vw,520px);box-shadow:0 10px 40px rgba(0,0,0,.5);animation:cpop .35s',
      `<img src="${iconURL(e.icon, '#fffaf0')}" style="width:70px;border-radius:16px"/><div style="font:900 22px 'Klee One',system-ui">${e.title}</div><div style="font:15px/1.6 'Klee One',system-ui;opacity:.85">${e.text}</div><div id="eo" style="display:flex;flex-direction:column;gap:8px;width:100%;margin-top:6px"></div>`);
    const box = ov.querySelector('#eo') as HTMLDivElement;
    for (const o of e.opts) {
      const b = div(box, 'padding:10px 14px;border-radius:12px;background:#fff;box-shadow:0 2px 8px rgba(0,0,0,.12);cursor:pointer;display:flex;justify-content:space-between;gap:12px;font:15px "Klee One",system-ui;transition:transform .1s', `<b>${o.label}</b><span style="opacity:.75">${o.text}</span>`);
      b.addEventListener('mouseenter', () => { b.style.transform = 'translateX(4px)'; });
      b.addEventListener('mouseleave', () => { b.style.transform = ''; });
      b.addEventListener('click', () => { ov.remove(); this.doEvent(o.act); });
    }
  }
  private doEvent(act: string) {
    const back = () => this.openMap();
    synthTone(880, 0.12, 'triangle', 0.05);
    if (act === 'heal1') { this.hp = Math.min(this.maxHp, this.hp + 1); back(); }
    else if (act === 'maxhp') { this.maxHp++; this.hp++; this.gifts = Math.max(0, this.gifts - 20); back(); }
    else if (act.startsWith('relic:')) { this.gain(ITEM[act.slice(6)]); back(); }
    else if (act.startsWith('item:')) { this.gain(ITEM[act.slice(5)]); back(); }
    else if (act === 'laggy') { this.laggy = true; back(); }
    else if (act === 'randrelic') { const r = this.rollItems(1, true)[0]; if (r) { this.gain(r); this.banner(`得到「${r.name}」`, r.text, true); } setTimeout(back, 600); }
    else if (act === 'gifts30') { this.gifts += 30; back(); }
    else if (act === 'raredeal') { this.maxHp = Math.max(1, this.maxHp - 1); this.hp = Math.min(this.hp, this.maxHp); this.offerItems(3, true, 1, back); }
    else if (act === 'gamble') { if (this.gifts >= 30) { this.gifts -= 30; if (Math.random() < 0.5) { const it = this.rollItems(1, false)[0]; if (it) { this.gain(it); this.gain(it); this.banner(`中了！「${it.name}」×2`, it.text, true); } } else this.banner('什么都没抽到', ''); } setTimeout(back, 900); }
    else if (act === 'voice') { this.bombs++; back(); }
    else if (act === 'wup') { this.wlv = Math.min(5, this.wlv + 1); this.checkEvolve(); back(); }
    else if (act === 'skill') this.chooseSkill(false);
    else back();
    this.renderHud();
  }
  private openShop() {
    this.paused = true;
    const stock: { d?: ItemDef; heal?: boolean; skill?: boolean; price: number; sold?: boolean }[] = [
      ...this.rollItems(3, false).map(d => ({ d, price: 25 + d.rarity * 15 })),
      ...this.rollItems(1, true).map(d => ({ d, price: 70 + d.rarity * 20 })),
      { heal: true, price: 30 }, { skill: true, price: 60 },
    ];
    const ov = div(this.root, PANEL_CSS);
    const head = div(ov, 'color:#fff;font:900 24px "Klee One",system-ui;text-shadow:0 2px 6px #000');
    const row = div(ov, 'display:flex;gap:14px;flex-wrap:wrap;justify-content:center;max-width:94vw');
    const draw = () => {
      head.innerHTML = `商店　<span style="color:#ffd25a">礼物 ${this.gifts}</span>`;
      row.innerHTML = '';
      for (const s of stock) {
        const can = !s.sold && this.gifts >= s.price;
        const html = s.d ? this.itemCardHtml(s.d) : s.heal ? `<img src="${iconURL('heart', 'none')}" style="width:56px"/><div style="font:900 17px 'Klee One',system-ui">回一颗心</div>` : `<img src="${iconURL('star', 'none')}" style="width:56px"/><div style="font:900 17px 'Klee One',system-ui">学一个技能</div><div style="font:13px 'Klee One',system-ui">从三个新技能里挑</div>`;
        const card = div(row, CARD_CSS(s.d ? RARITY_COLOR[s.d.rarity] : '#ff8fb0') + `;opacity:${s.sold ? .3 : can ? 1 : .6}`, html + `<div style="margin-top:auto;font:900 16px system-ui;color:#c9831a">${s.sold ? '已买' : '🎁 ' + s.price}</div>`);
        if (can) { this.hoverable(card); card.addEventListener('click', () => {
          this.gifts -= s.price; s.sold = true; synthTone(1318, 0.12, 'triangle', 0.05);
          if (s.d) this.gain(s.d); if (s.heal) this.hp = Math.min(this.maxHp, this.hp + 1);
          if (s.skill) { ov.remove(); this.chooseSkill(false); return; }
          draw();
        }); }
      }
    };
    draw();
    const leave = div(ov, 'padding:9px 26px;border-radius:999px;background:#fffaf0;color:#4a3b33;font:800 15px "Klee One",system-ui;cursor:pointer', '离开商店');
    leave.addEventListener('click', () => { ov.remove(); this.openMap(); });
  }
  private openRest() {
    this.paused = true;
    const ov = div(this.root, PANEL_CSS);
    div(ov, 'color:#fff;font:900 24px "Klee One",system-ui;text-shadow:0 2px 6px #000', '下播休息一下');
    const row = div(ov, 'display:flex;gap:16px');
    const opt = (icon: IconKind, name: string, text: string, fn: () => void) => { const c = div(row, CARD_CSS('#ff8fb0'), `<img src="${iconURL(icon, 'none')}" style="width:60px"/><div style="font:900 18px 'Klee One',system-ui">${name}</div><div style="font:13px 'Klee One',system-ui;text-align:center">${text}</div>`); this.hoverable(c); c.addEventListener('click', () => { ov.remove(); fn(); this.renderHud(); this.openMap(); }); };
    opt('heart', '睡一觉', '回两颗心', () => { this.hp = Math.min(this.maxHp, this.hp + 2); });
    if (this.wlv < 5) opt(WEAPONS[this.weapon].icon, '练主武器', '主武器升一级', () => { this.wlv++; this.checkEvolve(); });
    opt('mic', '润润嗓子', '开麦次数 +2', () => { this.bombs += 2; });
  }

  // ============================================================ 主循环
  private onLine(x0: number, y0: number, a: number, w: number, x: number, y: number, r: number) {
    const dx = x - x0, dy = y - y0, ca = Math.cos(a), sa = Math.sin(a), t = dx * ca + dy * sa;
    return t > 0 && Math.abs(-dx * sa + dy * ca) < w / 2 + r;
  }
  /** 激光类伤害（主武器激光、大激光技能） */
  private laserHit(x: number, y: number, a: number, w: number, dmg: number, burn: boolean) {
    for (const f of this.foes) if (this.onLine(x, y, a, w, f.x, f.y, f.r)) { f.hp -= dmg; f.hitT = 0.1; if (f.hp <= 0 && this.has('prism')) this.starBurst(2, 1, f.x, f.y); }
    if (this.boss && !this.boss.entering && this.onLine(x, y, a, w, this.boss.x, this.boss.y, this.bossR())) this.damageBoss(dmg);
    if (burn) this.bullets = this.bullets.filter(b => !(b.ghost <= 0 && this.onLine(x, y, a, w, b.x, b.y, (b.r || b.h / 2) + 2)));
  }
  /** 主武器的基准单体 DPS 曲线（伤害倍率 1、攻速 1 时每秒伤害）：1 级 9 → 5 级 22，双声道每层 +25%。
   *  平衡原则：越容易打中，理论伤害越低——音波自动锁定 ×0.8，激光瞬间命中 ×1.0，星星要靠走位 ×1.15（另有轻微吸附）。
   *  各自的特点只体现在「怎么打」：星星有散射副弹，激光穿透一条线，音波正前方扇形、按 E 切成音墙挡小弹 */
  private weaponDps() { return (9 + 3.25 * (this.wlv - 1)) * (1 + 0.25 * this.multi); }
  private fireMain(dt: number) {
    const focus = this.focus, rate = this.fireRate(), m = this.dmgMul('main'), dps = this.weaponDps();
    if (this.weapon === 'star') {
      // 用 += 累加而不是直接重置：帧率低时攻速不会被帧间隔吃掉
      this.fireT = Math.max(this.fireT - dt * rate, -0.11);
      if (this.fireT > 0) return;
      this.fireT += 0.11;
      // 正面几列平分这一轮的伤害（列数多 = 更好打中，不是更痛）；「散射」两侧还有斜射副弹（打杂兵用）
      // 第二形态「集中」：几列收成一束（间距 4），能多穿透一个敌人，没有散射副弹，单体伤害 +10%
      const alt = this.altForm;
      const cols = 1 + Math.floor((this.wlv - 1) / 2) + this.multi, gap = alt ? 4 : focus ? 7 : 16, per = dps * STAR_K * 0.11 / cols * (alt ? 1.1 : 1);
      for (let i = 0; i < cols; i++) this.myShots.push({ x: this.px + (i - (cols - 1) / 2) * gap, y: this.py - 16, vx: 0, vy: -700, dmg: m * per, homing: this.has('chaser'), pierce: alt ? 1 : 0, split: this.evolved, assist: STAR_ASSIST });
      // 「散射」从 1 级起就真的散开：两侧各 1 道斜射副弹（3 级 2 道、5 级 3 道），按住 Shift 低速时收拢；「集中」没有副弹
      const side = alt ? 0 : 1 + (this.wlv >= 3 ? 1 : 0) + (this.wlv >= 5 ? 1 : 0);
      for (let i = 1; i <= side; i++) for (const s of [-1, 1]) { const a = FWD + s * (focus ? 0.07 : 0.17) * i; this.myShots.push({ x: this.px + s * 6, y: this.py - 10, vx: Math.cos(a) * 680, vy: Math.sin(a) * 680, dmg: m * per * 0.55, homing: this.has('chaser'), pierce: 0, split: this.evolved, assist: STAR_ASSIST }); }
    } else if (this.weapon === 'laser') {
      // 一直往前照的光束；每 0.08 秒结算一次伤害
      // 第二形态「三叉」：分成往前 ±12° 的三道细光束，每道 45% 伤害（扫一片杂兵，打单个目标只有中间那道）
      const alt = this.altForm;
      const w = (22 + this.wlv * 4 + this.multi * 6) * (alt ? 0.6 : 1);
      const angs = this.evolved ? (alt ? [FWD - 0.42, FWD - 0.21, FWD, FWD + 0.21, FWD + 0.42] : [FWD - 0.25, FWD, FWD + 0.25]) : alt ? [FWD - 0.21, FWD, FWD + 0.21] : [FWD];
      const kAlt = alt ? 0.45 : 1;
      this.fireT = Math.max(this.fireT - dt * rate, -0.08);
      const tickNow = this.fireT <= 0; if (tickNow) this.fireT += 0.08;
      for (const a of angs) {
        this.beams.push({ x: this.px, y: this.py - 10, a, t: 0, w, life: 0.06 });
        if (tickNow) this.laserHit(this.px, this.py - 10, a, w, m * dps * 0.08 * LASER_K * kAlt, this.wlv >= 4);
      }
    } else {
      // 音波：往正前方推的扇形，射程全屏
      // 按 E 切换成音墙形态：不出音波，船头前方变成一面音墙（见 updateWaves），挡小弹、没有输出；再按 E 切回来
      this.waveT = Math.max(this.waveT - dt * rate, -0.32);
      if (!this.altForm && this.waveT <= 0) {
        this.waveT += 0.32;
        // 不锁定：一道往正前方推的扇形音波（宽 ±26°），射程全屏
        const a = FWD;
        this.waves.push({ x: this.px, y: this.py - 10, r: 20, t: 0, life: 1.15, arc: 0.7 + this.multi * 0.2, full: false, hit: new Set(), a });
        synthTone(240 + this.wlv * 20, 0.06, 'sine', 0.02);
      }
      if (this.evolved) { this.fullWaveT -= dt; if (this.fullWaveT <= 0) { this.fullWaveT = 3; this.waves.push({ x: this.px, y: this.py, r: 20, t: 0, life: 1.0, arc: Math.PI * 2, full: true, hit: new Set(), a: FWD }); synthNoise(0.3, 0.05, 600, 0.6); } }
    }
  }
  /** 音墙（音波 + 按住 Shift）：船头前方一道弧，持续震碎碰到的小弹；长条弹、大弹挡不住；墙在的时候没有输出 */
  wallOn = false;
  /** 主武器的第二形态（按 E 切换）：星星「集中」、激光「三叉」、音波「音墙」 */
  altForm = false;
  private weaponWall() { return this.weapon === 'wave' && this.altForm && !this.ended; }
  static readonly WALL_R = 62; static readonly WALL_ARC = 2.0;
  private updateWaves(dt: number) {
    this.wallOn = this.weaponWall();
    if (this.wallOn) {
      const R = StreamRun.WALL_R, half = StreamRun.WALL_ARC / 2;
      this.bullets = this.bullets.filter(x => {
        if (x.ghost > 0 || x.kind === 'bar' || x.kind === 'big') return true;
        const dx = x.x - this.px, dy = x.y - this.py, d = Math.hypot(dx, dy);
        if (Math.abs(d - R) > 12 + (x.r || 4)) return true;
        let da = Math.atan2(dy, dx) - FWD; da = Math.atan2(Math.sin(da), Math.cos(da));
        if (Math.abs(da) > half) return true;
        this.puffs.push({ x: x.x, y: x.y, t: 0.35, color: '#9fe8ff', r: 14 }); return false;
      });
    }
    // 一道音波（0.32 秒一发）的伤害 = 基准 × 0.8（自动锁定，最好打中）
    const m = this.dmgMul('main'), hitDmg = this.weaponDps() * 0.32 * WAVE_K;
    for (const w of this.waves) {
      w.t += dt; w.r += (w.full ? 900 : 760) * dt;
      const inArc = (x: number, y: number, pad: number) => { const dx = x - w.x, dy = y - w.y, d = Math.hypot(dx, dy); if (Math.abs(d - w.r) > 22 + pad) return false; if (w.full) return true; let da = Math.atan2(dy, dx) - w.a; da = Math.atan2(Math.sin(da), Math.cos(da)); return Math.abs(da) < w.arc / 2 + pad / Math.max(40, d); };
      for (const f of this.foes) if (!w.hit.has(f) && inArc(f.x, f.y, f.r)) { w.hit.add(f); f.hp -= m * hitDmg * (w.full ? 0.6 : 1); f.hitT = 0.12; }
      const b = this.boss; if (b && !b.entering && !w.hit.has(b) && inArc(b.x, b.y, this.bossR())) { w.hit.add(b); this.damageBoss(m * hitDmg * (w.full ? 0.6 : 1.45)); }   // 打精英/Boss ×1.45（扇形打单体很多波打空）
      // 进化后的全屏音波（全场开麦，每 3 秒一次）震碎所有弹幕
      if (w.full) this.bullets = this.bullets.filter(x => !(x.ghost <= 0 && inArc(x.x, x.y, 6)));
    }
    this.waves = this.waves.filter(w => w.t < w.life);
  }
  /** 顿帧：破卡、清屏、极限闪避、中弹时整个画面停 30~45ms（打击感） */
  hitstop = 0;
  /** 给画面层的一次性事件（火花、冲击波、闪白），cockpit 读完清空 */
  vfx: { kind: 'hitstop' | 'warp' | 'bomb' | 'break' | 'hurt'; x: number; y: number }[] = [];
  private stop(sec: number, kind: 'hitstop' | 'warp' | 'bomb' | 'break' | 'hurt', x = this.px, y = this.py) { this.hitstop = Math.max(this.hitstop, sec); this.vfx.push({ kind, x, y }); }
  tick(dt: number) {
    if (this.ended) return;
    if (this.hitstop > 0) { this.hitstop -= dt; return; }
    this.time += dt;
    if (this.slowmo > 0) { this.slowmo -= dt; dt *= 0.35; }
    const edt = this.slowT > 0 ? dt * 0.4 : dt;
    this.inv = Math.max(0, this.inv - dt); this.goldT = Math.max(0, this.goldT - dt);
    if (this.warpStock < this.warpCharges) { this.warpCd -= dt; if (this.warpCd <= 0) { this.warpStock++; this.warpCd = this.warpStock < this.warpCharges ? this.warpMax : 0; } }
    this.shieldT = Math.max(0, this.shieldT - dt); this.slowT = Math.max(0, this.slowT - dt); this.catT = Math.max(0, this.catT - dt); this.magnetBoost = Math.max(0, this.magnetBoost - dt);
    this.skillCd = this.skillCd.map(c => Math.max(0, c - dt));
    this.comboT -= dt; if (this.comboT <= 0) this.combo = 0;
    this.grazeStacks = this.grazeStacks.filter(t => this.time - t < 3);
    // 移动
    let mx = 0, my = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) mx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) mx += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) my -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) my += 1;
    const focus = this.focus = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const len = Math.hypot(mx, my) || 1, sp = this.speed * (focus ? 0.42 : 1);
    this.px += (mx / len * sp + this.wind) * dt; this.py += my / len * sp * dt;
    this.px = clamp(this.px, 16, W - 16); this.py = clamp(this.py, 80, H - 24);
    // 攻击
    if (!this.between || this.tut) {
      this.fireMain(dt);
      // 猫爪僚机：绕着船转，自动瞄准
      const nCats = this.cats + (this.catT > 0 ? 3 : 0);
      this.drones = Array.from({ length: nCats }, (_, i) => { const a = this.time * 2 + i * Math.PI * 2 / Math.max(1, nCats); return { x: this.px + Math.cos(a) * 60, y: this.py + Math.sin(a) * 34 }; });
      if (nCats && Math.floor(this.time * 4) !== Math.floor((this.time - dt) * 4)) for (const d of this.drones) {
        const tg = this.nearestFoe(d.x, d.y); const a = tg ? Math.atan2(tg.y - d.y, tg.x - d.x) : FWD;
        if (this.setOn('小室') && tg) { this.beams.push({ x: d.x, y: d.y, a, t: 0, w: 8, life: 0.12 }); this.laserHit(d.x, d.y, a, 8, this.dmgMul('cat') * 1.2, false); }
        else this.myShots.push({ x: d.x, y: d.y, vx: Math.cos(a) * 560, vy: Math.sin(a) * 560, dmg: this.dmgMul('cat') * 1.1, homing: true, pierce: 0 });
      }
      if (this.beamT > 0) { this.beamT -= dt; this.beams.push({ x: this.px, y: this.py, a: FWD, t: 0, w: 60, life: 0.06 }); if (Math.floor(this.time * 12) !== Math.floor((this.time - dt) * 12)) this.laserHit(this.px, this.py, FWD, 60, this.dmgMul('other') * 1.5, true); }
    } else this.drones = [];
    for (const b of this.beams) b.t += dt;
    this.beams = this.beams.filter(b => b.t < b.life);
    this.updateWaves(dt);
    // 战斗推进
    if (this.tut) this.tutStep(dt);
    else if (!this.between) {
      this.segT += dt;
      if (this.node === 'fight') { if (this.segT < this.segLen) this.spawn(dt); else if (!this.foes.length) this.battleDone(); }
      else if (this.boss) this.bossStep(edt);
    }
    if (this.event) for (const s of this.smoke) { s.x += s.vx * dt; if (s.x < -s.r) s.x = W + s.r; if (s.x > W + s.r) s.x = -s.r; }
    const evSpeed = this.event === 'alarm' ? 1.15 : 1;
    for (const f of this.foes) this.foeStep(f, edt * evSpeed);
    this.foes = this.foes.filter(f => { if (f.hp <= 0) { this.killFoe(f); return false; } return f.y < H + 80 && f.y > -260 && f.x > -140 && f.x < W + 140; });
    // 星星
    for (const s of this.myShots) {
      // 追踪：只有藏品「追星手环」给（3 rad/s）；主武器本身不追踪
      const turn = s.homing ? 3.0 : s.assist ?? 0;
      if (turn) { const tg = this.nearestFoe(s.x, s.y); if (tg) { const a = Math.atan2(tg.y - s.y, tg.x - s.x), sp2 = Math.hypot(s.vx, s.vy), cur = Math.atan2(s.vy, s.vx); let da = a - cur; da = Math.atan2(Math.sin(da), Math.cos(da)); if (s.homing || Math.abs(da) < 0.6) { const na = cur + clamp(da, -turn * dt, turn * dt); s.vx = Math.cos(na) * sp2; s.vy = Math.sin(na) * sp2; } } }
      s.x += s.vx * dt; s.y += s.vy * dt;
    }
    const bR = this.bossR(), spawned: Shot[] = [];
    this.myShots = this.myShots.filter(s => {
      if (s.y < -40 || s.y > H + 40 || s.x < -40 || s.x > W + 40) return false;
      const onHit = () => { if (s.split) { s.split = false; for (const o of [-0.6, 0, 0.6]) { const a = Math.atan2(s.vy, s.vx) + o; spawned.push({ x: s.x, y: s.y, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, dmg: s.dmg * 0.5, homing: true, pierce: 0 }); } } };
      for (const f of this.foes) if (Math.hypot(s.x - f.x, s.y - f.y) < f.r + 6) { f.hp -= s.dmg; f.hitT = 0.1; this.addViewers(0.5); onHit(); if (s.pierce-- > 0) { s.y -= 30; continue; } return false; }
      if (this.boss && !this.boss.entering && Math.hypot(s.x - this.boss.x, s.y - this.boss.y) < bR) { this.damageBoss(s.dmg); onHit(); return false; }
      return true;
    });
    this.myShots.push(...spawned);
    // 弹幕
    const halftone = this.has('halftone');
    for (const b of this.bullets) {
      const wasGhost = b.ghost > 0;
      this.moveBullet(b, edt * evSpeed);
      if (wasGhost && b.ghost <= 0 && this.has('echo') && Math.random() < 0.4) { b.dead = true; this.picks.push({ x: b.x, y: b.y, vx: 0, vy: -30, kind: 'gift' }); }
      // 漫画网点：在漫画次元里的弹幕会伤害它穿过的敌人
      if (halftone && b.ghost > 0) for (const f of this.foes) if (Math.hypot(b.x - f.x, b.y - f.y) < f.r + b.r) { f.hp -= 0.6 * this.dmgMul('other') * edt * 10; f.hitT = 0.05; }
      if (halftone && b.ghost > 0 && this.boss && Math.hypot(b.x - this.boss.x, b.y - this.boss.y) < bR) this.damageBoss(0.3 * this.dmgMul('other') * edt * 10);
    }
    this.bullets = this.bullets.filter(b => !b.dead && b.y > -120 && b.y < H + 80 && b.x > -120 && b.x < W + 120);
    const safe = !!this.tut || this.inv > 0 || this.shieldT > 0;
    for (const b of this.bullets) {
      if (b.ghost > 0) continue;
      const d = this.distTo(b);
      if (d < (this.fpHit ? 0 : 4.5) && !safe) { this.hit(b); break; }
      if (!b.grazed && d < this.grazeR) this.graze(b);
    }
    for (const e of this.eBeams) { e.t += edt; if (e.t > e.warn) e.a += e.spin * edt; if (e.follow && this.boss) { e.x = this.boss.x; e.y = this.boss.y; } }
    this.eBeams = this.eBeams.filter(e => e.t < e.warn + e.dur);
    if (!safe) for (const e of this.eBeams) if (e.t > e.warn && e.dur > 0 && (this.fpHit ? this.onLine(e.x, e.y, e.a, e.w, this.px, this.py + StreamRun.TOILET.dy, StreamRun.TOILET.hx) : this.onLine(e.x, e.y, e.a, e.w, this.px, this.py, 3))) { this.hit(null); break; }
    // 礼物
    const mR = this.setOn('礼物') ? 9999 : this.magnetR * (this.magnetBoost > 0 ? 8 : 1);
    for (const p of this.picks) {
      const dx = this.px - p.x, dy = this.py - p.y, dd = Math.hypot(dx, dy) || 1;
      if (dd < mR || this.between) { p.vx += dx / dd * 1000 * dt; p.vy += dy / dd * 1000 * dt; }
      else { p.vx *= 0.99; if (p.kind !== 'orange') p.vy = Math.min(p.vy + 60 * dt, 140); }
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
    this.picks = this.picks.filter(p => { if (Math.hypot(this.px - p.x, this.py - p.y) < 26) { this.collect(p); return false; } return p.y < H + 30 && p.x > -40 && p.x < W + 40; });
    for (const p of this.puffs) p.t += dt;
    this.puffs = this.puffs.filter(p => p.t < 0.6);
    for (const f of this.foes) f.hitT = Math.max(0, f.hitT - dt);
    this.peak = Math.max(this.peak, this.viewers);
    if (Math.floor(this.time * 8) !== Math.floor((this.time - dt) * 8)) { this.renderHud(); this.hooks.heat?.(this.viewers); }
    this.drawOverlay();
  }
  private graze(b: Bullet) {
    b.grazed = true; this.hooks.react?.('graze'); this.grazeCount++;
    this.addViewers((3 + this.viewers * 0.004) * this.grazeMul); synthTone(1600, 0.03, 'square', 0.015);
    if (this.lv('grazedmg')) for (let i = 0; i < this.lv('grazedmg'); i++) if (this.grazeStacks.length < 20) this.grazeStacks.push(this.time);
    if (this.has('edgeball')) this.picks.push({ x: b.x, y: b.y, vx: 0, vy: -20, kind: 'gift' });
    if (this.has('grazeking') && this.grazeCount % 5 === 0) this.starBurst(6, 1.2);
    if (this.setOn('擦弹') && this.grazeCount % 30 === 0) { this.shield++; this.puffs.push({ x: this.px, y: this.py, t: 0, color: '#6fa6ee', r: 80 }); }
  }
  private moveBullet(b: Bullet, dt: number) {
    b.t += dt;
    if (b.ghost > 0) b.ghost = Math.max(0, b.ghost - dt);
    if (b.acc) b.sp = clamp(b.sp + b.acc * dt, b.minSp, b.maxSp);
    if (b.spin) b.ang += b.spin * dt;
    if (b.reaim && b.t >= b.reaim) { b.reaim = 0; b.ang = this.aimFrom(b.x, b.y); b.acc = 340; b.sp = Math.max(b.sp, 40); b.maxSp = 320 * this.lvl.bullet; }
    if (b.split && b.t >= b.split) { b.split = 0; b.dead = true; for (let i = 0; i < 6; i++) this.shoot(b.x, b.y, i / 6 * Math.PI * 2 + b.t, 95, { color: b.color }); }
    b.x += Math.cos(b.ang) * b.sp * dt + (this.wind ? this.wind * 0.3 * dt : 0); b.y += Math.sin(b.ang) * b.sp * dt;
  }
  private foeStep(f: Foe, dt: number) {
    f.t += dt; f.cd -= dt * this.lvl.fire;
    const s = 160;
    // 杂兵到位后 0.9 秒才开第一枪（给反应时间）；待满 9 秒就退场、不再开火（不会一直堆在屏幕上）
    if (f.t > 9 && (f.type === 'basic' || f.type === 'triple' || f.type === 'ring' || f.type === 'sniper')) f.ty = -320;
    const ready = f.t > 0.9 && f.t < 9;
    if (!ready && f.cd < 0.3) f.cd = 0.3;
    const settle = () => { f.y += (f.ty - f.y) * Math.min(1, dt * 1.6); f.x += Math.sin(f.t * 0.8 + f.fan) * 30 * dt; };
    switch (f.type) {
      case 'basic': settle(); if (f.cd <= 0 && f.y > 30) { this.shoot(f.x, f.y + 10, this.aimFrom(f.x, f.y), s); f.cd = rand(1.1, 1.7); } break;
      case 'triple': settle(); if (f.cd <= 0 && f.y > 30) { const a = this.aimFrom(f.x, f.y); for (const o of [-0.25, 0, 0.25]) this.shoot(f.x, f.y + 10, a + o, s * 0.9, { color: '#ff9f1a' }); f.cd = rand(1.4, 2); } break;
      case 'ring': settle(); if (f.cd <= 0 && f.y > 30) { this.ring(f.x, f.y, 8, Math.random() * 6, s * 0.75, 'q', '#fff'); f.cd = rand(2.0, 2.6); } break;
      case 'flood':
        f.x += f.vx * dt;
        if (f.cd <= 0) { this.shoot(f.x, f.y + 20, Math.PI / 2, 130, { kind: 'bar' }); f.cd = 0.32; }
        if ((f.vx > 0 && f.x > W + 60) || (f.vx < 0 && f.x < -60)) f.y = -300;
        break;
      case 'dash':
        if (f.state === 0) { settle(); if (f.t > 1.1) { f.state = 1; f.t = 0; f.tx = this.px; f.ty = this.py; } }
        else if (f.state === 1) { f.x += Math.sin(f.t * 60) * 1.5; if (f.t > 0.6) { f.state = 2; const a = Math.atan2(f.ty - f.y, f.tx - f.x); f.vx = Math.cos(a) * 460; f.vy = Math.sin(a) * 460; synthNoise(0.15, 0.04, 900, 1); } }
        else { f.x += f.vx * dt; f.y += f.vy * dt; if (!this.tut && this.inv <= 0 && this.shieldT <= 0 && Math.hypot(f.x - this.px, f.y - this.py) < f.r + 6) { this.hit(null); f.hp = 0; } }
        break;
      case 'sniper':
        settle();
        if (f.state === 0 && f.cd <= 0 && f.y > 30) { f.state = 1; f.t = 0; const a = this.aimFrom(f.x, f.y); f.tx = a; this.beam(f.x, f.y, a, 0.9, 0, 3); }
        if (f.state === 1 && f.t > 0.9) { for (let i = 0; i < 6; i++) this.shoot(f.x + Math.cos(f.tx) * i * 16, f.y + Math.sin(f.tx) * i * 16, f.tx, 420, { kind: 'star', color: '#ffd25a' }); f.state = 0; f.cd = rand(2.2, 3); synthTone(1400, 0.08, 'square', 0.03); }
        break;
      case 'gift':
        f.y += (f.ty - f.y) * Math.min(1, dt * 2); f.x += f.vx * dt;
        if (f.x < 60 || f.x > W - 60) f.vx *= -1;
        if (f.hitT > 0.09 && Math.random() < 0.5) this.picks.push({ x: f.x, y: f.y, vx: rand(-60, 60), vy: -40, kind: 'gift' });
        if (f.t > 7) f.ty = -300;
        break;
    }
  }
  /** 第一视角：判定不再是船中心的小点，而是船头的马桶（碰到马桶才算中弹）。第三视角保持原来的小判定点 */
  fpHit = false;
  /** 马桶在弹幕平面上的位置和半宽高（船体缩放 0.85、马桶在船头前 0.48~1.18 米；40 像素 = 1 米） */
  static readonly TOILET = { dy: -28, hx: 8.5, hy: 12 };
  private hitCenter() { return this.fpHit ? { x: this.px, y: this.py + StreamRun.TOILET.dy } : { x: this.px, y: this.py }; }
  private distTo(b: Bullet) {
    const c = this.hitCenter(), hx = this.fpHit ? StreamRun.TOILET.hx : 0, hy = this.fpHit ? StreamRun.TOILET.hy : 0;
    if (b.kind === 'bar') { const dx = Math.max(0, Math.abs(c.x - b.x) - b.w / 2 - hx), dy = Math.max(0, Math.abs(c.y - b.y) - b.h / 2 - hy); return Math.hypot(dx, dy); }
    const dx = Math.max(0, Math.abs(c.x - b.x) - hx), dy = Math.max(0, Math.abs(c.y - b.y) - hy);
    return Math.hypot(dx, dy) - b.r;
  }
  private nearestFoe(x = this.px, y = this.py): { x: number; y: number } | null {
    let best: { x: number; y: number } | null = this.boss && !this.boss.entering ? this.boss : null, bd = best ? Math.hypot(best.x - x, best.y - y) : 1e9;
    for (const f of this.foes) { const d = Math.hypot(f.x - x, f.y - y); if (d < bd) { bd = d; best = f; } }
    return best;
  }
  private killFoe(f: Foe) {
    this.hooks.react?.('kill'); this.kills++;
    this.combo++; this.comboT = this.has('keepcombo') ? 5 : 2.5;
    if (this.has('repeater') && this.combo % 15 === 0) { this.starBurst(12, 1.5); this.puffs.push({ x: this.px, y: this.py, t: 0, color: '#ffd25a', r: 120 }); }
    const mult = (1 + Math.floor(this.combo / 10)) * (this.has('luckycat') ? 1.5 : 1);
    this.addViewers(8 + this.viewers * 0.01);
    const n = Math.round((f.type === 'gift' ? 6 : 2) * mult);
    for (let i = 0; i < n; i++) this.picks.push({ x: f.x + rand(-20, 20), y: f.y, vx: rand(-60, 60), vy: rand(-90, -30), kind: 'gift' });
    if (Math.random() < 0.04) this.picks.push({ x: f.x, y: f.y, vx: 0, vy: -40, kind: 'bomb' });
    if (f.type === 'dash') this.ring(f.x, f.y, 8, Math.random() * 6, 110, 'q', '#fff');
    this.puffs.push({ x: f.x, y: f.y, t: 0, color: '#ffffff', r: 40 });
    synthNoise(0.12, 0.06, 1800, 1); synthTone(660 + Math.min(this.combo, 20) * 20, 0.08, 'triangle', 0.04);
  }
  private hit(b: Bullet | null) {
    if (b) this.bullets.splice(this.bullets.indexOf(b), 1);
    if (this.shield > 0) { this.shield--; this.inv = 0.8; synthTone(500, 0.2, 'triangle', 0.08, 900); return; }
    this.hp--; this.inv = this.iTime; this.hooks.react?.('hit'); this.stop(0.035, 'hurt'); this.combo = this.has('keepcombo') ? Math.floor(this.combo / 2) : 0;
    this.viewers = Math.max(7, this.viewers * 0.9);
    this.bullets = this.bullets.filter(o => Math.hypot(o.x - this.px, o.y - this.py) > 100);
    synthTone(300, 0.3, 'sine', 0.08, 120); synthNoise(0.2, 0.08, 400);
    if (this.hp <= 0) this.finish(false);
  }
  private collect(p: Pick) {
    if (p.kind === 'gift') {
      this.gifts += this.tipValue; this.giftCount++; this.giftSinceRain++; this.addViewers(2); synthTone(1320, 0.05, 'sine', 0.03);
      if (this.has('giftrain') && this.giftSinceRain >= 60) { this.giftSinceRain = 0; this.bomb(true); }
    }
    if (p.kind === 'heart') this.addViewers(1.5);
    if (p.kind === 'big') { this.hooks.react?.('gift'); this.gifts += 15; this.addViewers(60); [784, 988, 1318].forEach((f, i) => synthTone(f, 0.2, 'triangle', 0.06, undefined, i * 0.07)); }
    if (p.kind === 'orange') { this.hooks.react?.('heal'); this.hp = Math.min(this.maxHp + 1, this.hp + 1); synthTone(880, 0.2, 'triangle', 0.07); synthTone(1175, 0.25, 'triangle', 0.06, undefined, 0.1); }
    if (p.kind === 'bomb') { this.bombs = Math.min(6, this.bombs + 1); synthTone(990, 0.2, 'square', 0.05); }
  }
  private addViewers(n: number) { this.viewers += n; }

  // ============================================================ 精英 / Boss
  private bossStep(dt: number) {
    const b = this.boss!; b.t += dt; b.hitT = Math.max(0, b.hitT - dt); b.slam = Math.max(0, b.slam - dt);
    if (b.entering) { b.y += (b.ty - b.y) * Math.min(1, dt * 1.5); if (Math.abs(b.y - b.ty) < 4) { b.entering = false; b.t = 0; this.declare(); } return; }
    b.moveT -= dt;
    if (b.moveT <= 0) { b.tx = clamp(b.x + rand(-240, 240), 160, W - 160); b.ty = rand(110, 220); b.moveT = rand(2.2, 3.5); }
    b.x += (b.tx - b.x) * Math.min(1, dt * 1.6); b.y += (b.ty - b.y) * Math.min(1, dt * 1.6);
    b.timer -= dt;
    if (b.timer <= 0) { this.cardEnd(false); return; }
    b.cd -= dt * this.lvl.fire;
    if (b.cd <= 0) { b.sub++; b.cd = C[b.def.cards[b.ci].fire](b, this as unknown as Api); }
  }
  private declare() {
    const b = this.boss!; const card = b.def.cards[b.ci];
    this.banner(card.name, `${b.def.elite ? '精英 · ' : ''}${b.def.name}`, true);
    synthTone(660, 0.12, 'triangle', 0.05); synthTone(990, 0.2, 'triangle', 0.05, undefined, 0.1);
    b.cd = 1.0; b.sub = 0;
  }
  private damageBoss(n: number) {
    const b = this.boss!; if (b.entering) return;
    b.hp -= n; b.hitT = 0.08; this.addViewers(0.4);
    if (b.hp <= 0) this.cardEnd(true);
  }
  private cardEnd(broke: boolean) {
    const b = this.boss!;
    this.puffs.push({ x: b.x, y: b.y, t: 0, color: '#ffd25a', r: 200 });
    for (const x of this.bullets) this.picks.push({ x: x.x, y: x.y, vx: 0, vy: -30, kind: 'heart' });
    this.bullets = []; this.eBeams = [];
    if (broke) { this.stop(0.045, 'break', b.x, b.y); this.gifts += b.def.elite ? 8 : 12; for (let i = 0; i < (b.def.elite ? 10 : 16); i++) this.picks.push({ x: b.x + rand(-40, 40), y: b.y, vx: rand(-120, 120), vy: rand(-120, 20), kind: 'gift' }); this.hooks.react?.('phase'); [523, 659, 784].forEach((f, i) => synthTone(f, 0.25, 'triangle', 0.07, undefined, i * 0.08)); }
    b.ci++;
    if (b.ci >= b.def.cards.length) { this.bossDown(); return; }
    const card = b.def.cards[b.ci];
    b.max = b.hp = card.hp * this.lvl.hp * (1 + this.act * 0.25) * (b.def.elite ? ELITE_HP : BOSS_HP); b.timer = card.time * CARD_TIME; b.ang = 0; b.ang2 = 0;
    setTimeout(() => { if (this.boss === b) this.declare(); }, 700); b.cd = 99;
  }
  private bossDown() {
    const b = this.boss!; this.boss = null; this.eBeams = []; this.kills++;
    this.picks.push({ x: b.x, y: b.y, vx: 0, vy: 30, kind: 'big' });
    if (b.def.kimo) { this.gifts += 40; this.foes = []; }
    this.foes = [];
    this.battleDone();
  }

  private drawOverlay() {
    const c = this.ctx, w = this.fx.width / Math.min(2, devicePixelRatio || 1), h = this.fx.height / Math.min(2, devicePixelRatio || 1);
    c.clearRect(0, 0, w, h);
    if (this.slowT > 0 || this.slowmo > 0) { c.fillStyle = 'rgba(111,166,238,.14)'; c.fillRect(0, 0, w, h); }
    if (this.goldT > 0) { c.fillStyle = 'rgba(255,210,90,.08)'; c.fillRect(0, 0, w, h); }
    for (const s of this.smoke) { const x = s.x / W * w, y = s.y / H * h, r = s.r * 1.6; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(110,110,118,.9)'); g.addColorStop(1, 'rgba(110,110,118,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
    if (this.event === 'wifi' && Math.floor(this.time * 6) % 3 === 0) { c.fillStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < 6; i++) c.fillRect(0, Math.random() * h, w, 4 + Math.random() * 10); }
  }

  private finish(won: boolean) {
    if (this.ended) return;
    this.ended = true;
    this.root.querySelectorAll<HTMLDivElement>('div').forEach(d => { if (d.style.zIndex === '10') d.remove(); }); this.tip.style.display = 'none';
    this.hooks.react?.(won ? 'win' : 'lose'); this.hooks.layer?.(0);
    const m = this.meta;
    const stageReached = won ? 3 : this.act + Math.max(0, this.step) / 7;
    const score = Math.round((Math.round(this.peak) + this.gifts * 5 + this.kills * 20 + (won ? 3000 : 0) + Math.floor(stageReached * 800)) * this.lvl.score);
    m.gifts += this.gifts; m.runs++; if (won) m.wins++; m.best = Math.max(m.best, Math.round(this.peak));
    const rank = pushRecord(m, { score, stage: this.act + 1, won, peak: Math.round(this.peak), gifts: this.gifts, kills: this.kills, date: Date.now(), level: this.meta.level ?? 'normal' });
    saveMeta(m);
    const res = div(this.root, 'position:absolute;inset:0;z-index:20;pointer-events:auto;display:grid;place-items:center;background:rgba(20,14,30,.6);animation:vfade .4s');
    const box = div(res, 'display:flex;flex-direction:column;align-items:center;gap:12px;animation:cpop .5s');
    div(box, 'color:#fff;font:900 34px "Klee One",system-ui;text-shadow:0 3px 0 #ff6b9a,0 6px 16px rgba(0,0,0,.5)', won ? '下播成功！' : '直播事故……');
    div(box, 'display:flex;align-items:center;gap:20px',
      `<div style="width:96px;height:96px;border-radius:50%;overflow:hidden;background:#fffaf0;box-shadow:0 0 0 5px #fff"><img src="${emoteUrl(won ? 'e113' : 'e069', true)}" style="width:100%;height:100%;object-fit:cover"/></div>`
      + `<div style="width:80px;height:80px">${kimoSvg(won ? 'sad' : 'happy')}</div>`);
    div(box, 'display:grid;grid-template-columns:auto auto;gap:3px 18px;color:#fff;font:700 15px system-ui;text-shadow:0 2px 6px rgba(0,0,0,.5)',
      `<span>到达</span><span>${won ? '全部通关' : ACTS[this.act].name}</span><span>主武器</span><span>${this.evolved ? WEAPONS[this.weapon].evo : WEAPONS[this.weapon].name + ' Lv' + this.wlv}</span><span>藏品</span><span>${this.relics.length} 个</span><span>流派</span><span>${this.activeSets().map(t => SETS[t]!.name).join('、') || '—'}</span><span>观众峰值</span><span>${Math.round(this.peak)}</span><span>礼物</span><span style="color:#ffd25a">+${this.gifts}</span><span>打下的熊</span><span>${this.kills}</span><span>得分</span><span style="font-size:22px;color:#ffd25a">${score}</span>`);
    if (rank >= 0) div(box, 'color:#fff;background:#ff5a7a;padding:4px 14px;border-radius:999px;font:800 14px system-ui', rank === 0 ? '新纪录！排行榜第 1' : `进入排行榜第 ${rank + 1}`);
    const go = div(box, 'padding:10px 30px;border-radius:999px;background:#fffaf0;color:#4a3b33;font:800 17px "Klee One",system-ui;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.4);margin-top:6px', '回到标题');
    (won ? [523, 659, 784, 1046, 1318] : [440, 392, 330]).forEach((f, i) => synthTone(f, 0.3, 'triangle', 0.07, undefined, i * 0.1));
    go.addEventListener('click', () => { this.dispose(); this.onEnd({ won, gifts: this.gifts, peak: Math.round(this.peak) }); });
  }
  isOver() { return this.ended; }
  dispose() { this.running = false; cancelAnimationFrame(this.raf); this.unbind(); this.root.remove(); }
}

// ============================================================
// 标题界面（开播前）：开播 / 直播间（升级设备）/ 排行榜 / 怎么玩 / 离开
// ============================================================
export interface TitleHooks { start(): void; exit(): void; }
export function openTitle(host: HTMLElement, meta: Meta, hk: TitleHooks) {
  ensureStyles();
  if (!document.getElementById('ttlstyle')) {
    const st = document.createElement('style'); st.id = 'ttlstyle';
    st.textContent = '@keyframes ttlin{0%{transform:translateY(-30px) scale(.9);opacity:0}100%{transform:none;opacity:1}}@keyframes ttlwob{0%,100%{transform:rotate(-2deg)}50%{transform:rotate(2deg)}}';
    document.head.appendChild(st);
  }
  const root = div(host, 'position:absolute;inset:0;z-index:40;font-family:system-ui,sans-serif;user-select:none;background:linear-gradient(180deg,rgba(20,10,40,.5),rgba(20,10,40,0) 45%,rgba(20,10,40,.6));animation:vfade .5s');
  div(root, 'position:absolute;left:6%;top:9%;text-align:center;animation:ttlin .7s;white-space:nowrap', `
    <div style="font:900 clamp(54px,9vw,104px)/1 'Klee One',system-ui;color:#fff;letter-spacing:.08em;text-shadow:0 5px 0 #ff6b9a,0 9px 0 #3d4ba8,0 16px 30px rgba(0,0,0,.45);animation:ttlwob 3s ease-in-out infinite">厕所大战</div>
    <div style="margin-top:18px;display:inline-flex;align-items:center;gap:10px;padding:6px 18px;border-radius:999px;background:#fff4f8;color:#2a2f4a;font:800 20px 'Klee One',system-ui;box-shadow:0 0 0 4px #ff8fb0">豆沙船 vs Kimo熊</div>`);
  const rec = div(root, 'position:absolute;left:6%;top:calc(9% + 170px);display:flex;gap:18px;color:#fff;font:800 16px system-ui;text-shadow:0 2px 6px rgba(0,0,0,.5);white-space:nowrap');
  const drawRec = () => rec.innerHTML = `<span>最高分 ${meta.board?.[0]?.score ?? 0}</span><span>通关 ${meta.wins} 次</span><span style="color:#ffd25a">礼物 ${meta.gifts}</span>`;
  drawRec();
  const menu = div(root, 'position:absolute;right:7%;bottom:12%;display:flex;flex-direction:column;align-items:center;gap:11px;animation:ttlin .8s');
  const btn = (label: string, big: boolean, fn: () => void) => {
    const b = div(menu, `min-width:${big ? 240 : 210}px;padding:${big ? 14 : 9}px 22px;border-radius:999px;background:${big ? '#ff5a7a' : 'rgba(255,250,240,.93)'};color:${big ? '#fff' : '#4a3b33'};font:800 ${big ? 22 : 17}px 'Klee One',system-ui;text-align:center;cursor:pointer;box-shadow:0 5px 0 ${big ? '#c23a5a' : '#c9b8a6'},0 10px 24px rgba(0,0,0,.35);transition:transform .1s`, label);
    b.addEventListener('mouseenter', () => { b.style.transform = 'translateY(-2px)'; synthTone(1200, 0.03, 'triangle', 0.02); });
    b.addEventListener('mouseleave', () => { b.style.transform = ''; });
    b.addEventListener('click', fn); return b;
  };
  let panel: HTMLDivElement | null = null;
  const closePanel = () => { panel?.remove(); panel = null; };
  const openPanel = (title: string) => {
    closePanel();
    panel = div(root, 'position:absolute;inset:0;z-index:5;background:rgba(20,14,30,.72);display:grid;place-items:center;animation:vfade .25s');
    const box = div(panel, 'display:flex;flex-direction:column;align-items:center;gap:14px;background:rgba(251,247,239,.97);color:#4a3b33;padding:20px 24px;border-radius:20px;box-shadow:0 10px 40px rgba(0,0,0,.5);max-width:min(92vw,640px);max-height:86vh;overflow:auto;animation:cpop .35s;font:15px/1.6 "Klee One",system-ui');
    div(box, 'font:900 24px "Klee One",system-ui', title);
    const body = div(box, 'display:flex;flex-direction:column;align-items:center;gap:12px;width:100%');
    const back = div(box, 'padding:8px 26px;border-radius:999px;background:#4a3b33;color:#fff;font:800 15px system-ui;cursor:pointer', '返回');
    back.addEventListener('click', closePanel);
    return body;
  };
  btn('开播', true, () => { cleanup(); hk.start(); });
  // 难度：开播按钮下面一排可点的档位
  const diffRow = div(menu, 'display:flex;gap:6px;margin:-2px 0 4px');
  const diffTip = div(menu, 'color:#fff;font:700 12px system-ui;text-shadow:0 1px 4px #000;margin-top:-6px;min-height:16px');
  const drawDiff = () => {
    diffRow.innerHTML = ''; const cur = meta.level ?? 'normal';
    for (const id of Object.keys(DIFFS) as DiffId[]) {
      const d = DIFFS[id], on = id === cur;
      const c = div(diffRow, `padding:4px 12px;border-radius:999px;cursor:pointer;font:800 14px 'Klee One',system-ui;background:${on ? d.color : 'rgba(255,250,240,.85)'};color:${on ? '#fff' : '#4a3b33'};box-shadow:0 3px 0 ${on ? 'rgba(0,0,0,.25)' : '#c9b8a6'}`, d.name);
      c.innerHTML = `${d.name}<span style="font:700 9px system-ui;opacity:.75;margin-left:4px">${d.en}</span>`;
      c.addEventListener('click', () => { meta.level = id; saveMeta(meta); synthTone(1000, 0.04, 'triangle', 0.03); drawDiff(); });
      c.addEventListener('mouseenter', () => { diffTip.textContent = d.text; });
    }
    diffTip.textContent = DIFFS[cur].text;
  };
  drawDiff();
  btn('直播间（升级设备）', false, () => {
    const body = openPanel('直播间');
    const head = div(body, 'display:flex;align-items:center;gap:8px;color:#c9831a;font:800 20px system-ui');
    const grid = div(body, 'display:grid;grid-template-columns:repeat(3,150px);gap:12px');
    const draw = () => {
      head.innerHTML = `<img src="${iconURL('paw', 'none')}" style="width:28px"/>${meta.gifts}`;
      grid.innerHTML = '';
      for (const g of GEARS) {
        const lv = meta.gear[g.id], maxed = lv >= g.max, cost = g.cost(lv), can = !maxed && meta.gifts >= cost;
        const c = div(grid, `padding:12px 8px;border-radius:16px;background:#fff;display:flex;flex-direction:column;align-items:center;gap:6px;cursor:${can ? 'pointer' : 'default'};opacity:${maxed || can ? 1 : .6};box-shadow:0 4px 14px rgba(0,0,0,.18);transition:transform .12s`,
          `<img src="${iconURL(g.icon as IconKind, 'none')}" style="width:50px"/><div style="font:900 16px 'Klee One',system-ui">${g.name}</div><div style="font:12px/1.4 'Klee One',system-ui;opacity:.8;text-align:center">${g.text}</div>`
          + `<div style="display:flex;gap:3px">${Array.from({ length: g.max }, (_, i) => `<span style="width:10px;height:10px;border-radius:50%;background:${i < lv ? '#ffd25a' : '#ddd'}"></span>`).join('')}</div>`
          + (maxed ? '<div style="font:800 13px system-ui;color:#22b573">满级</div>' : `<div style="display:flex;align-items:center;gap:3px;font:800 14px system-ui"><img src="${iconURL('paw', 'none')}" style="width:18px"/>${cost}</div>`));
        c.addEventListener('mouseenter', () => { if (can) c.style.transform = 'translateY(-4px)'; });
        c.addEventListener('mouseleave', () => { c.style.transform = ''; });
        c.addEventListener('click', () => { if (!can) { synthTone(200, 0.12, 'square', 0.04); return; } meta.gifts -= cost; meta.gear[g.id]++; saveMeta(meta); synthTone(988, 0.12, 'triangle', 0.06); synthTone(1318, 0.15, 'triangle', 0.05, undefined, 0.08); draw(); drawRec(); });
      }
    };
    draw();
  });
  btn('排行榜', false, () => {
    const body = openPanel('排行榜');
    const rows = meta.board ?? [];
    if (!rows.length) { div(body, 'opacity:.7', '还没有记录，先开一场吧。'); return; }
    const d = (t: number) => { const x = new Date(t); return `${x.getMonth() + 1}/${x.getDate()} ${String(x.getHours()).padStart(2, '0')}:${String(x.getMinutes()).padStart(2, '0')}`; };
    div(body, 'width:100%', `<table style="width:100%;border-collapse:collapse;font:14px system-ui">
      <tr style="opacity:.6;font-size:12px"><th>#</th><th style="text-align:right">得分</th><th>难度</th><th>到达</th><th style="text-align:right">观众</th><th style="text-align:right">礼物</th><th style="text-align:right">打下</th><th>时间</th></tr>
      ${rows.map((r, i) => `<tr style="border-top:1px solid #eadfd0;${i === 0 ? 'font-weight:800;color:#c23a5a' : ''}"><td style="text-align:center;padding:5px">${i + 1}</td><td style="text-align:right">${r.score}</td><td style="text-align:center;color:${DIFFS[(r.level ?? 'normal') as DiffId].color};font-weight:800">${DIFFS[(r.level ?? 'normal') as DiffId].name}</td><td style="text-align:center">${r.won ? '通关' : '第' + r.stage + '关'}</td><td style="text-align:right">${r.peak}</td><td style="text-align:right">${r.gifts}</td><td style="text-align:right">${r.kills}</td><td style="text-align:center;opacity:.6">${d(r.date)}</td></tr>`).join('')}
    </table>`);
  });
  btn('怎么玩', false, () => {
    const body = openPanel('怎么玩');
    const row = (keys: string[], text: string) => `<div style="display:flex;align-items:center;gap:12px;width:100%"><span style="display:flex;gap:4px;min-width:150px;justify-content:flex-end">${keys.map(k => keycap(k, 28)).join('')}</span><span>${text}</span></div>`;
    body.innerHTML = row(['W', 'A', 'S', 'D'], '移动豆沙船；主武器一直往前打')
      + row(['Q', '右键'], '次元转移：弹幕全部送去漫画次元，几秒后才回来') + row(['␣'], '开麦：清屏，次数有限')
      + row(['J', 'K'], '技能') + row(['Shift'], '慢速，显示判定点') + row(['E'], '切换武器形态：星星 散射/集中，激光 直射/三叉，音波 扇形/音墙（音墙挡小弹，不出伤害）') + row(['V'], '切换第一人称驾驶舱')
      + `<div style="opacity:.85;text-align:center;line-height:1.7">开局选主武器（星星 / 激光 / 音波）和一个技能。<br>一共三幕，每幕在地图上选路：战斗、精英、事件、商店、休息，最后是关底 Boss。<br>战斗后挑道具（能叠加），精英掉藏品（永久被动）。<br><b>主武器满级 + 对应藏品 → 进化</b>；<b>同一标签凑满 3 件 → 流派加成</b>。<br>第三幕的 Boss 是 Kimo熊 本熊。</div>`;
    const again = div(body, 'padding:6px 16px;border-radius:999px;background:#e8e4ff;cursor:pointer;font:700 14px system-ui', '下次开播重新看教学');
    again.addEventListener('click', () => { meta.tut = false; saveMeta(meta); again.textContent = '好的，下次开播会先教学'; });
  });
  btn('离开', false, () => { cleanup(); hk.exit(); });
  const kd = (e: KeyboardEvent) => {
    if (e.code === 'Enter' && !panel) { e.stopPropagation(); cleanup(); hk.start(); }
    if (e.code === 'Escape') { e.stopPropagation(); if (panel) closePanel(); else { cleanup(); hk.exit(); } }
  };
  window.addEventListener('keydown', kd, true);
  const cleanup = () => { window.removeEventListener('keydown', kd, true); root.remove(); };
  return cleanup;
}

export function kimoSvg(mood: 'idle' | 'happy' | 'sad' | 'angry' = 'idle') {
  const mouth = mood === 'sad' ? '<path d="M42 78q8-6 16 0" stroke="#1b1b22" stroke-width="3" fill="none" stroke-linecap="round"/>' : mood === 'angry' ? '<path d="M42 76h16" stroke="#1b1b22" stroke-width="3" stroke-linecap="round"/>' : '<path d="M42 72q8 8 16 0" stroke="#1b1b22" stroke-width="3" fill="none" stroke-linecap="round"/>';
  const brows = mood === 'angry' ? '<path d="M24 36l16 8M76 36l-16 8" stroke="#1b1b22" stroke-width="4" stroke-linecap="round"/>' : '';
  return `<svg viewBox="0 0 100 100"><circle cx="20" cy="20" r="16" fill="#1b1b22"/><circle cx="80" cy="20" r="16" fill="#1b1b22"/><ellipse cx="50" cy="54" rx="44" ry="40" fill="#fafafa" stroke="#1b1b22" stroke-width="4"/>
    <ellipse cx="33" cy="52" rx="10" ry="13" fill="#1b1b22" transform="rotate(-25 33 52)"/><ellipse cx="67" cy="52" rx="10" ry="13" fill="#1b1b22" transform="rotate(25 67 52)"/>
    <circle cx="34" cy="50" r="3.5" fill="#fff"/><circle cx="66" cy="50" r="3.5" fill="#fff"/><ellipse cx="50" cy="66" rx="4.5" ry="3" fill="#1b1b22"/>${brows}${mouth}
    <path d="M74 66l2 4.2 4.6.6-3.4 3.1.9 4.5-4.1-2.3-4.1 2.3.9-4.5-3.4-3.1 4.6-.6z" fill="#4a8bff"/></svg>`;
}
