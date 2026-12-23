// ============================================================
// 厕所直播 · 弹幕对抗（肉鸽）
//
// 直播 = 和刷屏的熟客 Kimo熊 的弹幕对抗。评论就是子弹（「弹幕」本来就是这个意思）。
//   · 豆沙自动发射蓝色菱形星星，隔一会儿打一道激光；WASD / 方向键 移动，Shift 慢速（显示判定点）
//   · Q / 右键：次元切换。弹幕分「现实」（彩色）和「漫画」（黑白网点）两层，
//     只会被自己所在那层的弹幕砸到，也只能打到同一层的观众；
//     弹幕快砸到身上时切走 =「次元闪避」，时间会慢一下、热度大涨
//   · 空格：开麦（清屏，放一句豆沙的语音），次数有限
//   · J / K：两个技能槽（护盾、慢动作、拉票、猫耳应援、弹幕反弹……）
// 一场直播 = 3 段随机的弹幕 + Kimo熊（三段血）。每段结束三选一（道具 / 技能 / 技能升级）。
// 家里的状况变成随机事件：网线松了（画面卡顿）、锅冒烟（烟挡视线）、闹钟响（屏幕抖、弹幕变快）、
// 窗户进风（被吹着走）、小室送橘子（回一颗心）、门铃（大礼物）。
// 打完拿到的礼物在局外买设备（streamMeta.ts）。
//
// 全程不写字；三选一的卡片和设备，把鼠标停上去会出现一句说明（和查看物品一样）。
// ============================================================
import { emoteUrl, voiceUrl } from '../../core/fanAssets';
import { synthTone, synthNoise } from '../../core/audio';
import { iconURL, IconKind, keycap } from './icons';
import { ensureStyles } from './stream';
import { Meta, GEARS, saveMeta } from './streamMeta';

const W = 960, H = 600;                      // 逻辑画面大小（和摄像头画面一样是横的）
type Layer = 0 | 1;                          // 0 现实 / 1 漫画
interface Bullet { x: number; y: number; vx: number; vy: number; r: number; w: number; h: number; layer: Layer; kind: 'dot' | 'bar' | 'star' | 'q'; color: string; grazed: boolean; t: number; }
interface Shot { x: number; y: number; vx: number; vy: number; dmg: number; layer: Layer; }
interface Foe { x: number; y: number; vx: number; vy: number; w: number; hp: number; max: number; layer: Layer; cd: number; pattern: number; color: string; icon: number; }
interface Pick { x: number; y: number; vx: number; vy: number; kind: 'gift' | 'heart' | 'orange' | 'bomb' | 'big'; }
interface Puff { x: number; y: number; t: number; color: string; r: number; }

type PerkId = 'dmg' | 'double' | 'spread' | 'graze' | 'iframe' | 'orange' | 'pillow' | 'magnet' | 'voice' | 'swift' | 'ink' | 'color' | 'flicker' | 'laser'
  | 'sk_shield' | 'sk_slow' | 'sk_rally' | 'sk_cat' | 'sk_reflect' | 'sk_rift' | 'sk_flip' | 'sk_up';
type SkillId = 'shield' | 'slow' | 'rally' | 'cat' | 'reflect' | 'rift' | 'flip';
const SKILL: Record<SkillId, { icon: IconKind; cd: number; text: string }> = {
  shield: { icon: 'shield', cd: 12, text: '熊猫护盾：两秒内什么弹幕都砸不到你。' },
  slow: { icon: 'alarm', cd: 15, text: '熊猫闹钟：三秒内所有弹幕变慢。' },
  rally: { icon: 'magnet', cd: 13, text: '拉票：把画面里的礼物全吸过来。' },
  cat: { icon: 'cat', cd: 20, text: '小室应援：猫耳小助手陪你打八秒。' },
  reflect: { icon: 'heart', cd: 12, text: '反射：身边的弹幕全变成星星打回去。' },
  rift: { icon: 'spread', cd: 16, text: '次元裂缝：四秒内星星和激光同时打两个次元。' },
  flip: { icon: 'bolt', cd: 14, text: '次元翻转：画面里所有弹幕换到另一个次元去。' },
};
const PERK: Record<PerkId, { icon: IconKind; text: string; skill?: SkillId; tag: 'item' | 'skill' }> = {
  dmg: { icon: 'mic', tag: 'item', text: '麦克风增益：星星和激光伤害 +25%。' },
  double: { icon: 'double', tag: 'item', text: '双声道：多发一列星星。' },
  spread: { icon: 'spread', tag: 'item', text: '和声：两侧各多一发斜着的星星。' },
  graze: { icon: 'light', tag: 'item', text: '补光灯：擦弹范围更大，擦弹热度更多。' },
  iframe: { icon: 'phones', tag: 'item', text: '降噪耳机：被砸中后无敌更久。' },
  orange: { icon: 'orange', tag: 'item', text: '小室剥的橘子：回一颗心。' },
  pillow: { icon: 'panda', tag: 'item', text: '熊猫抱枕：挡下一次弹幕。' },
  magnet: { icon: 'magnet', tag: 'item', text: '人气：礼物离很远也会飞过来。' },
  voice: { icon: 'bang', tag: 'item', text: '多一次开麦。' },
  swift: { icon: 'chair', tag: 'item', text: '电竞椅：移动更快。' },
  ink: { icon: 'eye', tag: 'item', text: '网点纸：在漫画次元里伤害 +40%。' },
  color: { icon: 'light', tag: 'item', text: '彩色滤镜：在现实次元里伤害 +40%。' },
  laser: { icon: 'bolt', tag: 'item', text: '激光：激光打得更勤、更粗，还会烧掉路上的弹幕。' },
  flicker: { icon: 'play', tag: 'item', text: '次元残影：切换次元后一秒内无敌。' },
  sk_shield: { icon: 'shield', tag: 'skill', skill: 'shield', text: SKILL.shield.text },
  sk_slow: { icon: 'alarm', tag: 'skill', skill: 'slow', text: SKILL.slow.text },
  sk_rally: { icon: 'magnet', tag: 'skill', skill: 'rally', text: SKILL.rally.text },
  sk_cat: { icon: 'cat', tag: 'skill', skill: 'cat', text: SKILL.cat.text },
  sk_reflect: { icon: 'heart', tag: 'skill', skill: 'reflect', text: SKILL.reflect.text },
  sk_rift: { icon: 'spread', tag: 'skill', skill: 'rift', text: SKILL.rift.text },
  sk_flip: { icon: 'bolt', tag: 'skill', skill: 'flip', text: SKILL.flip.text },
  sk_up: { icon: 'phones', tag: 'skill', text: '技能冷却缩短 25%。' },
};
const SKILL_PERKS: PerkId[] = ['sk_shield', 'sk_slow', 'sk_rally', 'sk_cat', 'sk_reflect', 'sk_rift', 'sk_flip'];
type EventId = 'wifi' | 'pot' | 'alarm' | 'window' | 'orange' | 'parcel';
const EVENT_ICON: Record<EventId, IconKind> = { wifi: 'wifi', pot: 'pot', alarm: 'alarm', window: 'window', orange: 'orange', parcel: 'paw' };
const BAR_COLORS = ['#ff4f86', '#ff9f1a', '#3d8bff', '#22b573', '#a35cff'];
const VOICES = ['other_06.mp3', 'jiejie_02.mp3', 'other_09.mp3', 'baobao_02.mp3', 'mama_01.mp3', 'other_00.mp3'];
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const div = (p: HTMLElement, s: string, h = '') => { const d = document.createElement('div'); d.style.cssText = s; d.innerHTML = h; p.appendChild(d); return d; };

export interface RunResult { won: boolean; gifts: number; peak: number; }
/** 弹幕层告诉 3D 场景发生了什么，让摄像头里的豆沙做反应 */
export type ReactKind = 'hit' | 'bomb' | 'dodge' | 'kill' | 'graze' | 'boss' | 'phase' | 'win' | 'lose' | 'heal' | 'gift' | 'skill' | 'event';
export interface StreamHooks { react?(k: ReactKind): void; layer?(l: 0 | 1): void; heat?(viewers: number): void;
  /** 交给 3D 来画：弹幕层不画画面，只留 HUD；aim 把屏幕坐标换成平面坐标 */
  mode3d?: boolean; aim?(clientX: number, clientY: number): { x: number; y: number } | null; view?(): void; }

