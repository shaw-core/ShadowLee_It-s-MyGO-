"""间章的道具库。每个函数返回一个 Group：原点在地面中心，正面朝 +z。"""
from kit import *
import numpy as np
WOOD, OAK, WALNUT, WHITE, CREAM, INK, STEEL, GOLD = 0xd9a066, 0xe8bf86, 0x7a4a30, 0xf6f4ee, 0xfff0d6, 0x2c2a34, 0xc8ccd2, 0xe8b850
G = Group

def decal(n, w=None, h=None, glow=0, z=.004, **k):
    """图集里的一张图；给了宽或高其中一个，另一个按比例算"""
    r = rect(n); asp = r[4] / r[5]
    if w is None: w = h * asp
    if h is None: h = w / asp
    return G().add(quad(w, h, r[:4]), 'decal_e' if glow else 'decal', at=(0, 0, z), col=False, em=glow or 1, dens=.8)
def frame(n, w, fr=0x8a5a3a, t=.03, d=.025):
    r = rect(n); h = w * r[5] / r[4]; g = G(); g.b(w + t * 2, h + t * 2, d, 'wood', fr, 0, -h / 2 - t, 0, r=.006, col=False); g.add(decal(n, w), None, at=(0, 0, d / 2)); return g
def poster(n, w=.5): g = G(); g.add(decal(n, w), None); return g

# ---------- 软装 ----------
def cushion(c=0xf2a24a, w=.42, h=.42, mat='fabric'): return G().add(box(w, .1, h, .045, 3, .07, col=False), mat, c)
def sofa(w=2.1, c=0x2f7f96, legs=WALNUT, chaise=False):
    g = G(); d = .92; n = 2 if w < 1.9 else 3; iw = w - .34
    g.b(w, .2, d, 'fabric', shade(c, .86), 0, .12, 0, r=.05, s=2)
    for s in (-1, 1): g.b(.2, .52, d, 'fabric', c, s * (w / 2 - .1), .12, 0, r=.07, s=3); [g.c(.022, .13, 'wood', legs, s * (w / 2 - .12), 0, z, r2=.03, seg=8, col=False) for z in (-d / 2 + .1, d / 2 - .1)]
    for i in range(n):
        x = -iw / 2 + iw / n * (i + .5); g.add(box(iw / n - .012, .19, .68, .055, 3, .035, col=False), 'fabric', c, (x, .4, .1)); g.add(box(iw / n - .02, .46, .22, .08, 3, col=False), 'fabric', shade(c, 1.06), (x, .66, -.27), rx=-12)
    g.b(iw + .1, .62, .16, 'fabric', shade(c, .92), 0, .2, -d / 2 + .08, r=.06, s=3); return g
def pouf(c=0xf0c04a, r=.3, h=.36): return G().add(lathe([(0, 0), (r * .86, .01), (r, .08), (r * 1.04, h * .5), (r, h - .08), (r * .8, h - .015), (0, h)], 24), 'fabric', c)
def rug(w, d, c=0xf3e2c4, c2=0x4f8fc0, round_=False, rings=3):
    g = G()
    if round_:
        R = w / 2; [g.add(lathe([(R * (1 - k / rings), .012 + k * .0015), (R * (1 - (k + 1) / rings) if k < rings - 1 else 0, .012 + k * .0015)], 48, col=False), 'plush', [c, c2][k % 2]) for k in range(rings)]; g.add(lathe([(R, 0), (R, .012)], 48, col=False), 'plush', c)
    else:
        g.b(w, .014, d, 'plush', c, 0, 0, 0, col=False); g.b(w - .24, .003, d - .24, 'plush', c2, 0, .014, 0, col=False); g.b(w - .36, .003, d - .36, 'plush', c, 0, .016, 0, col=False)
        for k in range(5): g.add(prism([(-.14, 0), (0, -.1), (.14, 0), (0, .1)], .003, col=False), 'plush', [c2, 0xf08a5a][k % 2], ((k - 2) * w * .17, .021, 0), rx=-90, sc=min(1.3, w * .5))
    return g
def curtain(w, h, c=0x9fc4e6, folds=None, amp=.045, tie=False):
    folds = folds or max(3, int(w * 7))
    def fn(u, v):
        k = 1 - (np.exp(-((v - .42) / .16) ** 2) * .55 if tie else 0); return ((u - .5) * w * k, v * h, np.sin(u * folds * 2 * math.pi) * amp * (.75 + .35 * (1 - v)) + np.sin(u * 5 + v * 2) * .012)
    return G().add(grid(fn, folds * 8, 8 if tie else 3, w * 1.4, h, two=True), 'fabric', c, dens=.6)
def bed(w=1.5, d=2.05, c=0x86b8e8, c2=0xfdf6ea, fr=WOOD):
    g = G(); g.b(w + .12, .24, d + .08, 'wood', fr, 0, .08, 0, r=.03); g.b(w + .16, .92, .08, 'wood', fr, 0, 0, -d / 2 - .04, r=.035, s=2); [g.b(w * .29, .5, .03, 'fabric', shade(c, .9), (i - 1) * w * .32, .36, -d / 2 + .02, r=.03, col=False) for i in range(3)]
    g.b(w, .2, d, 'fabric', c2, 0, .3, 0, r=.06, s=3)
    def duv(u, v): x = (u - .5) * (w + .16); e = np.clip((np.abs(x) - w / 2 + .06) / .14, 0, 1); z = -d / 2 + .62 + v * (d - .54); e2 = np.clip((z - d / 2 + .03) / .11, 0, 1); return (x, .578 - .22 * e ** 2 - .18 * e2 ** 2 + .022 * np.sin(x * 9 + z * 5) + .018 * np.sin(z * 11 - x * 4), z)
    g.add(grid(duv, 26, 26, w, d, two=True), 'fabric', c, dens=.8); g.b(w + .1, .05, .3, 'fabric', c2, 0, .55, -d / 2 + .72, r=.022, s=2, col=False)
    [g.add(box(w * .43, .13, .42, .055, 3, .05, col=False), 'fabric', c2, (s * w * .24, .58, -d / 2 + .3), rx=-14) for s in (-1, 1)]; return g
# ---------- Kimo 熊 ----------
_KP = np.array([(0, 0), (.4, 0), (.68, .03), (.875, .17), (.985, .42), (1, .7), (.945, .95), (.81, 1.17), (.56, 1.4), (.28, 1.54), (0, 1.58)], float)
def _kcurve(n=4):
    Q = np.vstack([_KP[:1] * [-1, 1], _KP, _KP[-1:]]); o = []
    for i in range(1, len(Q) - 2):
        t = np.linspace(0, 1, n, endpoint=False)[:, None]; a, b, c, d = Q[i - 1:i + 3]; o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    o = np.vstack(o + [_KP[-1:]]); o[:, 0] = np.maximum(o[:, 0], 0); return o
_KB = _kcurve(); _KM = int(np.argmax(_KB[:, 1] > .02)); KDZ = .92
def _kr(y): return np.interp(y, _KB[_KM:, 1], _KB[_KM:, 0])
def _kpt(q, y, off=0.0): r = _kr(y) + off; return np.sin(q) * r, y + off * .35 * (np.asarray(y) - .6), np.cos(q) * r * KDZ
def _kpatch(x, y, rx, ry, rot=0, h=.03, na=26, nb=5, shape=None):
    """贴在身体表面的一小块鼓鼓的绒布（眼圈、腮红、星星）：x y 是正面看过去的位置"""
    q0 = math.asin(min(.98, x / float(_kr(y)))); c, s = math.cos(math.radians(rot)), math.sin(math.radians(rot))
    def f(u, v):
        a = -u * 6.2832; k = v * (shape(a) if shape else 1); X = np.cos(a) * rx * k; Y = np.sin(a) * ry * k; dx, dy = X * c - Y * s, X * s + Y * c; return _kpt(q0 + dx / float(_kr(y)), y + dy, h * (1 - v ** 5 * 1.25))
    return grid(f, na, nb, .3, .2)
