// ============================================================
// 厕所大战的内容表：主武器、道具、藏品、流派加成、事件、符卡、三幕的关卡
//
// 发育路线（参考了杀戮尖塔的节点地图 + 藏品、吸血鬼幸存者的武器进化、哈迪斯的流派/双神祝福）：
//   · 开局选一把主武器：星星（散射）/ 激光（贯穿）/ 音波（近身消弹）
//   · 战斗后三选一「道具」（可叠加），精英掉「藏品」（永久被动，改变玩法），商店用礼物买，事件里换
//   · 主武器升到 5 级 + 对应藏品 → 进化（流星群 / 七色棱镜 / 全场开麦）
//   · 同一流派标签凑满 3 件 → 流派加成（次元行者、刀尖舞者、榜一大哥、人气爆棚、两个人的直播……）
//   · 流派核心：次元流（转移的弹幕替你打人、回来变礼物）、擦弹流（擦弹放星星）、礼物流（礼物换伤害、自动开麦）、
//     连击流（连击加射速、复读放星环）、小室流（猫耳僚机）
// ============================================================
import type { IconKind } from './icons';

export type Tag = '星星' | '激光' | '音波' | '次元' | '擦弹' | '礼物' | '连击' | '小室' | '防御' | '通用' | '风险';
export type WeaponId = 'star' | 'laser' | 'wave';
export const WEAPONS: Record<WeaponId, { name: string; icon: IconKind; text: string; evo: string; evoRelic: string; evoText: string; tag: Tag }> = {
  star: { name: '星星', icon: 'star', tag: '星星', text: '往前直线打蓝色星星，伤害最高。默认「散射」：两侧有斜射副弹，升级多一列、副弹更多。按 E 切成「集中」：收成一束、能穿透，没有副弹。', evo: '流星群', evoRelic: 'chaser', evoText: '星星打中敌人后裂成三颗追踪星。' },
  laser: { name: '激光', icon: 'bolt', tag: '激光', text: '一直往前照的光束，瞬间命中、穿透一路上所有敌人。升级更粗更痛。按 E 切成「三叉」：三道细光束扫一片，每道伤害低。', evo: '七色棱镜', evoRelic: 'prism', evoText: '光束分成三道扇形。' },
  wave: { name: '音波', icon: 'mic', tag: '音波', text: '往正前方推出扇形音波，一道能打中一排敌人，射程全屏。按 E 切成船头的音墙，挡住小弹（长条弹、大弹不行），但这时不出伤害；再按 E 切回来。', evo: '全场开麦', evoRelic: 'goldmic', evoText: '每 3 秒一次全屏音波，震碎所有弹幕。' },
};

