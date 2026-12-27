"""间章场景的建模工具库（numpy 直接生成网格）。

坐标就是游戏里的坐标：x 右、y 上、z 朝南（看向屏幕外），单位米。
每个图元自带：平铺 UV（按米）、光照贴图用的「展开片」(chart)、顶点色（染色）、简化碰撞体。
"""
import math, zlib, json, os
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
D2R = math.pi / 180
_rng = np.random.default_rng(7)
def seed(s): global _rng; _rng = np.random.default_rng(zlib.crc32(str(s).encode()))
def rnd(a=0.0, b=1.0): return float(_rng.uniform(a, b))
def pick(xs): return xs[int(_rng.integers(len(xs)))]
def lin(h):
    c = np.array([(h >> 16 & 255), (h >> 8 & 255), h & 255], float) / 255
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def shade(h, k):
    """把颜色调亮/调暗（k>1 变亮），返回 hex"""
    r, g, b = h >> 16 & 255, h >> 8 & 255, h & 255
    f = (lambda v: int(max(0, min(255, v * k)))) if k <= 1 else (lambda v: int(255 - (255 - v) / k))
    return f(r) << 16 | f(g) << 8 | f(b)
def vary(h, a=.06): return shade(h, 1 + rnd(-a, a))

# 贴图一张铺多少米
SCALE = dict(floor=2.4, wood=1.3, plaster=1.0, stucco=2.0, siding=1.6, tile=1.0, smalltile=.8, subwaytile=1.2, terrazzo=1.8, asphalt=3.2, concrete=2.6, paver=2.0,
             cobble=2.6, stonewall=2.2, brick=1.0, roof=1.8, grass=2.6, dirt=2.2, sand=3.6, fabric=.55, plush=.7, leather=.45, metal=1.1, corrugated=1.4, deck=1.15,
             bark=.9, rock=2.6, tatami=.9, paper=.8, plain=1.0, arcadecarpet=2.6, leaf=1.0, water=4.0)
GRAIN = {'wood', 'deck', 'floor'}     # 有方向的材质：纹理沿物体最长的边走


def rotm(rx=0, ry=0, rz=0):
    cx, sx, cy, sy, cz, sz = math.cos(rx * D2R), math.sin(rx * D2R), math.cos(ry * D2R), math.sin(ry * D2R), math.cos(rz * D2R), math.sin(rz * D2R)
    X = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]); Y = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]); Z = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return Y @ X @ Z


class Geo:
    """P 位置 N 法线 T 平铺坐标(米) L 展开片内坐标(米) K 展开片编号 F 三角形；col：(顶点, 三角形) 碰撞体"""
    __slots__ = ('P', 'N', 'T', 'L', 'K', 'F', 'col', 'uvfix')
    def __init__(s, P, N, T, L, K, F, col=None, uvfix=False):
        s.P = np.asarray(P, float).reshape(-1, 3); s.N = np.asarray(N, float).reshape(-1, 3); s.T = np.asarray(T, float).reshape(-1, 2); s.L = np.asarray(L, float).reshape(-1, 2)
        s.K = np.asarray(K, int).ravel(); s.F = np.asarray(F, int).reshape(-1, 3); s.col = col; s.uvfix = uvfix
    def xf(s, M=None, at=(0, 0, 0), sc=1.0):
        M = np.eye(3) if M is None else M; at = np.asarray(at, float)
        sc3 = np.asarray(sc, float) * np.ones(3)
        P = (s.P * sc3) @ M.T + at; n = (s.N / sc3); n = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9); N = n @ M.T
        k = float(np.cbrt(np.prod(np.abs(sc3))))
        F = s.F if np.prod(sc3) > 0 else s.F[:, ::-1]
        c = None if s.col is None else ((s.col[0] * sc3) @ M.T + at, s.col[1])
        return Geo(P, N, s.T if s.uvfix else s.T * k, s.L * k, s.K, F, c, s.uvfix)


