"""另外四位替身：露蒂丝、秋凛子、南町、病院坂灵。身体和脸同样来自 VRoid 官方样例；头发、眼睛、衣服、配件都是这里现做的，没有用到任何一位的原模型。"""
from people import *
TH96 = (np.arange(96) + .5) / 96 * 6.28319
def rf(R, a): return np.interp(np.asarray(a) % 6.28319, np.r_[TH96[-1] - 6.28319, TH96, TH96[0] + 6.28319], np.r_[R[-1], R, R[0]])
def flat(c, k=.0): return lambda u, v: shade(np.ones(u.shape + (3,)) * hexc(c), 1 - k * v)
def fold(n, k=.1, a=.3): return lambda u, v: 1 - k * (.5 + .5 * np.sin(u * 6.28319 * n + 1.3 * np.sin(u * 19))) * sm(a, 1, v)
def lined(s, m, cell, inner='#d8d2e2', gap=.0035, D=None):
    """外面 + 往里缩一点的里衬"""
    m = s.add(m, cell, D); i = m.copy().flip(); i.P = i.P + i.N * gap; i.D = m.D.copy(); i.T = np.full_like(i.T, .5); s.add(i, s.atlas.cell(16, 16, flat(inner))); return m
def torso(s, y0, y1, x, off, cell, open=None, sub=1, w=.32, inner=None, plain=False):
    """贴身上衣。open(y)=前襟开多宽（米）"""
    def ins(P):
        d = np.min([P[:, 1] - y0, y1 - P[:, 1], x - np.abs(P[:, 0])], 0)
        if open is not None: g = np.array([open(y) for y in P[:, 1]]); d = np.where(P[:, 2] > .012, np.minimum(d, np.abs(P[:, 0]) - g), d)
        return d
    m = s.b.shell(ins, off if callable(off) else (lambda P: np.full(len(P), off)), sub); back = m.P[:, 2] < -.005; m.T = np.stack([np.where(back, np.where((m.P[:, 0] > 0) | plain, .985, .015), np.clip(.5 + m.P[:, 0] / w, 0, 1)), (y1 - m.P[:, 1]) / (y1 - y0)], 1); return lined(s, m, cell, inner) if inner else s.add(m, cell)
def skirt(s, y0, y1, flare, cell, nc=10, gap=0., pleat=(12, .008), off=.016, name='skirt', rows=20, na=73, inner='#cfc6da', back=0., wave=0., leg=.82):
    """裙摆/衣摆：从腰往下放，nc 条摆动骨骼。gap=正前方开口（弧度，0=一整圈）"""
    b = s.b; w_ = b.ring(min(y0, .985)); hip = np.maximum(b.ring(.86, hull=True), b.ring(.92, hull=True)); g = lambda y: gap * lerp(1, 1.35, sm(.95, y1, y)) if gap else 0.
    def R(a, y):
        d = np.maximum(.93 - y, 0); r = lerp(rf(hip, a), rf(w_, a), sm(.87, .97, y)) + off + d * (flare + back * np.cos(a - np.pi)); k = np.sin(a * pleat[0]); return r + pleat[1] * sm(.95, y1, y) * np.sign(k) * np.abs(k) ** .55
    yb = np.linspace(.90, y1 + .02, 4); ka = [lerp(g(.6) + .12, 6.28319 - g(.6) - .12, k / (nc - 1)) if gap else 6.28319 * k / nc for k in range(nc)]; ch = [b.chain(f'{name}{k}', 'J_Bip_C_Hips', [np.array([np.sin(a) * R(a, y), y, -.005 + np.cos(a) * R(a, y)]) for y in yb]) for k, a in enumerate(ka)]
    Y = np.r_[np.linspace(y0, .92, 5), np.linspace(.90, y1, rows - 5)] if y0 > .925 else np.linspace(y0, y1, rows); n = len(Y); G = np.zeros((na, n, 3)); A = np.zeros((na, n))
    for j, y in enumerate(Y): a = np.linspace(g(y), 6.28319 - g(y), na); A[:, j] = a; r = R(a, y); G[:, j] = np.stack([np.sin(a) * r, np.full(na, y) + wave * np.sin(a * pleat[0]) * sm(.6, y1, y), -.005 + np.cos(a) * r], 1)
    def W(P, a, y):
        D = b.skin(P, 10, noarm=1.); t = sm(.95, .88, y); D *= (1 - t)[:, None]; k = (a - ka[0]) / (ka[1] - ka[0]); k = np.clip(k, 0, nc - 1 - 1e-6) if gap else k % nc; i = k.astype(int); f = k - i; q = np.clip(np.interp(-y, -yb, np.arange(4)), 0, 3 - 1e-6); e = q.astype(int); h = q - e; C = np.array(ch); rw = np.arange(len(P))
        for di, wi in ((0, 1 - f), (1, f)):
            for dj, wj in ((0, 1 - h), (1, h)): np.add.at(D, (rw, C[(i + di) % nc if not gap else np.minimum(i + di, nc - 1), np.minimum(e + dj, 3)]), t * wi * wj)
        # 裙子跟着大腿和小腿走一大半：坐下、抬腿时腿不会从布里穿出来
        ky = b.pos['J_Bip_L_LowerLeg'][1]; k = leg * sm(.90, .76, y); D *= (1 - k)[:, None]; L = sm(-.055, .055, P[:, 0]); lo = sm(ky + .035, ky - .045, y)
        for S_, w_s in (('L', L), ('R', 1 - L)): D[:, b.idx[f'J_Bip_{S_}_UpperLeg']] += k * w_s * (1 - lo); D[:, b.idx[f'J_Bip_{S_}_LowerLeg']] += k * w_s * lo
        return D
    m = outward(grid(G), np.array([0, .7, -.005])); lined(s, m, cell, inner, .004, W(m.P, A.ravel(), m.P[:, 1])); s.skirtR = R; s.skirtW = W; s.hem = (G[:, -1], A[:, -1]); return R
def sleeve(s, xs, ry, rz=None, cell=None, folds=0., nf=9, drop=0., inner=None, n=30):
    """袖子：ry/rz 比手臂多出多少（上下 / 前后），两边一起做"""
    b = s.b; rz = ry if rz is None else rz; xs = np.asarray(xs, float); ry = np.asarray(ry, float) * np.ones(len(xs)); rz = np.asarray(rz, float) * np.ones(len(xs))
    for sg in (1, -1):
        a = np.linspace(0, 6.28319, n + 1); P = np.zeros((len(xs), n + 1, 3)); r0 = np.interp(xs, [.08, .12, .2, .3, .4, .5, .56], [.040, .037, .031, .026, .027, .021, .021]); cz = np.interp(xs, [.08, .2, .3, .45, .56], [-.012, -.017, -.017, -.021, -.02]); cy = np.interp(xs, [.08, .12, .2, .4, .56], [1.236, 1.238, 1.242, 1.247, 1.246])
        for i, x in enumerate(xs): f = folds * (.5 + .5 * np.sin(a * nf + np.sin(x * 40) * .5)) * min(1, (ry[i] + rz[i]) / .04); P[i] = np.stack([np.full(n + 1, sg * x), cy[i] + np.cos(a) * (r0[i] + ry[i] + f) - drop * ry[i], cz[i] + np.sin(a) * (r0[i] + rz[i] + f)], 1)
        m = grid(P); c = np.repeat(P[:, :-1].mean(1), n + 1, 0); m.normals(); m = m.flip().normals() if ((m.P - c) * m.N).sum() < 0 else m; k = cy.repeat(n + 1); m.D = b.skin(np.stack([m.P[:, 0], k + (m.P[:, 1] - k) * .4, m.P[:, 2] * .4 + cz.repeat(n + 1) * .6], 1), 12); m.T[:, 1] = np.tile(a / 6.28319, len(xs)); m.T[:, 0] = np.repeat((xs - xs[0]) / (xs[-1] - xs[0]), n + 1)
        (lined(s, m, cell, inner, .003) if inner else s.add(m, cell))
