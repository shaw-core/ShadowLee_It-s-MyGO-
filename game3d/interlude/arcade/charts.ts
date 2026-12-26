// 三台机器的谱面都从同一份歌曲分析里生成：每个十六分的重音强弱、低中高频、音高、延音。
// 挑音时按「小节里的位置 + 这一下有多重」排队，密的段落多给、松的段落少给，同一句重复时谱面也会跟着重复。
import { lv, pitch, stepTime, sustain, type Chart } from './songs';
export type Diff = 0 | 1 | 2 | 3;
export const DIFF_COL = ['#2fd0a8', '#ffb52e', '#ff4f6d', '#a04aff'], DIFF_NAME = ['轻松', '普通', '困难', '大师'];

/** 街机版长度：太长的歌打到两分钟左右的乐句结尾 */
export const playEnd = (c: Chart) => { if (c.dur < 150) return c.dur; let best = 125, e = 1e9; for (let b = 8; b * 16 < c.on.length; b += 8) { const t = stepTime(c, b * 16), q = Math.abs(t - 122); if (q < e) { e = q; best = t; } } return best + .9; };
const N = (c: Chart) => { const e = playEnd(c); return e >= c.dur ? c.on.length : Math.min(c.on.length, Math.floor((e - .9 - c.off) * c.bpm / 15)); }, sec = (c: Chart) => 15 / c.bpm;
/** 挑出要打的那些十六分 */
function choose(c: Chart, nps: number, gap: number): number[] {
  const n = N(c), s = sec(c), bars = Math.ceil(n / 16), en: number[] = []; let all = 0;
  for (let b = 0; b < bars; b++) { let e = 0; for (let i = b * 16; i < Math.min(n, b * 16 + 16); i++) e += lv(c.on, i); en.push(e / 16); all += e / 16; } all /= bars || 1;
  const g = Math.max(1, Math.ceil(gap / s - .08)), used = new Uint8Array(n), out: number[] = [];
  for (let b = 0; b < bars; b++) {
    if (en[b] < .5) continue; const want = Math.max(1, Math.round(nps * 16 * s * Math.max(.45, Math.min(1.4, .35 + .65 * en[b] / Math.max(.1, all)))));
    const q: [number, number][] = []; for (let k = 0; k < 16; k++) { const i = b * 16 + k; if (i >= n) break; const o = lv(c.on, i); if (o < 2) continue; const t = stepTime(c, i); if (t < 1.2 || t > c.dur - 1.2) continue; q.push([o + (k === 0 ? 4 : k % 8 === 0 ? 3 : k % 4 === 0 ? 2.4 : k % 2 === 0 ? 1.1 : 0), i]); }
    q.sort((a, d) => d[0] - a[0] || a[1] - d[1]); let m = 0; for (const [, i] of q) { if (m >= want) break; let ok = true; for (let j = Math.max(0, i - g + 1); j < Math.min(n, i + g); j++) if (used[j]) { ok = false; break; } if (ok) { used[i] = 1; out.push(i); m++; } }
  }
  return out.sort((a, b) => a - b);
}
const med = (a: number[]) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[b.length >> 1] : 0; };
/** 难度星数：按每秒几下算 */
export const stars = (n: number, dur: number, d: Diff) => Math.max(1, Math.min(10, Math.round(n / dur * 1.35 + d * .5)));

// ---------------------------------------------------------------- 太鼓
export interface TNote { t: number; k: 'don' | 'ka' | 'roll' | 'balloon'; big?: boolean; end?: number; hits?: number }
export function taikoChart(c: Chart, d: Diff): TNote[] {
  const S = choose(c, [1.5, 2.5, 4.1, 6.2][d], [.34, .2, .14, .1][d]), n = N(c), v = S.map(i => lv(c.hi, i) * 1.1 + lv(c.mi, i) * .35 - lv(c.lo, i)), out: TNote[] = [], cut: [number, number][] = []; let roll = 0;
  // 乐句收尾：连打或气球
  const every = d < 2 ? 8 : 16; for (let b = every - 1; b * 16 + 16 < n; b += every) { const a = b * 16 + 8, z = b * 16 + 14, t0 = stepTime(c, a), t1 = stepTime(c, z); if (t0 < 4 || t1 > c.dur - 3) continue; cut.push([a - (d < 2 ? 2 : 1), z + 1]); const len = t1 - t0; out.push(roll++ % 2 ? { t: t0, k: 'balloon', end: t1, hits: Math.max(4, Math.round(len * [4, 6, 9, 12][d])) } : { t: t0, k: 'roll', end: t1, big: d > 1 && roll % 4 === 1 }); }
  let lastBig = -99; S.forEach((i, k) => {
    if (cut.some(([a, z]) => i >= a && i <= z)) return; const near = v.slice(Math.max(0, k - 24), k + 25), m = med(near); let ka = v[k] > m + (i % 4 === 0 ? 1.2 : .2); if (d === 0) { const h = S.filter(j => (j >> 3) === (i >> 3)); ka = v[S.indexOf(h[0])] > m + .8; } if (i % 16 === 0) ka = false;
    const lone = (S[k + 1] ?? 1e9) - i >= 4 * (c.bpm > 150 ? 1 : .5) && i - (S[k - 1] ?? -1e9) >= 2, big = lone && i % 8 === 0 && lv(c.on, i) >= 6 && i - lastBig >= (d < 2 ? 48 : 32); if (big) lastBig = i; out.push({ t: stepTime(c, i), k: ka ? 'ka' : 'don', big });
  }); return out.sort((a, b) => a.t - b.t);
}

