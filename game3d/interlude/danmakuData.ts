// ============================================================
// 厕所大战的内容表：主武器、道具、藏品、流派、事件、符卡、章节、关卡、Boss、地图
//
// 一局三层，每层从几个章节里随机抽一个；每个章节有自己的背景、关卡池、精英和两三个 Boss。
// 第三层走哪条路，看这一局怎么打过来的：
//   · 默认：Kimo熊                     → 结局「今天就播到这里」
//   · 有人敲门时去开过两次              → 小室在门外   → 结局「门外」
//   · 动静到过顶                        → 直播间塌了   → 结局「塌了」
//   · 打赢精英后收下三封信，再打赢 Kimo熊 → 结局「下播以后」
// 动静（0–10）：开麦、精英、吵闹的选择会涨；安静打完一关会降。越高人越多、礼物越多，弹也越多。
//
// 数值：伤害 = 主武器基准 × (1 + 常驻加成之和) × (1 + 条件加成之和)，同类相加不相乘；敌人血量按层涨，和一般构筑的成长对齐。
// 台词在 danmakuTalk.ts。
// ============================================================
import type { IconKind } from './icons';

export type Tag = '星星' | '激光' | '音波' | '次元' | '擦弹' | '礼物' | '连击' | '小室' | '安静' | '吵闹' | '防御' | '通用' | '风险';
export type WeaponId = 'star' | 'laser' | 'wave';
export const WEAPONS: Record<WeaponId, { name: string; icon: IconKind; text: string; evo: string; evoRelic: string; evoText: string; tag: Tag }> = {
  star: { name: '星星', icon: 'star', tag: '星星', text: '往前直线打蓝色星星，伤害最高。默认「散射」：两侧有斜射副弹，升级多一列、副弹更多。按 E 切成「集中」：收成一束、能穿透，没有副弹。', evo: '流星群', evoRelic: 'chaser', evoText: '星星打中敌人后裂成三颗追踪星。' },
  laser: { name: '激光', icon: 'bolt', tag: '激光', text: '一直往前照的光束，瞬间命中、穿透一路上所有敌人。升级更粗更痛。按 E 切成「三叉」：三道细光束扫一片，每道伤害低。', evo: '七色棱镜', evoRelic: 'prism', evoText: '光束分成三道扇形。' },
  wave: { name: '音波', icon: 'mic', tag: '音波', text: '往正前方推出扇形音波，一道能打中一排敌人，射程全屏。按 E 切成船头的音墙，挡住小弹（长条弹、大弹不行），但这时不出伤害；再按 E 切回来。', evo: '全场开麦', evoRelic: 'goldmic', evoText: '每 3 秒一次全屏音波，震碎所有弹幕。' },
};

