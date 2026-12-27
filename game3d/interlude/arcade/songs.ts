// 仓库里那几首歌的谱面数据 + 播放。时间以音频时钟为准，谱面、灯光、荧光棒都从这里取拍子。
import { publicUrl } from '../../../music';
import { visibleTracks, walkman } from '../../../core/audio';
import { getSave } from '../../../core/save';

export interface Chart { id: string; bpm: number; off: number; dur: number; dr: number[]; on: string; lo: string; mi: string; hi: string; pi: string; su: string }
export interface Song { id: string; name: string; url: string; col: string; sub: string }
const LOOK: Record<string, [string, string]> = { haruhikage: ['#8ab8ff', '#ffb8d0'], rolling_girl: ['#ff4f6d', '#2a2440'], hananotou: ['#ff9ac8', '#ffd21f'], seiza: ['#5a6aff', '#ffe066'], magnet: ['#c03aff', '#ff4f8a'], goose: ['#7a4ad0', '#e8d8ff'], tsugihagi: ['#ff7a3a', '#3ae0c8'], shinkai: ['#1f8ae0', '#8af0ff'], roshin: ['#ffb02e', '#ff4f3a'], kumoito: ['#3a2a5a', '#ff4f6d'], uaua_kanashibari: ['#4a3a8a', '#9affd8'] };
export const songs = (): Song[] => visibleTracks().filter(t => LOOK[t.id]).map(t => ({ id: t.id, name: t.name.replace(/ ?\(8bit\)/, ''), url: t.url, col: LOOK[t.id][0], sub: LOOK[t.id][1] }));
const charts = new Map<string, Promise<Chart>>();
export const chartOf = (id: string) => { let p = charts.get(id); if (!p) { p = fetch(publicUrl(`interlude/songs/${id}.json`)).then(r => { if (!r.ok) throw new Error('chart ' + id); return r.json(); }); p.catch(() => charts.delete(id)); charts.set(id, p); } return p; };
const drift = (c: Chart, t: number) => { const d = c.dr; if (!d.length) return 0; const k = Math.max(0, Math.min(d.length - 1, (t - 10) / 20)), i = Math.min(d.length - 1, Math.floor(k)); return d[i] + ((d[i + 1] ?? d[i]) - d[i]) * (k - i); };
/** 第 i 个十六分在歌里的秒数 */
export const stepTime = (c: Chart, i: number) => { const t = c.off + i * 15 / c.bpm; return t + drift(c, t); };
/** 秒 → 第几拍（带小数） */
export const beatAt = (c: Chart, t: number) => (t - drift(c, t) - c.off) * c.bpm / 60;
export const lv = (s: string, i: number) => { const n = s.charCodeAt(i) - 48; return n >= 0 && n < 10 ? n : 0; };
const B62 = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'; export const pitch = (c: Chart, i: number) => Math.max(0, B62.indexOf(c.pi[i] ?? '0')); export const sustain = (c: Chart, i: number) => Math.max(1, parseInt(c.su[i] ?? '1', 36) || 1);

let ctx: AudioContext | null = null; export const audioCtx = () => { if (!ctx) ctx = new (window.AudioContext || (window as any).webkitAudioContext)(); if (ctx.state === 'suspended') void ctx.resume().catch(() => {}); return ctx; };
const bufs = new Map<string, Promise<AudioBuffer>>(); const load = (s: Song) => { let p = bufs.get(s.id); if (!p) { p = fetch(s.url).then(r => r.arrayBuffer()).then(b => audioCtx().decodeAudioData(b)); p.catch(() => bufs.delete(s.id)); bufs.set(s.id, p); while (bufs.size > 2) bufs.delete(bufs.keys().next().value!); } return p; };
export const volume = () => { const s = getSave().settings; return Math.min(1, s.master * Math.max(.0, s.bgm)); };
/** 一首歌从加载到放完 */
export class SongPlayer {
  chart!: Chart; private src: AudioBufferSourceNode | null = null; private g: GainNode; private lp: BiquadFilterNode; private t0 = 0; private from = 0; private held = 0; private skew: number | null = null; private at = 0; buf: AudioBuffer | null = null; playing = false; ended = false; private lvl = 1;
  constructor(public song: Song) { const c = audioCtx(); this.g = c.createGain(); this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 20000; this.g.connect(this.lp); this.lp.connect(c.destination); this.g.gain.value = 0; walkman.suppress(true); }
  async load() { [this.chart, this.buf] = await Promise.all([chartOf(this.song.id), load(this.song)]); return this; }
  /** 从第 from 秒放起；lead 秒以后才出声（倒数用） */
  play(from = 0, lead = 0) { if (!this.buf) return; const c = audioCtx(); this.stopSrc(); const s = c.createBufferSource(); s.buffer = this.buf; s.connect(this.g); this.t0 = c.currentTime + .05 + lead; this.from = from; s.start(this.t0, from); s.onended = () => { if (this.src === s) { this.playing = false; this.ended = true; } }; this.src = s; this.playing = true; this.ended = false; this.skew = null; this.level(this.lvl, .02); }
  /** 现在听到的是歌的第几秒（扣掉输出延迟）。音频时钟是一格一格跳的，延迟值也在抖，直接拿来画音符会一顿一顿；
   *  所以走的是系统时钟，只拿音频时钟慢慢校准，差得多了（卡住、切后台回来）才一步对齐 */
  get time() {
    if (!this.playing) return this.held; const c = audioCtx(), lat = Math.min(.25, (c as any).outputLatency || c.baseLatency || 0), raw = c.currentTime - this.t0 + this.from - lat, now = performance.now() / 1000;
    if (this.skew === null || Math.abs(raw - now - this.skew) > .06) this.skew = raw - now; else this.skew += (raw - now - this.skew) * Math.min(.5, (now - this.at) * 1.2); this.at = now; return this.held = now + this.skew;
  }
  get beat() { return beatAt(this.chart, this.time); }
  level(k: number, sec = .3, cut = 20000) { this.lvl = k; const c = audioCtx(); this.g.gain.setTargetAtTime(k * volume(), c.currentTime, sec / 3); this.lp.frequency.setTargetAtTime(cut, c.currentTime, sec / 3); }
  pause() { if (!this.playing) return; this.held = this.time; this.playing = false; this.stopSrc(); } resume(lead = 0) { if (!this.playing && !this.ended) this.play(Math.max(0, this.held), lead); }
  private stopSrc() { const s = this.src; this.src = null; if (s) { s.onended = null; try { s.stop(); } catch { /* 还没开始 */ } s.disconnect(); } }
  stop(fade = .4) { this.playing = false; const s = this.src, g = this.g, lp = this.lp; this.src = null; const c = audioCtx(); g.gain.setTargetAtTime(0, c.currentTime, fade / 3); setTimeout(() => { try { s?.stop(); } catch { /* 没放过 */ } s?.disconnect(); g.disconnect(); lp.disconnect(); }, fade * 1000 + 100); walkman.suppress(false); }
}
