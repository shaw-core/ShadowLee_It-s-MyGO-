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
export interface BossLike { x: number; y: number; tx: number; ty: number; ang: number; ang2: number; sub: number; slam: number; moveT: number; }
export interface Api {
  W: number; H: number; px: number; py: number;
  shoot(x: number, y: number, ang: number, sp: number, o?: Record<string, unknown>): unknown;
  ring(x: number, y: number, n: number, off: number, sp: number, kind?: string, color?: string): void;
  bars(x: number, y: number, ang: number, sp: number): void;
  beam(x: number, y: number, a: number, warn: number, dur: number, w: number, spin?: number, follow?: boolean): void;
  aimFrom(x: number, y: number): number; alive(b: BossLike): boolean; summon(x: number): void; dropGifts(x: number, n: number): void; slamAt(x: number, y: number): void;
}
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export type Fire = (b: BossLike, s: Api) => number;
export const C: Record<string, Fire> = {
  repeat: (b, s) => { b.ang += 0.17; s.ring(b.x, b.y, 14, b.ang, 130, 'q', '#ffffff'); return 0.45; },
  plusOne: (b, s) => { const a = s.aimFrom(b.x, b.y); for (const o of [-0.4, 0, 0.4]) s.shoot(b.x, b.y, a + o, 280, { kind: 'star', color: '#ffd25a' }); return b.sub % 8 < 5 ? 0.08 : 0.5; },
  flood: (b, s) => {
    if (b.sub % 4 === 0) { const gap = rand(s.H * 0.35, s.H - 100), L = b.sub % 8 === 0; for (let y = 160; y < s.H; y += 32) if (Math.abs(y - gap) > 64) s.bars(L ? -50 : s.W + 50, y, L ? 0 : Math.PI, 170); }
    s.shoot(rand(40, s.W - 40), -10, Math.PI / 2, rand(100, 150), { kind: 'bar' }); return 0.2;
  },
  flower: (b, s) => {
    b.ang += 0.21; b.ang2 -= 0.13;
    for (let i = 0; i < 5; i++) { s.shoot(b.x, b.y, b.ang + i * Math.PI * 2 / 5, 160, { color: '#ff8fb0' }); s.shoot(b.x, b.y, b.ang2 + i * Math.PI * 2 / 5, 130, { color: '#6fa6ee', kind: 'star' }); }
    return 0.1;
  },
  highEnergy: (b, s) => { const o = Math.random() * 6; for (let i = 0; i < 26; i++) s.shoot(b.x, b.y, o + i / 26 * Math.PI * 2, 240, { acc: -280, minSp: 0, reaim: 1.1, color: '#a35cff', kind: 'big' }); return 1.3; },
  web: (b, s) => { b.ang += 0.37; for (let i = 0; i < 6; i++) { const a = b.ang + i * Math.PI / 3; s.shoot(b.x, b.y, a, 150, { spin: 0.9, color: '#22b573' }); s.shoot(b.x, b.y, a, 150, { spin: -0.9, color: '#3d8bff' }); } return 0.28; },
  charge: (b, s) => { b.tx = clamp(s.px, 140, s.W - 140); b.ty = rand(120, 240); b.moveT = 0.5; setTimeout(() => { if (s.alive(b)) s.ring(b.x, b.y, 22, Math.random(), 160, 'dot', '#ff9f1a'); }, 600); return 1.1; },
  snipe: (b, s) => {
    const a = s.aimFrom(b.x, b.y);
    s.beam(b.x, b.y, a, 0.7, 0, 3);
    setTimeout(() => { if (!s.alive(b)) return; for (let i = 0; i < 9; i++) s.shoot(b.x + Math.cos(a) * i * 14, b.y + Math.sin(a) * i * 14, a, 460, { kind: 'star', color: '#ffd25a' }); }, 700);
    s.ring(b.x, b.y, 12, Math.random(), 120, 'dot', '#ff4f86');
    return 1.0;
  },
  pandaEyes: (b, s) => {
    if (b.sub % 6 === 0) for (let i = 0; i < 4; i++) s.beam(b.x, b.y, b.ang2 + i * Math.PI / 2, 1.0, 3.2, 18, 0.45 * (b.sub % 12 ? 1 : -1), true);
    b.ang += 0.5; s.shoot(b.x, b.y, b.ang, 140, { kind: 'q', color: '#fff' }); s.shoot(b.x, b.y, b.ang + Math.PI, 140, { kind: 'q', color: '#fff' });
    return 0.3;
  },
  starRain: (b, s) => { for (let i = 0; i < 3; i++) s.shoot(rand(30, s.W - 30), -10, Math.PI / 2 + rand(-0.15, 0.15), rand(120, 170), { kind: 'star', color: '#ffd25a', split: rand(1.6, 3) }); return 0.16; },
  spiral2: (b, s) => { b.ang += 0.26; b.ang2 -= 0.26; for (let k = 0; k < 3; k++) { s.shoot(b.x, b.y, b.ang + k * Math.PI * 2 / 3, 180, { color: '#ff4f86' }); s.shoot(b.x, b.y, b.ang2 + k * Math.PI * 2 / 3, 180, { color: '#ffffff', kind: 'q' }); } return 0.07; },
  hello: (b, s) => { const a = s.aimFrom(b.x, b.y); for (let i = -4; i <= 4; i++) s.shoot(b.x, b.y + 40, a + i * 0.13, 190, { color: '#ff4f86' }); if (b.sub % 5 === 0) s.summon(b.x); return 0.8; },
  sweep: (b, s) => {
    if (b.sub % 2) { b.slam = 0.7; s.slamAt(s.px, s.py); return 1.1; }
    const a = s.aimFrom(b.x, b.y); s.beam(b.x, b.y + 30, a - 0.9, 0.8, 1.6, 22, 0.55, true); s.beam(b.x, b.y + 30, a + 0.9, 0.8, 1.6, 22, -0.55, true); return 2.0;
  },
  finale: (b, s) => {
    b.ang += 0.19;
    for (let i = 0; i < 8; i++) s.shoot(b.x, b.y, b.ang + i * Math.PI / 4, 150 + (b.sub % 3) * 30, { color: i % 2 ? '#ffd25a' : '#ff8fb0', kind: i % 2 ? 'star' : 'dot' });
    if (b.sub % 10 === 0) s.dropGifts(rand(80, s.W - 80), 3);
    return 0.12;
  },
  /** 精英：彩虹扇 */
  rainbowFan: (b, s) => { const a = s.aimFrom(b.x, b.y); const cols = ['#ff4f86', '#ff9f1a', '#ffd25a', '#22b573', '#3d8bff', '#a35cff']; for (let i = 0; i < 11; i++) s.shoot(b.x, b.y, a + (i - 5) * 0.11, 200 + (i % 2) * 40, { color: cols[i % 6] }); return 0.6; },
  /** 精英：弹幕墙往下压，中间开口左右摆 */
  wall: (b, s) => { const gapX = s.W / 2 + Math.sin(b.sub * 0.35) * s.W * 0.33; for (let x = 20; x < s.W; x += 70) if (Math.abs(x - gapX) > 90) s.shoot(x, -10, Math.PI / 2, 150, { kind: 'bar' }); return 0.55; },
};