export interface ItemDef { id: string; name: string; icon: IconKind; text: string; tags: Tag[]; kind: 'item' | 'relic'; rarity: 1 | 2 | 3; max?: number; weapon?: WeaponId; }
export const ITEMS: ItemDef[] = [
  // ---- 道具（可叠加）----
  { id: 'wup', name: '主武器强化', icon: 'play', text: '主武器升一级（最高 5 级）。', tags: ['通用'], kind: 'item', rarity: 1, max: 4 },
  { id: 'dmg', name: '麦克风增益', icon: 'mic', text: '所有伤害 +20%。', tags: ['通用'], kind: 'item', rarity: 1 },
  { id: 'rate', name: '手速', icon: 'bolt', text: '主武器攻击速度 +15%。', tags: ['通用'], kind: 'item', rarity: 1 },
  { id: 'multi', name: '双声道', icon: 'double', text: '星星多一列 / 激光更粗 / 音波更宽。', tags: ['星星', '激光', '音波'], kind: 'item', rarity: 2, max: 3 },
  { id: 'catgun', name: '猫爪僚机', icon: 'cat', text: '多一只绕着你飞、自动瞄准的猫爪。', tags: ['小室'], kind: 'item', rarity: 2, max: 3 },
  { id: 'light', name: '补光灯', icon: 'light', text: '擦弹范围 +40%，擦弹热度翻倍。', tags: ['擦弹'], kind: 'item', rarity: 1 },
  { id: 'grazedmg', name: '刀尖上跳舞', icon: 'spread', text: '每次擦弹 3 秒内伤害 +2%（最多 +40%）。', tags: ['擦弹'], kind: 'item', rarity: 2 },
  { id: 'warpcd', name: '次元充能', icon: 'window', text: '次元转移冷却 -25%。', tags: ['次元'], kind: 'item', rarity: 1 },
  { id: 'warplong', name: '次元延时', icon: 'window', text: '转移走的弹幕晚 1.5 秒才回来。', tags: ['次元'], kind: 'item', rarity: 1 },
  { id: 'tip', name: '打赏', icon: 'paw', text: '每个礼物多算 1 个。', tags: ['礼物'], kind: 'item', rarity: 1 },
  { id: 'magnet', name: '人气', icon: 'magnet', text: '礼物从很远就会飞过来。', tags: ['礼物'], kind: 'item', rarity: 1 },
  { id: 'combo', name: '连击加速', icon: 'double', text: '每 10 连击，攻击速度 +10%。', tags: ['连击'], kind: 'item', rarity: 2 },
  { id: 'iframe', name: '降噪耳机', icon: 'phones', text: '被砸中后无敌更久。', tags: ['防御'], kind: 'item', rarity: 1 },
  { id: 'pillow', name: '熊猫抱枕', icon: 'panda', text: '挡下一次伤害（可叠）。', tags: ['防御'], kind: 'item', rarity: 1 },
  { id: 'voice', name: '再开一次麦', icon: 'bang', text: '开麦次数 +1。', tags: ['防御'], kind: 'item', rarity: 1 },
  { id: 'swift', name: '电竞椅', icon: 'chair', text: '移动速度 +15%。', tags: ['通用'], kind: 'item', rarity: 1 },
  // ---- 藏品（永久被动，每样只能有一个）----
  { id: 'chaser', name: '追星手环', icon: 'eye', text: '星星会拐弯追敌人。【星星满级后进化成「流星群」】', tags: ['星星'], kind: 'relic', rarity: 2, weapon: 'star' },
  { id: 'prism', name: '棱镜', icon: 'light', text: '激光打死敌人时迸出两颗星星。【激光满级后进化成「七色棱镜」】', tags: ['激光'], kind: 'relic', rarity: 2, weapon: 'laser' },
  { id: 'goldmic', name: '金麦克风', icon: 'mic', text: '开麦后 3 秒内伤害翻倍。【音波满级后进化成「全场开麦」】', tags: ['音波'], kind: 'relic', rarity: 2, weapon: 'wave' },
  { id: 'halftone', name: '漫画网点', icon: 'window', text: '在漫画次元里的弹幕会伤害它们穿过的敌人。', tags: ['次元'], kind: 'relic', rarity: 3 },
  { id: 'echo', name: '次元回响', icon: 'paw', text: '转移走的弹幕回来时，40% 变成礼物。', tags: ['次元', '礼物'], kind: 'relic', rarity: 2 },
  { id: 'twowarp', name: '双重转移', icon: 'window', text: '次元转移可以存两次。', tags: ['次元'], kind: 'relic', rarity: 2 },
  { id: 'grazeking', name: '弹幕之王', icon: 'star', text: '每擦弹 5 次，自动射出一圈追踪星。', tags: ['擦弹'], kind: 'relic', rarity: 3 },
  { id: 'edgeball', name: '擦边球', icon: 'spread', text: '擦弹范围 ×1.5，每次擦弹掉一个礼物。', tags: ['擦弹', '礼物'], kind: 'relic', rarity: 2 },
  { id: 'giftrain', name: '礼物雨', icon: 'paw', text: '每收 60 个礼物，免费开一次麦。', tags: ['礼物'], kind: 'relic', rarity: 3 },
  { id: 'luckycat', name: '招财熊猫', icon: 'panda', text: '敌人掉的礼物 +50%。', tags: ['礼物'], kind: 'relic', rarity: 2 },
  { id: 'repeater', name: '复读机', icon: 'bang', text: '每 15 连击放出一圈星星。', tags: ['连击'], kind: 'relic', rarity: 2 },
  { id: 'keepcombo', name: '连击不断', icon: 'alarm', text: '连击中断时间 ×2，被砸中只掉一半连击。', tags: ['连击'], kind: 'relic', rarity: 2 },
  { id: 'catclub', name: '猫耳应援团', icon: 'cat', text: '多两只猫爪僚机，僚机伤害 +50%。', tags: ['小室'], kind: 'relic', rarity: 3 },
  { id: 'orange', name: '剥好的橘子', icon: 'orange', text: '心的上限 +1，每打完一个 Boss 回满。', tags: ['防御', '小室'], kind: 'relic', rarity: 2 },
  { id: 'crown', name: '马桶王冠', icon: 'crown', text: '满血时伤害 +40%。', tags: ['通用'], kind: 'relic', rarity: 2 },
  { id: 'glass', name: '玻璃大炮', icon: 'bolt', text: '伤害 ×2，但心的上限变成 1。', tags: ['风险'], kind: 'relic', rarity: 3 },
  { id: 'nightowl', name: '熬夜', icon: 'alarm', text: '精英多掉一个藏品，但敌人的弹幕快 15%。', tags: ['风险'], kind: 'relic', rarity: 2 },
];
export const ITEM = Object.fromEntries(ITEMS.map(i => [i.id, i])) as Record<string, ItemDef>;
/** 流派加成：同一标签凑满 3 件 */
export const SETS: Partial<Record<Tag, { name: string; text: string }>> = {
  次元: { name: '次元行者', text: '次元转移时，周围 3 秒变慢动作。' },
  擦弹: { name: '刀尖舞者', text: '每擦弹 30 次得到一个护盾。' },
  礼物: { name: '榜一大哥', text: '礼物自动飞过来；每收一个礼物伤害 +0.2%（最多 +40%）。' },
  连击: { name: '人气爆棚', text: '20 连击以上攻击速度翻倍。' },
  小室: { name: '两个人的直播', text: '猫爪僚机改成发射激光。' },
  星星: { name: '星星流', text: '星星伤害 +30%。' }, 激光: { name: '激光流', text: '激光伤害 +30%。' }, 音波: { name: '音波流', text: '音波伤害 +30%。' },
};