def collar(s, cell, g=.30, spread=1., h=1., r=.046, inner='#c8c0d6', stand=True):
    """小翻领"""
    n = 44; a = np.linspace(g, 6.28319 - g, n); st = np.stack([np.sin(a) * r, 1.305 - .012 * np.cos(a), -.026 + np.cos(a) * r], 1); col = np.zeros((n, 5, 3)); d = np.stack([np.sin(a), 0 * a, np.cos(a)], 1); fr = sm(.3, 1, np.cos(a))
    for k, (o, y) in enumerate(((0, .0), (.005, .006), (.016, -.004), (.026, -.018), (.034, -.034))): col[:, k] = st + d * (o * spread * (1 + .15 * fr))[:, None] + np.stack([0 * a, y * h * (1 + .45 * fr), 0 * a], 1)
    m = outward(grid(col), np.array([0, 1.26, -.026])); D = s.b.skin(col.reshape(-1, 3) * [.6, 1, .6], noarm=1); lined(s, m, cell, inner, .002, D)
    if stand: s.add(outward(grid(np.stack([st - d * .002 + [0, -.05, 0], st + [0, .004, 0]], 1)), np.array([0, 1.28, -.026])), s.atlas.cell(16, 16, flat(inner)), None)
def lapel(s, ln, cell, g=.24, off=(.020, .010), inner='#b9b2cc', r=.054, y=1.290, noarm=.72, n=81):
    """大翻领/披肩：ln(a)=每个方向垂多长"""
    b = s.b; a = np.linspace(g, 6.28319 - g, n); G = b.drape(a, r, y, np.array([ln(q) for q in a]), 14, lambda t: off[0] + off[1] * t, smooth=2); m = outward(grid(G), np.array([0, 1.1, -.01])); s.mt = metric(G); D = b.skin(m.P, 14, noarm=noarm); lined(s, m, cell, inner, .003, D); return G
def socks(s, top, cell, bottom=0.):
    m = s.b.shell(lambda P: np.min([top - P[:, 1], P[:, 1] - bottom, .2 - np.abs(P[:, 0])], 0), lambda P: -.004 + .0068 * sm(.075, .105, P[:, 1]) + .002 * sm(top - .025, top - .005, P[:, 1]), 0); m.T = np.stack([(np.arctan2(np.abs(m.P[:, 0]) - .069, m.P[:, 2] + .01) / 6.28319 + .5) % 1, (top - m.P[:, 1]) / top], 1); s.add(m, cell)
def shoes(s, dark, gain=2.4, gold=1.):
    b = s.b; p = b.g.prims('Shoes')[0]; m = b.mesh(p); m.P = m.P + m.N * .0022; so = np.array(b.g.image(p['mat']).convert('RGB').resize((512, 512), Image.LANCZOS), np.float32); l = so.mean(-1) / 255; g = sm(.10, .22, (so[..., 0] - so[..., 2]) / 255) * sm(.35, .55, l) * gold; so = lerp(np.clip(hexc(dark) * (.62 + l * gain)[..., None], 0, 255), so * [1.05, 1, .85], g[..., None]); s.add(m, s.atlas.cell(512, 512, lambda u, v: so, pad=0))
def ribbonstrip(s, pa, w, n, cell, chain=None, D=None, seg=2, both=True):
    G, _, N = ribbon(pa, w, n, seg=seg); m = grid(G); m.normals(); k = len(pa)
    if chain is not None:
        t = np.linspace(0, 1, k); D = np.zeros((len(m.P), s.b.MAXB)); nb = len(chain); q = np.clip(np.repeat(t, seg + 1) * (nb - 1), 0, nb - 1.001); i = q.astype(int); rw = np.arange(len(D)); D[rw, np.array(chain)[i]] = 1 - (q - i); D[rw, np.array(chain)[i + 1]] += q - i
    s.add(m, cell, D); return m
def sash(s, at, a, l, w, cell, name, parent='J_Bip_C_Hips', out=.10, dx=0.):
    tt = np.linspace(0, 1, 16); o = np.array([np.sin(a), 0, np.cos(a)]); e = np.array([np.cos(a), 0, -np.sin(a)]); pa = np.asarray(at) - [0, .006, 0] + np.outer(-tt * l, [0, 1, 0]) + np.outer(.006 + tt * out * l / .4, o) + np.outer(dx * (1 + tt * 2) + .007 * np.sin(tt * 8 + dx * 90), e); ch = s.b.chain('sash' + name, parent, [pa[i] for i in (0, 5, 10, 15)]); ribbonstrip(s, pa, np.full(16, w) + .25 * w * tt, o, cell, ch)
def scalp(s, seed, C=(0, 1.447, -.018), rad=(.107, .116, .130)): return Hair(s.b, C, rad, seed=seed)
def bangs(h, L, spread=.80, el=1.10, k=1.0, side=.2, dt=1.):
    for a, l, w, d, k1 in L: h.lock(a * spread, el, l * k, w * 1.15, dth=a * .10 + d * dt, k0=.985, k1=k1, seg=16, taper=1.8, wide=.5, side=-np.sign(a) * side, tip=.004)
def backhair(h, length, n=(15, 17, 10), w=(.064, .056, .050), a0=1.25, curl=.25, rnd=.03, taper=1.9):
    """短发后脑三层"""
    r = h.r
    for a in np.linspace(a0 + .3, 6.28319 - a0 - .3, n[0]): h.lock(a, .55, length * .90 + r.rand() * rnd * .6, w[0], dth=r.rand() * .1 - .05, k0=.96, k1=.985, curl=-.5, inner=1, seg=12, taper=2.2)
    for a in np.linspace(a0, 6.28319 - a0, n[1]): h.lock(a + r.rand() * .06, 1.15 - .1 * r.rand(), length + r.rand() * rnd, w[1] + r.rand() * .012, dth=(r.rand() - .5) * .22, k0=.985, k1=1.02, curl=curl * (r.rand() - .3) * 4, seg=14, taper=taper)
    for a in np.linspace(a0 + .25, 6.28319 - a0 - .25, n[2]): h.lock(a, 1.38, length * .90 + r.rand() * rnd, w[2], dth=(r.rand() - .5) * .4, k0=1.0, k1=1.045, curl=curl * 2 * r.rand(), seg=14, taper=taper * .9, tip=.006)
def longhair(s, h, length, nc=7, a0=1.55, dens=22, w=.058, wave=.006, name='hair', curl=.3, k=1.03, taper=2.6, lay=2):
    """披到背后的长发：nc 条摆动骨骼，发束按方位分给最近的一条"""
    r = h.r; ka = np.linspace(a0, 6.28319 - a0, nc); ch = []; wm = .34
    for i, a in enumerate(ka): h.lock(a, 1.0, length, .05, k0=.99, k1=k, seg=24); P = h.last; h.ms.pop(); ch.append(s.b.chain(f'{name}{i}', 'J_Bip_C_Head', [P[int(24 * q)] for q in (wm, .55, .76, .97)]))
    for q in range(lay):
        for a in np.linspace(a0 - .12, 6.28319 - a0 + .12, dens - q * 5):
            a += (r.rand() - .5) * .08; i = int(np.argmin(np.abs(ka - a))); h.lock(a, 1.0 + .2 * r.rand() - q * .3, length * (1 - .05 * q - .09 * r.rand() - .10 * np.abs(np.cos(a / 2)) ** 2), w * (.85 + .4 * r.rand()), dth=(r.rand() - .5) * .10, k0=.99 - q * .02, k1=k - q * .035 + r.rand() * .015, curl=curl * r.rand(), seg=22, taper=taper, bones=ch[i], wmap=wm, wave=wave)
    return ch