def join(gs):
    P, N, T, L, K, F, cp, cf = [], [], [], [], [], [], [], []; o = k = co = 0
    for g in gs:
        P.append(g.P); N.append(g.N); T.append(g.T); L.append(g.L); K.append(g.K + k); F.append(g.F + o); o += len(g.P); k += g.K.max() + 1 if len(g.K) else 0
        if g.col: cp.append(g.col[0]); cf.append(g.col[1] + co); co += len(g.col[0])
    return Geo(np.concatenate(P), np.concatenate(N), np.concatenate(T), np.concatenate(L), np.concatenate(K), np.concatenate(F), (np.concatenate(cp), np.concatenate(cf)) if cp else None, any(g.uvfix for g in gs))


BOXF = np.array([[0, 2, 1], [1, 2, 3], [4, 5, 6], [5, 7, 6], [0, 1, 4], [1, 5, 4], [2, 6, 3], [3, 6, 7], [0, 4, 2], [2, 4, 6], [1, 3, 5], [3, 7, 5]])
def cbox(w, h, d, c=(0, 0, 0)):
    p = np.array([[x, y, z] for x in (-w / 2, w / 2) for y in (-h / 2, h / 2) for z in (-d / 2, d / 2)]) + np.asarray(c); return (p, BOXF)


# 六个面：法线、切向 u、切向 v（u × v = n）
_FACES = [((1, 0, 0), (0, 0, -1), (0, 1, 0)), ((-1, 0, 0), (0, 0, 1), (0, 1, 0)), ((0, 1, 0), (1, 0, 0), (0, 0, -1)), ((0, -1, 0), (1, 0, 0), (0, 0, 1)), ((0, 0, 1), (1, 0, 0), (0, 1, 0)), ((0, 0, -1), (-1, 0, 0), (0, 1, 0))]


def box(w, h, d, r=0.0, s=1, puff=0.0, skip='', col=True):
    """（圆角）盒子，中心在原点。r 圆角半径，s 圆角段数，puff 上下鼓起（靠垫）；skip 去掉看不见的面：'x-' 'y+' …"""
    hs = np.array([w, h, d]) / 2; r = min(r, hs.min() * .98)
    P, N, T, L, K, F = [], [], [], [], [], []; o = 0; k = 0
    grain = 'xyz'[int(np.argmax([w, h, d]))]
    names = ['x+', 'x-', 'y+', 'y-', 'z+', 'z-']
    ang = np.linspace(0, math.pi / 4, s + 1) if r > 0 else None
    mid = 0 if not puff else 5
    for fi, (n, u, v) in enumerate(_FACES):
        if names[fi] in skip: continue
        n, u, v = map(np.array, (n, u, v)); hu, hv, hn = abs(u @ hs), abs(v @ hs), abs(n @ hs)
        def line(H):
            if r <= 0: return np.array([-H, H]) if not mid else np.linspace(-H, H, mid + 2)
            off = np.tan(ang) * r       # 0 … r
            inner = H - r
            m = np.linspace(-inner, inner, mid + 2)[1:-1] if mid else np.zeros(0)
            return np.concatenate([-(inner + off[::-1]), m, inner + off])
        a, b = line(hu), line(hv); A, B = np.meshgrid(a, b)
        q = A[..., None] * u + B[..., None] * v + hn * n; q = q.reshape(-1, 3)
        if r > 0:
            c = np.clip(q, -(hs - r), hs - r); dl = q - c; ln = np.linalg.norm(dl, axis=1, keepdims=True); nn = dl / np.maximum(ln, 1e-9); q2 = c + nn * r
        else: nn = np.broadcast_to(n, q.shape).astype(float); q2 = q
        if puff:
            fx, fz = np.clip(1 - (q2[:, 0] / hs[0]) ** 2, 0, 1), np.clip(1 - (q2[:, 2] / hs[2]) ** 2, 0, 1); kf = np.sqrt(fx * fz)
            sy = np.sign(q2[:, 1]); q2 = q2.copy(); q2[:, 1] += sy * puff * kf * np.abs(q2[:, 1]) / hs[1]
            if abs(n[1]) > .5:
                nn = nn.copy(); nn[:, 0] += 2 * puff * q2[:, 0] / hs[0] ** 2 * fz; nn[:, 2] += 2 * puff * q2[:, 2] / hs[2] ** 2 * fx; nn /= np.linalg.norm(nn, axis=1, keepdims=True)
        # 平铺坐标：纹理的横向（u）沿最长边
        gu, gv = q2 @ np.abs(u), q2 @ np.abs(v)
        gd = np.array([grain == 'x', grain == 'y', grain == 'z'], float)
        t = np.stack([gu, gv], 1) if abs(gd @ u) > .5 or abs(gd @ v) < .5 else np.stack([gv, gu], 1)
        P.append(q2); N.append(nn); T.append(t); L.append(np.stack([A.ravel(), B.ravel()], 1)); K.append(np.full(len(q2), k)); k += 1
        na, nb = len(a), len(b); i = np.arange((nb - 1) * na).reshape(nb - 1, na)[:, :-1].ravel()
        F.append(np.concatenate([np.stack([i, i + 1, i + na], 1), np.stack([i + 1, i + na + 1, i + na], 1)]) + o); o += len(q2)
    return Geo(np.concatenate(P), np.concatenate(N), np.concatenate(T), np.concatenate(L), np.concatenate(K), np.concatenate(F), cbox(w, h, d) if col else None)


