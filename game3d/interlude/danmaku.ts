// ============================================================
// 厕所大战 · 豆沙船（肉鸽弹幕射击）——逻辑层
//
// 直播 = 和一群捣乱的 Kimo熊（观众）对抗：它们发的评论就是子弹。
//   · WASD 移动；豆沙一直往前发射蓝色菱形星星，隔一会儿自动往前打一道激光
//   · Q / 右键：次元转移——把画面里所有弹幕送去漫画次元，几秒后它们才回来（回来之前碰不到你）
//   · 空格：开麦（清屏），次数有限；J / K：技能；Shift：慢速；V / Tab：第一人称驾驶舱
// 三关：每关 小兵 → 精英熊 → 小兵 → 关底 Boss。精英和 Boss 用「符卡」放弹幕（参考东方 Project 的弹幕演出）。
// 第三关的关底就是 Kimo熊 本熊。打完精英和 Boss 都能三选一。
// 家里的状况变成随机事件。礼物在标题界面的「直播间」买设备，每场的成绩进排行榜（streamMeta.ts）。
// 画面由 cockpit.ts 画成 3D。
// ============================================================
import { emoteUrl, voiceUrl } from '../../core/fanAssets';
import { synthTone, synthNoise } from '../../core/audio';
import { iconURL, IconKind, keycap } from './icons';
import { ensureStyles } from './stream';
import { Meta, GEARS, saveMeta, pushRecord } from './streamMeta';
import { KIMO_FANS, fanAvatar } from './kimoFans';

export const W = 960, H = 600;
const FWD = -Math.PI / 2;                    // 往前 = 画面上方
export interface Bullet {
  x: number; y: number; ang: number; sp: number; acc: number; spin: number; minSp: number; maxSp: number;
  r: number; w: number; h: number; kind: 'dot' | 'bar' | 'star' | 'q' | 'big'; color: string; grazed: boolean; t: number; ghost: number;
  reaim: number; split: number; dead?: boolean;
}
export interface Shot { x: number; y: number; vx: number; vy: number; dmg: number; homing: boolean; pierce: number; }
export type FoeType = 'basic' | 'triple' | 'ring' | 'flood' | 'dash' | 'sniper' | 'gift';
export interface Foe { x: number; y: number; vx: number; vy: number; r: number; hp: number; max: number; type: FoeType; cd: number; t: number; fan: number; state: number; tx: number; ty: number; hitT: number; }
export interface Pick { x: number; y: number; vx: number; vy: number; kind: 'gift' | 'heart' | 'orange' | 'bomb' | 'big'; }
export interface Puff { x: number; y: number; t: number; color: string; r: number; }
/** 敌人的激光：先是一条细细的预警线，然后变成真的光；spin 让它转，follow 让它跟着 Boss 走 */
export interface EBeam { x: number; y: number; a: number; t: number; warn: number; dur: number; w: number; spin: number; follow: boolean; }
/** 精英 / Boss 共用：一张张符卡 */
interface Card { name: string; hp: number; time: number; fire: (b: Boss, s: StreamRun) => number; }
interface BossDef { name: string; kimo: boolean; fan: number; elite: boolean; cards: Card[]; }
export interface Boss {
  def: BossDef; x: number; y: number; tx: number; ty: number; hp: number; max: number; ci: number; timer: number;
  t: number; cd: number; ang: number; ang2: number; sub: number; slam: number; hitT: number; moveT: number; entering: boolean;
}

type PerkId = 'dmg' | 'double' | 'spread' | 'graze' | 'iframe' | 'orange' | 'pillow' | 'magnet' | 'voice' | 'swift' | 'laser'
  | 'homing' | 'pierce' | 'warpcd' | 'warplong' | 'warpgift'
  | 'sk_shield' | 'sk_slow' | 'sk_rally' | 'sk_cat' | 'sk_reflect' | 'sk_missile' | 'sk_beam' | 'sk_up';
type SkillId = 'shield' | 'slow' | 'rally' | 'cat' | 'reflect' | 'missile' | 'beam';
const SKILL: Record<SkillId, { icon: IconKind; cd: number; name: string; text: string }> = {
  shield: { icon: 'shield', cd: 12, name: '熊猫护盾', text: '两秒内什么都砸不到你。' },
  slow: { icon: 'alarm', cd: 15, name: '熊猫闹钟', text: '三秒内弹幕和敌人都变慢。' },
  rally: { icon: 'magnet', cd: 13, name: '拉票', text: '把画面里的礼物全吸过来。' },
  cat: { icon: 'cat', cd: 20, name: '小室应援', text: '猫耳小助手陪你打八秒，会自动瞄准。' },
  reflect: { icon: 'heart', cd: 12, name: '反射', text: '身边的弹幕全变成星星打回去。' },
  missile: { icon: 'star', cd: 14, name: '星星雨', text: '放出十六颗会追人的星星。' },
  beam: { icon: 'bolt', cd: 18, name: '大激光', text: '三秒内一直往前打一道很粗的激光。' },
};
const PERK: Record<PerkId, { icon: IconKind; name: string; text: string; skill?: SkillId; tag: 'item' | 'skill' }> = {
  dmg: { icon: 'mic', tag: 'item', name: '麦克风增益', text: '星星和激光伤害 +25%。' },
  double: { icon: 'double', tag: 'item', name: '双声道', text: '多发一列星星。' },
  spread: { icon: 'spread', tag: 'item', name: '和声', text: '两侧各多一发斜着的星星。' },
  graze: { icon: 'light', tag: 'item', name: '补光灯', text: '擦弹范围更大，热度更多。' },
  iframe: { icon: 'phones', tag: 'item', name: '降噪耳机', text: '被砸中后无敌更久。' },
  orange: { icon: 'orange', tag: 'item', name: '小室的橘子', text: '回一颗心。' },
  pillow: { icon: 'panda', tag: 'item', name: '熊猫抱枕', text: '挡下一次伤害。' },
  magnet: { icon: 'magnet', tag: 'item', name: '人气', text: '礼物离很远也会飞过来。' },
  voice: { icon: 'bang', tag: 'item', name: '再开一次麦', text: '开麦次数 +1。' },
  swift: { icon: 'chair', tag: 'item', name: '电竞椅', text: '移动更快。' },
  laser: { icon: 'bolt', tag: 'item', name: '激光强化', text: '激光更勤、更粗，还会烧掉弹幕。' },
  homing: { icon: 'eye', tag: 'item', name: '追星', text: '星星会拐弯追着敌人飞。' },
  pierce: { icon: 'spread', tag: 'item', name: '穿透', text: '星星打中后还能再穿过一只。' },
  warpcd: { icon: 'play', tag: 'item', name: '次元充能', text: '次元转移冷却 -30%。' },
  warplong: { icon: 'window', tag: 'item', name: '次元延时', text: '弹幕晚 1.5 秒才回来。' },
  warpgift: { icon: 'paw', tag: 'item', name: '次元礼物', text: '转移时一半弹幕变成礼物。' },
  sk_shield: { icon: 'shield', tag: 'skill', skill: 'shield', name: SKILL.shield.name, text: SKILL.shield.text },
  sk_slow: { icon: 'alarm', tag: 'skill', skill: 'slow', name: SKILL.slow.name, text: SKILL.slow.text },
  sk_rally: { icon: 'magnet', tag: 'skill', skill: 'rally', name: SKILL.rally.name, text: SKILL.rally.text },
  sk_cat: { icon: 'cat', tag: 'skill', skill: 'cat', name: SKILL.cat.name, text: SKILL.cat.text },
  sk_reflect: { icon: 'heart', tag: 'skill', skill: 'reflect', name: SKILL.reflect.name, text: SKILL.reflect.text },
  sk_missile: { icon: 'star', tag: 'skill', skill: 'missile', name: SKILL.missile.name, text: SKILL.missile.text },
  sk_beam: { icon: 'bolt', tag: 'skill', skill: 'beam', name: SKILL.beam.name, text: SKILL.beam.text },
  sk_up: { icon: 'phones', tag: 'skill', name: '技能冷却', text: '技能冷却 -25%。' },
};
const SKILL_PERKS: PerkId[] = ['sk_shield', 'sk_slow', 'sk_rally', 'sk_cat', 'sk_reflect', 'sk_missile', 'sk_beam'];
type EventId = 'wifi' | 'pot' | 'alarm' | 'window' | 'orange' | 'parcel';
const EVENT_ICON: Record<EventId, IconKind> = { wifi: 'wifi', pot: 'pot', alarm: 'alarm', window: 'window', orange: 'orange', parcel: 'paw' };
export const BAR_COLORS = ['#ff4f86', '#ff9f1a', '#3d8bff', '#22b573', '#a35cff'];
const VOICES = ['other_06.mp3', 'jiejie_02.mp3', 'other_09.mp3', 'baobao_02.mp3', 'mama_01.mp3', 'other_00.mp3'];
const FOE_HP: Record<FoeType, number> = { basic: 6, triple: 8, ring: 9, flood: 10, dash: 5, sniper: 7, gift: 14 };
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const div = (p: HTMLElement, s: string, h = '') => { const d = document.createElement('div'); d.style.cssText = s; d.innerHTML = h; p.appendChild(d); return d; };
const TIP_CSS = 'position:absolute;left:50%;bottom:22%;transform:translateX(-50%);background:#fbf7ef;color:#4a3b33;padding:8px 16px;border-radius:12px;font:15px/1.5 "Klee One","KaiTi",serif;box-shadow:0 6px 20px rgba(0,0,0,.35);display:none;white-space:nowrap;z-index:12;pointer-events:none';
const fanId = (i: number) => KIMO_FANS[i % KIMO_FANS.length].id;

