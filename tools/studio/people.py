"""公开版替身人物（正常比例）。身体、脸型来自 VRoid 官方样例（见 README 许可），头发、眼睛、衣服、配件都是这里现做的。
用法：python people.py <kaoru|…> [输出目录]"""
import os, sys
from peoplekit import *
HERE = os.path.dirname(os.path.abspath(__file__)); PUB = os.path.join(HERE, '../../public/interlude/')
KEYS = {'Fcl_EYE_Close': 'まばたき', 'Fcl_EYE_Joy': '笑い目', 'Fcl_ALL_Joy': 'にっこり', 'Fcl_MTH_Fun': '口角上げ', 'Fcl_MTH_Down': '口角下げ', 'Fcl_BRW_Sorrow': '困る', 'Fcl_BRW_Angry': '怒', 'Fcl_EYE_Surprised': 'びっくり', 'Fcl_MTH_A': 'あ', 'Fcl_MTH_I': 'い', 'Fcl_MTH_U': 'う', 'Fcl_MTH_E': 'え', 'Fcl_MTH_O': 'お', 'Fcl_MTH_Joy': 'ワ', 'Fcl_EYE_Fun': 'じと目'}
EYE = np.array([.0385, 1.4085])   # 右眼镜像
def eye_tex(c, S=512):
    """虹膜：外圈深、中间亮、下半圈一弧反光。c: rim,dark,mid,light,pupil,glow"""
    y, x = np.mgrid[0:S, 0:S]; x = (x + .5) / S * 2 - 1; y = (y + .5) / S * 2 - 1; px = 2.5 / S * 2; r = np.hypot(x, y); t = (y + 1) / 2
    col = ramp(t, [(0, c['dark']), (.34, c['dark']), (.6, c['mid']), (.92, c['light'])]); a = np.arctan2(y, x); st = noise1(a / 6.283 * 7, 2) * .5 + noise1(a / 6.283 * 19, 5) * .5; col = shade(col, 1 + st * .10 * sm(.3, .8, r)); col = over(col, c['glow'], .75 * np.exp(-((r - .68) / .13) ** 2) * sm(.1, .75, y)); col = over(col, c['rim'], sm(.80, .93, r)); col = over(col, c['rim'], .55 * np.exp(-((r - .60) / .05) ** 2) * (1 - sm(-.1, .5, y)))
    p = np.hypot(x / .30, (y + .02) / .40); col = over(col, c['pupil'], aa(p - 1, px * 3)); col = over(col, c['glow'], .55 * np.exp(-((np.hypot(x / .17, (y - .20) / .12))) ** 2)); col = over(col, c['rim'], .62 * (1 - sm(-.98, -.22, y)))
    for hx, hy, rx, ry, k in ((-.36, -.42, .24, .20, 1), (.34, .40, .12, .10, .95), (-.06, -.62, .07, .06, .8), (.44, .16, .05, .05, .7)): col = over(col, '#ffffff', k * aa(np.hypot((x - hx) / rx, (y - hy) / ry) - 1, px * 6))
    return Image.fromarray(np.dstack([np.clip(col, 0, 255), np.where(r < .985, 255, 0)]).astype(np.uint8), 'RGBA')