def lathe(prof, seg=16, a0=0.0, a1=360.0, caps=True, col=True, smooth=True):
    """绕 y 轴旋转的剖面 [(半径, 高度)…]，从下往上。尖角自动分开法线（夹角 > 40°）"""
    prof = np.asarray(prof, float); th = np.linspace(a0, a1, seg + 1) * D2R; cs, sn = np.cos(th), np.sin(th)
    dl = np.diff(prof, axis=0); ln = np.maximum(np.linalg.norm(dl, axis=1), 1e-9); sn2 = np.stack([dl[:, 1] / ln, -dl[:, 0] / ln], 1)
    P, N, T, L, K, F = [], [], [], [], [], []; o = 0; acc = np.concatenate([[0], np.cumsum(ln)]); rm = max(prof[:, 0].max(), 1e-6)
    strips = []; cur = [0]
    for i in range(1, len(dl)):
        if (not smooth) or sn2[i] @ sn2[i - 1] < math.cos(40 * D2R): strips.append(cur); cur = [i]
        else: cur.append(i)
    strips.append(cur); k = 0
    for st in strips:
        idx = st + [st[-1] + 1]; q = prof[idx]; nn = []
        for j, pi in enumerate(idx):
            v = np.zeros(2)
            if pi - 1 in st: v += sn2[pi - 1]
            if pi in st: v += sn2[pi]
            nn.append(v / max(np.linalg.norm(v), 1e-9))
        nn = np.array(nn); m = len(idx)
        rr = max(q[:, 0].max(), 1e-6); flat = abs(nn[:, 1]).min() > .9    # 几乎是平的 → 圆盘展开
        for j in range(m):
            P.append(np.stack([q[j, 0] * cs, np.full(seg + 1, q[j, 1]), q[j, 0] * sn], 1)); N.append(np.stack([nn[j, 0] * cs, np.full(seg + 1, nn[j, 1]), nn[j, 0] * sn], 1))
            if flat: t = np.stack([q[j, 0] * cs, q[j, 0] * sn], 1); T.append(t); L.append(t)
            else: t = np.stack([th * rm, np.full(seg + 1, acc[idx[j]])], 1); T.append(t); L.append(np.stack([th * rr, np.full(seg + 1, acc[idx[j]])], 1))
            K.append(np.full(seg + 1, k))
        for j in range(m - 1):
            i = np.arange(seg) + o + j * (seg + 1); up = seg + 1
            if q[j, 0] > 1e-6: F.append(np.stack([i, i + up, i + 1], 1))
            if q[j + 1, 0] > 1e-6: F.append(np.stack([i + 1, i + up, i + up + 1], 1))
        o += m * (seg + 1); k += 1
    c = None
    if col:
        r = prof[:, 0].max(); y0, y1 = prof[:, 1].min(), prof[:, 1].max(); c = cbox(r * 1.8, y1 - y0, r * 1.8, (0, (y0 + y1) / 2, 0)) if a1 - a0 >= 359 else None
    return Geo(np.concatenate(P), np.concatenate(N), np.concatenate(T), np.concatenate(L), np.concatenate(K), np.concatenate(F), c)


