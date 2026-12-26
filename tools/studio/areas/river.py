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
    def slope(x0, x1):
        g = grid(lambda u, v: (x0 + (x1 - x0) * u, -2.0 * (3 * v ** 2 - 2 * v ** 3) + .05 * np.sin(u * 40) * np.sin(v * 3), .2 - 4.4 * v), max(4, int((x1 - x0) / 1.4)), 8, x1 - x0, 4.8); a.add(g, 'grass', 0x86c44e); a.cols.append((np.array([[x0, 0, .2], [x1, 0, .2], [x1, -2, -4.2], [x0, -2, -4.2]], float), np.array([[0, 1, 2], [0, 2, 3]])))
    slope(-30, -1.2); slope(1.2, 30); [a.b(2.4, .16, .38, 'stonewall', 0xd8d0c0, 0, -.16 - .17 * k, .1 - k * .36) for k in range(12)]; a.b(2.4, .5, 4.4, 'stonewall', 0xb8b0a0, 0, -2.4, -2.0); [a.b(.2, .5, .5, 'concrete', CONC, s * 1.3, -.35 - k * .34, -.2 - k * .72) for k in range(6) for s in (-1, 1)]
    a.b(60, .3, 4.0, 'dirt', 0xd8c8a4, 0, -2.3, -6.0); a.b(60, .3, 1.6, 'sand', 0xe0d0a8, 0, -2.36, -8.5)
    a.add(grid(lambda u, v: ((u - .5) * 120, -2.34 + 0 * u, -8.4 - v * 26), 20, 8, 120, 26), 'water', 0x3a8aa8, col=False); a.b(120, .2, 34, 'sand', 0x6a8a80, 0, -3.4, -22, col=False, dens=.15)
    for _ in range(70): r = rnd(.1, .42); x = rnd(-26, 26); z = rnd(-9.6, -6.4); a.add(sphere(r, 9, 6, .62), 'rock', vary(0xc8c0b0, .16), (x, -2.02 if z > -8 else -2.24, z), ry=rnd(0, 360), sc=(1, 1, rnd(.7, 1.2)), col=r > .3 and abs(x) > 3)
    for i in range(5): a.add(sphere(.5, 12, 7, .5), 'rock', 0xc4bcac, (-6.5 + i * .3, -2.3, -10 - i * 1.5), col=False)
    a.block(60, 4, .3, 0, -3, -9.6); [a.block(.3, 4, 20, s * 17, -3, -3) for s in (-1, 1)]; a.block(60, 3, .3, 0, 0, 4.9)
    for x0, x1, z0, z1, y in ((-26, -1.6, -.4, 1.5, 0), (1.6, 26, -.4, 1.5, 0)): a.grass.append([x0, x1, z0, z1, y])
    a.meta_slopes = [[-26, -1.6], [1.6, 26]]
    # 堤上：长椅、路灯、樱花树、护栏
    a.place(bench(1.6), -5.2, 0, 1.0, 180); a.place(bench(1.6), 6.4, 0, 1.0, 180)
    for x, z, h, r, c in ((-9, 1.0, 5.6, 2.3, 0xffc6d6), (4.0, 1.2, 5.2, 2.1, 0xffd0de), (11, .9, 5.8, 2.4, 0xffc2d4), (-16, 1.2, 5.4, 2.2, 0xffccda), (18, 1.2, 5.2, 2.0, 0xffc6d6), (-23, 1, 5.6, 2.3, 0x86c456), (25, 1, 5.6, 2.3, 0x86c456)): a.place(tree(h, r, c, n=330, size=.55), x, 0, z)
    for x in (-12.4, -2.4, 7.9): a.place(street_lamp(3.8), x, 0, 4.4, 180); a.light(x, 3.35, 3.8, 0xffca88, 150, .12, halo=.7)
    a.place(bicycle(0xf0c040), -6.9, 0, 1.15, 12); a.place(vending(0x3f8cf0), 9.6, 0, 4.5, 180); a.light(9.6, 1.3, 3.7, 0xe8f2ff, 24, .3); a.place(aframe('sg_fish'), 10.6, 0, 4.3, 190)
    [a.add(fence(L, 1.0, 0x5a9a8a, int(L / .16)), None, at=(x, 0, 4.85)) for L, x in ((13, -8.5), (10, 5), (5.6, 14))]; st = G(); [st.b(2.6, .2, .36, 'stonewall', 0xd4ccbc, 0, -.2 * (k + 1), 5.1 + k * .34) for k in range(8)]
    # 芦苇
    for _ in range(170):
        x = rnd(-28, 28); z = rnd(-9.5, -8.3)
        if abs(x) < 3.4: continue
        h = rnd(.7, 1.5); q = leaf_blade(h, .03, rnd(.3, .8)); a.add(q, 'plain', vary(0x9ab050, .2), (x, -2.4, z), ry=rnd(0, 360), a=1.2, col=False, tag='nolm'); _ % 3 == 0 and a.add(sphere(.035, 7, 6, 2.6), 'plush', 0xc89a5a, (x, -2.3 + h * 1.05, z), col=False, tag='nolm')
    # 桥（左边远处）、对岸堤坝 + 电车线 + 住宅
    br = G(); br.b(4.2, .5, 34, 'concrete', 0xd8d4c8, 0, .3, 0); [br.b(3.4, 3.6, 1.2, 'concrete', 0xc8c4b8, 0, -3.2, z) for z in (-9, 2)]; [br.b(.14, .9, 34, 'plain', 0xe05a48, s * 2.0, .8, 0, col=False) for s in (-1, 1)]; a.add(br, None, at=(-25, 0, -14), col=False)
    a.add(grid(lambda u, v: ((u - .5) * 130, -2.6 + 3.4 * v, -34 - 5 * v), 30, 4, 130, 6), 'grass', 0x7ab84a, col=False, dens=.3); a.b(130, .4, 8, 'concrete', 0xc8c4b8, 0, .5, -43, col=False, dens=.3); [a.b(130, .08, .1, 'metal', 0x9a9a98, 0, .9, z, col=False, dens=.3) for z in (-41.6, -40.4)]
    for x in range(-60, 61, 12): a.b(.18, 5, .18, 'metal', 0x7a8a8a, x, .9, -42.4, col=False, dens=.5); a.b(.12, .12, 2.4, 'metal', 0x7a8a8a, x, 5.4, -41.4, col=False, dens=.5)
    a.add(wire((-62, 5.1, -41), (62, 5.1, -41), .1, .03), None)
    for i in range(22): w = rnd(6, 10); r = rnd() < .5; a.place(backdrop(w, 7, rnd(5.5, 8) if r else rnd(8, 20), pick([0xf0d8b8, 0xc8d8d8, 0xe8c0a8, 0xd8d0e0, 0xe8dcc0, 0xb8c8d8]), .55, pick([0x4a5a78, 0x8a4a3a, 0x3a6a5a]) if r else None), -66 + i * 6.3, .8, -52 - rnd(0, 7), dens=.6)
    for i in range(9): a.place(tree(6, 2.4, pick([0x6aa84a, 0x86c050, 0xffc8d8]), n=80, size=1.1), -56 + i * 14, .6, -36.8)
    for i in range(10): a.place(backdrop(rnd(6, 9), 7, rnd(5, 9), pick([0xf0d8b8, 0xc8d8d8, 0xe8c0a8]), .55, 0x4a5a78), -40 + i * 9, -2, 14, dens=.5)
    # 会开的电车
    tr = G()
    for c in range(4): q = G(); q.b(9.4, 2.5, 2.4, 'plain', 0xf4f0e6, 0, .5, 0, r=.14, a=.5, col=False); q.b(9.42, .4, 2.42, 'plain', 0xf08a3a, 0, 1.0, 0, r=.02, a=.5, col=False); [q.add(decal('win1', 1.0, .9, 3), None, at=(-3.9 + k * 1.3, 2.15, 1.215)) for k in range(7)]; tr.add(q, None, at=(c * 9.7, 0, 0))
    a.dyn('train', tr, (70, .95, -41))
    # 小船、飞石、灯笼
    bt = G(); bt.add(prism([(-1.4, 0), (1.2, 0), (1.7, .38), (-1.55, .38)], .7), 'wood', 0xb0703a, rx=0); bt.b(2.4, .05, .5, 'wood', OAK, -.1, .3, 0, col=False); a.add(bt, None, at=(5.6, -2.36, -9.2), ry=24, col=False); a.add(tube(bez((4.2, -2.2, -8.8), (4, -2.1, -8), (3.8, -2.0, -7.4), n=6), .014, 5), 'fabric', 0xe8dcc0, col=False); a.c(.06, .6, 'wood', WALNUT, 3.8, -2.05, -7.4)
    a.place(stone_lantern(), 2.0, -2, -5.0); a.light(2.0, -.85, -5.0, 0xffb060, 24, .12, halo=.4); npc = lambda n, g, x, y, z, r, **k: a.dyn(n, g, (x, y, z), r, npc=2, **k); npc('npc0', mascot(14, 1.25), 7.4, -2, -7.6, 180); a.add(tube([(7.5, -1.3, -7.8), (7.9, .2, -9.9)], .012, 5), 'wood', OAK, col=False); npc('npc1', mascot(8, 1.25), 0, 0, 0, 0, walk=[[-14, 3.6], [13, 3.6]])
    # 河滩篝火：粉丝团子围着火堆，小云飘在上面，小蝙蝠倒挂在樱花树枝上
    X, Z, Y = -9.4, -6.1, -2; a.add(sphere(.95, 26, 6, .06), 'dirt', 0x9a8468, (X, Y, Z), col=False); a.place(campfire(), X, Y, Z); a.block(1.3, .5, 1.3, X, Y, Z); a.dyn('fire', fire(), (X, Y + .08, Z), 0); a.light(X, Y + .75, Z, 0xff9a4a, 150, .22, halo=.9); a.light(X, Y + 1.5, Z, 0xffa860, 60, .5)
    for k, (dx, dz, ry) in enumerate(((0, 1.75, 0), (-1.85, .1, 90), (1.85, .1, 90))): a.place(log([2.3, 1.7, 1.7][k]), X + dx, Y, Z + dz, ry)
    for i, (k, dx, dz, r_, up, sc_) in enumerate(((3, -.68, 1.75, 180, .4, .8), (26, -1.85, .5, 90, .4, .8), (25, -1.85, -.32, 90, .4, .8), (9, -1.3, -1.35, 40, 0, .95), (23, 1.5, -1.3, -50, 0, .95), (4, 1.85, .45, -90, .4, .78))): npc(f'npc{i + 2}', mascot(k, sc_, True), X + dx, Y + up, Z + dz, r_)
    a.dyn('cloud', mascot(16, 1.0, True), (X - .3, Y + 2.7, Z - .5), 10); a.add(tube(bez((-9, 2.6, 1.0), (-8.7, 2.9, .2), (-8.2, 2.75, -.8), (-7.9, 2.6, -1.5), n=10), .05, 8, taper=np.linspace(1.2, .4, 11)), 'wood', 0x7a5238, col=False); a.dyn('bat', G().add(mascot(12, 1.05, True), None, rx=180, ry=180, at=(0, 0, 0)), (-8.25, 2.7, -.75), 180)
    for r in ((-14, 14, .5, 4.3, 0, 1.9), (-14, 14, -8, -4.4, -2, 1.9), (-1, 1, -4, 0, -1, 1.6)): a.probe(*r)
    for n, p in dict(spawn=(0, 0, 3.4), exit=(0, 0, 4.3), skip=(0, -2, -7.9), bench=(-5.2, 0, .55), seat=(-5.2, 0, 1.0), water=(0, -2.34, -14), fire=(X + .35, Y, Z + 1.15), log=(X + .35, Y + .4, Z + 1.72)).items(): a.spot(n, *p)
    a.meta = dict(refl=[dict(p=(0, 1.5, 0)), dict(p=(0, 0, -7))], planar=['water'], planarY=-2.34, planarAlways=1, shadowBox=[(-20, -3, -11), (20, 9, 6)]); return a