def _kstar(a): k = ((a - math.pi / 2) / (math.pi * .4)) % 1; return .56 + .44 * np.abs(k * 2 - 1) ** 1.25
def kimo(r=.42, body=0xfdfbf6, dark=0x4b4854, lod=1.0):
    """Kimo 熊：矮胖的馒头身子，斜斜的大眼圈里一条短眼睛，ω 嘴，脸边一颗蓝星星，没有手脚。r = 半个身子宽，高约 1.6 r，脸朝 +z"""
    g = G(); A = lambda *a, **k: g.add(*a, col=False, **k); n = len(_KB); L = lambda v: max(6, int(round(v * lod)))
    def f(u, v): i = np.clip(v, 0, 1) * (n - 1); R = np.interp(i, np.arange(n), _KB[:, 0]); y = np.interp(i, np.arange(n), _KB[:, 1]); q = u * 6.2832; return np.sin(q) * R, y, np.cos(q) * R * KDZ
    A(grid(f, L(40), L(n - 1), 2.4, .9), 'plush', body)
    for s in (-1, 1):
        A(sphere(.285, L(18), L(12)), 'plush', dark, (s * .74, 1.33, -.12), rz=-s * 20, sc=(1, 1, .62)); A(_kpatch(s * .385, 1.115, .285, .222, s * -20, .028, L(26)), 'plush', dark)
        e = [(s * (.345 + t * .1), 1.095 + t * .006 - t * t * .012) for t in np.linspace(-1, 1, 6)]; A(tube([_kpt(math.asin(x / float(_kr(y))), y, .05) for x, y in e], .043, L(9), taper=[.75, 1, 1, 1, 1, .75]), 'plain', 0x0e0c13, a=1.5)
        A(sphere(.017, 8, 6), 'plain', 0xffffff, _kpt(math.asin(s * .3 / .84), 1.118, .078), a=.6)
        m = [(s * x, y) for x, y in ((0, .985), (.035, .94), (.1, .922), (.165, .945), (.185, .98))]; A(tube(bez(*[_kpt(math.asin(x / .92), y, .022) for x, y in (m[0], (m[1][0], m[1][1] - .03), (m[3][0], m[3][1] - .035), m[4])], n=L(9)), .024, L(7)), 'plain', 0x0e0c13, a=1.5)
        A(_kpatch(s * .5, .845, .1, .056, 0, .012, L(18), 3), 'plush', 0xffb2bf)
    A(_kpatch(.735, .87, .15, .15, -10, .04, L(40), 4, _kstar), 'plush', 0x54b4f4)
    return G().add(g, None, sc=r)
def plush_panda(s=1.0, *_):
    """Kimo 熊的小玩偶"""
    return kimo(.25 * s, lod=.72)
def stone_panda(s=1.0, scarf=0xe03a34, body=0xfaf7f0, dark=0x2a2830):
    """神社门口坐着的石头熊猫"""
    g = G(); A = lambda *a, **k: g.add(*a, col=False, **k)
    A(sphere(.17, 20, 12, 1.05), 'plush', body, (0, .17, 0)); A(sphere(.16, 22, 14, .9), 'plush', body, (0, .43, .02))
    for x in (-1, 1): A(sphere(.058, 12, 8), 'plush', dark, (x * .115, .555, .0)); A(sphere(.07, 12, 8, 1.5), 'plush', dark, (x * .165, .24, .05), rz=x * 28); A(sphere(.075, 12, 8, .9), 'plush', dark, (x * .1, .06, .13)); A(sphere(.042, 12, 8, 1.25), 'plush', dark, (x * .066, .44, .143), rz=x * 24); A(sphere(.013, 8, 6), 'plain', 0xffffff, (x * .06, .455, .182), a=.4)
    A(sphere(.018, 8, 6, .7), 'plain', dark, (0, .4, .178), a=.4); A(sphere(.05, 10, 7, .7), 'plush', body, (0, .388, .135)); st = [(math.cos(-math.pi / 2 + i * math.pi / 5) * (.026 if i % 2 == 0 else .012), -math.sin(-math.pi / 2 + i * math.pi / 5) * (.026 if i % 2 == 0 else .012)) for i in range(10)]
    A(prism(st, .008, col=False), 'plain', 0x3f8cf0, (-.105, .4, .128), ry=-38); A(torus(.115, .028, 20, 8), 'fabric', scarf, (0, .315, .02)); A(box(.06, .15, .022, .01, 2), 'fabric', scarf, (.07, .235, .14), rz=14, rx=-10); return G().add(g, None, sc=s)
def duck(s=1.0): g = G(); g.add(sphere(.07, 16, 10, .8), 'plain', 0xffcf2e, (0, .055, 0), a=.5, col=False); g.add(sphere(.045, 14, 9), 'plain', 0xffcf2e, (0, .13, .03), a=.5, col=False); g.add(sphere(.022, 10, 6, .45), 'plain', 0xff8a2a, (0, .124, .075), a=.5, col=False); [g.add(sphere(.007, 6, 5), 'plain', INK, (x * .02, .143, .067), a=.3, col=False) for x in (-1, 1)]; return G().add(g, None, sc=s)

# ---------- 桌椅柜 ----------
def table(w, d, h=.72, c=WOOD, top=.035, leg=.045, r=.02, mat='wood', inset=.07):
    g = G(); g.b(w, top, d, mat, c, 0, h - top, 0, r=min(r, top * .45), s=2); g.b(w - inset * 2, .07, d - inset * 2, 'wood', shade(c, .9), 0, h - top - .07, 0)
    [g.add(cyl(leg * .6, h - top, 10, leg), 'wood', c, (x * (w / 2 - inset), 0, z * (d / 2 - inset))) for x in (-1, 1) for z in (-1, 1)]; return g
def round_table(r=.55, h=.42, c=WOOD, leg=WALNUT):
    g = G(); g.add(lathe([(0, h - .04), (r - .03, h - .04), (r, h - .02), (r - .008, h - .004), (r - .02, h), (0, h)], 40), 'wood', c); [g.add(tube([(.25 * math.cos(a) * r / .5, h - .04, .25 * math.sin(a) * r / .5), (.4 * math.cos(a) * r / .5, 0, .4 * math.sin(a) * r / .5)], .02, 8), 'wood', leg, col=False) for a in (.5, 2.6, 4.7)]; return g
def chair(c=WOOD, seat=0xf2b45a, h=.45):
    g = G(); g.b(.42, .035, .42, 'wood', c, 0, h - .05, 0, r=.014, s=2); g.add(box(.39, .05, .39, .022, 2, .015, col=False), 'fabric', seat, (0, h, 0))
    for x in (-1, 1): g.add(tube([(x * .17, h - .03, .17), (x * .19, 0, .2)], .016, 8), 'wood', c, col=False); g.add(tube(bez((x * .19, 0, -.21), (x * .17, h, -.17), (x * .17, h + .42, -.24), n=8), .016, 8), 'wood', c, col=False)
    def back(u, v): x = (u - .5) * .42; return (x, h + .24 + v * .17, -.225 - v * .035 - .06 * (1 - (2 * u - 1) ** 2))
    g.add(grid(back, 10, 2, .42, .17, two=True), 'wood', c, col=False); return g
def stool(c=OAK, h=.45, r=.16, top='wood', tc=None): g = G(); g.add(cyl(r, .04, 20, bev=.012), top, tc or c, (0, h - .04, 0)); [g.add(tube([(r * .6 * math.cos(a), h - .04, r * .6 * math.sin(a)), (r * math.cos(a), 0, r * math.sin(a))], .013, 7), 'wood', c, col=False) for a in (.78, 2.36, 3.93, 5.5)]; g.add(torus(r * .85, .008, 20, 6), 'metal', STEEL, (0, .16, 0), col=False); return g
def cabinet(w, h, d, c=WHITE, doors=2, drawers=0, top=None, knob=GOLD, kick=.07, mat='wood'):
    g = G(); g.b(w - .02, kick, d - .06, 'plain', INK, 0, 0, -.02); g.b(w, h - kick, d - .02, mat, shade(c, .92), 0, kick, -.01, r=.006); gap = .006; n = doors or 1; y0 = kick + .012; H = h - kick - .024
    if drawers:
        for i in range(drawers): hh = H / drawers; g.b(w - .024, hh - gap, .022, mat, c, 0, y0 + i * hh, d / 2 - .012, r=.006, col=False); g.add(tube([(-.06, 0, 0), (.06, 0, 0)], .007, 6), 'metal', knob, (0, y0 + (i + .62) * hh, d / 2 + .02), col=False)
    else:
        for i in range(n): ww = (w - .024) / n; x = -w / 2 + .012 + ww * (i + .5); g.b(ww - gap, H, .022, mat, c, x, y0, d / 2 - .012, r=.006, col=False); g.b(ww - .12, H - .12, .006, mat, shade(c, .96), x, y0 + .06, d / 2 + .0, col=False); g.add(sphere(.014, 10, 6), 'metal', knob, (x + (ww / 2 - .035) * (1 if i % 2 == 0 and n > 1 else -1), y0 + H * (.62 if h < 1.2 else .5), d / 2 + .015), col=False)
    if top: g.b(w + .02, .03, d + .02, *top, 0, h, 0, r=.01)
    return g