def tailof(s, h, path, name, n=9, R=.016, w=.036, col=None, seg=22, nb=5):
    """一束马尾：path(t)->(k,3)"""
    tt = np.linspace(0, 1, seg); C = path(tt); tb = s.b.chain(name, 'J_Bip_C_Head', [C[int(q * (seg - 1))] for q in np.linspace(0, 1, nb)]); T = nrm(np.gradient(C, axis=0)); up = nrm(np.cross(T, [0, 0, 1.])); sd = np.cross(T, up); r = h.r
    for k in range(n):
        ph = k / n * 6.283 + r.rand() * .3; rr = R * (.4 + 1.6 * np.sin(np.clip(tt * 1.05, 0, 1) * 2.7)) * (.8 + .4 * r.rand()); o = up * np.cos(ph) + sd * np.sin(ph); pa = C + o * rr[:, None] + up * (np.sin(tt * 7 + ph) * .006 * tt)[:, None]; l = 1 - .16 * r.rand(); ww = w * (.8 + .4 * r.rand()) * np.minimum(.35 + 1.6 * tt, 1) * np.maximum(1 - (tt / l).clip(0, 1) ** 2.6, 0) ** .8 + .0008; G, B, N = ribbon(pa, ww, o, .0, 4, .2)
        for f in (0, 1):
            q = grid(G - (N[:, None] * .002 if f else 0)); q.normals(); q = q.flip() if ((q.N * np.repeat(o, 5, 0)).sum(1).mean() < 0) != bool(f) else q; u0 = r.rand() * .7; q.T = np.stack([(u0 + np.tile(np.linspace(0, 1, 5), seg) * .12) * .5 + .5 * f, np.clip(np.repeat(col(tt) if col else h.color(pa, tt), 5), .01, .99)], 1); D = np.zeros((seg * 5, s.b.MAXB)); x = np.clip(np.repeat(tt, 5) * (nb - 1), 0, nb - 1.01); i = x.astype(int); rw = np.arange(seg * 5); D[rw, np.array(tb)[i]] = 1 - x % 1; D[rw, np.array(tb)[i + 1]] += x % 1; q.D = D; h.ms.append(q)
    return tb
def lathe(prof, c, tilt=(0, 0), n=48, q=20, sx=1., bump=None):
    prof = np.asarray(prof, float); a = np.linspace(0, 6.28319, n + 1); t = np.linspace(0, 1, q); pr = np.stack([np.interp(t, np.linspace(0, 1, len(prof)), prof[:, i]) for i in (0, 1)], 1); pr[1:-1] = (pr[:-2] + pr[1:-1] * 2 + pr[2:]) / 4; G = np.stack([np.outer(np.sin(a), pr[:, 0]) * sx, np.tile(pr[:, 1], (n + 1, 1)), np.outer(np.cos(a), pr[:, 0])], -1)
    if bump is not None: G = bump(G, a, t)
    m = grid(G); m.P = turn(m.P, *tilt) + np.asarray(c); return outward(m, np.asarray(c))
def turn(P, rx=0, rz=0): c, s_ = np.cos(rx), np.sin(rx); P = np.stack([P[:, 0], P[:, 1] * c - P[:, 2] * s_, P[:, 1] * s_ + P[:, 2] * c], 1); c, s_ = np.cos(rz), np.sin(rz); return np.stack([P[:, 0] * c - P[:, 1] * s_, P[:, 0] * s_ + P[:, 1] * c, P[:, 2]], 1)
def blob(c, r, sc=(1, 1, 1), rx=0, rz=0, n=16, m=12): o = sphere((0, 0, 0), 1, n, m); o.P = turn(o.P * np.asarray(sc) * r, rx, rz) + np.asarray(c); return outward(o, np.asarray(c))
HD = 'J_Bip_C_Head'
def onhead(s, m, cell): return s.add(m, cell, s.b.one(HD, len(m.P)))
BANG = ((-.98, .176, .034, -.16, 1.03), (-.74, .158, .038, -.22, 1.045), (-.50, .146, .040, -.20, 1.035), (-.27, .143, .036, -.12, 1.055), (-.05, .152, .036, .03, 1.035), (.13, .158, .030, -.10, 1.06), (.32, .142, .038, .16, 1.035), (.54, .148, .040, .22, 1.05), (.77, .160, .038, .22, 1.035), (1.0, .178, .034, .15, 1.03))
def hairout(s, h, tex): return ('Hair', h.mesh(), 'HAIR_front', tex, None, None)
def front(b, x, y):
    """胸口表面在 (x,y) 处的 z"""
    if not hasattr(b, 'ft'): k = (b.sP[:, 2] > .0) & (b.sP[:, 1] > .9) & (b.sP[:, 1] < 1.30) & (np.abs(b.sP[:, 0]) < .16); b.fp = b.sP[k]; b.ft = cKDTree(b.fp[:, :2])
    d, i = b.ft.query(np.c_[np.atleast_1d(x), np.atleast_1d(y)], 24); return b.fp[i][..., 2].max(1)
def eri(s, cell, inner, w=.030, end=1.085, cross=.040, off=.013, lay=(1, -1)):
    """和服领：从后颈绕过来，在胸前左压右交叉"""
    b = s.b
    for k, sg in enumerate(lay):
        a = np.linspace(3.1416, 1.05, 12); nk = np.stack([np.sin(a) * .058, 1.302 - .012 * np.cos(a) - .006, -.026 + np.cos(a) * .054], 1); t = np.linspace(0, 1, 16)[1:]; x = lerp(nk[-1, 0], -cross, t ** .92); y = lerp(nk[-1, 1], end, t); z = lerp(nk[-1, 2] + .002, front(b, x, y) + off + .003 * (1 - k), sm(0, .22, t)); z = np.convolve(np.r_[z[:1], z, z[-1:]], [.25, .5, .25], 'valid'); pa = np.r_[nk, np.stack([x, y, z], 1)]; pa[:, 0] *= sg; n = nrm(pa - np.stack([0 * pa[:, 0], pa[:, 1] - .02, np.full(len(pa), -.03)], 1)); n[:12, 1] += .5 * np.linspace(1, .3, 12); G, _, N = ribbon(pa, np.full(len(pa), w), n, seg=4, cup=.10); m = grid(G); m.normals(); m = m.flip().normals() if (m.N * np.repeat(N, 5, 0)).sum() < 0 else m
        if sg < 0: m.T[:, 1] = 1 - m.T[:, 1]
        lined(s, m, cell, inner, .003, b.skin(m.P, 10, noarm=.9))
def knees(s, lo, hi, arm=.44): s.skinmesh(lambda P: np.max([np.minimum(P[:, 1] - 1.262, 1.42 - P[:, 1]), np.abs(P[:, 0]) - arm, np.minimum(hi - P[:, 1], P[:, 1] - lo)], 0))
def under(s, y0, y1, c, k=.004):
    """安全裤：裙子底下总有一层"""
    m = s.b.shell(lambda P: np.min([y1 - P[:, 1], P[:, 1] - y0, .3 - np.abs(P[:, 0])], 0), lambda P: np.full(len(P), k), 0); m.T[:] = .5; s.add(m, s.atlas.cell(16, 16, flat(c)))