// ---------------------------------------------------------------- 圆屏机：8 个方向，1 号在右上，顺时针
export interface MNote { t: number; p: number; k: 'tap' | 'hold' | 'slide'; end?: number; brk?: boolean; each?: boolean; to?: number; go?: number; shape?: 'line' | 'cw' | 'ccw' }
export function maiChart(c: Chart, d: Diff): MNote[] {
  const S = choose(c, [1.15, 1.9, 3.2, 4.9][d], [.42, .27, .17, .115][d]), s = sec(c), out: MNote[] = []; let p = 1, pp = 20, dir = 1, freeAt = -9, slideT = -9, holdP = -1, holdEnd = -9, lastT = -9, same = 0, brk = -99, each = 0; const beat = 4 * s, wait = beat < .3 ? 2 * beat : beat, run = beat < .34 ? 2 * beat : beat;
  S.forEach((i, k) => {
    const t = stepTime(c, i), nx = S[k + 1] === undefined ? 9 : stepTime(c, S[k + 1]) - t, dt = t - lastT, o = lv(c.on, i), pi = pitch(c, i); if (t < freeAt && d < 3) return;
    const df = pi - pp; if (df > 0) dir = 1; else if (df < 0) dir = -1; let step = dt < .2 ? 1 : dt < .4 ? (Math.abs(df) > 4 ? 2 : 1) : 1 + Math.min(3, Math.abs(df) >> 1); if (df === 0) { step = same < 1 && dt > .16 ? 0 : dt < .2 ? 1 : 4; same++; } else same = 0; pp = pi; p = (p + dir * step + 16) % 8; if (t < holdEnd + .1 && p === holdP) p = (p + 1) % 8; lastT = t;
    const B = i % 64 === 0 && o >= 5 && t - brk > 3; if (B) brk = t;
    if (d > 0 && i % 8 === 0 && t - slideT > [99, 5.5, 4, 2.9][d] && t > holdEnd && o >= 4) { const w = [2, 3, 4, 5][((i >> 3) + pi) % 4], arc = ((i >> 4) + pi) % 3 === 0, to = (p + w) % 8; slideT = t; out.push({ t, p, k: 'slide', go: t + wait, end: t + wait + run, to, shape: arc ? (w <= 4 ? 'cw' : 'ccw') : 'line', brk: B }); freeAt = t + wait + run - (d === 2 ? run * .5 : 0) + .02; return; }
    const su = sustain(c, i) * s; if (su > .32 && sustain(c, i) > 2 && t > holdEnd + .5 && (nx > .4 || d > 1)) { holdP = p; holdEnd = Math.min(t + Math.max(su, .42), t + 2.4) - .06; if (d < 2) { freeAt = holdEnd + .12; } out.push({ t, p, k: 'hold', end: holdEnd }); return; }
    if (d > 0 && i % 4 === 0 && o >= 6 && t > holdEnd && t - slideT > wait + run && (each++ % [9, 4, 3, 2][d] === 0) && nx > .13) { const q = (i >> 4) % 2 ? (p + 4) % 8 : 7 - p; if (q !== p) { out.push({ t, p, k: 'tap', each: true, brk: B }, { t, p: q, k: 'tap', each: true }); return; } }
    out.push({ t, p, k: 'tap', brk: B });
  }); return out.sort((a, b) => a.t - b.t);
}

