"""替身人物建模工具：身体剖面、贴身外壳、披挂面、放样衣摆、发束、贴图格子、摆动骨骼。
身体和脸用 VRoid 官方样例（许可允许修改和再分发），衣服、头发、眼睛、配件全部在这里生成。坐标：米，y 向上，脸朝 +z。"""
import numpy as np
from scipy.spatial import cKDTree
from PIL import Image, ImageFilter
from vrmkit import *
R_ = np.random.RandomState
def sm(a, b, x): t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def lerp(a, b, t): return a + (b - a) * t
def nrm(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def hexc(h): h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], float)
def ramp(t, stops):
    """stops=[(位置,'#颜色')…]"""
    t = np.asarray(t, float); x = [s[0] for s in stops]; c = np.array([hexc(s[1]) for s in stops]); return np.stack([np.interp(t, x, c[:, i]) for i in range(3)], -1)
def noise1(x, seed=0, oct=3):
    r = R_(seed); o = np.zeros_like(np.asarray(x, float)); a = 1.
    for k in range(oct): o = o + a * np.sin(np.asarray(x) * (2 ** k) * 6.283 + r.rand() * 6.283) * (r.rand() * .5 + .5); a *= .5
    return o / 1.75

class Mesh:
    """P 位置 T 贴图坐标 D 稠密权重(顶点×骨骼) F 三角"""
    def __init__(s, P, T, F, D=None, N=None): s.P = np.asarray(P, float); s.T = np.asarray(T, float); s.F = np.asarray(F, int).reshape(-1, 3); s.D = D; s.N = N
    def normals(s, weld=True):
        fn = np.cross(s.P[s.F[:, 1]] - s.P[s.F[:, 0]], s.P[s.F[:, 2]] - s.P[s.F[:, 0]])
        if weld: _, inv = np.unique(np.round(s.P, 5), axis=0, return_inverse=True); inv = inv.ravel()
        else: inv = np.arange(len(s.P))
        n = np.zeros((inv.max() + 1, 3)); [np.add.at(n, inv[s.F[:, k]], fn) for k in range(3)]; s.N = nrm(n)[inv]; return s
    def copy(s): return Mesh(s.P.copy(), s.T.copy(), s.F.copy(), None if s.D is None else s.D.copy(), None if s.N is None else s.N.copy())
    def compact(s):
        u, inv = np.unique(s.F, return_inverse=True); return Mesh(s.P[u], s.T[u], inv.reshape(-1, 3), None if s.D is None else s.D[u], None if s.N is None else s.N[u])
    def flip(s): s.F = s.F[:, ::-1]; s.N = None if s.N is None else -s.N; return s
def join(ms):
    P, T, F, D, N, o = [], [], [], [], [], 0
    for m in ms:
        if m.N is None: m.normals()
        P.append(m.P); T.append(m.T); F.append(m.F + o); D.append(m.D); N.append(m.N); o += len(m.P)
    return Mesh(np.concatenate(P), np.concatenate(T), np.concatenate(F), np.concatenate(D), np.concatenate(N))
def subdiv(m, n=1):
    for _ in range(n):
        E = np.sort(np.concatenate([m.F[:, [0, 1]], m.F[:, [1, 2]], m.F[:, [2, 0]]]), 1); u, inv = np.unique(E, axis=0, return_inverse=True); inv = inv.ravel(); k = len(m.F); b = len(m.P); a, bb, c = inv[:k] + b, inv[k:2 * k] + b, inv[2 * k:] + b; mid = lambda A: np.concatenate([A, (A[u[:, 0]] + A[u[:, 1]]) / 2]); F = m.F
        m = Mesh(mid(m.P), mid(m.T), np.concatenate([np.stack([F[:, 0], a, c], 1), np.stack([a, F[:, 1], bb], 1), np.stack([c, bb, F[:, 2]], 1), np.stack([a, bb, c], 1)]), mid(m.D), nrm(mid(m.N)))
    return m