# ---------- 露蒂丝：院长。白大褂、薰衣草长发、头顶一只鸽子 ----------
def ludis(dst):
    s = Person(skin='#fff1ea', scalp='#b4a2da', lash='#4a3560', brow='#9784c2', eye=dict(rim='#4e3380', dark='#6446a0', mid='#b478b4', light='#ffd07c', pupil='#40266a', glow='#ffe8b0'), face=dict(tilt=.02, eh=1.28, ey=.0005)); b = s.b; A = s.atlas; s.blushk = .18; s.face(); knees(s, .10, .70); under(s, .70, .97, '#3c3052')
    def shirt(u, v):
        x = (u - .5) * .32; y = v * .37; c = np.ones(u.shape + (3,)) * hexc('#d5cfe6'); c = over(c, '#b4a9d0', line(np.abs(x) - .013, .0014, .001)); c = over(c, '#c4bbdc', line((x / .016) % 1 - .5, .08, .1) * (np.abs(x) > .02) * .5)
        for k in range(8): c = over(c, '#8f7fbd', disc(x, y - .06 - k * .036, .0044, .0009))
        return shade(c, 1 - .12 * sm(.7, 1, v))
    torso(s, .93, 1.262, .135, .005, A.cell(512, 512, shirt), sub=0); collar(s, A.cell(256, 64, lambda u, v: over(flat('#b7adcf', .1)(u, v), '#8f83b4', line(v - .9, .05, .03))), h=1.25, spread=1.1)
    f0 = fold(24, .22, .1); skirt(s, .985, .585, .045, A.cell(1024, 256, lambda u, v: shade(over(over(np.ones(u.shape + (3,)) * hexc('#5a4a7c'), '#a99ad0', line(v - .86, .035, .01)), '#a99ad0', line(v - .93, .015, .008)), f0(u, v))), nc=8, pleat=(24, .004), off=.007, leg=.7, name='skirt', rows=14)
    # 白大褂：上身贴身、下摆散开、口袋和彩色小扣子
    def white(u, v, k=.10): return shade(np.ones(u.shape + (3,)) * [250, 247, 252], 1 - k * v)
    def top(u, v):
        x = (u - .5) * .32; y = v * .33; c = white(u, v, .05); c = over(c, '#d9d0e8', line(np.abs(x) - .118, .0014, .001) * .8)
        for k, q in enumerate(('#ff8f9e', '#7fc8f0', '#9fdc9a')): c = over(c, q, disc(x - .058, y - .17 - k * .055, .0058, .0009))
        c = over(c, '#dcd3ea', line(np.abs(np.abs(x + .078) - .026) + 0 * y, .002, .001) * (np.abs(y - .125) < .03)); c = over(c, '#dcd3ea', line(y - .097, .004, .001) * (np.abs(x + .078) < .026)); return c
    torso(s, .945, 1.268, .145, lambda P: .015 + .004 * sm(1.1, .95, P[:, 1]), A.cell(768, 512, top), open=lambda y: lerp(.020, .052, sm(1.0, 1.24, y)), inner='#dcd4ea')
    def low(u, v):
        c = white(u, v, .06); f = np.sin(u * 6.283 * 7 + .8 * np.sin(u * 23)); c = lerp(c, np.ones_like(c) * hexc('#ddd3ee'), (.45 * sm(.2, 1, v) * (.5 - .5 * f))[..., None]); e = np.minimum(u, 1 - u); c = over(c, '#dcd3ea', line(e - .03, .003, .002)); c = over(c, '#dcd3ea', line(v - .95, .006, .004))
        for g in (.155, .845): m_ = (np.abs(u - g) < .055) & (v > .22) & (v < .5); c = over(c, '#f4effa', m_ * .9); c = over(c, '#cbbfe0', (line(np.abs(u - g) - .055, .003, .002) * (v > .22) * (v < .5) + line(v - .22, .02, .008) * (np.abs(u - g) < .055) + line(v - .5, .008, .006) * (np.abs(u - g) < .055)).clip(0, 1))
        for k, q in enumerate(('#ff8f9e', '#7fc8f0', '#9fdc9a', '#ffd27a')): c = over(c, q, disc((u - .985) * 1.6, (v - .10 - k * .2) * .5, .0085, .002))
        return c
    R = skirt(s, .985, .40, .27, A.cell(1024, 512, low), nc=9, gap=.20, pleat=(11, .007), off=.024, leg=.0, name='coat', rows=24, inner='#dcd4ea', back=.06)
    lapel(s, lambda a: .085 + .10 * sm(.45, .92, np.cos(a)) * (1 - sm(.93, .985, np.cos(a))) + .02 * -min(0, np.cos(a)), A.cell(1024, 192, lambda u, v: over(white(u, v, .04), '#cfc5e2', line(v - .93, .03, .02))), g=.30, off=(.021, .008), inner='#e2dbef')
    x = np.linspace(.085, .485, 14); sleeve(s, x, lerp(.010, .021, sm(.1, .45, x)), None, A.cell(384, 128, lambda u, v: shade(over(white(u, v, 0), '#cbbfe0', line(u - .90, .012, .006)), 1 - .10 * (.5 + .5 * np.sin(u * 40 + np.sin(v * 12.6) * 2)) * sm(.35, .6, u) * (1 - sm(.6, .85, u)))), folds=.003, inner='#dcd4ea')
    red = A.cell(64, 64, lambda u, v: ramp(u, [(0, '#e8465a'), (1, '#b8283e')])); s.cloth.append(bow(b, (0, 1.258, .068), .088, .034, red, 'J_Bip_C_UpperChest', .10, tw=.010))
    # 胸牌：一只鸽子
    card = A.cell(128, 160, lambda u, v: over(over(over(np.ones(u.shape + (3,)) * 255., '#8f7fd0', (v < .22) * 1.), '#8a93b4', np.max([disc(u - .5, v - .62, .17, .02), disc(u - .60, v - .46, .10, .02)], 0)), '#ffb04a', disc(u - .72, v - .47, .035, .02)))
    q = np.array([[-1, -1.25], [1, -1.25], [1, 1.25], [-1, 1.25]]) * .017; G = np.array([[[x_, y_, 0] for y_ in (1, -1)] for x_ in (-1, 1)], float) * [.016, .020, 0]; m = grid(G); m.normals(); m = m if m.N[:, 2].mean() > 0 else m.flip(); P = m.P.copy(); a = .42; m.P = np.stack([P[:, 0] * np.cos(a), P[:, 1], -P[:, 0] * np.sin(a)], 1) + [.078, 1.075, .128]; s.add(m, card, b.one('J_Bip_C_UpperChest', len(m.P)))
    socks(s, .17, A.cell(64, 64, flat('#f6f2fb', .05))); shoes(s, '#c9c2da', 1.0, 0)
    # 头发：薰衣草 → 发尾粉
    h = scalp(s, 21); h.color = lambda P, t: np.clip((1.545 - P[:, 1]) / .80, 0, 1); h.cap(.95, -.62, .05, .80); longhair(s, h, .76, nc=7, dens=24, w=.060, wave=.007)
    for sg in (1, -1):
        for a, e, L, w, k in ((1.22, .8, .30, .040, .99), (1.04, .95, .25, .034, 1.0), (1.42, .95, .36, .046, 1.015), (1.16, 1.05, .33, .038, 1.03), (.98, 1.1, .28, .030, 1.045)): h.lock(sg * a, e, L, w, dth=sg * .10, k0=.99, k1=k, side=-sg * .10, seg=16, taper=1.8)
    bangs(h, BANG); [h.lock(a * .8, 1.16, L, w, dth=d, k0=1.0, k1=1.07, seg=16, taper=1.5, tip=.008) for a, L, w, d in ((-.60, .165, .013, .25), (.05, .170, .012, -.18), (.62, .165, .014, -.28))]
    # 后脑的大白蝴蝶结
    wb = A.cell(256, 128, lambda u, v: over(shade(ramp(u, [(0, '#ece4f8'), (.4, '#ffffff'), (1, '#f1ebfb')]), 1 - .10 * np.abs(np.sin(v * 9.4)) * (1 - u)), '#cdbfe8', line(v - .06, .02, .015) + line(v - .94, .02, .015))); s.cloth.append(bow(b, (0, 1.525, -.115), .30, .125, wb, HD, .17, ry=0))
    # 头顶的鸽子（自己捏的）
    g1 = A.cell(32, 32, lambda u, v: ramp(v, [(0, '#8792b8'), (1, '#6a74a0')])); g2 = A.cell(32, 32, lambda u, v: ramp(v, [(0, '#a9b3d2'), (1, '#8d97bd')])); teal = A.cell(16, 16, flat('#6fb7a8')); bk = A.cell(16, 16, flat('#f4b2a0')); ink = A.cell(16, 16, flat('#2c2a44')); c = np.array([0, 1.5735, .006])
    for at, r, sc, rx, cell in (((0, 0, 0), .040, (.86, .82, 1.12), -.25, g1), ((0, .034, .030), .024, (1, 1, 1), 0, g1), ((0, .018, .024), .0265, (.95, .5, .95), .3, teal), ((0, -.004, -.050), .020, (.8, .30, 1.7), .25, g1), ((.033, .004, -.006), .030, (.24, .62, 1.12), -.2, g2), ((-.033, .004, -.006), .030, (.24, .62, 1.12), -.2, g2), ((0, .030, .056), .0065, (.8, .55, 1.4), .2, bk)): onhead(s, blob(c + np.array(at) * .84, r * .84, sc, rx), cell)
    for sg in (1, -1): onhead(s, blob(c + [sg * .0158, .0335, .0375], .0030, (1, 1, .5), n=8, m=6), ink)
    s.save(dst, [hairout(s, h, hairtex([(0, '#c3aee6'), (.30, '#a898e0'), (.62, '#b8a2e4'), (.85, '#e2b2dc'), (1, '#f4bfd6')]))])
