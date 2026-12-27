"""河堤：草坡、石阶、浅滩，对岸有电车和住宅楼。+z 是镇子方向，河在 −z。"""
from mascot import *
def log(L=1.7, r=.2):
    """当凳子的原木"""
    g = G(); g.add(cyl(r, L, 18, bev=.012), 'wood', 0xb89468, (-L / 2, r, 0), rz=-90); [(g.add(disc(r * .94, 20), 'wood', 0xe8c088, (s_ * (L / 2 + .003), r, 0), rz=-90 * s_, col=False), g.add(torus(r * .55, .008, 20, 5), 'plain', 0xb8824a, (s_ * (L / 2 + .002), r, 0), rz=90, col=False)) for s_ in (-1, 1)]; g.parts[0]['g'].col = cbox(r * 2, L, r * 2, (0, L / 2, 0)); return g
def fire():
    """一团火：外橙内黄的水滴形火苗，一根高的带几根矮的"""
    T_ = [(0, 0), (.3, .03), (.46, .2), (.47, .42), (.36, .7), (.2, .98), (.08, 1.22), (0, 1.42)]; g = G()
    def drop(x, z, w, h, c, em, lean=0): P_ = [(a_ * w, b_ * h) for a_, b_ in T_]; q = G().add(lathe(P_, 16, col=False), 'emit', c, em=em, col=False); g.add(q, None, at=(x, .1, z), rz=lean, col=False)
    for x, z, w, h, l_ in ((0, 0, .62, .72, 0), (.2, .05, .4, .46, -13), (-.2, .06, .42, .52, 12), (.03, -.2, .4, .48, 0), (-.04, .2, .38, .4, 3)): drop(x, z, w, h, 0xff5a14, 1.7, l_); drop(x * 1.02, z + .02 * np.sign(z + .01), w * .74, h * .62, 0xff9a1e, 2.8, l_)
    [drop(math.cos(q_) * .3, math.sin(q_) * .3, .2, .26, 0xffd23c, 3.6) for q_ in np.arange(.4, 6.2, 1.047)]; return g
def campfire():
    g = G(); [g.add(sphere(rnd(.13, .19), 10, 7, .7), 'rock', vary(0xb8b0a8, .14), (math.cos(a_) * .62, .05, math.sin(a_) * .62), ry=rnd(0, 360), col=False) for a_ in np.arange(0, 6.28, .524)]; [g.add(tube([(math.cos(a_) * .5, .05, math.sin(a_) * .5), (-math.cos(a_) * .06, .36, -math.sin(a_) * .06)], .065, 9), 'wood', 0x7a4a30, col=False) for a_ in np.arange(.3, 6.28, 1.047)]; g.add(disc(.5, 24), 'emit', 0xff7a2a, (0, .035, 0), em=1.6, col=False); return g