def cyl(r, h, seg=16, r2=None, bev=0.0, col=True, open=False):
    """圆柱，底在 y=0"""
    r2 = r if r2 is None else r2
    if open: p = [(r, 0), (r2, h)]
    elif bev: p = [(0, 0), (r - bev, 0), (r, bev), (r2, h - bev), (r2 - bev, h), (0, h)]
    else: p = [(0, 0), (r, 0), (r2, h), (0, h)]
    return lathe(p, seg, col=col)
def sphere(r, seg=16, rings=10, sy=1.0, col=False):
    a = np.linspace(-90, 90, rings + 1) * D2R; g = lathe(np.stack([np.cos(a) * r, np.sin(a) * r], 1), seg, col=False)
    g = g.xf(sc=(1, sy, 1)) if sy != 1 else g
    if col: g.col = cbox(r * 1.7, r * 1.8 * sy, r * 1.7)
    return g
def disc(r, seg=24): return lathe([(r, 0), (0, 0)][::1], seg, col=False)


def tube(pts, r, seg=8, close=False, taper=None, col=False):
    """沿折线/曲线的圆管"""
    p = np.asarray(pts, float); n = len(p); t = np.gradient(p, axis=0)
    if close: t = np.roll(p, -1, 0) - np.roll(p, 1, 0)
    t /= np.maximum(np.linalg.norm(t, axis=1, keepdims=True), 1e-9)
    up = np.array([0, 1., 0]) if abs(t[0][1]) < .9 else np.array([1., 0, 0]); u = np.cross(t[0], up); u /= np.linalg.norm(u); U = [u]
    for i in range(1, n): u = u - (u @ t[i]) * t[i]; u /= max(np.linalg.norm(u), 1e-9); U.append(u)
    U = np.array(U); V = np.cross(t, U); th = np.linspace(0, 2 * math.pi, seg + 1); rr = np.full(n, r) if taper is None else r * np.asarray(taper)
    ring = np.cos(th)[None, :, None] * U[:, None] + np.sin(th)[None, :, None] * V[:, None]
    P = p[:, None] + ring * rr[:, None, None]; acc = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
    if close: P = np.concatenate([P, P[:1]]); ring = np.concatenate([ring, ring[:1]]); acc = np.append(acc, acc[-1] + np.linalg.norm(p[0] - p[-1])); n += 1
    T = np.stack([np.repeat(acc, seg + 1), np.tile(th * r, n)], 1); i = (np.arange(n - 1)[:, None] * (seg + 1) + np.arange(seg)).ravel(); q = seg + 1
    F = np.concatenate([np.stack([i, i + q, i + 1], 1), np.stack([i + 1, i + q, i + q + 1], 1)])
    # 方向校正
    a, b, c = P.reshape(-1, 3)[F[0]]; fn = np.cross(b - a, c - a)
    if fn @ ring.reshape(-1, 3)[F[0][0]] < 0: F = F[:, ::-1]
    cc = None
    if col:
        cp, cf = [], []
        for j in range(len(p) - 1):
            m = (p[j] + p[j + 1]) / 2; d = np.abs(p[j + 1] - p[j]) + 2 * r; bp, bf = cbox(*d, m); cf.append(bf + 8 * j); cp.append(bp)
        cc = (np.concatenate(cp), np.concatenate(cf))
    return Geo(P, ring, T, T, np.zeros(len(T)), F, cc)
