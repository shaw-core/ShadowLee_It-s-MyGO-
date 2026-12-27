// 音游的按键音：按下去马上响，不管打没打中音符。三台机器各有五种音色，音量 0–100，选歌页和暂停页都能调，三台分开记。
// 每种音色先算成一小段采样存着，按的时候直接放：不用每次现场合成，延迟低，也不会拖慢画面。
import { getSave } from '../../../core/save';
import { outdoor } from '../outdoor/state';
import { audioCtx } from './songs';
export type KeyKind = 'taiko' | 'maimai' | 'chuni';
export type KeySnd = 'don' | 'ka' | 'mai' | 'rub' | 'chuni' | 'air';
/** 一层声音：[波形, 起始频率, 结束频率, 多长, 多响]；波形 n = 噪声（起始频率是中心、结束频率当作带宽） */
type Lay = ['s' | 't' | 'q' | 'n', number, number, number, number, number?];
const CLAP = (f: number): Lay[] => [['n', f, 1.1, .02, .8], ['n', f, 1.1, .02, .8, .011], ['n', f, 1.1, .09, 1, .022]], WOOD: Lay[] = [['s', 1046, 1046, .16, 1], ['s', 4184, 4184, .04, .5], ['n', 2600, .8, .008, .5]];
const TONES: Record<KeyKind, { name: string; s: Partial<Record<KeySnd, Lay[]>> }[]> = {
  taiko: [
    { name: '大鼓', s: { don: [['s', 215, 96, .24, 1], ['t', 440, 215, .09, .75], ['s', 700, 430, .035, .5], ['n', 950, .7, .03, .8]], ka: [['s', 1260, 1080, .06, .9], ['t', 2520, 2300, .03, .5], ['n', 3800, .8, .025, .9]] } },
    { name: '小军鼓', s: { don: [['s', 250, 175, .11, .8], ['t', 500, 380, .05, .5], ['n', 1900, .5, .15, 1]], ka: [['s', 1720, 1650, .035, .9], ['n', 5200, .7, .05, .9]] } },
    { name: '木鱼', s: { don: [['s', 540, 505, .11, 1], ['t', 1080, 1010, .05, .5], ['n', 1500, 1, .008, .5]], ka: [['s', 1010, 965, .08, 1], ['t', 2020, 1930, .04, .5], ['n', 3000, 1, .008, .5]] } },
    { name: '电子鼓', s: { don: [['q', 260, 70, .16, .6], ['s', 180, 60, .2, .8], ['n', 2400, .6, .012, .6]], ka: [['q', 980, 620, .06, .8], ['n', 6500, .8, .06, .6]] } },
    { name: '拍手', s: { don: CLAP(1050), ka: CLAP(2300) } },
  ],
  maimai: [
    { name: '清脆', s: { mai: [['t', 2217, 1480, .045, 1], ['s', 1108, 900, .03, .6], ['n', 5000, .9, .02, .9]] } },
    { name: '铃铛', s: { mai: [['s', 2093, 2093, .2, 1], ['s', 4230, 4230, .12, .55], ['s', 6300, 6300, .06, .3], ['n', 5200, 1, .006, .4]] } },
    { name: '木琴', s: { mai: WOOD } },
    { name: '水滴', s: { mai: [['s', 760, 1980, .075, 1], ['s', 1520, 3200, .04, .35]] } },
    { name: '拍手', s: { mai: CLAP(1700) } },
  ],
  chuni: [
    { name: '轻敲', s: { chuni: [['s', 932, 622, .06, 1], ['t', 1864, 1244, .03, .6], ['n', 2600, .9, .016, .9]] } },
    { name: '电子音', s: { chuni: [['q', 880, 880, .05, .7], ['t', 1760, 1760, .04, .6]] } },
    { name: '玻璃', s: { chuni: [['s', 2637, 2637, .14, 1], ['s', 3951, 3951, .09, .6], ['s', 7050, 7050, .04, .3], ['n', 6000, 1, .006, .5]] } },
    { name: '木琴', s: { chuni: WOOD } },
    { name: '拍手', s: { chuni: CLAP(1500) } },
  ],
};
/** 划过去、抬手：跟音色无关 */
const EXTRA: Partial<Record<KeySnd, Lay[]>> = { rub: [['n', 4600, .9, .035, 1]], air: [['n', 3200, .6, .15, 1], ['s', 620, 1040, .1, .6]] }, QUIET: Partial<Record<KeySnd, number>> = { rub: .3, air: .55 };
const kindOf = (k: KeySnd): KeyKind => k === 'don' || k === 'ka' ? 'taiko' : k === 'mai' || k === 'rub' ? 'maimai' : 'chuni';
export const DEFAULT_VOL = 55;
/** 以前只有关／小／中／大四档，换算成新的音量 */
export const keyVol = (k: KeyKind) => outdoor().keyVol?.[k] ?? ([0, 35, DEFAULT_VOL, 80][outdoor().keySnd ?? 2] ?? DEFAULT_VOL);
export const keyTone = (k: KeyKind) => TONES[k][outdoor().keyTone?.[k] ?? 0] ? outdoor().keyTone?.[k] ?? 0 : 0;
export const toneName = (k: KeyKind) => TONES[k][keyTone(k)].name;
export const setKeyVol = (k: KeyKind, v: number) => { (outdoor().keyVol ??= {})[k] = Math.max(0, Math.min(100, Math.round(v))); };
export const nextTone = (k: KeyKind) => { (outdoor().keyTone ??= {})[k] = (keyTone(k) + 1) % TONES[k].length; };

