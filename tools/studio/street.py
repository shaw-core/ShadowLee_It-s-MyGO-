"""街上的道具库：房子、店面、路灯、电线杆、贩卖机、神社、公园……原点在地面中心，正面朝 +z。"""
from props import *
CONC, DARK, RED = 0xd4cec2, 0x3a3842, 0xd8402f

# ---------- 小件 ----------
def ac_unit(): g = G(); g.b(.8, .58, .3, 'plain', 0xeceae2, 0, .08, 0, r=.02, a=1.1); g.add(disc(.22, 20), 'plain', 0x4a4a50, (-.12, .37, .152), rx=90, col=False); [g.add(torus(.07 + k * .05, .005, 18, 4), 'metal', 0xd0d0cc, (-.12, .37, .158), rx=90, col=False) for k in range(4)]; g.add(tube(bez((.38, .3, 0), (.5, .3, 0), (.5, .3, -.12), (.5, .9, -.14), n=6), .025, 7), 'plain', 0xe0d8c8, col=False); return g
def meter(): g = G(); g.b(.26, .34, .13, 'plain', 0xb8c0c4, 0, 0, 0, r=.02); g.add(disc(.075, 18), 'plain', 0xffffff, (0, .22, .067), rx=90, a=.3, col=False); g.add(tube([(-.06, 0, 0), (-.06, -.5, 0)], .014, 6), 'metal', 0x9a9a98, col=False); return g
def pipe(h, c=0xd8d2c4, r=.045): g = G(); g.add(tube([(0, 0, 0), (0, h, 0)], r, 8), 'plain', c, col=False); [g.b(.14, .03, .1, 'metal', 0x8a8a88, 0, y, -.02, col=False) for y in np.arange(.6, h, 1.3)]; return g
def crate(c=0xf2c230, n=1):
    g = G()
    for k in range(n):
        q = G(); [q.b(.44, .035, .02, 'plain', c, 0, y, s * .16, col=False) for y in (0, .12, .25) for s in (-1, 1)]; [q.b(.02, .035, .32, 'plain', c, s * .21, y, 0, col=False) for y in (0, .12, .25) for s in (-1, 1)]; [q.b(.03, .285, .03, 'plain', c, sx * .205, 0, sz * .155, col=False) for sx in (-1, 1) for sz in (-1, 1)]; q.b(.42, .02, .32, 'plain', shade(c, .8), 0, 0, 0)
        if k == n - 1: [q.add(lathe([(0, 0), (.032, 0), (.032, .15), (.012, .2), (.012, .26), (0, .26)], 9, col=False), 'plain', pick([0x5a3a20, 0x2f6a3a]), (-.14 + i * .095, .02, -.08 + j * .16), a=.25, col=False, dens=.3) for i in range(4) for j in range(2)]
        g.add(q, None, at=(0, k * .29, 0), ry=rnd(-4, 4))
    g.parts[-1]['g'].col = cbox(.44, .29 * n, .34, (0, .145 * n, 0)); return g
def cone(): g = G(); g.b(.34, .03, .34, 'plain', RED, 0, 0, 0, r=.01); g.add(lathe([(.13, .03), (.03, .62), (0, .62)], 18), 'plain', 0xff5a2a); g.add(lathe([(.099, .22), (.075, .36)], 18, col=False), 'plain', 0xffffff, sc=(1.02, 1, 1.02), col=False); return g
def planter(w=.9, c=0xc8683e, fl=True, h=.24):
    g = G(); g.b(w, h, .26, 'plain', c, 0, 0, 0, r=.02, a=1.2); g.b(w - .05, .01, .21, 'dirt', 0x7a5a40, 0, h, 0, col=False)
    for i in range(int(w * 9)):
        x = rnd(-w / 2 + .06, w / 2 - .06); z = rnd(-.07, .07); H = rnd(.14, .3); [g.add(leaf_blade(H, .022, rnd(.4, 1.1)), 'plain', vary(0x4f9a44, .2), (x, h, z), ry=rnd(0, 360), rx=rnd(4, 26), a=1.2, col=False, tag='nolm') for _ in range(3)]
        if fl: g.add(sphere(.038, 8, 5, .7), 'plush', pick([0xff6a7a, 0xffd040, 0xffffff, 0xff9ad0, 0xff8a3a]), (x, h + H * .95, z), col=False, tag='nolm')
    return g
def bench(w=1.5, c=0xb87848, fr=0x3a5a50): g = G(); [g.b(w, .035, .1, 'wood', c, 0, .42, -.17 + i * .125, r=.01) for i in range(4)]; [g.b(w, .1, .03, 'wood', c, 0, .6 + i * .14, -.24 - i * .02, r=.01) for i in range(2)]; [(g.add(tube(bez((s * (w / 2 - .15), 0, .2), (s * (w / 2 - .15), .44, .22), (s * (w / 2 - .15), .42, -.2), n=6), .02, 7), 'metal', fr, col=False), g.add(tube([(s * (w / 2 - .15), 0, -.24), (s * (w / 2 - .15), .86, -.28)], .02, 7), 'metal', fr, col=False)) for s in (-1, 1)]; g.parts[0]['g'].col = cbox(w, .46, .5, (0, .23, 0)); return g
def bins(): 
    g = G()
    for i, c in enumerate((0x3f7fd0, 0xe8c030, 0x4aa060)): g.b(.4, .82, .42, 'plain', c, (i - 1) * .43, 0, 0, r=.03, a=.9); g.b(.38, .12, .4, 'plain', shade(c, .8), (i - 1) * .43, .82, 0, r=.03, a=.9); g.add(disc(.075, 18), 'plain', 0x16161a, ((i - 1) * .43, .66, .212), rx=90, col=False); g.add(torus(.08, .012, 18, 6), 'plain', 0xffffff, ((i - 1) * .43, .66, .213), rx=90, col=False)
    return g
def aframe(n='sg_cup', c=0x3a2a22): g = G(); [g.b(.5, .8, .02, 'wood', c, 0, 0, 0, r=.004, rx=0) for _ in ()]; q = G(); q.b(.52, .84, .025, 'wood', c, 0, 0, 0, r=.008, col=False); q.add(decal(n, .4), None, at=(0, .5, .0135)); [q.b(.3 - k * .05, .02, .003, 'plain', 0xfff4e0, 0, .24 - k * .055, .013, col=False) for k in range(3)]; g.add(q, None, at=(0, 0, .16), rx=-11); g.add(q, None, at=(0, 0, -.16), rx=-11, ry=180); g.parts[0]['g'].col = cbox(.52, .84, .36, (0, .42, 0)); return g
def bicycle(c=0x5ac0d0):
    g = G(); W = .33; A = lambda p, r, cc=c, m='plain': g.add(tube(p, r, 8), m, cc, a=.5, col=False)
    for x in (-.52, .52): g.add(torus(W, .018, 30, 7), 'plain', 0x26262a, (x, W, 0), rx=90, col=False); g.add(torus(W - .025, .007, 26, 5), 'metal', STEEL, (x, W, 0), rx=90, col=False); [g.add(tube([(x - math.cos(a) * W, W - math.sin(a) * W, 0), (x + math.cos(a) * W, W + math.sin(a) * W, 0)], .0025, 3), 'metal', STEEL, col=False, dens=.3) for a in np.arange(0, 3.14, .52)]; g.add(cyl(.03, .08, 10), 'metal', STEEL, (x, W, -.04), rx=90, col=False)
    A(bez((.52, W, 0), (.44, .62, 0), (.38, .92, 0), n=4), .015); A(bez((.41, .72, 0), (.1, .42, 0), (-.1, .32, 0), n=6), .02); A([(-.1, .32, 0), (-.24, .82, 0)], .017); A([(-.52, W, 0), (-.1, .32, 0)], .012); A([(-.52, W, 0), (-.2, .66, 0)], .01); g.add(box(.25, .06, .15, .028, 2, .01, col=False), 'leather', 0x6a4028, (-.27, .86, 0), col=False)
    A(bez((.38, .92, 0), (.36, 1.0, 0), (.36, 1.0, .2), (.22, .98, .27), n=7), .011, STEEL, 'metal'); A(bez((.38, .92, 0), (.36, 1.0, 0), (.36, 1.0, -.2), (.22, .98, -.27), n=7), .011, STEEL, 'metal'); [A(bez((x - .3, W + .24, 0), (x - .1, W + .45, 0), (x + .25, W + .3, 0), n=7), .014) for x in (-.55, .55)]
    k = G(); [k.b(.3, .012, .012, 'metal', STEEL, 0, y, s * .11, col=False) for y in (0, .07, .14, .2) for s in (-1, 1)]; [k.b(.012, .012, .23, 'metal', STEEL, s * .15, y, 0, col=False) for y in (0, .07, .14, .2) for s in (-1, 1)]; [k.b(.008, .2, .008, 'metal', STEEL, -.15 + i * .06, 0, s * .11, col=False) for i in range(6) for s in (-1, 1)]; k.b(.3, .008, .22, 'metal', STEEL, 0, 0, 0, col=False); g.add(k, None, at=(.6, .72, 0)); g.add(sphere(.035, 10, 7), 'plain', 0xfff0c0, (.62, .66, 0), a=.2, col=False); g.parts[0]['g'].col = cbox(1.6, .9, .4, (0, .45, 0)); return g