def clip(m, s):
    """沿 s=0 切开，留下 s>0 的一侧"""
    s = np.asarray(s, float); P, T, D, N = [list(x) for x in (m.P, m.T, m.D, m.N)]; F = []; cache = {}
    def cut(a, b):
        k = (min(a, b), max(a, b))
        if k not in cache: t = s[a] / (s[a] - s[b]); cache[k] = len(P); [X.append(X[a] + (X[b] - X[a]) * t) for X in (P, T, D, N)]
        return cache[k]
    for f in m.F:
        q = s[f] > 0; c = q.sum()
        if c == 3: F.append(f)
        elif c == 1: i = int(np.argmax(q)); a, b, d = f[i], f[(i + 1) % 3], f[(i + 2) % 3]; F.append([a, cut(a, b), cut(a, d)])
        elif c == 2: i = int(np.argmin(q)); a, b, d = f[i], f[(i + 1) % 3], f[(i + 2) % 3]; x, y = cut(a, b), cut(a, d); F += [[x, b, d], [x, d, y]]
    return Mesh(np.array(P), np.array(T), np.array(F), np.array(D), nrm(np.array(N))).compact()
def loops(m):
    """边界线（按位置焊接后），返回点序列 [(顶点号…)]"""
    _, inv = np.unique(np.round(m.P, 5), axis=0, return_inverse=True); inv = inv.ravel(); rep = {}; [rep.setdefault(int(i), k) for k, i in enumerate(inv)]; G = inv[m.F]; E = np.concatenate([G[:, [0, 1]], G[:, [1, 2]], G[:, [2, 0]]]); S = {tuple(e) for e in E.tolist()}; nx = {a: b for a, b in S if (b, a) not in S}; out = []
    while nx:
        a, b = nx.popitem(); L = [a]
        while b in nx: L.append(b); b = nx.pop(b)
        if len(L) > 3: out.append(([rep[x] for x in L], b == a))
    return out