# ---------- 秋凛子：巫女。亚麻色侧单马尾、琥珀眼 ----------
def rinco(dst):
    s = Person(skin='#fff0e4', scalp='#cfb48c', lash='#5a3a2a', brow='#b8966a', eye=dict(rim='#6e3f18', dark='#a05c1c', mid='#e09a34', light='#ffe08c', pupil='#5a3012', glow='#fff0b4'), face=dict(tilt=.045, eh=1.20)); b = s.b; A = s.atlas; s.blushk = .18; s.face(); s.skinmesh(lambda P: np.max([np.minimum(P[:, 1] - 1.262, 1.42 - P[:, 1]), np.min([P[:, 1] - 1.17, .062 - np.abs(P[:, 0]), P[:, 2] - .01], 0), np.abs(P[:, 0]) - .46, np.minimum(.36 - P[:, 1], P[:, 1] - .30)], 0)); under(s, .55, .88, '#a82834')
    def kos(u, v): return shade(np.ones(u.shape + (3,)) * [252, 249, 246], 1 - .06 * v - .05 * sm(.6, 1, v) * (.5 + .5 * np.sin(u * 60)))
    torso(s, .978, 1.272, .145, lambda P: np.full(len(P), .010), A.cell(256, 256, kos), open=lambda y: max(0, (y - 1.185) * .62), inner='#f0e4e2'); eri(s, A.cell(256, 64, lambda u, v: over(over(flat('#fffdfb')(u, v), '#d63a46', line(v - .13, .16, .05)), '#e4d6d8', line(v - .93, .05, .04))), '#f3e4e2')
    x = np.linspace(.072, .505, 17); t = sm(.16, .50, x); wsl = lambda u, v: over(over(shade(np.ones(u.shape + (3,)) * [252, 249, 247], 1 - .09 * (.5 + .5 * np.sin(v * 6.283 * 9)) * sm(.3, 1, u)), '#d63a46', line(u - .93, .016, .006)), '#d63a46', (line((v * 12) % 1 - .5, .30, .08) * line(u - .965, .022, .008)))
    sleeve(s, x, -.007 + .019 * sm(.072, .13, x) + .030 * t, -.007 + .021 * sm(.072, .13, x) + .078 * t, A.cell(512, 256, wsl), folds=.004, nf=9, inner='#f6dcd8')
    f = lambda u, v: 1 - .30 * np.clip(1 - np.abs(((u * 14) % 1) - .5) / .16, 0, 1) * sm(.02, .25, v) - .10 * ((u * 14) % 1); skirt(s, 1.005, .315, .27, A.cell(1024, 512, lambda u, v: shade(over(ramp(v, [(0, '#d8404a'), (.6, '#cc3540'), (1, '#b82a38')]), '#ffd98a', line(v - .955, .008, .004) * .9), f(u, v))), nc=10, pleat=(14, .010), off=.020, name='skirt', rows=26, inner='#8e1c2a')
    belt = skirtband(s, 1.018, .962, .027, A.cell(256, 32, lambda u, v: over(flat('#c42a38')(u, v), '#f6d9a0', line(v - .1, .06, .04) + line(v - .9, .06, .04)))); wr = A.cell(64, 64, lambda u, v: ramp(u, [(0, '#e8505a'), (1, '#b82434')])); rr = s.skirtR(np.array([.0]), np.array([.985]))[0]; s.cloth.append(bow(b, (0, .985, rr + .014), .115, .046, wr, 'J_Bip_C_Hips', 0)); rst = A.cell(32, 128, lambda u, v: over(ramp(v, [(0, '#d63a46'), (1, '#e8606a')]), '#ffe0a8', line(v - .93, .04, .03)))
    for k, dx in enumerate((-.010, .012)): sash(s, (0, .98, rr + .012), 0, .30 - k * .04, .016, rst, f'F{k}', dx=dx)
    socks(s, .345, A.cell(64, 128, flat('#fdfbff', .05))); shoes(s, '#8a2430', 1.6, .4)
    # 头发
    h = scalp(s, 33); h.color = lambda P, t: np.clip((1.545 - P[:, 1]) / .42, 0, 1); h.cap(.95, -.62, .08, .80); backhair(h, .225, w=(.066, .058, .050), curl=.05, taper=2.4)
    for sg in (1, -1):
        for a, e, L, w, k in ((1.22, .8, .255, .040, .99), (1.04, .95, .215, .034, 1.0), (1.42, .95, .275, .044, 1.015), (1.16, 1.05, .275, .034, 1.03), (.98, 1.1, .235, .028, 1.045)): h.lock(sg * a, e, L, w, dth=sg * .12, k0=.99, k1=k, side=-sg * .18, seg=14, taper=2.0)
    bangs(h, [(-.98, .180, .034, -.10, 1.03), (-.74, .160, .040, -.10, 1.045), (-.50, .146, .042, -.04, 1.035), (-.27, .142, .038, .0, 1.055), (-.05, .146, .038, .0, 1.035), (.13, .144, .034, .02, 1.06), (.32, .144, .038, .05, 1.035), (.54, .150, .040, .10, 1.05), (.77, .164, .038, .14, 1.035), (1.0, .182, .034, .12, 1.03)], side=.05); [h.lock(a * .8, 1.16, L, w, dth=d, k0=1.0, k1=1.07, seg=16, taper=1.5, tip=.008) for a, L, w, d in ((-.40, .160, .012, .2), (.42, .158, .012, -.2))]
    tb = tailof(s, h, lambda t: np.stack([.105 + .055 * np.sin(np.clip(t * 1.5, 0, 1) * 1.57) + .012 * np.sin(t * 6), 1.500 + .03 * np.sin(t * 3.1) * (1 - t) - .44 * t ** 1.15, -.050 - .02 * t], 1), 'tailL', n=13, R=.020, w=.044)
    rb = A.cell(128, 64, lambda u, v: over(ramp(u, [(0, '#e23c48'), (1, '#c22a38')]), '#fff2e4', line(v - .1, .05, .03) + line(v - .9, .05, .03))); s.cloth.append(bow(b, (.118, 1.512, -.040), .125, .062, rb, HD, .13, ry=.9)); gd = A.cell(16, 32, lambda u, v: ramp(v, [(0, '#fff0b0'), (1, '#d99a30')])); cb = b.chain('charmL', HD, [[.128, 1.49, -.020], [.130, 1.455, -.016], [.130, 1.435, -.016]]); m = blob((.130, 1.452, -.014), .0115); s.add(m, gd, b.one(b.bones[cb[1]], len(m.P)))
    s.save(dst, [hairout(s, h, hairtex([(0, '#d9bd90'), (.4, '#e6cfa6'), (.75, '#f0dfbe'), (1, '#f8edd6')]))])
def skirtband(s, y1, y0, off, cell, n=64):
    b = s.b; a = np.linspace(0, 6.28319, n + 1); Y = np.linspace(y1, y0, 4); R = b.ring(.985); H = b.ring(.92, hull=True); G = np.stack([np.stack([np.sin(a) * r, np.full(n + 1, y), -.005 + np.cos(a) * r], 1) for y in Y for r in [np.maximum(rf(R, a), lerp(rf(H, a), rf(R, a), sm(.87, .97, y))) + off]], 1); m = outward(grid(G), np.array([0, y0, -.005])); m.T[:, 0] = (m.T[:, 0] * 6) % 1 if False else m.T[:, 0]; return s.add(m, cell, b.skin(m.P, 10, noarm=1))