export interface ItemDef { id: string; name: string; icon: IconKind; text: string; tags: Tag[]; kind: 'item' | 'relic'; rarity: 1 | 2 | 3; max?: number; weapon?: WeaponId; }
const item = (id: string, name: string, icon: IconKind, text: string, tags: Tag[], rarity: 1 | 2 | 3 = 1, max = 3): ItemDef => ({ id, name, icon, text, tags, kind: 'item', rarity, max });
const relic = (id: string, name: string, icon: IconKind, text: string, tags: Tag[], rarity: 1 | 2 | 3 = 2, weapon?: WeaponId): ItemDef => ({ id, name, icon, text, tags, kind: 'relic', rarity, weapon });
export const ITEMS: ItemDef[] = [
  // ---- 道具（可叠加）----
  item('wup', '主武器强化', 'play', '主武器升一级（最高 5 级）。', ['通用'], 1, 4),
  item('dmg', '更有力', 'bolt', '所有伤害 +20%。', ['通用'], 1, 5),
  item('rate', '手速', 'alarm', '攻击速度 +12%。', ['通用'], 1, 4),
  item('multi', '双声道', 'double', '星星多一列 / 激光更粗 / 音波更宽。', ['星星', '激光', '音波'], 2, 3),
  item('catgun', '猫爪僚机', 'cat', '多一只绕着你飞、自动瞄准的猫爪。', ['小室'], 2, 3),
  item('light', '补光灯', 'light', '擦弹范围 +30%，擦弹热度翻倍。', ['擦弹'], 1, 3),
  item('grazedmg', '刀尖上跳舞', 'spread', '每次擦弹，3 秒内伤害 +2%（最多 +40%）。', ['擦弹'], 2, 2),
  item('warpcd', '次元充能', 'window', '次元转移冷却 -20%。', ['次元'], 1, 3),
  item('warplong', '次元延时', 'window', '转移走的弹幕晚 1.5 秒才回来。', ['次元'], 1, 2),
  item('tip', '打赏', 'paw', '每个礼物多算 1 个。', ['礼物'], 2, 2),
  item('magnet', '人气', 'magnet', '礼物从很远就会飞过来。', ['礼物'], 1, 2),
  item('combo', '连击加速', 'double', '每 10 连击，攻击速度 +8%（最多 +40%）。', ['连击'], 2, 2),
  item('iframe', '降噪耳机', 'phones', '被砸中后无敌更久。', ['防御', '安静'], 1, 3),
  item('pillow', '熊猫抱枕', 'panda', '挡下一次伤害（可叠）。', ['防御'], 1, 9),
  item('voice', '再开一次麦', 'mic', '开麦次数 +1。', ['吵闹'], 1, 9),
  item('swift', '滑轮椅', 'chair', '移动速度 +12%。', ['通用'], 1, 3),
  item('foam', '隔音棉', 'foam', '动静 -2；每关第一次开麦不算动静（叠一层多算一次）。', ['安静'], 1, 3),
  item('whisper', '小声说话', 'whisper', '动静不超过 3 时，伤害 +15%。', ['安静'], 2, 3),
  item('loud', '放开嗓子', 'horn', '动静每有 1 点，伤害 +2.5%。', ['吵闹'], 2, 3),
  item('amp', '扩音器', 'horn', '开麦的伤害 +80%。', ['吵闹'], 1, 3),
  item('snack', '夜宵', 'bowl', '每打完 3 关，回一颗心。', ['防御'], 2, 2),
  item('focusup', '认真起来', 'eye', '按住 Shift 时，伤害 +15%。', ['通用', '擦弹'], 1, 3),
  item('warmup', '开嗓', 'note', '技能冷却 -15%。', ['通用'], 1, 3),
  item('crit', '高光时刻', 'scissors', '8% 几率打出双倍伤害。', ['通用'], 2, 4),
  // ---- 藏品（永久被动，每样只能有一个）----
  relic('chaser', '追星手环', 'eye', '星星会拐弯追敌人。【星星满级后进化成「流星群」】', ['星星'], 2, 'star'),
  relic('prism', '棱镜', 'light', '激光打死敌人时迸出两颗星星。【激光满级后进化成「七色棱镜」】', ['激光'], 2, 'laser'),
  relic('goldmic', '金麦克风', 'mic', '开麦后 4 秒内伤害 +100%。【音波满级后进化成「全场开麦」】', ['音波', '吵闹'], 2, 'wave'),
  relic('halftone', '漫画网点', 'window', '在漫画次元里的弹幕会伤害它们穿过的敌人。', ['次元'], 3),
  relic('echo', '次元回响', 'paw', '转移走的弹幕回来时，40% 变成礼物。', ['次元', '礼物'], 2),
  relic('twowarp', '双重转移', 'window', '次元转移可以存两次。', ['次元'], 2),
  relic('rewind', '倒带', 'rewind', '次元转移后 4 秒内，伤害 +50%。', ['次元'], 2),
  relic('grazeking', '弹幕之王', 'star', '每擦弹 5 次，自动射出一圈追踪星。', ['擦弹'], 3),
  relic('edgeball', '擦边球', 'spread', '擦弹范围 +50%，每次擦弹掉一个礼物。', ['擦弹', '礼物'], 2),
  relic('giftrain', '礼物雨', 'paw', '每收 80 个礼物，免费开一次麦（不算动静）。', ['礼物'], 3),
  relic('luckycat', '招财熊猫', 'panda', '敌人掉的礼物 +50%。', ['礼物'], 2),
  relic('jar', '存钱罐', 'panda', '每打完一关，礼物 +10%（最多 +25）。', ['礼物'], 1),
  relic('coupon', '优惠券', 'coupon', '商店打八折，换货免费一次。', ['礼物'], 1),
  relic('repeater', '复读机', 'bang', '每 15 连击放出一圈星星。', ['连击'], 2),
  relic('keepcombo', '连击不断', 'alarm', '连击中断时间翻倍，被砸中只掉一半连击。', ['连击'], 2),
  relic('playlist', '歌单', 'note', '技能冷却 -20%；放完技能 5 秒内攻击速度 +30%。', ['连击'], 2),
  relic('catclub', '猫耳应援团', 'cat', '多两只猫爪僚机，僚机伤害 +50%。', ['小室'], 3),
  relic('orange', '剥好的橘子', 'orange', '心的上限 +1，每打完一个 Boss 回满。', ['防御', '小室'], 2),
  relic('cup', '小室的杯子', 'cup', '有人敲门时去开门，多回一颗心、多 20 礼物。', ['小室', '安静'], 1),
  relic('crown', '马桶王冠', 'crown', '满血时伤害 +35%。', ['通用'], 2),
  relic('clipper', '切片剪刀', 'scissors', '双倍伤害的几率 +12%，而且变成 2.5 倍。', ['通用'], 2),
  relic('table', '折叠桌', 'table', '被砸中时，附近的弹幕全部震碎。', ['防御', '吵闹'], 2),
  relic('curtain', '浴帘', 'curtain', '每关开始时有一层浴帘，挡下第一次伤害。', ['防御', '安静'], 3),
  relic('nightlight', '小夜灯', 'bulb', '动静不超过 3 时，所有弹幕慢 10%。', ['安静', '擦弹'], 2),
  relic('slippers', '棉拖鞋', 'slipper', '移动速度 +8%；每打完一关，动静再降 1。', ['安静'], 1),
  relic('party', '全场起立', 'horn', '每次开麦后 6 秒，攻击速度 +40%。', ['吵闹'], 2),
  relic('megaphone', '大喇叭', 'horn', '开麦次数 +2，开麦伤害翻倍，动静也多涨 1。', ['吵闹', '风险'], 2),
  relic('letterbox', '信箱', 'letter', '收下信的时候，藏品也照样拿。', ['小室'], 3),
  relic('knock', '隔壁的敲墙声', 'door', '动静 7 以上时伤害 +50%。', ['吵闹', '风险'], 2),
  relic('comeback', '最后一口气', 'heart', '只剩一颗心时，伤害 +50%。', ['风险'], 2),
  relic('glass', '玻璃大炮', 'bolt', '伤害 ×1.7，但心的上限变成 1。', ['风险'], 3),
  relic('nightowl', '熬夜', 'alarm', '精英多掉一个藏品，但敌人的弹幕快 10%。', ['风险'], 2),
];
export const ITEM = Object.fromEntries(ITEMS.map(i => [i.id, i])) as Record<string, ItemDef>;
/** 流派加成：同一标签凑满 3 件 */
export const SETS: Partial<Record<Tag, { name: string; text: string }>> = {
  次元: { name: '次元行者', text: '次元转移时，周围 3 秒变慢动作。' },
  擦弹: { name: '刀尖舞者', text: '每擦弹 40 次得到一个护盾。' },
  礼物: { name: '榜一大哥', text: '礼物自动飞过来；每收一个礼物伤害 +0.2%（最多 +40%）。' },
  连击: { name: '人气爆棚', text: '20 连击以上，攻击速度 +60%。' },
  小室: { name: '两个人的直播', text: '猫爪僚机改成发射激光。' },
  安静: { name: '深夜电台', text: '不开麦的每一秒，伤害慢慢涨（最多 +40%），开麦清零。' },
  吵闹: { name: '小型演唱会', text: '开麦 1.5 秒后，自动再震一次（伤害一半，不算动静）。' },
  星星: { name: '星星流', text: '星星伤害 +30%。' }, 激光: { name: '激光流', text: '激光伤害 +30%。' }, 音波: { name: '音波流', text: '音波伤害 +30%。' },
};