export class StreamRun {
  private root: HTMLDivElement; private cv: HTMLCanvasElement; private ctx: CanvasRenderingContext2D;
  private hud: Record<string, HTMLDivElement> = {};
  private tip!: HTMLDivElement;
  private raf = 0; private last = 0; private alive = true; private paused = false;
  private keys = new Set<string>();
  private scale = 1; private ox = 0; private oy = 0;
  // 玩家
  px = W / 2; py = H - 70; layer: Layer = 0;
  hp = 3; maxHp = 3; shield = 0; private bombs = 2; inv = 0; private switchCd = 0; private flick = 0;
  private fireT = 0;
  private skills: (SkillId | null)[] = [null, null]; private skillCd = [0, 0]; private cdMul = 1;
  shieldT = 0; private slowT = 0; private catT = 0; private catX = W / 2;
  // 数值（设备 + 道具）
  private dmg = 1; private shots = 1; private side = 0; private grazeR = 26; private grazeMul = 1; private iTime = 1.2; private speed = 260; private magnetR = 60;
  private inkMul = 1; private colorMul = 1; private flickerOn = false;
  // 世界
  bullets: Bullet[] = []; myShots: Shot[] = []; foes: Foe[] = []; picks: Pick[] = []; puffs: Puff[] = [];
  private waves: string[] = []; private wi = -1; private waveT = 0; private waveLen = 24; private spawnT = 0; private between = false;
  boss: { x: number; y: number; hp: number; max: number; bars: number; layer: Layer; t: number; cd: number; ang: number; swap: number } | null = null;
  private event: EventId | null = null; private eventT = 0; private shake = 0; private wind = 0; private smoke: { x: number; y: number; r: number; vx: number }[] = [];
  viewers = 7; private peak = 7; private gifts = 0; private diff = 1; private slowmo = 0;
  private time = 0;
  beams: { x: number; y: number; a: number; t: number; w: number; layer: Layer }[] = []; private laserLv = 1; private laserT = 1.2;
  aimAngle = -Math.PI / 2; focus = false; private aimPt: { x: number; y: number } | null = null; private mouse: { x: number; y: number } | null = null;
  private imgMe = new Image(); private imgCat = new Image();
  private ended = false;

  constructor(private host: HTMLElement, private meta: Meta, private onEnd: (r: RunResult) => void, private hooks: StreamHooks = {}) {
    ensureStyles();
    this.diff = 1 + Math.min(1.2, meta.runs * 0.12);
    const g = meta.gear;
    this.dmg = 1 + g.mic * 0.18; this.grazeR = 26 + g.light * 8; this.iTime = 1.2 + g.phones * 0.35; this.speed = 260 + g.chair * 25;
    this.maxHp = this.hp = 3 + g.heart;
    this.imgMe.src = emoteUrl('e071', true); this.imgCat.src = emoteUrl('e087', true);
    this.root = div(host, 'position:absolute;inset:0;z-index:40;font-family:system-ui,sans-serif;user-select:none;animation:vfade .4s');
    this.cv = document.createElement('canvas'); this.cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;transition:filter .15s'; this.root.appendChild(this.cv);
    if (hooks.mode3d) this.root.style.pointerEvents = 'none';
    this.ctx = this.cv.getContext('2d')!;
    this.buildHud();
    // 3 段随机弹幕 + Boss
    const pool = ['chat', 'flood', 'spam', 'gift', 'chat2', 'scroll'];
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    this.waves = [...pool.slice(0, 3), 'boss'];
    this.bind();
    this.resize();
    this.wi = -1;
    this.last = performance.now();
    if (!meta.tut) this.startTutorial(); else this.offerPerks(true);
    const loop = () => { if (!this.alive) return; this.raf = requestAnimationFrame(loop); const now = performance.now(); const dt = Math.min(0.033, (now - this.last) / 1000); this.last = now; if (!this.paused) this.step(dt); };
    loop();
    (window as any).__run = this;
  }

  // ---------------- HUD ----------------
  private buildHud() {
    const r = this.root;
    this.hud.top = div(r, 'position:absolute;left:16px;top:12px;display:flex;align-items:center;gap:10px;z-index:3;pointer-events:none');
    this.hud.wave = div(r, 'position:absolute;left:50%;top:14px;transform:translateX(-50%);display:flex;gap:6px;z-index:3;pointer-events:none');
    this.hud.boss = div(r, 'position:absolute;left:50%;top:40px;transform:translateX(-50%);width:min(60vw,420px);display:none;align-items:center;gap:8px;z-index:3;pointer-events:none');
    this.hud.bottom = div(r, 'position:absolute;left:16px;bottom:14px;display:flex;align-items:flex-end;gap:12px;z-index:3;pointer-events:none');
    this.hud.event = div(r, 'position:absolute;right:18px;top:60px;z-index:3;pointer-events:none');
    this.hud.layer = div(r, 'position:absolute;right:16px;bottom:14px;display:flex;align-items:center;gap:6px;z-index:3;pointer-events:none');
    this.tip = div(r, 'position:absolute;left:50%;bottom:22%;transform:translateX(-50%);background:#fbf7ef;color:#4a3b33;padding:8px 16px;border-radius:12px;font:15px/1.5 "Klee One","KaiTi",serif;box-shadow:0 6px 20px rgba(0,0,0,.35);display:none;white-space:nowrap;z-index:12;pointer-events:none');
    const ex = div(r, 'position:absolute;right:14px;top:12px;width:36px;height:36px;border-radius:50%;background:rgba(0,0,0,.35);display:grid;place-items:center;cursor:pointer;z-index:5;pointer-events:auto',
      '<svg viewBox="0 0 20 20" width="16" height="16"><path d="M4 4l12 12M16 4L4 16" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/></svg>');
    ex.addEventListener('click', () => this.finish(false));
  }
  private renderHud() {
    const heart = (on: boolean) => `<svg viewBox="0 0 24 24" width="22" height="22"><path d="M12 21C3 15 2 9 6 6c3-2 5 0 6 2 1-2 3-4 6-2 4 3 3 9-6 15z" fill="${on ? '#ff5a7a' : 'rgba(255,255,255,.2)'}" stroke="#fff" stroke-width="1.4"/></svg>`;
    this.hud.top.innerHTML = `<div style="display:flex;align-items:center;gap:8px;background:rgba(0,0,0,.45);padding:5px 12px;border-radius:999px;color:#fff;font-weight:800;font-size:17px"><span style="width:11px;height:11px;border-radius:50%;background:#ff4d5e;animation:vpulse 1s infinite"></span><img src="${iconURL('eye', 'none')}" style="width:20px;filter:invert(1)"/>${Math.round(this.viewers)}</div>`
      + `<div style="display:flex;gap:1px">${Array.from({ length: this.maxHp }, (_, i) => heart(i < this.hp)).join('')}${this.shield ? `<img src="${iconURL('shield', 'none')}" style="width:20px"/>`.repeat(this.shield) : ''}</div>`
      + `<div style="display:flex;align-items:center;gap:4px;background:rgba(0,0,0,.35);padding:4px 10px;border-radius:999px;color:#ffd25a;font:800 15px system-ui"><img src="${iconURL('paw', 'none')}" style="width:20px"/>${this.gifts}</div>`;
    this.hud.wave.innerHTML = this.waves.map((w, i) => `<span style="width:${w === 'boss' ? 26 : 16}px;height:8px;border-radius:4px;background:${i < this.wi ? '#ffd25a' : i === this.wi ? '#fff' : 'rgba(255,255,255,.25)'}"></span>`).join('');
    const slot = (k: number) => {
      const s = this.skills[k]; const cd = this.skillCd[k]; const max = s ? SKILL[s].cd * this.cdMul : 1;
      return `<div style="position:relative;width:52px;height:52px;border-radius:14px;background:${s ? '#fffaf0' : 'rgba(255,255,255,.15)'};display:grid;place-items:center;box-shadow:0 2px 8px rgba(0,0,0,.3)">${s ? `<img src="${iconURL(SKILL[s].icon, 'none')}" style="width:36px;opacity:${cd > 0 ? .35 : 1}"/>` : ''}${s && cd > 0 ? `<div style="position:absolute;inset:0;border-radius:14px;background:conic-gradient(rgba(20,14,30,.55) ${cd / max * 360}deg,transparent 0)"></div>` : ''}<div style="position:absolute;left:-6px;top:-8px">${keycap(k ? 'K' : 'J', 22)}</div></div>`;
    };
    this.hud.bottom.innerHTML = `<div style="display:flex;align-items:center;gap:4px;background:rgba(0,0,0,.35);padding:6px 10px;border-radius:12px">${keycap('␣', 30)}${`<img src="${iconURL('mic', 'none')}" style="width:22px;filter:invert(1)"/>`.repeat(this.bombs)}</div>` + slot(0) + slot(1);
    const lay = (l: Layer) => `<div style="width:40px;height:40px;border-radius:10px;${l === 0 ? 'background:linear-gradient(135deg,#ff8fb0,#6fa6ee)' : 'background:#fff;background-image:radial-gradient(#222 30%,transparent 31%);background-size:7px 7px'};box-shadow:0 0 0 ${this.layer === l ? 4 : 0}px #fff;opacity:${this.layer === l ? 1 : .45}"></div>`;
    this.hud.layer.innerHTML = keycap('Q', 26) + lay(0) + lay(1) + (this.switchCd > 0 ? '' : '');
    if (this.boss) {
      this.hud.boss.style.display = 'flex';
      this.hud.boss.innerHTML = `<div style="width:30px;height:30px">${kimoSvg()}</div><div style="flex:1;height:12px;border-radius:6px;background:rgba(255,255,255,.2);overflow:hidden"><div style="height:100%;width:${this.boss.hp / this.boss.max * 100}%;background:${this.boss.layer ? '#ddd' : '#ff6b8b'}"></div></div><div style="display:flex;gap:3px">${Array.from({ length: 3 }, (_, i) => `<span style="width:8px;height:8px;border-radius:50%;background:${i < this.boss!.bars ? '#ff6b8b' : 'rgba(255,255,255,.25)'}"></span>`).join('')}</div>`;
    } else this.hud.boss.style.display = 'none';
  }