class Body:
    def __init__(s, path):
        s.g = Glb(path); s.bones = [q['name'] for q in s.g.nodes if q.get('name', '').startswith(('J_Bip', 'J_Adj'))]; s.pos = {n: s.g.W[s.g.name[n]][:3, 3].copy() for n in s.bones}; s.par = {}
        for n in s.bones: p = s.g.par.get(s.g.name[n]); q = s.g.nodes[p]['name'] if p is not None else None; s.par[n] = q if q in s.pos else None
        s.nodes = [(n, s.par[n], s.pos[n]) for n in s.bones]; s.idx = {n: i for i, n in enumerate(s.bones)}; s.extra = []; s.MAXB = 160
        p = s.g.prims('Body_00_SKIN')[0]; s.skinmat = p['mat']; s.body = s.mesh(p); s.setfield()
    def mesh(s, p):
        D = np.zeros((len(p['P']), s.MAXB)); [np.add.at(D, (np.arange(len(D)), np.array([s.idx.get(n, 0) for n in p['J'][:, k]])), p['W'][:, k]) for k in range(4)]; return Mesh(p['P'], p['T'], p['F'], D, nrm(p['N']))
    def bone(s, name, parent, pos): s.idx[name] = len(s.bones); s.bones.append(name); s.pos[name] = np.array(pos, float); s.nodes.append((name, parent, np.array(pos, float))); return s.idx[name]
    def chain(s, pre, parent, pts):
        """一串摆动骨骼，返回编号"""
        o = []; par = parent
        for i, p in enumerate(pts): n = f'S_{pre}_{i + 1}'; o.append(s.bone(n, par, p)); par = n
        return o
    def one(s, name, n): D = np.zeros((n, s.MAXB)); D[:, s.idx[name]] = 1; return D
    def setfield(s):
        """身体表面的密集采样：给披挂和蒙皮找最近点"""
        m = s.body; arm = [i for n, i in s.idx.items() if any(k in n for k in ('UpperArm', 'LowerArm', 'Hand', 'Thumb', 'Index', 'Middle', 'Ring', 'Little'))]; s.armW = m.D[:, arm].sum(1); a = np.linalg.norm(np.cross(m.P[m.F[:, 1]] - m.P[m.F[:, 0]], m.P[m.F[:, 2]] - m.P[m.F[:, 0]]), axis=1); r = R_(1); f = m.F[r.choice(len(a), 90000, p=a / a.sum())]; b = r.dirichlet((1, 1, 1), len(f)); s.sP = (m.P[f] * b[..., None]).sum(1); s.sN = nrm((m.N[f] * b[..., None]).sum(1)); s.tree = cKDTree(s.sP); s.vtree = cKDTree(m.P)
    def skin(s, P, k=8, noarm=0.):
        """权重抄最近的身体顶点；noarm=把上臂的影响压掉多少（披肩、领子不跟着手臂甩）"""
        d, i = s.vtree.query(P, k); w = 1 / (d + 1e-3) ** 2; D = (s.body.D[i] * w[..., None]).sum(1); D /= D.sum(1, keepdims=True)
        if noarm:
            for S in 'LR':
                for q in ('UpperArm', 'LowerArm'): j = s.idx[f'J_Bip_{S}_{q}']; t = D[:, j] * noarm; D[:, j] -= t; D[:, s.idx[f'J_Bip_{S}_Shoulder']] += t * .5; D[:, s.idx['J_Bip_C_UpperChest']] += t * .5
        return D
    def ring(s, y, n=96, hull=False, zc=-.005, legs=True):
        """y 高度的身体剖面半径，角度从正前方 +z 往 +x 转"""
        m = s.body; Y = m.P[:, 1]; ok = (s.armW[m.F] < .5).all(1); F = m.F[ok]; f = F[(Y[F].min(1) < y) & (Y[F].max(1) >= y)]; seg = []
        for i in range(3):
            a, b = f[:, i], f[:, (i + 1) % 3]; q = (Y[a] < y) != (Y[b] < y); t = (y - Y[a[q]]) / (Y[b[q]] - Y[a[q]]); seg.append((np.nonzero(q)[0], m.P[a[q]] + (m.P[b[q]] - m.P[a[q]]) * t[:, None]))
        I = np.concatenate([x[0] for x in seg]); Q = np.concatenate([x[1] for x in seg]); o = np.argsort(I, kind='stable'); Q = Q[o].reshape(-1, 2, 3) if len(Q) % 2 == 0 else Q[o][:len(Q) // 2 * 2].reshape(-1, 2, 3); t = np.linspace(0, 1, 9)[:, None, None]; q = (Q[:, 0] * (1 - t) + Q[:, 1] * t).reshape(-1, 3)[:, [0, 2]] - [0, zc]
        if hull: from scipy.spatial import ConvexHull; h = q[ConvexHull(q).vertices]; h2 = np.roll(h, -1, 0); q = (h[None] * (1 - t) + h2[None] * t).reshape(-1, 2); q = np.concatenate([q] + [h * (1 - u) + h2 * u for u in np.linspace(0, 1, 60)])
        th = np.arctan2(q[:, 0], q[:, 1]) % 6.28319; rr = np.hypot(q[:, 0], q[:, 1]); b = (th / 6.28319 * n).astype(int) % n; R = np.zeros(n); np.maximum.at(R, b, rr); bad = R == 0
        if bad.any(): k = np.nonzero(~bad)[0]; R[bad] = np.interp(np.nonzero(bad)[0], np.r_[k - n, k, k + n], np.r_[R[k], R[k], R[k]])
        return np.convolve(np.r_[R[-2:], R, R[:2]], [.1, .2, .4, .2, .1], 'valid')
    def shell(s, inside, off, sub=1, src=None):
        """贴身外壳：身体表面按 inside(P)>0 切一块，沿法线推出去 off(P)"""
        m = src or s.body; f = (inside(m.P)[m.F] > -.03).any(1); m = subdiv(Mesh(m.P, m.T, m.F[f], m.D, m.N).compact(), sub); m = clip(m, inside(m.P)); m.normals(); m.P = m.P + m.N * np.asarray(off(m.P)).reshape(-1, 1); return m.normals()
    def drape(s, ang, r0, y0, length, steps, off, zc=-.026, xmax=.24, smooth=4, ymin=.95):
        """披挂面：每个角度取一条竖直剖面的外轮廓（凸包，布会自己绷过凹处），从颈根走 length[k] 长。off(t)=离身体多远。返回 (n,steps+1,3)"""
        from scipy.spatial import ConvexHull; Q = s.sP[(s.sP[:, 1] > ymin) & (s.sP[:, 1] < y0 + .004) & (np.abs(s.sP[:, 0]) < xmax)] - [0, 0, zc]; th = np.arctan2(Q[:, 0], Q[:, 2]); rho = np.hypot(Q[:, 0], Q[:, 2]); G = np.zeros((len(ang), steps + 1, 3)); t = np.linspace(0, 1, steps + 1); prof = []
        for a in ang:
            d = np.abs((th - a + np.pi) % (2 * np.pi) - np.pi); k = (d * np.maximum(rho, .05) < .016) & (d < .5); q = np.c_[rho[k] * np.cos(d[k]), Q[k, 1]]; q = np.r_[q, [[r0, y0], [0, y0], [0, ymin]]]; h = q[ConvexHull(q).vertices]; e = np.argmin(np.hypot(h[:, 0] - r0, h[:, 1] - y0)); h = np.roll(h, -e, 0)[::-1]; h = np.r_[h[-1:], h[:-1]]; m = [h[0]]
            for x in h[1:]:
                if x[1] > m[-1][1] + 1e-4 or x[0] < .02: break
                m.append(x)
            m = np.array(m + [[m[-1][0], ymin - .3]]); l = np.r_[0, np.cumsum(np.hypot(*np.diff(m, axis=0).T))]; g = np.linspace(0, .5, 101); prof.append(np.stack([np.interp(g, l, m[:, 0]), np.interp(g, l, m[:, 1])], 1))
        prof = np.array(prof)
        for _ in range(smooth): prof[1:-1] = prof[1:-1] * .5 + (prof[:-2] + prof[2:]) * .25; prof[:, 1:-1] = prof[:, 1:-1] * .5 + (prof[:, :-2] + prof[:, 2:]) * .25
        for i, a in enumerate(ang): q = prof[i]; tg = np.gradient(q, axis=0); n = np.stack([-tg[:, 1], tg[:, 0]], 1); n /= np.maximum(np.hypot(*n.T), 1e-9)[:, None]; x = t * length[i] / .5 * 100; o = np.array([off(k) for k in t]); r = np.interp(x, np.arange(101), q[:, 0]) + np.interp(x, np.arange(101), n[:, 0]) * o; y = np.interp(x, np.arange(101), q[:, 1]) + np.interp(x, np.arange(101), n[:, 1]) * o; G[i] = np.stack([np.sin(a) * r, y, zc + np.cos(a) * r], 1)
        return G
def grid(G, u0=0, v0=0, u1=1, v1=1, U=None, V=None, closed=False):
    """(n,m,3) 网格 → Mesh，u 沿 n、v 沿 m"""
    n, m = G.shape[:2]; a = np.arange(n * m).reshape(n, m); q = np.stack([a[:-1, :-1], a[1:, :-1], a[1:, 1:], a[:-1, 1:]], -1).reshape(-1, 4); F = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]); U = np.linspace(0, 1, n) if U is None else U; V = np.linspace(0, 1, m) if V is None else V; uu, vv = np.meshgrid(U, V, indexing='ij'); return Mesh(G.reshape(-1, 3), np.stack([lerp(u0, u1, uu), lerp(v0, v1, vv)], -1).reshape(-1, 2), F)