// ============================================================
// 符卡（东方风格的弹幕演出）。fire 每次被调用发一轮，返回下一轮的间隔（秒）
// ============================================================
const C = {
  /** 复读：一圈圈问号，每圈错开一点 */
  repeat: (b: Boss, s: StreamRun) => { b.ang += 0.17; s.ring(b.x, b.y, 14, b.ang, 120, 'q', '#ffffff'); return 0.45; },
  /** +1+1+1：三条瞄准你的弹幕流 */
  plusOne: (b: Boss, s: StreamRun) => { const a = s.aimFrom(b.x, b.y); for (const o of [-0.4, 0, 0.4]) s.shoot(b.x, b.y, a + o, 260, { kind: 'star', color: '#ffd25a' }); return b.sub % 8 < 5 ? 0.08 : 0.5; },
  /** 满屏弹幕：两侧横扫过来的评论墙，留一道缝 */
  flood: (b: Boss, s: StreamRun) => {
    if (b.sub % 4 === 0) { const gap = rand(200, H - 90), L = b.sub % 8 === 0; for (let y = 140; y < H; y += 30) if (Math.abs(y - gap) > 56) s.bars(L ? -50 : W + 50, y, L ? 0 : Math.PI, 160); }
    s.shoot(rand(40, W - 40), -10, Math.PI / 2, rand(90, 140), { kind: 'bar' }); return 0.22;
  },
  /** 豆沙色的花：五瓣旋转的花，两种颜色反着转 */
  flower: (b: Boss, s: StreamRun) => {
    b.ang += 0.21; b.ang2 -= 0.13;
    for (let i = 0; i < 5; i++) { s.shoot(b.x, b.y, b.ang + i * Math.PI * 2 / 5, 150, { color: '#ff8fb0' }); s.shoot(b.x, b.y, b.ang2 + i * Math.PI * 2 / 5, 120, { color: '#6fa6ee', kind: 'star' }); }
    return 0.1;
  },
  /** 前方高能：一圈慢慢停下，再突然朝你冲过来 */
  highEnergy: (b: Boss, s: StreamRun) => { const o = Math.random() * 6; for (let i = 0; i < 24; i++) s.shoot(b.x, b.y, o + i / 24 * Math.PI * 2, 220, { acc: -260, minSp: 0, reaim: 1.1, color: '#a35cff', kind: 'big' }); return 1.3; },
  /** 弹幕网：往两边弯的弹幕织成网 */
  web: (b: Boss, s: StreamRun) => { b.ang += 0.37; for (let i = 0; i < 6; i++) { const a = b.ang + i * Math.PI / 3; s.shoot(b.x, b.y, a, 140, { spin: 0.9, color: '#22b573' }); s.shoot(b.x, b.y, a, 140, { spin: -0.9, color: '#3d8bff' }); } return 0.28; },
  /** 冲锋：Boss 自己冲到你那一侧，冲完炸一圈 */
  charge: (b: Boss, s: StreamRun) => { b.tx = clamp(s.px, 120, W - 120); b.ty = rand(110, 190); b.moveT = 0.5; setTimeout(() => { if (s.bossAlive(b)) s.ring(b.x, b.y, 20, Math.random(), 150, 'dot', '#ff9f1a'); }, 600); return 1.1; },
  /** 自机狙：一串瞄准你的高速星星 + 预警线 */
  snipe: (b: Boss, s: StreamRun) => {
    const a = s.aimFrom(b.x, b.y);
    s.beam(b.x, b.y, a, 0.7, 0, 3);
    setTimeout(() => { if (!s.bossAlive(b)) return; for (let i = 0; i < 8; i++) s.shoot(b.x + Math.cos(a) * i * 14, b.y + Math.sin(a) * i * 14, a, 420, { kind: 'star', color: '#ffd25a' }); }, 700);
    s.ring(b.x, b.y, 10, Math.random(), 110, 'dot', '#ff4f86');
    return 1.0;
  },
  /** 熊猫眼：两道交叉的激光绕着 Boss 慢慢转 */
  pandaEyes: (b: Boss, s: StreamRun) => {
    if (b.sub % 6 === 0) for (let i = 0; i < 4; i++) s.beam(b.x, b.y, b.ang2 + i * Math.PI / 2, 1.0, 3.2, 18, 0.45 * (b.sub % 12 ? 1 : -1), true);
    b.ang += 0.5; s.shoot(b.x, b.y, b.ang, 130, { kind: 'q', color: '#fff' }); s.shoot(b.x, b.y, b.ang + Math.PI, 130, { kind: 'q', color: '#fff' });
    return 0.3;
  },
  /** 星星雨：从上面落下来、左右摇的星星，落一半会炸开 */
  starRain: (b: Boss, s: StreamRun) => { for (let i = 0; i < 3; i++) s.shoot(rand(30, W - 30), -10, Math.PI / 2 + rand(-0.15, 0.15), rand(110, 160), { kind: 'star', color: '#ffd25a', split: rand(1.2, 2.2) }); return 0.18; },
  /** 熊猫回旋：两条反着转的螺旋 */
  spiral2: (b: Boss, s: StreamRun) => { b.ang += 0.26; b.ang2 -= 0.26; for (let k = 0; k < 3; k++) { s.shoot(b.x, b.y, b.ang + k * Math.PI * 2 / 3, 170, { color: '#ff4f86' }); s.shoot(b.x, b.y, b.ang2 + k * Math.PI * 2 / 3, 170, { color: '#ffffff', kind: 'q' }); } return 0.07; },
  /** 打招呼：扇形 + 叫小弟 */
  hello: (b: Boss, s: StreamRun) => { const a = s.aimFrom(b.x, b.y); for (let i = -4; i <= 4; i++) s.shoot(b.x, b.y + 40, a + i * 0.13, 180, { color: '#ff4f86' }); if (b.sub % 5 === 0) s.summon(b.x); return 0.8; },
  /** 大扫除：拍地 + 两道扫过来的激光 */
  sweep: (b: Boss, s: StreamRun) => {
    if (b.sub % 2) { b.slam = 0.7; s.slamAt(s.px, s.py); return 1.1; }
    const a = s.aimFrom(b.x, b.y); s.beam(b.x, b.y + 30, a - 0.9, 0.8, 1.6, 22, 0.55, true); s.beam(b.x, b.y + 30, a + 0.9, 0.8, 1.6, 22, -0.55, true); return 2.0;
  },
  /** Kimo熊的礼物：最后的大花 + 礼物雨（撑过去就赢） */
  finale: (b: Boss, s: StreamRun) => {
    b.ang += 0.19;
    for (let i = 0; i < 8; i++) s.shoot(b.x, b.y, b.ang + i * Math.PI / 4, 140 + (b.sub % 3) * 30, { color: i % 2 ? '#ffd25a' : '#ff8fb0', kind: i % 2 ? 'star' : 'dot' });
    if (b.sub % 10 === 0) s.dropGifts(rand(80, W - 80), 3);
    return 0.12;
  },
};
const elite = (name: string, fan: number, cards: Card[]): BossDef => ({ name, kimo: false, fan, elite: true, cards });
const STAGES: { name: string; waves: [FoeType[], FoeType[]]; elite: () => BossDef; boss: () => BossDef }[] = [
  {
    name: '第一关 · 开播', waves: [['basic', 'basic', 'triple'], ['ring', 'basic', 'triple']],
    elite: () => elite(fanId(16), 16, [{ name: '复读「问号环」', hp: 60, time: 25, fire: C.repeat }]),
    boss: () => ({ name: fanId(15), kimo: false, fan: 15, elite: false, cards: [
      { name: '刷屏「满屏弹幕」', hp: 90, time: 30, fire: C.flood },
      { name: '花符「豆沙色的花」', hp: 110, time: 32, fire: C.flower },
    ] }),
  },
  {
    name: '第二关 · 熬夜场', waves: [['flood', 'basic', 'dash'], ['dash', 'triple', 'gift']],
    elite: () => elite(fanId(10), 10, [{ name: '冲锋「熬夜冲刺」', hp: 80, time: 25, fire: C.charge }, { name: '织网「弹幕网」', hp: 80, time: 25, fire: C.web }]),
    boss: () => ({ name: fanId(7), kimo: false, fan: 7, elite: false, cards: [
      { name: '狙击「自机狙」', hp: 110, time: 30, fire: C.snipe },
      { name: '光符「熊猫眼」', hp: 120, time: 34, fire: C.pandaEyes },
      { name: '星符「前方高能」', hp: 120, time: 32, fire: C.highEnergy },
    ] }),
  },
  {
    name: '第三关 · Kimo熊', waves: [['sniper', 'triple', 'ring'], ['gift', 'basic', 'sniper', 'flood']],
    elite: () => elite(fanId(1), 1, [{ name: '加一「+1+1+1」', hp: 90, time: 25, fire: C.plusOne }, { name: '星符「星星雨」', hp: 90, time: 28, fire: C.starRain }]),
    boss: () => ({ name: 'Kimo熊', kimo: true, fan: -1, elite: false, cards: [
      { name: '「打招呼」', hp: 120, time: 30, fire: C.hello },
      { name: '熊猫「回旋」', hp: 140, time: 34, fire: C.spiral2 },
      { name: '熊爪「大扫除」', hp: 150, time: 36, fire: C.sweep },
      { name: '「Kimo熊的礼物」', hp: 160, time: 40, fire: C.finale },
    ] }),
  },
];