def books(w, h=.24, d=.16, n='books'):
    r = rect(n); k = min(1, w / (h * r[4] / r[5])); u = rnd(0, 1 - k) * (r[2] - r[0]); g = G(); uv = (r[0] + u, r[1], r[0] + u + (r[2] - r[0]) * k, r[3]); g.b(w, h * .9, d, 'paper', 0xf0e6d4, 0, 0, -.004, col=False, skip='z+y-'); g.add(quad(w, h, uv), 'decal', at=(0, h / 2, d / 2), col=False); return g
def shelf(w, h, d, n, c=WOOD, back=True, fill=None, t=.025):
    """书架；fill(i, y, 内宽) 往每层摆东西"""
    g = G(); [g.b(t, h, d, 'wood', c, s * (w / 2 - t / 2), 0, 0, r=.004) for s in (-1, 1)]; back and g.b(w - t * 2, h, .012, 'wood', shade(c, .85), 0, 0, -d / 2 + .006)
    for i in range(n + 1): y = i * (h - t) / n; g.b(w - t * 2, t, d - .01, 'wood', c, 0, y, 0, r=.004); fill and i < n and fill(g, i, y + t, w - t * 2)
    return g
def small_stuff(g, y, x0, x1, z=0, hmax=.25, plants=True):
    """在一条台面上随手摆些小东西"""
    x = x0 + .05
    while x < x1 - .06:
        k = int(rnd(0, 7.99)); w = .1
        if k == 0: w = rnd(.12, .26); w = min(w, x1 - x); g.add(books(w, min(hmax, rnd(.18, .24)), .14), None, at=(x + w / 2, y, z), col=False)
        elif k == 1: g.add(cyl(.035, .09, 14, .04), 'plain', pick([0xf4f0e8, 0x5aa0d8, 0xf08a6a]), (x + .04, y, z), a=.5, col=False)
        elif k == 2: g.add(plush_panda(.3 + rnd(0, .1)), None, at=(x + .07, y, z), ry=rnd(-25, 25), col=False); w = .14
        elif k == 3 and plants: g.add(plant_pot(.055, .08, leaves=7, L=.13), None, at=(x + .06, y, z), col=False); w = .14
        elif k == 4: g.b(.09, .11, .07, 'paper', pick([0xf7c65a, 0x6ab0e8, 0xf08aa0, 0x8ad0a0]), x + .05, y, z, r=.004, ry=rnd(-20, 20), col=False)
        elif k == 5: g.add(frame('photo_1', .1, 0xffffff, .008, .012), None, at=(x + .06, y + .05, z), rx=-10, col=False); w = .13
        elif k == 6: g.add(lathe([(0, 0), (.03, 0), (.042, .05), (.018, .1), (.024, .13)], 16, col=False), 'plain', pick([0x3a7ab8, 0xe8b84a, 0xd86a5a, 0xf0ece2]), (x + .04, y, z), a=.4, col=False); w = .09
        else: g.c(.03, .1, 'plain', pick([0xffe0a8, 0xffffff]), x + .04, y, z, a=.6, col=False); g.c(.031, .02, 'metal', GOLD, x + .04, y + .1, z, col=False); w = .08
        x += w + rnd(.02, .12)

# ---------- 植物 ----------
def leaf_blade(L, w, bend=.6, fold=.15):
    def fn(u, v): s = np.sin(np.pi * np.clip(v, 0, 1) ** .75) * w; x = (u - .5) * 2 * s; a = bend * v; return (x, L * v * np.cos(a) + np.abs(x) * fold, L * v * np.sin(a))
    return grid(fn, 2, 6, w * 2, L, two=True)
def plant_pot(r=.12, h=.16, leaves=9, L=.34, w=None, c=0x3f9a50, pot=0xf2ede2, bend=.9, mat='plain'):
    g = G(); g.add(lathe([(0, 0), (r * .72, 0), (r * .98, h * .9), (r * 1.04, h * .9), (r * 1.04, h), (r * .9, h), (r * .88, h * .86), (0, h * .86)], 20), mat, pot, a=.7); g.add(disc(r * .88, 16), 'dirt', 0x8a6a50, (0, h * .87, 0), col=False) if r > .08 else None
    for i in range(leaves): t = rnd(.65, 1); a = i * 137.5 + rnd(-15, 15); g.add(leaf_blade(L * t, (w or L * .13) * t, bend * rnd(.6, 1.5)), 'plain', vary(c, .16), (0, h * .85, 0), ry=a, rx=rnd(6, 34), a=1.1, col=False, tag='nolm' if L < .16 else None, dens=.6)
    return g
def monstera(s=1.0, pot=0xf2ede2):
    g = G(); g.add(plant_pot(.17, .3, 0, pot=pot), None)
    out = [(math.cos(t) * .5 * (1 - .0) * (1 + .15 * math.cos(9 * t)) * (1 if abs(t) < 2.6 else .75), math.sin(t) * .42 * (1 + .22 * math.cos(9 * t))) for t in np.linspace(-math.pi, math.pi, 41)[:-1]]
    for i in range(11):
        a = i * 137.5 + rnd(-12, 12); R, H = rnd(.12, .42), rnd(.45, 1.1) * s; ca, sa = math.cos(a * D2R), math.sin(a * D2R); g.add(tube(bez((0, .26, 0), (ca * R * .2, H * .8, sa * R * .2), (ca * R, H, sa * R), n=6), .007, 6), 'plain', 0x5a9a50, col=False, dens=.4)
        g.add(prism(out, .004, col=False), 'plain', vary(0x2f8a4a, .15), (ca * (R + .1), H, sa * (R + .1)), ry=-a, rx=-90 + rnd(8, 30), sc=.36 * rnd(.8, 1.15) * s, a=.7, col=False, dens=.8)
    return g
def tree_crown(cx, cy, cz, r, n=120, c=0x6fae4a, size=.62, squash=.8, seed_=None):
    """树冠：一团朝外的叶片卡。法线取球面方向（运行时靠它得到柔和的体积感）"""
    P, N, T, F = [], [], [], []; b = [(rnd(-.45, .45) * r, rnd(-.25, .45) * r * squash, rnd(-.45, .45) * r, rnd(.5, .75) * r) for _ in range(6)] + [(0, 0, 0, r * .85)]
    for i in range(n):
        bx, by, bz, br = b[i % len(b)]; d = np.array([rnd(-1, 1), rnd(-.75, 1), rnd(-1, 1)]); d /= np.linalg.norm(d); p = np.array([bx, by, bz]) + d * br * np.array([1, squash, 1]) * rnd(.72, 1.0); n2 = p / np.array([1, squash, 1]); n2 = n2 / max(np.linalg.norm(n2), 1e-6) * .75 + np.array([0, .3, 0]); n2 /= np.linalg.norm(n2)
        q = d * .75 + np.array([rnd(-.6, .6), rnd(-.4, .6), rnd(-.6, .6)]); q /= np.linalg.norm(q); up = np.array([0, 1., 0]); u = np.cross(up, q); u /= max(np.linalg.norm(u), 1e-6); v = np.cross(q, u); an = rnd(-.7, .7); u, v = u * math.cos(an) + v * math.sin(an), v * math.cos(an) - u * math.sin(an); s = size * rnd(.75, 1.2) / 2; o = len(P); iu, iv = int(rnd(0, 1.999)), int(rnd(0, 1.999))
        for a, e in ((-1, -1), (1, -1), (1, 1), (-1, 1)): P.append(p + u * a * s + v * e * s + np.array([cx, cy, cz])); N.append(n2); T.append(((iu + (a + 1) / 2) / 2, (iv + (1 - e) / 2) / 2))
        F += [[o, o + 1, o + 2], [o, o + 2, o + 3]]
    P = np.array(P); T = np.array(T); g = Geo(P, N, T, T, np.zeros(len(P)), F, None, True); lo = cy - r * squash
    def tint(q): t = np.clip((q[:, 1] - lo) / (2 * r * squash), 0, 1)[:, None]; k = (np.sin(q[:, 0] * 7.1 + q[:, 2] * 5.3 + q[:, 1] * 3.1) * .5 + .5)[:, None]; return lin(shade(c, .62)) * (1 - t) + lin(c) * t + (lin(shade(c, 1.25)) - lin(c)) * k * t * .6
    return g, tint