  // ---------------- 输入 ----------------
  private bind() {
    const kd = (e: KeyboardEvent) => {
      if (this.ended) return;
      this.keys.add(e.code);
      if (['Tab', 'Space', 'KeyQ', 'KeyJ', 'KeyK', 'KeyX', 'Escape', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
      if (this.paused) return;
      if (e.code === 'KeyQ' || e.code === 'KeyC') this.switchLayer();
      if (e.code === 'Space' || e.code === 'KeyX') this.bomb();
      if (e.code === 'KeyJ' || e.code === 'Digit1') this.useSkill(0);
      if (e.code === 'KeyK' || e.code === 'Digit2') this.useSkill(1);
      if (e.code === 'Escape') this.finish(false);
      if (e.code === 'KeyV' || e.code === 'Tab') { e.preventDefault(); this.hooks.view?.(); }
      e.stopPropagation();
    };
    const ku = (e: KeyboardEvent) => { this.keys.delete(e.code); e.stopPropagation(); };
    let drag: { x: number; y: number } | null = null;
    const pd = (e: PointerEvent) => { if (e.button === 2) { this.switchLayer(); return; } if (this.hooks.mode3d) return; drag = { x: e.clientX, y: e.clientY }; };
    const pm = (e: PointerEvent) => { this.mouse = { x: e.clientX, y: e.clientY }; if (!drag) return; this.px += (e.clientX - drag.x) / this.scale; this.py += (e.clientY - drag.y) / this.scale; drag = { x: e.clientX, y: e.clientY }; };
    const pu = () => { drag = null; };
    window.addEventListener('keydown', kd, true); window.addEventListener('keyup', ku, true);
    const md = (e: MouseEvent) => { if (this.hooks.mode3d && e.button === 2 && !this.paused) this.switchLayer(); };
    const cm = (e: Event) => { if (this.hooks.mode3d) e.preventDefault(); };
    window.addEventListener('mousedown', md); window.addEventListener('contextmenu', cm);
    this.cv.addEventListener('pointerdown', pd); window.addEventListener('pointermove', pm); window.addEventListener('pointerup', pu);
    this.cv.addEventListener('contextmenu', e => e.preventDefault());
    const rs = () => this.resize(); window.addEventListener('resize', rs);
    this.unbind = () => { window.removeEventListener('keydown', kd, true); window.removeEventListener('keyup', ku, true); window.removeEventListener('pointermove', pm); window.removeEventListener('pointerup', pu); window.removeEventListener('resize', rs); window.removeEventListener('mousedown', md); window.removeEventListener('contextmenu', cm); };
  }
  private unbind = () => {};
  private resize() {
    const w = this.root.clientWidth || innerWidth, h = this.root.clientHeight || innerHeight, dpr = Math.min(2, devicePixelRatio || 1);
    this.cv.width = w * dpr; this.cv.height = h * dpr;
    this.scale = Math.min(w / W, h / H) * 0.98; this.ox = (w - W * this.scale) / 2; this.oy = (h - H * this.scale) / 2;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // ---------------- 次元 / 开麦 / 技能 ----------------
  private switchLayer() {
    if (this.switchCd > 0 || this.ended) return;
    // 次元闪避：旧次元里有弹幕已经贴脸
    const close = this.bullets.some(b => b.layer === this.layer && this.distTo(b) < 20);
    this.layer = (1 - this.layer) as Layer; this.switchCd = 0.45;
    this.hooks.layer?.(this.layer);
    if (this.flickerOn) this.flick = 1;
    synthTone(this.layer ? 300 : 900, 0.18, 'sine', 0.06, this.layer ? 900 : 300); synthNoise(0.15, 0.06, 2400, 0.5, 0, 'highpass');
    if (close) { this.hooks.react?.('dodge'); this.slowmo = 0.45; this.addViewers(25 + this.viewers * 0.03); this.puffs.push({ x: this.px, y: this.py, t: 0, color: '#ffd25a', r: 70 }); synthTone(1320, 0.2, 'triangle', 0.06); }
  }
  private bomb() {
    if (this.bombs <= 0 || this.ended) return;
    this.bombs--; this.hooks.react?.('bomb'); if (this.tut) this.tut.bombed = true;
    for (const b of this.bullets) { this.picks.push({ x: b.x, y: b.y, vx: 0, vy: -40, kind: 'heart' }); }
    this.bullets = [];
    for (const f of this.foes) f.hp -= 10;
    if (this.boss) this.damageBoss(12, true);
    this.inv = Math.max(this.inv, 1.5); this.shake = 0.4;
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
    if (s === 'rift') this.riftT = 4;
    if (s === 'flip') { for (const b of this.bullets) b.layer = (1 - b.layer) as Layer; this.puffs.push({ x: W / 2, y: H / 2, t: 0, color: '#ffffff', r: 400 }); synthNoise(0.3, 0.06, 1200, 0.6); }
    if (s === 'reflect') {
      this.bullets = this.bullets.filter(b => {
        if (Math.hypot(b.x - this.px, b.y - this.py) < 140) { this.myShots.push({ x: b.x, y: b.y, vx: 0, vy: -520, dmg: 2 * this.dmg, layer: this.layer }); return false; }
        return true;
      });
      this.puffs.push({ x: this.px, y: this.py, t: 0, color: '#ff8fb0', r: 140 });
    }
  }
  magnetBoost = 0; riftT = 0;
  // ---------------- 教学（第一次开播时，边打边教） ----------------
  private tut: { i: number; t: number; moved: number; lx: number; ly: number; bombed: boolean; el: HTMLDivElement; skip: HTMLDivElement } | null = null;
  private static TUT = [
    { keys: ['W', 'A', 'S', 'D'], text: '移动豆沙船。' },
    { keys: ['鼠标'], text: '鼠标指哪，蓝星星就往哪打；激光会自己隔一会儿打一次。把前面的评论打掉。' },
    { keys: ['Q'], text: '半透明的是另一个次元的弹幕：按 Q（或右键）切过去才打得到它，也只会被那边的弹幕砸到。' },
    { keys: ['␣'], text: '弹幕太多就开麦：空格清屏，次数有限。' },
    { keys: ['Shift', 'V'], text: '按住 Shift 慢速走、看清判定点；V 切到第一人称驾驶舱。准备开播。' },
  ];
  private startTutorial() {
    const el = div(this.root, 'position:absolute;left:50%;top:70px;transform:translateX(-50%);display:flex;align-items:center;gap:12px;background:rgba(251,247,239,.95);color:#4a3b33;padding:10px 18px;border-radius:14px;font:16px/1.5 "Klee One","KaiTi",serif;box-shadow:0 6px 20px rgba(0,0,0,.35);z-index:8;max-width:min(80vw,640px)');
    const skip = div(this.root, 'position:absolute;right:14px;top:56px;z-index:9;cursor:pointer;pointer-events:auto;opacity:.8', keycap('跳过', 30));
    skip.addEventListener('click', () => this.endTutorial());
    this.tut = { i: -1, t: 0, moved: 0, lx: this.px, ly: this.py, bombed: false, el, skip };
    this.wi = -1; this.between = true;
    this.tutNext();
  }
  private tutNext() {
    const t = this.tut!; t.i++; t.t = 0;
    if (t.i >= StreamRun.TUT.length) { this.endTutorial(); return; }
    const st = StreamRun.TUT[t.i];
    t.el.innerHTML = `<span style="display:flex;gap:4px;flex-shrink:0">${st.keys.map(k => keycap(k, 30)).join('')}</span><span>${st.text}</span>`;
    t.el.style.animation = 'none'; void t.el.offsetWidth; t.el.style.animation = 'cin .3s';
    synthTone(880, 0.1, 'triangle', 0.05);
    const foe = (x: number, y: number, layer: Layer) => this.foes.push({ x, y, vx: 0, vy: 0, w: 110, hp: 4, max: 4, layer, cd: 99, pattern: 0, color: pick(BAR_COLORS), icon: 0 });
    if (t.i === 1) { foe(W * 0.3, 140, 0); foe(W * 0.5, 110, 0); foe(W * 0.7, 140, 0); }
    if (t.i === 2) { foe(W * 0.5, 130, 1); for (let i = 0; i < 8; i++) this.bullets.push(this.dot(W * 0.5, 160, Math.PI / 2 + (i - 3.5) * 0.15, 70, 1)); }
    if (t.i === 3) { this.bombs = Math.max(this.bombs, 1); for (let i = 0; i < 40; i++) this.bullets.push(this.dot(rand(40, W - 40), rand(-200, 60), Math.PI / 2, 45, this.layer)); }
  }
  private tutStep(dt: number) {
    const t = this.tut!; t.t += dt;
    t.moved += Math.hypot(this.px - t.lx, this.py - t.ly); t.lx = this.px; t.ly = this.py;
    const done = [() => t.moved > 260, () => !this.foes.length, () => !this.foes.length, () => t.bombed, () => t.t > 5][t.i];
    if (done?.() && t.t > 0.8) this.tutNext();
  }
  private endTutorial() {
    if (!this.tut) return;
    this.tut.el.remove(); this.tut.skip.remove(); this.tut = null;
    this.meta.tut = true; saveMeta(this.meta);
    this.foes = []; this.bullets = []; this.bombs = 2; this.layer = 0; this.hooks.layer?.(0);
    this.offerPerks(true);
  }
  /** 激光：沿瞄准方向一道光，路上的观众、Kimo熊都吃伤害，同次元的弹幕被烧掉 */
  private fireLaser() {
    const a = this.aimAngle, ca = Math.cos(a), sa = Math.sin(a), w = 10 + this.laserLv * 4;
    const dmg = 3 * this.dmg * (this.layer ? this.inkMul : this.colorMul) * (1 + this.laserLv * 0.3);
    const onLine = (x: number, y: number, r: number) => { const dx = x - this.px, dy = y - this.py, t = dx * ca + dy * sa; return t > 0 && Math.abs(-dx * sa + dy * ca) < w / 2 + r; };
    const hitsLayer = (l: Layer) => l === this.layer || this.riftT > 0;
    for (const f of this.foes) if (hitsLayer(f.layer) && onLine(f.x, f.y, f.w / 3)) { f.hp -= dmg; this.addViewers(1); }
    if (this.boss && hitsLayer(this.boss.layer) && onLine(this.boss.x, this.boss.y, 40)) this.damageBoss(dmg * 1.5);
    if (this.laserLv > 1) this.bullets = this.bullets.filter(b => !(b.layer === this.layer && onLine(b.x, b.y, (b.r || b.h / 2) + 2)));
    this.beams.push({ x: this.px, y: this.py, a, t: 0, w, layer: this.layer });
    synthTone(1800, 0.18, 'sawtooth', 0.03, 600); synthNoise(0.15, 0.03, 4000, 0.5, 0, 'highpass');
  }

  // ---------------- 波次 ----------------
  private nextWave() {
    this.wi++; this.between = false; this.waveT = 0; this.spawnT = 0.5;
    const w = this.waves[this.wi];
    // 随机事件（礼物雨和 Boss 段不加）
    this.event = null; this.wind = 0; this.smoke = [];
    if (w !== 'gift' && Math.random() < 0.75) this.startEvent(pick(['wifi', 'pot', 'alarm', 'window', 'orange', 'parcel'] as EventId[]));
    if (w === 'boss') {
      this.boss = { x: W / 2, y: 100, hp: 1, max: 1, bars: 3, layer: 0, t: 0, cd: 1.2, ang: 0, swap: 0 };
      this.boss.max = this.boss.hp = Math.round(140 * this.diff); this.hooks.react?.('boss');
      synthTone(220, 0.5, 'sawtooth', 0.05, 440);
    }
  }
  private startEvent(e: EventId) {
    this.event = e; this.eventT = 0; this.hooks.react?.('event');
    this.hud.event.innerHTML = `<img src="${iconURL(EVENT_ICON[e], '#ff6b6b')}" style="width:54px;animation:vshake .4s infinite"/>`;
    if (e === 'pot') for (let i = 0; i < 5; i++) this.smoke.push({ x: rand(0, W), y: rand(150, 560), r: rand(60, 110), vx: rand(-20, 20) });
    if (e === 'window') this.wind = pick([-1, 1]) * 70;
    if (e === 'orange') this.picks.push({ x: -20, y: rand(200, 500), vx: 70, vy: 0, kind: 'orange' });
    if (e === 'parcel') this.picks.push({ x: rand(60, W - 60), y: -30, vx: 0, vy: 60, kind: 'big' });
    synthTone(880, 0.12, 'square', 0.05); synthTone(660, 0.16, 'square', 0.05, undefined, 0.12);
  }
  private spawn(dt: number) {
    const w = this.waves[this.wi], d = this.diff * (1 + this.wi * 0.12);
    this.spawnT -= dt; if (this.spawnT > 0) return;
    const L = (): Layer => (Math.random() < 0.35 + this.wi * 0.1 ? 1 : 0);
    const foe = (pattern: number, hp = 6) => this.foes.push({ x: rand(60, W - 60), y: -20, vx: rand(-30, 30), vy: rand(40, 70), w: rand(70, 130), hp: hp * d, max: hp * d, layer: L(), cd: rand(0.6, 1.4), pattern, color: pick(BAR_COLORS), icon: Math.floor(Math.random() * 4) });
    if (w === 'chat' || w === 'chat2') { foe(w === 'chat' ? 0 : 1); this.spawnT = 0.9 / d; }
    if (w === 'flood') {
      // 刷屏：一整排弹幕条压下来，中间留一个口子
      const gap = rand(60, W - 180), layer = L();
      for (let x = 20; x < W; x += 74) if (x < gap || x > gap + 130) this.bullets.push(this.bar(x + 30, -10, 0, 95 * d, layer));
      if (Math.random() < 0.5) foe(0, 5);
      this.spawnT = 1.55 / Math.sqrt(d);
    }
    if (w === 'spam') {
      // 复读机：一个点向四周喷一圈一样的「？」
      const cx = rand(80, W - 80), cy = rand(80, 260), n = 14, layer = L(), off = Math.random() * 6;
      for (let i = 0; i < n; i++) { const a = off + i / n * Math.PI * 2; this.bullets.push({ x: cx, y: cy, vx: Math.cos(a) * 110 * d, vy: Math.sin(a) * 110 * d, r: 9, w: 0, h: 0, layer, kind: 'q', color: '#fff', grazed: false, t: 0 }); }
      if (Math.random() < 0.4) foe(2, 5);
      this.spawnT = 1.25 / Math.sqrt(d);
    }
    if (w === 'scroll') {
      // 横着飘过去的弹幕（就像真的直播间），偶尔整齐一排
      const layer = L(), y = rand(70, H - 160);
      if (Math.random() < 0.25) for (let i = 0; i < 5; i++) this.bullets.push(this.bar(W + 40 + i * 90, y, -200 * d, 0, layer));
      else this.bullets.push(this.bar(W + 40, y, -rand(150, 260) * d, 0, layer));
      if (Math.random() < 0.2) foe(0, 5);
      this.spawnT = 0.28 / Math.sqrt(d);
    }
    if (w === 'gift') {
      // 礼物雨（喘口气）
      for (let i = 0; i < 3; i++) this.picks.push({ x: rand(20, W - 20), y: -20, vx: 0, vy: rand(60, 110), kind: Math.random() < 0.06 ? 'orange' : 'gift' });
      if (Math.random() < 0.5) this.bullets.push(this.bar(rand(40, W - 40), -10, rand(-20, 20), 120, L()));
      this.spawnT = 0.35;
    }
  }
  private bar(x: number, y: number, vx: number, vy: number, layer: Layer): Bullet {
    return { x, y, vx, vy, r: 0, w: rand(46, 72), h: 12, layer, kind: 'bar', color: pick(BAR_COLORS), grazed: false, t: 0 };
  }
  private dot(x: number, y: number, a: number, sp: number, layer: Layer, kind: Bullet['kind'] = 'dot', color = '#ff4f86'): Bullet {
    return { x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: kind === 'star' ? 8 : 7, w: 0, h: 0, layer, kind, color, grazed: false, t: 0 };
  }
  private aim(x: number, y: number) { return Math.atan2(this.py - y, this.px - x); }

  // ---------------- 主循环 ----------------
  step(dt: number) {
    if (this.ended) return;
    this.time += dt;
    if (this.slowmo > 0) { this.slowmo -= dt; dt *= 0.35; }
    const bdt = this.slowT > 0 ? dt * 0.4 : dt;     // 弹幕用的时间（慢动作技能）
    // 计时
    this.inv = Math.max(0, this.inv - dt); this.switchCd = Math.max(0, this.switchCd - dt); this.flick = Math.max(0, this.flick - dt);
    this.shieldT = Math.max(0, this.shieldT - dt); this.slowT = Math.max(0, this.slowT - dt); this.catT = Math.max(0, this.catT - dt); this.magnetBoost = Math.max(0, this.magnetBoost - dt); this.riftT = Math.max(0, this.riftT - dt);
    this.skillCd = this.skillCd.map(c => Math.max(0, c - dt)); this.shake = Math.max(0, this.shake - dt);
    // 移动
    let mx = 0, my = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) mx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) mx += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) my -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) my += 1;
    const focus = this.focus = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const len = Math.hypot(mx, my) || 1, sp = this.speed * (focus ? 0.42 : 1);
    this.px += (mx / len * sp + this.wind) * dt; this.py += my / len * sp * dt;
    this.px = Math.max(14, Math.min(W - 14, this.px)); this.py = Math.max(50, Math.min(H - 20, this.py));
    // 瞄准：鼠标指到哪打到哪（双摇杆）；没动过鼠标就往前打
    if (this.mouse && this.hooks.aim) { const p = this.hooks.aim(this.mouse.x, this.mouse.y); if (p) this.aimPt = p; }
    else if (this.mouse) this.aimPt = { x: (this.mouse.x - this.ox) / this.scale, y: (this.mouse.y - this.oy) / this.scale };
    if (this.aimPt && Math.hypot(this.aimPt.x - this.px, this.aimPt.y - this.py) > 20) this.aimAngle = Math.atan2(this.aimPt.y - this.py, this.aimPt.x - this.px);
    // 发射星星 + 激光
    this.fireT -= dt;
    if (this.fireT <= 0) {
      this.fireT = 0.11;
      const mul = this.dmg * (this.layer ? this.inkMul : this.colorMul);
      const a = this.aimAngle, ca = Math.cos(a), sa = Math.sin(a);
      for (let i = 0; i < this.shots; i++) { const o = (i - (this.shots - 1) / 2) * 12; this.myShots.push({ x: this.px - sa * o + ca * 14, y: this.py + ca * o + sa * 14, vx: ca * 620, vy: sa * 620, dmg: mul, layer: this.layer }); }
      for (let i = 1; i <= this.side; i++) for (const s of [-1, 1]) { const b = a + s * 0.22 * i; this.myShots.push({ x: this.px, y: this.py, vx: Math.cos(b) * 590, vy: Math.sin(b) * 590, dmg: mul * 0.7, layer: this.layer }); }
      if (this.catT > 0) { const tgt = this.nearestFoe(); const a = tgt ? Math.atan2(tgt.y - (this.py - 30), tgt.x - this.catX) : -Math.PI / 2; this.myShots.push({ x: this.catX, y: this.py - 30, vx: Math.cos(a) * 560, vy: Math.sin(a) * 560, dmg: mul * 0.8, layer: this.layer }); }
    }
    this.laserT -= dt;
    if (this.laserT <= 0) { this.laserT = 2.4 / Math.pow(this.laserLv, 0.6); this.fireLaser(); }
    for (const b of this.beams) b.t += dt;
    this.beams = this.beams.filter(b => b.t < 0.35);
    this.catX += (this.px + 46 - this.catX) * Math.min(1, dt * 6);
    // 波次推进
    if (this.tut) this.tutStep(dt);
    else if (!this.between) {
      this.waveT += dt;
      if (this.waves[this.wi] !== 'boss') { if (this.waveT < this.waveLen) this.spawn(dt); else if (!this.foes.length) this.endWave(); }
      else this.bossStep(bdt);
    }
    // 事件
    if (this.event) {
      this.eventT += dt;
      if (this.event === 'alarm') this.shake = Math.max(this.shake, 0.05);
      for (const s of this.smoke) { s.x += s.vx * dt; if (s.x < -s.r) s.x = W + s.r; if (s.x > W + s.r) s.x = -s.r; }
    }
    const evSpeed = this.event === 'alarm' ? 1.15 : 1;
    // 观众（彩色弹幕条）
    for (const f of this.foes) {
      f.x += f.vx * bdt; f.y += f.vy * bdt;
      if (f.x < 40 || f.x > W - 40) f.vx *= -1;
      if (f.y > 120 && f.vy > 0) f.vy *= 0.97;
      f.cd -= bdt;
      if (f.cd <= 0 && f.y > 20) {
        const a = this.aim(f.x, f.y), s = 150 * this.diff * evSpeed;
        if (f.pattern === 0) this.bullets.push(this.dot(f.x, f.y + 8, a, s, f.layer));
        else if (f.pattern === 1) for (const o of [-0.25, 0, 0.25]) this.bullets.push(this.dot(f.x, f.y + 8, a + o, s * 0.9, f.layer));
        else for (let i = 0; i < 6; i++) this.bullets.push(this.dot(f.x, f.y, i / 6 * Math.PI * 2 + this.time, s * 0.8, f.layer, 'q', '#fff'));
        f.cd = rand(1.1, 1.9) / Math.sqrt(this.diff);
      }
    }
    this.foes = this.foes.filter(f => f.y < H + 40 && f.hp > 0 || (f.hp <= 0 && this.killFoe(f)));
    // 我的星星
    for (const s of this.myShots) { s.x += s.vx * dt; s.y += s.vy * dt; }
    this.myShots = this.myShots.filter(s => {
      if (s.y < -20 || s.y > H + 20 || s.x < -20 || s.x > W + 20) return false;
      for (const f of this.foes) if ((f.layer === s.layer || this.riftT > 0) && Math.abs(s.x - f.x) < f.w / 2 && Math.abs(s.y - f.y) < 14) { f.hp -= s.dmg; this.addViewers(0.6); return false; }
      if (this.boss && (this.boss.layer === s.layer || this.riftT > 0) && Math.hypot(s.x - this.boss.x, s.y - this.boss.y) < 46) { this.damageBoss(s.dmg); return false; }
      return true;
    });
    // 弹幕
    for (const b of this.bullets) { b.x += b.vx * bdt * evSpeed; b.y += b.vy * bdt * evSpeed; b.t += bdt; if (this.wind) b.x += this.wind * 0.3 * bdt; }
    this.bullets = this.bullets.filter(b => b.y > -60 && b.y < H + 60 && b.x > -80 && b.x < W + 80);
    for (const b of this.bullets) {
      if (b.layer !== this.layer) continue;
      const d = this.distTo(b);
      if (d < 4.5 && !this.tut && this.inv <= 0 && this.shieldT <= 0 && this.flick <= 0) { this.hit(b); break; }
      if (!b.grazed && d < this.grazeR) { b.grazed = true; this.hooks.react?.('graze'); this.addViewers((3 + this.viewers * 0.004) * this.grazeMul); synthTone(1600, 0.03, 'square', 0.015); this.puffs.push({ x: this.px, y: this.py, t: 0.5, color: '#fff6c8', r: 10 }); }
    }
    // 礼物
    const mR = this.magnetR * (this.magnetBoost > 0 ? 8 : 1);
    for (const p of this.picks) {
      const dx = this.px - p.x, dy = this.py - p.y, dd = Math.hypot(dx, dy);
      if (dd < mR) { p.vx += dx / dd * 900 * dt; p.vy += dy / dd * 900 * dt; }
      else { p.vx *= 0.99; if (p.kind !== 'orange') p.vy = Math.min(p.vy + 60 * dt, 140); }
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
    this.picks = this.picks.filter(p => {
      if (Math.hypot(this.px - p.x, this.py - p.y) < 22) { this.collect(p); return false; }
      return p.y < H + 30 && p.x > -40 && p.x < W + 40;
    });
    for (const p of this.puffs) p.t += dt;
    this.puffs = this.puffs.filter(p => p.t < 0.6);
    this.peak = Math.max(this.peak, this.viewers);
    if (Math.floor(this.time * 8) !== Math.floor((this.time - dt) * 8)) { this.renderHud(); this.hooks.heat?.(this.viewers); }
    // 网线松了：画面隔几帧才刷新
    if (this.event === 'wifi' && Math.floor(this.time * 30) % 3) { this.lagFrame = true; return; }
    this.lagFrame = false;
    if (this.hooks.mode3d) this.drawOverlay(); else this.draw();
  }
  private distTo(b: Bullet) {
    if (b.kind === 'bar') { const dx = Math.max(0, Math.abs(this.px - b.x) - b.w / 2), dy = Math.max(0, Math.abs(this.py - b.y) - b.h / 2); return Math.hypot(dx, dy); }
    return Math.hypot(this.px - b.x, this.py - b.y) - b.r;
  }
  private nearestFoe() { let best: { x: number; y: number } | null = this.boss && this.boss.layer === this.layer ? this.boss : null, bd = 1e9; for (const f of this.foes) { if (f.layer !== this.layer) continue; const d = Math.hypot(f.x - this.px, f.y - this.py); if (d < bd) { bd = d; best = f; } } return best; }
  private killFoe(f: Foe) {
    this.hooks.react?.('kill');
    this.addViewers(10 + this.viewers * 0.01);
    for (let i = 0; i < 2; i++) this.picks.push({ x: f.x + rand(-20, 20), y: f.y, vx: rand(-40, 40), vy: -60, kind: 'gift' });
    if (Math.random() < 0.05) this.picks.push({ x: f.x, y: f.y, vx: 0, vy: -40, kind: 'bomb' });
    this.puffs.push({ x: f.x, y: f.y, t: 0, color: f.color, r: 40 });
    synthNoise(0.12, 0.06, 1800, 1); synthTone(660, 0.08, 'triangle', 0.04);
    return false;
  }
  private hit(b: Bullet) {
    this.bullets.splice(this.bullets.indexOf(b), 1);
    if (this.shield > 0) { this.shield--; this.inv = 0.8; synthTone(500, 0.2, 'triangle', 0.08, 900); return; }
    this.hp--; this.inv = this.iTime; this.shake = 0.35; this.hooks.react?.('hit');
    this.viewers = Math.max(7, this.viewers * 0.9);
    this.bullets = this.bullets.filter(o => Math.hypot(o.x - this.px, o.y - this.py) > 80);
    synthTone(300, 0.3, 'sine', 0.08, 120); synthNoise(0.2, 0.08, 400);
    if (this.hp <= 0) this.finish(false);
  }
  private collect(p: Pick) {
    if (p.kind === 'gift') { this.gifts += 1; this.addViewers(2); synthTone(1320, 0.05, 'sine', 0.03); }
    if (p.kind === 'heart') { this.addViewers(1.5); }
    if (p.kind === 'big') { this.hooks.react?.('gift'); this.gifts += 15; this.addViewers(60); [784, 988, 1318].forEach((f, i) => synthTone(f, 0.2, 'triangle', 0.06, undefined, i * 0.07)); }
    if (p.kind === 'orange') { this.hooks.react?.('heal'); this.hp = Math.min(this.maxHp + 1, this.hp + 1); synthTone(880, 0.2, 'triangle', 0.07); synthTone(1175, 0.25, 'triangle', 0.06, undefined, 0.1); }
    if (p.kind === 'bomb') { this.bombs = Math.min(5, this.bombs + 1); synthTone(990, 0.2, 'square', 0.05); }
  }
  private addViewers(n: number) { this.viewers += n; }