// ============================================================
// 事件（地图上的「？」）
// ============================================================
export interface EventOpt { label: string; text: string; act: string; }
export interface EventDef { id: string; title: string; icon: IconKind; text: string; opts: EventOpt[]; }
export const EVENTS: EventDef[] = [
  { id: 'orange', title: '小室端来一盘橘子', icon: 'orange', text: '「吃点东西再播吧。」', opts: [
    { label: '吃一个', text: '回一颗心', act: 'heal1' }, { label: '全吃了', text: '心的上限 +1，但失去 20 礼物', act: 'maxhp' }, { label: '揣兜里', text: '得到藏品「剥好的橘子」', act: 'relic:orange' }] },
  { id: 'lag', title: '网线又松了', icon: 'wifi', text: '画面开始一卡一卡的。', opts: [
    { label: '硬着头皮播', text: '下一场战斗礼物翻倍，但画面卡顿', act: 'laggy' }, { label: '去插好', text: '什么都不发生', act: 'none' }] },
  { id: 'box', title: '门口的神秘快递', icon: 'paw', text: '爪印封条，摇起来叮当响。', opts: [
    { label: '拆开', text: '随机一个藏品（也可能是「熬夜」）', act: 'randrelic' }, { label: '原封不动', text: '+30 礼物', act: 'gifts30' }] },
  { id: 'dm', title: 'Kimo熊 发来私信', icon: 'heart', text: '「给你一样好东西，但要付出一点代价。」', opts: [
    { label: '收下', text: '失去一颗心上限，选一个稀有藏品', act: 'raredeal' }, { label: '已读不回', text: '什么都不发生', act: 'none' }] },
  { id: 'lottery', title: '直播间抽奖', icon: 'star', text: '观众在刷「抽我抽我」。', opts: [
    { label: '花 30 礼物抽', text: '50% 得到一个道具 ×2，50% 什么都没有', act: 'gamble' }, { label: '不抽', text: '+1 开麦', act: 'voice' }] },
  { id: 'practice', title: '下播练习', icon: 'mic', text: '对着马桶练了一会儿。', opts: [
    { label: '练主武器', text: '主武器升一级', act: 'wup' }, { label: '练技能', text: '得到一个新技能', act: 'skill' }] },
  { id: 'cat', title: '楼下的猫跑进来了', icon: 'cat', text: '它在马桶盖上踩来踩去。', opts: [
    { label: '收留', text: '得到「猫爪僚机」', act: 'item:catgun' }, { label: '抱出去', text: '+1 熊猫抱枕护盾', act: 'item:pillow' }] },
];

