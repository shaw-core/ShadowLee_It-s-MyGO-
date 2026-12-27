"""把仓库里的歌分析成谱面素材：固定速度网格 + 每个 16 分音符的起音强度、低音、音高、延音。
用法：python analyze.py <歌曲id> <音频> <输出目录>；谱面本身由 game3d/interlude/arcade/chart.ts 现场生成。"""
import sys, json, numpy as np, librosa
from scipy.ndimage import maximum_filter1d
def main(id_, path, out):
    sr = 22050; y, _ = librosa.load(path, sr=sr, mono=True); dur = len(y) / sr; hop = 256; fps = sr / hop
    S = np.abs(librosa.stft(y, n_fft=2048, hop_length=hop)); f = librosa.fft_frequencies(sr=sr, n_fft=2048); L = np.log1p(S * 20)
    flux = lambda m: np.maximum(0, np.diff(L[m], axis=1, prepend=L[m][:, :1])).mean(0)
    env = flux(slice(None)); low = flux(f < 180); mid = flux((f > 250) & (f < 2600)); hi = flux(f > 4500)
    t0 = librosa.feature.tempo(onset_envelope=env, sr=sr, hop_length=hop, max_tempo=220)[0]
    # 固定速度：在候选速度附近细扫，挑让 16 分网格上起音最集中的
    n = len(env); tt = np.arange(n) / fps; e = env - np.median(env); e = np.maximum(e, 0)
    def score(bpm, seg=slice(None)): w = 2 * np.pi * bpm / 60 * tt[seg]; z = [np.abs(np.sum(e[seg] * np.exp(-1j * w * k))) for k in (1, 2, 4)]; return z[0] + z[1] * 1.1 + z[2] * .9
    cand = [];
    for m in (.5, 2 / 3, 1, 4 / 3, 1.5, 2):
        b = t0 * m
        if 80 <= b <= 215: g = np.arange(b * .96, b * 1.04, .02); v = [score(x) for x in g]; i = int(np.argmax(v)); cand.append((v[i], g[i]))
    bpm = max(cand)[1]; g = np.arange(bpm - .03, bpm + .03, .001); bpm = float(g[int(np.argmax([score(x) for x in g]))])
    if abs(bpm - round(bpm)) < .06: bpm = float(round(bpm))
    beat = 60 / bpm; st = beat / 4
    # 相位：16 分网格对齐起音，再在 4 种里选低音最多的当正拍，再在 4 拍里选小节头
    ph = np.arange(0, st, .001); acc = lambda o, d, ev: np.interp(np.arange(o, dur - .1, d), tt, ev).sum()
    o16 = ph[int(np.argmax([acc(p, st, e) for p in ph]))]; k4 = int(np.argmax([acc(o16 + k * st, beat, e * .5 + np.maximum(0, low - np.median(low)) * 1.5) for k in range(4)])); o4 = o16 + k4 * st
    ch = librosa.feature.chroma_stft(S=S ** 2, sr=sr); nb = int((dur - o4) / beat); bi = lambda i: int((o4 + i * beat) * fps)
    nov = [np.linalg.norm(ch[:, bi(i):bi(i + 1)].mean(1) - ch[:, max(0, bi(i - 1)):bi(i)].mean(1)) if i > 0 and bi(i + 1) < n else 0 for i in range(nb)]
    k1 = int(np.argmax([np.sum(nov[k::4]) + 2 * acc(o4 + k * beat, beat * 4, np.maximum(0, low - np.median(low))) / max(1, nb / 4) for k in range(4)])); off = o4 + k1 * beat
    while off - beat * 4 > -.02: off -= beat * 4
    # 逐段验证：有没有漂移
    drift = []
    for a in np.arange(0, dur - 20, 20):
        m = (tt >= a) & (tt < a + 20); p2 = np.arange(-st / 2, st / 2, .002); drift.append(float(p2[int(np.argmax([np.interp(np.arange(off + np.ceil((a - off) / st) * st, a + 20, st) + q, tt, e).sum() for q in p2]))]))
    # 每 20 秒一个修正量（中值滤波后线性插值），谱面时间 = off + i*st + corr
    dm = [float(np.median(drift[max(0, i - 1):i + 2])) for i in range(len(drift))]; cor = lambda t: np.interp(t, 10 + np.arange(len(dm)) * 20, dm)
    N = int((dur - off) / st); peak = maximum_filter1d(env, int(fps * .05)); C = np.abs(librosa.cqt(y, sr=sr, hop_length=hop, fmin=librosa.note_to_hz('C3'), n_bins=60)); 
    def at(ev, i, w=.035): q = off + i * st; q += cor(q); a = int((q - w) * fps); b = int((q + w) * fps) + 1; return ev[max(0, a):max(1, b)].max() if b > 0 else 0
    E_ = np.array([at(env, i) for i in range(N)]); LO = np.array([at(low, i) for i in range(N)]); MI = np.array([at(mid, i) for i in range(N)]); HI = np.array([at(hi, i) for i in range(N)])
    nz = lambda v: np.clip(v / np.maximum(np.percentile(v, 97), 1e-6), 0, 1); E_, LO, MI, HI = map(nz, (E_, LO, MI, HI)); loc = maximum_filter1d(E_, 9); E_ = np.where(E_ > .16 * loc + .04, E_, 0)
    pit = []; sus = []
    for i in range(N):
        a = int((off + i * st + .02) * fps); c = C[:, a:a + max(2, int(st * fps * .8))].mean(1) if a > 0 else np.zeros(60); c = c * np.linspace(.8, 1.25, 60); p = int(np.argmax(c)); pit.append(p)
        k = 1
        if E_[i] > 0 and c[p] > 0:
            while k < 16 and i + k < N and E_[i + k] < .32 and C[max(0, p - 1):p + 2, int((off + (i + k) * st) * fps):int((off + (i + k + 1) * st) * fps) + 1].mean() > c[p] * .33: k += 1
        sus.append(k)
    d = lambda v: ''.join(str(int(round(x * 9))) for x in v); b36 = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
    json.dump(dict(id=id_, bpm=round(bpm, 3), off=round(float(off), 4), dur=round(dur, 2), dr=[round(x, 3) for x in dm], on=d(E_), lo=d(LO), mi=d(MI), hi=d(HI), pi=''.join(b36[p] for p in pit), su=''.join(b36[k] for k in sus)), open(f'{out}/{id_}.json', 'w'), separators=(',', ':'))
    print(f'{id_:12s} bpm {bpm:.3f} (guess {t0:.1f}) off {off:.3f} dur {dur:.0f} steps {N} onsets {int((E_ > 0).sum())} drift {min(drift):.3f}..{max(drift):.3f}', [round(x, 3) for x in drift])
main(*sys.argv[1:4])