def tree(h=4.2, r=1.5, c=0x6fae4a, trunk=0x8a6a50, n=130, size=.7, lean=0, squash=.8):
    g = G(); hh = h - r * squash; p = bez((0, 0, 0), (lean * .3, hh * .5, .05), (lean, hh, 0), n=8); g.add(tube(p, .13 * r / 1.4, 9, taper=np.linspace(1.25, .6, 9)), 'bark', trunk, col=False)
    for i in range(5): a = i * 72 + rnd(-20, 20); y = hh * rnd(.62, .95); e = (lean + math.cos(a * D2R) * r * .6, hh + rnd(0, .4) * r, math.sin(a * D2R) * r * .6); g.add(tube(bez((lean * .7, y, 0), ((lean + e[0]) / 2, y + .3, e[2] / 2), e, n=5), .05 * r / 1.4, 6, taper=np.linspace(1, .4, 6)), 'bark', trunk, col=False)
    cr, tn = tree_crown(lean, h - r * squash, 0, r, n, c, size, squash); g.add(cr, 'leaf', tn, a=lambda q: np.clip((q[:, 1] - 1) / max(h - 1, .1), 0, 1) * .5 + .3, col=False); return g
def hedge(w, h=.8, d=.5, c=0x5a9a48):
    g = G(); g.b(w - .1, h - .1, d - .12, 'grass', shade(c, .55), 0, 0, 0, r=.05); P, N, T, F = [], [], [], []
    for i in range(int((w * h * 2 + w * d + d * h * 2) * 26)):
        f = int(rnd(0, 5.99)); q = np.array([rnd(-w / 2, w / 2), rnd(.05, h), d / 2]) if f < 2 else np.array([rnd(-w / 2, w / 2), rnd(.05, h), -d / 2]) if f < 3 else np.array([pick([-1, 1]) * w / 2, rnd(.05, h), rnd(-d / 2, d / 2)]) if f < 4 else np.array([rnd(-w / 2, w / 2), h, rnd(-d / 2, d / 2)])
        n = np.array([0, .3, 1.]) if f < 2 else np.array([0, .3, -1.]) if f < 3 else np.array([np.sign(q[0]), .3, 0]) if f < 4 else np.array([0, 1., 0]); n = n + [rnd(-.5, .5), rnd(-.3, .5), rnd(-.5, .5)]; n /= np.linalg.norm(n); u = np.cross([0.1, 1., .1], n); u /= np.linalg.norm(u); v = np.cross(n, u); s = rnd(.13, .2); o = len(P); iu, iv = int(rnd(0, 1.999)), int(rnd(0, 1.999))
        for a, e in ((-1, -1), (1, -1), (1, 1), (-1, 1)): P.append(q + u * a * s + v * e * s); N.append(n); T.append(((iu + (a + 1) / 2) / 2, (iv + (1 - e) / 2) / 2))
        F += [[o, o + 1, o + 2], [o, o + 2, o + 3]]
    P = np.array(P); T = np.array(T); g.add(Geo(P, N, T, T, np.zeros(len(P)), F, None, True), 'leaf', lambda q: lin(shade(c, .6)) + (lin(shade(c, 1.15)) - lin(shade(c, .6))) * np.clip(q[:, 1] / h, 0, 1)[:, None], a=.12, col=False); return g

# ---------- 门窗 ----------
def window(w, h, c=WHITE, nx=2, ny=1, d=.09, glass=True, sill=True, t=.045):
    """窗框（中心在原点）"""
    g = G()
    for s in (-1, 1): g.b(t, h, d, 'plain', c, s * (w / 2 - t / 2), -h / 2, 0, r=.006, a=.8); g.b(w, t, d, 'plain', c, 0, s * h / 2 - (t if s > 0 else 0), 0, r=.006, a=.8)
    [g.b(t * .8, h - t, d * .6, 'plain', c, -w / 2 + w / nx * i, -h / 2 + t / 2, 0, r=.005, a=.8) for i in range(1, nx)]; [g.b(w - t, t * .55, d * .4, 'plain', c, 0, -h / 2 + h / ny * i, 0, a=.8) for i in range(1, ny)]
    glass and g.add(quad(w - t, h - t), 'glass', 0xe8f4ff, col=True); 
    if glass: g.parts[-1]['g'].col = cbox(w, h, .03)
    sill and g.b(w + .12, .03, d + .1, 'wood', c, 0, -h / 2 - .03, .04, r=.008, col=False); return g
def door(w=.86, h=2.02, c=WALNUT, glass=False, knob=GOLD, side=1, t=.045):
    m = 'plain' if c in (WHITE, 0xffffff) else 'wood'; g = G(); g.b(w, h, t, m, c, 0, 0, 0, r=.006)
    for zs in (-1, 1):
        if glass: g.b(w * .56, h * .62, .008, 'plain', shade(c, .8), 0, h * .3, zs * t / 2, col=False); g.add(quad(w * .5, h * .58), 'glass', 0xfff0d0, (0, h * .61, zs * (t / 2 + .006)), ry=0 if zs > 0 else 180, col=False)
        else: [g.b(w * .62, hh, .012, m, shade(c, .97) if m == 'plain' else shade(c, 1.07), 0, y, zs * t / 2, r=.004, col=False) for y, hh in ((h * .1, h * .28), (h * .47, h * .42))]
        g.add(cyl(.026, .012, 14), 'metal', knob, (side * w * .4, h * .48, zs * (t / 2)), rx=90 * zs, col=False); g.add(tube(bez((0, 0, 0), (0, 0, zs * .055), (-side * .1, 0, zs * .055), n=5), .009, 8), 'metal', knob, (side * w * .4, h * .48, zs * t / 2), col=False)
    return g
def casing(w, h, c=WHITE, d=.16, t=.07): g = G(); m = 'plain' if c in (WHITE, 0xffffff) else 'wood'; [g.b(t, h + t, d, m, c, s * (w / 2 + t / 2), 0, 0, r=.006) for s in (-1, 1)]; g.b(w, t, d, m, c, 0, h, 0, r=.006); return g

# ---------- 灯 ----------
def pendant(c=0xf2a83a, r=.2, drop=.8, glow=10, em=0xffd8a0):
    """吊灯：原点在天花板"""
    g = G(); g.c(.045, .03, 'plain', c, 0, -.03, 0, col=False); g.add(tube([(0, 0, 0), (0, -drop + r * .8, 0)], .005, 5), 'plain', INK, col=False); g.add(lathe([(r, -drop), (r * .93, -drop + r * .3), (r * .6, -drop + r * .7), (.03, -drop + r * .86), (0, -drop + r * .88)], 28, col=False), 'plain', c, a=.6, col=False); g.add(lathe([(.02, -drop + r * .82), (r * .58, -drop + r * .66), (r * .9, -drop + r * .28), (r * .98, -drop + .001)], 28, col=False), 'plain', 0xfff4e0, col=False)
    g.add(sphere(.045, 14, 8), 'emit', em, (0, -drop + r * .32, 0), em=glow, col=False); return g