// ============================================================
// 事件（地图上的「？」）。act 用逗号连着几件事：noise+2 / heal1 / gifts-20 / item:foam / relic:orange / letter / …
// ============================================================
export interface EventOpt { label: string; text: string; act: string; }
export interface EventDef { id: string; title: string; icon: IconKind; text: string; opts: EventOpt[]; /** 动静至少 / 至多多少才会遇到 */ min?: number; max?: number; }
export const EVENTS: EventDef[] = [
  { id: 'lag', title: '网线又松了', icon: 'wifi', text: '画面开始一卡一卡的。', opts: [
    { label: '硬着头皮播', text: '下一关画面会卡，打完 +40 礼物', act: 'laggy' }, { label: '去插好', text: '弯腰的时候撞到桌子，动静 +1，开麦 +1', act: 'noise+1,voice' }] },
  { id: 'box', title: '门口有个快递', icon: 'jar', text: '封条上有个爪印，摇起来叮当响。', opts: [
    { label: '拆开', text: '随机一个藏品，好坏不一定', act: 'randrelic' }, { label: '先放着', text: '+30 礼物', act: 'gifts+30' }] },
  { id: 'dm', title: '一条很长的私信', icon: 'heart', text: '「我有个好东西想给你，不过你得先答应我早点睡。」', opts: [
    { label: '答应', text: '心的上限 -1，挑一个稀有藏品', act: 'raredeal' }, { label: '「我考虑一下」', text: '+15 礼物', act: 'gifts+15' }] },
  { id: 'lottery', title: '抽奖', icon: 'star', text: '弹幕里全是「抽我抽我」。', opts: [
    { label: '自己也抽一次', text: '花 30 礼物，一半机会拿到同一个道具两份', act: 'gamble' }, { label: '把奖抽给别人', text: '开麦 +1，动静 +1', act: 'voice,noise+1' }] },
  { id: 'practice', title: '先练一会儿', icon: 'note', text: '下一波还没来，对着瓷砖练练。', opts: [
    { label: '练主武器', text: '主武器升一级', act: 'wup' }, { label: '练新招', text: '学一个新技能', act: 'skill' }] },
  { id: 'cat', title: '楼下的猫跑进来了', icon: 'cat', text: '它在马桶盖上踩来踩去，不肯下来。', opts: [
    { label: '让它待着', text: '得到「猫爪僚机」', act: 'item:catgun' }, { label: '抱去客厅', text: '得到「熊猫抱枕」，动静 -1', act: 'item:pillow,noise-1' }] },
  { id: 'peel', title: '隔音棉翘起来了', icon: 'foam', text: '右上角那块，胶带已经没什么黏性了。', opts: [
    { label: '按回去，多贴两条', text: '动静 -3', act: 'noise-3' }, { label: '撕下来垫腰', text: '得到「熊猫抱枕」两个，动静 +2', act: 'item:pillow,item:pillow,noise+2' }] },
  { id: 'bulb', title: '灯泡闪了两下', icon: 'bulb', text: '然后就不亮了。', opts: [
    { label: '用屏幕的光播', text: '下一关很暗，打完 +40 礼物', act: 'dark' }, { label: '拿手机照着', text: '得到「补光灯」', act: 'item:light' }] },
  { id: 'wobble', title: '桌子在晃', icon: 'table', text: '横在马桶上的小折叠桌，有一条腿没完全撑开。', opts: [
    { label: '垫一张纸', text: '动静 -1，回一颗心', act: 'noise-1,heal1' }, { label: '用膝盖顶着', text: '得到「更有力」，动静 +2', act: 'item:dmg,noise+2' }] },
  { id: 'song', title: '有人点歌', icon: 'note', text: '是一首你会唱、但是有高音的歌。', opts: [
    { label: '唱', text: '+45 礼物，动静 +2', act: 'gifts+45,noise+2' }, { label: '哼一小段', text: '技能冷却 -15%，动静不变', act: 'item:warmup' }] },
  { id: 'name', title: '念错了名字', icon: 'letter', text: '那个字原来不念那个音。弹幕停了一下，然后开始刷「哈哈哈」。', opts: [
    { label: '好好念一遍', text: '收到 TA 的一封信', act: 'letter' }, { label: '假装没念错', text: '+25 礼物', act: 'gifts+25' }] },
  { id: 'sleepy', title: '有一点困', icon: 'bed', text: '头靠在瓷砖上，凉凉的，很舒服。', opts: [
    { label: '眯一小会儿', text: '回一颗心，动静 -1', act: 'heal1,noise-1' }, { label: '用冷水洗脸', text: '得到「认真起来」', act: 'item:focusup' }] },
  { id: 'wall', title: '隔壁敲了敲墙', icon: 'door', min: 5, text: '咚、咚。停了一会儿，又是一声咚。', opts: [
    { label: '小声说「对不起」', text: '动静 -4', act: 'noise-4' }, { label: '也敲两下', text: '动静 +2，挑一个藏品', act: 'noise+2,relicpick' }] },
  { id: 'hush', title: '忽然安静了', icon: 'whisper', max: 2, text: '没人说话，也没人走。人数还在那里。', opts: [
    { label: '陪大家安静一会儿', text: '收到一封信', act: 'letter' }, { label: '讲个笑话', text: '+20 礼物，动静 +1', act: 'gifts+20,noise+1' }] },
  { id: 'swap', title: '以物换物', icon: 'coupon', text: '有只熊抱着个纸箱，说想跟你换。', opts: [
    { label: '换一个', text: '随机一个藏品换成更好的', act: 'swap' }, { label: '不换', text: '它把纸箱里的 20 礼物倒给了你', act: 'gifts+20' }] },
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

  // ---- 第一层的新 Boss ----
  /** 有点害羞：一圈小爱心，朝你的那一面总是空着 */
  shy: (b, s) => { const a = s.aimFrom(b.x, b.y); gapRing(b, s, s.n(20), a, 0.46, 72, { color: '#ffb7cc', shape: 'heart' }); if (s.tier) for (const k of [-1, 1]) for (let i = 0; i < 1 + s.tier; i++) s.shoot(b.x, b.y, a + k * (0.55 + i * 0.16), 92, { kind: 'q', color: '#ffffff' }); return 1.3; },
  /** 坐前排：一排排座位从上面放下来，每排空着一个位子 */
  seats: (b, s) => { const gap = clamp(s.px + rand(-190, 190), 110, s.W - 110), st = 62 - s.tier * 4; for (let x = 24; x < s.W; x += st) if (Math.abs(x - gap) > 84) s.shoot(x, -12, Math.PI / 2, 66, { kind: 'dot', shape: 'q', color: '#ffd9e6' }); if (b.sub % 2) s.ring(b.x, b.y, s.n(9), b.sub * .3, 58, 'dot', '#ff8fb0'); return 1.55; },
  /** 回声：一圈弹飞出去，停一下，再原路回来 */
  echoBack: (b, s) => { b.ang += 0.29; const n = s.n(17); for (let i = 0; i < n; i++) s.shoot(b.x, b.y, b.ang + i / n * TAU, 124, { acc: -46, minSp: -74, kind: 'q', color: b.sub % 2 ? '#ffffff' : '#9fd8ff' }); return 1.7; },
  /** 学你：你刚才站过的地方，过一会儿开出一小圈 */
  copycat: (b, s) => { const x = s.px, y = s.py; s.after(1.3, () => { if (!s.alive(b)) return; const n = s.n(9); for (let i = 0; i < n; i++) s.shoot(x + Math.cos(i / n * TAU) * 26, y + Math.sin(i / n * TAU) * 26, i / n * TAU, 58, { color: '#c9a8ff', ghost: 0.75 }); }); const a = s.aimFrom(b.x, b.y); for (let k = -1; k <= 1; k++) s.shoot(b.x, b.y, a + k * 0.3, 86, { kind: 'star', color: '#ffd25a' }); return 0.95; },
  /** 咚咚咚：三声敲门，三圈环，然后等一会儿 */
  knock: (b, s) => { const k = b.sub % 4; if (k === 3) return 1.5; s.ring(b.x, b.y, s.n(15), b.sub * 0.21, 96 - k * 12, k === 1 ? 'q' : 'dot', ['#ff9f5a', '#ffffff', '#ff6f8a'][k]); if (s.tier > 1) s.ring(b.x, b.y, s.n(8), -b.sub * .3, 60, 'star', '#ffd25a'); return 0.34; },
  /** 漏水：几根水管轮流往下滴，水花从地上溅起来 */
  pipes: (b, s) => { const m = 5 + s.tier, i = (b.sub * 3) % m, x = (i + 0.5) / m * s.W + rand(-14, 14); for (let k = 0; k < 4; k++) s.shoot(x + rand(-5, 5), -10 - k * 26, Math.PI / 2, 40, { shape: 'drop', color: k ? '#8fd4ff' : '#ffffff', acc: 26, maxSp: 98 }); if (b.sub % 4 === 0) for (let k = -2 - s.tier; k <= 2 + s.tier; k++) s.shoot(x, s.H + 6, -Math.PI / 2 + k * 0.24, 92, { acc: -34, minSp: 26, shape: 'drop', color: '#bfeaff' }); return 0.5; },
  /** 扳手：四条长臂慢慢拧 */
  wrench: (b, s) => { b.ang += b.sub % 40 < 20 ? 0.09 : -0.09; const m = 3 + (s.tier > 1 ? 1 : 0); for (let i = 0; i < m; i++) s.shoot(b.x, b.y, b.ang + i * TAU / m, 92, { kind: 'dot', shape: 'plus', color: i % 2 ? '#ffd25a' : '#dfe8ff' }); if (b.sub % 9 === 0) s.ring(b.x, b.y, s.n(11), b.ang, 60, 'dot', '#8fd4ff'); return 0.17; },
  /** 隔音棉：一大块一大块掉下来，落到一半碎成小块 */
  foamRain: (b, s) => { for (let i = 0; i < s.n(1.2); i++) s.shoot(rand(60, s.W - 60), -14, Math.PI / 2 + rand(-0.12, 0.12), rand(52, 70), { kind: 'big', color: '#8a7cc8', split: rand(3.2, 5.6), petals: Math.min(9, s.n(6)), shape: 'shard' }); if (b.sub % 3 === 0) s.ring(b.x, b.y, s.n(10), b.sub, 62, 'dot', '#d9d0ff'); return 0.72; },
  /** 胶带：斜着拉过来的一长条，中间有断口 */
  tape: (b, s) => { const L = b.sub % 2 ? 1 : -1, n = 15 + s.tier * 2, hole = Math.floor(rand(4, n - 4)); for (let i = 0; i < n; i++) if (Math.abs(i - hole) > 1) s.shoot(s.W / 2 - L * (s.W / 2 + 30) + L * i * 12, -20 - i * 44 + 120, L > 0 ? 0.62 : Math.PI - 0.62, 80, { kind: 'dot', shape: 'slice', color: i % 2 ? '#ffe08a' : '#ffc95a' }); return 1.7; },

  // ---- 第二层的新 Boss ----
  /** 作业本：横线一行行往下，竖线留出格子 */
  homework: (b, s) => { const off = (b.sub % 2) * 46; if (b.sub % 2) for (let x = off; x < s.W; x += 118 - s.tier * 10) for (let k = 0; k < 3; k++) s.shoot(x, -10 - k * 24, Math.PI / 2, 74, { kind: 'dot', shape: 'dart', color: '#8fc2ff' }); else { const gap = rand(140, s.W - 140); for (let x = 20; x < s.W; x += 56) if (Math.abs(x - gap) > 92) s.shoot(x, -10, Math.PI / 2, 74, { kind: 'dot', color: '#ff8fa0' }); } return 1.2; },
  /** 橡皮：几颗大弹弹来弹去，擦掉的地方留下碎屑 */
  eraser: (b, s) => { const a = s.aimFrom(b.x, b.y); for (let i = 0; i < 1 + (s.tier > 1 ? 1 : 0); i++) s.shoot(b.x, b.y, a + rand(-0.7, 0.7), 98, { kind: 'big', color: '#ff9fc0', bounce: 2, split: 5, petals: 6 }); if (b.sub % 2) s.ring(b.x, b.y, s.n(12), b.sub * 0.4, 64, 'dot', '#ffffff'); return 1.05; },
  /** 南瓜：滚出来的大南瓜，裂开是一圈南瓜子 */
  pumpkin: (b, s) => { b.ang += 0.9; const m = 2 + (s.tier > 1 ? 1 : 0); for (let i = 0; i < m; i++) s.shoot(b.x, b.y, Math.PI / 2 + Math.sin(b.ang + i * TAU / m) * 1.15, 82, { kind: 'big', color: '#ff8a2c', split: 2.6, petals: Math.min(12, s.n(8)), shape: 'big' }); if (b.sub % 2) s.shoot(b.x, b.y, s.aimFrom(b.x, b.y), 92, { kind: 'star', color: '#8fdc7a' }); return 1.25; },
  /** 藤蔓：两股卷着长出来的藤，隔一段开一片叶子 */
  vine: (b, s) => { b.ang += 0.31; const m = 2 + s.tier; for (let i = 0; i < m; i++) for (const d of [-1, 1]) s.shoot(b.x, b.y, b.ang * d + i * TAU / m, 86, { spin: 0.7 * d, spinT: 2.6, shape: b.sub % 5 ? 'scale' : 'clover', kind: b.sub % 5 ? 'dot' : 'star', color: b.sub % 5 ? '#5fc26a' : '#ffb02e' }); return 0.34; },
  /** 果冻：环的边一鼓一鼓的 */
  wobble: (b, s) => { b.ang += 0.5; const n = s.n(26); for (let i = 0; i < n; i++) { const q = i / n * TAU; s.shoot(b.x, b.y, q, 60 + 15 * Math.sin(3 * q + b.ang), { sway: 16, swayP: q, color: i % 2 ? '#8fdcff' : '#c8f4ff', shape: i % 2 ? 'dot' : 'drop' }); } return 1.35; },
  /** 吊瓶：一滴一滴，滴到一半散成小水珠 */
  ivdrip: (b, s) => { const m = 6 + s.tier, i = b.sub % m, x = (((i * 5) % m) + 0.5) / m * s.W; s.shoot(x, 40, Math.PI / 2, 34, { kind: 'big', color: '#b48cff', acc: 22, maxSp: 88, split: rand(3.4, 5), petals: Math.min(9, s.n(6)) }); if (b.sub % 2) { const a = s.aimFrom(b.x, b.y); for (let k = -1; k <= 1; k++) s.shoot(b.x, b.y, a + k * 0.34, 78, { kind: 'dot', shape: 'capsule', color: k ? '#ffffff' : '#ff8fb0' }); } return 0.5; },
  /** 创可贴：一个个十字慢慢飘过来 */
  plaster: (b, s) => { const a = s.aimFrom(b.x, b.y) + rand(-0.5, 0.5); for (let i = -2; i <= 2; i++) { const c = Math.cos(a), q = Math.sin(a); s.shoot(b.x + c * i * 21, b.y + q * i * 21, a, 74, { shape: 'cross', color: '#ffd0a8' }); if (i) s.shoot(b.x - q * i * 21, b.y + c * i * 21, a, 74, { shape: 'cross', color: '#ffd0a8' }); } if (b.sub % 3 === 0) s.ring(b.x, b.y, s.n(14), b.sub * .7, 62, 'dot', '#9ff0d8'); return 0.8; },
  /** 扫帚：一把扇形从左扫到右，再扫回来 */
  broom: (b, s) => { b.ang = Math.PI / 2 + Math.sin(b.sub * 0.075) * 1.25; for (let k = 0; k < 2 + (s.tier > 1 ? 1 : 0); k++) s.shoot(b.x + Math.cos(b.ang) * k * 22, b.y + Math.sin(b.ang) * k * 22, b.ang + (k - 1) * 0.05, 100 - k * 9, { kind: b.sub % 4 ? 'dot' : 'star', shape: b.sub % 4 ? 'scale' : 'maple', color: b.sub % 4 ? '#e8d2a0' : '#ff7a3c' }); return 0.11; },
  /** 雪：慢慢地、左右晃着落下来 */
  snow: (b, s) => { for (let i = 0; i < s.n(2); i++) s.shoot(rand(-20, s.W + 20), -10, Math.PI / 2 + rand(-0.1, 0.1), rand(40, 66), { color: '#ffffff', kind: i % 4 ? 'dot' : 'q', sway: 34, swayP: rand(0, 6) }); if (b.sub % 6 === 0) gapRing(b, s, s.n(20), s.aimFrom(b.x, b.y), 0.32, 74, { color: '#9fd0ff', kind: 'star' }); return 0.32; },

  // ---- 塌掉的直播间 ----
  /** 折叠桌：两条光从两边合过来，正下方总留着一道缝 */
  tableFold: (b, s) => { if (b.sub % 3 === 1) { s.beam(b.x, b.y, 0.12, 1.3, 3.2, 22, 0.36, true); s.beam(b.x, b.y, Math.PI - 0.12, 1.3, 3.2, 22, -0.36, true); } s.ring(b.x, b.y, s.n(13), b.sub * 0.37, 68, 'dot', '#ffd9a0'); return 1.55; },
  /** 四面墙往中间挤 */
  cavein: (b, s) => { const c = s.W / 2 + Math.sin(b.sub * 0.17) * s.W * 0.24, w = 190 - s.tier * 16; for (const d of [-1, 1]) for (let k = 0; k < 4; k++) s.shoot(c + d * (w + k * 66), -12 - (k % 2) * 26, Math.PI / 2, 82, { kind: k % 2 ? 'big' : 'dot', shape: k % 2 ? 'big' : 'shard', color: k % 2 ? '#7d70bd' : '#cfc6ff' }); if (b.sub % 5 === 0) for (let k = -1; k <= 1; k++) s.shoot(b.x, b.y, s.aimFrom(b.x, b.y) + k * 0.42, 80, { kind: 'star', color: '#ffd25a' }); return 0.62; },
  /** 全倒下来了：棉、胶带、桌腿一起 */
  collapse: (b, s) => { b.ang += 0.23; const m = 3 + s.tier; for (let i = 0; i < m; i++) s.shoot(b.x, b.y, b.ang + i * TAU / m, 78, { shape: 'shard', color: i % 2 ? '#a99cf0' : '#ffe08a' }); if (b.sub % 7 === 0) for (let i = 0; i < 2 + s.tier; i++) s.shoot(rand(60, s.W - 60), -14, Math.PI / 2, rand(54, 74), { kind: 'big', color: '#8a7cc8', split: rand(3, 5), petals: 6 }); return 0.24; },

  // ---- 门外 ----
  /** 门缝里的光：两扇门慢慢开合，光从中间漏下来 */
  doorlight: (b, s) => { const c = s.W / 2 + Math.sin(b.sub * 0.09) * s.W * 0.22, w = 150 + Math.sin(b.sub * 0.21) * 46 - s.tier * 8; for (const d of [-1, 1]) for (let k = 0; k < 3 + (s.tier > 1 ? 1 : 0); k++) s.shoot(c + d * (w + k * 72), -10, Math.PI / 2, 84, { kind: 'bar', upright: true, color: k ? '#ffcf8a' : '#fff2d0' }); if (b.sub % 4 === 0) { const x = clamp(c + rand(-60, 60), 80, s.W - 80); s.shoot(b.x, b.y, Math.atan2(420, x - b.x), 70, { kind: 'big', color: '#ff9f1a', split: 3, petals: Math.min(9, s.n(6)), shape: 'slice' }); } return 0.7; },

  // ---- 下播以后：不是来打你的，看着就好 ----
  lullaby: (b, s) => { b.ang += 0.17; const n = s.n(18), d = b.sub % 2 ? 1 : -1; for (let i = 0; i < n; i++) s.shoot(b.x, b.y, b.ang * d + i / n * TAU, 56, { spin: 0.2 * d, spinT: 6, shape: i % 3 ? 'petal' : 'note', kind: i % 3 ? 'dot' : 'star', color: ['#ffc9dc', '#ffe6a8', '#bfe0ff'][b.sub % 3] }); return 1.15; },
  goodnight: (b, s) => { b.ang += 0.045; const m = 5 + s.tier; for (let i = 0; i < m; i++) { const q = b.ang + i * TAU / m; s.shoot(b.x + Math.cos(q) * 70, b.y + Math.sin(q) * 70, q + Math.PI / 2 * (i % 2 ? 1 : -1) * 0.5, 62, { shape: 'star', kind: 'star', color: i % 2 ? '#ffe08a' : '#ffffff' }); } if (b.sub % 14 === 0) { const n = s.n(22); for (let i = 0; i < n; i++) { const t = i / n * TAU; s.shoot(b.x, b.y, t, 40 + 24 * (1 - Math.sin(t)) * (0.6 + Math.abs(Math.cos(t)) * 0.5), { shape: 'heart', color: '#ff9fc0' }); } } return 0.3; },
};