/** 把几层叠成一段采样，最响的地方拉满 */
export function renderTone(L: Lay[], sr: number): Float32Array<ArrayBuffer> {
  const N = Math.ceil(sr * (Math.max(...L.map(l => (l[5] ?? 0) + l[3])) + .01)), o = new Float32Array(N); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 1073741823.5 - 1;
  for (const [w, f0, f1, dur, g, at = 0] of L) {
    const i0 = Math.floor(at * sr), n = Math.floor(dur * sr); let ph = 0, lo = 0, bd = 0; const F = 2 * Math.sin(Math.PI * Math.min(f0, sr / 6.5) / sr), Q = 1 / Math.max(.5, f1); let pk = 1e-6; const tmp = new Float32Array(n);
    for (let i = 0; i < n; i++) { const u = i / n, env = Math.min(1, i / (sr * .0012)) * Math.exp(-u * 5) * (1 - u); let v: number; if (w === 'n') { lo += F * bd; const hi = rnd() - lo - Q * bd; bd += F * hi; v = bd; } else { ph += f0 * Math.pow(f1 / f0, u) / sr; const p = ph % 1; v = w === 's' ? Math.sin(p * Math.PI * 2) : w === 't' ? 1 - 4 * Math.abs(p - .5) : p < .5 ? .8 : -.8; } tmp[i] = v * env; pk = Math.max(pk, Math.abs(tmp[i])); }
    for (let i = 0; i < n && i0 + i < N; i++) o[i0 + i] += tmp[i] / pk * g;
  }
  let pk = 1e-6; for (const v of o) pk = Math.max(pk, Math.abs(v)); for (let i = 0; i < N; i++) o[i] = Math.tanh(o[i] / pk * 1.5) / Math.tanh(1.5); return o;
}
const bufs = new Map<string, AudioBuffer>(); let bus: GainNode | null = null;
/** 音量 → 放大几倍：100 会轻轻压一下，听着更满但不破 */
export const gainOf = (v: number) => Math.pow(v / 100, 1.6) * 1.5;
const bufOf = (c: AudioContext, k: KeySnd) => { const kind = kindOf(k), i = EXTRA[k] ? -1 : keyTone(kind), key = k + i; let b = bufs.get(key); if (!b) { const d = renderTone(EXTRA[k] ?? TONES[kind][i].s[k]!, c.sampleRate); b = c.createBuffer(1, d.length, c.sampleRate); b.copyToChannel(d, 0); bufs.set(key, b); } return b; };
/** 开打前先把要用的采样算好，第一下就不会慢 */
export const warmKeys = (kind: KeyKind) => { const c = audioCtx(); for (const k of ({ taiko: ['don', 'ka'], maimai: ['mai', 'rub'], chuni: ['chuni', 'air'] } as const)[kind]) bufOf(c, k); };
export function keySound(k: KeySnd) {
  const v = keyVol(kindOf(k)); if (!v) return; const c = audioCtx();
  if (!bus) { bus = c.createGain(); const s = c.createWaveShaper(), q = new Float32Array(1025); for (let i = 0; i < 1025; i++) q[i] = Math.tanh((i / 512 - 1) * 2) * .98; s.curve = q; const half = c.createGain(); half.gain.value = .5; bus.connect(half); half.connect(s); s.connect(c.destination); }
  bus.gain.value = getSave().settings.master; const s = c.createBufferSource(), g = c.createGain(); s.buffer = bufOf(c, k); g.gain.value = gainOf(v) * (QUIET[k] ?? 1); s.connect(g); g.connect(bus); s.start(); s.onended = () => { s.disconnect(); g.disconnect(); };
}