export interface RunResult { won: boolean; gifts: number; peak: number; }
export type ReactKind = 'hit' | 'bomb' | 'dodge' | 'kill' | 'graze' | 'boss' | 'phase' | 'win' | 'lose' | 'heal' | 'gift' | 'skill' | 'event' | 'warp';
export interface StreamHooks { react?(k: ReactKind): void; layer?(l: 0 | 1): void; heat?(viewers: number): void; view?(): void; }

export class StreamRun {
  private root: HTMLDivElement; private fx: HTMLCanvasElement; private ctx: CanvasRenderingContext2D;
  private hud: Record<string, HTMLDivElement> = {};
  private tip!: HTMLDivElement;
  private raf = 0; private last = 0; private alive = true; paused = false;
  private keys = new Set<string>();
  // 玩家
  px = W / 2; py = H - 70;
  hp = 3; maxHp = 3; shield = 0; private bombs = 2; inv = 0;
  private fireT = 0;
  private skills: (SkillId | null)[] = [null, null]; private skillCd = [0, 0]; private cdMul = 1;
  shieldT = 0; slowT = 0; catT = 0; catX = W / 2; beamT = 0;
  warpCd = 0; warpMax = 8; private warpDur = 2.6; private warpGift = false;
  private dmg = 1; private shots = 1; private side = 0; private grazeR = 26; private grazeMul = 1; private iTime = 1.2; private speed = 270; private magnetR = 60;
  private homing = false; private pierce = 0;
  // 世界
  bullets: Bullet[] = []; myShots: Shot[] = []; foes: Foe[] = []; picks: Pick[] = []; puffs: Puff[] = []; eBeams: EBeam[] = [];
  beams: { x: number; y: number; a: number; t: number; w: number; life: number }[] = []; private laserLv = 1; private laserT = 1.2;
  stage = 0; seg = -1;                           // seg：0 小兵 1 精英 2 小兵 3 Boss
  private segT = 0; private spawnT = 0; private between = true;
  boss: Boss | null = null;
  event: EventId | null = null; private wind = 0; private smoke: { x: number; y: number; r: number; vx: number }[] = [];
  viewers = 7; private peak = 7; gifts = 0; kills = 0; private diff = 1; private slowmo = 0;
  combo = 0; private comboT = 0;
  time = 0; private magnetBoost = 0;
  aimAngle = FWD; focus = false;
  private ended = false;

  constructor(private host: HTMLElement, private meta: Meta, private onEnd: (r: RunResult) => void, private hooks: StreamHooks = {}) {
    ensureStyles();
    this.diff = 1 + Math.min(0.8, meta.wins * 0.15);
    const g = meta.gear;
    this.dmg = 1 + g.mic * 0.18; this.grazeR = 26 + g.light * 8; this.iTime = 1.2 + g.phones * 0.35; this.speed = 270 + g.chair * 25;
    this.maxHp = this.hp = 3 + g.heart;
    this.root = div(host, 'position:absolute;inset:0;z-index:40;font-family:system-ui,sans-serif;user-select:none;pointer-events:none;animation:vfade .4s');
    this.fx = document.createElement('canvas'); this.fx.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'; this.root.appendChild(this.fx);
    this.ctx = this.fx.getContext('2d')!;
    this.buildHud();
    this.bind();
    this.resize();
    this.last = performance.now();
    if (!meta.tut) this.startTutorial(); else this.offerPerks(true);
    const loop = () => { if (!this.alive) return; this.raf = requestAnimationFrame(loop); const now = performance.now(); const dt = Math.min(0.033, (now - this.last) / 1000); this.last = now; if (!this.paused) this.step(dt); };
    loop();
    (window as any).__run = this;
  }