def build():
    seed('river'); a = Area('river', lm=2048, sun=(-14, 10, 10), spp=(96, 64, 96)); a.chunk = 16
    # 堤顶小路 y=0；草坡降到 −2；河滩 −2；水面 −2.3
    a.b(60, .3, 3.2, 'paver', 0xe8dcc8, 0, -.3, 3.2); a.b(60, .3, 1.4, 'grass', 0x88c450, 0, -.3, .9)
    a.b(156, .2, 4.4, 'asphalt', 0xc8c8d0, 0, -.24, 7.0, col=False, dens=.5); a.b(156, .2, 9, 'paver', 0xe8dccc, 0, -.2, 13.7, col=False, dens=.3); [(a.b(48, .3, 3.2, 'paver', 0xe8dcc8, s * 54, -.3, 3.2, col=False, dens=.3), a.b(48, .3, 1.4, 'grass', 0x88c450, s * 54, -.3, .9, col=False, dens=.3)) for s in (-1, 1)]; [a.b(1.3, .004, .12, 'plain', 0xf4f0e4, -30 + i * 3.0, -.04, 7.0, col=False) for i in range(21)]; [a.b(.5, .004, 3.6, 'plain', 0xf4f0e4, -1.6 + i * .8, -.04, 7.0, col=False) for i in range(5)]
    def slope(x0, x1):
        g = grid(lambda u, v: (x0 + (x1 - x0) * u, -2.0 * (3 * v ** 2 - 2 * v ** 3) + .05 * np.sin(u * 40) * np.sin(v * 3), .2 - 4.4 * v), max(4, int((x1 - x0) / 1.4)), 8, x1 - x0, 4.8); a.add(g, 'grass', 0x86c44e); a.cols.append((np.array([[x0, 0, .2], [x1, 0, .2], [x1, -2, -4.2], [x0, -2, -4.2]], float), np.array([[0, 1, 2], [0, 2, 3]])))
    slope(-30, -1.2); slope(1.2, 30)
    # 上下游接着往远处铺：坡、河滩、沙边都不能断
    for s in (-1, 1):
        X0, X1 = (30, 78) if s > 0 else (-78, -30)
        a.add(grid(lambda u, v: (X0 + (X1 - X0) * u, -2.0 * (3 * v ** 2 - 2 * v ** 3) + .05 * np.sin(u * 60) * np.sin(v * 3), .2 - 4.4 * v), 22, 6, 48, 4.8), 'grass', 0x86c44e, col=False, dens=.25); a.b(48, .3, 4.0, 'dirt', 0xd8c8a4, s * 54, -2.3, -6.0, col=False, dens=.2); a.b(48, .3, 1.6, 'sand', 0xe0d0a8, s * 54, -2.36, -8.5, col=False, dens=.2); [a.place(tree(5.4, 2.2, c, n=110, size=.95), s * x, 0, 1.1, dens=.4) for x, c in ((34, 0xffc6d6), (42, 0xffd0de), (51, 0x86c456), (61, 0xffc6d6))]
    [a.b(2.4, .16, .38, 'stonewall', 0xd8d0c0, 0, -.16 - .17 * k, .1 - k * .36) for k in range(12)]; a.b(2.4, .5, 4.4, 'stonewall', 0xb8b0a0, 0, -2.4, -2.0); [a.b(.2, .5, .5, 'concrete', CONC, s * 1.3, -.35 - k * .34, -.2 - k * .72) for k in range(6) for s in (-1, 1)]
    a.b(60, .3, 4.0, 'dirt', 0xd8c8a4, 0, -2.3, -6.0); a.b(60, .3, 1.6, 'sand', 0xe0d0a8, 0, -2.36, -8.5)
    a.add(grid(lambda u, v: ((u - .5) * 156, -2.34 + 0 * u, -8.4 - v * 26), 26, 8, 156, 26), 'water', 0x3a8aa8, col=False); a.b(156, .2, 34, 'sand', 0x6a8a80, 0, -3.4, -22, col=False, dens=.15)
    for _ in range(70): r = rnd(.1, .42); x = rnd(-26, 26); z = rnd(-9.6, -6.4); a.add(sphere(r, 9, 6, .62), 'rock', vary(0xc8c0b0, .16), (x, -2.02 if z > -8 else -2.24, z), ry=rnd(0, 360), sc=(1, 1, rnd(.7, 1.2)), col=r > .3 and abs(x) > 3)
    # 飞石通到河中间的小洲：一棵樱花、一盏石灯笼
    for i in range(6): a.add(sphere(.52, 12, 7, .5), 'rock', 0xc4bcac, (-6.5 + i * .25, -2.3, -10 - i * 1.25), ry=i * 40, col=False)
    a.add(lathe([(3.1, 0), (2.7, .2), (1.9, .42), (.9, .55), (0, .6)], 30, col=False), 'grass', 0x86c44e, (-4.6, -2.45, -19.6), sc=(1.3, 1, .9), col=False); a.add(lathe([(3.5, 0), (3.1, .13), (0, .15)], 30, col=False), 'sand', 0xe0d0a8, (-4.6, -2.46, -19.6), sc=(1.3, 1, .95), col=False); a.place(tree(4.6, 2.0, 0xffc6d6, n=260, size=.55), -4.0, -1.9, -19.8); a.place(stone_lantern(), -6.0, -1.98, -18.8); a.light(-6.0, -.85, -18.8, 0xffb060, 24, .12, halo=.4)
    # 木码头和拴着的小船
    for k in range(9): a.b(1.3, .05, .34, 'deck', vary(0xd09460, .08), 6.6, -2.02, -8.5 - k * .37, r=.008, col=False)
    [a.add(cyl(.06, 1.1, 10), 'wood', WALNUT, (6.6 + s * .62, -3.0, z), col=False) for s in (-1, 1) for z in (-8.7, -10.1, -11.4)]; [a.add(cyl(.06, .5, 10), 'wood', WALNUT, (6.6 + s * .62, -2.0, -11.4), col=False) for s in (-1, 1)]
    a.block(60, 4, .3, 0, -3, -9.6); [a.block(.3, 4, 20, s * 17, -3, -3) for s in (-1, 1)]; a.block(60, 3, .3, 0, 0, 4.9)
    for x0, x1, z0, z1, y in ((-26, -1.6, -.4, 1.5, 0), (1.6, 26, -.4, 1.5, 0)): a.grass.append([x0, x1, z0, z1, y])
    a.meta_slopes = [[-26, -1.6], [1.6, 26]]
    # 堤上：长椅、路灯、樱花树、护栏
    a.place(bench(1.6), -5.2, 0, 1.0, 180); a.place(bench(1.6), 6.4, 0, 1.0, 180)
    for x, z, h, r, c in ((-9, 1.0, 5.6, 2.3, 0xffc6d6), (4.0, 1.2, 5.2, 2.1, 0xffd0de), (11, .9, 5.8, 2.4, 0xffc2d4), (-16, 1.2, 5.4, 2.2, 0xffccda), (18, 1.2, 5.2, 2.0, 0xffc6d6), (-23, 1, 5.6, 2.3, 0x86c456), (25, 1, 5.6, 2.3, 0x86c456)): a.place(tree(h, r, c, n=330, size=.55), x, 0, z)
    for x in (-12.4, -2.4, 7.9): a.place(street_lamp(3.8), x, 0, 4.4, 180); a.light(x, 3.35, 3.8, 0xffca88, 150, .12, halo=.7)
    a.place(bicycle(0xf0c040), -6.9, 0, 1.15, 12); a.place(vending(0x3f8cf0), 9.6, 0, 4.5, 180); a.light(9.6, 1.3, 3.7, 0xe8f2ff, 24, .3); a.place(aframe('sg_fish'), 10.6, 0, 4.3, 190)
    [a.add(fence(L, 1.0, 0x5a9a8a, int(L / .16)), None, at=(x, 0, 4.85)) for L, x in ((21.2, -12.0), (28.6, 15.7))]; [a.b(.2, 1.15, .2, 'stonewall', 0xd4ccbc, s * 1.4, 0, 4.85, r=.02) for s in (-1, 1)]
    for s in (-1, 1):       # 石阶两边的扶手
        a.add(tube([(s * 1.24, .95, .35), (s * 1.24, .95, .1), (s * 1.24, -1.05, -4.1), (s * 1.24, -1.05, -4.4)], .035, 8), 'wood', WALNUT, col=False); [a.add(tube([(s * 1.24, .95 - 2.0 * t, .1 - 4.2 * t), (s * 1.24, -.05 - 2.0 * t, .1 - 4.2 * t)], .026, 7), 'metal', 0x3a5a50, col=False) for t in (0, .33, .66, 1)]
    for _ in range(60): x = rnd(-24, 24); t = rnd(.12, .85); y = -2.0 * (3 * t ** 2 - 2 * t ** 3); abs(x) > 1.8 and (a.add(sphere(rnd(.14, .3), 9, 6, .8), 'grass', vary(0x6fae44, .12), (x, y + .04, .2 - 4.4 * t), col=False) if _ % 3 else [a.add(sphere(.045, 7, 5, .7), 'plush', pick([0xffffff, 0xffe066, 0xff9ac0]), (x + rnd(-.3, .3), y + .1, .2 - 4.4 * t + rnd(-.2, .2)), col=False, tag='nolm') for _k in range(5)])
    # 芦苇
    for _ in range(170):
        x = rnd(-28, 28); z = rnd(-9.5, -8.3)
        if abs(x) < 3.4: continue
        h = rnd(.7, 1.5); q = leaf_blade(h, .03, rnd(.3, .8)); a.add(q, 'plain', vary(0x9ab050, .2), (x, -2.4, z), ry=rnd(0, 360), a=1.2, col=False, tag='nolm'); _ % 3 == 0 and (a.add(sphere(.035, 7, 6, 2.6), 'plush', 0xc89a5a, (x, -2.3 + h * 1.05, z), col=False, tag='nolm'), a.add(tube([(x, -2.4, z), (x, -2.3 + h * 1.05, z)], .009, 5), 'plain', 0x8aa050, col=False, tag='nolm'))
    # 桥（左边远处）、对岸堤坝 + 电车线 + 住宅
    BZ0, BZ1 = 4.9, -40.0; by = lambda t: -.02 + 1.55 * np.sin(np.pi * t); br = G(); bz = lambda t: BZ0 + (BZ1 - BZ0) * t
    br.add(grid(lambda u, v: ((u - .5) * 4.6, by(v), bz(v)), 2, 26, 4.6, 45), 'asphalt', 0xc8c8d0, col=False); br.add(grid(lambda u, v: ((.5 - u) * 4.6, by(v) - .55, bz(v)), 2, 26, 4.6, 45), 'concrete', 0xc8c4b8, col=False)
    for s_ in (-1, 1):
        br.add(grid(lambda u, v: (s_ * 2.3 + 0 * u, by(v) - .55 * u, bz(v)), 1, 26, .6, 45, two=True), 'plain', 0xd84a3a, col=False); T_ = np.linspace(0, 1, 27); br.add(tube([(s_ * 2.25, by(t) + 1.0, bz(t)) for t in T_], .06, 7), 'plain', 0xe05a48, col=False); br.add(tube([(s_ * 2.25, by(t) + .55, bz(t)) for t in T_], .035, 6), 'plain', 0xe05a48, col=False); [br.b(.12, 1.05 if k % 6 else 1.35, .12, 'plain', 0xd84a3a if k % 6 else 0xf4e8d0, s_ * 2.25, by(k / 36), bz(k / 36), col=False) for k in range(37)]
        br.add(tube([(s_ * 1.9, -2.6 + 3.2 * np.sin(np.pi * q), -9.5 - 24.5 * q) for q in np.linspace(0, 1, 17)], .22, 8), 'plain', 0xc84234, col=False)
    [br.b(4.0, by((BZ0 - z) / (BZ0 - BZ1)) + 3.2, 1.3, 'concrete', 0xd8d4c8, 0, -3.6, z, col=False) for z in (-9.4, -34.0)]; a.add(br, None, at=(-25, 0, 0), col=False)
    a.add(grid(lambda u, v: ((u - .5) * 170, -2.6 + 3.4 * v, -34 - 5 * v), 36, 4, 170, 6), 'grass', 0x7ab84a, col=False, dens=.3); a.b(170, .4, 8, 'concrete', 0xc8c4b8, 0, .5, -43, col=False, dens=.3); a.b(170, .3, 26, 'grass', 0x88b858, 0, .3, -58, col=False, dens=.15); [a.b(130, .08, .1, 'metal', 0x9a9a98, 0, .9, z, col=False, dens=.3) for z in (-41.6, -40.4)]
    for x in range(-60, 61, 12): a.b(.18, 5, .18, 'metal', 0x7a8a8a, x, .9, -42.4, col=False, dens=.5); a.b(.12, .12, 2.4, 'metal', 0x7a8a8a, x, 5.4, -41.4, col=False, dens=.5)
    a.add(wire((-62, 5.1, -41), (62, 5.1, -41), .1, .03), None)
    for i in range(22): w = rnd(6, 10); r = rnd() < .5; a.place(backdrop(w, 7, rnd(5.5, 8) if r else rnd(8, 20), pick([0xf0d8b8, 0xc8d8d8, 0xe8c0a8, 0xd8d0e0, 0xe8dcc0, 0xb8c8d8]), .55, pick([0x4a5a78, 0x8a4a3a, 0x3a6a5a]) if r else None), -66 + i * 6.3, .8, -52 - rnd(0, 7), dens=.6)
    for i in range(9): a.place(tree(6, 2.4, pick([0x6aa84a, 0x86c050, 0xffc8d8]), n=80, size=1.1), -56 + i * 14, .6, -36.8)
    for i in range(10): a.place(backdrop(rnd(6, 9), 7, rnd(5, 9), pick([0xf0d8b8, 0xc8d8d8, 0xe8c0a8]), .55, 0x4a5a78), -40 + i * 9, 0, 14, dens=.5)
    # 会开的电车
    tr = G()
    for c in range(4): q = G(); q.b(9.4, 2.5, 2.4, 'plain', 0xf4f0e6, 0, .5, 0, r=.14, a=.5, col=False); q.b(9.42, .4, 2.42, 'plain', 0xf08a3a, 0, 1.0, 0, r=.02, a=.5, col=False); [q.add(decal('win1', 1.0, .9, 3), None, at=(-3.9 + k * 1.3, 2.15, 1.215)) for k in range(7)]; tr.add(q, None, at=(c * 9.7, 0, 0))
    a.dyn('train', tr, (70, .95, -41))
    # 小船、飞石、灯笼
    bt = G(); hull = lambda u, v: ((u - .5) * 3.0 * (1 - .1 * (1 - np.abs(2 * v - 1))), .46 * np.abs(2 * v - 1) ** 2.4 + .16 * (2 * u - 1) ** 4, (2 * v - 1) * .62 * np.maximum(.03, 1 - np.abs(2 * u - 1) ** 3.2) ** .7)
    bt.add(grid(hull, 22, 12, 3.2, 1.6, two=True), 'wood', 0xc07a3a, col=False); [bt.b(.26, .03, 1.02, 'wood', OAK, x, .3, 0, r=.008, col=False) for x in (-.55, .45)]; bt.add(tube([(-1.1, .42, .5), (.9, .5, .75)], .02, 7), 'wood', OAK, col=False); a.add(bt, None, at=(8.15, -2.5, -10.4), ry=78, col=False); a.add(tube(bez((7.22, -1.55, -11.4), (7.4, -1.9, -11.6), (7.7, -2.1, -11.7), n=6), .012, 5), 'fabric', 0xe8dcc0, col=False)
    a.place(stone_lantern(), 2.0, -2, -5.0); a.light(2.0, -.85, -5.0, 0xffb060, 24, .12, halo=.4); npc = lambda n, g, x, y, z, r, **k: a.dyn(n, g, (x, y, z), r, npc=2, **k); npc('npc0', mascot(14, 1.25), 7.4, -2, -7.48, 180); a.add(tube([(7.5, -1.3, -7.8), (7.9, .2, -9.9)], .012, 5), 'wood', OAK, col=False); npc('npc1', mascot(8, 1.25), 0, 0, 0, 0, walk=[[-14, 3.6], [13, 3.6]])
    # 河滩篝火：粉丝团子围着火堆，小云飘在上面，小蝙蝠倒挂在樱花树枝上
    X, Z, Y = -9.4, -6.1, -2; a.add(sphere(.95, 26, 6, .06), 'dirt', 0x9a8468, (X, Y, Z), col=False); a.place(campfire(), X, Y, Z); a.block(1.3, .5, 1.3, X, Y, Z); a.dyn('fire', fire(), (X, Y + .08, Z), 0); a.light(X, Y + .75, Z, 0xff9a4a, 150, .22, halo=.9); a.light(X, Y + 1.5, Z, 0xffa860, 60, .5)
    for k, (dx, dz, ry) in enumerate(((0, 1.75, 0), (-1.85, .1, 90), (1.85, .1, 90))): a.place(log([2.3, 1.7, 1.7][k]), X + dx, Y, Z + dz, ry)
    for i, (k, dx, dz, r_, up, sc_) in enumerate(((3, -.68, 1.75, 180, .4, .8), (26, -1.85, .5, 90, .4, .8), (25, -1.85, -.32, 90, .4, .8), (9, -1.3, -1.35, 40, 0, .95), (23, 1.5, -1.3, -50, 0, .95), (4, 1.85, .45, -90, .4, .78))): npc(f'npc{i + 2}', mascot(k, sc_, True), X + dx, Y + up, Z + dz, r_)
    a.dyn('cloud', mascot(16, 1.0, True), (X - .3, Y + 2.7, Z - .5), 10); a.add(tube(bez((-9, 2.6, 1.0), (-8.7, 2.9, .2), (-8.2, 2.75, -.8), (-7.9, 2.6, -1.5), n=10), .05, 8, taper=np.linspace(1.2, .4, 11)), 'wood', 0x7a5238, col=False); a.dyn('bat', G().add(mascot(12, 1.05, True), None, rx=180, ry=180, at=(0, 0, 0)), (-8.25, 2.7, -.75), 180)
    for r in ((-14, 14, .5, 4.3, 0, 1.9), (-14, 14, -8, -4.4, -2, 1.9), (-1, 1, -4, 0, -1, 1.6)): a.probe(*r)
    for n, p in dict(spawn=(0, 0, 3.4), exit=(0, 0, 4.3), skip=(0, -2, -7.9), bench=(-5.2, 0, .55), seat=(-5.2, 0, 1.0), water=(0, -2.34, -14), fire=(X + .35, Y, Z + 1.15), log=(X + .35, Y + .4, Z + 1.72)).items(): a.spot(n, *p)
    a.meta = dict(refl=[dict(p=(0, 1.5, 0)), dict(p=(0, 0, -7))], planar=['water'], planarY=-2.34, planarAlways=1, shadowBox=[(-20, -3, -11), (20, 9, 6)]); return a