// ============================================================
// 符卡（东方风格的弹幕演出）。fire 每次被调用发一轮，返回下一轮的间隔（秒）
// ============================================================
/** 符卡里的数量都用 n(k) 按难度缩放；tier 0–3 = 轻松/普通/困难/豆沙船，高难度多一层花样。速度写的是「像素/秒」，全场 60–130，不靠快来难 */
export interface BossLike { x: number; y: number; tx: number; ty: number; ang: number; ang2: number; sub: number; slam: number; moveT: number; }
export interface Api {
  W: number; H: number; px: number; py: number; tier: number; n(k: number): number;
  shoot(x: number, y: number, ang: number, sp: number, o?: Record<string, unknown>): unknown;
  ring(x: number, y: number, n: number, off: number, sp: number, kind?: string, color?: string): void;
  bars(x: number, y: number, ang: number, sp: number): void;
  beam(x: number, y: number, a: number, warn: number, dur: number, w: number, spin?: number, follow?: boolean): void;
  aimFrom(x: number, y: number): number; alive(b: BossLike): boolean; summon(x: number): void; dropGifts(x: number, n: number): void; /** 按游戏里的时间延后（暂停、慢动作时一起停） */ after(sec: number, fn: () => void): void; slamAt(x: number, y: number): void;
}
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export type Fire = (b: BossLike, s: Api) => number;
const TAU = Math.PI * 2;
/** 一圈里开口的环：gap 弧度的缺口对着 a */
const gapRing = (b: BossLike, s: Api, n: number, a: number, gap: number, sp: number, o: Record<string, unknown>) => { for (let i = 0; i < n; i++) { const q = i / n * TAU, d = Math.atan2(Math.sin(q - a), Math.cos(q - a)); if (Math.abs(d) > gap) s.shoot(b.x, b.y, q, sp, o); } };
export const C: Record<string, Fire> = {
  // ---- 观众熊 ----
  repeat: (b, s) => { b.ang += 0.17; s.ring(b.x, b.y, s.n(13), b.ang, 88, 'q', '#ffffff'); if (s.tier > 1) s.ring(b.x, b.y, s.n(9), -b.ang, 64, 'dot', '#ff8fb0'); return 1.0; },
  plusOne: (b, s) => { const a = s.aimFrom(b.x, b.y), w = 1 + s.tier; for (let k = -w; k <= w; k++) for (let i = 0; i < 5; i++) s.shoot(b.x, b.y, a + k * 0.3, 74 + i * 13, { kind: 'star', shape: 'plus', color: k ? '#ffd25a' : '#ff9f1a' }); return 1.5; },
  flood: (b, s) => {
    if (b.sub % 5 === 1) { const gap = rand(s.H * 0.4, s.H - 110), L = b.sub % 10 === 1; for (let y = 190; y < s.H; y += 46 - s.tier * 4) if (Math.abs(y - gap) > 74) s.bars(L ? -50 : s.W + 50, y, L ? 0 : Math.PI, 78); }
    for (let i = 0; i < s.n(1.6); i++) s.shoot(rand(40, s.W - 40), -10, Math.PI / 2, rand(56, 84), { kind: 'bar' }); return 0.42;
  },
  flower: (b, s) => {
    b.ang += 0.21; b.ang2 -= 0.13; const m = 3 + s.tier;
    for (let i = 0; i < m; i++) { s.shoot(b.x, b.y, b.ang + i * TAU / m, 96, { color: '#ff8fb0', shape: 'petal' }); s.shoot(b.x, b.y, b.ang2 + i * TAU / m, 76, { color: '#6fa6ee', kind: 'star' }); }
    return 0.2;
  },
  highEnergy: (b, s) => { const o = Math.random() * 6, k = s.n(16); for (let i = 0; i < k; i++) s.shoot(b.x, b.y, o + i / k * TAU, 170, { acc: -150, minSp: 0, reaim: 1.6, color: '#a35cff', kind: 'big' }); s.ring(b.x, b.y, s.n(10), o + 0.2, 58, 'dot', '#ff8fd0'); return 2.5; },
  web: (b, s) => { b.ang += 0.37; const m = 3 + s.tier; for (let i = 0; i < m; i++) { const a = b.ang + i * TAU / m; s.shoot(b.x, b.y, a, 88, { spin: 0.55, spinT: 3.2, shape: 'scale', color: '#22b573' }); s.shoot(b.x, b.y, a, 88, { spin: -0.55, spinT: 3.2, shape: 'scale', color: '#3d8bff' }); } return 0.36; },
  charge: (b, s) => { b.tx = clamp(s.px, 140, s.W - 140); b.ty = rand(120, 240); b.moveT = 0.9; s.after(0.7, () => { if (s.alive(b)) { s.ring(b.x, b.y, s.n(16), Math.random(), 92, 'dot', '#ff9f1a'); s.ring(b.x, b.y, s.n(10), Math.random(), 62, 'q', '#ffffff'); } }); return 1.9; },
  snipe: (b, s) => {
    const a = s.aimFrom(b.x, b.y), w = s.tier > 1 ? [-0.34, 0, 0.34] : [0]; for (const o of w) s.beam(b.x, b.y, a + o, 1.0, 0, 3);
    s.after(1, () => { if (!s.alive(b)) return; for (const o of w) for (let i = 0; i < 9; i++) s.shoot(b.x + Math.cos(a + o) * i * 20, b.y + Math.sin(a + o) * i * 20, a + o, 170, { kind: 'star', shape: 'scale', color: '#ffd25a' }); });
    s.ring(b.x, b.y, s.n(13), Math.random(), 72, 'dot', '#ff4f86'); return 1.7;
  },
  pandaEyes: (b, s) => {
    if (b.sub % 9 === 1) for (let i = 0; i < 4; i++) s.beam(b.x, b.y, b.ang2 + i * Math.PI / 2, 1.3, 4.2, 18, 0.24 * (b.sub % 18 === 1 ? 1 : -1), true);
    b.ang += 0.5; const m = 1 + s.tier; for (let i = 0; i < m * 2; i++) s.shoot(b.x, b.y, b.ang + i * Math.PI / m, 78, { kind: 'q', color: '#fff' }); return 0.55;
  },
  starRain: (b, s) => { for (let i = 0; i < s.n(1.5); i++) s.shoot(rand(30, s.W - 30), -10, Math.PI / 2 + rand(-0.15, 0.15), rand(66, 98), { kind: 'star', color: '#ffd25a', split: rand(2.6, 5) }); return 0.42; },
  spiral2: (b, s) => { b.ang += 0.26; b.ang2 -= 0.26; const m = 2 + s.tier; for (let k = 0; k < m; k++) { s.shoot(b.x, b.y, b.ang + k * TAU / m, 98, { color: '#ff4f86', shape: 'scale' }); s.shoot(b.x, b.y, b.ang2 + k * TAU / m, 98, { color: '#ffffff', kind: 'q' }); } return 0.17; },
  hello: (b, s) => { const a = s.aimFrom(b.x, b.y), w = 2 + s.tier; for (let i = -w; i <= w; i++) { s.shoot(b.x, b.y + 40, a + i * 0.17, 104, { color: '#ff4f86', shape: 'heart' }); s.shoot(b.x, b.y + 40, a + (i + .5) * 0.17, 80, { color: '#ffd25a', kind: 'star' }); } if (b.sub % 5 === 0) s.summon(b.x); return 1.3; },
  sweep: (b, s) => {
    if (b.sub % 2) { b.slam = 0.7; s.slamAt(s.px, s.py); if (s.tier > 1) s.slamAt(s.W - s.px, s.py - 60); return 1.5; }
    const a = s.aimFrom(b.x, b.y); s.beam(b.x, b.y + 30, a - 0.9, 1.2, 2.4, 22, 0.3, true); s.beam(b.x, b.y + 30, a + 0.9, 1.2, 2.4, 22, -0.3, true); s.ring(b.x, b.y, s.n(14), Math.random(), 70, 'q', '#ffffff'); return 3.0;
  },
  finale: (b, s) => {
    b.ang += 0.19; const m = 4 + s.tier;
    for (let i = 0; i < m; i++) s.shoot(b.x, b.y, b.ang + i * TAU / m, 74 + (b.sub % 3) * 18, { color: i % 2 ? '#ffd25a' : '#ff8fb0', kind: i % 2 ? 'star' : 'dot', shape: i % 2 ? 'star' : 'heart' });
    if (b.sub % 12 === 0) { s.dropGifts(rand(80, s.W - 80), 3); gapRing(b, s, s.n(26), s.aimFrom(b.x, b.y), 0.28, 62, { kind: 'big', color: '#a35cff' }); }
    return 0.2;
  },
  rainbowFan: (b, s) => { const a = s.aimFrom(b.x, b.y), cols = ['#ff4f86', '#ff9f1a', '#ffd25a', '#22b573', '#3d8bff', '#a35cff'], w = 4 + s.tier; for (let i = -w; i <= w; i++) { s.shoot(b.x, b.y, a + i * 0.15, 104, { color: cols[(i + 60) % 6], shape: 'scale' }); if (s.tier) s.shoot(b.x, b.y, a + (i + .5) * 0.15, 80, { color: cols[(i + 62) % 6] }); } return 1.25; },
  wall: (b, s) => { const gapX = s.W / 2 + Math.sin(b.sub * 0.42) * s.W * 0.3, st = 82 - s.tier * 8; for (let x = 20; x < s.W; x += st) if (Math.abs(x - gapX) > 96) s.shoot(x, -10, Math.PI / 2, 78, { kind: 'bar' }); return 1.05; },

  // ---- 小室：安静、整齐、有一点烫手 ----
  /** 三道一组的抓痕，斜着交替划过来 */
  claw: (b, s) => { const L = b.sub % 2 ? 1 : -1, a = s.aimFrom(b.x, b.y) + L * 0.12; for (let k = -1; k <= 1; k++) for (let i = 0; i < s.n(8); i++) s.shoot(b.x + L * (i * 15 - 60) + k * 52, b.y - i * 13 + 20, a, 84 + i * 2.4, { kind: 'star', shape: 'claw', color: '#ff8a3c' }); if (s.tier) s.ring(b.x, b.y, s.n(10), b.sub, 60, 'dot', '#fff0d8'); return 1.35; },
  /** 橘子：大弹飘下来，剥开成一圈橘瓣 */
  orangePeel: (b, s) => { for (let i = 0; i < 1 + (s.tier > 1 ? 1 : 0); i++) { const x = rand(120, s.W - 120), y = rand(90, 250); s.shoot(b.x, b.y, Math.atan2(y + 160 - b.y, x - b.x), 74, { kind: 'big', color: '#ff9f1a', split: 2.4, petals: Math.min(13, s.n(9)), shape: 'slice' }); } b.ang += 0.6; if (b.sub % 3 === 0) s.ring(b.x, b.y, s.n(12), b.ang, 66, 'dot', '#ffd9a0'); return 0.9; },
  /** 五线谱：五条横线上的音符按节拍往下走，每拍换一个空位 */
  chorus: (b, s) => { const gap = s.W / 2 + Math.sin(b.sub * 0.9) * s.W * 0.32; for (let k = 0; k < 2 + s.tier; k++) for (let x = 40 + (b.sub % 2) * 35; x < s.W; x += 70) if (Math.abs(x - gap) > 80) s.shoot(x, -14 - k * 26, Math.PI / 2, 70, { kind: 'dot', shape: 'note', color: k % 2 ? '#ff8fb0' : '#fff6e6' }); return 1.9; },
  /** 尾巴：一条长长的弹链绕着身体慢慢甩 */
  tail: (b, s) => { b.ang += 0.075; const m = 2 + (s.tier > 1 ? 1 : 0); for (let k = 0; k < m; k++) { s.shoot(b.x, b.y, b.ang + k * TAU / m + Math.sin(b.sub * 0.09) * 1.4, 92, { color: '#ff7a2c', shape: 'scale' }); if (s.tier) s.shoot(b.x, b.y, -b.ang + k * TAU / m, 70, { color: '#ffd9a0', kind: 'q' }); } return 0.1; },

  // ---- 海月薰：水、漂、慢 ----
  /** 水母：伞是半圈弹，触手是一列往下飘、左右摆的弹 */
  jelly: (b, s) => { const x = rand(140, s.W - 140), y = rand(70, 170), n = s.n(9); for (let i = 0; i <= n; i++) s.shoot(x + Math.cos(Math.PI + i / n * Math.PI) * 58, y + Math.sin(Math.PI + i / n * Math.PI) * 42, Math.PI / 2, 58, { color: '#9fd8ff', sway: 26, swayP: b.sub }); for (let k = -1; k <= 1; k++) for (let i = 1; i < 4 + s.tier; i++) s.shoot(x + k * 34, y + i * 24, Math.PI / 2, 58, { kind: 'dot', shape: 'drop', color: k ? '#ffb7dc' : '#ffffff', sway: 26 + i * 5, swayP: b.sub + i * 0.5 }); return 0.95; },
  /** 潮汐：左右两边一层层的弧线慢慢推过来，中间留一条水道 */
  tide: (b, s) => { const L = b.sub % 2 ? 1 : -1, x = L > 0 ? -20 : s.W + 20, y = 260, n = s.n(15), hole = Math.floor(rand(3, n - 3)); for (let i = 0; i < n; i++) if (Math.abs(i - hole) > 1) s.shoot(x, y, (L > 0 ? 0 : Math.PI) + L * (-0.35 + i / n * 1.75), 86, { shape: 'drop', color: i % 2 ? '#6fb8ff' : '#c8f0ff' }); if (s.tier) s.ring(b.x, b.y, s.n(9), b.sub * 0.31, 60, 'star', '#ffd9f0'); return 1.05; },
  /** 四叶草：四片叶子的极坐标曲线，一片片张开 */
  clover: (b, s) => { b.ang += 0.31; const n = s.n(34); for (let i = 0; i < n; i++) { const t = i / n * TAU; s.shoot(b.x, b.y, t + b.ang, 46 + 58 * Math.abs(Math.cos(2 * t)), { color: Math.abs(Math.cos(2 * t)) > 0.6 ? '#4f7cff' : '#ffd25a', kind: i % 6 ? 'dot' : 'star', shape: i % 6 ? 'dot' : 'clover' }); } return 1.7; },
  /** 月夜：巨大的泡泡慢慢上浮，边上冒小泡 */
  bubbles: (b, s) => { for (let i = 0; i < s.n(1.4); i++) s.shoot(rand(40, s.W - 40), s.H + 10, -Math.PI / 2, rand(40, 62), { kind: 'big', color: '#a8dcff', sway: 30, swayP: rand(0, 6) }); const a = s.aimFrom(b.x, b.y); for (let k = -1 - s.tier; k <= 1 + s.tier; k++) s.shoot(b.x, b.y, a + k * 0.26, 84, { color: '#ffb7dc' }); return 0.85; },

  // ---- 豆沙：竹林、墨镜、星星 ----
  bamboo: (b, s) => { const n = 5 + s.tier, off = (b.sub % 2) * 0.5; for (let i = 0; i < n; i++) { const x = (i + 0.5 + off) / n * s.W; for (let k = 0; k < 5; k++) s.shoot(x, -10 - k * 34, Math.PI / 2, 70, { kind: 'bar', color: k % 2 ? '#22b573' : '#8fe0a0', upright: true, shape: 'bamboo' }); } if (b.sub % 2) s.ring(b.x, b.y, s.n(12), Math.random(), 76, 'q', '#ffffff'); return 2.0; },
  /** 墨镜反光：弹碰到左右墙壁弹回来一次 */
  mirror: (b, s) => { b.ang += 0.4; const n = s.n(9); for (let i = 0; i < n; i++) s.shoot(b.x, b.y, 0.25 + i / n * (Math.PI - 0.5) + Math.sin(b.ang) * 0.16, 100, { color: i % 2 ? '#4f7cff' : '#dfe8ff', kind: i % 2 ? 'dot' : 'star', bounce: 1 }); return 0.72; },
  galaxy: (b, s) => { b.ang2 += 0.0135; b.ang += b.ang2; const m = 3 + s.tier; for (let i = 0; i < m; i++) s.shoot(b.x, b.y, b.ang + i * TAU / m, 92, { color: ['#4f7cff', '#ffd25a', '#ff8fb0'][b.sub % 3], kind: b.sub % 4 ? 'dot' : 'star' }); return 0.13; },

  // ---- 露蒂丝：处方、缝线、遗忘 ----
  /** 一日三次：早中晚三轮胶囊 */
  dose: (b, s) => { const k = b.sub % 3, col = ['#ffd25a', '#ff8fb0', '#6f7cff'][k], a = s.aimFrom(b.x, b.y), n = s.n(9); for (let i = 0; i < n; i++) s.shoot(b.x, b.y, a + (i - (n - 1) / 2) * 0.23 + k * 0.08, 78 + k * 13, { kind: 'bar', shape: 'capsule', color: col }); return k === 2 ? 1.8 : 0.55; },
  /** 十字缝线：两列弹交叉成针脚，从两侧往下缝 */
  stitch: (b, s) => { const x = (b.sub * 97) % (s.W - 160) + 80, n = 6 + s.tier * 2; for (let i = 0; i < n; i++) for (const d of [-1, 1]) s.shoot(x + d * (i - n / 2) * 17, 60 + i * 15, Math.PI / 2 + d * 0.1, 72, { color: d > 0 ? '#ffffff' : '#ff6f9a', shape: i % 3 ? 'dot' : 'cross' }); return 0.85; },
  /** 遗忘曲线：环一开始很密，飞远了一颗颗消失，过一会儿又想起来 */
  forget: (b, s) => { b.ang += 0.23; const n = s.n(24); for (let i = 0; i < n; i++) s.shoot(b.x, b.y, b.ang + i / n * TAU, 74, { color: i % 2 ? '#b99cff' : '#e6dcff', blink: i % 2 ? 2.2 : 0 }); return 1.15; },
  /** 查房：一道慢慢横扫的手电光 + 稀疏的环 */
  rounds: (b, s) => { if (b.sub % 4 === 1) { const L = b.sub % 8 === 1; s.beam(b.x, b.y, L ? 0.35 : Math.PI - 0.35, 1.2, 5.2, 26, L ? 0.42 : -0.42, true); } s.ring(b.x, b.y, s.n(15), b.sub * 0.21, 72, 'dot', '#8ff0d0'); return 1.5; },

  // ---- 秋凛子：枫叶、御币、铃 ----
  maple: (b, s) => { for (let i = 0; i < s.n(2); i++) s.shoot(rand(-60, s.W), -10, Math.PI / 2 - 0.25, rand(50, 78), { kind: 'star', shape: 'maple', color: ['#ff6a3c', '#ffb02e', '#e8483c'][i % 3], sway: 44, swayP: rand(0, 6) }); if (b.sub % 5 === 0) s.ring(b.x, b.y, s.n(14), Math.random(), 70, 'dot', '#fff0d8'); return 0.36; },
  /** 四方结界：方形的弹框一层层张开，每层转一点 */
  barrier: (b, s) => { b.ang += 0.19; const n = s.n(8); for (let e = 0; e < 4; e++) for (let i = 0; i < n; i++) { const u = i / n * 2 - 1, r = Math.hypot(1, u), a = b.ang + e * Math.PI / 2 + Math.atan2(u, 1); s.shoot(b.x, b.y, a, 66 * r, { color: e % 2 ? '#ff4f5e' : '#ffffff', shape: 'ofuda' }); } return 1.2; },
  bell: (b, s) => { const a = s.aimFrom(b.x, b.y); for (let k = 0; k < 3; k++) gapRing(b, s, s.n(24), a + [0.5, -0.5, 0][k], 0.3, 92 - k * 14, { color: ['#ffd25a', '#ffe9a8', '#ffffff'][k] }); return 2.4; },

  // ---- 南町：放大镜、通宵蹲点 ----
  lens: (b, s) => { const x = s.px, y = s.py, n = s.n(18), r = 190; for (let i = 0; i < n; i++) { const q = i / n * TAU; if (Math.abs(Math.atan2(Math.sin(q - b.sub), Math.cos(q - b.sub))) < 0.42) continue; s.shoot(x + Math.cos(q) * r, y + Math.sin(q) * r, q + Math.PI, 0.01, { color: '#ffd9a0', acc: 26, maxSp: 74, ghost: 0.9 }); } return 2.6; },
  stakeout: (b, s) => { b.ang += 0.5; for (let i = 0; i < 1 + s.tier; i++) s.shoot(rand(40, s.W - 40), rand(40, 260), Math.PI / 2, 12, { color: '#6f7cff', kind: 'big', acc: 22, maxSp: 92, ghost: 0.7 }); s.shoot(b.x, b.y, s.aimFrom(b.x, b.y), 96, { kind: 'dot', shape: 'scale', color: '#ffd25a' }); return 0.42; },

  // ---- 病院坂灵：叫号、白色回廊 ----
  queue: (b, s) => { const n = 4 + s.tier, x0 = (b.sub % 4 + 0.5) / 4 * s.W; for (let i = 0; i < n; i++) s.shoot(x0, -10 - i * 34, Math.PI / 2, 76, { color: '#ffffff', kind: 'q', sway: 60, swayP: 0 }); s.ring(b.x, b.y, s.n(9), b.sub * 0.4, 64, 'dot', '#9fe8d8'); return 0.75; },
  corridor: (b, s) => { const c = s.W / 2 + Math.sin(b.sub * 0.22) * s.W * 0.28, w = 118 - s.tier * 10; for (const d of [-1, 1]) for (let k = 0; k < 2 + s.tier; k++) s.shoot(c + d * (w + k * 58), -10, Math.PI / 2, 88, { color: k ? '#cfeee6' : '#ffffff', kind: k ? 'dot' : 'big' }); if (b.sub % 6 === 0) s.shoot(b.x, b.y, s.aimFrom(b.x, b.y), 78, { kind: 'big', color: '#ff8fb0' }); return 0.42; },
};