def floor_lamp(c=0xfff2dc, glow=2.2, h=1.5): g = G(); g.add(cyl(.14, .025, 24, bev=.008), 'metal', GOLD, col=False); g.add(tube([(0, 0, 0), (0, h, 0)], .011, 8), 'metal', GOLD, col=False); g.add(lathe([(.21, h - .16), (.15, h + .14)], 28, col=False), 'emit', 0xffdcae, em=glow, col=False); g.add(lathe([(.149, h + .14), (.209, h - .16)], 28, col=False), 'emit', 0xffe8c4, em=glow * 1.6, col=False); return g
def table_lamp(c=0x3f7fc0, glow=2.4): g = G(); g.add(lathe([(0, 0), (.06, 0), (.075, .05), (.03, .15), (.012, .2)], 20, col=False), 'plain', c, a=.4, col=False); g.add(lathe([(.12, .18), (.075, .34)], 24, col=False), 'emit', 0xffdcae, em=glow, col=False); return g
def led_strip(L, c=0xff5ab0, em=6): return G().add(box(L, .012, .014, col=False), 'emit', c, em=em, col=False)

# ---------- 电器 ----------
def tv(w=1.3, scr='scr_tv', em=1.5): h = w * .5625; g = G(); g.b(w + .03, h + .03, .035, 'plain', 0x16161c, 0, .07, 0, r=.01, a=.4); g.add(decal(scr, w, h, em), None, at=(0, .085 + h / 2, .018)); g.b(w * .4, .012, .2, 'metal', 0x303038, 0, 0, 0, r=.004); g.b(.05, .08, .03, 'metal', 0x303038, 0, 0, -.01); return g
def fridge(c=0xf2f4f2, c2=None):
    g = G(); w, h, d = .72, 1.82, .66; g.b(w, h - .04, d - .05, 'plain', shade(c, .94), 0, .04, -.025, r=.02, s=2, a=.7); g.b(w - .06, .04, d - .1, 'plain', INK, 0, 0, 0)
    for y, hh in ((.06, .62), (.7, 1.1)): g.b(w - .004, hh, .05, 'plain', c2 or c, 0, y, d / 2 - .025, r=.018, s=3, a=.5, col=False); g.b(.025, hh * .55, .035, 'metal', STEEL, -w / 2 + .07, y + hh * (.36 if y < .5 else .1), d / 2 + .02, r=.01, s=2, col=False)
    for n, x, y, r, w2 in (('photo_1', .1, 1.52, 4, .15), ('calendar', .16, 1.22, -3, .16), ('paw', -.06, 1.3, 8, .06), ('photo_2', -.05, 1.1, -6, .11)): g.add(decal(n, w2), None, at=(x, y, d / 2 + .002), rz=r)
    [g.add(sphere(.012, 8, 5), 'plain', cc, (x, y, d / 2 + .004), col=False) for x, y, cc in ((.1, 1.58, 0xe84a4a), (.16, 1.31, 0x3f8cf0), (-.05, 1.15, 0xffc83a))]; return g
def washer(c=0xf4f6f8): g = G(); g.b(.6, .85, .58, 'plain', c, 0, 0, 0, r=.03, s=2, a=.6); g.add(torus(.18, .022, 32, 8), 'metal', STEEL, (0, .42, .295), rx=90, col=False); g.add(disc(.17, 28), 'plain', 0x20303f, (0, .42, .293), rx=90, a=.15, col=False); g.b(.52, .1, .01, 'plain', 0xd8e2ea, 0, .7, .29, r=.004, col=False); g.add(cyl(.025, .02, 14), 'metal', STEEL, (.18, .75, .295), rx=90, col=False); g.b(.08, .03, .004, 'emit', 0x5ad8ff, -.05, .735, .296, em=2, col=False); return g
def microwave(): g = G(); g.b(.48, .27, .35, 'plain', 0x2a2a32, 0, 0, 0, r=.015, s=2, a=.5); g.b(.32, .2, .006, 'plain', 0x10161c, -.06, .035, .176, a=.15, col=False); g.b(.07, .03, .004, 'emit', 0x7affc0, .17, .2, .177, em=2, col=False); [g.c(.014, .01, 'metal', STEEL, 0, 0, 0, col=False)] ; return g
def ricecooker(c=0xf4f0e8): return G().add(lathe([(0, 0), (.13, 0), (.15, .03), (.15, .15), (.14, .2), (.06, .235), (0, .24)], 24), 'plain', c, a=.5).add(box(.07, .05, .02, .006, col=False), 'plain', INK, (0, .09, .15), a=.3, col=False)
def kettle(c=0xe8584a): g = G(); g.add(lathe([(0, 0), (.09, 0), (.1, .03), (.085, .13), (.04, .17), (0, .175)], 22), 'plain', c, a=.35); g.add(sphere(.014, 10, 6), 'metal', GOLD, (0, .185, 0), col=False); g.add(tube(bez((-.07, .15, 0), (-.06, .29, 0), (.06, .29, 0), (.07, .15, 0)), .008, 7), 'wood', WALNUT, col=False); g.add(tube(bez((.08, .06, 0), (.14, .08, 0), (.15, .15, 0), n=6), .016, 8, taper=np.linspace(1.2, .6, 7)), 'plain', c, a=.35, col=False); return g
def monitor(w=.6, scr='scr_live', em=1.5): h = w * .5625; g = G(); g.b(w + .02, h + .02, .03, 'plain', 0x18181e, 0, .16, 0, r=.008, a=.5); g.add(decal(scr, w, h, em), None, at=(0, .17 + h / 2, .015)); g.b(.05, .2, .03, 'metal', 0x3a3a44, 0, 0, -.03); g.b(.22, .01, .16, 'metal', 0x3a3a44, 0, 0, -.02, r=.004); return g
def keyboard(c=0xf6eef4, rgb=True):
    g = G(); g.b(.4, .02, .14, 'plain', c, 0, 0, 0, r=.006, col=False)
    for j in range(4): [g.b(.0245, .012, .026, 'plain', pick([0xffffff, 0xffffff, 0xffc0dc, 0xa8d8ff]), -.184 + i * .0283, .02, -.047 + j * .031, r=.004, col=False, dens=.3, tag='nolm') for i in range(14)]
    return g

