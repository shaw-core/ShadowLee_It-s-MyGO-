// ============================================================
// 间章的时间：一天从早上五点开始，到第二天早上五点结束。
//  - 平时慢慢往前走（真实 1 秒 ≈ 游戏里半分多钟，傍晚走得更慢一点），坐着也算，玩小游戏时只走一点点
//  - 玩家随时可以自己调：直接翻到某个时段、换天气、让时间停住或走快
//  - 存档里只多一个可选字段 clock；老字段 mode 照样写，旧版本读得懂
// ============================================================
import { outdoor, saveOutdoor, type SkyMode } from './state';

export type Weather = 'sun' | 'rain' | 'fest';
/** d 第几天；t 分钟，300（5:00）到 1740（第二天 5:00）；w 天气；e 雨停的时刻；v 快慢 0 停 1 慢 2 正常 3 快 */
export interface Clock { d: number; t: number; w: Weather; e?: number; v?: number }
export const DAWN = 300, END = 1740;
export const at = (h: number, m = 0) => (h < 5 ? h + 24 : h) * 60 + m;
/** 从旧的四种天色翻过来 */
const FROM: Record<string, [number, Weather]> = { morning: [at(7, 30), 'sun'], day: [at(12, 30), 'sun'], dusk: [at(16, 50), 'sun'], night: [at(20, 30), 'sun'], rain: [at(14), 'rain'], festival: [at(19, 10), 'fest'] };
let live: Clock | null = null;
export function clock(): Clock {
  const o = outdoor(), c = o.clock; if (live && live === c) return live;
  if (c && Number.isFinite(c.t) && Number.isFinite(c.d) && c.t >= DAWN && c.t <= END && ['sun', 'rain', 'fest'].includes(c.w)) live = c; else { const f = FROM[o.mode] ?? FROM.dusk; live = o.clock = { d: 1, t: f[0], w: f[1] }; }
  o.mode = phase(live!); return live!;
}
const sm = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
/** 雨有多大（0–1）：雨停前后有二十来分钟慢慢小下去 */
export const rainK = (c: Clock) => c.w === 'rain' ? 1 - (c.e ? sm(c.e - 6, c.e + 16, c.t) : 0) : 0;
/** 地面还湿多少：雨停以后慢慢干 */
export const wetK = (c: Clock) => c.w === 'rain' ? 1 - (c.e ? sm(c.e, c.e + 150, c.t) : 0) : 0;
/** 彩虹：雨停以后挂一阵子（天黑前） */
export const bowK = (c: Clock) => c.w === 'rain' && c.e ? sm(c.e + 4, c.e + 24, c.t) * (1 - sm(c.e + 110, c.e + 150, c.t)) * (1 - sm(at(18), at(18, 40), c.t)) : 0;
export function phase(c: Clock): SkyMode {
  if (rainK(c) > .5) return 'rain'; if (c.w === 'fest' && c.t >= at(17, 30) && c.t < at(0, 30)) return 'festival';
  return c.t < at(5, 30) ? 'night' : c.t < at(10) ? 'morning' : c.t < at(16, 30) ? 'day' : c.t < at(19) ? 'dusk' : 'night';
}
/** 天黑了没有（下雨天也看钟点） */
export const dark = (c = clock()) => c.t >= at(18, 45) || c.t < at(5, 30);
/** 深夜：大多数店关了，街上没什么人 */
export const late = (c = clock()) => c.t >= at(23) || c.t < at(5, 30);
export const between = (h0: number, h1: number, c = clock()) => { const a = at(h0), b = at(h1); return a <= b ? c.t >= a && c.t < b : c.t >= a || c.t < b; };
/** 大家都睡了的钟点；要上班的人不在家的钟点 */
export const bedtime = (c = clock()) => between(23, 7, c);
export const atWork = (c = clock()) => between(9.5, 17.5, c);
export const hm = (t: number) => { const m = Math.floor(t) % 1440; return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
/** 「今天」：小活、委托、第一次赢都按游戏里的日子算 */
export const dayKey = () => 'g' + clock().d;
/** 这一天固定的随机数（同一天同一件事每次都一样） */
export const dayRand = (k: string, d = clock().d) => { let h = 2166136261 ^ d * 7919; for (const ch of k) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
/** 新的一天什么天气：多半晴，偶尔下雨（一半会在下午停，能看到彩虹），隔几天有一次夏日祭 */
export function newDay(c: Clock) {
  const from = c.w; c.d++; const r = dayRand('sky', c.d); c.e = undefined; c.w = c.d % 6 === 0 ? 'fest' : from !== 'rain' && r < .24 ? 'rain' : 'sun'; if (c.w === 'rain' && dayRand('stop', c.d) < .65) c.e = at(12) + Math.round(dayRand('when', c.d) * 180);
}
const RATE = [0, .3, .6, 3];
/** 过了 dt 秒。返回这段时间里有没有跨过早上五点 */
export function run(dt: number, k = 1) { const c = clock(); const dusk = c.t > at(16, 30) && c.t < at(19) ? .66 : 1; c.t += dt * RATE[c.v ?? 2] * k * dusk; if (c.t < END) return false; c.t -= 1440; newDay(c); return true; }
/** 翻到某个时刻：已经过了就翻到明天 */
export function jump(t: number, w?: Weather) { const c = clock(); if (t <= c.t) newDay(c); c.t = t; if (w) setWeather(w); outdoor().mode = phase(c); saveOutdoor(); }
/** 换天气：下雨就下一整天；夏日祭的灯要天黑才亮 */
export function setWeather(w: Weather) { const c = clock(); c.w = w; c.e = undefined; outdoor().mode = phase(c); saveOutdoor(); }
/** 每个时段从几点算起（日历和时钟面板用） */
export const START: Record<'morning' | 'day' | 'dusk' | 'night' | 'late', number> = { morning: at(7), day: at(12), dusk: at(17), night: at(20), late: at(0, 30) };