export interface Card { name: string; hp: number; time: number; fire: string; /** 打不掉，撑到时间就行 */ survive?: boolean; }
/** look：画面上用哪个模型（不写 = 小熊团子）。gear：小熊头上戴什么。talk：danmakuTalk.ts 里的台词 */
export interface BossDef { name: string; title?: string; kimo: boolean; fan: number; elite: boolean; cards: Card[]; /** 选了对手时，Boss 是哪个角色 */ who?: string; look?: 'pumpkin' | 'jelly' | 'drip' | 'cat' | 'foam'; gear?: string; talk?: string; }
const card = (name: string, fire: string, hp = 120, time = 32): Card => ({ name, hp, time, fire });
const elite = (name: string, fan: number, cards: Card[]): BossDef => ({ name, fan, cards, kimo: false, elite: true });
const boss = (talk: string, name: string, title: string, fan: number, cards: Card[], o: Partial<BossDef> = {}): BossDef => ({ talk, name, title, fan, cards, kimo: false, elite: false, ...o });
/** 角色当 Boss 时的四张符卡：连麦用前三张，第三层用全部 */
export const RIVALS: Record<string, { name: string; title: string; cards: Card[] }> = {
  shitsu: { name: '小室', title: '在门口坐了半天', cards: [card('猫符「三道抓痕」', 'claw'), card('橘符「剥好的橘子」', 'orangePeel'), card('歌符「深夜合唱」', 'chorus', 130), card('「尾巴不要踩」', 'tail', 140, 36), card('「门缝里的光」', 'doorlight', 160, 40)] },
  kaoru: { name: '海月薰', title: '沙发上的连麦', cards: [card('海月「漂流的伞」', 'jelly'), card('潮符「一涨一落」', 'tide'), card('星符「四叶草星座」', 'clover', 130), card('「月夜里的泡泡」', 'bubbles', 150, 36)] },
  dousha: { name: '李豆沙', title: '今天换你来播', cards: [card('竹符「竹林小路」', 'bamboo'), card('墨镜「全反射」', 'mirror'), card('星符「旋转的银河」', 'galaxy', 130), card('花符「豆沙色的花」', 'flower', 150, 36)] },
  ludis: { name: '露蒂丝', title: '线上问诊', cards: [card('处方「一日三次」', 'dose'), card('缝合「十字针脚」', 'stitch'), card('忘却「艾宾浩斯曲线」', 'forget', 130), card('「院长查房」', 'rounds', 150, 36)] },
  rinco: { name: '秋凛子', title: '神社今天很闲', cards: [card('枫符「秋风一阵」', 'maple'), card('御币「四方结界」', 'barrier'), card('铃符「三声铃」', 'bell', 130), card('「落叶扫不完」', 'broom', 150, 36)] },
  nanting: { name: '南町', title: '从诊所调来的侦探前台', cards: [card('侦探「放大镜」', 'lens'), card('夜符「通宵蹲点」', 'stakeout'), card('「线索都在这里」', 'web', 140, 34)] },
  ling: { name: '病院坂灵', title: '您是第一位', cards: [card('挂号「请等叫号」', 'queue'), card('「白色回廊」', 'corridor'), card('处方「一日三次」', 'dose', 140, 34)] },
};
export const rivalBoss = (who: string, full = true): BossDef | null => { const r = RIVALS[who]; return r ? { name: r.name, title: r.title, kimo: false, fan: -1, elite: false, who, talk: who, cards: full ? r.cards : r.cards.slice(0, 3) } : null; };