  // ---------------- Kimo熊 ----------------
  private bossStep(dt: number) {
    const b = this.boss!; b.t += dt; b.cd -= dt;
    b.x = W / 2 + Math.sin(b.t * 0.7) * 300; b.y = 100 + Math.sin(b.t * 1.3) * 18;
    const phase = 3 - b.bars, d = this.diff;
    // 第三段：每 4 秒换一次次元
    if (phase === 2) { b.swap -= dt; if (b.swap <= 0) { b.swap = 4; b.layer = (1 - b.layer) as Layer; this.puffs.push({ x: b.x, y: b.y, t: 0, color: '#ffffff', r: 90 }); } }
    if (b.cd > 0) return;
    if (phase === 0) {
      // 扇形瞄准 + 几条评论
      const a = this.aim(b.x, b.y);
      for (let i = -2; i <= 2; i++) this.bullets.push(this.dot(b.x, b.y + 30, a + i * 0.18, 170 * d, 0, 'dot', '#ff4f86'));
      if (Math.random() < 0.5) this.bullets.push(this.bar(rand(40, W - 40), -10, 0, 120 * d, 0));
      b.cd = 0.85 / Math.sqrt(d);
    } else if (phase === 1) {
      // 漫画次元的双螺旋
      b.ang += 0.32;
      for (const o of [0, Math.PI]) this.bullets.push(this.dot(b.x, b.y, b.ang + o, 140 * d, 1, 'star', '#222'));
      if (Math.random() < 0.15) for (let i = -1; i <= 1; i++) this.bullets.push(this.dot(b.x, b.y, this.aim(b.x, b.y) + i * 0.25, 190 * d, 0));
      b.cd = 0.09 / Math.sqrt(d);
    } else {
      // 混合：两层交替的爆发 + 刷屏
      const n = 18, off = Math.random() * 6;
      for (let i = 0; i < n; i++) this.bullets.push(this.dot(b.x, b.y, off + i / n * Math.PI * 2, 130 * d, (i % 2) as Layer, i % 2 ? 'star' : 'dot', i % 2 ? '#222' : '#ff4f86'));
      if (Math.random() < 0.4) { const gap = rand(60, W - 140), layer = (Math.random() < 0.5 ? 0 : 1) as Layer; for (let x = 20; x < W; x += 74) if (x < gap || x > gap + 120) this.bullets.push(this.bar(x + 30, -10, 0, 100 * d, layer)); }
      b.cd = 0.75 / Math.sqrt(d);
    }
  }
  private damageBoss(n: number, force = false) {
    const b = this.boss!; if (!force && this.inv > 0 && false) return;
    b.hp -= n; this.addViewers(0.4);
    if (b.hp <= 0) {
      b.bars--; this.hooks.react?.('phase'); this.puffs.push({ x: b.x, y: b.y, t: 0, color: '#ffd25a', r: 160 });
      this.bullets = []; this.gifts += 10;
      for (let i = 0; i < 12; i++) this.picks.push({ x: b.x + rand(-40, 40), y: b.y, vx: rand(-120, 120), vy: rand(-120, 20), kind: 'gift' });
      [523, 659, 784].forEach((f, i) => synthTone(f, 0.25, 'triangle', 0.07, undefined, i * 0.08));
      if (b.bars <= 0) { this.bossDown(); return; }
      b.hp = b.max = Math.round(b.max * 1.1); b.cd = 1.2; b.layer = b.bars === 2 ? 1 : 0;
    }
  }
  private bossDown() {
    // 熟客 Kimo熊 最后送了一个大礼物
    const b = this.boss!; this.boss = null;
    this.picks.push({ x: b.x, y: b.y, vx: 0, vy: 30, kind: 'big' });
    this.gifts += 40;
    this.foes = [];
    setTimeout(() => this.finish(true), 2200);
  }
  private endWave() {
    this.between = true; this.bullets = []; this.gifts += 10; this.event = null; this.hud.event.innerHTML = ''; this.wind = 0; this.smoke = [];
    for (const p of this.picks) { p.vx = (this.px - p.x) * 2; p.vy = (this.py - p.y) * 2; }
    setTimeout(() => this.offerPerks(), 700);
  }