def cat(c=0x8a8a94, belly=0xf4f0ea):
    """小猫：坐着。拆成 body/head/tail 三块方便动"""
    b = G(); b.add(sphere(.11, 16, 11, 1.25), 'plush', c, (0, .13, -.02), col=False); b.add(sphere(.085, 14, 10, 1.3), 'plush', belly, (0, .13, .035), col=False); [b.add(sphere(.035, 10, 7, .7), 'plush', belly, (x * .045, .024, .1), col=False) for x in (-1, 1)]
    h = G(); h.add(sphere(.095, 18, 12, .86), 'plush', c, col=False); h.add(sphere(.045, 12, 8, .7), 'plush', belly, (0, -.03, .066), col=False)
    for x in (-1, 1): h.add(cyl(.036, .065, 10, .004), 'plush', c, (x * .055, .058, 0), rz=-x * 20, sc=(1, 1, .6), col=False); h.add(sphere(.016, 10, 7, 1.2), 'plain', 0x3a5a30, (x * .038, .008, .082), a=.2, col=False); h.add(sphere(.006, 6, 5), 'plain', 0xffffff, (x * .038 + .004, .016, .096), col=False); [h.add(tube([(x * .02, -.025, .1), (x * .12, -.02 + k * .018, .085)], .0014, 3), 'plain', 0xffffff, col=False) for k in (-1, 0, 1)]
    h.add(sphere(.009, 8, 6), 'plain', 0xff8a9a, (0, -.014, .11), col=False); t = G(); t.add(tube(bez((0, 0, 0), (0, -.01, -.14), (.03, .1, -.2), (0, .2, -.16), n=8), .022, 8, taper=np.linspace(1, .7, 9)), 'plush', c, col=False); return b, h, t

# ---------- 街道设施 ----------
def street_lamp(h=4.2, c=0x2f4a48, em=11): g = G(); g.add(lathe([(0, 0), (.11, 0), (.11, .3), (.055, .42), (.045, h - .4), (0, h - .4)], 14), 'metal', c); g.add(tube(bez((0, h - .5, 0), (0, h + .1, 0), (0, h + .1, .5), (0, h - .12, .6), n=9), .03, 8), 'metal', c, col=False); g.add(lathe([(.17, h - .3), (.14, h - .2), (.04, h - .12), (0, h - .11)], 18, col=False), 'metal', c, (0, 0, .6), col=False); g.add(sphere(.1, 16, 10), 'emit', 0xffd294, (0, h - .31, .6), em=em, col=False); return g
def utility_pole(h=8.2, tr=True):
    g = G(); g.add(cyl(.15, h, 12, .1), 'concrete', 0xcac4b8); [g.b(1.5, .07, .07, 'metal', 0x9a9a98, 0, y, 0, col=False) for y in (h - .5, h - 1.1)]; [g.add(cyl(.03, .12, 8), 'plain', 0xf4f4f0, (x, y, 0), col=False) for y in (h - .43, h - 1.03) for x in (-.65, -.3, .3, .65)]
    if tr: g.add(cyl(.24, .62, 16, bev=.04), 'metal', 0xa8b0b0, (0, h - 2.2, .4), col=False); g.b(.1, .06, .4, 'metal', 0x8a8a88, 0, h - 1.9, .2, col=False)
    g.b(.34, .5, .2, 'plain', 0xd0d4d2, 0, 2.4, .2, r=.02, col=False); g.add(lathe([(.157, .3), (.153, 1.7)], 14, col=False), 'plain', 0xf2c230, col=False); [g.add(lathe([(.16, .4 + k * .4), (.158, .6 + k * .4)], 14, col=False), 'plain', INK, col=False) for k in range(4)]; return g
def wire(a, b, sag=.5, r=.012, n=12): t = np.linspace(0, 1, n + 1)[:, None]; a, b = np.array(a, float), np.array(b, float); p = a + (b - a) * t; p[:, 1] -= (4 * t * (1 - t) * sag)[:, 0]; return G().add(tube(p, r, 4), 'plain', INK, col=False, tag='nolm')
def vending(c=0xe8443a, front=2.2):
    g = G(); g.b(1.0, 1.84, .7, 'plain', c, 0, .04, 0, r=.03, s=2, a=.7); g.b(.92, .05, .6, 'plain', INK, 0, 0, 0); g.add(decal('vending', .84, 1.12, front), None, at=(0, 1.2, .352)); g.add(quad(.88, 1.16), 'glass', 0xffffff, (0, 1.2, .362), col=False); g.b(.84, .2, .012, 'plain', shade(c, .8), 0, .16, .35, r=.004, col=False); g.b(.7, .14, .006, 'plain', 0x16161c, 0, .19, .357, col=False); g.b(.12, .2, .01, 'metal', STEEL, .32, .42, .35, col=False); g.b(.08, .02, .006, 'emit', 0x5affa0, .32, .56, .357, em=4, col=False); return g