def outward(m, c):
    """让面朝外（离 c 远的一侧）"""
    m.normals(); d = ((m.P - c) * m.N).sum()
    return m.flip().normals() if d < 0 else m
def ribbon(path, width, normal, thick=.0, seg=4, cup=.0):
    """沿路径的带子：path(k,3) width(k,) normal(k,3)；cup 横向拱起"""
    path = np.asarray(path, float); T = nrm(np.gradient(path, axis=0)); N = np.broadcast_to(np.asarray(normal, float), path.shape); N = nrm(N - T * (N * T).sum(1, keepdims=True)); B = np.cross(T, N); x = np.linspace(-1, 1, seg + 1); w = np.asarray(width)[:, None, None]; top = path[:, None] + B[:, None] * x[None, :, None] * w / 2 + N[:, None] * ((1 - x ** 2)[None, :, None] * (cup * w + thick))
    return top, B, N
def metric(G):
    """网格 (n,m,3) 上的真实长度坐标：横向从正中量起、纵向从外沿量起（米），贴图案时不会被拉长"""
    from scipy.ndimage import map_coordinates; n, m = G.shape[:2]; X = np.concatenate([np.zeros((1, m)), np.cumsum(np.linalg.norm(np.diff(G, axis=0), axis=-1), 0)]); X -= X[n // 2]; Y = np.concatenate([np.zeros((n, 1)), np.cumsum(np.linalg.norm(np.diff(G, axis=1), axis=-1), 1)], 1); Y = Y[:, -1:] - Y
    return lambda u, v: [map_coordinates(A, [u.ravel() * (n - 1), v.ravel() * (m - 1)], order=1, mode='nearest').reshape(u.shape) for A in (X, Y)]
class Atlas:
    """一张大贴图分格子；paint(u,v)->(h,w,3|4) 0–255"""
    def __init__(s, size=2048): s.S = size; s.a = np.zeros((size, size, 4), np.float32); s.a[..., :3] = 235; s.a[..., 3] = 255; s.x = s.y = s.h = 0
    def cell(s, w, h, paint, pad=8):
        W, H = w + 2 * pad, h + 2 * pad
        if s.x + W > s.S: s.x = 0; s.y += s.h; s.h = 0
        assert s.y + H <= s.S, 'atlas full'; x, y = s.x, s.y; s.x += W; s.h = max(s.h, H); u, v = np.meshgrid((np.arange(W) - pad + .5) / w, (np.arange(H) - pad + .5) / h); c = np.asarray(paint(np.clip(u, 0, 1), np.clip(v, 0, 1)), np.float32); s.a[y:y + H, x:x + W, :c.shape[-1]] = c
        def f(m): m.T = np.stack([(x + pad + np.clip(m.T[:, 0], 0, 1) * w) / s.S, (y + pad + np.clip(m.T[:, 1], 0, 1) * h) / s.S], 1); return m
        return f
    def image(s): return Image.fromarray(np.clip(s.a, 0, 255).astype(np.uint8), 'RGBA')
# ---- 平面小图形（贴图用），x,y 以中心为原点，返回 0–1 掩码 ----
def aa(d, px): return np.clip(.5 - d / px, 0, 1)
def star(x, y, r, n=5, inner=.5, rot=0, px=.01):
    a = (np.arctan2(x, -y) + rot) % (6.28319 / n); a = np.minimum(a, 6.28319 / n - a); k = np.pi / n; rr = np.hypot(x, y); p0 = np.array([r, 0]); p1 = np.array([r * inner * np.cos(k), r * inner * np.sin(k)]); X, Y = rr * np.cos(a), rr * np.sin(a); e = p1 - p0; d = ((X - p0[0]) * -e[1] + (Y - p0[1]) * e[0]) / np.hypot(*e); return aa(-d if False else d * np.sign((0 - p0[0]) * -e[1] + (0 - p0[1]) * e[0]) * -1, px)
def disc(x, y, r, px=.01): return aa(np.hypot(x, y) - r, px)
def clover(x, y, r, px=.01): return np.max([disc(x - dx * r * .55, y - dy * r * .55, r * .5, px) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))], 0)
def line(d, w, px=.01): return aa(np.abs(d) - w / 2, px)
def over(c, col, m): return c + (hexc(col) - c) * np.asarray(m)[..., None]
def shade(c, k): return c * np.asarray(k)[..., None]