  // ---------------- 三选一 ----------------
  private offerPerks(opening = false) {
    if (this.ended) return;
    this.paused = true;
    if (opening) {
      // 开播前先挑一个起手技能
      const pool = [...SKILL_PERKS], ch: PerkId[] = [];
      while (ch.length < 3) ch.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
      this.showChoices(ch); return;
    }
    const pool: PerkId[] = ['dmg', 'double', 'spread', 'graze', 'iframe', 'orange', 'pillow', 'magnet', 'voice', 'swift', 'ink', 'color', 'laser', 'laser'];
    if (!this.flickerOn) pool.push('flicker');
    if (this.shots >= 3) pool.splice(pool.indexOf('double'), 1);
    const freeSlot = this.skills.includes(null);
    if (freeSlot) for (const k of SKILL_PERKS) if (!this.skills.includes(PERK[k].skill!)) pool.push(k, k);
    if (this.skills.some(s => s) && this.cdMul > 0.45) pool.push('sk_up');
    const n = 3 + this.meta.gear.laptop;
    const choices: PerkId[] = [];
    while (choices.length < n && pool.length) { const p = pool.splice(Math.floor(Math.random() * pool.length), 1)[0]; if (!choices.includes(p)) choices.push(p); }
    this.showChoices(choices);
  }
  private showChoices(choices: PerkId[]) {
    const ov = div(this.root, 'position:absolute;inset:0;z-index:10;pointer-events:auto;background:rgba(20,14,30,.55);display:grid;place-items:center;animation:vfade .3s');
    const row = div(ov, 'display:flex;gap:18px;flex-wrap:wrap;justify-content:center');
    for (const c of choices) {
      const meta = PERK[c];
      const card = div(row, `width:120px;height:160px;border-radius:16px;background:#fffaf0;box-shadow:0 8px 24px rgba(0,0,0,.4);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;cursor:pointer;transition:transform .12s;border:4px solid ${meta.tag === 'skill' ? '#6fa6ee' : '#ffd25a'};animation:cin .3s`,
        `<img src="${iconURL(meta.icon, 'none')}" style="width:72px;height:72px"/><div style="display:flex;gap:4px">${meta.tag === 'skill' ? keycap(this.skills[0] ? 'K' : 'J', 22) : ''}</div>`);
      card.addEventListener('mouseenter', () => { card.style.transform = 'translateY(-8px)'; this.tip.textContent = meta.text; this.tip.style.display = ''; });
      card.addEventListener('mouseleave', () => { card.style.transform = ''; this.tip.style.display = 'none'; });
      card.addEventListener('click', () => { this.tip.style.display = 'none'; ov.remove(); this.applyPerk(c); synthTone(988, 0.15, 'triangle', 0.06); this.paused = false; this.last = performance.now(); this.nextWave(); });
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
      case 'ink': this.inkMul *= 1.4; break;
      case 'color': this.colorMul *= 1.4; break;
      case 'flicker': this.flickerOn = true; break;
      case 'laser': this.laserLv++; break;
      case 'sk_up': this.cdMul *= 0.75; break;
      default: { const s = PERK[p].skill!; const k = this.skills.indexOf(null); if (k >= 0) this.skills[k] = s; }
    }
    this.renderHud();
  }