# ---------- 南町：侦探。短发、大檐帽、黑夹克配荧光绿格子 ----------
def nanting(dst):
    s = Person(skin='#ffeee2', scalp='#9db9ad', lash='#2c2a32', brow='#7f9c8f', eye=dict(rim='#5e3a14', dark='#94601c', mid='#d8962c', light='#ffdc78', pupil='#4a2c10', glow='#fff0ac'), face=dict(tilt=.085, eh=1.12, ew=1.10, jaw=.95), blush='#ffb09c'); b = s.b; A = s.atlas; s.blushk = .13; s.face(); s.skinmesh(lambda P: np.max([np.minimum(P[:, 1] - 1.235, 1.42 - P[:, 1]), np.abs(P[:, 0]) - .46], 0)); K = '#26242e'
    def plaid(u, v, sx=22, sy=5): X = (u * sx) % 1; Y = (v * sy) % 1; c = np.ones(u.shape + (3,)) * hexc('#b6e23c'); c = over(c, '#3a4420', .55 * ((X < .3) * 1.)); c = over(c, '#3a4420', .55 * ((Y < .3) * 1.)); return over(c, '#f4ffd0', (line(X - .65, .05, .04) + line(Y - .65, .05, .04)).clip(0, 1))
    def tee(u, v):
        x = (u - .5) * .32; y = v * .37; c = shade(np.ones(u.shape + (3,)) * [247, 246, 248], 1 - .10 * v); z = np.abs(((x / .05) % 1) - .5) * .05
        for k, (yy, w) in enumerate(((.135, .010), (.158, .005))): c = over(c, K if k == 0 else '#9ccc2c', line(y - yy - z, w, .0012))
        return over(c, '#d8d6de', line(y - .020 - .018 * (1 - np.clip(np.abs(x) / .06, 0, 1) ** 2), .003, .001))
    torso(s, .925, 1.255, .135, .0055, A.cell(768, 512, tee), sub=0)
    # 裤子
    m = b.shell(lambda P: np.min([.975 - P[:, 1], P[:, 1] - .070, .30 - np.abs(P[:, 0])], 0), lambda P: .007 + .016 * sm(.80, .45, P[:, 1]) + .010 * sm(.35, .08, P[:, 1]) + .0025 * np.sin(P[:, 1] * 95 + P[:, 0] * 60) * sm(.5, .2, P[:, 1]), 1); an = (np.arctan2(np.abs(m.P[:, 0]) - .075, m.P[:, 2] + .01) / 6.28319 + .5) % 1; m.T = np.stack([an, (.975 - m.P[:, 1]) / .905], 1); f = np.ptp(m.T[m.F][:, :, 0], axis=1) < .5; m2 = m.copy(); m2.F = m.F[~f]; m.F = m.F[f]; tr = A.cell(512, 768, lambda u, v: over(shade(np.ones(u.shape + (3,)) * hexc('#33303c'), 1.05 - .22 * (.5 + .5 * np.sin(v * 70 + u * 20)) * sm(.6, .9, v)), '#a8d834', line(u - .75, .018, .006))); s.add(m, tr); m2.T[:, 0] = .02; s.add(m2, A.cell(16, 256, lambda u, v: np.ones(u.shape + (3,)) * hexc('#322f3b')))
    skirtband(s, .985, .950, .014, A.cell(256, 32, lambda u, v: over(flat('#1c1a22')(u, v), '#c9ccd6', disc(((u * 26) % 1 - .5) * .5, (v - .5) * .6, .09, .04)))); si = A.cell(16, 32, lambda u, v: ramp(v, [(0, '#f2f4fa'), (1, '#9aa0b0')])); rr = rf(b.ring(.985), np.array([0.]))[0]; o = slab(np.array([[-1.1, -1], [1.1, -1], [1.1, 1], [-1.1, 1]]) * .018, .008, (0, .967, rr + .012)); s.add(o, si, b.one('J_Bip_C_Hips', len(o.P)))
    # 夹克：敞开，格子里衬翻出来
    def jk(u, v): x = (u - .5) * .32; y = v * .32; c = shade(np.ones(u.shape + (3,)) * hexc(K), 1.15 - .2 * v); c = over(c, '#c9ccd6', line(np.abs(np.abs(x) - .105), .002, .001) * (y > .1) * (y < .2)); return over(c, '#4c4858', line(y - .10, .002, .0012))
    torso(s, .930, 1.262, .150, lambda P: .019 + .012 * sm(1.10, .96, P[:, 1]), A.cell(512, 384, jk), open=lambda y: lerp(.074, .060, sm(.95, 1.24, y)), inner='#a8d834')
    lapel(s, lambda a: .070 + .085 * sm(.35, .82, np.cos(a)) + .020 * -min(0, np.cos(a)), A.cell(1024, 192, lambda u, v: over(plaid(u, v, 44, 5), K, line(v - .97, .07, .02))), g=.52, off=(.024, .010), inner=K, noarm=.8)
    hemband(s, .955, .915, .034, .62, A.cell(768, 64, lambda u, v: plaid(u, v, 40, 2)))
    x = np.linspace(.085, .465, 18); t = (x - .085) / .38; sleeve(s, x, .015 + .020 * np.maximum(np.sin(np.clip(t, 0, 1) * 3.1416), 0) ** .7 + .004, None, A.cell(512, 256, lambda u, v: np.where(((u > .52) & (u < .74))[..., None], plaid(v, u, 8, 14), shade(np.ones(u.shape + (3,)) * hexc(K), 1.1 - .18 * (.5 + .5 * np.sin(u * 46 + np.sin(v * 12.6)))))), folds=.005, nf=8, inner=K); xs = np.linspace(.455, .485, 4); sleeve(s, xs, np.array([.012, .014, .014, .011]), None, A.cell(16, 16, flat('#1c1a22')))
    # 颈圈、狗牌
    a = np.linspace(0, 6.28319, 33); G = np.stack([np.stack([np.sin(a) * r, np.full(33, y) - .010 * np.cos(a), -.022 + np.cos(a) * r * 1.02], 1) for y, r in ((1.318, .0445), (1.315, .0465), (1.303, .0470), (1.300, .0455))], 1); m = outward(grid(G), np.array([0, 1.31, -.022])); s.add(m, A.cell(16, 16, flat('#1c1a22')), b.one('J_Bip_C_Neck', len(m.P)))
    zf = lambda y: float(np.interp(y, [1.1, 1.15, 1.2, 1.23, 1.26, 1.29], [.120, .134, .100, .076, .054, .030])); pa = np.array([[sg * .040 * (1 - t_) ** .8, 1.285 - .105 * t_, zf(1.285 - .105 * t_) + .004] for sg, ts in ((1, np.linspace(0, 1, 9)), (-1, np.linspace(1, 0, 9)[1:])) for t_ in ts]); ribbonstrip(s, pa, np.full(len(pa), .0032), (0, 0, 1), si, D=np.repeat(b.skin(pa, 10, noarm=1), 2, 0), seg=1)
    for dx, dz in ((.004, .0), (-.005, .004)): an = np.linspace(0, 6.283, 13)[:-1]; o = slab(np.stack([np.sin(an) * .0095, np.cos(an) * .016], 1), .0025, (dx, 1.166, zf(1.166) + .008 + dz)); s.add(o, si, b.one('J_Bip_C_UpperChest', len(o.P)))
    shoes(s, '#24222a', 1.5, 0)
    # 头发：雾绿短发 + 几缕黑
    h = scalp(s, 45); base = lambda P, t: np.clip((1.545 - P[:, 1]) / .26, 0, 1) * .84; h.color = base; h.cap(.95, -.62, .10, .80); backhair(h, .262, n=(17, 21, 13), w=(.068, .062, .056), curl=.45, rnd=.035, taper=1.6)
    for sg in (1, -1):
        for i, (a, e, L, w, k) in enumerate(((1.22, .8, .225, .040, .99), (1.04, .95, .180, .034, 1.0), (1.42, .95, .262, .046, 1.015), (1.16, 1.05, .240, .040, 1.03), (.98, 1.1, .215, .030, 1.045), (1.62, 1.0, .245, .046, 1.03))): h.color = (lambda P, t: np.full(len(P), .96)) if sg < 0 and i in (3, 5) else base; h.lock(sg * a, e, L, w, dth=sg * .08, k0=.99, k1=k, curl=.5, side=sg * .12, seg=14, taper=1.5)
    h.color = base; bangs(h, [(-.98, .180, .034, .02, 1.03), (-.74, .172, .042, .16, 1.045), (-.50, .166, .044, .22, 1.035), (-.27, .160, .042, .26, 1.055), (-.05, .158, .040, .26, 1.035), (.13, .152, .036, .24, 1.06), (.32, .148, .038, .22, 1.035), (.54, .150, .040, .20, 1.05), (.77, .164, .038, .16, 1.035), (1.0, .182, .034, .12, 1.03)], side=.0)
    h.color = lambda P, t: np.full(len(P), .96); [h.lock(a * .8, 1.14, L, w, dth=d, k0=1.0, k1=1.062, seg=16, taper=1.7, tip=.005) for a, L, w, d in ((-.88, .182, .020, .08), (-.62, .176, .015, .20), (.90, .170, .016, .12))]
    # 大檐帽
    ct = np.array([0, 1.546, -.030]); cloth = A.cell(256, 128, lambda u, v: shade(ramp(v, [(0, '#3a3744'), (.6, '#2c2a34'), (1, '#1e1c24')]), 1 - .12 * (np.abs(np.sin(u * 12.56)) < .05) * (v < .55))); tl = (-.16, .05)
    onhead(s, lathe([(0, .066), (.060, .066), (.112, .058), (.134, .044), (.132, .032), (.122, .022), (.121, -.006), (.120, -.016)], ct, tl, sx=.95), cloth); onhead(s, lathe([(.1225, .020), (.1235, .016), (.1235, -.008), (.1215, -.014)], ct, tl, sx=.95, q=6), A.cell(256, 32, lambda u, v: plaid(u, v, 40, 2))); gold = A.cell(16, 32, lambda u, v: ramp(v, [(0, '#ffeeb0'), (1, '#d8a03a')]))
    a = np.linspace(-1.12, 1.12, 25); t = np.linspace(0, 1, 7); ed = np.sqrt(np.clip(1 - (a / 1.14) ** 2, 0, 1)); G = np.stack([np.stack([np.sin(a) * (.121 + .062 * q * ed) * .95, -.012 - .030 * q * ed - .006 * np.cos(a) * q, np.cos(a) * (.121 + .062 * q * ed)], 1) for q in t], 1); m = grid(G); m.P = turn(m.P, *tl) + ct; m.normals(); m = m if m.N[:, 1].mean() > 0 else m.flip(); m.D = b.one(HD, len(m.P)); lined(s, m, A.cell(64, 64, lambda u, v: over(ramp(v, [(0, '#1e1c24'), (.7, '#2e2b36'), (1, '#4c4858')]), '#8a8798', line(v - .5, .05, .04) * .5)), '#a8d834', .004, m.D)
    # 帽徽：放大镜
    f = turn(np.array([[0, .012, .136]]), *tl)[0] + ct; an = np.linspace(0, 6.283, 25)[:-1]; o = slab(np.stack([np.sin(an) * .017, np.cos(an) * .017], 1), .006, f); onhead(s, o, gold); o = slab(np.stack([np.sin(an) * .0122, np.cos(an) * .0122], 1), .008, f); onhead(s, o, A.cell(32, 32, lambda u, v: ramp(v, [(0, '#d8f4ff'), (1, '#9ad0ec')]))); o = slab(np.array([[-1, -3], [1, -3], [1, 3], [-1, 3]]) * .0036, .006, (0, 0, 0)); o.P = turn(o.P, 0, .75) + f + [.019, -.019, 0]; o.N = turn(o.N, 0, .75); onhead(s, o, gold)
    s.save(dst, [hairout(s, h, hairtex([(0, '#a9c6ba'), (.35, '#b9d6c9'), (.7, '#a4cabc'), (.88, '#7fae9f'), (.92, '#2c2b33'), (1, '#2c2b33')], streak=.08))])