class Person:
    def __init__(s, skin='#fff1e6', scalp='#e9a9bf', eye=None, lash='#4a2f3a', brow='#c98aa0', face=None, blush='#ff9d94', seed=1):
        s.blushk = .30; s.b = Body(PUB + 'shitsu_base.vrm'); s.out = Out(); s.groups = []; s.cloth = []; s.atlas = Atlas(2048); s.skin, s.scalp, s.eyec, s.lash, s.brow, s.f, s.blush = skin, scalp, eye, lash, brow, {**dict(ew=1.12, eh=1.26, ey=.0, tilt=0., jaw=.97, chin=1., head=1.0), **(face or {})}, blush
    def warp(s, P):
        """换一张脸：放大眼睛、调眼角、收下巴，让每个人都不像"""
        P = P.copy(); f = s.f
        for sg in (1, -1):
            c = EYE * [sg, 1]; dx, dy = P[:, 0] - c[0], P[:, 1] - c[1]; w = np.exp(-((dx / .036) ** 4 + (dy / .034) ** 4)) * (P[:, 2] > .03); w = np.minimum(w, sm(.002, .012, P[:, 0] * sg)); P[:, 0] += dx * (f['ew'] - 1) * w; P[:, 1] += (dy * (f['eh'] - 1) + f['ey'] + dx * sg * f['tilt']) * w
        k = 1 - sm(1.33, 1.40, P[:, 1]); q = sm(.0, .04, P[:, 2]); P[:, 0] *= 1 + (f['jaw'] - 1) * k * q; return P
    def face(s):
        b, g = s.b, s.b.g; parts = []
        for p in g.prims('_00_FACE|_00_EYE|Face_00_SKIN'):
            if 'Highlight' in p['name']: continue
            q = dict(p); P0 = p['P']; q['P'] = s.warp(P0); q['keys'] = {v: s.warp(P0 + p['keys'][k]) - q['P'] for k, v in KEYS.items() if k in p['keys']}; q['J'] = np.where(np.char.startswith(p['J'].astype(str), 'J_Bip'), p['J'], 'J_Bip_C_Head'); im = np.array(g.image(p['mat']).convert('RGBA'), np.float32); n = p['name']; al = None; size = None
            if 'Iris' in n:
                sg = np.sign(P0[:, 0]); L = P0[sg > 0]; lo, hi = L.min(0), L.max(0); x0 = np.where(sg > 0, lo[0], -hi[0]); q['T'] = np.stack([(P0[:, 0] - x0) / (hi[0] - lo[0]), (hi[1] - P0[:, 1]) / (hi[1] - lo[1])], 1); im = np.array(eye_tex(s.eyec), np.float32); al = 'mask'; size = 512
                q['P'][:, 2] += .0004
            elif 'Eyeline' in n: l = im[..., :3].mean(-1, keepdims=True) / 255; im[..., :3] = hexc(s.lash) * (.55 + l * .9); im[..., 3] = np.clip(im[..., 3] * 1.25, 0, 255); al = 'blend'; size = 1024
            elif 'Brow' in n: l = im[..., :3].mean(-1, keepdims=True) / 255; im[..., :3] = hexc(s.brow) * (.7 + l * .45); al = 'blend'; size = 512
            elif 'EyeWhite' in n: im[..., :3] = im[..., :3] * .5 + np.array([246, 240, 246]) * .5; size = 256
            elif 'Mouth' in n: size = 256
            elif 'Face_00_SKIN' in n:
                # 头皮上画的黑发换成发色，肤色整体换成这个人的
                l = im[..., :3].mean(-1); H, W = l.shape; m = np.zeros((H, W), bool); m[:int(H * .63)] = l[:int(H * .63)] < 135; yy, xx = np.mgrid[0:H, 0:W]; mid = (np.abs(xx / W - .5) < .3) & (yy / H > .43); m &= ~mid; M = np.array(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(2)), np.float32)[..., None] / 255; base = np.array([252, 240, 222.]); im[..., :3] = im[..., :3] * hexc(s.skin) / base; im[..., :3] = im[..., :3] * (1 - M) + hexc(s.scalp) * M
                for cx in (.335, .665): w = np.exp(-(((xx / W - cx) / .062) ** 2 + ((yy / H - .665) / .036) ** 2)); im[..., :3] = lerp(im[..., :3], hexc(s.blush), (w * s.blushk)[..., None])
                size = 1024; im[..., 3] = np.where(im[..., 3] > 100, 255, im[..., 3])
            parts.append((q, s.out.material(n.replace('N00_000_00_', ''), Image.fromarray(np.clip(im, 0, 255).astype(np.uint8), 'RGBA'), al, size, 90)))
        s.groups.append(('Face', parts))
    def skinmesh(s, keep):
        """露出来的皮肤：keep(P)>0 的部分"""
        b = s.b; g = Glb(PUB + 'skin_legs.vrm'); A = np.array(b.g.image(b.skinmat), np.float32); L = g.prims('Body_00_SKIN')[0]; B = np.array(g.image(L['mat']).resize(A.shape[1::-1], Image.LANCZOS), np.float32); H, W = A.shape[:2]; v, u = np.mgrid[0:H, 0:W]; u = (u + .5) / W; v = (v + .5) / H; arm = ((u < .2) | (u > .8)) & (v > .05) & (v < .4); k = A[arm][:, :3].mean(0) / B[arm][:, :3].mean(0); leg = ((u < .236) | (u > .764)) & (v > .49); nail = (v > .785) & (((u > .308) & (u < .378)) | ((u > .622) & (u < .692))); feet = (v > .57) & (v < .8) & ~leg; m = (leg | nail | feet)[..., None]; A[..., :3] = np.where(m, B[..., :3] * k, A[..., :3]); A[..., 3] = np.where(m[..., 0], B[..., 3], A[..., 3]); A[..., :3] *= hexc(s.skin) / np.array([252, 240, 222.]); hair = (v > .77) & (np.abs(u - .5) < .13) & (A[..., :3].mean(-1) < 150); A[hair, :3] = hexc(s.scalp); m = clip(b.body, keep(b.body.P)); s.groups.append(('Skin', [(s.prim(m), s.out.material('Body_00_SKIN', Image.fromarray(np.clip(A, 0, 255).astype(np.uint8), 'RGBA'), None, 1024, 88))]))
    def prim(s, m):
        if m.N is None: m.normals()
        i = np.argsort(-m.D, 1)[:, :4]; W = np.take_along_axis(m.D, i, 1); W[W < .01] = 0; return dict(P=m.P, N=m.N, T=m.T, F=m.F, J=np.array(s.b.bones)[np.minimum(i, len(s.b.bones) - 1)], W=W, keys={})
    def add(s, m, cell=None, D=None):
        if D is not None: m.D = D
        if m.D is None: m.D = s.b.skin(m.P)
        if cell: m = cell(m)
        if m.N is None: m.normals()
        s.cloth.append(m); return m
    def save(s, name, extra=()):
        for gn, m, mat, im, al, size in extra: s.groups.append((gn, [(s.prim(m), s.out.material(mat, im, al, size, 88))]))
        if s.cloth: s.groups.append(('Cloth', [(s.prim(join(s.cloth)), s.out.material('衣服', s.atlas.image(), None, 2048, 88))]))
        s.out.save(name, s.b.nodes, s.groups); n = sum(len(p['F']) for _, g in s.groups for p, _ in g); print([(g, sum(len(p['F']) for p, _ in q)) for g, q in s.groups]); print(name, os.path.getsize(name) // 1024, 'KB', n, 'tris', len(s.b.bones), 'bones')
# ---------- 通用部件 ----------
def sphere(c, r, n=8, m=6): a = np.linspace(0, 6.28319, n + 1); e = np.linspace(-1.5708, 1.5708, m + 1); A, E = np.meshgrid(a, e, indexing='ij'); return outward(grid(np.asarray(c) + r * np.stack([np.sin(A) * np.cos(E), np.sin(E), np.cos(A) * np.cos(E)], -1)), np.asarray(c))
def slab(poly, th, at=(0, 0, 0), bev=.25):
    """平面图形挤出成小挂件（带倒角），poly=(n,2)"""
    p = np.asarray(poly, float); n = len(p); c = p.mean(0); R = [(c + (p - c) * (1 - bev), th / 2), (p, th * .15), (p, -th * .15), (c + (p - c) * (1 - bev), -th / 2)]; V = np.concatenate([np.c_[q, np.full(n, z)] for q, z in R] + [[[*c, th / 2]], [[*c, -th / 2]]]); F = []
    for k in range(3):
        for i in range(n): a, b = k * n + i, k * n + (i + 1) % n; F += [[a, a + n, b], [b, a + n, b + n]]
    for i in range(n): F += [[4 * n, i, (i + 1) % n], [4 * n + 1, 3 * n + (i + 1) % n, 3 * n + i]]
    m = Mesh(V + np.asarray(at), np.tile([.5, .5], (len(V), 1)), F); m.P = V[np.array(F)].reshape(-1, 3) + np.asarray(at); m.T = np.tile([.5, .5], (len(m.P), 1)); m.F = np.arange(len(m.P)).reshape(-1, 3); m.N = np.repeat(nrm(np.cross(m.P[1::3] - m.P[::3], m.P[2::3] - m.P[::3])), 3, 0); return m
def poly_star(r, n=5, inner=.5): a = np.arange(2 * n) * np.pi / n; q = np.where(np.arange(2 * n) % 2 == 0, r, r * inner); return np.stack([np.sin(a) * q, np.cos(a) * q], 1)
def poly_clover(r, n=48): a = np.arange(n) / n * 6.28319; q = r * (.62 + .38 * np.abs(np.cos(2 * a)) ** .7); return np.stack([np.sin(a) * q, np.cos(a) * q], 1)
def bow(b, at, w, h, cell, bone, tail=0., ry=0., tw=None):
    """蝴蝶结：两瓣 + 中间的结"""
    out = []; t = np.linspace(0, 1, 9)
    for sg in (1, -1):
        for back in (0, 1):
            pa = np.stack([sg * t * w / 2, np.sin(t * 3.1416) * h * .04 * (1 - 2 * back), (np.sin(t * 3.1416) * w * .13) * (1 - 2 * back)], 1); W = h * (.30 + .70 * sm(0, .85, t)); G, _, _ = ribbon(pa, W, (0, 0, 1), seg=6); G[:, :, 2] += np.sin(np.linspace(0, 3 * 3.1416, 7))[None] * h * .05 * (1 - t)[:, None]; out.append(grid(G))
        if tail: tt = np.linspace(0, 1, 10); pa = np.stack([sg * (tt * w * .22 + .004), -tt * tail, -tt * .012 + np.sin(tt * 5) * .003], 1); G, _, _ = ribbon(pa, h * (.35 + .4 * tt) if tw is None else np.full(10, tw), (0, 0, 1), seg=4); out.append(grid(G))
    out.append(sphere((0, 0, .002), 1)); out[-1].P = out[-1].P * [h * .17, h * .24, h * .16]; m = []
    for q in out: c, sn = np.cos(ry), np.sin(ry); P = q.P.copy(); q.P = np.stack([P[:, 0] * c + P[:, 2] * sn, P[:, 1], -P[:, 0] * sn + P[:, 2] * c], 1) + np.asarray(at); q.N = None; q.normals(); q.D = b.one(bone, len(q.P)); m.append(q)
    return cell(join(m))
def tube(b, side, xs, rad, n=28, fold=0., nf=11, seed=0):
    """套在手臂上的袖子：xs 沿手臂的位置，rad 比手臂表面多出多少"""
    sg = 1 if side == 'L' else -1; a = np.linspace(0, 6.28319, n + 1); P = np.zeros((len(xs), n + 1, 3)); r0 = np.interp(xs, [.08, .12, .2, .3, .4, .5, .56], [.040, .037, .031, .026, .027, .021, .021]); cz = np.interp(xs, [.08, .2, .3, .45, .56], [-.012, -.017, -.017, -.021, -.02]); cy = np.interp(xs, [.08, .12, .2, .4, .56], [1.236, 1.238, 1.242, 1.247, 1.246])
    for i, x in enumerate(xs): f = fold * (.5 + .5 * np.sin(a * nf + seed + np.sin(x * 40) * .4)) * (rad[i] / max(rad.max(), 1e-6)) ** .5; r = r0[i] + rad[i] + f; P[i] = np.stack([np.full(n + 1, sg * x), cy[i] + np.cos(a) * r - rad[i] * .12, cz[i] + np.sin(a) * r], 1)
    m = grid(P); c = np.stack([P[:, :-1].mean(1)] * (n + 1), 1).reshape(-1, 3); m.normals(); m = m.flip().normals() if ((m.P - c) * m.N).sum() < 0 else m; m.D = b.skin(np.stack([m.P[:, 0], cy.repeat(n + 1) + (m.P[:, 1] - cy.repeat(n + 1)) * .5, m.P[:, 2]], 1), 12); return m
# ---------- 海月薰 ----------
def kaoru(dst):
    s = Person(skin='#fff3ea', scalp='#eaa6c4', lash='#5a3340', brow='#cf86a2', eye=dict(rim='#8a4a2a', dark='#b8642c', mid='#f0a24a', light='#ffd98a', pupil='#7a3a20', glow='#fff0b8'), face=dict(tilt=.05)); b = s.b; A = s.atlas; P0 = '#ffffff'
    s.face()
    # 露出来的皮肤：头颈、手、膝盖一段大腿
    s.skinmesh(lambda P: np.max([np.minimum(P[:, 1] - 1.262, 1.42 - P[:, 1]), np.abs(P[:, 0]) - .44, np.minimum(.70 - P[:, 1], P[:, 1] - .345)], 0))
    white = lambda u, v, k=0.: shade(np.ones(u.shape + (3,)) * [250, 248, 252], 1 - k)
    # 衬衫：细条纹 + 门襟 + 扣子
    def shirt(u, v):
        x = (u - .5) * .30; y = v * .34; c = np.ones(u.shape + (3,)) * [252, 249, 247]; f = np.abs(u - .5) < .3; st = line((x / .0095) % 1 - .5, .16, .12); c = over(c, '#5d5a78', st * .55 * (np.abs(x) > .012)); c = over(c, '#d8d2dc', line(np.abs(x) - .012, .0012, .0008)); [None for _ in ()]
        for k in range(9): c = over(c, '#e8b765', disc(x, y - .03 - k * .034, .0048, .0008)); c = over(c, '#fff4d6', disc(x + .0012, y - .0288 - k * .034, .0016, .0008))
        return shade(c, 1 - .10 * sm(.75, 1, v) - .08 * sm(.25, .5, np.abs(u - .5)))
    m = b.shell(lambda P: np.min([P[:, 1] - .90, 1.262 - P[:, 1], .135 - np.abs(P[:, 0])], 0), lambda P: .0045 + .004 * (1 - sm(.94, 1.05, P[:, 1])), 0); back = m.P[:, 2] < -.005; m.T = np.stack([np.where(back, np.where(m.P[:, 0] > 0, .97, .03), np.clip(.5 + m.P[:, 0] / .30, 0, 1)), (1.262 - m.P[:, 1]) / .34], 1); s.add(m, A.cell(512, 576, shirt))
    # 立领 + 小翻领
    n = 40; a = np.linspace(.30, 6.28319 - .30, n); st = np.stack([np.sin(a) * .046, 1.305 - .012 * np.cos(a), -.026 + np.cos(a) * .046], 1); col = np.zeros((n, 5, 3)); d = np.stack([np.sin(a), 0 * a, np.cos(a)], 1); fr = sm(.3, 1, np.cos(a))
    for k, (o, y) in enumerate(((0, .0), (.005, .006), (.016, -.004), (.026, -.018), (.034, -.034))): col[:, k] = st + d * (o * (1 + .15 * fr))[:, None] + np.stack([0 * a, y * (1 + .45 * fr), 0 * a], 1)
    s.add(outward(grid(col), np.array([0, 1.26, -.026])), A.cell(256, 64, lambda u, v: over(white(u, v, .10 * (1 - v)), '#b9b6cc', line(v - .88, .03, .03) * .7)), b.skin(col.reshape(-1, 3) * [.6, 1, .6], noarm=1))
    s.add(outward(grid(np.stack([st * [1, 1, 1] - d * .002 + [0, -.05, 0], st + [0, .004, 0]], 1)), np.array([0, 1.28, -.026])), A.cell(64, 32, lambda u, v: white(u, v, .06)), None)
    # 高腰短裤：上深下浅的蓝，水母和星星，珍珠边
    def shorts(u, v):
        x = (u * 1.0) * .62; y = v * .30; c = ramp(v, [(0, '#3f6fae'), (.45, '#6f9fd6'), (.85, '#a9cdee'), (1, '#c6e0f5')]); r = R_(4)
        for k in range(26):
            jx, jy, q = r.rand() * .62, .04 + r.rand() * .2, .011 + r.rand() * .006; X, Y = x - jx, y - jy
            if k % 3: c = over(c, '#dcebfb', .8 * aa(np.hypot(X / q, Y / (q * .8)) - 1, .12) * (Y < .001)); [None for _ in ()]; c = over(c, '#dcebfb', .7 * np.max([line(X - i * q * .4 - np.sin(Y * 420 + i) * .0011, .0013, .0008) * (Y > 0) * (Y < q * (1.5 - abs(i) * .25)) for i in (-2, -1, 0, 1, 2)], 0))
            else: c = over(c, '#ffe3a0', star(X, Y, q * .7, px=.0008))
        c = over(c, '#2e5690', line(y - .028, .002, .0008) * .8); c = over(c, '#2e5690', line(y - .004, .002, .0008) * .6); return shade(c, 1 - .10 * (.5 + .5 * np.sin(u * 44)) * v)
    def uvs(P): return np.stack([(np.arctan2(P[:, 0], P[:, 2]) / 6.28319 + .5) % 1, (.965 - P[:, 1]) / .30], 1)
    m = b.shell(lambda P: np.min([.962 - P[:, 1], P[:, 1] - .690 - .10 * np.abs(P[:, 0]), .30 - np.abs(P[:, 0])], 0), lambda P: .010 + .022 * sm(.86, .69, P[:, 1]) + .004 * np.sin(np.arctan2(P[:, 2], P[:, 0] - np.sign(P[:, 0]) * .07) * 7) * sm(.82, .70, P[:, 1]), 1); m.T = uvs(m.P); f = np.ptp(m.T[m.F][:, :, 0], axis=1) < .5; m.F = m.F[f]; hem = loops(m); s.add(m, A.cell(1024, 512, shorts)); gold = A.cell(24, 24, lambda u, v: ramp(v, [(0, '#ffe9a8'), (1, '#e0a23c')])); pearl = A.cell(24, 24, lambda u, v: ramp(v, [(0, '#ffffff'), (.6, '#f6eff6'), (1, '#d9cfe2')])); navy = A.cell(24, 24, lambda u, v: ramp(v, [(0, '#4a6fc0'), (1, '#24407e')]))
    for L, cl in hem:
        q = m.P[L]
        if q[:, 1].mean() > .8: continue
        q = np.r_[q, q[:1]]; dd = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; k = max(6, int(dd[-1] / .0125)); w = np.stack([np.interp(np.arange(k) / k * dd[-1], dd, q[:, i]) for i in range(3)], 1); D = b.skin(w)
        for i in range(k): o = sphere(w[i], .0062, 6, 4); s.add(o, pearl, np.repeat(D[i:i + 1], len(o.P), 0))
    # 长袜
    m = b.shell(lambda P: np.minimum(.375 - P[:, 1], .2 - np.abs(P[:, 0])), lambda P: -.004 + .0068 * sm(.075, .105, P[:, 1]) + .002 * sm(.35, .37, P[:, 1]), 0); m.T = np.stack([(np.arctan2(np.abs(m.P[:, 0]) - .069, m.P[:, 2] + .01) / 6.28319 + .5) % 1, (.375 - m.P[:, 1]) / .375], 1); s.add(m, A.cell(256, 384, lambda u, v: shade(over(over(white(u, v), '#8fb6e6', line(v - .045, .012, .006)), '#8fb6e6', line(v - .075, .006, .006)), 1 - .05 * (np.sin(u * 200) > 0) * (v < .1))))
    # 玛丽珍鞋
    p = b.g.prims('Shoes')[0]; m = b.mesh(p); m.P = m.P + m.N * .0022; so = np.array(b.g.image(p['mat']).convert('RGB').resize((512, 512), Image.LANCZOS), np.float32); l = so.mean(-1) / 255; gold_ = sm(.10, .22, (so[..., 0] - so[..., 2]) / 255) * sm(.35, .55, l); so = lerp(hexc('#3a2440') * (.62 + l * 2.4)[..., None], so * [1.05, 1, .85], gold_[..., None]); s.add(m, A.cell(512, 512, lambda u, v: so, pad=0))
    # 外袍下摆：10 条摆动骨骼
    nc = 10; g0 = .62; ch = []; ya = [.93, .74, .55, .37]
    top = b.ring(1.17); wst = b.ring(.98); hip = np.maximum(b.ring(.86, hull=True), b.ring(.92, hull=True)); th96 = (np.arange(96) + .5) / 96 * 6.28319; Rf = lambda R, a: np.interp(a, np.r_[th96[-1] - 6.28319, th96, th96[0] + 6.28319], np.r_[R[-1], R, R[0]])
    def coatR(a, y): r = np.where(y > .98, lerp(Rf(wst, a), Rf(top, a), sm(.98, 1.17, y)), lerp(Rf(hip, a), Rf(wst, a), sm(.87, .98, y))); drop = np.maximum(.93 - y, 0); return r + .018 + .017 * np.exp(-((y - .945) / .045) ** 2) + drop * (.20 + .06 * np.cos(a - np.pi)) + drop ** 1.2 * .10 * np.sin(a * 11 + 1.3 * np.sin(a * 3)) * .6 + .004 * np.sin(a * 9) * sm(1.1, .95, y)
    gap = lambda y: lerp(.52, .80, sm(1.1, .35, y))
    ka = [lerp(g0 + .15, 6.28319 - g0 - .15, k / (nc - 1)) for k in range(nc)]
    for k, a in enumerate(ka): ch.append(b.chain(f'coat{k}', 'J_Bip_C_Hips', [np.array([np.sin(a) * coatR(a, y), y, -.005 + np.cos(a) * coatR(a, y)]) for y in np.array(ya)]))
    ny, na = 30, 61; Y = np.r_[np.linspace(1.205, .95, 10), np.linspace(.92, .30, ny - 10)]; G = np.zeros((na, ny, 3)); AA = np.zeros((na, ny))
    for j, y in enumerate(Y): a = np.linspace(gap(y), 6.28319 - gap(y), na); r = coatR(a, y + .0 * a); AA[:, j] = a; G[:, j] = np.stack([np.sin(a) * r, y + .02 * np.cos(a) * sm(.6, .3, y), -.005 + np.cos(a) * r], 1)
    def coatD(P, a, y):
        D = b.skin(P, 10, noarm=1.); t = sm(.96, .88, y); D *= (1 - t)[:, None]; k = np.clip((a - ka[0]) / (ka[1] - ka[0]), 0, nc - 1 - 1e-6); i = k.astype(int); f = k - i; q = np.clip(np.interp(-y, -np.array(ya), np.arange(4)), 0, 3 - 1e-6); e = q.astype(int); h = q - e; C = np.array(ch); rw = np.arange(len(P))
        for di, wi in ((0, 1 - f), (1, f)):
            for dj, wj in ((0, 1 - h), (1, h)): np.add.at(D, (rw, C[np.minimum(i + di, nc - 1), np.minimum(e + dj, 3)]), t * wi * wj)
        return D
    def coat(u, v):
        c = np.ones(u.shape + (3,)) * [250, 247, 253]; f = np.sin((lerp(.6, 5.7, u)) * 11 + 1.3 * np.sin(lerp(.6, 5.7, u) * 3)); c = shade(c, 1 - .085 * (.5 - .5 * f) * sm(.3, .8, v)); c = lerp(c, hexc('#e6ddf4') * np.ones_like(c), (.35 * sm(.55, 1, v) * (.5 - .5 * f))[..., None]); c = over(c, '#3c5fa8', line(v - .945, .022, .003)); c = over(c, '#8fb0e0', line(v - .92, .005, .003)); e = np.minimum(u, 1 - u); c = over(c, '#c9d8f0', line(e - .018, .006, .003)); 
        for k in range(9): c = over(c, '#ffffff', disc((u - .5) * 5.1 * .2 - (k - 4) * .016, (v - .50) * .9, .0065, .002)); c = over(c, '#cfc6dc', disc((u - .5) * 5.1 * .2 - (k - 4) * .016 + .001, (v - .504) * .9, .003, .003) * .5)
        return c
    m = grid(G); m = outward(m, np.array([0, .8, -.005])); inn = m.copy().flip(); inn.P = inn.P - m.N * .004; D = coatD(m.P, AA.ravel(), m.P[:, 1]); s.add(m, A.cell(1024, 512, coat), D); s.add(inn, A.cell(64, 256, lambda u, v: ramp(v, [(0, '#d9cfe8'), (1, '#e9e2f4')])), D.copy())
    # 下摆的薄纱花边
    hemy = G[:, -1]; L = np.zeros((na * 3 - 2, 4, 3)); a = np.interp(np.arange(na * 3 - 2) / 3, np.arange(na), AA[:, -1]); base = np.stack([np.interp(np.arange(na * 3 - 2) / 3, np.arange(na), hemy[:, i]) for i in range(3)], 1)
    for k in range(4): t = k / 3; L[:, k] = base + np.stack([np.sin(a), 0 * a, np.cos(a)], 1) * (t * (.006 + .012 * np.sin(np.arange(len(a)) * 1.9)) - .003 * (1 - t))[:, None] + [0, .015 - t * .085, 0]
    lace = outward(grid(L), np.array([0, .3, 0])); lace.D = coatD(lace.P, np.repeat(a, 4), np.full(len(lace.P), .31)); sheer = [lace]
    # 泡泡袖 + 袖口带 + 荷叶边
    x = np.linspace(.085, .435, 22); t = (x - .085) / .35; puff = .010 + .044 * np.maximum(np.sin(np.clip(t, 0, 1) ** 1.35 * 3.1416), 0) ** .8 * (.45 + .55 * t) + .004
    cs = A.cell(384, 256, lambda u, v: shade(over(white(u, v), '#d6cbea', .45 * (.5 + .5 * np.sin(v * 6.283 * 11)) * sm(.45, 1, u) + .25 * sm(.55, .2, u) * (.5 + .5 * np.sin(v * 6.283 * 11))), 1)); cb = A.cell(128, 32, lambda u, v: over(over(ramp(u, [(0, '#5e86cc'), (1, '#3c5fa8')]), '#ffd98a', line(u - .1, .08, .04)), '#ffd98a', line(u - .9, .08, .04))); cf = A.cell(256, 64, lambda u, v: over(white(u, v), '#cfc3e6', .5 * (.5 + .5 * np.sin(v * 6.283 * 15)) * u))
    for S in 'LR':
        s.add(tube(b, S, x, puff, 36, .008, 11), cs); s.add(tube(b, S, np.linspace(.428, .452, 4), np.array([.0085, .0095, .0095, .0085]), 24), cb); q = np.linspace(.447, .497, 6); s.add(tube(b, S, q, .006 + .024 * np.linspace(0, 1, 6) ** 1.2, 45, .010, 15), cf); o = slab(poly_clover(.013), .005); sg = 1 if S == 'L' else -1; o.P = o.P[:, [0, 2, 1]] * [1, 1, -1] + [sg * .44, 1.2475 + .0375, -.021]; o.N = o.N[:, [0, 2, 1]] * [1, 1, -1]; s.add(o, navy, b.one(f'J_Bip_{S}_LowerArm', len(o.P)))
    # 披肩荷叶边（浅蓝→白），水手领（渐变蓝 + 金星星）
    def neck(n, g, r=.052, y=1.292): a = np.linspace(g, 6.28319 - g, n); d = np.stack([np.sin(a), 0 * a, np.cos(a)], 1); return a, d, np.stack([np.sin(a) * r * 1.08, y - .022 * np.cos(a) - 0 * a, -.026 + np.cos(a) * r], 1)
    a, d, st = neck(97, .42); c = np.cos(a); ln = .175 + .03 * np.abs(np.sin(a)) + .02 * (c < 0) * -c; G = b.drape(a, .054, 1.288, ln, 16, lambda t: .012 + .010 * t); tt = np.linspace(0, 1, 17); wv = np.sin(np.arange(97) * .75) * np.cos(np.arange(97) * .11) * sm(.9, .2, c); Nn = nrm(np.cross(np.gradient(G, axis=0), np.gradient(G, axis=1))); Nn *= np.sign((Nn * (G - [0, 1.1, -.01])).sum(-1, keepdims=True)); G = G + Nn * (.016 * tt[None] ** 2.2 * wv[:, None] + .010 * tt[None] ** 2 * sm(.9, .2, c)[:, None])[..., None]; m = outward(grid(G), np.array([0, 1.1, -.01])); Dc = b.skin(m.P, 14, noarm=.5); cc = A.cell(1024, 256, lambda u, v: over(shade(ramp(v, [(0, '#ffffff'), (.5, '#fdfcff'), (.8, '#d6e8fa'), (1, '#a9cdf0')]), 1 - .07 * (.5 + .5 * np.sin(u * 96 * .75)) * v), '#ffffff', line(v - .965, .02, .01) * .8)); s.add(m, cc, Dc); i2 = m.copy(); i2.flip(); i2.P = i2.P + i2.N * .0025; i2.D = Dc.copy(); i2.T[:] = [.5, .3]; s.add(i2, A.cell(24, 24, lambda u, v: white(u, v, .16)))
    a, d, st = neck(81, .24, .054, 1.294); c = np.cos(a); sq = 1 / np.maximum(np.abs(np.sin(a)), np.abs(np.cos(a)) + .0); ln = np.where(c > 0, .112 + .075 * sm(.55, .93, c), .095 + .045 * (sq - 1) * 1.6 + .03 * -c); ln[c > .955] = lerp(.187, .10, sm(.955, .975, c[c > .955])); G = b.drape(a, .054, 1.290, ln, 14, lambda t: .026 + .014 * t, smooth=2); m = outward(grid(G), np.array([0, 1.1, -.01])); Lu = np.linspace(0, 1, 512); ang = np.interp(np.linspace(0, 1, 1040), np.linspace(0, 1, 81), a); lm = np.interp(np.linspace(0, 1, 1040), np.linspace(0, 1, 81), ln)
    mt = metric(G); mx = np.array([mt(np.array([1.]), np.array([q]))[0][0] for q in np.linspace(0, 1, 15)])
    def sailor(u, v):
        arc, e = mt(u, v); c = ramp(v, [(0, '#bfe0f6'), (.35, '#8fbfe8'), (.75, '#4f80c8'), (1, '#33589f')]); c = over(c, '#dcecfb', line(e - .010, .0022, .001)); half = np.interp(v, np.linspace(0, 1, 15), mx)
        for k in range(-18, 19): c = over(c, '#ffd776', star(arc - k * .034, e - .024, .0085, px=.001)); c = over(c, '#ffffff', disc(arc - (k + .5) * .034, e - .024, .0022, .001))
        for g in (-1, 1): X = arc - g * (half - .034); c = over(c, '#dff0ff', clover(X, e - .060, .016, .001)); c = over(c, '#3c66b4', clover(X, e - .060, .010, .001))
        return c
    Dc = b.skin(m.P, 14, noarm=.72); s.add(m, A.cell(1024, 256, sailor), Dc); i2 = m.copy(); i2.flip(); i2.P = i2.P + i2.N * .003; i2.D = Dc.copy(); i2.T[:] = .5; s.add(i2, A.cell(24, 24, lambda u, v: np.ones(u.shape + (3,)) * hexc('#5f7fb8')))
    # 领结、橘色细绳、腰侧蝴蝶结
    dark = A.cell(128, 128, lambda u, v: over(ramp(u, [(0, '#2a1a26'), (.5, '#4a3342'), (1, '#3a2633')]), '#6d4f60', line(v - .1, .03, .02) + line(v - .9, .03, .02))); zf = lambda y: float(np.interp(y, [1.1, 1.15, 1.2, 1.23, 1.26], [.112, .126, .092, .068, .046])); s.cloth.append(bow(b, (0, 1.262, .066), .105, .045, dark, 'J_Bip_C_UpperChest', .058)); org = A.cell(32, 64, lambda u, v: ramp(v, [(0, '#ffc062'), (1, '#f59a35')])); s.cloth.append(bow(b, (0, 1.192, .121), .040, .017, org, 'J_Bip_C_UpperChest', .055, tw=.0045)); sky = A.cell(256, 128, lambda u, v: over(ramp(u, [(0, '#8fc4ee'), (.5, '#bfe2f8'), (1, '#e6f5ff')]), '#ffffff', (line(v - .08, .03, .02) + line(v - .92, .03, .02)) * .9))
    for sg in (1, -1):
        a = sg * .74; r = coatR(np.array([a % 6.28319]), np.array([.905]))[0] + .012; at = np.array([np.sin(a) * r, .905, -.005 + np.cos(a) * r]); q = bow(b, at, .105, .05, sky, 'J_Bip_C_Hips', ry=a); s.cloth.append(q)
        for k, (dx, ll) in enumerate(((-.012, .46), (.016, .36))):
            tt = np.linspace(0, 1, 18); o = np.array([np.sin(a), 0, np.cos(a)]); e = np.array([np.cos(a), 0, -np.sin(a)]); pa = at - [0, .008, 0] + np.outer(-tt * ll, [0, 1, 0]) + np.outer(.006 + tt * .10 * ll / .4, o) + np.outer(dx * (1 + tt * 2) + .008 * np.sin(tt * 9 + k), e); G, _, _ = ribbon(pa, np.full(18, .017) + .006 * tt, o, seg=2); m = grid(G); m.normals(); ch2 = b.chain(f'sash{"L" if sg > 0 else "R"}{k}', 'J_Bip_C_Hips', [pa[i] for i in (0, 6, 12, 17)]); D = np.zeros((len(m.P), b.MAXB)); q = np.clip(np.repeat(tt, 3) * 3, 0, 2.999); i = q.astype(int); rw = np.arange(len(D)); D[rw, np.array(ch2)[i]] = 1 - (q - i); D[rw, np.array(ch2)[i + 1]] += q - i; s.add(m, A.cell(48, 256, lambda u, v: ramp(v, [(0, '#a8d4f2'), (.6, '#d3ecfb'), (1, '#f6cfe2')])) if False else sky2(A), D)
    # ---- 头发：粉→浅蓝 ----
    h = Hair(b, (0, 1.447, -.018), (.107, .116, .130), seed=11); C = h.C
    col = lambda lo, hi: (lambda P, t: np.clip((hi - P[:, 1]) / (hi - lo), 0, 1)); h.color = col(1.345, 1.545); h.cap(.95, -.62, .2, .80)
    r = h.r; whorl = 1.38
    # 后脑：两层，短到后颈
    for a in np.linspace(1.55, 6.28319 - 1.55, 15): h.lock(a, .55, .235 + r.rand() * .02, .064, dth=r.rand() * .1 - .05, k0=.96, k1=.985, curl=-.5, inner=1, seg=12, taper=2.2)
    for a in np.linspace(1.25, 6.28319 - 1.25, 17): h.lock(a + r.rand() * .06, 1.15 - .1 * r.rand(), .262 + r.rand() * .03, .056 + r.rand() * .012, dth=(r.rand() - .5) * .22, k0=.985, k1=1.02, curl=.25 * (r.rand() - .3), seg=14, taper=1.9)
    for a in np.linspace(1.5, 6.28319 - 1.5, 10): h.lock(a, whorl, .235 + r.rand() * .03, .050, dth=(r.rand() - .5) * .4, k0=1.0, k1=1.045, curl=.5 * r.rand(), seg=14, taper=1.7, tip=.006)
    # 两侧：耳前两缕
    for sg in (1, -1):
        for a, e, L, w, k in ((1.22, .8, .215, .040, .99), (1.05, .95, .185, .034, 1.0), (1.42, .95, .255, .046, 1.015), (1.16, 1.05, .245, .040, 1.03), (.98, 1.1, .225, .034, 1.045), (1.66, 1.0, .235, .046, 1.02)): h.lock(sg * a, e, L + r.rand() * .012, w, dth=sg * (.10 + r.rand() * .06), k0=.99, k1=k, curl=.12, side=-sg * .15, seg=14, taper=1.7)
    # 刘海：从头顶分下来，中间长、两边扫开
    h.color = lambda P, t: np.maximum(col(1.345, 1.545)(P, t), .10 + .78 * sm(.45, 1.02, t))
    for a, L, w, dt, k in ((-.98, .176, .034, -.16, 1.03), (-.74, .158, .038, -.22, 1.045), (-.50, .146, .040, -.20, 1.035), (-.27, .143, .036, -.12, 1.055), (-.05, .152, .036, .03, 1.035), (.13, .158, .030, -.10, 1.06), (.32, .142, .038, .16, 1.035), (.54, .148, .040, .22, 1.05), (.77, .160, .038, .22, 1.035), (1.0, .178, .034, .15, 1.03)): h.lock(a * .80, 1.10, L, w * 1.15, dth=a * .10 + dt, k0=.985, k1=k, seg=16, taper=1.8, wide=.5, side=-np.sign(a) * .2, tip=.004)
    for a, L, w, dt in ((-.86, .168, .014, -.34), (-.38, .150, .012, .20), (.02, .168, .012, -.20), (.22, .150, .013, .26), (.44, .158, .012, -.22), (.88, .166, .015, .34)): h.lock(a * .80, 1.16, L, w, dth=dt, k0=1.0, k1=1.07, seg=16, taper=1.5, tip=.008)
    h.color = col(1.345, 1.545)
    # 呆毛
    t = np.linspace(0, 1, 24); kp = np.array([(.004, 1.548, .040), (-.004, 1.585, .066), (-.030, 1.617, .082), (-.068, 1.622, .090), (-.100, 1.598, .094), (-.112, 1.566, .100), (-.100, 1.545, .108)]); from scipy.interpolate import CubicSpline; pa = CubicSpline(np.linspace(0, 1, 7), kp)(t); ab = b.chain('ahoge', 'J_Bip_C_Head', [pa[0], pa[8], pa[16]]); G, B, N = ribbon(pa, .012 * np.maximum(np.sin(np.clip(t * .93 + .07, 0, 1) * 3.1416), 0) ** .6 + .001, (0, .3, 1), .001, 4, .25)
    for f in (0, 1): q = grid(G - (N[:, None] * .003 if f else 0)); q.normals(); q = q.flip() if f else q; q.T = np.stack([q.T[:, 0] * 0 + .1 + .1 * np.tile(np.linspace(0, 1, 5), 24), np.repeat(t, 5) * .35 + .02], 1); q.D = b.one('J_Bip_C_Head', len(q.P)); q.D[:] = 0; x = np.clip(np.repeat(t, 5) * 3, 0, 2.99); ii = np.array([b.idx['J_Bip_C_Head']] + ab); q.D[np.arange(120), ii[x.astype(int)]] = 1 - x % 1; q.D[np.arange(120), ii[x.astype(int) + 1]] = x % 1; h.ms.append(q)
    # 低双马尾：细细长长，蓝→粉
    h.color = lambda P, t: .62 + .38 * np.minimum(1, t * 2.5) - .75 * sm(.45, 1, t)
    for sg in (1, -1):
        pts = [np.array([sg * (.098 + .030 * q + .012 * np.sin(q * 5)), 1.40 - .46 * q, -.055 - .015 * q]) for q in np.linspace(0, 1, 5)]; tb = b.chain('tail' + ('L' if sg > 0 else 'R'), 'J_Bip_C_Head', pts)
        for k in range(5):
            tt = np.linspace(0, 1, 20); ph = k * 1.3; e = np.array([sg * 1., 0, .25]); pa = np.stack([sg * (.098 + .030 * tt + .012 * np.sin(tt * 5)), 1.405 - (.44 + .04 * (k % 3)) * tt, -.055 - .015 * tt], 1) + np.stack([np.cos(ph) * .010 * np.sin(tt * 3.1) + .005 * np.sin(tt * 8 + ph), 0 * tt, np.sin(ph) * .014 * np.sin(tt * 3.1)], 1); w = (.034 - .003 * k) * np.minimum(.3 + 1.4 * tt, 1) * np.maximum(1 - tt ** 2.4, 0) ** .8 + .0008; G, B, N = ribbon(pa, w, [np.cos(ph) * sg, 0, np.sin(ph) + .3], .0, 4, .2)
            for f in (0, 1):
                q = grid(G - (N[:, None] * .002 if f else 0)); q.normals(); q = q.flip() if f else q; u0 = h.r.rand() * .7; q.T = np.stack([(u0 + np.tile(np.linspace(0, 1, 5), 20) * .12) * .5, np.clip(np.repeat(h.color(None, tt), 5), .01, .99)], 1); D = np.zeros((100, b.MAXB)); x = np.clip(np.repeat(tt, 5) * 4, 0, 3.99); i = x.astype(int); D[np.arange(100), np.array(tb)[i]] = 1 - x % 1; D[np.arange(100), np.array(tb)[i + 1]] += x % 1; q.D = D; h.ms.append(q)
    # ---- 贝雷帽 + 水母伞边 + 星星挂坠 ----
    hd = 'J_Bip_C_Head'; ct = np.array([0, 1.545, -.055]); tl = -.42; rotx = lambda P, q: np.stack([P[:, 0], P[:, 1] * np.cos(q) - P[:, 2] * np.sin(q), P[:, 1] * np.sin(q) + P[:, 2] * np.cos(q)], 1)
    prof = np.array([(0, .058), (.045, .056), (.085, .047), (.113, .030), (.124, .008), (.118, -.012), (.103, -.024), (.094, -.026)]); a = np.linspace(0, 6.28319, 49); q = np.linspace(0, 1, 22); pr = np.stack([np.interp(q, np.linspace(0, 1, len(prof)), prof[:, i]) for i in (0, 1)], 1); pr[1:-1] = (pr[:-2] + pr[1:-1] * 2 + pr[2:]) / 4; G = np.stack([np.outer(np.sin(a), pr[:, 0]), np.tile(pr[:, 1], (49, 1)) + .0008 * np.sin(a * 5)[:, None] * np.sin(q * 3.14)[None], np.outer(np.cos(a), pr[:, 0])], -1); m = grid(G); m.P = rotx(m.P, tl) + ct; m = outward(m, ct); s.add(m, A.cell(512, 256, lambda u, v: over(shade(ramp(v, [(0, '#d3e6fa'), (.5, '#a3c8ec'), (.85, '#7ea9dc'), (1, '#5f8bc8')]), 1 - .04 * (np.abs(np.sin(u * 25.1)) < .06) * (v < .75)), '#5d86c4', line(v - .93, .05, .02) * .8)), b.one(hd, len(m.P))); o = sphere((0, .062, 0), .008); o.P = rotx(o.P, tl) + ct; s.add(o, pearl, b.one(hd, len(o.P)))
    a = np.linspace(0, 6.28319, 145); q = np.linspace(0, 1, 14); rr = .175 * np.sin(q * 1.72) ** .95; yy = .112 * np.cos(q * 1.95) - .012; sc = .006 * np.sin(a * 12)[:, None] * (q[None] ** 4); G = np.stack([np.sin(a)[:, None] * (rr[None] + sc), np.tile(yy, (145, 1)) + sc * 1.5, np.cos(a)[:, None] * (rr[None] + sc)], -1); m = grid(G); m.P = rotx(m.P, tl) + ct + [0, -.004, .004]; m = outward(m, ct); m.D = b.one(hd, len(m.P)); m.T = np.stack([m.T[:, 0], m.T[:, 1] * .5], 1); lace.T = np.stack([lace.T[:, 0], .5 + lace.T[:, 1] * .5], 1); sheer.append(m)
    def shimg():
        S = 512; v, u = np.mgrid[0:S, 0:S]; u = (u + .5) / S; v = (v + .5) / S; d = np.clip(v * 2, 0, 1); c = ramp(d, [(0, '#e8f4ff'), (.6, '#d9d8fa'), (1, '#f6cfe6')]); al = .05 + .16 * d ** 3 + .5 * line(d - .985, .03, .01) + .22 * np.clip(1 - np.abs(np.sin(u * 6.283 * 6)) / .05, 0, 1) * sm(.1, .6, d); e = np.clip(v * 2 - 1, 0, 1); c2 = np.ones((S, S, 3)) * [250, 246, 255]; a2 = .62 - .1 * e + .3 * line(e - .9, .08, .03) - .3 * (np.hypot(((u * 60) % 1) - .5, (e - .55) * 3) < .3); lo = v >= .5; return Image.fromarray(np.dstack([np.where(lo[..., None], c2, c), np.where(lo, a2, al) * 255]).clip(0, 255).astype(np.uint8), 'RGBA')
    for sg in (1, -1):
        p0 = np.array([sg * .135, 1.462, -.02]); cb_ = b.chain('charm' + ('L' if sg > 0 else 'R'), hd, [p0 + [0, .055, -.02], p0 + [0, -.02, 0], p0 + [0, -.075, 0]]); z = 0
        for dy, kind in ((.03, 'p'), (.012, 's'), (-.012, 'p'), (-.030, 's'), (-.052, 'p'), (-.078, 'c')):
            at = p0 + [0, dy, 0]; o = sphere(at, .0032, 6, 4) if kind == 'p' else slab(poly_star(.0125), .005, at) if kind == 's' else slab(poly_clover(.0155), .0055, at); s.add(o, {'p': pearl, 's': gold, 'c': navy}[kind], b.one(b.bones[cb_[0 if dy > 0 else 1 if dy > -.05 else 2]], len(o.P)))
            if kind == 'c': o = slab(poly_clover(.0185), .003, at); s.add(o, gold, b.one(b.bones[cb_[2]], len(o.P)))
        G, _, _ = ribbon(np.linspace(p0 + [0, .06, -.02], p0 + [0, -.075, 0], 8), np.full(8, .0014), (0, 0, 1), seg=1); m = grid(G); m.normals(); s.add(m, navy, b.one(b.bones[cb_[1]], len(m.P)))
    hm = h.mesh(); s.save(dst, [('Hair', hm, 'HAIR_front', hairtex([(0, '#f3a8c8'), (.35, '#f7b6d2'), (.58, '#e3bfe2'), (.78, '#b7cff0'), (1, '#a3dcf2')]), None, None), ('Sheer', join(sheer), '薄纱透', shimg(), 'blend', None)])
_sky2 = {}
def sky2(A):
    if id(A) not in _sky2: _sky2[id(A)] = A.cell(48, 256, lambda u, v: ramp(v, [(0, '#a8d4f2'), (.55, '#d3ecfb'), (1, '#f8cde0')]))
    return _sky2[id(A)]
if __name__ == '__main__':
    d = sys.argv[2] if len(sys.argv) > 2 else '/tmp'; import people2; {**globals(), **vars(people2)}[sys.argv[1]](os.path.join(d, 'alt_' + sys.argv[1] + '.glb'))
