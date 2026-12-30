// ============================================================
// 直播间运营（局外成长）：每场直播攒下的礼物，在笔记本上买设备升级。
// 存在 localStorage，换设备 / 无痕模式时存不下就当新号重新开播。
// ============================================================
import { merge3, pour, type Clash } from '../../core/merge';
export type GearId = 'mic' | 'light' | 'phones' | 'chair' | 'laptop' | 'heart';
export interface Gear { id: GearId; icon: string; name: string; max: number; cost: (lv: number) => number; text: string; }
export const GEARS: Gear[] = [
  { id: 'mic', name: '麦克风', icon: 'mic', max: 5, cost: lv => 30 + lv * 40, text: '星星和激光更有力。' },
  { id: 'light', name: '补光灯', icon: 'light', max: 3, cost: lv => 40 + lv * 50, text: '擦着弹幕过去的范围更大。' },
  { id: 'phones', name: '耳机', icon: 'phones', max: 3, cost: lv => 40 + lv * 50, text: '被砸中以后无敌更久。' },
  { id: 'chair', name: '电竞椅', icon: 'chair', max: 3, cost: lv => 35 + lv * 45, text: '移动更快。' },
  { id: 'laptop', name: '笔记本', icon: 'laptop', max: 2, cost: lv => 120 + lv * 120, text: '挑道具时多一个选项。' },
  { id: 'heart', name: '加一颗心', icon: 'heart', max: 2, cost: lv => 150 + lv * 150, text: '开播时多一颗心。' },
];
/** 一场直播的记录（排行榜） */
export interface RunRecord { score: number; stage: number; won: boolean; peak: number; gifts: number; kills: number; date: number; level?: string; /** 走到了哪个结局 */ end?: string; }
export interface Meta { gifts: number; runs: number; wins: number; best: number; gear: Record<GearId, number>; tut?: boolean; board?: RunRecord[]; level?: 'easy' | 'normal' | 'hard' | 'lunatic'; /** 见过的结局（次数）、最近几局走过的章节（下一局先换别的） */ ends?: Record<string, number>; last?: string[]; }
export function pushRecord(m: Meta, r: RunRecord) { m.board = [...(m.board ?? []), r].sort((a, b) => b.score - a.score).slice(0, 10); return m.board.indexOf(r); }
const KEY = 'shadowlee.interlude.stream';
const parse = (raw: string | null): Meta => {
  const blank: Meta = { gifts: 0, runs: 0, wins: 0, best: 0, gear: { mic: 0, light: 0, phones: 0, chair: 0, laptop: 0, heart: 0 } };
  try { const s = JSON.parse(raw || 'null'); return s ? { ...blank, ...s, gear: { ...blank.gear, ...(s.gear || {}) } } : blank; } catch { return blank; }
};
let live: Meta | null = null, last: string | null = null;   // 正在用的那份；上次读到或写下的原文
export function loadMeta(): Meta { try { last = localStorage.getItem(KEY); } catch { last = null; } return live = parse(last); }
const clash: Clash = (p, b, m, t) => /^(gifts|runs|wins)$|^ends\//.test(p) ? Math.max(0, (m ?? 0) + (t ?? 0) - (b ?? 0)) : p === 'best' || /^gear\//.test(p) ? Math.max(m, t) : p === 'last' ? m : undefined;
/** 另一个标签页也播过：两边的并到一起 */
function pull(raw: string | null) { if (!live || !raw || raw === last) return; const now = merge3(parse(last), { ...live }, parse(raw), clash) as Meta; if (now.board) now.board = now.board.sort((a, b) => b.score - a.score).slice(0, 10); last = raw; pour(live, now); }
globalThis.addEventListener?.('storage', e => { if ((e as StorageEvent).key === KEY) pull((e as StorageEvent).newValue); });
export function saveMeta(m: Meta) { try { if (m === live) pull(localStorage.getItem(KEY)); const s = JSON.stringify(m); localStorage.setItem(KEY, s); last = s; } catch { /* 无痕模式 */ } }