export type FoeType = 'basic' | 'triple' | 'ring' | 'flood' | 'dash' | 'sniper' | 'gift';
export type EventId = 'wifi' | 'pot' | 'alarm' | 'window' | 'orange' | 'parcel';
/** 有名字的关卡。form：怎么进场；rule：这一关的规矩；ev：一开始就出的状况；mul：礼物倍数 */
export interface Stage { id: string; name: string; text: string; foes: FoeType[]; form?: 'line' | 'arc' | 'sides'; rule?: 'dark' | 'drip' | 'quiet' | 'beat' | 'snow'; ev?: EventId; mul?: number; floors?: number[]; only?: string; }
export const STAGES: Record<string, Stage> = Object.fromEntries(([
  { id: 'warm', name: '第一波', text: '先热热身。', foes: ['basic', 'basic', 'triple', 'gift'], floors: [0] },
  { id: 'flood', name: '刷屏', text: '一条接一条，从两边飞过去。', foes: ['flood', 'flood', 'basic', 'gift'] },
  { id: 'arc', name: '围成一圈', text: '它们围成半圈慢慢靠过来。', foes: ['ring', 'basic', 'basic'], form: 'arc' },
  { id: 'line', name: '排好队了', text: '一排一排地来，很有秩序。', foes: ['basic', 'triple', 'basic'], form: 'line' },
  { id: 'dash', name: '赛跑', text: '看谁先跑到你面前。', foes: ['dash', 'dash', 'basic'] },
  { id: 'gift', name: '抽奖预告', text: '抱着礼物的熊特别多。', foes: ['gift', 'gift', 'basic', 'triple'], mul: 1.3 },
  { id: 'dark', name: '灯泡闪了', text: '只看得见船附近。礼物多一半。', foes: ['basic', 'ring', 'triple'], rule: 'dark', mul: 1.5 },
  { id: 'pot', name: '锅忘了关', text: '有烟，看不太清。', foes: ['basic', 'triple', 'ring'], ev: 'pot', mul: 1.2 },
  { id: 'wifi', name: '网不太好', text: '画面一卡一卡的。', foes: ['basic', 'flood', 'triple'], ev: 'wifi', mul: 1.2 },
  { id: 'window', name: '窗户没关', text: '一直有风，会把你吹偏。', foes: ['basic', 'ring', 'dash'], ev: 'window', mul: 1.2 },
  { id: 'alarm', name: '闹钟响了', text: '大家都有点急。', foes: ['basic', 'triple', 'dash'], ev: 'alarm', mul: 1.3, floors: [1, 2] },
  { id: 'drip', name: '楼上漏水', text: '天花板一直往下滴水。', foes: ['basic', 'triple', 'gift'], rule: 'drip' },
  { id: 'quiet', name: '隔壁睡着了', text: '这一关开麦，动静加倍；一次都不开，多拿 25 礼物。', foes: ['basic', 'ring', 'triple', 'gift'], rule: 'quiet' },
  { id: 'sides', name: '两边一起来', text: '左右两边轮流进场。', foes: ['triple', 'flood', 'basic'], form: 'sides', floors: [1, 2] },
  { id: 'sun', name: '都戴着墨镜', text: '瞄得很准，先看线再躲。', foes: ['sniper', 'sniper', 'basic', 'gift'], floors: [1, 2] },
  { id: 'beat', name: '大家在合唱', text: '所有熊踩着同一个拍子发弹。', foes: ['ring', 'triple', 'basic'], rule: 'beat' },
  { id: 'snow', name: '雪下大了', text: '雪花也会碰到你。', foes: ['basic', 'ring', 'gift'], rule: 'snow', only: 'camp' },
] as Stage[]).map(x => [x.id, x]));