  // ---------------- HUD ----------------
  private buildHud() {
    const r = this.root;
    this.hud.top = div(r, 'position:absolute;left:16px;top:12px;display:flex;align-items:center;gap:10px;z-index:3');
    this.hud.wave = div(r, 'position:absolute;left:50%;top:12px;transform:translateX(-50%);display:flex;align-items:center;gap:6px;z-index:3;color:#fff;font:800 13px system-ui;text-shadow:0 1px 4px #000');
    this.hud.boss = div(r, 'position:absolute;left:50%;top:34px;transform:translateX(-50%);width:min(66vw,520px);display:none;flex-direction:column;gap:4px;z-index:3');
    this.hud.bottom = div(r, 'position:absolute;left:16px;bottom:14px;display:flex;align-items:flex-end;gap:12px;z-index:3');
    this.hud.event = div(r, 'position:absolute;right:18px;top:60px;z-index:3');
    this.hud.combo = div(r, 'position:absolute;right:22px;top:50%;transform:translateY(-50%);z-index:3;color:#fff;font:900 34px system-ui;text-shadow:0 3px 10px rgba(0,0,0,.5);text-align:right');
    this.hud.banner = div(r, 'position:absolute;inset:0;z-index:6;display:none;pointer-events:none');
    this.tip = div(r, TIP_CSS);
    const ex = div(r, 'position:absolute;right:14px;top:12px;width:36px;height:36px;border-radius:50%;background:rgba(0,0,0,.35);display:grid;place-items:center;cursor:pointer;z-index:5;pointer-events:auto',
      '<svg viewBox="0 0 20 20" width="16" height="16"><path d="M4 4l12 12M16 4L4 16" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/></svg>');
    ex.addEventListener('click', () => this.finish(false));
  }
  private renderHud() {
    const heart = (on: boolean) => `<svg viewBox="0 0 24 24" width="22" height="22"><path d="M12 21C3 15 2 9 6 6c3-2 5 0 6 2 1-2 3-4 6-2 4 3 3 9-6 15z" fill="${on ? '#ff5a7a' : 'rgba(255,255,255,.2)'}" stroke="#fff" stroke-width="1.4"/></svg>`;
    this.hud.top.innerHTML = `<div style="display:flex;align-items:center;gap:8px;background:rgba(0,0,0,.45);padding:5px 12px;border-radius:999px;color:#fff;font-weight:800;font-size:17px"><span style="width:11px;height:11px;border-radius:50%;background:#ff4d5e;animation:vpulse 1s infinite"></span><img src="${iconURL('eye', 'none')}" style="width:20px;filter:invert(1)"/>${Math.round(this.viewers)}</div>`
      + `<div style="display:flex;gap:1px">${Array.from({ length: this.maxHp }, (_, i) => heart(i < this.hp)).join('')}${this.shield ? `<img src="${iconURL('shield', 'none')}" style="width:20px"/>`.repeat(this.shield) : ''}</div>`
      + `<div style="display:flex;align-items:center;gap:4px;background:rgba(0,0,0,.35);padding:4px 10px;border-radius:999px;color:#ffd25a;font:800 15px system-ui"><img src="${iconURL('paw', 'none')}" style="width:20px"/>${this.gifts}</div>`;
    const dots = [0, 1, 2, 3].map(i => `<span style="width:${i === 3 ? 22 : i === 1 ? 16 : 12}px;height:8px;border-radius:4px;background:${i < this.seg ? '#ffd25a' : i === this.seg ? '#fff' : 'rgba(255,255,255,.25)'}"></span>`).join('');
    this.hud.wave.innerHTML = `<span style="margin-right:6px">${STAGES[this.stage].name}</span>${dots}`;
    const slot = (key: string, icon: IconKind | null, cd: number, max: number, accent = '#fffaf0', label = '') =>
      `<div style="display:flex;flex-direction:column;align-items:center;gap:3px"><div style="position:relative;width:52px;height:52px;border-radius:14px;background:${icon ? accent : 'rgba(255,255,255,.15)'};display:grid;place-items:center;box-shadow:0 2px 8px rgba(0,0,0,.3)">${icon ? `<img src="${iconURL(icon, 'none')}" style="width:36px;opacity:${cd > 0 ? .35 : 1}"/>` : ''}${icon && cd > 0 ? `<div style="position:absolute;inset:0;border-radius:14px;background:conic-gradient(rgba(20,14,30,.55) ${cd / max * 360}deg,transparent 0)"></div>` : ''}<div style="position:absolute;left:-6px;top:-8px">${keycap(key, 22)}</div></div><span style="color:#fff;font:700 11px system-ui;text-shadow:0 1px 3px #000">${label}</span></div>`;
    this.hud.bottom.innerHTML = `<div style="display:flex;flex-direction:column;align-items:center;gap:3px"><div style="display:flex;align-items:center;gap:4px;background:rgba(0,0,0,.35);padding:6px 10px;border-radius:12px">${keycap('␣', 30)}${`<img src="${iconURL('mic', 'none')}" style="width:22px;filter:invert(1)"/>`.repeat(this.bombs)}</div><span style="color:#fff;font:700 11px system-ui;text-shadow:0 1px 3px #000">开麦</span></div>`
      + slot('Q', 'window', this.warpCd, this.warpMax, '#e8e4ff', '次元转移')
      + slot('J', this.skills[0] ? SKILL[this.skills[0]].icon : null, this.skillCd[0], this.skills[0] ? SKILL[this.skills[0]].cd * this.cdMul : 1, '#fffaf0', this.skills[0] ? SKILL[this.skills[0]].name : '')
      + slot('K', this.skills[1] ? SKILL[this.skills[1]].icon : null, this.skillCd[1], this.skills[1] ? SKILL[this.skills[1]].cd * this.cdMul : 1, '#fffaf0', this.skills[1] ? SKILL[this.skills[1]].name : '');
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
  /** 横幅：关卡开始 / 符卡宣言（东方风格：斜着滑进来） */
  private banner(main: string, sub = '', spell = false) {
    const el = this.hud.banner;
    el.style.display = 'block';
    el.innerHTML = spell
      ? `<div style="position:absolute;right:-10px;top:34%;transform:skewX(-12deg);background:linear-gradient(90deg,transparent,rgba(160,40,90,.85) 18%);padding:10px 40px 10px 80px;animation:bslide 1.8s forwards"><div style="transform:skewX(12deg);color:#fff;font:900 26px 'Klee One',system-ui;text-shadow:0 2px 6px #000">${main}</div><div style="transform:skewX(12deg);color:#ffd9e6;font:700 13px system-ui;text-align:right">${sub}</div></div>`
      : `<div style="position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);text-align:center;animation:cpop .5s"><div style="color:#fff;font:900 46px 'Klee One',system-ui;text-shadow:0 4px 0 #ff6b9a,0 8px 20px rgba(0,0,0,.5)">${main}</div><div style="color:#fff;font:700 16px system-ui;margin-top:8px;text-shadow:0 2px 6px #000">${sub}</div></div>`;
    if (!document.getElementById('bslidestyle')) { const st = document.createElement('style'); st.id = 'bslidestyle'; st.textContent = '@keyframes bslide{0%{transform:translateX(100%) skewX(-12deg);opacity:0}15%{transform:translateX(0) skewX(-12deg);opacity:1}80%{opacity:1}100%{transform:translateX(-20%) skewX(-12deg);opacity:0}}'; document.head.appendChild(st); }
    clearTimeout((el as any)._t); (el as any)._t = setTimeout(() => { el.style.display = 'none'; }, spell ? 1800 : 1600);
  }

  // ---------------- 输入 ----------------
  private bind() {
    const kd = (e: KeyboardEvent) => {
      if (this.ended) return;
      this.keys.add(e.code);
      if (['Tab', 'Space', 'KeyQ', 'KeyJ', 'KeyK', 'KeyX', 'Escape', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
      e.stopPropagation();
      if (this.paused) return;
      if (e.code === 'KeyQ' || e.code === 'KeyC') this.warp();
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

  // ---------------- 弹幕工具（符卡里用） ----------------
  shoot(x: number, y: number, ang: number, sp: number, o: Partial<Bullet> = {}): Bullet {
    const kind = o.kind ?? 'dot';
    const b: Bullet = { x, y, ang, sp: sp * Math.sqrt(this.diff), acc: 0, spin: 0, minSp: 0, maxSp: 600, r: kind === 'big' ? 12 : kind === 'star' ? 8 : 7, w: 0, h: 0, kind, color: '#ff4f86', grazed: false, t: 0, ghost: 0, reaim: 0, split: 0, ...o };
    if (kind === 'bar') { b.w = rand(46, 72); b.h = 12; b.color = o.color ?? pick(BAR_COLORS); }
    this.bullets.push(b); return b;
  }
  ring(x: number, y: number, n: number, off: number, sp: number, kind: Bullet['kind'] = 'dot', color = '#ff4f86') { for (let i = 0; i < n; i++) this.shoot(x, y, off + i / n * Math.PI * 2, sp, { kind, color }); }
  bars(x: number, y: number, ang: number, sp: number) { this.shoot(x, y, ang, sp, { kind: 'bar' }); }
  beam(x: number, y: number, a: number, warn: number, dur: number, w: number, spin = 0, follow = false) { this.eBeams.push({ x, y, a, t: 0, warn, dur, w, spin, follow }); }
  aimFrom(x: number, y: number) { return Math.atan2(this.py - y, this.px - x); }
  bossAlive(b: Boss) { return !this.ended && this.boss === b; }
  summon(x: number) { if (this.foes.length < 5) { this.addFoe('basic', x - 110, -20); this.addFoe('basic', x + 110, -20); } }
  dropGifts(x: number, n: number) { for (let i = 0; i < n; i++) this.picks.push({ x: x + rand(-30, 30), y: -10, vx: rand(-30, 30), vy: rand(40, 90), kind: 'gift' }); }
  slamAt(tx: number, ty: number) {
    this.puffs.push({ x: tx, y: ty, t: 0, color: '#ff4f86', r: 50 });
    setTimeout(() => { if (this.ended) return; this.ring(tx, ty, 18, Math.random(), 120); this.puffs.push({ x: tx, y: ty, t: 0, color: '#ffffff', r: 90 }); synthNoise(0.25, 0.08, 300); }, 700);
  }

  // ---------------- 次元转移 / 开麦 / 技能 ----------------
  private warp() {
    if (this.ended) return;
    if (this.warpCd > 0 || !this.bullets.length) { synthTone(220, 0.08, 'square', 0.03); return; }
    this.warpCd = this.warpMax;
    const close = this.bullets.some(b => b.ghost <= 0 && this.distTo(b) < 26);
    let n = 0;
    this.bullets = this.bullets.filter(b => {
      if (this.warpGift && (n++ % 2 === 0)) { this.picks.push({ x: b.x, y: b.y, vx: 0, vy: -30, kind: 'gift' }); return false; }
      b.ghost = this.warpDur + rand(0, 0.4); return true;
    });
    this.hooks.layer?.(1); this.hooks.react?.('warp'); setTimeout(() => this.hooks.layer?.(0), 380);
    synthTone(300, 0.25, 'sine', 0.06, 900); synthNoise(0.25, 0.06, 2400, 0.5, 0, 'highpass');
    this.puffs.push({ x: this.px, y: this.py, t: 0, color: '#ffffff', r: 500 });
    if (close) { this.hooks.react?.('dodge'); this.slowmo = 0.4; this.addViewers(25 + this.viewers * 0.03); }
    if (this.tut) this.tut.warped = true;
  }
  private bomb() {
    if (this.bombs <= 0 || this.ended) return;
    this.bombs--; this.hooks.react?.('bomb'); if (this.tut) this.tut.bombed = true;
    for (const b of this.bullets) this.picks.push({ x: b.x, y: b.y, vx: 0, vy: -40, kind: 'heart' });
    this.bullets = []; this.eBeams = [];
    for (const f of this.foes) { f.hp -= 12; f.hitT = 0.2; }
    if (this.boss) this.damageBoss(14);
    this.inv = Math.max(this.inv, 1.5);
    this.puffs.push({ x: this.px, y: this.py, t: 0, color: '#ffffff', r: 600 });
    try { const a = new Audio(voiceUrl(pick(VOICES))); a.volume = 0.7; a.play().catch(() => {}); } catch { /* 无声 */ }
  }
  private useSkill(k: number) {
    const s = this.skills[k]; if (!s || this.skillCd[k] > 0 || this.ended) return;
    this.skillCd[k] = SKILL[s].cd * this.cdMul; this.hooks.react?.('skill');
    synthTone(780, 0.15, 'triangle', 0.06); synthTone(1170, 0.2, 'triangle', 0.05, undefined, 0.08);
    if (s === 'shield') this.shieldT = 2;
    if (s === 'slow') this.slowT = 3;
    if (s === 'rally') { for (const p of this.picks) { p.vx = (this.px - p.x) * 3; p.vy = (this.py - p.y) * 3; } this.magnetBoost = 1.2; }
    if (s === 'cat') this.catT = 8;
    if (s === 'missile') for (let i = 0; i < 16; i++) { const a = FWD + (i / 15 - 0.5) * 2.6; this.myShots.push({ x: this.px, y: this.py, vx: Math.cos(a) * 380, vy: Math.sin(a) * 380, dmg: 2.5 * this.dmg, homing: true, pierce: 0 }); }
    if (s === 'beam') this.beamT = 3;
    if (s === 'reflect') {
      this.bullets = this.bullets.filter(b => {
        if (b.ghost <= 0 && Math.hypot(b.x - this.px, b.y - this.py) < 150) { this.myShots.push({ x: b.x, y: b.y, vx: 0, vy: -520, dmg: 2 * this.dmg, homing: true, pierce: 0 }); return false; }
        return true;
      });
      this.puffs.push({ x: this.px, y: this.py, t: 0, color: '#ff8fb0', r: 150 });
    }
  }

  // ---------------- 教学（第一次开播时，边打边教） ----------------
  private tut: { i: number; t: number; moved: number; lx: number; ly: number; bombed: boolean; warped: boolean; el: HTMLDivElement; skip: HTMLDivElement } | null = null;
  private static TUT = [
    { keys: ['W', 'A', 'S', 'D'], text: '移动豆沙船。星星会一直往前打。' },
    { keys: ['W', 'A', 'S', 'D'], text: '移到捣乱的 Kimo熊 下面，把它们打下去。激光会自己隔一会儿打一次。' },
    { keys: ['Q'], text: '弹幕压过来了：按 Q（或右键）次元转移，把它们全送去漫画次元。过几秒它们会回来，趁这时候走开。' },
    { keys: ['␣'], text: '弹幕太多就开麦：空格清屏，次数有限。' },
    { keys: ['Shift', 'V'], text: '按住 Shift 慢速走、看清判定点；V 切到第一人称驾驶舱。准备开播！' },
  ];
  private startTutorial() {
    const el = div(this.root, 'position:absolute;left:50%;top:70px;transform:translateX(-50%);display:flex;align-items:center;gap:12px;background:rgba(251,247,239,.95);color:#4a3b33;padding:10px 18px;border-radius:14px;font:16px/1.5 "Klee One","KaiTi",serif;box-shadow:0 6px 20px rgba(0,0,0,.35);z-index:8;max-width:min(80vw,640px)');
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
    if (t.i === 1) for (const x of [0.25, 0.5, 0.75]) { const f = this.addFoe('basic', W * x, -30); f.ty = 130; f.hp = f.max = 4; f.cd = 99; }
    if (t.i === 2) for (let i = 0; i < 36; i++) this.shoot(rand(40, W - 40), rand(-160, 120), Math.PI / 2, 55, { color: pick(BAR_COLORS) });
    if (t.i === 3) { this.bombs = Math.max(this.bombs, 1); for (let i = 0; i < 40; i++) this.shoot(rand(40, W - 40), rand(-200, 60), Math.PI / 2, 45); }
  }
  private tutStep(dt: number) {
    const t = this.tut!; t.t += dt;
    t.moved += Math.hypot(this.px - t.lx, this.py - t.ly); t.lx = this.px; t.ly = this.py;
    const done = [() => t.moved > 260, () => !this.foes.length, () => t.warped && t.t > 2.5, () => t.bombed, () => t.t > 5][t.i];
    if (done?.() && t.t > 0.8) this.tutNext();
  }
  private endTutorial() {
    if (!this.tut) return;
    this.tut.el.remove(); this.tut.skip.remove(); this.tut = null;
    this.meta.tut = true; saveMeta(this.meta);
    this.foes = []; this.bullets = []; this.bombs = 2; this.warpCd = 0;
    this.offerPerks(true);
  }

  // ---------------- 激光（往前打） ----------------
  private onLine(x0: number, y0: number, a: number, w: number, x: number, y: number, r: number) {
    const dx = x - x0, dy = y - y0, ca = Math.cos(a), sa = Math.sin(a), t = dx * ca + dy * sa;
    return t > 0 && Math.abs(-dx * sa + dy * ca) < w / 2 + r;
  }
  private fireLaser(w = 10 + this.laserLv * 4, dmgMul = 1, life = 0.35) {
    const a = FWD, dmg = 3 * this.dmg * (1 + this.laserLv * 0.3) * dmgMul;
    for (const f of this.foes) if (this.onLine(this.px, this.py, a, w, f.x, f.y, f.r)) { f.hp -= dmg; f.hitT = 0.12; this.addViewers(1); }
    if (this.boss && this.onLine(this.px, this.py, a, w, this.boss.x, this.boss.y, this.bossR())) this.damageBoss(dmg * 1.3);
    if (this.laserLv > 1 || dmgMul < 1) this.bullets = this.bullets.filter(b => !(b.ghost <= 0 && this.onLine(this.px, this.py, a, w, b.x, b.y, (b.r || b.h / 2) + 2)));
    this.beams.push({ x: this.px, y: this.py, a, t: 0, w, life });
    if (life > 0.2) { synthTone(1800, 0.18, 'sawtooth', 0.03, 600); synthNoise(0.15, 0.03, 4000, 0.5, 0, 'highpass'); }
  }

  // ---------------- 关卡流程 ----------------
  private addFoe(type: FoeType, x = rand(80, W - 80), y = -30): Foe {
    const d = this.diff * (1 + this.stage * 0.25);
    const f: Foe = { x, y, vx: 0, vy: 0, r: 22, hp: FOE_HP[type] * d, max: FOE_HP[type] * d, type, cd: rand(0.8, 1.6), t: 0,
      fan: Math.floor(Math.random() * KIMO_FANS.length), state: 0, tx: x, ty: rand(80, 230), hitT: 0 };
    if (type === 'flood') { f.x = Math.random() < 0.5 ? -40 : W + 40; f.y = rand(50, 90); f.vx = f.x < 0 ? 110 : -110; f.ty = f.y; }
    if (type === 'sniper') f.ty = rand(50, 90);
    if (type === 'gift') { f.vx = pick([-1, 1]) * 120; f.ty = rand(120, 260); }
    this.foes.push(f); return f;
  }
  private nextSeg() {
    this.seg++;
    if (this.seg > 3) { this.stage++; this.seg = 0; }
    if (this.stage >= STAGES.length) { this.finish(true); return; }
    this.between = false; this.segT = 0; this.spawnT = 1.2;
    this.event = null; this.wind = 0; this.smoke = []; this.hud.event.innerHTML = '';
    const st = STAGES[this.stage];
    if (this.seg === 0) { this.banner(st.name, ['今天也来捣乱了', '天快亮了', '本熊登场'][this.stage]); this.hooks.react?.('event'); }
    if ((this.seg === 0 || this.seg === 2) && Math.random() < 0.7) setTimeout(() => { if (!this.ended && !this.between) this.startEvent(pick(['wifi', 'pot', 'alarm', 'window', 'orange', 'parcel'] as EventId[])); }, 4000);
    if (this.seg === 1 || this.seg === 3) this.spawnBoss(this.seg === 1 ? st.elite() : st.boss());
    this.renderHud();
  }
  private spawnBoss(def: BossDef) {
    const b: Boss = { def, x: W / 2, y: -140, tx: W / 2, ty: def.elite ? 130 : 120, hp: 1, max: 1, ci: 0, timer: def.cards[0].time, t: 0, cd: 1.6, ang: 0, ang2: 0, sub: 0, slam: 0, hitT: 0, moveT: 0, entering: true };
    b.max = b.hp = def.cards[0].hp * this.diff * (1 + this.stage * 0.2);
    this.boss = b;
    if (!def.elite) { this.hooks.react?.('boss'); synthTone(110, 0.8, 'sawtooth', 0.05, 330); synthTone(165, 0.8, 'sawtooth', 0.04, 440, 0.2); }
    else synthTone(220, 0.4, 'sawtooth', 0.04, 440);
  }
  bossR() { return this.boss ? (this.boss.def.kimo ? 62 : this.boss.def.elite ? 38 : 48) : 0; }
  private startEvent(e: EventId) {
    this.event = e; this.hooks.react?.('event');
    this.hud.event.innerHTML = `<img src="${iconURL(EVENT_ICON[e], '#ff6b6b')}" style="width:54px;animation:vshake .4s infinite"/>`;
    if (e === 'pot') for (let i = 0; i < 5; i++) this.smoke.push({ x: rand(0, W), y: rand(150, 520), r: rand(60, 110), vx: rand(-20, 20) });
    if (e === 'window') this.wind = pick([-1, 1]) * 70;
    if (e === 'orange') this.picks.push({ x: -20, y: rand(250, 500), vx: 70, vy: 0, kind: 'orange' });
    if (e === 'parcel') this.picks.push({ x: rand(60, W - 60), y: -30, vx: 0, vy: 60, kind: 'big' });
    synthTone(880, 0.12, 'square', 0.05); synthTone(660, 0.16, 'square', 0.05, undefined, 0.12);
  }
  private spawn(dt: number) {
    this.spawnT -= dt; if (this.spawnT > 0) return;
    const pool = STAGES[this.stage].waves[this.seg === 0 ? 0 : 1];
    const t = pick(pool); this.addFoe(t);
    if (t === 'basic' && Math.random() < 0.4) this.addFoe('basic');
    this.spawnT = (t === 'flood' ? 2.4 : t === 'dash' ? 0.8 : 1.0) / Math.sqrt(this.diff * (1 + this.stage * 0.2));
  }

  // ---------------- 主循环 ----------------
  step(dt: number) {
    if (this.ended) return;
    this.time += dt;
    if (this.slowmo > 0) { this.slowmo -= dt; dt *= 0.35; }
    const edt = this.slowT > 0 ? dt * 0.4 : dt;
    this.inv = Math.max(0, this.inv - dt); this.warpCd = Math.max(0, this.warpCd - dt);
    this.shieldT = Math.max(0, this.shieldT - dt); this.slowT = Math.max(0, this.slowT - dt); this.catT = Math.max(0, this.catT - dt); this.magnetBoost = Math.max(0, this.magnetBoost - dt);
    this.skillCd = this.skillCd.map(c => Math.max(0, c - dt));
    this.comboT -= dt; if (this.comboT <= 0) this.combo = 0;
    // 移动
    let mx = 0, my = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) mx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) mx += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) my -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) my += 1;
    const focus = this.focus = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const len = Math.hypot(mx, my) || 1, sp = this.speed * (focus ? 0.42 : 1);
    this.px += (mx / len * sp + this.wind) * dt; this.py += my / len * sp * dt;
    this.px = clamp(this.px, 16, W - 16); this.py = clamp(this.py, 60, H - 20);
    // 往前发射星星（Shift 时收拢）
    this.fireT -= dt;
    if (this.fireT <= 0) {
      this.fireT = 0.1;
      const gap = focus ? 7 : 12;
      for (let i = 0; i < this.shots; i++) this.myShots.push({ x: this.px + (i - (this.shots - 1) / 2) * gap, y: this.py - 14, vx: 0, vy: -660, dmg: this.dmg, homing: this.homing, pierce: this.pierce });
      for (let i = 1; i <= this.side; i++) for (const s of [-1, 1]) { const a = FWD + s * (focus ? 0.08 : 0.2) * i; this.myShots.push({ x: this.px, y: this.py, vx: Math.cos(a) * 620, vy: Math.sin(a) * 620, dmg: this.dmg * 0.7, homing: this.homing, pierce: this.pierce }); }
      if (this.catT > 0) { const tg = this.nearestFoe(); const a2 = tg ? Math.atan2(tg.y - (this.py - 30), tg.x - this.catX) : FWD; this.myShots.push({ x: this.catX, y: this.py - 30, vx: Math.cos(a2) * 560, vy: Math.sin(a2) * 560, dmg: this.dmg * 0.8, homing: true, pierce: 0 }); }
    }
    this.laserT -= dt;
    if (this.laserT <= 0) { this.laserT = 2.4 / Math.pow(this.laserLv, 0.6); this.fireLaser(); }
    if (this.beamT > 0) { this.beamT -= dt; if (Math.floor(this.time * 12) !== Math.floor((this.time - dt) * 12)) this.fireLaser(46, 0.35, 0.12); }
    for (const b of this.beams) b.t += dt;
    this.beams = this.beams.filter(b => b.t < b.life);
    this.catX += (this.px + 46 - this.catX) * Math.min(1, dt * 6);
    // 关卡推进
    if (this.tut) this.tutStep(dt);
    else if (!this.between) {
      this.segT += dt;
      if (this.seg === 0 || this.seg === 2) {
        const len = this.seg === 0 ? 20 : 22;
        if (this.segT < len) this.spawn(dt);
        else if (!this.foes.length) this.segDone();
      } else if (this.boss) this.bossStep(edt);
    }
    if (this.event) for (const s of this.smoke) { s.x += s.vx * dt; if (s.x < -s.r) s.x = W + s.r; if (s.x > W + s.r) s.x = -s.r; }
    const evSpeed = this.event === 'alarm' ? 1.15 : 1;
    // Kimo熊们
    for (const f of this.foes) this.foeStep(f, edt * evSpeed);
    this.foes = this.foes.filter(f => {
      if (f.hp <= 0) { this.killFoe(f); return false; }
      return f.y < H + 80 && f.y > -200 && f.x > -120 && f.x < W + 120;
    });
    // 星星
    for (const s of this.myShots) {
      if (s.homing) { const tg = this.nearestFoe(s.x, s.y); if (tg) { const a = Math.atan2(tg.y - s.y, tg.x - s.x), sp2 = Math.hypot(s.vx, s.vy), cur = Math.atan2(s.vy, s.vx); let da = a - cur; da = Math.atan2(Math.sin(da), Math.cos(da)); const na = cur + clamp(da, -4 * dt, 4 * dt); s.vx = Math.cos(na) * sp2; s.vy = Math.sin(na) * sp2; } }
      s.x += s.vx * dt; s.y += s.vy * dt;
    }
    const bR = this.bossR();
    this.myShots = this.myShots.filter(s => {
      if (s.y < -30 || s.y > H + 30 || s.x < -30 || s.x > W + 30) return false;
      for (const f of this.foes) if (Math.hypot(s.x - f.x, s.y - f.y) < f.r + 4) { f.hp -= s.dmg; f.hitT = 0.1; this.addViewers(0.5); if (s.pierce-- > 0) { s.y -= 30; continue; } return false; }
      if (this.boss && !this.boss.entering && Math.hypot(s.x - this.boss.x, s.y - this.boss.y) < bR) { this.damageBoss(s.dmg); return false; }
      return true;
    });
    // 弹幕
    for (const b of this.bullets) this.moveBullet(b, edt * evSpeed);
    this.bullets = this.bullets.filter(b => !b.dead && b.y > -100 && b.y < H + 80 && b.x > -100 && b.x < W + 100);
    const safe = !!this.tut || this.inv > 0 || this.shieldT > 0;
    for (const b of this.bullets) {
      if (b.ghost > 0) continue;
      const d = this.distTo(b);
      if (d < 4.5 && !safe) { this.hit(b); break; }
      if (!b.grazed && d < this.grazeR) { b.grazed = true; this.hooks.react?.('graze'); this.addViewers((3 + this.viewers * 0.004) * this.grazeMul); synthTone(1600, 0.03, 'square', 0.015); }
    }
    // 敌人的激光
    for (const e of this.eBeams) { e.t += edt; if (e.t > e.warn) e.a += e.spin * edt; if (e.follow && this.boss) { e.x = this.boss.x; e.y = this.boss.y; } }
    this.eBeams = this.eBeams.filter(e => e.t < e.warn + e.dur);
    if (!safe) for (const e of this.eBeams) if (e.t > e.warn && e.dur > 0 && this.onLine(e.x, e.y, e.a, e.w, this.px, this.py, 3)) { this.hit(null); break; }
    // 礼物
    const mR = this.magnetR * (this.magnetBoost > 0 ? 8 : 1);
    for (const p of this.picks) {
      const dx = this.px - p.x, dy = this.py - p.y, dd = Math.hypot(dx, dy) || 1;
      if (dd < mR || this.between) { p.vx += dx / dd * 900 * dt; p.vy += dy / dd * 900 * dt; }
      else { p.vx *= 0.99; if (p.kind !== 'orange') p.vy = Math.min(p.vy + 60 * dt, 140); }
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
    this.picks = this.picks.filter(p => {
      if (Math.hypot(this.px - p.x, this.py - p.y) < 24) { this.collect(p); return false; }
      return p.y < H + 30 && p.x > -40 && p.x < W + 40;
    });
    for (const p of this.puffs) p.t += dt;
    this.puffs = this.puffs.filter(p => p.t < 0.6);
    for (const f of this.foes) f.hitT = Math.max(0, f.hitT - dt);
    this.peak = Math.max(this.peak, this.viewers);
    if (Math.floor(this.time * 8) !== Math.floor((this.time - dt) * 8)) { this.renderHud(); this.hooks.heat?.(this.viewers); }
    this.drawOverlay();
  }
  private moveBullet(b: Bullet, dt: number) {
    b.t += dt;
    if (b.ghost > 0) b.ghost = Math.max(0, b.ghost - dt);
    if (b.acc) { b.sp = clamp(b.sp + b.acc * dt, b.minSp, b.maxSp); }
    if (b.spin) b.ang += b.spin * dt;
    if (b.reaim && b.t >= b.reaim) { b.reaim = 0; b.ang = this.aimFrom(b.x, b.y); b.acc = 320; b.sp = Math.max(b.sp, 40); b.maxSp = 300 * Math.sqrt(this.diff); }
    if (b.split && b.t >= b.split) { b.split = 0; b.dead = true; for (let i = 0; i < 6; i++) this.shoot(b.x, b.y, i / 6 * Math.PI * 2 + b.t, 90, { color: b.color }); }
    b.x += Math.cos(b.ang) * b.sp * dt + (this.wind ? this.wind * 0.3 * dt : 0); b.y += Math.sin(b.ang) * b.sp * dt;
  }
  /** 小兵 Kimo熊 怎么动、怎么发弹幕 */
  private foeStep(f: Foe, dt: number) {
    f.t += dt; f.cd -= dt;
    const s = 150;
    const settle = () => { f.y += (f.ty - f.y) * Math.min(1, dt * 1.6); f.x += Math.sin(f.t * 0.8 + f.fan) * 30 * dt; };
    switch (f.type) {
      case 'basic': settle(); if (f.cd <= 0 && f.y > 30) { this.shoot(f.x, f.y + 10, this.aimFrom(f.x, f.y), s); f.cd = rand(1.1, 1.7); } break;
      case 'triple': settle(); if (f.cd <= 0 && f.y > 30) { const a = this.aimFrom(f.x, f.y); for (const o of [-0.25, 0, 0.25]) this.shoot(f.x, f.y + 10, a + o, s * 0.9, { color: '#ff9f1a' }); f.cd = rand(1.4, 2); } break;
      case 'ring': settle(); if (f.cd <= 0 && f.y > 30) { this.ring(f.x, f.y, 10, Math.random() * 6, s * 0.75, 'q', '#fff'); f.cd = rand(1.8, 2.4); } break;
      case 'flood':
        f.x += f.vx * dt;
        if (f.cd <= 0) { this.shoot(f.x, f.y + 20, Math.PI / 2, 120, { kind: 'bar' }); f.cd = 0.32; }
        if ((f.vx > 0 && f.x > W + 60) || (f.vx < 0 && f.x < -60)) f.y = -300;
        break;
      case 'dash':
        if (f.state === 0) { settle(); if (f.t > 1.1) { f.state = 1; f.t = 0; f.tx = this.px; f.ty = this.py; } }
        else if (f.state === 1) { f.x += Math.sin(f.t * 60) * 1.5; if (f.t > 0.6) { f.state = 2; const a = Math.atan2(f.ty - f.y, f.tx - f.x); f.vx = Math.cos(a) * 420; f.vy = Math.sin(a) * 420; synthNoise(0.15, 0.04, 900, 1); } }
        else { f.x += f.vx * dt; f.y += f.vy * dt; if (!this.tut && this.inv <= 0 && this.shieldT <= 0 && Math.hypot(f.x - this.px, f.y - this.py) < f.r + 6) { this.hit(null); f.hp = 0; } }
        break;
      case 'sniper':
        settle();
        if (f.state === 0 && f.cd <= 0 && f.y > 30) { f.state = 1; f.t = 0; const a = this.aimFrom(f.x, f.y); f.tx = a; this.beam(f.x, f.y, a, 0.9, 0, 3); }
        if (f.state === 1 && f.t > 0.9) { for (let i = 0; i < 6; i++) this.shoot(f.x + Math.cos(f.tx) * i * 16, f.y + Math.sin(f.tx) * i * 16, f.tx, 380, { kind: 'star', color: '#ffd25a' }); f.state = 0; f.cd = rand(2.2, 3); synthTone(1400, 0.08, 'square', 0.03); }
        break;
      case 'gift':
        f.y += (f.ty - f.y) * Math.min(1, dt * 2); f.x += f.vx * dt;
        if (f.x < 60 || f.x > W - 60) f.vx *= -1;
        if (f.hitT > 0.09 && Math.random() < 0.5) this.picks.push({ x: f.x, y: f.y, vx: rand(-60, 60), vy: -40, kind: 'gift' });
        if (f.t > 7) f.ty = -300;
        break;
    }
  }
  private distTo(b: Bullet) {
    if (b.kind === 'bar') { const dx = Math.max(0, Math.abs(this.px - b.x) - b.w / 2), dy = Math.max(0, Math.abs(this.py - b.y) - b.h / 2); return Math.hypot(dx, dy); }
    return Math.hypot(this.px - b.x, this.py - b.y) - b.r;
  }
  private nearestFoe(x = this.px, y = this.py): { x: number; y: number } | null {
    let best: { x: number; y: number } | null = this.boss && !this.boss.entering ? this.boss : null, bd = best ? Math.hypot(best.x - x, best.y - y) : 1e9;
    for (const f of this.foes) { const d = Math.hypot(f.x - x, f.y - y); if (d < bd) { bd = d; best = f; } }
    return best;
  }
  private killFoe(f: Foe) {
    this.hooks.react?.('kill'); this.kills++;
    this.combo++; this.comboT = 2.5;
    const mult = 1 + Math.floor(this.combo / 10);
    this.addViewers(8 + this.viewers * 0.01);
    const n = (f.type === 'gift' ? 6 : 2) * mult;
    for (let i = 0; i < n; i++) this.picks.push({ x: f.x + rand(-20, 20), y: f.y, vx: rand(-60, 60), vy: rand(-90, -30), kind: 'gift' });
    if (Math.random() < 0.04) this.picks.push({ x: f.x, y: f.y, vx: 0, vy: -40, kind: 'bomb' });
    if (f.type === 'dash') this.ring(f.x, f.y, 8, Math.random() * 6, 110, 'q', '#fff');
    this.puffs.push({ x: f.x, y: f.y, t: 0, color: '#ffffff', r: 40 });
    synthNoise(0.12, 0.06, 1800, 1); synthTone(660 + Math.min(this.combo, 20) * 20, 0.08, 'triangle', 0.04);
  }
  private hit(b: Bullet | null) {
    if (b) this.bullets.splice(this.bullets.indexOf(b), 1);
    if (this.shield > 0) { this.shield--; this.inv = 0.8; synthTone(500, 0.2, 'triangle', 0.08, 900); return; }
    this.hp--; this.inv = this.iTime; this.hooks.react?.('hit'); this.combo = 0;
    this.viewers = Math.max(7, this.viewers * 0.9);
    this.bullets = this.bullets.filter(o => Math.hypot(o.x - this.px, o.y - this.py) > 90);
    synthTone(300, 0.3, 'sine', 0.08, 120); synthNoise(0.2, 0.08, 400);
    if (this.hp <= 0) this.finish(false);
  }
  private collect(p: Pick) {
    if (p.kind === 'gift') { this.gifts += 1; this.addViewers(2); synthTone(1320, 0.05, 'sine', 0.03); }
    if (p.kind === 'heart') this.addViewers(1.5);
    if (p.kind === 'big') { this.hooks.react?.('gift'); this.gifts += 15; this.addViewers(60); [784, 988, 1318].forEach((f, i) => synthTone(f, 0.2, 'triangle', 0.06, undefined, i * 0.07)); }
    if (p.kind === 'orange') { this.hooks.react?.('heal'); this.hp = Math.min(this.maxHp + 1, this.hp + 1); synthTone(880, 0.2, 'triangle', 0.07); synthTone(1175, 0.25, 'triangle', 0.06, undefined, 0.1); }
    if (p.kind === 'bomb') { this.bombs = Math.min(5, this.bombs + 1); synthTone(990, 0.2, 'square', 0.05); }
  }
  private addViewers(n: number) { this.viewers += n; }

  // ---------------- 精英 / Boss ----------------
  private bossStep(dt: number) {
    const b = this.boss!; b.t += dt; b.hitT = Math.max(0, b.hitT - dt); b.slam = Math.max(0, b.slam - dt);
    if (b.entering) {
      b.y += (b.ty - b.y) * Math.min(1, dt * 1.5);
      if (Math.abs(b.y - b.ty) < 4) { b.entering = false; b.t = 0; this.declare(); }
      return;
    }
    // 走位：隔一会儿换个位置（东方的 Boss 那样左右飘）
    b.moveT -= dt;
    if (b.moveT <= 0) { b.tx = clamp(b.x + rand(-200, 200), 140, W - 140); b.ty = rand(100, 170); b.moveT = rand(2.2, 3.5); }
    b.x += (b.tx - b.x) * Math.min(1, dt * 1.6); b.y += (b.ty - b.y) * Math.min(1, dt * 1.6);
    b.timer -= dt;
    if (b.timer <= 0) { this.cardEnd(false); return; }
    b.cd -= dt;
    if (b.cd <= 0) { b.sub++; b.cd = b.def.cards[b.ci].fire(b, this); }
  }
  /** 符卡宣言 */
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
  /** 一张符卡结束（打穿 = 掉一堆礼物；超时 = 只是换下一张） */
  private cardEnd(broke: boolean) {
    const b = this.boss!;
    this.puffs.push({ x: b.x, y: b.y, t: 0, color: '#ffd25a', r: 180 });
    for (const x of this.bullets) this.picks.push({ x: x.x, y: x.y, vx: 0, vy: -30, kind: 'heart' });
    this.bullets = []; this.eBeams = [];
    if (broke) { this.gifts += b.def.elite ? 8 : 12; this.dropGiftsAt(b.x, b.y, b.def.elite ? 10 : 16); this.hooks.react?.('phase'); [523, 659, 784].forEach((f, i) => synthTone(f, 0.25, 'triangle', 0.07, undefined, i * 0.08)); }
    b.ci++;
    if (b.ci >= b.def.cards.length) { this.bossDown(); return; }
    const card = b.def.cards[b.ci];
    b.max = b.hp = card.hp * this.diff * (1 + this.stage * 0.2); b.timer = card.time; b.ang = 0; b.ang2 = 0;
    setTimeout(() => { if (this.boss === b) this.declare(); }, 700); b.cd = 99;
  }
  private dropGiftsAt(x: number, y: number, n: number) { for (let i = 0; i < n; i++) this.picks.push({ x: x + rand(-40, 40), y, vx: rand(-120, 120), vy: rand(-120, 20), kind: 'gift' }); }
  private bossDown() {
    const b = this.boss!; this.boss = null; this.eBeams = [];
    this.kills++;
    if (b.def.kimo) {
      // 熟客 Kimo熊 最后送了一个大礼物
      this.picks.push({ x: b.x, y: b.y, vx: 0, vy: 30, kind: 'big' }); this.gifts += 40; this.foes = [];
      setTimeout(() => this.finish(true), 2600); return;
    }
    if (!b.def.elite) { this.picks.push({ x: b.x, y: b.y, vx: 0, vy: 30, kind: 'big' }); this.picks.push({ x: b.x + 30, y: b.y, vx: 0, vy: 30, kind: 'orange' }); }
    this.segDone();
  }
  private segDone() {
    this.between = true; this.bullets = []; this.eBeams = []; this.event = null; this.hud.event.innerHTML = ''; this.wind = 0; this.smoke = [];
    // 打完精英和 Boss 三选一；小兵段直接接下一段
    if (this.seg === 1 || this.seg === 3) setTimeout(() => this.offerPerks(), 1200);
    else setTimeout(() => { if (!this.ended) this.nextSeg(); }, 900);
  }

  // ---------------- 三选一 ----------------
  private offerPerks(opening = false) {
    if (this.ended) return;
    this.paused = true;
    if (opening) {
      const pool = [...SKILL_PERKS], ch: PerkId[] = [];
      while (ch.length < 3) ch.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
      this.showChoices(ch, '挑一个起手技能'); return;
    }
    const pool: PerkId[] = ['dmg', 'dmg', 'double', 'spread', 'graze', 'iframe', 'orange', 'pillow', 'magnet', 'voice', 'swift', 'laser', 'laser', 'warpcd', 'warplong'];
    if (!this.homing) pool.push('homing'); if (this.pierce < 2) pool.push('pierce'); if (!this.warpGift) pool.push('warpgift');
    if (this.shots >= 3) pool.splice(pool.indexOf('double'), 1);
    if (this.skills.includes(null)) for (const k of SKILL_PERKS) if (!this.skills.includes(PERK[k].skill!)) pool.push(k, k);
    if (this.skills.some(s => s) && this.cdMul > 0.45) pool.push('sk_up');
    const n = 3 + this.meta.gear.laptop, choices: PerkId[] = [];
    while (choices.length < n && pool.length) { const p = pool.splice(Math.floor(Math.random() * pool.length), 1)[0]; if (!choices.includes(p)) choices.push(p); }
    this.showChoices(choices, '挑一个带走');
  }
  private showChoices(choices: PerkId[], title: string) {
    const ov = div(this.root, 'position:absolute;inset:0;z-index:10;pointer-events:auto;background:rgba(20,14,30,.6);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;animation:vfade .3s');
    div(ov, 'color:#fff;font:900 22px "Klee One",system-ui;text-shadow:0 2px 6px #000', title);
    const row = div(ov, 'display:flex;gap:16px;flex-wrap:wrap;justify-content:center;max-width:94vw');
    for (const c of choices) {
      const m = PERK[c];
      const isSkill = m.tag === 'skill' && !!m.skill;
      const card = div(row, `width:150px;min-height:200px;padding:14px 10px;box-sizing:border-box;border-radius:16px;background:#fffaf0;box-shadow:0 8px 24px rgba(0,0,0,.4);display:flex;flex-direction:column;align-items:center;gap:8px;cursor:pointer;transition:transform .12s;border:4px solid ${m.tag === 'skill' ? '#6fa6ee' : '#ffd25a'};animation:cin .3s;color:#4a3b33`,
        `<div style="font:700 11px system-ui;color:${m.tag === 'skill' ? '#3d6fc0' : '#b07a10'}">${isSkill ? '技能 ' + keycap(this.skills[0] ? 'K' : 'J', 18) : m.tag === 'skill' ? '技能' : '道具'}</div>
         <img src="${iconURL(m.icon, 'none')}" style="width:64px;height:64px"/>
         <div style="font:900 17px 'Klee One',system-ui">${m.name}</div>
         <div style="font:13px/1.45 'Klee One',system-ui;text-align:center;opacity:.85">${m.text}</div>`);
      card.addEventListener('mouseenter', () => { card.style.transform = 'translateY(-8px)'; synthTone(1200, 0.03, 'triangle', 0.02); });
      card.addEventListener('mouseleave', () => { card.style.transform = ''; });
      card.addEventListener('click', () => { ov.remove(); this.applyPerk(c); synthTone(988, 0.15, 'triangle', 0.06); this.paused = false; this.last = performance.now(); this.nextSeg(); });
    }
  }
  private applyPerk(p: PerkId) {
    switch (p) {
      case 'dmg': this.dmg *= 1.25; break;
      case 'double': this.shots++; break;
      case 'spread': this.side++; break;
      case 'graze': this.grazeR *= 1.4; this.grazeMul *= 1.5; break;
      case 'iframe': this.iTime += 0.5; break;
      case 'orange': this.hp = Math.min(this.maxHp + 1, this.hp + 1); break;
      case 'pillow': this.shield++; break;
      case 'magnet': this.magnetR *= 2; break;
      case 'voice': this.bombs++; break;
      case 'swift': this.speed *= 1.15; break;
      case 'laser': this.laserLv++; break;
      case 'homing': this.homing = true; break;
      case 'pierce': this.pierce++; break;
      case 'warpcd': this.warpMax *= 0.7; break;
      case 'warplong': this.warpDur += 1.5; break;
      case 'warpgift': this.warpGift = true; break;
      case 'sk_up': this.cdMul *= 0.75; break;
      default: { const s = PERK[p].skill!; const k = this.skills.indexOf(null); if (k >= 0) this.skills[k] = s; }
    }
    this.renderHud();
  }

  /** 叠在 3D 上面的：烟（挡视线）、慢动作的蓝色、网线松了的雪花 */
  private drawOverlay() {
    const c = this.ctx, w = this.fx.width / Math.min(2, devicePixelRatio || 1), h = this.fx.height / Math.min(2, devicePixelRatio || 1);
    c.clearRect(0, 0, w, h);
    if (this.slowT > 0 || this.slowmo > 0) { c.fillStyle = 'rgba(111,166,238,.14)'; c.fillRect(0, 0, w, h); }
    for (const s of this.smoke) { const x = s.x / W * w, y = s.y / H * h, r = s.r * 1.8; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(110,110,118,.9)'); g.addColorStop(1, 'rgba(110,110,118,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
    if (this.event === 'wifi' && Math.floor(this.time * 6) % 3 === 0) { c.fillStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < 6; i++) c.fillRect(0, Math.random() * h, w, 4 + Math.random() * 10); }
  }

  private finish(won: boolean) {
    if (this.ended) return;
    this.ended = true;
    this.root.querySelectorAll<HTMLDivElement>('div').forEach(d => { if (d.style.zIndex === '10') d.remove(); }); this.tip.style.display = 'none';
    this.hooks.react?.(won ? 'win' : 'lose'); this.hooks.layer?.(0);
    const m = this.meta;
    const stageReached = won ? 3 : this.stage + (this.seg >= 3 ? 0.75 : this.seg * 0.25);
    const score = Math.round(this.peak) + this.gifts * 5 + this.kills * 20 + (won ? 3000 : 0) + Math.floor(stageReached * 500);
    m.gifts += this.gifts; m.runs++; if (won) m.wins++; m.best = Math.max(m.best, Math.round(this.peak));
    const rank = pushRecord(m, { score, stage: this.stage + 1, won, peak: Math.round(this.peak), gifts: this.gifts, kills: this.kills, date: Date.now() });
    saveMeta(m);
    const res = div(this.root, 'position:absolute;inset:0;z-index:20;pointer-events:auto;display:grid;place-items:center;background:rgba(20,14,30,.6);animation:vfade .4s');
    const box = div(res, 'display:flex;flex-direction:column;align-items:center;gap:14px;animation:cpop .5s');
    div(box, 'color:#fff;font:900 34px "Klee One",system-ui;text-shadow:0 3px 0 #ff6b9a,0 6px 16px rgba(0,0,0,.5)', won ? '下播成功！' : '直播事故……');
    div(box, 'display:flex;align-items:center;gap:20px',
      `<div style="width:100px;height:100px;border-radius:50%;overflow:hidden;background:#fffaf0;box-shadow:0 0 0 5px #fff"><img src="${emoteUrl(won ? 'e113' : 'e069', true)}" style="width:100%;height:100%;object-fit:cover"/></div>`
      + `<div style="width:84px;height:84px">${kimoSvg(won ? 'sad' : 'happy')}</div>`);
    div(box, 'display:grid;grid-template-columns:auto auto;gap:4px 18px;color:#fff;font:700 16px system-ui;text-shadow:0 2px 6px rgba(0,0,0,.5)',
      `<span>到达</span><span>${won ? '全部通关' : STAGES[this.stage].name}</span><span>观众峰值</span><span>${Math.round(this.peak)}</span><span>礼物</span><span style="color:#ffd25a">+${this.gifts}</span><span>打下的熊</span><span>${this.kills}</span><span>得分</span><span style="font-size:22px;color:#ffd25a">${score}</span>`);
    if (rank >= 0) div(box, 'color:#fff;background:#ff5a7a;padding:4px 14px;border-radius:999px;font:800 14px system-ui', rank === 0 ? '新纪录！排行榜第 1' : `进入排行榜第 ${rank + 1}`);
    const go = div(box, 'padding:10px 30px;border-radius:999px;background:#fffaf0;color:#4a3b33;font:800 17px "Klee One",system-ui;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.4);margin-top:6px', '回到标题');
    (won ? [523, 659, 784, 1046, 1318] : [440, 392, 330]).forEach((f, i) => synthTone(f, 0.3, 'triangle', 0.07, undefined, i * 0.1));
    go.addEventListener('click', () => { this.dispose(); this.onEnd({ won, gifts: this.gifts, peak: Math.round(this.peak) }); });
  }
  isOver() { return this.ended; }
  dispose() { this.alive = false; cancelAnimationFrame(this.raf); this.unbind(); this.root.remove(); }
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
      <tr style="opacity:.6;font-size:12px"><th>#</th><th style="text-align:right">得分</th><th>到达</th><th style="text-align:right">观众</th><th style="text-align:right">礼物</th><th style="text-align:right">打下</th><th>时间</th></tr>
      ${rows.map((r, i) => `<tr style="border-top:1px solid #eadfd0;${i === 0 ? 'font-weight:800;color:#c23a5a' : ''}"><td style="text-align:center;padding:5px">${i + 1}</td><td style="text-align:right">${r.score}</td><td style="text-align:center">${r.won ? '通关' : '第' + r.stage + '关'}</td><td style="text-align:right">${r.peak}</td><td style="text-align:right">${r.gifts}</td><td style="text-align:right">${r.kills}</td><td style="text-align:center;opacity:.6">${d(r.date)}</td></tr>`).join('')}
    </table>`);
  });
  btn('怎么玩', false, () => {
    const body = openPanel('怎么玩');
    const row = (keys: string[], text: string) => `<div style="display:flex;align-items:center;gap:12px;width:100%"><span style="display:flex;gap:4px;min-width:150px;justify-content:flex-end">${keys.map(k => keycap(k, 28)).join('')}</span><span>${text}</span></div>`;
    body.innerHTML = row(['W', 'A', 'S', 'D'], '移动豆沙船；星星一直往前打，激光隔一会儿自动打一次')
      + row(['Q', '右键'], '次元转移：弹幕全部送去漫画次元，几秒后才回来') + row(['␣'], '开麦：清屏，次数有限')
      + row(['J', 'K'], '技能（开播时挑一个，之后还能再拿）') + row(['Shift'], '慢速，星星收拢，显示判定点') + row(['V'], '切换第一人称驾驶舱')
      + '<div style="opacity:.8;text-align:center">一共三关：每关先打小兵，然后是精英熊，再一波小兵，最后是关底 Boss。<br>精英和 Boss 会宣言符卡放大招；打完它们可以三选一。第三关的 Boss 就是 Kimo熊 本熊。</div>';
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
