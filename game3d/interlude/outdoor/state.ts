// ============================================================
// 室外玩法的存档（localStorage）：收集、解锁、钱包、天色模式
// 只存在本机；坏数据直接回到默认值
// ============================================================
export type SkyMode = 'morning' | 'day' | 'dusk' | 'night' | 'rain' | 'festival';
export interface OutdoorSave {
  mode: SkyMode;
  cans: string[];          // 贩卖机扭蛋收集到的口味
  canToldShitsu: boolean;  // 集齐后小室说过那句了
  catPets: number; catHome: boolean;
  letters: number;         // 邮筒里翻到的粉丝来信数
  carveUnlocks: string[];  // 熊猫铭刻解锁的牌 id
  morsePhoto: boolean; pandaFigure: boolean;
  photos: string[];        // 夕阳拍照点拍下的照片（小 JPEG dataURL，最多 6 张）
  wallet: number;          // 熊猫币：十点半赢的筹码、推币机赢的币都进这里；坐地铁一次 1 枚
  rides: number; icCard: boolean; terminusSeen: boolean;
  omikujiBonus: boolean;   // 抽到大吉：下一局十点半多 1 个筹码
  ema: number;             // 挂上的绘马数
  prizes: string[];        // 抓娃娃抓到的
  capsules: string[];      // 扭蛋墙抽到的
  shells: string[];        // 海边捡到的贝壳种类
  canBest: number;         // 踢罐最好成绩
  skipBest: number;        // 打水漂最多几跳
  swingBest: number;       // 秋千跳远最远
  taikoBest: number;
  // ---- 新间章加的（旧存档里没有就用默认值） ----
  gift50?: boolean;                                   // 开局的 50 枚已经给过
  bag?: Record<string, number>;                       // 背包：物品 id → 件数
  shelf?: Record<string, string>;                     // 家里展示架：格子 → 物品 id
  emas?: { n: number; art: number }[];                // 亲手挂在老树上的绘马
  songs?: Record<string, { s: number; r: string }>;   // 音游：机台:曲:难度 → 最高分和评级
  songOff?: number;                                   // 音游对拍（毫秒）
  keySnd?: number;                                    // 音游按键音（旧）：0 关 1 小 2 中 3 大
  keyVol?: Record<string, number>; keyTone?: Record<string, number>;   // 三台音游各自的按键音量（0–100）和音色
  gtr?: number;                                       // 吉他音色：0 木吉他 1 电吉他清音 2 过载 3 失真
  maiKeys?: 'esx' | 'wedc';                           // 圆屏机的键位
  race?: Record<string, number>;                      // 赛车：赛道 → 最快一圈（毫秒）
  bili?: { fav: { id: string; t: string }[]; rec: { id: string; t: string }[] };
  eggs?: string[];                                    // 神社里看过的小东西
  kaoru?: boolean;                                    // 海月薰放出来了
  met?: string[];                                     // 见过面的客人
  stay?: string[];                                    // 答应留下来住的人
  visit?: string[];                                   // 今天请到家里来的人（换一天就回去）
  driver?: string; rival?: string;                    // 厕所大战：谁开船、对手是谁
  tableMe?: string; tableOpp?: string[];              // 桌游：自己和对手
  cas?: { i: number; c: number; got: boolean; day: string }; solved?: number;   // 侦探委托：丢了什么、在哪、找到没有
  gugu?: Record<string, number>;                      // 咕咕街小游戏最好成绩
  tank?: number[]; fishK?: number[];                  // 鱼缸里的金鱼（花色）；背包里还没放进去的那些是什么花色
  dark?: { s: number; n?: number; known?: boolean; k?: boolean };   // 咕咕街的隐藏委托：第几步、忘过几次、查清楚了没有
  daily?: { d: string; n: Record<string, number> };   // 今天每件小活做了几次、哪些「今天第一次赢」领过了
  wear?: { id: string; k: number };                   // 头上戴着什么、怎么戴
  off?: string[];                                     // 家里的大件：关掉的
  synth?: Record<string, any>;                        // 合成器自己存的音色
  clock?: { d: number; t: number; w: 'sun' | 'rain' | 'fest'; e?: number; v?: number };   // 第几天、几点、天气（outdoor/clock.ts）
  visitD?: number;                                    // 客人是哪天请来的：第二天早上回去
  art?: string;                                       // 画架上那张自己画的（小 JPEG）
  rec?: Record<string, number>;                       // 后加的小玩意的次数和最好成绩（晨练、许愿、钓鱼、台球……）
}
const KEY = 'shadowlee.interlude.outdoor';
const DEF: OutdoorSave = {
  mode: 'dusk', cans: [], canToldShitsu: false, catPets: 0, catHome: false, letters: 0, carveUnlocks: [],
  morsePhoto: false, pandaFigure: false, photos: [], wallet: 50, rides: 0, icCard: false, terminusSeen: false,
  omikujiBonus: false, ema: 0, prizes: [], capsules: [], shells: [], canBest: 0, skipBest: 0, swingBest: 0, taikoBest: 0,
};
let cache: OutdoorSave | null = null;
export function outdoor(): OutdoorSave {
  if (cache) return cache;
  try { cache = { ...DEF, ...(JSON.parse(localStorage.getItem(KEY) || '{}') as Partial<OutdoorSave>) }; }
  catch { cache = { ...DEF }; }
  if (!cache!.gift50) { cache!.gift50 = true; cache!.wallet = Math.max(50, cache!.wallet); saveOutdoor(); }   // 老存档补到 50 枚
  return cache!;
}
export function saveOutdoor() {
  // mode 是旧版本认得的四种天色；早上和白天写成 dusk，钟点另外记在 clock 里
  try { const o = outdoor(); localStorage.setItem(KEY, JSON.stringify({ ...o, mode: o.mode === 'morning' || o.mode === 'day' ? 'dusk' : o.mode })); }
  catch { // 照片太大存不下：丢掉最早的照片再试
    const s = outdoor(); if (s.photos.length) { s.photos.shift(); saveOutdoor(); }
  }
}
export function patchOutdoor(p: Partial<OutdoorSave>) { Object.assign(outdoor(), p); saveOutdoor(); }