def bez(*p, n=10):
    t = np.linspace(0, 1, n + 1)[:, None]; q = [np.asarray(v, float)[None] for v in p]
    while len(q) > 1: q = [q[i] * (1 - t) + q[i + 1] * t for i in range(len(q) - 1)]
    return q[0]
def torus(R, r, seg=24, tseg=8):
    a = np.linspace(0, 2 * math.pi, seg, endpoint=False); return tube(np.stack([np.cos(a) * R, 0 * a, np.sin(a) * R], 1), r, tseg, close=True)


def _tri(poly):
    """耳切法三角化（poly 逆时针）"""
    p = [tuple(q) for q in poly]; idx = list(range(len(p))); out = []
    def area(a, b, c): return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
    g = 0
    while len(idx) > 3 and g < 9999:
        g += 1
        for i in range(len(idx)):
            a, b, c = idx[i - 1], idx[i], idx[(i + 1) % len(idx)]
            if area(p[a], p[b], p[c]) <= 1e-12: continue
            if any(area(p[a], p[b], p[q]) >= 0 and area(p[b], p[c], p[q]) >= 0 and area(p[c], p[a], p[q]) >= 0 for q in idx if q not in (a, b, c)): continue
            out.append((a, b, c)); idx.pop(i); break
        else: break
    out.append(tuple(idx[:3])); return out