/** 章节。scene = shipbg.ts 的第几个背景 */
export interface Chapter { id: string; floor: number; name: string; sub: string; scene: number; elites: BossDef[]; bosses: BossDef[]; }
const E1 = [elite('问号熊', 16, [card('复读「问号环」', 'repeat', 70, 25)]), elite('彩虹熊', 3, [card('彩虹「七色应援」', 'rainbowFan', 70, 25)]), elite('加一熊', 12, [card('加一「+1+1+1」', 'plusOne', 70, 25)])];
const E2 = [elite('熬夜kimo熊', 10, [card('冲锋「熬夜冲刺」', 'charge', 90, 25), card('织网「弹幕网」', 'web', 90, 25)]), elite('一只普通的熊', 11, [card('压迫「弹幕墙」', 'wall', 90, 25), card('加一「+1+1+1」', 'plusOne', 90, 25)]), elite('夜宵熊', 14, [card('外卖「热气腾腾」', 'highEnergy', 90, 25), card('复读「问号环」', 'repeat', 90, 25)])];
const E3 = [elite('今天也来看豆沙', 1, [card('星符「星星雨」', 'starRain', 95, 28), card('彩虹「七色应援」', 'rainbowFan', 95, 25)]), elite('小豆保护协会', 8, [card('织网「弹幕网」', 'web', 95, 25), card('星符「前方高能」', 'highEnergy', 95, 25)])];
const FIRST = boss('first', '第一个观众', '只有一个人的时候就在', 1, [card('爱心「我是不是来早了」', 'shy', 105, 30), card('座位「前排」', 'seats', 115, 32)], { gear: 'sprout' });
export const CHAPTERS: Record<string, Chapter> = Object.fromEntries(([
  { id: 'open', floor: 0, name: '开播', sub: '桌子架好了，麦也接上了', scene: 0, elites: E1, bosses: [boss('spam', '弹幕制造机', '一个人就能刷满屏', 15, [card('刷屏「满屏弹幕」', 'flood', 100, 30), card('花符「豆沙色的花」', 'flower', 120, 32)], { gear: 'crown' }), FIRST] },
  { id: 'foam', floor: 0, name: '四面隔音棉', sub: '有一块翘起来了', scene: 3, elites: E1, bosses: [boss('foam', '隔音棉', '翘起来的那一角', -1, [card('棉符「掉了一块」', 'foamRain', 105, 32), card('胶带「再贴两条」', 'tape', 115, 32)], { look: 'foam' }), boss('copy', '复读熊', '学你说话', 13, [card('回声「学你说话」', 'echoBack', 105, 30), card('「你刚才站在这里」', 'copycat', 115, 32)], { gear: 'phones' })] },
  { id: 'wait', floor: 0, name: '有人要用厕所', sub: '合租只有这一间', scene: 0, elites: E1, bosses: [boss('queue', '排队熊', '在门口站了很久', 5, [card('敲门「请问有人吗」', 'knock', 105, 30), card('排队「还要多久呀」', 'queue', 115, 32)], { gear: 'roll' }), boss('plumber', '修水管的熊', '单子上写的就是这里', 6, [card('漏水「哪里都不漏」', 'pipes', 105, 32), card('扳手「先看一眼」', 'wrench', 115, 32)], { gear: 'helmet' })] },
  { id: 'night', floor: 1, name: '熬夜场', sub: '大家都不睡觉的吗', scene: 1, elites: E2, bosses: [boss('shades', '戴墨镜的kimo', '其实很困', 7, [card('狙击「自机狙」', 'snipe', 115, 30), card('光符「熊猫眼」', 'pandaEyes', 125, 34), card('星符「前方高能」', 'highEnergy', 125, 32)], { gear: 'glasses' }), boss('homework', '赶作业的熊', '开着直播写作业', 9, [card('作业「横线和竖线」', 'homework', 115, 32), card('橡皮「这题重写」', 'eraser', 120, 32), card('墙符「死线」', 'wall', 125, 32)], { gear: 'pencil' })] },
  { id: 'camp', floor: 1, name: '来串门的', sub: '别家的粉丝约好一起来了', scene: 4, elites: E2, bosses: [
    boss('pumpkin', '卡波恰', '南町家的', -1, [card('南瓜「滚过来了」', 'pumpkin', 115, 32), card('藤蔓「顺着线索」', 'vine', 120, 32), card('「四处看看」', 'stakeout', 120, 32)], { look: 'pumpkin' }),
    boss('jelly', '果冻鱼', '海月薰家的', -1, [card('果冻「一鼓一鼓」', 'wobble', 115, 32), card('海月「漂流的伞」', 'jelly', 120, 32), card('「咕嘟咕嘟」', 'bubbles', 120, 32)], { look: 'jelly' }),
    boss('drip', '打吊针', '露蒂丝家的', -1, [card('点滴「葡萄味」', 'ivdrip', 115, 32), card('创可贴「贴好了」', 'plaster', 120, 32), card('「按时吃药」', 'dose', 120, 32)], { look: 'drip' }),
    boss('cat', '扫雪的小猫', '秋凛子家的', -1, [card('雪符「扫了又下」', 'snow', 115, 32), card('扫帚「左边，右边」', 'broom', 120, 32), card('枫符「夹在雪里的叶子」', 'maple', 120, 32)], { look: 'cat' })] },
  { id: 'collab', floor: 1, name: '连麦', sub: '有人发来了连麦申请', scene: 1, elites: E2, bosses: [] },
  { id: 'kimo', floor: 2, name: 'Kimo熊来了', sub: '一直都在的那群人', scene: 2, elites: E3, bosses: [boss('kimo', 'Kimo熊', '一直都在', -1, [card('「打招呼」', 'hello', 125, 30), card('熊猫「回旋」', 'spiral2', 140, 34), card('团子「弹一下」', 'sweep', 150, 36), card('「Kimo熊的礼物」', 'finale', 160, 40)], { kimo: true })] },
  { id: 'door', floor: 2, name: '门外', sub: '有人在门口坐着', scene: 5, elites: E3, bosses: [] },
  { id: 'crash', floor: 2, name: '桌子撑不住了', sub: '哪里在响', scene: 3, elites: E3, bosses: [boss('crash', '塌掉的直播间', '隔音棉、胶带和一张桌子', -1, [card('折叠「合起来了」', 'tableFold', 130, 34), card('「墙往中间挤」', 'cavein', 140, 34), card('棉符「掉了好多块」', 'foamRain', 140, 34), card('「全倒下来了」', 'collapse', 160, 40)], { look: 'foam' })] },
] as Chapter[]).map(x => [x.id, x]));
/** 收下三封信以后，打赢 Kimo熊 还有一段：打不掉，看完就好 */
export const AFTER: BossDef = boss('after', 'Kimo熊', '下播以后', -1, [{ name: '「大家一起写的晚安」', fire: 'lullaby', hp: 1, time: 24, survive: true }, { name: '「我们也在」', fire: 'goodnight', hp: 1, time: 24, survive: true }], { kimo: true });
export const LETTERS_NEED = 3, NOTES_NEED = 2, NOISE_MAX = 10;