export interface Card { name: string; hp: number; time: number; fire: string; }
export interface BossDef { name: string; kimo: boolean; fan: number; elite: boolean; cards: Card[]; /** 选了对手时，Boss 是哪个角色 */ who?: string; }
const card = (name: string, fire: string, hp = 120, time = 32): Card => ({ name, hp, time, fire });
/** 对手：第一幕的关底先来试探两张，第三幕是正式的一场 */
export const RIVALS: Record<string, { name: string; cards: Card[] }> = {
  shitsu: { name: '小室', cards: [card('猫符「三道抓痕」', 'claw'), card('橘符「剥好的橘子」', 'orangePeel'), card('歌符「深夜合唱」', 'chorus', 130), card('「尾巴不要踩」', 'tail', 150, 36)] },
  kaoru: { name: '海月薰', cards: [card('海月「漂流的伞」', 'jelly'), card('潮符「一涨一落」', 'tide'), card('星符「四叶草星座」', 'clover', 130), card('「月夜里的泡泡」', 'bubbles', 150, 36)] },
  dousha: { name: '李豆沙', cards: [card('竹符「竹林小路」', 'bamboo'), card('墨镜「全反射」', 'mirror'), card('星符「旋转的银河」', 'galaxy', 130), card('花符「豆沙色的花」', 'flower', 150, 36)] },
  ludis: { name: '露蒂丝', cards: [card('处方「一日三次」', 'dose'), card('缝合「十字针脚」', 'stitch'), card('忘却「艾宾浩斯曲线」', 'forget', 130), card('「院长查房」', 'rounds', 150, 36)] },
  rinco: { name: '秋凛子', cards: [card('枫符「秋风一阵」', 'maple'), card('御币「四方结界」', 'barrier'), card('铃符「三声铃」', 'bell', 130), card('「落叶扫不完」', 'maple', 150, 36)] },
  nanting: { name: '南町', cards: [card('侦探「放大镜」', 'lens'), card('夜符「通宵蹲点」', 'stakeout'), card('「线索都在这里」', 'web', 140, 34)] },
  ling: { name: '病院坂灵', cards: [card('挂号「请等叫号」', 'queue'), card('「白色回廊」', 'corridor'), card('处方「一日三次」', 'dose', 140, 34)] },
};
export const rivalBoss = (who: string, act: number): BossDef | null => { const r = RIVALS[who]; if (!r || act === 1) return null; return { name: r.name, kimo: false, fan: -1, elite: false, who, cards: act === 0 ? r.cards.slice(0, 2).map(c => ({ ...c, hp: Math.round(c.hp * .85) })) : r.cards }; };
export type FoeType = 'basic' | 'triple' | 'ring' | 'flood' | 'dash' | 'sniper' | 'gift';
/** 三幕：每幕的小兵池、精英池、关底 Boss */
export const ACTS: { name: string; sub: string; foes: FoeType[]; elites: BossDef[]; boss: BossDef }[] = [
  {
    name: '第一幕 · 开播', sub: '今天也来捣乱了', foes: ['basic', 'basic', 'triple', 'ring', 'gift'],
    elites: [
      { name: '复读熊', kimo: false, fan: 16, elite: true, cards: [{ name: '复读「问号环」', hp: 70, time: 25, fire: 'repeat' }] },
      { name: '彩虹熊', kimo: false, fan: 3, elite: true, cards: [{ name: '彩虹「七色应援」', hp: 70, time: 25, fire: 'rainbowFan' }] },
    ],
    boss: { name: '弹幕制造机', kimo: false, fan: 15, elite: false, cards: [{ name: '刷屏「满屏弹幕」', hp: 100, time: 30, fire: 'flood' }, { name: '花符「豆沙色的花」', hp: 120, time: 32, fire: 'flower' }] },
  },
  {
    name: '第二幕 · 熬夜场', sub: '天快亮了', foes: ['flood', 'basic', 'dash', 'triple', 'gift', 'ring'],
    elites: [
      { name: '熬夜kimo熊', kimo: false, fan: 10, elite: true, cards: [{ name: '冲锋「熬夜冲刺」', hp: 90, time: 25, fire: 'charge' }, { name: '织网「弹幕网」', hp: 90, time: 25, fire: 'web' }] },
      { name: '一只普通的熊', kimo: false, fan: 11, elite: true, cards: [{ name: '压迫「弹幕墙」', hp: 90, time: 25, fire: 'wall' }, { name: '加一「+1+1+1」', hp: 90, time: 25, fire: 'plusOne' }] },
    ],
    boss: { name: '戴墨镜的kimo', kimo: false, fan: 7, elite: false, cards: [{ name: '狙击「自机狙」', hp: 120, time: 30, fire: 'snipe' }, { name: '光符「熊猫眼」', hp: 130, time: 34, fire: 'pandaEyes' }, { name: '星符「前方高能」', hp: 130, time: 32, fire: 'highEnergy' }] },
  },
  {
    name: '第三幕 · Kimo熊', sub: '本熊登场', foes: ['sniper', 'triple', 'ring', 'flood', 'dash', 'gift'],
    elites: [
      { name: '今天也来看豆沙', kimo: false, fan: 1, elite: true, cards: [{ name: '星符「星星雨」', hp: 100, time: 28, fire: 'starRain' }, { name: '彩虹「七色应援」', hp: 100, time: 25, fire: 'rainbowFan' }] },
      { name: '小豆保护协会', kimo: false, fan: 8, elite: true, cards: [{ name: '织网「弹幕网」', hp: 100, time: 25, fire: 'web' }, { name: '星符「前方高能」', hp: 100, time: 25, fire: 'highEnergy' }] },
    ],
    boss: { name: 'Kimo熊', kimo: true, fan: -1, elite: false, cards: [{ name: '「打招呼」', hp: 130, time: 30, fire: 'hello' }, { name: '熊猫「回旋」', hp: 150, time: 34, fire: 'spiral2' }, { name: '熊爪「大扫除」', hp: 160, time: 36, fire: 'sweep' }, { name: '「Kimo熊的礼物」', hp: 170, time: 40, fire: 'finale' }] },
  },
];
/** 地图节点 */
export type NodeKind = 'fight' | 'elite' | 'event' | 'shop' | 'rest' | 'boss';
export const NODE_INFO: Record<NodeKind, { name: string; icon: IconKind; text: string; color: string }> = {
  fight: { name: '战斗', icon: 'bolt', text: '一波捣乱的 Kimo熊。打完三选一道具。', color: '#6fa6ee' },
  elite: { name: '精英', icon: 'crown', text: '一只精英熊，会放符卡。打完必掉藏品。', color: '#ffb02e' },
  event: { name: '事件', icon: 'bang', text: '直播间里出了点状况。', color: '#a35cff' },
  shop: { name: '商店', icon: 'paw', text: '用这一场攒的礼物买东西。', color: '#22b573' },
  rest: { name: '休息', icon: 'heart', text: '回一颗心，或者练练主武器。', color: '#ff6b8b' },
  boss: { name: '关底 Boss', icon: 'crown', text: '这一幕的 Boss。', color: '#ff4f86' },
};
/** 每幕 6 步，每步 2–3 个可选的门（最后一步是 Boss） */
export function makeMap(): NodeKind[][] {
  const pick = (pool: NodeKind[], n: number) => { const out: NodeKind[] = []; const p = [...pool]; while (out.length < n && p.length) out.push(p.splice(Math.floor(Math.random() * p.length), 1)[0]); return out; };
  return [
    ['fight'],
    pick(['fight', 'event', 'fight'], 2),
    pick(['elite', 'event', 'shop', 'fight'], 3),
    pick(['fight', 'rest', 'event'], 2),
    pick(['elite', 'fight', 'event', 'shop'], 3),
    pick(['rest', 'shop', 'event'], 2),
    ['boss'],
  ];
}