  lagFrame = false;
  /** 3D 模式：只画烟（挡视线）和慢动作的蓝色 */
  private drawOverlay() {
    const c = this.ctx, w = this.cv.width / Math.min(2, devicePixelRatio || 1), h = this.cv.height / Math.min(2, devicePixelRatio || 1);
    c.clearRect(0, 0, w, h);
    if (this.slowT > 0 || this.slowmo > 0) { c.fillStyle = 'rgba(111,166,238,.14)'; c.fillRect(0, 0, w, h); }
    for (const s of this.smoke) { const x = s.x / W * w, y = s.y / H * h, r = s.r * 1.8; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(110,110,118,.9)'); g.addColorStop(1, 'rgba(110,110,118,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  }
  // ---------------- 画面 ----------------
  private draw() {
    const c = this.ctx, w = this.cv.width / Math.min(2, devicePixelRatio || 1), h = this.cv.height / Math.min(2, devicePixelRatio || 1);
    c.save();
    c.clearRect(0, 0, w, h);
    // 底色：半透明，后面还能看见坐在厕所门口的豆沙
    // 不铺底色：弹幕直接飘在摄像头画面（3D 的豆沙）上面，只压暗一点四角
    const vg = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.7);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, this.layer ? 'rgba(0,0,0,.25)' : 'rgba(20,10,40,.35)'); c.fillStyle = vg; c.fillRect(0, 0, w, h);
    const sx = this.shake > 0 ? rand(-6, 6) : 0, sy = this.shake > 0 ? rand(-6, 6) : 0;
    c.translate(this.ox + sx, this.oy + sy); c.scale(this.scale, this.scale);
    // 直播窗口边框
    c.strokeStyle = this.layer ? 'rgba(0,0,0,.5)' : 'rgba(255,255,255,.4)'; c.lineWidth = 2; c.setLineDash([10, 8]); c.beginPath(); c.roundRect(0, 0, W, H, 18); c.stroke(); c.setLineDash([]);
    c.save(); c.beginPath(); c.roundRect(0, 0, W, H, 18); c.clip();
    // 观众（彩色评论条，带血）
    for (const f of this.foes) {
      const own = f.layer === this.layer || this.riftT > 0; c.globalAlpha = own ? 1 : 0.22;
      c.fillStyle = f.layer ? '#111' : f.color; c.beginPath(); c.roundRect(f.x - f.w / 2, f.y - 11, f.w, 22, 11); c.fill();
      if (f.layer) { c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); }
      c.fillStyle = f.layer ? '#fff' : 'rgba(0,0,0,.25)';
      for (let i = 0; i < 3; i++) c.fillRect(f.x - f.w / 2 + 14 + i * (f.w - 28) / 3, f.y - 2, (f.w - 40) / 3 - 4, 4);
      c.fillStyle = '#ff5a7a'; c.fillRect(f.x - f.w / 2, f.y + 14, f.w * Math.max(0, f.hp / f.max), 3);
    }
    c.globalAlpha = 1;
    // Kimo熊
    if (this.boss) drawKimo(c, this.boss.x, this.boss.y, 46, this.boss.layer !== this.layer, this.time);
    // 弹幕
    for (const b of this.bullets) {
      const own = b.layer === this.layer; c.globalAlpha = own ? 1 : 0.18;
      if (b.kind === 'bar') {
        c.fillStyle = b.layer ? '#111' : b.color; c.beginPath(); c.roundRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h, 6); c.fill();
        c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.stroke();
        c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(b.x - b.w / 2 + 8, b.y - 1.5, b.w - 16, 3);
      } else if (b.kind === 'q') {
        c.fillStyle = b.layer ? '#111' : '#fff'; c.beginPath(); c.arc(b.x, b.y, b.r, 0, 7); c.fill(); c.strokeStyle = b.layer ? '#fff' : '#6a4a8a'; c.lineWidth = 1.5; c.stroke();
        c.fillStyle = b.layer ? '#fff' : '#6a4a8a'; c.font = 'bold 12px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', b.x, b.y + 1);
      } else if (b.kind === 'star') {
        c.fillStyle = b.layer ? '#111' : '#ffd25a'; star(c, b.x, b.y, b.r + 2, b.t * 4); c.fill();
        c.strokeStyle = b.layer ? '#fff' : 'rgba(80,40,0,.8)'; c.lineWidth = 1.5; c.stroke();
      } else {
        c.fillStyle = b.layer ? '#111' : b.color; c.beginPath(); c.arc(b.x, b.y, b.r, 0, 7); c.fill();
        c.strokeStyle = b.layer ? '#fff' : 'rgba(255,255,255,.95)'; c.lineWidth = 2.5; c.stroke();
        if (!b.layer) { c.strokeStyle = 'rgba(60,20,60,.6)'; c.lineWidth = 1; c.beginPath(); c.arc(b.x, b.y, b.r + 2, 0, 7); c.stroke(); }
      }
    }
    c.globalAlpha = 1;
    // 礼物
    for (const p of this.picks) {
      if (p.kind === 'heart') { c.fillStyle = '#ff8fb0'; heart(c, p.x, p.y, 6); c.fill(); continue; }
      const ic = p.kind === 'orange' ? 'orange' : p.kind === 'bomb' ? 'mic' : 'paw';
      const img = iconImg(ic as IconKind); const s = p.kind === 'big' ? 46 : p.kind === 'gift' ? 18 : 28;
      if (img.complete) c.drawImage(img, p.x - s / 2, p.y - s / 2, s, s);
    }
    // 我的星星
    for (const s of this.myShots) { c.fillStyle = this.riftT > 0 ? `hsl(${(this.time * 400 + s.x) % 360},90%,65%)` : this.layer ? '#333' : '#4aa8ff'; c.beginPath(); c.moveTo(s.x, s.y - 9); c.lineTo(s.x + 5, s.y); c.lineTo(s.x, s.y + 9); c.lineTo(s.x - 5, s.y); c.closePath(); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.stroke(); }
    for (const b of this.beams) { c.save(); c.globalAlpha = 1 - b.t / 0.35; c.translate(b.x, b.y); c.rotate(b.a); c.fillStyle = this.layer ? '#222' : '#8fe0ff'; c.fillRect(0, -b.w / 2, 1400, b.w); c.fillStyle = '#fff'; c.fillRect(0, -b.w / 6, 1400, b.w / 3); c.restore(); }
    // 豆沙
    const blink = this.inv > 0 && Math.floor(this.time * 15) % 2;
    if (!blink) {
      c.save(); c.beginPath(); c.arc(this.px, this.py, 22, 0, 7); c.clip();
      if (this.imgMe.complete) c.drawImage(this.imgMe, this.px - 22, this.py - 22, 44, 44); c.restore();
      c.strokeStyle = this.layer ? '#111' : '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(this.px, this.py, 22, 0, 7); c.stroke();
    }
    if (this.shieldT > 0 || this.shield > 0) { c.strokeStyle = `rgba(111,166,238,${this.shieldT > 0 ? 0.9 : 0.5})`; c.lineWidth = 4; c.beginPath(); c.arc(this.px, this.py, 30, 0, 7); c.stroke(); }
    if (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) { c.fillStyle = '#fff'; c.strokeStyle = '#ff5a7a'; c.lineWidth = 2; c.beginPath(); c.arc(this.px, this.py, 4.5, 0, 7); c.fill(); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.arc(this.px, this.py, this.grazeR, 0, 7); c.stroke(); }
    // 小室应援
    if (this.catT > 0) { c.save(); c.beginPath(); c.arc(this.catX, this.py - 30, 15, 0, 7); c.clip(); if (this.imgCat.complete) c.drawImage(this.imgCat, this.catX - 15, this.py - 45, 30, 30); c.restore(); }
    // 特效
    for (const p of this.puffs) { c.globalAlpha = Math.max(0, 1 - p.t / 0.6); c.strokeStyle = p.color; c.lineWidth = 4; c.beginPath(); c.arc(p.x, p.y, p.r * (0.4 + p.t), 0, 7); c.stroke(); }
    c.globalAlpha = 1;
    // 烟
    for (const s of this.smoke) { const g = c.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r); g.addColorStop(0, 'rgba(120,120,128,.85)'); g.addColorStop(1, 'rgba(120,120,128,0)'); c.fillStyle = g; c.beginPath(); c.arc(s.x, s.y, s.r, 0, 7); c.fill(); }
    if (this.slowT > 0 || this.slowmo > 0) { c.fillStyle = 'rgba(111,166,238,.12)'; c.fillRect(0, 0, W, H); }
    c.restore(); c.restore();
  }

  private finish(won: boolean) {
    if (this.ended) return;
    this.ended = true;
    this.root.querySelectorAll<HTMLDivElement>('div').forEach(d => { if (d.style.zIndex === '10') d.remove(); }); this.tip.style.display = 'none';
    this.hooks.react?.(won ? 'win' : 'lose'); this.hooks.layer?.(0);
    const m = this.meta;
    m.gifts += this.gifts; m.runs++; if (won) m.wins++; m.best = Math.max(m.best, Math.round(this.peak));
    saveMeta(m);
    const res = div(this.root, 'position:absolute;inset:0;z-index:20;pointer-events:auto;display:grid;place-items:center;background:rgba(20,14,30,.6);animation:vfade .4s');
    const box = div(res, 'display:flex;flex-direction:column;align-items:center;gap:14px;animation:cpop .5s');
    div(box, 'display:flex;align-items:center;gap:20px',
      `<div style="width:110px;height:110px;border-radius:50%;overflow:hidden;background:#fffaf0;box-shadow:0 0 0 5px #fff"><img src="${emoteUrl(won ? 'e113' : 'e069', true)}" style="width:100%;height:100%;object-fit:cover"/></div>`
      + `<div style="width:90px;height:90px">${kimoSvg(won ? 'sad' : 'happy')}</div>`);
    div(box, 'display:flex;gap:16px;color:#fff;font:800 22px system-ui;text-shadow:0 2px 6px rgba(0,0,0,.5)',
      `<span style="display:flex;align-items:center;gap:6px"><img src="${iconURL('eye', 'none')}" style="width:26px;filter:invert(1)"/>${Math.round(this.peak)}</span><span style="display:flex;align-items:center;gap:6px;color:#ffd25a"><img src="${iconURL('paw', 'none')}" style="width:26px"/>+${this.gifts}</span>`);
    const go = div(box, 'width:64px;height:64px;border-radius:50%;background:#fffaf0;display:grid;place-items:center;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.4);margin-top:6px', `<img src="${iconURL('play', 'none')}" style="width:34px"/>`);
    (won ? [523, 659, 784, 1046, 1318] : [440, 392, 330]).forEach((f, i) => synthTone(f, 0.3, 'triangle', 0.07, undefined, i * 0.1));
    go.addEventListener('click', () => { this.dispose(); this.onEnd({ won, gifts: this.gifts, peak: Math.round(this.peak) }); });
  }
  /** 测试用 */
  isOver() { return this.ended; }
  dispose() { this.alive = false; cancelAnimationFrame(this.raf); this.unbind(); this.root.remove(); }
}

