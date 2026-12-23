// ============================================================
// 直播间运营（局外成长）：每场直播攒下的礼物，在笔记本上买设备升级。
// 存在 localStorage，换设备 / 无痕模式时存不下就当新号重新开播。
// ============================================================
export type GearId = 'mic' | 'light' | 'phones' | 'chair' | 'laptop' | 'heart';
export interface Gear { id: GearId; icon: string; max: number; cost: (lv: number) => number; text: string; }
export const GEARS: Gear[] = [
  { id: 'mic', icon: 'mic', max: 5, cost: lv => 30 + lv * 40, text: '麦克风：打出去的星星和激光更有力。' },
  { id: 'light', icon: 'light', max: 3, cost: lv => 40 + lv * 50, text: '补光灯：擦着弹幕过去也算热度，范围更大。' },
  { id: 'phones', icon: 'phones', max: 3, cost: lv => 40 + lv * 50, text: '耳机：被弹幕砸中以后，更久不会再被砸。' },
  { id: 'chair', icon: 'chair', max: 3, cost: lv => 35 + lv * 45, text: '电竞椅：动得更快。' },
  { id: 'laptop', icon: 'laptop', max: 2, cost: lv => 120 + lv * 120, text: '笔记本：每次挑道具时多一个选项。' },
  { id: 'heart', icon: 'heart', max: 2, cost: lv => 150 + lv * 150, text: '多一颗心。' },
];
export interface Meta { gifts: number; runs: number; wins: number; best: number; gear: Record<GearId, number>; tut?: boolean; }
const KEY = 'shadowlee.interlude.stream';
export function loadMeta(): Meta {
  const blank: Meta = { gifts: 0, runs: 0, wins: 0, best: 0, gear: { mic: 0, light: 0, phones: 0, chair: 0, laptop: 0, heart: 0 } };
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); return s ? { ...blank, ...s, gear: { ...blank.gear, ...(s.gear || {}) } } : blank; } catch { return blank; }
}
export function saveMeta(m: Meta) { try { localStorage.setItem(KEY, JSON.stringify(m)); } catch { /* 无痕模式 */ } }