# ---------- 厨房 ----------
def stove(): g = G(); g.b(.6, .012, .5, 'plain', 0x18181c, 0, 0, 0, r=.005, a=.2, col=False); [(g.add(torus(.085, .008, 24, 6), 'metal', 0x50505a, (x, .022, -.03), col=False), g.add(cyl(.035, .012, 16), 'metal', 0x80808a, (x, .01, -.03), col=False), [g.b(.17, .012, .01, 'metal', 0x303038, x, .02, -.03, ry=a, col=False) for a in (45, 135)]) for x in (-.15, .15)]; return g
def pot(r=.11, h=.11, c=0xf2b23a): g = G(); g.add(lathe([(0, 0), (r * .94, 0), (r, .02), (r, h), (r * 1.03, h + .005), (r * .9, h + .02), (.02, h + .04), (0, h + .04)], 26), 'plain', c, a=.35); g.add(sphere(.016, 10, 7), 'metal', GOLD, (0, h + .05, 0), col=False); [g.add(torus(.022, .007, 12, 6), 'plain', c, (s * (r + .012), h * .75, 0), a=.4, col=False) for s in (-1, 1)]; return g
def pan(c=0x2a2a30): g = G(); g.add(lathe([(0, 0), (.1, 0), (.13, .04), (.125, .04), (.097, .006), (0, .006)], 24, col=False), 'metal', c, a=.8, col=False); g.add(tube([(.12, .035, 0), (.3, .06, 0)], .012, 8), 'wood', WALNUT, col=False); return g
def kitchen(w=3.2, c=0x4f86a8, top=0xf4efe6, d=.62, upper=True, h=.86):
    """一字型厨房：下柜 + 台面 + 水槽 + 灶 + 上柜 + 油烟机。朝 +z"""
    g = G(); n = int(round(w / .6)); cw = w / n
    for i in range(n): g.add(cabinet(cw - .002, h - .04, d, c, 1 if i != 2 else 0, 3 if i == 2 else 0), None, at=(-w / 2 + cw * (i + .5), 0, 0))
    sx = -w / 2 + cw * 1.1; zf = .02; T = 'terrazzo'; g.b(sx - .28 + w / 2 + .01, .04, d + .03, T, top, (-w / 2 - .01 + sx - .28) / 2, h - .04, .01, r=.008, a=.6); g.b(w / 2 + .01 - sx - .28, .04, d + .03, T, top, (w / 2 + .01 + sx + .28) / 2, h - .04, .01, r=.008, a=.6); g.b(.56, .04, .1, T, top, sx, h - .04, -d / 2 + .045, a=.6); g.b(.56, .04, .13, T, top, sx, h - .04, d / 2 - .04, a=.6)
    g.b(.56, .012, .42, 'metal', STEEL, sx, h - .2, zf - .01, col=False); [g.b(.012, .17, .42, 'metal', STEEL, sx + s * .275, h - .195, zf - .01, col=False) for s in (-1, 1)]; [g.b(.56, .17, .012, 'metal', STEEL, sx, h - .195, z, col=False) for z in (-d / 2 + .1, d / 2 - .11)]
    g.add(tube(bez((0, 0, 0), (0, .42, 0), (0, .42, .2), (0, .22, .2)), .013, 10), 'metal', STEEL, (sx, h, -d / 2 + .06), col=False); g.add(tube([(0, 0, 0), (.08, .02, 0)], .009, 8), 'metal', STEEL, (sx + .01, h + .05, -d / 2 + .06), col=False); g.c(.03, .15, 'plain', 0xffa63a, sx + .2, h, -d / 2 + .08, r2=.025, a=.4, col=False); g.b(.08, .03, .05, 'fabric', 0xffe04a, sx + .3, h, -d / 2 + .1, r=.01, col=False)
    kx = w / 2 - cw * 1.05; g.add(stove(), None, at=(kx, h, 0)); g.add(pot(), None, at=(kx - .15, h + .03, -.03)); g.add(pan(), None, at=(kx + .15, h + .03, -.03), ry=60)
    mx = (sx + kx) / 2; g.b(.36, .02, .24, 'wood', OAK, mx - .1, h, .06, r=.008, ry=-6, col=False); g.b(.2, .004, .03, 'metal', STEEL, mx - .05, h + .022, .1, ry=20, col=False); [g.add(sphere(.036, 14, 9), 'plain', cc, (mx - .16 + i * .07, h + .055, .02 + i * .03), a=.6, col=False) for i, cc in enumerate((0xff9a2a, 0xe8483a, 0xff9a2a))]
    g.add(kettle(), None, at=(mx + .28, h, -.1), ry=30); [g.add(cyl(.032, .1 + i * .02, 14, bev=.006), 'plain', cc, (mx - .3 + i * .075, h, -d / 2 + .08), a=.5, col=False) for i, cc in enumerate((0xf4f0e8, 0xf0c050, 0x7ab8d8))]
    if upper:
        y = 1.42; uh = .68; ud = .34; uw = w - .72; m = max(1, int(round(uw / .6)))
        for i in range(m): ww = uw / m; g.b(ww - .003, uh, ud, 'wood', shade(CREAM, .96), -w / 2 + ww * (i + .5), y, -d / 2 + ud / 2, r=.005); g.b(ww - .012, uh - .01, .02, 'wood', CREAM, -w / 2 + ww * (i + .5), y + .005, -d / 2 + ud + .008, r=.006, col=False); g.add(tube([(0, 0, 0), (0, .1, 0)], .006, 6), 'metal', GOLD, (-w / 2 + ww * (i + .5) + (ww / 2 - .04) * (1 if i % 2 == 0 else -1), y + .04, -d / 2 + ud + .035), col=False)
        g.b(uw - .1, .012, .03, 'emit', 0xffe2b4, -w / 2 + uw / 2, y - .012, -d / 2 + .22, em=7, col=False); g.add(prism([(-.34, 0), (.34, 0), (.34, .06), (.14, .3), (-.14, .3), (-.34, .06)], .46), 'metal', STEEL, (kx, 1.5, -d / 2 + .23)); g.b(.26, .7, .24, 'metal', STEEL, kx, 1.8, -d / 2 + .12); g.b(.4, .008, .05, 'emit', 0xfff2d8, kx, 1.497, -d / 2 + .3, em=6, col=False)
        g.add(tube([(-.42, 0, 0), (.42, 0, 0)], .008, 8), 'metal', STEEL, (mx, 1.3, -d / 2 + .05), col=False)
        for i in range(5): x = mx - .34 + i * .16; g.add(tube([(0, 0, 0), (0, -.2, 0)], .006, 6), 'wood' if i % 2 else 'metal', WALNUT if i % 2 else STEEL, (x, 1.3, -d / 2 + .065), col=False); g.add(sphere(.035, 12, 7, 1.2), 'metal' if i % 2 == 0 else 'wood', STEEL if i % 2 == 0 else WALNUT, (x, 1.07, -d / 2 + .06), sc=(1, 1, .3), col=False)
    return g

# ---------- 卫浴 ----------
def toilet(c=0xfbfbf8, seat=None):
    g = G(); seat = seat or c; oval = lambda r, y: [(r * math.cos(t), y, r * 1.25 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 28, endpoint=False)]
    def bowl(u, v): t = -u * 2 * math.pi; r = np.interp(v, [0, .12, .45, .8, 1], [.13, .135, .11, .18, .2]); return (np.cos(t) * r, v * .4, np.sin(t) * r * np.interp(v, [0, .5, 1], [1.5, 1.25, 1.28]) + .06)
    g.add(grid(bowl, 28, 10, 1.1, .4), 'plain', c, a=.2); g.b(.36, .42, .22, 'plain', c, 0, .38, -.3, r=.035, s=3, a=.2); g.b(.38, .035, .24, 'plain', c, 0, .8, -.3, r=.015, s=2, a=.2); g.b(.3, .38, .3, 'plain', c, 0, 0, -.2, r=.04, a=.2)
    def seatf(u, v): t = -u * 2 * math.pi; r = .205 - v * .075; return (np.cos(t) * r, .4 + .03 * np.sin(np.clip(v * 1.2, 0, 1) * math.pi * .5 + .5), np.sin(t) * r * 1.26 + .06)
    g.add(grid(seatf, 28, 5, 1.1, .1, two=True), 'plain', seat, a=.3, col=False); g.add(sphere(.2, 24, 12, 1), 'plain', seat, (0, .62, -.17), rx=78, sc=(1, .09, 1.2), a=.3, col=False); g.b(.05, .02, .015, 'metal', STEEL, -.12, .74, -.185, r=.005, col=False)
    p, f = cbox(.42, .42, .72, (0, .21, 0)); g.parts[0]['g'].col = (p, f); return g
def tub(w=1.6, d=.78, h=.56, c=0xfdfdfa):
    def shell(u, v):
        t = -u * 2 * math.pi; k = 4; cx, sx = np.cos(t), np.sin(t); q = (np.abs(cx) ** k + np.abs(sx) ** k) ** (-1 / k)
        R = np.interp(v, [0, .1, .42, .5, .58, .95, 1], [.86, .92, 1, 1.02, .93, .8, 0]); Y = np.interp(v, [0, .1, .42, .5, .58, .95, 1], [0, 0, .97, 1, .96, .2, .18]); return (cx * q * R * w / 2, Y * h, sx * q * R * d / 2)
    g = G(); g.add(grid(shell, 48, 20, 4.5, 1.6), 'plain', c, a=.18); g.parts[-1]['g'].col = cbox(w, h, d, (0, h / 2, 0)); g.add(disc(.5, 36), 'water', 0xa8ecf4, (0, h * .72, 0), sc=(w * .82, 1, d * .8), col=False)
    for i in range(26): a = rnd(0, 6.28); r = rnd(.1, .36); g.add(sphere(rnd(.03, .075), 10, 7), 'plain', 0xffffff, (math.cos(a) * r * w * .95, h * .73, math.sin(a) * r * d * .9), a=.5, col=False, dens=.4)
    g.add(duck(), None, at=(.25, h * .73, .08), ry=-60); return g