// ---------------- 开播前：直播间（局外升级） ----------------
export function openStudio(host: HTMLElement, meta: Meta, onStart: () => void, onClose: () => void) {
  ensureStyles();
  const root = div(host, 'position:absolute;inset:0;z-index:40;background:rgba(20,14,30,.72);display:grid;place-items:center;font-family:system-ui,sans-serif;animation:vfade .3s');
  const tip = div(root, 'position:absolute;left:50%;bottom:12%;transform:translateX(-50%);background:#fbf7ef;color:#4a3b33;padding:8px 16px;border-radius:12px;font:15px/1.5 "Klee One","KaiTi",serif;box-shadow:0 6px 20px rgba(0,0,0,.35);display:none;white-space:nowrap');
  const panel = div(root, 'display:flex;flex-direction:column;align-items:center;gap:18px;animation:cpop .4s');
  const head = div(panel, 'display:flex;align-items:center;gap:14px;color:#ffd25a;font:800 24px system-ui');
  const grid = div(panel, 'display:grid;grid-template-columns:repeat(3,120px);gap:14px');
  const draw = () => {
    head.innerHTML = `<img src="${iconURL('paw', 'none')}" style="width:32px"/>${meta.gifts}<span style="margin-left:18px;display:flex;align-items:center;gap:6px;color:#fff;font-size:18px"><img src="${iconURL('eye', 'none')}" style="width:24px;filter:invert(1)"/>${meta.best}</span>`;
    grid.innerHTML = '';
    for (const g of GEARS) {
      const lv = meta.gear[g.id], maxed = lv >= g.max, cost = g.cost(lv), can = !maxed && meta.gifts >= cost;
      const c = div(grid, `height:140px;border-radius:16px;background:#fffaf0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;cursor:${can ? 'pointer' : 'default'};opacity:${maxed || can ? 1 : .55};box-shadow:0 6px 18px rgba(0,0,0,.35);transition:transform .12s`,
        `<img src="${iconURL(g.icon as IconKind, 'none')}" style="width:60px"/>`
        + `<div style="display:flex;gap:3px">${Array.from({ length: g.max }, (_, i) => `<span style="width:10px;height:10px;border-radius:50%;background:${i < lv ? '#ffd25a' : '#ddd'}"></span>`).join('')}</div>`
        + (maxed ? '' : `<div style="display:flex;align-items:center;gap:3px;color:#4a3b33;font:800 14px system-ui"><img src="${iconURL('paw', 'none')}" style="width:18px"/>${cost}</div>`));
      c.addEventListener('mouseenter', () => { c.style.transform = 'translateY(-6px)'; tip.textContent = g.text; tip.style.display = ''; });
      c.addEventListener('mouseleave', () => { c.style.transform = ''; tip.style.display = 'none'; });
      c.addEventListener('click', () => { if (!can) { synthTone(200, 0.12, 'square', 0.04); return; } meta.gifts -= cost; meta.gear[g.id]++; saveMeta(meta); synthTone(988, 0.12, 'triangle', 0.06); synthTone(1318, 0.15, 'triangle', 0.05, undefined, 0.08); draw(); });
    }
  };
  draw();
  const row = div(panel, 'display:flex;gap:16px;margin-top:6px');
  const back = div(row, 'width:56px;height:56px;border-radius:50%;background:rgba(255,255,255,.2);display:grid;place-items:center;cursor:pointer', '<svg viewBox="0 0 20 20" width="18" height="18"><path d="M4 4l12 12M16 4L4 16" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/></svg>');
  const go = div(row, 'width:76px;height:76px;border-radius:50%;background:#ff5a7a;display:grid;place-items:center;cursor:pointer;box-shadow:0 0 0 6px rgba(255,255,255,.35),0 6px 20px rgba(0,0,0,.4);animation:vpulse 1.6s infinite', `<img src="${iconURL('play', 'none')}" style="width:38px;filter:invert(1)"/>`);
  back.addEventListener('click', () => { root.remove(); onClose(); });
  go.addEventListener('click', () => { root.remove(); onStart(); });
  return () => root.remove();
}