def hemband(s, y1, y0, off, gap, cell, n=57):
    b = s.b; a = np.linspace(gap, 6.28319 - gap, n); Y = np.linspace(y1, y0, 4); H = np.maximum(b.ring(.92, hull=True), b.ring(.95, hull=True)); G = np.stack([np.stack([np.sin(a) * r, np.full(n, y), -.005 + np.cos(a) * r], 1) for y, k in zip(Y, (0, .003, .003, -.002)) for r in [rf(H, a) + off + k]], 1); m = outward(grid(G), np.array([0, y0, -.005])); return lined(s, m, cell, '#26242e', .004, b.skin(m.P, 10, noarm=1))
# ---------- 病院坂灵：诊所前台。蓝发遮一只眼、紫眼、尖耳朵、护士裙，旁边飘着一只小幽灵 ----------
def ling(dst):
    s = Person(skin='#fbf1f4', scalp='#86a8de', lash='#3a3560', brow='#7f9fd6', eye=dict(rim='#3c2a78', dark='#5a3fae', mid='#9a72e6', light='#e2c0ff', pupil='#32206a', glow='#f4dcff'), face=dict(tilt=-.03, eh=1.24), blush='#f3a4c0'); b = s.b; A = s.atlas; s.blushk = .18; s.face(); knees(s, .28, .50, .14); under(s, .56, .90, '#c9bfe6'); W = [250, 250, 255]
    def dress(u, v):
        x = (u - .5) * .32; y = v * .31; c = shade(np.ones(u.shape + (3,)) * W, 1 - .06 * v); c = over(c, '#a9bdf0', line(np.abs(x) - .040, .0022, .001)); c = over(c, '#a9bdf0', line(y - .292, .012, .002))
        for k in range(5): 
            for g in (-1, 1): c = over(c, '#8f7fe0', disc(x - g * .024, y - .060 - k * .044, .0058, .0009)); c = over(c, '#d9d0ff', disc(x - g * .024 + .0016, y - .0585 - k * .044, .0019, .0009))
        return c
    torso(s, .955, 1.264, .138, .0085, A.cell(768, 512, dress)); collar(s, A.cell(256, 64, lambda u, v: over(flat('#bccaf4')(u, v), '#ffffff', line(v - .86, .06, .03))), h=1.5, spread=1.25, g=.22)
    f = fold(12, .16, .1); skirt(s, .99, .415, .235, A.cell(1024, 384, lambda u, v: shade(over(over(ramp(v, [(0, '#fbfbff'), (.7, '#f0f0ff'), (1, '#dfe4fb')]), '#9fb4ee', line(v - .90, .030, .008)), '#b7a2ea', line(v - .955, .012, .006)), f(u, v))), nc=9, pleat=(12, .010), off=.017, name='skirt', rows=20, inner='#cfc8ea')
    # 围裙前片
    a = np.linspace(-.72, .72, 21); Y = np.r_[.992, np.linspace(.96, .475, 15)]; G = np.zeros((21, len(Y), 3)); AA = np.zeros((21, len(Y)))
    for j, y in enumerate(Y): q = a * lerp(.62, 1, sm(.98, .80, y)); r = s.skirtR(q, y) + .011 + .008 * sm(.80, .5, y); G[:, j] = np.stack([np.sin(q) * r, np.full(21, y), -.005 + np.cos(q) * r], 1); AA[:, j] = q % 6.28319
    m = outward(grid(G), np.array([0, .7, -.10])); gh = lambda u, v, x0, y0, r: np.max([disc(u - x0, v - y0, r, .01), ((np.abs(u - x0) < r) & (v > y0) & (v < y0 + r * 1.25 + r * .25 * np.sin((u - x0) / r * 9.4))) * 1.], 0)
    def apron(u, v):
        c = np.ones(u.shape + (3,)) * [255, 255, 255.]; e = np.min([u, 1 - u, 1 - v], 0); c = over(c, '#c4b4f0', line(e - .035, .012, .008)); U = (u - .5) * .9
        for x0 in (-.24, .24): c = over(c, '#e6e2fb', ((np.abs(U - x0) < .13) & (v > .34) & (v < .62)) * 1.); c = over(c, '#a99ae0', line(v - .34, .016, .008) * (np.abs(U - x0) < .13))
        c = over(c, '#a99ae0', gh(U, v * .8, .24, .36, .045)); return over(c, '#ffffff', disc(U - .225, v * .8 - .36, .008, .006) + disc(U - .255, v * .8 - .36, .008, .006))
    lined(s, m, A.cell(512, 512, apron), '#e4def4', .003, s.skirtW(m.P, AA.ravel(), m.P[:, 1])); skirtband(s, 1.000, .968, .021, A.cell(64, 32, lambda u, v: over(flat('#a99ae6')(u, v), '#ffffff', line(v - .1, .05, .04) + line(v - .9, .05, .04))))
    vb = A.cell(128, 64, lambda u, v: over(ramp(u, [(0, '#9a88de'), (1, '#c4b4f4')]), '#ffffff', line(v - .1, .04, .03) + line(v - .9, .04, .03))); rb = s.skirtR(np.array([3.1416]), np.array([.985]))[0]; s.cloth.append(bow(b, (0, .985, -.005 - rb - .014), .16, .075, vb, 'J_Bip_C_Hips', 0, ry=3.1416)); vs = A.cell(32, 128, lambda u, v: ramp(v, [(0, '#a896e6'), (1, '#d6caf8')])); [sash(s, (0, .98, -.005 - rb - .012), 3.1416, .30 - k * .05, .022, vs, f'B{k}', dx=dx) for k, dx in enumerate((-.014, .014))]; s.cloth.append(bow(b, (0, 1.254, .070), .070, .030, vb, 'J_Bip_C_UpperChest', .045, tw=.008))
    # 泡泡短袖 + 袖口
    x = np.linspace(.070, .215, 16); t = ((x - .085) / .13).clip(0); sleeve(s, x, -.008 + .018 * sm(.070, .105, x) + .034 * np.maximum(np.sin(np.clip(t, 0, 1) ** .9 * 3.1416), 0) ** .7, None, A.cell(256, 256, lambda u, v: shade(np.ones(u.shape + (3,)) * W, 1 - .10 * (.5 + .5 * np.sin(v * 6.283 * 12)))), folds=.005, nf=12); sleeve(s, np.linspace(.208, .232, 4), np.array([.009, .011, .011, .008]), None, A.cell(32, 16, flat('#a9bdf0')))
    socks(s, .345, A.cell(64, 256, lambda u, v: over(flat('#e9e6fa', .05)(u, v), '#9f8fe0', line(v - .045, .02, .01) + line(v - .085, .010, .008)))); shoes(s, '#8c86c8', 1.6, .0)
    # 头发：蓝，刘海盖住右眼；尖耳朵
    h = scalp(s, 57); h.color = lambda P, t: np.clip((1.545 - P[:, 1]) / .56, 0, 1); h.cap(.95, -.62, .06, .80); longhair(s, h, .47, nc=5, dens=20, w=.060, wave=.010, curl=.5)
    for sg in (1, -1):
        for a, e, L, w, k in ((1.02, .95, .22, .032, 1.0), (1.26, 1.05, .33, .046, 1.022), (1.50, .95, .34, .046, 1.015), (.96, 1.1, .29, .032, 1.045), (1.62, 1.0, .32, .046, 1.03)): h.lock(sg * a, e, L, w, dth=sg * .04, k0=.99, k1=k, curl=.2, side=-sg * .08, seg=16, taper=1.9)
    bangs(h, [(-.98, .205, .036, .06, 1.03), (-.78, .206, .046, .10, 1.050), (-.58, .204, .050, .12, 1.062), (-.38, .198, .046, .10, 1.045), (-.20, .184, .040, .06, 1.065), (-.02, .162, .036, .10, 1.035), (.16, .150, .032, .18, 1.06), (.34, .144, .036, .22, 1.035), (.55, .150, .040, .22, 1.05), (.77, .162, .038, .20, 1.035), (1.0, .182, .034, .14, 1.03)], side=.04)
    sk = A.cell(32, 64, lambda u, v: ramp(v, [(0, '#f7dfe4'), (1, '#f3b9c8')]))
    for sg in (1, -1): t = np.linspace(0, 1, 8); pa = np.array([sg * .092, 1.418, -.012]) + np.outer(t, [sg * .058, .030, -.030]) + np.outer(np.sin(t * 3.14), [0, .006, 0]); G, _, N = ribbon(pa, .036 * (1 - t ** 1.5) + .001, (sg * .15, .1, 1), seg=4, cup=-.25); m = grid(G); m.normals(); onhead(s, m, sk); m = grid(G - N[:, None] * .004); m.normals(); onhead(s, m.flip(), sk)
    # 护士帽（小幽灵图案）和发夹
    ct = np.array([0, 1.5445, .004]); a = np.linspace(-1.25, 1.25, 27); Y = np.linspace(0, 1, 6); G = np.stack([np.stack([np.sin(a) * (.100 + .010 * q), .006 + .050 * q * (.72 + .28 * np.cos(a * 1.2)) - .040 * (np.abs(a) / 1.25) ** 2.2, np.cos(a) * (.080 + .006 * q) - .012 * q], 1) for q in Y], 1); m = grid(G); m.P = turn(m.P, .16) + ct; m = outward(m, ct + [0, 0, -.05]); cap = lambda u, v: over(over(over(np.ones(u.shape + (3,)) * 255., '#a99ae6', line(v - .90, .07, .03)), '#8f7fe0', gh((u - .5) * 5.4, v, 0, .40, .19)), '#ffffff', disc((u - .5) * 5.4 - .07, v - .40, .036, .02) + disc((u - .5) * 5.4 + .07, v - .40, .036, .02)); m.T[:, 1] = 1 - m.T[:, 1]; m.D = b.one(HD, len(m.P)); lined(s, m, A.cell(512, 128, cap), '#e6e0f6', .004, m.D)
    # 飘在肩边的小幽灵
    gw = A.cell(64, 64, lambda u, v: ramp(v, [(0, '#dfe6ff'), (.6, '#ffffff'), (1, '#ffffff')])); c = np.array([.235, 1.44, .02]); pr = lathe([(0, .038), (.022, .034), (.034, .016), (.036, -.004), (.032, -.026), (.022, -.044), (.010, -.058), (0, -.064)], c, (.0, .25), n=20, q=14); pk = A.cell(16, 16, flat('#ffb8d2')); ik = A.cell(16, 16, flat('#4a3c8c'))
    parts = [(pr, gw)] + [(blob(c + [g * .012, .008, .0335], .0042, (1, 1.3, .5), n=8, m=6), ik) for g in (1, -1)] + [(blob(c + [g * .021, -.003, .029], .0042, (1.2, .7, .5), n=8, m=6), pk) for g in (1, -1)] + [(blob(c + [g * .037, -.006, .008], .010, (1.2, .7, .7), rz=g * .5, n=10, m=8), gw) for g in (1, -1)]; gb = b.chain('float', HD, [c])[0]
    for o, cell in parts: s.add(o, cell, b.one(b.bones[gb], len(o.P)))
    s.save(dst, [hairout(s, h, hairtex([(0, '#8fb0ec'), (.35, '#7f9fe6'), (.7, '#98a4ee'), (1, '#c9b2f4')]))])