def postbox(): return G().add(lathe([(0, 0), (.24, 0), (.24, .1), (.2, .12), (.2, 1.16), (.25, 1.18), (.25, 1.24), (.2, 1.3), (.1, 1.38), (0, 1.4)], 26), 'plain', 0xd8342a, a=.6).add(box(.24, .035, .02, .006, col=False), 'plain', 0x18181c, (0, 1.05, .2), col=False).add(box(.28, .02, .05, .006, col=False), 'plain', 0xb82a22, (0, 1.09, .2), col=False).add(box(.18, .24, .012, .004, col=False), 'plain', 0xfff8ec, (0, .78, .195), col=False)
def bus_stop(): g = G(); g.add(cyl(.2, .1, 18, bev=.02), 'concrete', CONC); g.add(tube([(0, 0, 0), (0, 2.3, 0)], .03, 9), 'metal', 0xf0f0ec, col=True); g.add(cyl(.27, .035, 28), 'plain', 0x2f8a5a, (0, 2.34, -.018), rx=90, col=False); [g.add(decal('sg_bus', .3), None, at=(0, 2.34, s * .02), ry=0 if s > 0 else 180) for s in (-1, 1)]; g.b(.42, .56, .025, 'plain', 0xffffff, 0, 1.3, 0, r=.006); g.add(decal('linemap', .38), None, at=(0, 1.72, .014)); [g.b(.3, .012, .002, 'plain', 0x9aa4b0, 0, 1.4 + k * .035, .0135, col=False) for k in range(5)]; return g
def guard(w, c=0xf4f4ee): g = G(); n = max(1, int(round(w / 1.6))); [g.add(cyl(.045, .8, 10, bev=.01), 'plain', c, (-w / 2 + w / n * i, 0, 0)) for i in range(n + 1)]; [g.add(tube([(-w / 2, y, 0), (w / 2, y, 0)], .028, 8), 'plain', c, col=False) for y in (.35, .7)]; g.parts[0]['g'].col = cbox(w, 1.2, .12, (0, .6, 0)); g.parts[0]['g'].col = (g.parts[0]['g'].col[0] + np.array([0, 0, 0]), g.parts[0]['g'].col[1]); return g
def traffic_mirror(): g = G(); g.add(tube([(0, 0, 0), (0, 2.7, 0)], .04, 9), 'plain', 0xff8a2a, a=.7); g.add(torus(.33, .035, 30, 8), 'plain', 0xff8a2a, (0, 2.5, .1), rx=80, col=False); g.add(sphere(.32, 24, 12, 1), 'mirror', 0xffffff, (0, 2.5, .06), rx=-10, sc=(1, 1, .22), col=False); return g
def fence(w, h=1.1, c=0xe8e4da, n=None): g = G(); n = n or int(w / .14); [g.b(w, .05, .05, 'plain', c, 0, y, 0, r=.008) for y in (.12, h - .05)]; [g.b(.024, h - .1, .024, 'plain', c, -w / 2 + w / n * (i + .5), .1, 0, col=False) for i in range(n)]; g.parts[0]['g'].col = cbox(w, h + .4, .08, (0, h / 2, 0)); return g
def wallrun(w, h=1.2, c=0xd8cfc0, m='stonewall', t=.16, cap=True): g = G(); g.b(w, h, t, m, c, 0, 0, 0); cap and g.b(w + .04, .07, t + .08, 'concrete', shade(c, .85), 0, h, 0, r=.012); return g
def lantern(c='lantern_r', r=.17, h=.34, em=3, layer=None):
    g = G(); R = rect(c); prof = [(r * .5, 0), (r * .86, h * .12), (r, h * .5), (r * .86, h * .88), (r * .5, h)]; q = lathe(prof, 20, col=False); u = q.T.copy(); a = np.arctan2(q.P[:, 2], q.P[:, 0]); v = q.P[:, 1] / h; seam = np.repeat(np.tile(np.arange(21), len(q.P) // 21), 1) / 20
    q.T = np.stack([R[0] + (R[2] - R[0]) * (1 - seam), R[3] + (R[1] - R[3]) * v], 1); q.uvfix = True; g.add(q, 'decal_e', at=(0, -h, 0), em=em, col=False); g.add(cyl(r * .5, .03, 14), 'plain', INK, (0, -h - .015, 0), col=False); g.add(cyl(r * .5, .03, 14), 'plain', INK, (0, -.015, 0), col=False); g.add(tube([(0, 0, 0), (0, .08, 0)], .004, 4), 'plain', INK, col=False); return g
def nobori(i=0, h=2.3): g = G(); g.add(cyl(.11, .06, 14), 'plain', 0x4a4a52, col=False); g.add(tube([(0, 0, 0), (0, h, 0)], .012, 7), 'plain', 0xffffff, col=False); g.add(tube([(0, h - .02, 0), (.42, h - .02, 0)], .008, 5), 'plain', 0xffffff, col=False); g.add(decal(f'nobori{i % 4}', .42), None, at=(.215, h - .7, 0)); g.add(decal(f'nobori{i % 4}', .42), None, at=(.215, h - .7, -.001), ry=180); return g
def sign_box(n, w=.7, h=None, em=2.0, c=INK, d=.16): r = rect(n); h = h or w * r[5] / r[4]; g = G(); g.b(w + .05, h + .05, d, 'plain', c, 0, -h / 2 - .025, 0, r=.015, col=False); [g.add(decal(n, w, h, em), None, at=(0, 0, s * d / 2), ry=0 if s > 0 else 180) for s in (-1, 1)]; return g
def awning(w, d=.9, n='awning_red', h=.42):
    """斜的条纹雨篷，原点在墙上（上沿）"""
    g = G(); r = rect(n); k = max(1, int(round(w / 1.1))); ww = w / k
    for i in range(k):
        L = math.hypot(d, h); q = quad(ww, L, r[:4]).xf(rotm(-math.atan2(d, h) / D2R), ((i + .5) * ww - w / 2, -h / 2, d / 2)); g.add(q, 'decal', col=False); g.add(quad(ww, .16, r[:4]), 'decal', at=((i + .5) * ww - w / 2, -h - .08, d), col=False); q2 = quad(ww, L, r[:4]).xf(rotm(180 - math.atan2(d, h) / D2R), ((i + .5) * ww - w / 2, -h / 2 - .012, d / 2)); g.add(q2, 'decal', col=False)
    [g.add(tube([(s * (w / 2 - .02), -.05, 0), (s * (w / 2 - .02), -h, d - .02)], .012, 6), 'metal', STEEL, col=False) for s in (-1, 1)]; return g
def noren(n='noren_fish', w=1.6, h=.55): g = G(); g.add(tube([(-w / 2 - .06, 0, 0), (w / 2 + .06, 0, 0)], .014, 7), 'wood', WALNUT, col=False); r = rect(n); q = grid(lambda u, v: ((u - .5) * w, -v * h, np.sin(u * 22) * .015 * v), 24, 3, w, h, two=True); m = len(q.P) // 2; U_ = np.tile(np.meshgrid(np.linspace(0, 1, 25), np.linspace(0, 1, 4))[0].ravel(), 2); V_ = np.tile(np.meshgrid(np.linspace(0, 1, 25), np.linspace(0, 1, 4))[1].ravel(), 2); q.T = np.stack([r[0] + (r[2] - r[0]) * U_, r[1] + (r[3] - r[1]) * V_], 1); q.uvfix = True; g.add(q, 'decal', col=False); return g

# ---------- 房子 ----------
def win_unit(w=1.2, h=1.2, lit=None, balcony=False, fr=WHITE):
    """外墙上的窗：窗框 + 亮灯的房间 + 玻璃反光。lit=None 随机"""
    g = G(); lit = (rnd() < .62) if lit is None else lit; n = f'win{int(rnd(0, 3.999))}' if lit else 'win_day'; g.b(w + .1, .06, .16, 'plain', fr, 0, -h / 2 - .05, .05, r=.008, col=False); g.b(w + .1, .05, .1, 'plain', fr, 0, h / 2, .03, r=.008, col=False); [g.b(.05, h, .1, 'plain', fr, s * (w / 2 + .02), -h / 2, .03, r=.008, col=False) for s in (-1, 1)]; g.add(decal(n, w, h, 1.5 if lit else .28), None, at=(0, 0, .012)); g.add(quad(w, h), 'glass', 0xd0e4ff, (0, 0, .03), col=False)
    if balcony: g.b(w + .9, .1, .8, 'concrete', CONC, 0, -h / 2 - .35, .42, r=.01); [g.b(.03, .85, .03, 'metal', 0x8a9a98, x, -h / 2 - .25, .8, col=False) for x in np.linspace(-w / 2 - .42, w / 2 + .42, 12)]; g.b(w + .9, .05, .06, 'metal', 0x8a9a98, 0, -h / 2 + .6, .8, r=.01, col=False); [g.b(.03, .85, .03, 'metal', 0x8a9a98, s * (w / 2 + .43), -h / 2 - .25, z, col=False) for s in (-1, 1) for z in (.2, .5)]
    return g
def laundry(w=1.6): g = G(); g.add(tube([(-w / 2, 0, 0), (w / 2, 0, 0)], .012, 6), 'metal', STEEL, col=False); [g.add(grid(lambda u, v, W=W, H=H: ((u - .5) * W, -v * H, np.sin(u * 7 + v * 2) * .02), 6, 4, W, H, two=True), 'fabric', c, (x, 0, 0), col=False) for x, W, H, c in ((-w * .34, .4, .55, 0xffffff), (0, .36, .62, 0x5a9ae0), (w * .32, .42, .42, 0xffc060))]; return g
def roof_gable(w, d, h=1.3, c=0x4a5a78, ov=.35, wallc=0xf0e4d0, wm='stucco', axis='x'):
    """人字顶。axis='x' 屋脊沿 x"""
    if axis == 'z': g = roof_gable(d, w, h, c, ov, wallc, wm); return G().add(g, None, ry=90)
    g = G(); W = w + ov * 2; s = math.atan2(h, d / 2) / D2R; L = math.hypot(h, d / 2) + ov
    for sg in (-1, 1): p = box(W, .12, L); q = p.xf(rotm(sg * s), (0, h - math.sin(s * D2R) * L / 2 + .06, sg * math.cos(s * D2R) * L / 2)); g.add(q, 'roof', c)
    g.add(cyl(.1, W + .05, 10), 'roof', shade(c, .85), (-W / 2 - .025, h + .1, 0), rz=-90, col=False); [g.add(prism([(-d / 2, 0), (d / 2, 0), (0, h)], .1, col=False), wm, wallc, (s2 * (w / 2 - .05), 0, 0), ry=90) for s2 in (-1, 1)]; [g.add(tube([(-W / 2, -.12, z * (d / 2 + ov * .92)), (W / 2, -.12, z * (d / 2 + ov * .92))], .05, 7), 'plain', shade(c, .7), col=False) for z in (-1, 1)]; return g
def house_box(w, d, h, c=0xf0e4d0, mat='stucco', base=0x9a9088, roof=0x4a5a78, rh=1.3, flat=False, axis='x', dens=1.0, skip=''):
    """房子的盒子 + 勒脚 + 屋顶（店面和窗户另外贴）。原点在地面中心"""
    g = G(); g.b(w, h, d, mat, c, 0, 0, 0, skip='y-' + skip, dens=dens); g.b(w + .06, .4, d + .06, 'stonewall', base, 0, 0, 0, skip='y-', dens=dens)
    if flat: g.b(w + .12, .5, d + .12, mat, shade(c, .92), 0, h - .1, 0, r=.02, dens=dens, skip='y-'); g.b(w - .3, .02, d - .3, 'concrete', 0xb8b4a8, 0, h + .4, 0, dens=.5)
    else: g.add(roof_gable(w, d, rh, roof, wallc=c, wm=mat, axis=axis), None, at=(0, h, 0), dens=dens)
    return g
def backdrop(w, d, h, c, lit=.5, roof=None):
    """远处的背景楼：便宜"""
    g = G(); g.b(w, h, d, 'stucco', c, 0, 0, 0, skip='y-', dens=.3); roof and g.add(roof_gable(w, d, 1.5, roof, wallc=c), None, at=(0, h, 0), dens=.3); not roof and g.b(w + .2, .3, d + .2, 'concrete', shade(c, .8), 0, h, 0, dens=.3)
    for (W_, sgn, ry, off) in ((w, 1, 0, d / 2), (w, -1, 180, d / 2), (d, 1, 90, w / 2), (d, -1, -90, w / 2)):
        n = max(1, int(W_ / 2.2))
        for i in range(n):
            for k in range(1, int(h // 2.7) + 1):
                x = (i + .5) * W_ / n - W_ / 2; y = k * 2.7 - 1.0; q = decal(f'win{int(rnd(0, 3.99))}' if rnd() < lit else 'win_day', 1.1, 1.2, 1.4 if rnd() < .8 else .4); g.add(q, None, at=(x, y, off + .01) if ry == 0 else (x, y, -off - .01) if ry == 180 else (off + .01, y, x) if ry == 90 else (-off - .01, y, x), ry=ry)
    return g
def shopfront(w, h=2.6, fr=0x4a3226, base=.45, door_x=None, doorw=.95, inner='wood', light=0xffe0a8, em=1.2, items=None):
    """木框玻璃店面，后面是一格浅浅的亮着灯的店内（深 .8）。朝 +z，原点在墙面底部中心"""
    g = G(); D_ = .85; g.b(w, .04, D_, inner, 0xd8a878, 0, 0, -D_ / 2, col=False); g.b(w, h, .05, 'plaster', 0xf6e4c4, 0, 0, -D_, col=False); [g.b(.05, h, D_, 'plaster', 0xf0dcb8, s * w / 2, 0, -D_ / 2, col=False) for s in (-1, 1)]; g.b(w, .05, D_, 'plaster', 0xfff4e0, 0, h - .05, -D_ / 2, col=False); g.b(w * .8, .03, .1, 'emit', light, 0, h - .1, -.3, em=5 * em, col=False)
    door_x = -w / 2 + doorw / 2 + .12 if door_x is None else door_x; [g.b(.09, h, .12, 'wood', fr, x, 0, 0, r=.01) for x in (-w / 2 + .045, w / 2 - .045)]; g.b(w, .12, .14, 'wood', fr, 0, h - .12, 0, r=.01); g.b(w, .06, .1, 'wood', fr, 0, 2.12, 0, r=.008, col=False)
    segs = [(-w / 2 + .09, door_x - doorw / 2), (door_x + doorw / 2, w / 2 - .09)]
    for x0, x1 in segs:
        L = x1 - x0
        if L < .1: continue
        g.b(L, base, .1, 'wood', fr, (x0 + x1) / 2, 0, 0, r=.008); n = max(1, int(round(L / .9))); [g.b(.045, h - .1, .07, 'wood', fr, x0 + L / n * i, 0, 0, r=.006, col=False) for i in range(n + 1)]; g.add(quad(L, h - base - .1), 'glass', 0xfff4e0, ((x0 + x1) / 2, base + (h - base - .1) / 2, .01), col=False)
    d = G(); [d.b(.07, 2.1, .05, 'wood', shade(fr, 1.25), s * (doorw / 2 - .035), 0, 0, r=.008, col=False) for s in (-1, 1)]; [d.b(doorw, hh, .05, 'wood', shade(fr, 1.25), 0, y, 0, r=.008, col=False) for y, hh in ((0, .3), (2.03, .08), (1.0, .05))]; d.add(quad(doorw - .1, 1.75), 'glass', 0xfff4e0, (0, 1.17, 0), col=False); d.add(tube([(doorw / 2 - .13, .85, .05), (doorw / 2 - .13, 1.25, .05)], .012, 7), 'metal', GOLD, col=False); g.add(d, None, at=(door_x, 0, .0))
    g.parts[0]['g'].col = cbox(w, h, .2, (0, h / 2 - .02, D_ / 2 - .05)); items and items(g, -D_ / 2); return g
def shelf_goods(g, w, h, z, kinds=('bag',), rows=4, x0=0, d=.3, c=0xf6f2ea, base=.12, em=0):
    """一面货架，摆满商品（图集贴片，便宜）"""
    m = 'plain'; g.b(w, .1, d, m, shade(c, .8), x0, 0, z, col=False); g.b(w, h, .03, m, c, x0, 0, z - d / 2, col=False); [g.b(.03, h, d, m, c, x0 + s * w / 2, 0, z, col=False) for s in (-1, 1)]; rh = (h - base) / rows
    for r in range(rows):
        y = base + r * rh; g.b(w, .02, d, m, c, x0, y - .02, z, col=False); g.b(w, .035, .008, m, pick([0xff6a5a, 0xffc040, 0x5ab0e8]), x0, y - .03, z + d / 2, col=False); k = kinds[r % len(kinds)]; x = -w / 2 + .05
        while x < w / 2 - .1:
            i = int(rnd(0, 11.99)); 
            if k == 'bag': ww = min(.2, rh * .72 * .76); q = decal(f'bag{i}', ww); [g.add(q, None, at=(x0 + x + ww / 2, y + ww * .66, z + d / 2 - .03 - j * .07), rx=-6, tag=None) for j in range(2)]; x += ww + .012
            elif k == 'can': rr = .034; q = lathe([(rr, 0), (rr, .15)], 10, col=False); R = rect(f'can{i % 8}'); q.T = np.stack([np.tile(np.linspace(R[0], R[2], 11), 2), np.repeat([R[3], R[1]], 11)], 1); q.uvfix = True; [g.add(q, 'decal', at=(x0 + x + rr, y, z + d / 2 - .06 - j * .09), col=False, dens=.5) for j in range(2)]; g.add(cyl(rr * .5, .05, 8), 'plain', pal2(i), (x0 + x + rr, y + .15, z + d / 2 - .06), col=False, dens=.4); x += rr * 2 + .012
            elif k == 'mag': q = decal(f'mag{i % 6}', .19); g.add(q, None, at=(x0 + x + .1, y + .13, z + d / 2 - .06), rx=-14); x += .205
            elif k == 'box': ww = rnd(.1, .18); hh = rnd(.1, rh * .7); g.b(ww, hh, d * .7, 'paper', pal2(i), x0 + x + ww / 2, y, z, col=False, dens=.6); g.add(decal('paw', ww * .5), None, at=(x0 + x + ww / 2, y + hh / 2, z + d * .35 + .002)); x += ww + .012
            elif k == 'bread': g.add(sphere(.06, 12, 8, .7), 'plain', pick([0xe8a24a, 0xd88a3a, 0xf0c878]), (x0 + x + .06, y + .04, z + d * .2), a=.7, col=False); x += .14
            elif k == 'plush': s = rnd(.34, .42); g.add(plush_panda(s, pick([0xe03a34, 0x3f8cf0, 0xffb030])), None, at=(x0 + x + .08, y, z), ry=rnd(-15, 15), dens=.6); x += .19
            elif k == 'lp': g.add(decal(f'lp{i % 4}', .28), None, at=(x0 + x + .15, y + .16, z + d / 2 - .05), rx=-10); x += .3
            elif k == 'book': ww = min(.5, w / 2 - x - .04); g.add(books(max(ww, .1), min(.24, rh * .8), d * .6), None, at=(x0 + x + ww / 2, y, z), col=False); x += ww + .01
    return g
def pal2(i): return [0xff5a5f, 0xffb01f, 0x35b36b, 0x2f8fe8, 0x9a5fe0, 0xff7fb0, 0x23c2c9, 0xf26a2e][i % 8]

# ---------- 神社 / 公园 ----------
def torii(w=3.4, h=3.6, c=0xe0442c): g = G(); [(g.add(cyl(.17, h, 18, .14), 'wood', c, (s * w / 2, 0, 0)), g.add(cyl(.21, .3, 18), 'plain', INK, (s * w / 2, 0, 0))) for s in (-1, 1)]; g.b(w + .7, .2, .16, 'wood', c, 0, h - .85, 0, r=.02); g.add(prism([(-w / 2 - .85, .1), (-w / 2 - .7, -.12), (w / 2 + .7, -.12), (w / 2 + .85, .1), (w / 4, .02), (-w / 4, .02)], .28), 'wood', c, (0, h - .02, 0)); g.add(prism([(-w / 2 - 1.0, .28), (-w / 2 - .88, .09), (-w / 4, .03), (w / 4, .03), (w / 2 + .88, .09), (w / 2 + 1.0, .28), (w / 4, .17), (-w / 4, .17)], .38), 'plain', INK, (0, h, 0)); g.b(.34, .5, .1, 'wood', 0xf4e0b8, 0, h - .68, 0, r=.01); g.add(decal('sg_star', .2), None, at=(0, h - .42, .052)); return g
def stone_lantern(em=5): g = G(); g.add(lathe([(0, 0), (.3, 0), (.3, .12), (.16, .2), (.12, .3), (.12, .85), (.24, .95), (.24, 1.02), (0, 1.02)], 6), 'rock', 0xd4d0c4); [g.b(.07, .3, .07, 'rock', 0xd4d0c4, x * .13, 1.02, z * .13) for x in (-1, 1) for z in (-1, 1)]; g.b(.2, .26, .2, 'emit', 0xffc070, 0, 1.04, 0, em=em, col=False); g.add(lathe([(0, 1.32), (.36, 1.32), (.3, 1.4), (.1, 1.56), (.07, 1.62), (.09, 1.7), (0, 1.78)], 6), 'rock', 0xc8c4b8); return g
def shrine_hall(w=6.4, d=4.8):
    """能走进去的拜殿：正面三开间（中间是赛钱箱，两边可以进），里面有神坛、大太鼓、小神轿、灯笼"""
    g = G(); W2 = 0xb5603c; IN = 0xf0d4a0; F = .62; g.b(w + 2.0, .5, d + 1.2, 'stonewall', 0xd0cabc, 0, 0, 0); g.b(w + 2.7, .12, d + 1.0, 'deck', 0xc89058, 0, .5, 0, r=.01); [g.b(.13, 2.35, .13, 'wood', W2, s * (w / 2 + 1.15), F, z, r=.015) for s in (-1, 1) for z in np.linspace(-d / 2 + .1, d / 2 - .1, 4)]; [g.b(.1, .14, d + .2, 'wood', W2, s * (w / 2 + 1.15), F + 2.35, 0, col=False) for s in (-1, 1)]; [g.b(.7, .3, .5, 'rock', 0xc8c4b8, s * (w / 2 + 1.62), 0, 0, r=.04) for s in (-1, 1)]; [g.b(w - .6, .155 * (k + 1), .32, 'stonewall', 0xd8d2c4, 0, 0, d / 2 + 1.62 - k * .31) for k in range(3)]; g.b(w - .3, .02, d - .3, 'tatami', 0xf2f0c8, 0, F, 0, col=False)
    for x in (-w / 2 + .1, -1.05, 1.05, w / 2 - .1): g.b(.2, 2.3, .2, 'wood', W2, x, F, d / 2 - .1, r=.02)
    for x in (-w / 2 + .1, w / 2 - .1): g.b(.2, 2.3, .2, 'wood', W2, x, F, -d / 2 + .1, r=.02); g.b(.16, 2.3, .16, 'wood', W2, x, F, 0, r=.02)
    g.b(w - .3, 2.3, .08, 'wood', IN, 0, F, -d / 2 + .1); [g.b(.08, 2.3, d - .3, 'wood', IN, s * (w / 2 - .1), F, 0) for s in (-1, 1)]; [g.add(shoji(1.0, 2.1), None, at=(s * (w / 2 - .62), F, d / 2 - .02 - .12)) for s in (-1, 1)]; g.b(w - .1, .08, d - .1, 'wood', 0xe8c890, 0, F + 2.42, 0, col=False)
    [g.b(.09, .14, d - .2, 'wood', W2, x, F + 2.28, 0, col=False) for x in np.linspace(-w / 2 + .9, w / 2 - .9, 5)]
    # 赛钱箱 + 护栏
    g.b(1.8, .62, .72, 'wood', 0xa86038, 0, .62, d / 2 + .1, r=.02); g.b(1.9, .07, .82, 'wood', WALNUT, 0, 1.2, d / 2 + .1, r=.012); g.b(1.66, .02, .58, 'plain', 0x14100c, 0, 1.262, d / 2 + .1, col=False); [g.b(1.7, .035, .05, 'wood', 0xb87848, 0, 1.27, d / 2 - .16 + i * .105, r=.008, col=False) for i in range(6)]; [g.b(.1, .62, .74, 'metal', GOLD, s * .86, .63, d / 2 + .1, r=.01, a=.7, col=False) for s in (-1, 1)]; g.add(decal('sg_panda', .32), None, at=(0, .94, d / 2 + .466))
    # 神坛：三层台阶、镜子、御币、大福熊猫神像
    zb = -d / 2 + .7; [g.b(2.9 - k * .5, .3, .95 - k * .28, 'wood', [W2, 0xc8744a, 0xe09a5a][k], 0, F + k * .3, zb - k * .12, r=.01) for k in range(3)]; g.add(plush_panda(1.9, 0xe03a34, 0xfaf4e4), None, at=(0, F + .9, zb - .26), col=False); g.add(torus(.36, .022, 40, 8), 'metal', GOLD, (0, F + 1.95, zb - .5), rx=90, col=False); g.add(disc(.35, 36), 'metal', 0xf8e8b0, (0, F + 1.95, zb - .505), rx=90, a=.35, col=False)
    for s in (-1, 1):
        g.add(lathe([(0, 0), (.07, 0), (.1, .1), (.05, .2), (.07, .26), (0, .26)], 16, col=False), 'plain', WHITE, (s * 1.12, F + .3, zb + .22), a=.3); g.add(plant_pot(.01, .02, 14, .42, .05, 0x3f9a50, 0xffffff, .5), None, at=(s * 1.12, F + .5, zb + .22), col=False); g.add(cyl(.035, .16, 12), 'plain', 0xfff4e0, (s * .72, F + .6, zb + .12), col=False); g.add(sphere(.022, 8, 6, 1.8), 'emit', 0xffb050, (s * .72, F + .795, zb + .12), em=12, col=False)
        g.add(tube([(s * .98, F + .3, zb + .1), (s * .98, F + 1.15, zb + .1)], .01, 5), 'wood', WALNUT, col=False); g.add(prism([(-.05, 0), (.05, 0), (.05, -.12), (.09, -.12), (.09, -.3), (0, -.3), (0, -.14), (-.05, -.14)], .004, col=False), 'paper', WHITE, (s * .98, F + 1.12, zb + .11), col=False)
        g.add(cyl(.17, .4, 14, .17, .05), 'emit', 0xffb868, (s * 1.7, F + 1.55, zb + .9), em=2.6, col=False); [g.add(cyl(.12, .04, 14), 'plain', INK, (s * 1.7, F + 1.55 + y, zb + .9), col=False) for y in (-.03, .4)]; g.add(tube([(s * 1.7, F + 2.0, zb + .9), (s * 1.7, F + 2.4, zb + .9)], .006, 5), 'fabric', 0xe8483a, col=False)
        g.add(decal(['ema0', 'ema2'][s > 0], .5), None, at=(s * (w / 2 - .15), F + 1.6, .5), ry=-90 * s)
    [g.b(.5, .06, .36, 'wood', 0xe8c890, x, F + .3, zb + .3, col=False) for x in (-.36, .36)]; [g.add(sphere(.055, 12, 8, .85), 'plain', 0xff9422, (.36 + (i % 3 - 1) * .1 * (1 if i < 3 else .5), F + .41 + (i // 3) * .07, zb + .3), col=False) for i in range(5)]; [g.add(sphere(r, 14, 9, .6), 'plain', 0xfffaf0, (-.36, F + y, zb + .3), col=False) for r, y in ((.14, .42), (.1, .53))]; g.add(sphere(.04, 10, 7), 'plain', 0xff9422, (-.36, F + .61, zb + .3), col=False)
    # 大太鼓（西侧）、小神轿（东侧）
    dr = G(); dr.add(lathe([(0, -.36), (.4, -.36), (.5, 0), (.4, .36), (0, .36)], 28, col=False), 'wood', 0x8a3a24, (0, 1.02, 0), rx=90); [dr.add(cyl(.395, .012, 30), 'paper', 0xfff2dc, (0, 1.02, s * .366), rx=90 * s, col=False) for s in (-1, 1)]; [dr.add(sphere(.018, 7, 5), 'metal', GOLD, (math.cos(t) * .41, 1.02 + math.sin(t) * .41, s * .32), col=False) for s in (-1, 1) for t in np.arange(0, 6.28, .33)]; [dr.b(.09, 1.0, .5, 'wood', 0xd8402f, s * .46, 0, 0, r=.02, col=False) for s in (-1, 1)]; dr.b(1.02, .1, .6, 'wood', 0xd8402f, 0, 0, 0, r=.02, col=False); dr.parts[0]['g'].col = cbox(1.0, 1.5, .8, (0, 1.02 - .27, 0)); g.add(dr, None, at=(-w / 2 + .75, F, -.35), ry=90)
    mk = G(); [mk.add(tube([(s * .3, .52, -.95), (s * .3, .52, .95)], .035, 8), 'wood', 0x1a1a20, col=False) for s in (-1, 1)]; mk.b(.72, .1, .72, 'plain', 0x1a1a20, 0, .56, 0, r=.01, a=.4, col=False); mk.b(.5, .42, .5, 'wood', 0xd8402f, 0, .66, 0, r=.01, col=False); [mk.b(.05, .42, .05, 'metal', GOLD, x * .26, .66, z * .26, col=False) for x in (-1, 1) for z in (-1, 1)]; mk.add(lathe([(0, 0), (.52, 0), (.46, .06), (.2, .2), (.08, .28), (0, .28)], 4, 45, 405, smooth=False, col=False), 'plain', 0x1a1a20, (0, 1.08, 0), a=.35); mk.add(plush_panda(.42, GOLD), None, at=(0, 1.33, 0), col=False); [mk.b(.12, .52, .12, 'wood', OAK, 0, 0, z, col=False) for z in (-.7, .7)]; [mk.b(.8, .1, .1, 'wood', OAK, 0, .4, z, col=False) for z in (-.7, .7)]; mk.parts[0]['g'].col = cbox(.8, 1.3, 1.9, (0, .65, 0)); g.add(mk, None, at=(w / 2 - .8, F, -.55))
    [g.add(cushion(0xd8402f, .5, .5), None, at=(x, F + .04, .55), col=False) for x in (-.6, .6)]
    # 梁、屋檐
    g.b(w + .2, .24, .2, 'wood', W2, 0, 2.92, d / 2 - .1, r=.02); g.b(w + .2, .24, .2, 'wood', W2, 0, 2.92, -d / 2 + .1, r=.02); [g.b(.12, .16, .5, 'wood', shade(W2, 1.1), x, 3.05, d / 2 + .1, r=.01, col=False) for x in np.linspace(-w / 2, w / 2, 11)]
    def slab(sg):
        def f(u, v): x = (u - .5) * (w + 3.4 - .5 * (1 - v)); t = v; y = 1.95 * (1 - t) ** 1.45 + .14 * np.abs(u - .5) ** 3 * 8 * t; z = sg * (t * (d / 2 + 1.35)); return (x, 3.14 + y, z)
        return grid(f if sg > 0 else (lambda u, v: f(1 - u, v)), 26, 14, w + 3.4, 3.8)
    for sg in (-1, 1): q = slab(sg); g.add(q, 'roof', 0x3f7a70, uvs=1.3); g.add(Geo(q.P - np.array([0, .14, 0]), -q.N, q.T, q.L * [-1, 1], q.K, q.F[:, ::-1]), 'wood', 0xd8a070)
    [g.add(prism([(-d / 2 - .1, 0), (d / 2 + .1, 0), (0, 1.75)], .08, col=False), 'wood', IN, (s * (w / 2 - .02), 3.1, 0), ry=90) for s in (-1, 1)]
    g.b(w + 3.0, .22, .3, 'roof', 0x356860, 0, 5.08, 0, r=.05); [g.add(prism([(-.06, 0), (.06, 0), (.28, .95), (.17, .95)], .1), 'wood', GOLD, (s * (w / 2 + 1.35), 5.12, 0), ry=90 if s > 0 else -90) for s in (-1, 1)]
    g.add(tube(bez((-1.6, 0, 0), (-.8, -.26, 0), (.8, -.26, 0), (1.6, 0, 0), n=16), .09, 9, taper=.7 + .5 * np.sin(np.linspace(0, math.pi, 17))), 'fabric', 0xf0dc9a, (0, 2.86, d / 2 + .06), col=False); [g.add(prism([(-.05, 0), (.05, 0), (.05, -.12), (.09, -.12), (.09, -.26), (0, -.26), (0, -.14), (-.05, -.14)], .004, col=False), 'paper', 0xffffff, (x, 2.7, d / 2 + .1), col=False) for x in (-1.15, -.72, .72, 1.15)]; return g
def shoji(w, h): g = G(); g.b(w, h, .03, 'paper', 0xfff6e4, 0, 0, 0); [g.b(.03, h, .045, 'wood', WALNUT, -w / 2 + w / 4 * i, 0, 0, col=False) for i in range(5)]; [g.b(w, .025, .045, 'wood', WALNUT, 0, h / 7 * i, 0, col=False) for i in range(8)]; return g
def temizu(): g = G(); [g.b(.12, 2.1, .12, 'wood', 0xa8623e, x * .85, 0, z * .55, r=.01) for x in (-1, 1) for z in (-1, 1)]; g.add(roof_gable(2.0, 1.3, .55, 0x3f7a70, .3, 0xa8623e, 'wood'), None, at=(0, 2.1, 0)); g.b(1.3, .62, .7, 'rock', 0xc4c0b4, 0, 0, 0, r=.05); g.b(1.12, .02, .54, 'water', 0x7ac0d0, 0, .61, 0, col=False); g.b(1.3, .05, .03, 'wood', 0xe0b878, 0, .68, .1, col=False); [(g.add(cyl(.04, .06, 12), 'wood', 0xe8c890, (x, .72, .1), col=False), g.add(tube([(x, .75, .1), (x + .02, .77, .48)], .008, 5), 'wood', 0xe8c890, col=False)) for x in (-.35, 0, .35)]; return g
def swing_set(): 
    g = G(); [g.add(tube([(s * 1.5, 0, z * .8), (s * 1.4, 2.4, 0)], .045, 9), 'plain', 0x3f8ad8, a=.6, col=True) for s in (-1, 1) for z in (-1, 1)]; g.add(tube([(-1.5, 2.4, 0), (1.5, 2.4, 0)], .05, 9), 'plain', 0xffc83a, a=.6, col=False); return g
def swing_seat(c=0xe8483a): g = G(); [g.add(tube([(s * .2, 0, 0), (s * .2, -1.92, 0)], .009, 5), 'metal', STEEL, col=False) for s in (-1, 1)]; g.b(.46, .035, .2, 'wood', c, 0, -1.95, 0, r=.012, col=False); return g
def slide(): 
    g = G(); [g.add(tube([(x * .3, 0, -.05), (x * .3, 2.4, -.05)], .032, 8), 'plain', 0xffc83a, a=.6) for x in (-1, 1)]; [g.add(tube([(x * .3, 0, -.9), (x * .3, 2.4, -.72)], .032, 8), 'plain', 0xffc83a, a=.6) for x in (-1, 1)]; [g.b(.6, .05, .1, 'plain', 0x3f8ad8, 0, .25 + k * .28, -.88 + k * .02, r=.01, col=False) for k in range(5)]; g.b(.7, .06, .75, 'plain', 0x3f8ad8, 0, 1.55, -.4, r=.01)
    def f(u, v): z = v * 2.7; y = 1.6 - 1.45 * (3 * v ** 2 - 2 * v ** 3) * .98; e = np.clip(np.abs(u - .5) * 2 - .72, 0, 1) / .28; return ((u - .5) * .74, y + e * .16, z)
    g.add(grid(f, 12, 14, .8, 3.2, two=True), 'metal', 0xff7a5a, a=.8); [g.add(tube(bez((x * .37, 2.35, -.4), (x * .37, 2.4, 0), (x * .37, 1.75, .25), n=6), .02, 7), 'plain', 0xffc83a, col=False) for x in (-1, 1)]; g.add(critter_head_panda(), None, at=(0, 2.75, -.4)); g.b(.86, .06, .8, 'plain', 0xff7a5a, 0, 2.42, -.4, r=.02, col=False); return g
def critter_head_panda(s=1.0): g = G(); g.add(sphere(.3, 24, 14, .88), 'plain', 0xffffff, a=.6, col=False); [(g.add(sphere(.11, 14, 9), 'plain', INK, (x * .22, .24, 0), a=.6, col=False), g.add(sphere(.08, 12, 8, 1.25), 'plain', INK, (x * .12, .02, .245), rz=x * 22, a=.6, col=False)) for x in (-1, 1)]; g.add(sphere(.03, 10, 6), 'plain', INK, (0, -.07, .29), col=False); return G().add(g, None, sc=s)
def spring_panda(c=0xffffff): g = G(); t = np.linspace(0, 12.56 * 1.5, 60); g.add(tube(np.stack([np.cos(t) * .1, t / 18.8 * .3, np.sin(t) * .1], 1), .016, 6), 'metal', 0x4a4a50, col=False); g.add(sphere(.26, 20, 12, .8), 'plain', c, (0, .52, -.05), sc=(.8, 1, 1.35), a=.5, col=False); g.add(critter_head_panda(.72), None, at=(0, .84, .26)); g.add(tube([(-.26, .72, .18), (.26, .72, .18)], .018, 7), 'plain', 0xffc83a, col=False); g.b(.24, .05, .24, 'plain', 0xe8483a, 0, .74, -.14, r=.02, col=False); g.parts[1]['g'].col = cbox(.5, .9, .8, (0, .45, 0)); return g
def stall(n='awning_red', c=0xe8483a, w=2.4):
    """夏日祭的摊子"""
    g = G(); [g.b(.07, 2.4, .07, 'wood', OAK, x * w / 2, 0, z * .7, r=.01) for x in (-1, 1) for z in (-1, 1)]; g.add(awning(w + .4, 1.0, n, .3), None, at=(0, 2.62, -.02)); g.add(awning(w + .4, .85, n, .3), None, at=(0, 2.62, .02), ry=180); g.b(w, .8, .7, 'wood', OAK, 0, 0, .45, r=.01); g.b(w + .06, .05, .8, 'wood', 0xf4e0b8, 0, .8, .45, r=.01); r = rect('white'); g.b(w, .42, .02, 'fabric', c, 0, .34, .82, col=False); [g.add(lantern('lantern_r' if i % 2 else 'lantern_w', .12, .26, 3.0 if i % 2 else 1.7), None, at=(-w / 2 + w / 4 * i, 2.2, 1.0)) for i in range(5)]; return g
def bus(c=0x3a9a6a):
    """小巴士：车门在 +x 侧。长沿 z"""
    g = G(); L, W, Hh = 6.4, 2.2, 2.7; g.b(W, Hh - .5, L, 'plain', 0xfaf6ea, 0, .42, 0, r=.16, s=3, a=.5); g.b(W + .02, .5, L - .3, 'plain', c, 0, .55, 0, r=.02, a=.5, col=False); g.b(W + .025, .06, L - .3, 'plain', 0xffc83a, 0, 1.08, 0, col=False)
    for s in (-1, 1):
        [g.add(decal('win1', .98, .86, 1.8), None, at=(s * (W / 2 + .012), 1.72, -L / 2 + .95 + k * 1.1), ry=90 * s) for k in range(5) if not (s > 0 and k == 3)]; [g.add(quad(.98, .86), 'glass', 0xd0e4ff, (s * (W / 2 + .024), 1.72, -L / 2 + .95 + k * 1.1), ry=90 * s, col=False) for k in range(5)]
        for z in (-L / 2 + 1.1, L / 2 - 1.3): g.add(cyl(.42, .24, 24, bev=.04), 'plain', 0x26262a, (s * (W / 2 - .12) - .12, .42, z), rz=-90, col=False); g.add(cyl(.2, .26, 16), 'metal', STEEL, (s * (W / 2 - .12) - .13, .42, z), rz=-90, col=False)
        [g.add(quad(W - .3, 1.05), 'glass', 0xc0d8f0, (0, 1.78, s * (L / 2 + .012)), ry=0 if s > 0 else 180, col=False)]; g.b(W - .3, 1.05, .01, 'plain', 0x2a3a4a, 0, 1.26, s * (L / 2 + .002), a=.2, col=False); [g.add(cyl(.12, .03, 18), 'emit', 0xfff0d0 if s > 0 else 0xff5a4a, (x * .75, .82, s * (L / 2)), rx=90 * s, em=7 if s > 0 else 3, col=False) for x in (-1, 1)]; g.add(decal('ledboard', 1.2, .22, 3), None, at=(0, 2.46, s * (L / 2 + .015)), ry=0 if s > 0 else 180)
    g.b(.02, 1.95, .95, 'plain', 0x3a2f28, W / 2 + .004, .45, -L / 2 + .95 + 3.3, col=False); g.add(decal('sg_panda', .42), None, at=(W / 2 + .035, .82, -1.4), ry=90); return g
def bus_door(): g = G(); [g.b(.05, 1.9, .05, 'plain', 0x3a9a6a, 0, 0, s * .45, r=.01, col=False) for s in (-1, 0, 1)]; g.b(.05, .06, .95, 'plain', 0x3a9a6a, 0, 1.86, 0, col=False); g.b(.05, .3, .95, 'plain', 0x3a9a6a, 0, 0, 0, r=.01, col=False); g.add(quad(.9, 1.6), 'glass', 0xe0f0ff, (.02, 1.1, 0), ry=90, col=False); return g
def kei_truck(c=0xf4f2ea):
    g = G(); g.b(1.42, .42, 3.2, 'plain', c, 0, .34, 0, r=.05, a=.4); g.b(1.4, 1.1, 1.15, 'plain', c, 0, .72, .98, r=.14, s=3, a=.4); g.b(1.3, .5, .02, 'plain', 0x24303c, 0, 1.2, 1.56, a=.15, rx=0, col=False); [g.b(.012, .44, .7, 'plain', 0x24303c, s * .7, 1.22, 1.0, a=.15, col=False) for s in (-1, 1)]; [g.b(.05, .3, 1.85, 'plain', c, s * .68, .74, -.62, r=.01, a=.4) for s in (-1, 1)]; g.b(1.4, .3, .05, 'plain', c, 0, .74, -1.55, r=.01, a=.4)
    [g.add(cyl(.27, .16, 20, bev=.03), 'plain', 0x26262a, (s * .62 - .08, .27, z), rz=-90, col=False) for s in (-1, 1) for z in (-1.0, 1.05)]; [g.add(cyl(.09, .02, 14), 'plain', 0xfff4d0, (s * .5, .62, 1.6), rx=90, a=.2, col=False) for s in (-1, 1)]; [g.b(.5, .32, .42, 'paper', 0xd8a868, x, .76, z, r=.004, ry=rnd(-8, 8)) for x, z in ((-.3, -.3), (.28, -.4), (0, -1.0))]; g.b(.44, .28, .38, 'paper', 0xe0b478, -.2, 1.08, -.36, r=.004, ry=9); return g
# ---------- 咕咕三家店共用 ----------
TEAL = 0x22b2a6
def dove3(s=1.0, c=0xffffff):
    g = G(); g.add(sphere(.3, 22, 14, .8), 'plush', c, (0, .34, 0), sc=(.85, 1, 1.25), col=False); g.add(sphere(.17, 18, 12), 'plush', c, (0, .68, .24), col=False); g.add(cyl(.045, .12, 12, .004), 'plain', 0xffa02a, (0, .66, .39), rx=90, col=False); [g.add(sphere(.022, 9, 6), 'plain', INK, (x * .1, .73, .36), a=.2, col=False) for x in (-1, 1)]
    [g.add(sphere(.24, 16, 10, .5), 'plush', shade(c, .86), (x * .23, .38, -.04), rz=x * 74, sc=(1, 1, 1.35), col=False) for x in (-1, 1)]; g.add(prism([(-.12, 0), (.12, 0), (.2, .3), (-.2, .3)], .05, col=False), 'plush', shade(c, .9), (0, .36, -.32), rx=-74, col=False); [g.add(tube([(x * .09, .12, .02), (x * .09, 0, .05)], .018, 6), 'plain', 0xffa02a, col=False) for x in (-1, 1)]; return G().add(g, None, sc=s)
def agent(k=0):
    """差评清零外勤小组的队员：企鹅，黑背心、战术头盔、墨镜、胸口的鸽子徽章"""
    g = G(); g.add(critter('penguin', 0x3a4460, 0x1e2230, None), None); g.add(lathe([(.285, .8), (.292, .86), (.25, 1.0), (.12, 1.07), (0, 1.08)], 26, col=False), 'plain', 0x2a2f40, a=.6, col=False); g.b(.12, .06, .08, 'plain', 0x3a4058, 0, .93, .27, r=.015, col=False); [g.b(.13, .075, .02, 'plain', 0x0a0c12, x * .1, .725, .272, r=.02, a=.08, col=False) for x in (-1, 1)]; g.b(.08, .015, .02, 'plain', 0x0a0c12, 0, .765, .28, col=False)
    g.b(.3, .24, .06, 'fabric', 0x2c3346, 0, .3, .2, r=.025, col=False); g.add(decal('squad', .15), None, at=(0, .43, .236)); [g.b(.07, .07, .05, 'fabric', 0x3a4460, x * .11, .27, .225, r=.015, col=False) for x in (-1, 1)]
    if k == 1: g.b(.2, .26, .02, 'plain', 0x16161c, .24, .28, .16, r=.01, ry=-20, col=False); g.add(decal('review5', .17, .1, 1.4), None, at=(.247, .41, .173), ry=-20)
    if k == 2: g.add(tube([(-.27, .02, .1), (-.27, 1.1, .1)], .014, 7), 'wood', 0xd8a868, col=False); g.add(sphere(.09, 12, 8, .8), 'plush', 0xff8ab0, (-.27, 1.12, .1), col=False)
    return g
