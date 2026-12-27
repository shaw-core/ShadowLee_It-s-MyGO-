import struct, numpy as np
class Pmx:
    def __init__(s, path):
        b = open(path, 'rb').read(); s.b = b; s.p = 4; s.rd('f'); n = s.rd('B'); g = [s.rd('B') for _ in range(n)]; s.enc = 'utf-8' if g[0] else 'utf-16-le'; s.head = [s.tx() for _ in range(4)]; bt = {1: 'b', 2: 'h', 4: 'i'}; vt = {1: 'B', 2: 'H', 4: 'i'}; bi, bs = bt[g[5]], g[5]; nv = s.rd('i'); P = np.zeros((nv, 3)); N = np.zeros((nv, 3)); T = np.zeros((nv, 2)); J = np.zeros((nv, 4), int); W = np.zeros((nv, 4))
        for i in range(nv):
            v = s.rd('8f'); P[i] = v[:3]; N[i] = v[3:6]; T[i] = v[6:]; s.p += 16 * g[1]; t = s.rd('B')
            if t == 0: J[i, 0] = s.rd(bi); W[i, 0] = 1
            elif t in (1, 3): J[i, :2] = s.rd('2' + bi); w = s.rd('f'); W[i, :2] = w, 1 - w; s.p += 36 if t == 3 else 0
            else: J[i] = s.rd('4' + bi); W[i] = s.rd('4f')
            s.p += 4
        nf = s.rd('i'); s.F = np.frombuffer(b, {1: np.uint8, 2: np.uint16, 4: np.int32}[g[2]], nf, s.p).reshape(-1, 3).astype(int); s.p += nf * g[2]; s.P, s.N, s.T, s.J, s.W = P, N, T, np.maximum(J, 0), W; s.tex = [s.tx() for _ in range(s.rd('i'))]; ti = bt[g[3]]; s.mats = []; o = 0
        for _ in range(s.rd('i')):
            a = s.tx(); s.tx(); d = s.rd('4f'); s.p += 28; fl = s.rd('B'); s.p += 20; t = s.rd(ti); s.rd(ti); s.rd('B'); tf = s.rd('B'); s.rd('B') if tf else s.rd(ti); s.tx(); c = s.rd('i') // 3; s.mats.append(dict(name=a, tex=s.tex[t] if t >= 0 else None, f=(o, o + c), two=fl & 1, dif=d)); o += c
        s.bones = []
        for _ in range(s.rd('i')):
            a = s.tx(); s.tx(); q = s.rd('3f'); par = s.rd(bi); s.rd('i'); fl = s.rd('H'); s.rd(bi) if fl & 1 else s.rd('3f')
            if fl & 0x300: s.rd(bi); s.rd('f')
            if fl & 0x400: s.rd('3f')
            if fl & 0x800: s.rd('6f')
            if fl & 0x2000: s.rd('i')
            if fl & 0x20:
                s.rd(bi); s.rd('i'); s.rd('f')
                for _ in range(s.rd('i')):
                    s.rd(bi)
                    if s.rd('B'): s.rd('6f')
            s.bones.append((a, par, np.array(q)))
        s.morphs = {}; vi = vt[g[2]] if g[2] < 4 else 'i'
        for _ in range(s.rd('i')):
            a = s.tx(); s.tx(); s.rd('B'); t = s.rd('B'); n = s.rd('i')
            if t == 1:
                ii, oo = [], []
                for _ in range(n): ii.append(s.rd(vi)); oo.append(s.rd('3f'))
                s.morphs[a] = (np.array(ii, int), np.array(oo).reshape(-1, 3))
            else:
                z = {0: bs * 0 + g[6] + 4, 2: bs + 28, 3: g[2] + 16, 4: g[2] + 16, 5: g[2] + 16, 6: g[2] + 16, 7: g[2] + 16, 8: g[4] + 1 + 112, 9: g[6] + 4, 10: g[7] + 1 + 24}[t]; s.p += n * z
    def rd(s, f): v = struct.unpack_from('<' + f, s.b, s.p); s.p += struct.calcsize('<' + f); return v if len(v) > 1 else v[0]
    def tx(s): l = s.rd('i'); q = s.b[s.p:s.p + l].decode(s.enc); s.p += l; return q