def vanity(w=.95, c=0x5f9fb4): g = G(); g.add(cabinet(w, .8, .5, c, 2, top=('terrazzo', 0xf6f2ea)), None); g.add(lathe([(0, 0), (.16, 0), (.2, .1), (.19, .1), (.13, .025), (0, .02)], 30, col=False), 'plain', 0xffffff, (0, .83, .02), a=.2, col=False); g.add(tube(bez((0, 0, 0), (0, .3, 0), (0, .3, .14), (0, .2, .14), n=8), .012, 8), 'metal', GOLD, (0, .83, -.19), col=False); return g
def mirror_round(r=.32, fr=GOLD): g = G(); g.add(torus(r, .014, 40, 8), 'metal', fr, rx=90, col=False); g.add(disc(r, 40), 'mirror', 0xffffff, (0, 0, .004), rx=90, col=False); return g
def mirror_rect(w, h, fr=WHITE): g = G(); g.b(w + .05, h + .05, .02, 'plain', fr, 0, -h / 2 - .025, -.012, r=.006, col=False); g.add(quad(w, h), 'mirror', 0xffffff, (0, 0, .002), col=False); return g
def towel(c=0xf6a0b0, w=.34, h=.5): return G().add(tube([(-w / 2 - .05, 0, .05), (w / 2 + .05, 0, .05)], .008, 8), 'metal', STEEL, col=False).add(grid(lambda u, v: ((u - .5) * w, -v * h, .066 + np.sin(u * 14) * .006), 12, 2, w, h, two=True), 'plush', c, col=False)

# ---------- 直播 ----------
def gaming_chair(c=0xff8ac0, c2=0xfff4fa):
    """豆沙的宝座：电竞椅。椅面高 .5"""
    g = G()
    for i in range(5): a = i * 72 * D2R; g.add(tube(bez((0, .1, 0), (math.cos(a) * .15, .11, math.sin(a) * .15), (math.cos(a) * .3, .06, math.sin(a) * .3), n=5), .022, 8), 'plain', INK, a=.5, col=False); g.add(sphere(.03, 10, 7), 'plain', 0x202028, (math.cos(a) * .3, .03, math.sin(a) * .3), col=False)
    g.c(.028, .32, 'metal', STEEL, 0, .1, 0, col=False); g.b(.3, .04, .3, 'plain', INK, 0, .38, 0, r=.01, col=False); g.add(box(.5, .11, .5, .045, 3, .015), 'leather', c, (0, .455, .02)); g.add(box(.3, .02, .46, .01, 2, col=False), 'leather', c2, (0, .512, .03), col=False)
    for s in (-1, 1): g.add(box(.1, .13, .46, .045, 3, col=False), 'leather', c2, (s * .22, .48, .02), rz=s * -14, col=False); g.add(tube(bez((s * .27, .4, -.02), (s * .33, .42, 0), (s * .32, .66, 0), n=5), .016, 8), 'plain', INK, col=False); g.b(.075, .035, .27, 'plain', INK, s * .31, .66, .02, r=.014, s=2, a=.7, col=False)
    out = [(-.16, 0), (.16, 0), (.25, .14), (.27, .45), (.21, .56), (.24, .7), (.17, .84), (-.17, .84), (-.24, .7), (-.21, .56), (-.27, .45), (-.25, .14)]
    for _ in range(2): out = [q for i in range(len(out)) for q in ((out[i][0] * .75 + out[(i + 1) % len(out)][0] * .25, out[i][1] * .75 + out[(i + 1) % len(out)][1] * .25), (out[i][0] * .25 + out[(i + 1) % len(out)][0] * .75, out[i][1] * .25 + out[(i + 1) % len(out)][1] * .75))]
    g.add(prism(out, .1, smooth=True, col=False), 'leather', c, (0, .52, -.22), rx=-10, col=False); g.add(prism([(x * .62, y * .96 + .02) for x, y in out], .118, smooth=True, col=False), 'leather', c2, (0, .52, -.22), rx=-10, col=False)
    g.add(box(.26, .13, .07, .032, 3, .01, col=False), 'plush', 0xffffff, (0, 1.2, -.27), rx=-10, col=False); g.add(box(.3, .16, .08, .036, 3, .01, col=False), 'plush', 0xffffff, (0, .7, -.17), rx=-10, col=False)
    for s in (-1, 1): g.add(sphere(.055, 14, 9), 'plush', INK, (s * .17, 1.38, -.37), sc=(1, 1, .6), col=False)      # 熊猫耳朵
    return g
def ringlight(h=1.5, em=9): g = G(); [g.add(tube([(0, .35, 0), (math.cos(a) * .28, 0, math.sin(a) * .28)], .009, 6), 'plain', INK, col=False) for a in (.5, 2.6, 4.7)]; g.add(tube([(0, .2, 0), (0, h - .2, 0)], .011, 8), 'plain', INK, col=False); g.add(torus(.2, .026, 40, 10), 'emit', 0xfff0e0, (0, h, 0), rx=90, em=em, col=False); g.add(torus(.2, .034, 40, 8), 'plain', INK, (0, h, -.014), rx=90, col=False); g.b(.07, .13, .01, 'plain', 0x202028, 0, h - .065, 0, r=.004, a=.3, col=False); return g
def mic(c=0xff8ac0): g = G(); g.add(tube(bez((0, 0, 0), (0, .3, -.02), (.02, .5, .0), n=6), .01, 8), 'plain', INK, col=False); g.add(tube(bez((.02, .5, 0), (.05, .52, .15), (0, .42, .3), n=6), .01, 8), 'plain', INK, col=False); g.add(cyl(.03, .12, 16, bev=.008), 'plain', c, (0, .3, .3), a=.4, col=False); g.add(sphere(.036, 14, 9), 'metal', 0x909098, (0, .42, .3), col=False); g.add(cyl(.06, .02, 18), 'plain', INK, col=False); return g
def foam(w, h, c=0x3a3560, c2=0x574f8a, s=.3):
    """隔音棉：楔形方块拼花，朝 +z"""
    g = G(); nx, ny = int(w / s), int(h / s)
    for i in range(nx):
        for j in range(ny):
            cc = c if (i + j) % 2 else c2; k = 4; pts = [(-s / 2 + .004, 0)]; q = (s - .008) / k
            for m in range(k): x = -s / 2 + .004 + m * q; pts += [(x, .012), (x + q / 2, .045)]
            pts += [(s / 2 - .004, .012), (s / 2 - .004, 0)]
            q = prism(pts, s - .008, col=False).xf(rotm(90)); g.add(q if (i + j) % 2 else q.xf(rotm(0, 0, 90)), 'fabric', cc, (-w / 2 + s * (i + .5) + (w - nx * s) / 2, s * (j + .5), 0), col=False, dens=.8)
    return g
def boxes_pile(seed_=0):
    g = G(); 
    for x, y, z, w, h, d, r in ((0, 0, 0, .52, .36, .4, 6), (.06, .36, .01, .42, .28, .34, -10), (.5, 0, .05, .36, .42, .36, -14), (.0, .64, .0, .28, .18, .24, 22)):
        q = G(); q.b(w, h, d, 'paper', 0xd8a868, 0, 0, 0, r=.004); q.b(.05, h + .003, d + .003, 'plain', 0xf0d8a8, 0, 0, 0, a=.6, col=False); q.add(decal('parcel', w * .5), None, at=(-w * .18, h * .5, d / 2)); g.add(q, None, at=(x, y, z), ry=r)
    return g

# ---------- 玄关 ----------
def shoe(c=0xe84a4a, sole=0xffffff): g = G(); g.add(box(.09, .025, .25, .011, 2, col=False), 'plain', sole, (0, .013, 0), col=False); g.add(sphere(.05, 12, 8, .8), 'fabric', c, (0, .045, .07), sc=(.85, 1, 1.15), col=False); g.add(box(.08, .07, .12, .03, 3, col=False), 'fabric', c, (0, .06, -.055), col=False); return g
def shoes(c=0xe84a4a): g = G(); g.add(shoe(c), None, at=(-.06, 0, 0), ry=4); g.add(shoe(c), None, at=(.06, 0, .01), ry=-7); return g
def umbrella(c=0x3f8cf0): g = G(); g.add(lathe([(.004, 0), (.03, .2), (.036, .5), (.012, .62)], 12, col=False), 'fabric', c, col=False); g.add(tube(bez((0, .6, 0), (0, .85, 0), (.07, .85, 0), (.07, .76, 0)), .008, 7), 'wood', WALNUT, col=False); return g
def umbrella_stand(): g = G(); g.add(lathe([(0, 0), (.11, 0), (.12, .4), (.11, .4), (.1, .02), (0, .02)], 20), 'plain', 0xf2ede2, a=.5); [g.add(umbrella(c), None, at=(x, .03, z), rz=r) for c, x, z, r in ((0x3f8cf0, .03, .02, -6), (0xff8a3a, -.04, -.02, 7))]; return g
def coat(c, w=.42, h=.75): return G().add(grid(lambda u, v: ((u - .5) * w * (.55 + .45 * np.clip(v * 3, 0, 1)), -v * h, .05 + .05 * np.sin(u * math.pi) + np.sin(u * 16 + v * 2) * .012 * v), 16, 8, w, h, two=True), 'fabric', c, col=False)
def stairs(w, n, rise, run, c=OAK, side=WHITE):
    """从原点往 -z 上楼"""
    g = G()
    for i in range(n): g.b(w, .035, run + .03, 'wood', c, 0, (i + 1) * rise - .035, -run * (i + .5) + .012, r=.01); g.b(w, rise - .035, .02, 'plaster', side, 0, i * rise, -run * i - .012, col=False); 
    p = np.array([[s * w / 2, y, z] for s in (-1, 1) for y, z in ((0, .05), (n * rise, -n * run), (-.4, -n * run))]); return g