// ---------- 难度 ----------
export type DiffId = 'easy' | 'normal' | 'hard' | 'lunatic';
/** 学东方的做法：四档速度几乎一样慢，难度来自密度（dens）、花样（符卡里的 lv）和开火节奏（fire） */
export const DIFFS: Record<DiffId, { name: string; en: string; text: string; color: string; lv: number; dens: number; bullet: number; fire: number; hp: number; spawn: number; cap: number; life: number; score: number }> = {
  easy: { name: '轻松', en: 'Easy', text: 'Easy：弹幕又慢又稀，血多两格。适合先熟悉玩法。', color: '#5ac88a', lv: 0, dens: 0.7, bullet: 0.85, fire: 0.85, hp: 0.85, spawn: 0.85, cap: -1, life: 2, score: 0.5 },
  normal: { name: '普通', en: 'Normal', text: 'Normal：弹幕慢，但要认真找缝。', color: '#6fa6ee', lv: 1, dens: 1, bullet: 0.95, fire: 1, hp: 1, spawn: 1, cap: 0, life: 0, score: 1 },
  hard: { name: '困难', en: 'Hard', text: 'Hard：弹更密、花样多一层，速度还是慢的。按住 Shift 慢慢钻。', color: '#ff9f1a', lv: 2, dens: 1.35, bullet: 1, fire: 1.12, hp: 1.12, spawn: 1.15, cap: 1, life: 0, score: 1.6 },
  lunatic: { name: '豆沙船', en: 'Lunatic', text: 'kimo熊大量入侵！警告！警告！（弹幕铺满全屏，靠缝隙过活，血量减少一格）', color: '#e83a5a', lv: 3, dens: 1.75, bullet: 1.05, fire: 1.22, hp: 1.25, spawn: 1.3, cap: 2, life: -1, score: 2.5 },
};