// ---------------- 画图小工具 ----------------
const iconCache = new Map<string, HTMLImageElement>();
function iconImg(k: IconKind) { if (!iconCache.has(k)) { const i = new Image(); i.src = iconURL(k, 'none'); iconCache.set(k, i); } return iconCache.get(k)!; }
function heart(c: CanvasRenderingContext2D, x: number, y: number, s: number) {
  c.beginPath(); c.moveTo(x, y + s); c.bezierCurveTo(x - s * 1.8, y - s * 0.2, x - s * 0.8, y - s * 1.6, x, y - s * 0.4); c.bezierCurveTo(x + s * 0.8, y - s * 1.6, x + s * 1.8, y - s * 0.2, x, y + s);
}
function star(c: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number) {
  c.beginPath(); for (let i = 0; i < 10; i++) { const a = rot + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath();
}
/** Kimo熊：熊猫玩偶的脸，右脸一颗蓝色小星星 */
function drawKimo(c: CanvasRenderingContext2D, x: number, y: number, r: number, ghost: boolean, t: number) {
  c.save(); c.globalAlpha = ghost ? 0.3 : 1;
  c.fillStyle = '#1b1b22'; for (const s of [-1, 1]) { c.beginPath(); c.arc(x + s * r * 0.72, y - r * 0.72, r * 0.36, 0, 7); c.fill(); }
  c.fillStyle = '#fafafa'; c.beginPath(); c.ellipse(x, y, r, r * 0.92, 0, 0, 7); c.fill(); c.strokeStyle = '#1b1b22'; c.lineWidth = 3; c.stroke();
  c.fillStyle = '#1b1b22'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(x + s * r * 0.38, y - r * 0.02, r * 0.22, r * 0.3, s * 0.5, 0, 7); c.fill(); }
  c.fillStyle = '#fff'; const blink = Math.sin(t * 2.3) > 0.97; for (const s of [-1, 1]) { c.beginPath(); c.arc(x + s * r * 0.36, y - r * 0.06, blink ? 1 : r * 0.08, 0, 7); c.fill(); }
  c.fillStyle = '#1b1b22'; c.beginPath(); c.ellipse(x, y + r * 0.3, r * 0.1, r * 0.07, 0, 0, 7); c.fill();
  c.strokeStyle = '#1b1b22'; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y + r * 0.38, r * 0.16, 0.2, Math.PI - 0.2); c.stroke();
  c.fillStyle = '#4a8bff'; star(c, x + r * 0.62, y + r * 0.32, r * 0.16, -Math.PI / 2); c.fill();
  c.restore();
}
export function kimoSvg(mood: 'idle' | 'happy' | 'sad' = 'idle') {
  return `<svg viewBox="0 0 100 100"><circle cx="20" cy="20" r="16" fill="#1b1b22"/><circle cx="80" cy="20" r="16" fill="#1b1b22"/><ellipse cx="50" cy="54" rx="44" ry="40" fill="#fafafa" stroke="#1b1b22" stroke-width="4"/>
    <ellipse cx="33" cy="52" rx="10" ry="13" fill="#1b1b22" transform="rotate(-25 33 52)"/><ellipse cx="67" cy="52" rx="10" ry="13" fill="#1b1b22" transform="rotate(25 67 52)"/>
    <circle cx="34" cy="50" r="3.5" fill="#fff"/><circle cx="66" cy="50" r="3.5" fill="#fff"/><ellipse cx="50" cy="66" rx="4.5" ry="3" fill="#1b1b22"/>
    ${mood === 'sad' ? '<path d="M42 78q8-6 16 0" stroke="#1b1b22" stroke-width="3" fill="none" stroke-linecap="round"/>' : '<path d="M42 72q8 8 16 0" stroke="#1b1b22" stroke-width="3" fill="none" stroke-linecap="round"/>'}
    <path d="M78 62l2.6 5.4 6 .8-4.4 4 1.1 5.8-5.3-2.9-5.3 2.9 1.1-5.8-4.4-4 6-.8z" fill="#4a8bff"/></svg>`;
}