# ---------- 小人（街上的居民：布偶一样的小动物） ----------
def critter(kind='bear', c=0xb98a5a, top=0x4a8ad0, prop=None, belly=0xfff4e4, s=1.0, sit=False):
    """站着约 1 米高。kind: bear/cat/rabbit/sheep/shiba/frog/penguin"""
    g = G(); A = lambda *a, **k: g.add(*a, col=False, **k); hy = .74; f = 'plush'
    A(sphere(.2, 22, 14, 1.25), f, c, (0, .32, 0)); A(lathe([(.17, .14), (.225, .2), (.222, .4), (.15, .54), (.09, .57)], 24, col=False), 'fabric', top)
    for x in (-1, 1): A(sphere(.075, 14, 9, 1.0), f, c, (x * .1, .07, .03), sc=(1, 1, 1.25)); A(tube(bez((x * .15, .48, 0), (x * .26, .42, .02), (x * .27, .27, .06), n=6), .055, 10, taper=np.linspace(1, .85, 7)), 'fabric', top); A(sphere(.058, 12, 8), f, c, (x * .27, .25, .065))
    A(sphere(.27, 28, 18, .86), f, c, (0, hy, .01)); mz = belly if kind != 'frog' else shade(c, 1.2)
    A(sphere(.115, 18, 12, .72), f, mz, (0, hy - .07, .205)) if kind not in ('penguin', 'frog') else None
    ec = 0x2a2430
    for x in (-1, 1):
        ex, ey, ez = (x * .115, hy + .015, .236) if kind != 'frog' else (x * .13, hy + .2, .16)
        if kind == 'frog': A(sphere(.085, 14, 10), f, c, (x * .13, hy + .19, .08))
        A(sphere(.032, 14, 9, 1.25), 'plain', ec, (ex, ey, ez), a=.25); A(sphere(.011, 8, 6), 'plain', 0xffffff, (ex + .01, ey + .017, ez + .026), a=.3); A(sphere(.036, 10, 7, .55), 'plush', 0xff9aa0, (x * .175, hy - .06, .185))
    if kind in ('bear', 'shiba', 'cat', 'sheep', 'rabbit'): A(sphere(.026, 12, 8, .75), 'plain', 0x4a3038 if kind != 'cat' else 0xff8a9a, (0, hy - .035, .315), a=.3); [A(tube(bez((0, hy - .05, .312), (x * .02, hy - .085, .31), (x * .045, hy - .07, .3), n=4), .005, 5), 'plain', 0x4a3038) for x in (-1, 1)]
    if kind == 'frog': A(tube(bez((-.1, hy - .03, .245), (0, hy - .09, .28), (.1, hy - .03, .245), n=8), .006, 5), 'plain', 0x2f4a30)
    if kind == 'penguin': A(sphere(.2, 20, 14, .85), f, belly, (0, hy - .02, .1)); A(sphere(.045, 12, 8, .55), 'plain', 0xffa62a, (0, hy - .05, .3), a=.4)
    for x in (-1, 1):
        if kind == 'bear': A(sphere(.085, 14, 9), f, c, (x * .19, hy + .2, 0), sc=(1, 1, .6)); A(sphere(.05, 12, 8), f, belly, (x * .19, hy + .2, .035), sc=(1, 1, .5))
        if kind in ('cat', 'shiba'): A(cyl(.09, .15, 14, .012), f, c, (x * .16, hy + .15, 0), rz=-x * 22, sc=(1, 1, .6)); A(cyl(.055, .1, 12, .008), f, 0xffc0c0 if kind == 'cat' else belly, (x * .162, hy + .16, .024), rz=-x * 22, sc=(1, 1, .5))
        if kind == 'rabbit': A(sphere(.06, 14, 12, 2.9), f, c, (x * .1, hy + .34, 0), rz=-x * 10, sc=(1, 1, .55)); A(sphere(.035, 12, 10, 3.4), f, 0xffc0c8, (x * .1, hy + .34, .022), rz=-x * 10, sc=(1, 1, .45))
        if kind == 'sheep': A(sphere(.06, 12, 8, .6), f, shade(c, .8), (x * .27, hy + .03, 0), rz=-x * 25)
    if kind == 'sheep': [A(sphere(rnd(.075, .1), 12, 8), f, belly, (math.cos(a) * .17 * q, hy + .15 + .08 * (1 - q), math.sin(a) * .17 * q - .02)) for q, a in [(1, i * .785) for i in range(8)] + [(0, 0), (.5, 1), (.5, 3), (.5, 5)]]
    if kind == 'cat': A(tube(bez((0, .22, -.17), (0, .15, -.4), (.1, .45, -.42), n=8), .035, 9), f, c)
    if kind == 'shiba': A(torus(.07, .045, 16, 9), f, c, (0, .34, -.23), ry=90, rz=90)
    if prop == 'cap': A(lathe([(.2, hy + .12), (.21, hy + .17), (.15, hy + .27), (0, hy + .3)], 22, col=False), 'fabric', 0xe8483a); A(sphere(.16, 18, 8, .1), 'fabric', 0xe8483a, (0, hy + .15, .17))
    if prop == 'apron': A(lathe([(.232, .18), (.232, .42), (.17, .52)], 16, 25, 155, col=False), 'fabric', 0xfff4e0)
    if prop == 'scarf': A(torus(.15, .042, 22, 9), 'fabric', 0xf2b03a, (0, .53, .01)); A(box(.08, .18, .03, .012, 2, col=False), 'fabric', 0xf2b03a, (.08, .42, .2), rx=-8)
    if prop == 'bag': A(box(.26, .28, .13, .05, 3, col=False), 'fabric', 0xf0803a, (0, .38, -.25)); 
    if prop == 'book': A(prism([(-.12, .03), (0, 0), (.12, .03), (.12, .045), (0, .015), (-.12, .045)], .15, col=False), 'paper', 0xf08a5a, (0, .34, .26), rx=30)
    if prop == 'headphones': A(tube(bez((-.27, hy + .02, 0), (-.27, hy + .4, 0), (.27, hy + .4, 0), (.27, hy + .02, 0), n=14), .016, 8), 'plain', 0xffffff); [A(cyl(.065, .05, 16, bev=.014), 'plain', 0xff6aa0, (x * .285 - .025, hy + .02, 0), rz=-90) for x in (-1, 1)]
    return G().add(g, None, sc=s)


def manual(w=1.24, octs=4, d=.145):
    """琴键：y=0 是白键顶面，z=0 是键的中线，人在 −z 侧。和 instruments.ts 里 kx() 的排法一致（低音在 +x）"""
    g = G(); n = octs * 7; k = w / n; g.b(w, .034, d, 'plain', 0xfffaf0, 0, -.034, 0, r=.004, a=.3, col=False)
    for i in range(1, n): g.b(.0016, .002, d - .004, 'plain', 0x8a8478, w * (.5 - i / n), -.001, 0, col=False)
    for o in range(octs):
        for wi in (.6, 1.75, 3.6, 4.65, 5.75): g.b(k * .56, .016, d * .62, 'plain', 0x1a1820, w * (.5 - (o * 7 + wi + .5) / n), 0, d * .19, r=.003, a=.35, col=False)
    return g