// ---------------------------------------------------------------- 滑条机：16 格
export interface CNote { t: number; x: number; w: number; k: 'tap' | 'ex' | 'hold' | 'slide' | 'flick' | 'air'; end?: number; path?: { t: number; x: number }[]; up?: -1 | 0 | 1 }
export function chuniChart(c: Chart, d: Diff): CNote[] {
  const S = choose(c, [1.3, 2.2, 3.7, 5.6][d], [.38, .24, .15, .105][d]), s = sec(c), w = [6, 6, 4, 4][d], out: CNote[] = []; let x = 6, hand = 1, lastT = -9, busy = -9, holdEnd = -9, holdSide = 0, slideT = -9, dbl = 0; const beat = 4 * s, even = (v: number) => Math.max(0, Math.min(16 - w, Math.round(v / 2) * 2));
  S.forEach((i, k) => {
    const t = stepTime(c, i); if (t < busy) return; const nx = S[k + 1] === undefined ? 9 : stepTime(c, S[k + 1]) - t, o = lv(c.on, i), P: number[] = []; for (let j = Math.max(0, i - 24); j < Math.min(N(c), i + 24); j++) P.push(pitch(c, j)); const lo = Math.min(...P), hi = Math.max(...P), r = (pitch(c, i) - lo) / Math.max(3, hi - lo);
    let q = even(r * (16 - w)); if (t - lastT < .2) q = even(hand > 0 ? 8 + r * (8 - w) : r * (8 - w)); if (t < holdEnd + .05) q = even(holdSide ? r * (8 - w) : 8 + r * (8 - w)); hand = -hand; x = q; lastT = t;
    if (d > 0 && i % 16 === 0 && t - slideT > [99, 9, 6.5, 5][d] && t > holdEnd) { // 一条跟着音高走的长滑条
      const path = [{ t, x }]; let y = x; for (let b = 1; b <= (beat < .4 ? 4 : 3); b++) { const j = i + b * 4; if (j >= N(c)) break; const tj = stepTime(c, j); if (tj > c.dur - 1.5) break; y = even(y + (pitch(c, j) >= pitch(c, j - 4) ? 1 : -1) * (y > 9 || y < 1 ? -1 : 1) * [2, 4, 4, 6][d] * (b % 2 || d > 1 ? 1 : 0)); path.push({ t: tj, x: y }); }
      if (path.length > 2) { const e = path[path.length - 1]; slideT = t; busy = e.t + .12; out.push({ t, x, w, k: 'slide', end: e.t, path }, { t: e.t, x: e.x, w, k: 'air', up: e.x > 9 ? -1 : e.x < 3 ? 1 : 0 }); return; }
    }
    const su = sustain(c, i) * s; if (su > .32 && sustain(c, i) > 2 && t > holdEnd + .5) { holdEnd = Math.min(t + Math.max(su, .42), t + 2.2) - .05; if (d < 2) busy = holdEnd + .1; if (nx < .4) x = even(x < 8 ? Math.min(x, 8 - w) : Math.max(8, x)); holdSide = x >= 8 ? 1 : 0; out.push({ t, x, w, k: 'hold', end: holdEnd }); return; }
    if (d > 0 && t > holdEnd && i % 4 === 0 && o >= 6 && nx > .15 && dbl++ % [9, 5, 3, 2][d] === 0) { const a = even(2 + (i >> 4) % 2 * 2 - (w > 4 ? 2 : 0)); out.push({ t, x: a, w, k: 'tap' }, { t, x: 16 - w - a, w, k: 'tap' }); return; }
    const head = i % 32 === 0 && o >= 5; out.push({ t, x, w, k: head ? 'ex' : d > 1 && i % 8 === 6 && t > holdEnd ? 'flick' : 'tap' }); if (d > 0 && i % 32 === 28 && nx > .2 && t > holdEnd) out.push({ t, x, w, k: 'air', up: 0 });
  }); return out.sort((a, b) => a.t - b.t || (a.k === 'air' ? 1 : 0) - (b.k === 'air' ? 1 : 0));
}
/** 选歌试听从哪里放：最热闹的那八小节 */
export function hook(c: Chart) { const n = N(c); let best = 0, at = 0, e = 0; const L = 128; for (let i = 0; i < n; i++) { e += lv(c.on, i) + lv(c.lo, i) * .4; if (i >= L) e -= lv(c.on, i - L) + lv(c.lo, i - L) * .4; if (i >= L && i % 16 === 0 && e > best) { best = e; at = i - L; } } return Math.max(0, stepTime(c, at) - .05); }
