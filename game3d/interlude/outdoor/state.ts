// ============================================================
// 室外玩法的存档（localStorage）：收集、解锁、钱包、天色模式
// 只存在本机；坏数据直接回到默认值
// ============================================================
export type SkyMode = 'dusk' | 'night' | 'rain' | 'festival';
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
}
const KEY = 'shadowlee.interlude.outdoor';
const DEF: OutdoorSave = {
  mode: 'dusk', cans: [], canToldShitsu: false, catPets: 0, catHome: false, letters: 0, carveUnlocks: [],
  morsePhoto: false, pandaFigure: false, photos: [], wallet: 3, rides: 0, icCard: false, terminusSeen: false,
  omikujiBonus: false, ema: 0, prizes: [], capsules: [], shells: [], canBest: 0, skipBest: 0, swingBest: 0, taikoBest: 0,
};
let cache: OutdoorSave | null = null;
export function outdoor(): OutdoorSave {
  if (cache) return cache;
  try { cache = { ...DEF, ...(JSON.parse(localStorage.getItem(KEY) || '{}') as Partial<OutdoorSave>) }; }
  catch { cache = { ...DEF }; }
  return cache!;
}
export function saveOutdoor() {
  try { localStorage.setItem(KEY, JSON.stringify(outdoor())); }
  catch { // 照片太大存不下：丢掉最早的照片再试
    const s = outdoor(); if (s.photos.length) { s.photos.shift(); saveOutdoor(); }
  }
}
export function patchOutdoor(p: Partial<OutdoorSave>) { Object.assign(outdoor(), p); saveOutdoor(); }
