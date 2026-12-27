"""晾衣台：屋顶上的木平台，晾着宝蓝外套和奶油毛衣，能看见整个镇子。"""
from street import *
def build():
    a = Area('roof', lm=2048, sun=(-14, 10, 10), spp=(96, 64, 96)); a.b(6.4, .12, 4.4, 'deck', 0xd09a62, 0, -.12, 0)
    for x in np.linspace(-3.15, 3.15, 22): a.b(.05, .95, .05, 'wood', 0xf4ead8, x, 0, 2.15, r=.006, col=False)
    for s in (-1, 1): [a.b(.05, .95, .05, 'wood', 0xf4ead8, s * 3.15, 0, z, r=.006, col=False) for z in np.linspace(-2.1, 2.1, 15)]; a.b(.09, .06, 4.4, 'wood', OAK, s * 3.15, .95, 0, r=.012); a.block(.1, 2, 4.4, s * 3.15, 0, 0)
    a.b(6.4, .06, .09, 'wood', OAK, 0, .95, 2.15, r=.012); a.block(6.4, 2, .1, 0, 0, 2.15); a.block(6.4, 2, .1, 0, 0, -2.2)
    # 身后的二楼外墙和玻璃门
    a.b(9, 2.9, .2, 'siding', 0xd9c7a6, 0, -.2, -2.35); a.add(window(1.0, 2.05, 0xffffff, 1, 2, .14, sill=False), None, at=(-1.2, 1.03, -2.22)); a.add(decal('win0', .9, 1.95, 1.4), None, at=(-1.2, 1.03, -2.243)); a.add(casing(1.0, 2.07, OAK, .1), None, at=(-1.2, 0, -2.22)); a.add(win_unit(1.8, 1.3, True), None, at=(1.4, 1.45, -2.24)); a.add(roof_gable(9.4, 8, 1.7, 0x2f5fa8, .5), None, at=(0, 2.7, -6.2)); a.add(cyl(.09, .12, 12, .13), 'emit', 0xffd294, (-.2, 2.15, -2.18), em=7, col=False); a.light(-.2, 2.05, -1.9, 0xffc890, 60, .1, halo=.4)
    [a.add(prism([(-4.7, -.1), (4.7, -.1), (4.7, -1.9), (-4.7, -1.9)], .1, col=False), 'roof', 0x2f5fa8, (0, 0, 3.0), rx=-58) for _ in (0,)]
    # 晾衣架：衣服用会飘的布
    for x in (-.4, 2.6): a.add(tube([(x, 0, .6), (x, 2.0, .6)], .025, 8), 'metal', STEEL); [a.add(tube([(x, 0, .6), (x + math.cos(t) * .3, .02, .6 + math.sin(t) * .3)], .015, 6), 'metal', STEEL, col=False) for t in (.7, 2.2, 3.9, 5.4)]
    a.add(tube([(-.55, 1.92, .6), (2.75, 1.92, .6)], .016, 8), 'wood', 0xe8c890, col=False)
    def cloth(c, w, h, x, sleeve=True):
        """一件衣服：身子 + 两只袖子，领口挂在衣架上"""
        body = grid(lambda u, v: ((u - .5) * w * (.62 + .38 * np.clip(v * 5, 0, 1) + .08 * v), -v * h + .05 * np.abs(u - .5) * -2 * np.clip(1 - v * 5, 0, 1), np.sin(u * 9 + v * 3) * .025 * v + .03 * np.cos((u - .5) * 3.1)), 16, 14, w, h); al = lambda q: np.clip(-q[:, 1] / h, 0, 1) * .8; g = G().add(body, 'cloth_a', c, a=al, col=False)
        if sleeve: [g.add(grid(lambda u, v, s=s: (s * (w * .4 + v * w * .3 + (u - .5) * .17 * (1 - v * .15)), -.05 - v * h * .62 - abs(u - .5) * .02 * s, .02 + np.sin(u * 3.1) * .03), 6, 10, .17, h * .6), 'cloth_a', shade(c, .94), a=al, col=False) for s in (-1, 1)]; g.b(w * .3, .03, .03, 'cloth_a', shade(c, .8), 0, -.015, .02, a=0, col=False)
        a.dyn(f'cloth{len(a.dyns)}', g, (x, 1.8, .6)); a.add(tube(bez((x - w * .3, 1.77, .6), (x, 1.9, .6), (x + w * .3, 1.77, .6), n=6), .008, 5), 'plain', 0xffffff, col=False); a.add(tube(bez((x, 1.84, .6), (x, 1.95, .6), (x + .03, 1.94, .6), n=5), .004, 4), 'metal', STEEL, col=False)
    for c, w, h, x in ((0x2f62d8, .62, .85, -.05), (0xd6cbb8, .52, .6, .62), (0x2f62d8, .6, .8, 1.25), (0xd8d2c6, .46, .7, 1.85), (0xff9ab0, .3, .45, 2.35)): cloth(c, w, h, x, w > .35)
    # 坐垫、小桌、投影幕（夜里放照片）、花盆、灯串
    for c, x, z in ((0xff9a5a, -2.2, .7), (0x5aa8e8, -1.45, .95)): a.add(box(.5, .12, .5, .05, 3, .05), 'fabric', c, (x, .07, z)); 
    a.place(round_table(.3, .3), -1.9, 0, 1.45); a.place(kettle(0xf0b040), -1.82, .3, 1.4, 30, sc=.75); a.c(.032, .075, 'plain', 0xffffff, -2.02, .3, 1.52, r2=.037, a=.4, col=False); a.place(planter(1.0), 2.5, 0, -1.8); a.place(planter(1.2, 0x5a8ab0), 1.2, 0, -1.85); a.place(plant_pot(.16, .26, 14, .5, .07), 2.85, 0, 1.75); a.place(monstera(.8, 0xe87a4a), -2.8, 0, -1.7); pj = G(); pj.b(.3, .1, .22, 'plain', 0xf4f4f8, 0, 0, 0, r=.02); pj.add(cyl(.035, .03, 16), 'plain', 0x203040, (.07, .055, .11), rx=90, a=.2, col=False); a.place(stool(OAK, .4, .15), -1.0, 0, .1); a.place(pj, -1.0, .4, .1, 0 + 160)
    sc_ = G(); sc_.b(1.7, .06, .05, 'wood', OAK, 0, 1.75, 0, r=.01, col=False); sc_.b(1.62, 1.02, .006, 'fabric', 0xffffff, 0, .72, 0, col=False); [sc_.add(tube([(s * .83, 0, 0), (s * .83, 1.8, 0)], .02, 7), 'wood', OAK, col=False) for s in (-1, 1)]; a.add(sc_, None, at=(-2.0, 0, -1.75), ry=0)
    for x0, z0, x1, z1 in ((-3.1, 2.1, 3.1, 2.1), (-3.1, -2.1, -3.1, 2.1), (3.1, 2.1, 3.1, -2.1)):
        [a.add(tube([(x, .95, z), (x, 2.3, z)], .018, 6), 'wood', 0xf4ead8, col=False) for x, z in ((x0, z0), (x1, z1))]; a.add(wire((x0, 2.28, z0), (x1, 2.28, z1), .22, .005), None)
        n = int(math.hypot(x1 - x0, z1 - z0) / .42)
        for i in range(1, n): t = i / n; a.add(sphere(.032, 9, 7), 'emit', [0xffd890, 0xffb070][i % 2], (x0 + (x1 - x0) * t, 2.24 - 4 * t * (1 - t) * .22, z0 + (z1 - z0) * t), em=8, col=False)
        a.light((x0 + x1) / 2, 2.0, (z0 + z1) / 2, 0xffc080, 34, .3)
    # 镇子
    for i in range(46):
        x = rnd(-46, 46); z = rnd(9, 74); 
        if abs(x) < 6 and z < 13: continue
        far = z > 40; h = rnd(4.5, 7.5) if not far else rnd(6, 18); w = rnd(6, 9); a.place(backdrop(w, rnd(6, 8), h, pick([0xf0d8b8, 0xc8d8d8, 0xe8c0a8, 0xd8d0e0, 0xe8dcc0, 0xb8c8d8]), .55, pick([0x4a5a78, 0x8a4a3a, 0x3a6a5a, 0x5a4a58]) if not far and rnd() < .75 else None), x, -5.6, z, rnd(-8, 8), dens=.6)
    a.b(140, .1, 100, 'grass', 0x7a9a68, 0, -5.8, 40, col=False, dens=.08); [a.place(tree(5.5, 2.2, pick([0x6aa84a, 0xffc8d8, 0x88c050]), n=70, size=1.1), rnd(-26, 26), -5.6, rnd(8, 30)) for _ in range(12)]
    # 左右两边的邻居：近处一排带屋顶的小楼和院子里的树，后面再一排高一点的
    for s_ in (-1, 1):
        for i, (x, z, w, h, c, r) in enumerate(((12.5, -4.5, 7.5, 5.4, 0xe8c8a8, 0x8a4a3a), (13.5, 4.2, 7, 6.2, 0xc8dcd8, 0x4a5a78), (23, -8, 8, 8.6, 0xe0d4e4, None), (22, 1.5, 8, 7.2, 0xf0dcb8, 0x3a6a5a), (24, 11, 8, 9.4, 0xc4d0dc, None))): a.place(backdrop(w, 7, h, c if s_ < 0 else shade(c, .94), .5, r), s_ * x, -5.7, z + s_ * .8, -90 * s_ + rnd(-5, 5), dens=.6)
        [a.place(tree(rnd(4.4, 5.2), 1.7, c, n=70, size=.9), s_ * x, -5.7, z) for x, z, c in ((6.6, -1.6, 0x6aa84a), (7.6, 1.9, 0xffc8d8), (7.2, 5.4, 0x88c050))]; a.place(hedge(9, 1.1, .7), s_ * 5.4, -5.7, 1, 90)
    a.b(60, .04, 4.2, 'asphalt', 0x8a8c94, 0, -5.72, 7.6, col=False, dens=.1)
    P = [(-14, 9), (2, 10.5), (18, 9.5)]; [a.place(utility_pole(9.4), x, -5.6, z) for x, z in P]; [a.add(wire((P[i][0], 3.4 + k * .5, P[i][1]), (P[i + 1][0], 3.4 + k * .5, P[i + 1][1]), .8), None) for i in (0, 1) for k in (0, 1)]
    a.probe(-2.8, 2.8, -1.9, 1.9, 0, 1.2); S = dict(spawn=(-1.2, 0, -1.4), exit=(-1.2, 0, -1.7), cushion=(-1.8, 0, .85), laundry=(1.0, 0, 1.1), screen=(-2.0, 1.24, -1.74)); [a.spot(k, *v) for k, v in S.items()]
    a.meta = dict(refl=[dict(p=(0, 1.6, 0))], shadowBox=[(-7, -3, -4), (7, 6, 7)]); return a