export interface Card { name: string; hp: number; time: number; fire: string; }
export interface BossDef { name: string; kimo: boolean; fan: number; elite: boolean; cards: Card[]; }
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
/** bullet 弹速、fire 开火频率、hp 敌人血量、spawn 刷怪速度、cap 同屏杂兵上限增减、life 血量增减、score 得分倍率 */
export const DIFFS: Record<DiffId, { name: string; en: string; text: string; color: string; bullet: number; fire: number; hp: number; spawn: number; cap: number; life: number; score: number }> = {
  // 对齐东方 Project 的 Easy / Normal / Hard / Lunatic：难度主要体现在弹幕的密度和速度上，敌人血量差得不多
  easy: { name: '轻松', en: 'Easy', text: 'Easy：弹幕又慢又稀，血多两格。适合先熟悉玩法。', color: '#5ac88a', bullet: 0.85, fire: 0.85, hp: 0.85, spawn: 0.9, cap: -1, life: 2, score: 0.5 },
  normal: { name: '普通', en: 'Normal', text: 'Normal：要认真躲的标准难度。', color: '#6fa6ee', bullet: 1.1, fire: 1.35, hp: 1, spawn: 1.1, cap: 0, life: 0, score: 1 },
  hard: { name: '困难', en: 'Hard', text: 'Hard：弹更快更密，需要背板和擦弹。', color: '#ff9f1a', bullet: 1.25, fire: 1.7, hp: 1.15, spawn: 1.25, cap: 1, life: 0, score: 1.6 },
  lunatic: { name: '豆沙船', en: 'Lunatic', text: 'kimo熊大量入侵！警告！警告！（弹幕速度与密度大幅上升，血量减少一格）', color: '#e83a5a', bullet: 1.4, fire: 2.1, hp: 1.3, spawn: 1.45, cap: 2, life: -1, score: 2.5 },
};