# ---- 头发 ----
class Hair:
    """发束：根在头皮椭球上，贴着头壳流下去，过了最宽处之后垂直往下。贴图 u=发丝条纹 v=颜色位置"""
    def __init__(s, b, C=(0, 1.448, -.012), rad=(.108, .114, .114), seed=3): s.b = b; s.C = np.array(C); s.rad = np.array(rad); s.r = R_(seed); s.ms = []; s.color = lambda P, t: t
    def surf(s, th, el, k=1.): c = np.cos(el); return s.C + s.rad * k * np.stack([np.sin(th) * c, np.sin(el), np.cos(th) * c], -1)
    def lock(s, th, el, length, width, dth=0., k0=1., k1=1.03, curl=.0, side=0., taper=1.6, seg=14, wide=.35, cup=.18, inner=0., bones=None, wmap=None, flat=0., u=None, wave=0., root=.35, hang=1., tip=0., twist=0.):
        """th/el 发根方位（弧度）；length 沿路径长度；dth 流下去时角度偏多少；curl 发尾往外(+)/往里(-)；side 发尾往旁边；taper 收尖快慢"""
        t = np.linspace(0, 1, seg + 1); P = []; a = th; e = el; p = s.surf(a, e, k0); ds = length / seg; d = None
        for i in range(seg + 1):
            P.append(p); q = t[i]; kk = lerp(k0, k1, min(1, q * 2))
            a1 = th + dth * sm(0, 1, min(1, q + 1 / seg))
            if e > -.05 * hang or False:
                de = ds / (np.linalg.norm(s.surf(a, e + 1e-3, kk) - s.surf(a, e, kk)) / 1e-3); e -= de; n = s.surf(a1, e, kk); d = nrm(n - p); p = n
            else:
                out = np.array([np.sin(a1), 0, np.cos(a1)]); g = nrm(d * .55 + np.array([0, -1., 0]) * .45 + out * curl * q * .35 + np.array([np.cos(a1), 0, -np.sin(a1)]) * side * q * .3); d = g; p = p + g * ds
            a = a1
        P = np.array(P); out = P - s.C; out[:, 1] *= np.where(out[:, 1] > 0, 1, .15); N = nrm(out / s.rad ** 2)
        if curl: P = P + N * (curl * .02 * np.maximum(0, t - .6) ** 2 * 6)[:, None]
        if wave: P = P + np.cross(nrm(np.gradient(P, axis=0)), N) * (np.sin(t * 9 + th * 5) * wave * t)[:, None]
        if tip: P = P + N * (tip * sm(.55, 1, t))[:, None]
        if twist: Tn = nrm(np.gradient(P, axis=0)); B = np.cross(Tn, N); aq = twist * t; N = N * np.cos(aq)[:, None] + B * np.sin(aq)[:, None]
        w = width * np.minimum(root + (1 - root) * sm(0, wide, t), 1) * np.maximum(1 - t ** taper, 0) ** .8 + .0006; top, B, N = ribbon(P, w, N, seg=4, cup=cup); bot = P[:, None] + B[:, None] * np.linspace(-1, 1, 5)[None, :, None] * w[:, None, None] / 2 * .98 - N[:, None] * ((1 - np.linspace(-1, 1, 5) ** 2)[None, :, None] * (cup * .55 * w)[:, None, None]); u = s.r.rand() * .8 if u is None else u; uw = min(.2, width * 2.2); m = []
        for g, k, f in ((top, 0, 0), (bot, 1, 1)):
            q = grid(g, closed=False); vv = np.broadcast_to(s.color(P, t)[:, None], (seg + 1, 5)); uu = np.broadcast_to(np.linspace(0, 1, 5)[None] * uw + u, (seg + 1, 5)); q.T = np.stack([(np.clip(uu, 0, 1) * .5 + (.5 if (k or inner) else 0)), np.clip(vv, .002, .998)], -1).reshape(-1, 2); q = q if f == 0 else q.flip(); q.normals(); c = P[np.repeat(np.arange(seg + 1), 5)] 
            if ((q.N * np.repeat(N, 5, 0)).sum(1).mean() > 0) == bool(k): q.flip()
            m.append(q)
        j = join([Mesh(x.P, x.T, x.F, np.zeros((len(x.P), s.b.MAXB)), x.N) for x in m]); D = s.b.one('J_Bip_C_Head', len(j.P))
        if bones is not None:
            D[:] = 0; tt = np.tile(np.repeat(t, 5), 2); nb = len(bones); start = bones[0]; x = np.clip((tt - wmap) / (1 - wmap) * nb, 0, nb - 1e-3); i = x.astype(int); f = x - i; hi = s.b.idx['J_Bip_C_Head']; arr = np.array([hi] + list(bones)); rows = np.arange(len(D)); np.add.at(D, (rows, arr[i]), 1 - f); np.add.at(D, (rows, arr[np.minimum(i + 1, nb)]), f)
        j.D = D; s.ms.append(j); s.last = P; return P
    def cap(s, k=.97, lo=-.35, v=.1, front=.62):
        """发底：盖住头皮。front=前额露出来的高度"""
        th = np.linspace(-np.pi, np.pi, 41); q = np.linspace(0, 1, 15); G = np.zeros((41, 15, 3)); lim = lerp(lo, front, sm(.05, .55, np.cos(th)))
        for i, a in enumerate(th): G[i] = s.surf(np.full(15, a), lerp(np.pi / 2, lim[i], q), k)
        m = outward(grid(G), s.C); m.T = np.stack([m.T[:, 0] * .45 + .52, np.full(len(m.T), v) if np.isscalar(v) else v(m.P)], 1); m.D = s.b.one('J_Bip_C_Head', len(m.P)); s.ms.append(m)
    def mesh(s): return join(s.ms)
def hairtex(stops, inner=.80, w=512, h=1024, seed=5, streak=.10, warm=(1., .93, .97)):
    """左半边外层、右半边里层（暗一点）；v 从发根色到发尾色"""
    r = R_(seed); u = (np.arange(w // 2) + .5) / (w // 2); s = np.zeros(w // 2)
    for f, a in ((9, .35), (23, .3), (61, .25), (127, .2)): s += a * np.interp(u * f % f, np.arange(f + 1), np.r_[(q := r.rand(f) * 2 - 1), q[0]])
    v = (np.arange(h) + .5) / h; c = ramp(v, stops)[:, None] * np.ones((1, w // 2, 1)); k = 1 + s[None, :, None] * streak * (1 + .25 * np.sin(v * 9)[:, None, None]); hi = np.clip(s, 0, 1)[None, :, None] ** 2 * .22; a = c * k + (255 - c) * hi; b = c * k * inner * np.array(warm); return Image.fromarray(np.clip(np.concatenate([a, b], 1), 0, 255).astype(np.uint8)).convert('RGBA')