def prism(poly, h, smooth=False, col=True, caps='+-'):
    """把 xy 平面上的多边形（逆时针）沿 z 挤出 h，居中"""
    q = np.asarray(poly, float)
    if np.sum(q[:, 0] * np.roll(q[:, 1], -1) - np.roll(q[:, 0], -1) * q[:, 1]) < 0: q = q[::-1]
    n = len(q); P, N, T, L, K, F = [], [], [], [], [], []; o = 0; k = 0; tr = np.array(_tri(q))
    for s, nm in ((1, '+'), (-1, '-')):
        if nm not in caps: continue
        P.append(np.column_stack([q, np.full(n, s * h / 2)])); N.append(np.tile([0, 0, s], (n, 1))); T.append(q); L.append(q * [s, 1]); K.append(np.full(n, k)); F.append((tr if s > 0 else tr[:, ::-1]) + o); o += n; k += 1
    e = np.roll(q, -1, 0) - q; ln = np.linalg.norm(e, axis=1); en = np.stack([e[:, 1], -e[:, 0]], 1) / np.maximum(ln, 1e-9)[:, None]; acc = np.concatenate([[0], np.cumsum(ln)])
    for i in range(n):
        j = (i + 1) % n; na, nb = en[i], en[i]
        if smooth:
            for w, (u, v) in enumerate(((i - 1, i), (i, j))):
                if en[u] @ en[v] > .6:
                    m = en[u] + en[v]; m = m / np.linalg.norm(m)
                    if w == 0: na = m
                    else: nb = m
        P.append(np.array([[*q[i], h / 2], [*q[i], -h / 2], [*q[j], -h / 2], [*q[j], h / 2]])); N.append(np.array([[*na, 0], [*na, 0], [*nb, 0], [*nb, 0]]))
        t = np.array([[acc[i], h / 2], [acc[i], -h / 2], [acc[i + 1], -h / 2], [acc[i + 1], h / 2]]); T.append(t); L.append(t); K.append(np.full(4, k)); F.append(np.array([[0, 1, 2], [0, 2, 3]]) + o); o += 4
        if not smooth: k += 1
    c = None
    if col: lo, hi = q.min(0), q.max(0); c = cbox(*(hi - lo), h, ((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, 0))
    return Geo(np.concatenate(P), np.concatenate(N), np.concatenate(T), np.concatenate(L), np.concatenate(K), np.concatenate(F), c)


def quad(w, h, uv=None, two=False):
    """竖直面片，朝 +z，中心在原点。uv=(u0,v0,u1,v1) 时用图集坐标"""
    x, y = w / 2, h / 2; P = [[-x, -y, 0], [x, -y, 0], [x, y, 0], [-x, y, 0]]; L = [[-x, -y], [x, -y], [x, y], [-x, y]]
    T = L if uv is None else [[uv[0], uv[3]], [uv[2], uv[3]], [uv[2], uv[1]], [uv[0], uv[1]]]
    return Geo(P, [[0, 0, 1]] * 4, T, L, [0] * 4, [[0, 1, 2], [0, 2, 3]], None, uv is not None)
def floorq(w, d, uv=None): return quad(w, d, uv).xf(rotm(-90))


def wall(w, h, t, holes=(), col=True, skip=''):
    """墙：xy 平面，左下角在原点，厚 t（z 居中）。holes=[(x0,y0,x1,y1)…]"""
    xs = sorted({0, w, *[a for q in holes for a in (max(0, q[0]), min(w, q[2]))]}); ys = sorted({0, h, *[a for q in holes for a in (max(0, q[1]), min(h, q[3]))]})
    inside = lambda x, y: any(q[0] < x < q[2] and q[1] < y < q[3] for q in holes)
    P, N, T, L, K, F, cs = [], [], [], [], [], [], []; o = 0
    def add(p, n, t2, l, k):
        nonlocal o
        P.append(p); N.append([n] * 4); T.append(t2); L.append(l); K.append([k] * 4); F.append([[o, o + 1, o + 2], [o, o + 2, o + 3]]); o += 4
    kk = 2
    for i in range(len(xs) - 1):
        for j in range(len(ys) - 1):
            x0, x1, y0, y1 = xs[i], xs[i + 1], ys[j], ys[j + 1]
            if inside((x0 + x1) / 2, (y0 + y1) / 2): continue
            z = t / 2; l = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
            if 'z+' not in skip: add([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], [0, 0, 1], l, l, 0)
            if 'z-' not in skip: l2 = [[x1, y0], [x0, y0], [x0, y1], [x1, y1]]; add([[x1, y0, -z], [x0, y0, -z], [x0, y1, -z], [x1, y1, -z]], [0, 0, -1], l2, [[-a, b] for a, b in l2], 1)
            cs.append(cbox(x1 - x0, y1 - y0, t, ((x0 + x1) / 2, (y0 + y1) / 2, 0)))
    def edge(a, b, n):
        nonlocal kk
        a, b = np.array(a, float), np.array(b, float); z = np.array([0, 0, t / 2]); ln = np.linalg.norm(b - a); q = [[0, 0], [ln, 0], [ln, t], [0, t]]
        add([list(a + z), list(a - z), list(b - z), list(b + z)], n, [q[0], q[3], q[2], q[1]], [q[0], q[3], q[2], q[1]], kk); kk += 1
    for x0, y0, x1, y1 in holes:      # 洞口侧面
        x0, x1, y0b, y1 = max(0, x0), min(w, x1), max(0, y0), min(h, y1)
        edge((x0, y1, 0), (x0, y0b, 0), [1, 0, 0]); edge((x1, y0b, 0), (x1, y1, 0), [-1, 0, 0]); edge((x1, y1, 0), (x0, y1, 0), [0, -1, 0])
        if y0 > 0: edge((x0, y0b, 0), (x1, y0b, 0), [0, 1, 0])
        if y0 > .3: cs.append(cbox(x1 - x0, y1 - y0b, t * .6, ((x0 + x1) / 2, (y0b + y1) / 2, 0)))     # 窗洞：人和镜头都过不去
    edge((0, 0, 0), (0, h, 0), [-1, 0, 0]); edge((w, h, 0), (w, 0, 0), [1, 0, 0]); edge((0, h, 0), (w, h, 0), [0, 1, 0])
    F = np.concatenate(F); P = np.concatenate(P); N = np.concatenate(N).astype(float)
    a, b, c = P[F[:, 0]], P[F[:, 1]], P[F[:, 2]]; flip = np.einsum('ij,ij->i', np.cross(b - a, c - a), N[F[:, 0]]) < 0; F[flip] = F[flip][:, ::-1]
    cc = (np.concatenate([c[0] for c in cs]), np.concatenate([c[1] + 8 * i for i, c in enumerate(cs)])) if col and cs else None
    return Geo(P, N, np.concatenate(T), np.concatenate(L), np.concatenate(K), F, cc)


def grid(fn, nu, nv, su=1.0, sv=1.0, col=False, two=False):
    """参数曲面 fn(u,v)->(x,y,z)，u,v ∈ [0,1]；su sv 是大致尺寸（米，用来铺贴图）"""
    U, V = np.meshgrid(np.linspace(0, 1, nu + 1), np.linspace(0, 1, nv + 1)); P = np.stack(np.broadcast_arrays(*fn(U, V)), -1).astype(float)
    du = np.gradient(P, axis=1); dv = np.gradient(P, axis=0); N = np.cross(du, dv); N /= np.maximum(np.linalg.norm(N, axis=-1, keepdims=True), 1e-9)
    T = np.stack([U * su, V * sv], -1); i = (np.arange(nv)[:, None] * (nu + 1) + np.arange(nu)).ravel(); q = nu + 1
    F = np.concatenate([np.stack([i, i + 1, i + q], 1), np.stack([i + 1, i + q + 1, i + q], 1)])
    g = Geo(P, N, T, T, np.zeros(T.size // 2), F, (P.reshape(-1, 3), F) if col else None)
    if two: b = Geo(P, -N, T, T * [-1, 1], np.zeros(T.size // 2), F[:, ::-1]); return join([g, b])
    return g


class Group:
    def __init__(s): s.parts = []
    def add(s, g, mat, tint=0xffffff, at=(0, 0, 0), ry=0, rx=0, rz=0, sc=1.0, a=None, col=True, dens=1.0, tag=None, uvs=1.0, em=1.0):
        """tint 染色；a 粗糙度倍率（1=贴图原样）；em 发光强度；dens 光照贴图密度倍率；tag 'nolm' 不进光照贴图；'fest' 只在夏日祭出现"""
        if isinstance(g, Group):
            M = rotm(rx, ry, rz)
            for p in g.parts:
                q = dict(p); q['g'] = p['g'].xf(M, at, sc)
                if not col: q['g'].col = None
                if tag: q['tag'] = tag
                q['dens'] = p['dens'] * dens; s.parts.append(q)
            return s
        g = g.xf(rotm(rx, ry, rz), at, sc)
        if not col: g.col = None
        if not g.uvfix:
            sl = SCALE.get(mat.split('.')[0], 1.0) / uvs; g.T = g.T / sl + (np.array([_rng.random(), _rng.random()]) if mat.split('.')[0] in GRAIN | {'fabric', 'plush', 'leather', 'concrete', 'stucco', 'plaster', 'metal'} else 0)
        s.parts.append(dict(g=g, mat=mat, tint=tint, a=a, dens=dens, tag=tag, em=em)); return s
    def b(self, w, h, d, mat, tint=0xffffff, x=0, y=0, z=0, r=0.0, **k):
        """盒子，y 是底面高度"""
        s_ = k.pop('s', 1); sk = k.pop('skip', ''); pf = k.pop('puff', 0); return self.add(box(w, h, d, r, s_, pf, sk), mat, tint, (x, y + h / 2, z), **k)
    def c(self, r, h, mat, tint=0xffffff, x=0, y=0, z=0, seg=16, r2=None, bev=0.0, **k): return self.add(cyl(r, h, seg, r2, bev), mat, tint, (x, y, z), **k)


_atlas = None
def atlas():
    global _atlas
    if _atlas is None: _atlas = json.load(open(os.path.join(HERE, 'decals.json')))
    return _atlas
def rect(name): return atlas()[name]


class Area(Group):
    """一个区域：静态部分合并成一个大网格烘焙；dyn() 的部分是会动的物体（用光照探针照明）"""
    def __init__(s, id, lm=2048, sun=(-14, 10, 10), passes=('sky', 'sun', 'lamp'), spp=(96, 64, 160), outdoor=True):
        super().__init__(); s.id = id; s.lm = lm; s.sun = sun; s.passes = passes; s.spp = spp; s.outdoor = outdoor
        s.dyns = {}; s.lights = []; s.spots = {}; s.probes = []; s.meta = {}; s.trees = []; s.grass = []; s.cols = []
        seed(id)
    # off：接下来摆的东西整体挪多少（x, z）。扩建房间的时候，一组家具一起挪，组里的相对位置不变
    off = (0, 0)
    def _o(s, at): return (at[0] + s.off[0], at[1], at[2] + s.off[1])
    def add(s, g, mat, tint=0xffffff, at=(0, 0, 0), *a, **k): return super().add(g, mat, tint, s._o(at), *a, **k)
    def place(s, g, x=0, y=0, z=0, ry=0, sc=1.0, **k): return s.add(g, None, at=(x, y, z), ry=ry, sc=sc, **k)
    def dyn(s, name, g, at=(0, 0, 0), ry=0, visible=True, **extra): s.dyns[name] = dict(g=g, at=s._o(at), ry=ry, visible=visible, **extra); return s
    def light(s, x, y, z, color=0xffd8a8, power=30, r=.08, spot=None, to=None, layer='lamp', halo=0.0):
        """power：瓦（Blender 点光源）；spot：锥角（度）；halo：运行时光晕大小（米）"""
        s.lights.append(dict(p=s._o((x, y, z)), c=color, w=power, r=r, spot=spot, to=to and s._o(to), layer=layer, halo=halo))
    def rectlight(s, x, y, z, w, h, color=0xfff0dc, power=40, rx=-90, ry=0, layer='lamp'): s.lights.append(dict(p=s._o((x, y, z)), c=color, w=power, area=(w, h), rx=rx, ry=ry, layer=layer))
    def spot(s, name, x, y, z): s.spots[name] = (round(x, 3), round(y, 3), round(z, 3)); return s
    def probe(s, x0, x1, z0, z1, y=0.0, step=1.0): s.probes.append((x0, x1, z0, z1, y, step))
    def shell(s, x0, x1, z0, z1, h):
        """没有窗的室内：外面再套一层，烘焙时外头的光不会从接缝漏进来"""
        cx, cz = (x0 + x1) / 2, (z0 + z1) / 2; k = dict(col=False, dens=.02); s.b(x1 - x0, .2, z1 - z0, 'concrete', 0x808080, cx, h + .5, cz, **k); [s.b(.2, h + 1.6, z1 - z0, 'concrete', 0x808080, x, -1, cz, **k) for x in (x0, x1)]; [s.b(x1 - x0, h + 1.6, .2, 'concrete', 0x808080, cx, -1, z, **k) for z in (z0, z1)]
    def block(s, w, h, d, x, y, z, ry=0):
        """只有碰撞、看不见的空气墙"""
        p, f = cbox(w, h, d); s.cols.append((p @ rotm(0, ry).T + np.array(s._o((x, y + h / 2, z))), f))