// ============================================================
// 地图：一列一列往右走，只能走连着线的格子
// ============================================================
export type NodeKind = 'fight' | 'elite' | 'event' | 'shop' | 'rest' | 'chest' | 'door' | 'boss';
export const NODE_INFO: Record<NodeKind, { name: string; icon: IconKind; text: string; color: string }> = {
  fight: { name: '战斗', icon: 'bolt', text: '打完挑一个道具。', color: '#6fa6ee' },
  elite: { name: '精英', icon: 'crown', text: '会放符卡，动静 +2。打完拿一个藏品，或者收下它的信。', color: '#ffb02e' },
  event: { name: '状况', icon: 'bang', text: '直播间里出了点事。', color: '#a35cff' },
  shop: { name: '商店', icon: 'coupon', text: '用这一局攒的礼物换东西。', color: '#22b573' },
  rest: { name: '歇一下', icon: 'bed', text: '回两颗心，或者练练主武器，或者把动静压下去。', color: '#ff6b8b' },
  chest: { name: '快递', icon: 'jar', text: '不用打，直接拆一个藏品。', color: '#ff8a3c' },
  door: { name: '有人敲门', icon: 'door', text: '小室在门外。', color: '#ff7a5c' },
  boss: { name: 'Boss', icon: 'crown', text: '这一章的最后。', color: '#ff4f86' },
};
export interface MapNode { k: NodeKind; next: number[]; stage?: string; }
const mix = <T,>(a: T[]) => { const p = [...a]; for (let i = p.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } return p; };
const one = <T,>(...a: T[]) => a[Math.floor(Math.random() * a.length)];
/** 每层 6 / 6 / 3 列。前两层保证：两个精英、一次敲门、一家商店、Boss 前能歇一下 */
export function makeFloor(floor: number, chapter: string, used: Set<string>, noDoor = false): MapNode[][] {
  const D: NodeKind = noDoor ? 'event' : 'door', early = Math.random() < .5;
  const cols: NodeKind[][] = floor < 2 ? [
    floor ? mix<NodeKind>(['fight', 'event']) : ['fight', 'fight'],
    mix<NodeKind>(['fight', 'fight', one('event', 'chest', 'fight')]),
    mix<NodeKind>(['elite', early ? D : 'event', one('fight', 'shop')]),
    mix<NodeKind>(['fight', 'shop', one('event', 'chest', 'event')]),
    mix<NodeKind>(['elite', early ? 'event' : D, 'rest']),
    ['boss'],
  ] : [mix<NodeKind>(['elite', 'fight', 'event']), mix<NodeKind>(['rest', 'shop']), ['boss']];
  const pool = mix(Object.values(STAGES).filter(s => !used.has(s.id) && s.id !== 'warm' && (!s.floors || s.floors.includes(floor)) && (!s.only || s.only === chapter)).map(s => s.id));
  if (chapter === 'camp' && !used.has('snow')) { pool.splice(pool.indexOf('snow'), 1); pool.unshift('snow'); }
  const map: MapNode[][] = cols.map((c, i) => c.map((k, r) => { const n: MapNode = { k, next: [] }; if (k === 'fight') { n.stage = floor === 0 && i === 0 && r === 0 ? 'warm' : pool.shift() ?? 'line'; used.add(n.stage); } return n; }));
  for (let i = 0; i < map.length - 1; i++) {
    const a = map[i], b = map[i + 1], link = (r: number, t: number) => { if (!a[r].next.includes(t)) a[r].next.push(t); }, to = (r: number, n: number, m: number) => n < 2 ? 0 : Math.round(r * (m - 1) / (n - 1));
    if (a.length === 1) b.forEach((_, t) => link(0, t)); else a.forEach((_, r) => link(r, to(r, a.length, b.length)));
    b.forEach((_, t) => { if (!a.some(n => n.next.includes(t))) link(to(t, b.length, a.length), t); });
    // 多连几条相邻的线，但不交叉
    a.forEach((n, r) => { if (Math.random() < .55) { const t = Math.max(...n.next) + 1; if (t < b.length && !(a[r + 1] && Math.min(...a[r + 1].next) < t)) link(r, t); } });
    a.forEach(n => n.next.sort());
  }
  return map;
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
