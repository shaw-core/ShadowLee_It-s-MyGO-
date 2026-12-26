"""家 · 地下影院：整面墙的大银幕、三级阶梯沙发座、放映窗、环绕音响、星空顶、小卖部。从后排进来，往上回一楼。"""
from street import *
from arcade import cab
from backstage import amp, guitar
def pool():
    g = G(); W, D = 2.2, 1.24; g.b(W, .2, D, 'wood', WALNUT, 0, .6, 0, r=.03); g.b(W - .24, .02, D - .24, 'fabric', 0x1f8f7a, 0, .785, 0, col=False); [g.b(.14, .6, .14, 'wood', shade(WALNUT, .8), x * (W / 2 - .16), 0, z * (D / 2 - .16), r=.02) for x in (-1, 1) for z in (-1, 1)]
    [g.add(cyl(.055, .006, 18), 'plain', 0x101014, (x * (W / 2 - .13), .803, z * (D / 2 - .13)), col=False) for x in (-1, 0, 1) for z in (-1, 1)]; [g.b(W - .3, .05, .05, 'wood', shade(WALNUT, 1.15), 0, .8, z * (D / 2 - .09), r=.012, col=False) for z in (-1, 1)]; [g.b(.05, .05, D - .3, 'wood', shade(WALNUT, 1.15), x * (W / 2 - .09), .8, 0, r=.012, col=False) for x in (-1, 1)]
    k = 0
    for r in range(4):
        for i in range(r + 1): g.add(sphere(.029, 14, 9), 'plain', [0xffc83a, 0x2f6fe0, 0xe8403a, 0x7a4ad0, 0xff8a2a, 0x2a9a5a, 0x9a2a3a, 0x1a1a20, 0xffc83a, 0x2f6fe0][k], (.42 + r * .051, .834, (i - r / 2) * .06), a=.15, col=False); k += 1
    g.add(sphere(.029, 14, 9), 'plain', WHITE, (-.5, .834, .06), a=.15, col=False); g.add(tube([(-1.35, .98, .22), (-.56, .845, .075)], .011, 7, taper=np.linspace(1.3, .6, 2)), 'wood', 0xe8c088, col=False); return g
def projector(): g = G(); g.b(.34, .12, .28, 'plain', 0xf4f4f8, 0, 0, 0, r=.03, a=.6, col=False); g.add(cyl(.045, .04, 18), 'plain', 0x16161c, (.17, .06, .05), rz=-90, a=.2, col=False); g.add(disc(.032, 16), 'emit', 0xcfe4ff, (.212, .06, .05), ry=90, rx=0, em=10, col=False); g.add(tube([(0, .12, 0), (0, .4, 0)], .015, 7), 'metal', STEEL, col=False); return g
def popcorn():
    g = G(); R_ = 0xe0342c; g.b(.6, .75, .5, 'plain', R_, 0, 0, 0, r=.02, a=.5); [g.add(cyl(.11, .03, 20), 'metal', GOLD, (s * .32, .11, .14), rz=90, col=False) for s in (-1, 1)]; g.b(.6, .04, .5, 'metal', GOLD, 0, .75, 0, r=.008, col=False); g.b(.56, .22, .46, 'plush', 0xfff0c0, 0, .79, 0, r=.06, s=3, col=False); [g.add(sphere(rnd(.018, .03), 8, 6), 'plush', pick([0xfff4d0, 0xffe8a8]), (rnd(-.24, .24), 1.0 + rnd(0, .04), rnd(-.19, .19)), col=False) for _ in range(46)]
    [g.add(quad(.56, .6), 'glass', 0xf0f8ff, p, ry=r, col=False) for p, r in (((0, 1.09, .245), 0), ((.295, 1.09, 0), 90), ((-.295, 1.09, 0), -90))]; [g.b(.025, .62, .025, 'metal', GOLD, x * .29, .78, z * .24, col=False) for x in (-1, 1) for z in (-1, 1)]; g.b(.68, .24, .56, 'plain', R_, 0, 1.4, 0, r=.05, a=.5, col=False); g.add(cyl(.09, .12, 18), 'metal', STEEL, (0, 1.24, 0), col=False); g.b(.5, .012, .4, 'emit', 0xffe0a0, 0, 1.39, 0, em=8, col=False); [g.add(sphere(.017, 8, 6), 'emit', 0xffd890, (-.28 + i * .08, 1.52, .285), em=7, col=False) for i in range(8)]; return g
def tubp(c=0xe8483a): g = G(); g.add(lathe([(0, 0), (.055, 0), (.08, .15), (.076, .15), (.05, .01), (0, .01)], 18, col=False), 'paper', c, col=False); [g.add(sphere(.02, 7, 5), 'plush', 0xfff0c0, (math.cos(i * 2.4) * .045 * (i % 3) / 2, .15 + rnd(0, .02), math.sin(i * 2.4) * .045 * (i % 3) / 2), col=False) for i in range(9)]; return g
def spk(h=.62, w=.3): g = G(); g.b(w, h, .26, 'plain', 0x1a1a22, 0, 0, 0, r=.02, a=.6, col=False); [(g.add(torus(r, .01, 22, 6), 'metal', STEEL, (0, y * h, .132), rx=90, col=False), g.add(disc(r, 22), 'plain', 0x0c0c12, (0, y * h, .131), rx=90, col=False)) for r, y in ((w * .33, .3), (w * .16, .72))]; return g
def build():
    a = Area('base', lm=2560, sun=(-14, 10, 10), spp=(16, 16, 176), outdoor=False); L, D, H = 14.0, 9.0, 5.7; NV, RD = 0x27305c, 0xa8242e; T = [(0, 5.4, 1.2), (5.4, 7.7, .8), (7.7, 10.0, .4), (10.0, 14.0, 0)]     # 从西（后排）往东（银幕）一级级低下去；z −9…0
    for x0, x1, y in T: a.b(x1 - x0, y + .1, D, 'fabric', 0x3a3f78, (x0 + x1) / 2, -.1, -D / 2, uvs=.5)
    for x, y in ((5.4, 1.0), (7.7, .6), (10.0, .2)):                                         # 两边走道的半级踏步 + 台口灯带
        for z in (-.65, -8.35): a.b(.36, y + .1, 1.3, 'fabric', 0x4a508c, x + .18, -.1, z, uvs=.5)
        a.add(led_strip(6.2, 0xffb060, 5), None, at=(x + .012, y + .13, -4.5), ry=90); [a.add(led_strip(1.2, 0x7ab0ff, 6), None, at=(x + .372, y - .03, z), ry=90) for z in (-.65, -8.35)]
    a.b(L + .2, .1, D + .2, 'plaster', 0x1c2248, L / 2, H, -D / 2, col=False); [a.add(sphere(rnd(.007, .016), 6, 4), 'emit', pick([0xfff4dc, 0xcfe0ff, 0xffffff]), (rnd(.6, 13.4), H - .004, rnd(-8.8, -.2)), em=rnd(3, 9), col=False) for _ in range(260)]
    a.add(wall(L + .12, H, .12), 'plaster', NV, (-.06, 0, .06), ry=0); a.add(wall(L + .12, H, .12), 'plaster', NV, (L + .06, 0, -D - .06), ry=180); a.add(wall(D + .24, H, .12, [(1.0, 1.2, 2.3, 3.4), (4.0, 3.5, 5.24, 4.2)]), 'plaster', NV, (-.06, 0, .12), ry=90); a.add(wall(D + .12, H, .12), 'plaster', 0x0e1024, (L + .06, 0, .06), ry=90)
    # 侧墙：吸音软包 + 壁灯 + 环绕音箱
    for s, z, ry in ((-1, -.045, 180), (1, -D + .045, 0)):
        for i in range(6): x = 2.2 + i * 1.95; y0 = 1.2 if x < 5.4 else .8 if x < 7.7 else .4 if x < 10 else 0; a.b(1.62, 2.7, .09, 'fabric', [0x3a4684, 0x46529a][i % 2], x, y0 + .55, z, r=.03, s=2, col=False); [a.b(.02, 2.7, .1, 'metal', GOLD, x + q * .84, y0 + .55, z, col=False) for q in (-1, 1)] if i % 2 == 0 else None
        for x, y in ((3.2, 3.2), (7.1, 2.9), (11.0, 2.5)):
            sc = G(); sc.add(lathe([(.02, 0), (.09, .16), (.13, .34), (.12, .34), (.08, .16), (0, .02)], 20, col=False), 'metal', GOLD, col=False); sc.add(sphere(.07, 14, 9), 'emit', 0xffd090, (0, .28, 0), em=6, col=False); a.add(sc, None, at=(x - .0, y, z * 1 + (-.12 if s < 0 else .12)), col=False); a.light(x, y + .55, z + (-.22 if s < 0 else .22), 0xffb870, 46, .1, halo=.4)
        for x, y in ((1.5, 3.9), (5.1, 3.7), (9.0, 3.4), (12.4, 3.2)): a.add(spk(), None, at=(x, y, z + (-.18 if s < 0 else .18)), ry=ry, rx=14, col=False)
    # 银幕 + 舞台 + 幕布
    a.b(.8, .32, 8.6, 'wood', 0x3a2a30, 13.6, 0, -4.5, r=.02); a.add(led_strip(8.4, 0xffb060, 5), None, at=(13.19, .3, -4.5), ry=90); a.b(.05, 4.7, 8.2, 'plain', 0x08080e, 13.95, .66, -4.5, col=False); a.dyn('screen', G().add(quad(8.0, 4.5), 'emit', 0x9fb8ff, em=.5, col=False), (13.915, 3.0, -4.5), -90)
    for s in (-1, 1): cz = -4.5 + s * 4.05; a.add(curtain(.95, 5.2, RD, folds=7, amp=.09), None, at=(13.6, .33, cz), ry=-90, col=False); a.add(spk(1.5, .5), None, at=(13.35, .32, -4.5 + s * 3.35), ry=-90) if False else None
    a.add(curtain(8.9, .62, RD, folds=36, amp=.07), None, at=(13.62, 5.06, -4.5), ry=-90, col=False); a.add(tube([(13.56, 5.08, -.1), (13.56, 5.08, -8.9)], .022, 8), 'metal', GOLD, col=False); [a.b(.5, 1.7, .5, 'plain', 0x14141c, 13.0, 0, z, r=.03, a=.6) for z in (-.55, -8.45)]; [(a.add(torus(r, .014, 26, 6), 'metal', STEEL, (12.74, y, z), rz=90, col=False)) for z in (-.55, -8.45) for r, y in ((.17, .5), (.12, .98), (.06, 1.36))]; a.b(1.1, .34, .4, 'plain', 0x14141c, 13.0, 0, -4.5, r=.03, a=.6)
    # 三排沙发（面朝东），扶手上有杯子和爆米花
    for j, (x, y) in enumerate(((4.3, 1.2), (6.75, .8), (9.05, .4))):
        for k, z in enumerate((-6.1, -2.9)): a.add(sofa(2.75, [0xc8402e, 0xd8653a, 0xb83a4a][j]), None, at=(x, y, z), ry=90); [a.add(cushion(c, .4, .4), None, at=(x - .08, y + .7, z + q), ry=90, rx=66) for c, q in ((([0xffd45a, 0x5ac0d8, 0xfff0d8][(j + k) % 3]), .98 if (j + k) % 2 else -.98),)]
        t = G(); t.add(cyl(.2, .5, 24, bev=.02), 'wood', WALNUT); t.add(tubp([0xe8483a, 0x3f8cf0, 0xffb03a][j]), None, at=(-.05, .5, .04)); t.c(.035, .13, 'paper', [0x3f8cf0, 0xe8483a, 0x5ab06a][j], .09, .5, -.06, col=False); a.place(t, x + .1, y, -4.5)
    a.place(plush_panda(.8, 0x3f8cf0), 9.1, .88, -7.05, 74); a.place(pouf(0xff9ac0, .46, .42), 11.3, 0, -3.2); a.place(pouf(0x5ab0a0, .46, .42), 11.5, 0, -5.6); a.add(rug(3.0, 2.2, 0x5a3a8a, 0xffc86a, True, 5), None, at=(11.5, 0, -4.4)); a.place(plush_panda(1.3), 11.6, 0, -4.45, 80)
    # 小卖部（西北角）
    Y = 1.2; g = G(); g.b(2.6, 1.02, .55, 'wood', WALNUT, 0, 0, 0, r=.02); g.b(2.7, .05, .68, 'terrazzo', 0xfaf0e0, 0, 1.02, .04, r=.012); g.add(led_strip(2.5, 0xffa04a, 7), None, at=(0, .985, .32)); [g.b(.4, .7, .02, 'plain', [0xe0342c, 0xfff4e0][i % 2], -1.05 + i * .42, .16, .285, col=False) for i in range(6)]; a.add(g, None, at=(2.55, Y, -7.1)); a.place(popcorn(), 1.75, Y, -8.55); a.place(vending(0xff6a9a), 3.95, Y, -8.55, 0); [a.place(tubp(c), 2.0 + i * .24, Y + 1.07, -7.1) for i, c in enumerate((0xe8483a, 0xffb03a, 0x3f8cf0))]; [a.c(.036, .14, 'paper', c, 3.0 + i * .13, Y + 1.07, -7.05, r2=.044, col=False) for i, c in enumerate((0x3f8cf0, 0xe8483a, 0x5ab06a))]
    sh = G(); [sh.b(1.5, .035, .26, 'wood', OAK, 0, y, 0, r=.006, col=False) for y in (1.5, 1.95)]
    for y in (1.535, 1.985):
        x = -.68
        while x < .66: r = rnd(.035, .05); h = rnd(.14, .24); sh.add(lathe([(0, 0), (r, 0), (r, h * .65), (r * .4, h * .8), (r * .4, h), (0, h)], 12, col=False), 'plain', pick([0xffb01f, 0x35b36b, 0x2f8fe8, 0xff7fb0, 0xe8483a, 0xf4f0e0]), (x, y, 0), a=.25, col=False); x += r * 2 + .05
    a.add(sh, None, at=(2.75, Y, -D + .15)); [a.place(pendant(0xffb03a, .16, 2.0, 9), x, H, -6.9) for x in (1.9, 3.2)]; [a.light(x, H - 2.15, -6.9, 0xffd09a, 40, .1, halo=.35) for x in (1.9, 3.2)]; a.light(2.4, Y + 2.2, -8.3, 0xffc890, 30, .2); a.dyn('clerk', critter('bear', 0xb98a5a, 0xe0342c, 'cap'), (2.55, Y, -7.75), 0, npc=1)
    # 放映窗、进门、海报灯箱
    a.b(.1, .7, 1.24, 'emit', 0xcfe0ff, -.2, 3.5, -4.5, em=1.1, col=False); a.add(casing(1.24, .7, GOLD, .16), None, at=(0, 3.5, -4.5), ry=90, col=False); a.place(projector(), .25, 3.62, -4.5); a.b(.4, .04, .5, 'wood', WALNUT, .2, 3.56, -4.5, col=False)
    a.add(casing(1.3, 2.2, GOLD, .18), None, at=(0, Y, -1.53), ry=90, col=False); [a.b(.3, .2 * (i + 1), 1.3, 'wood', 0xe0ac70, -.2 - i * .3, Y, -1.53) for i in range(5)]; [a.b(1.9, 3.2, .06, 'plaster', 0xfdf6ea, -1.0, Y, z, col=False) for z in (-.86, -2.2)]; a.b(.06, 2.4, 1.3, 'emit', 0xffe2b8, -1.75, Y + .9, -1.53, em=1.0, col=False); a.light(-.9, Y + 2.0, -1.53, 0xffe0b0, 40, .2); a.block(.1, 3, 1.4, -.65, Y, -1.53)
    for n, z in (('po_idol', -3.0), ('po_light', -5.95)): a.b(.06, 1.02, .76, 'metal', GOLD, .03, Y + .85, z, r=.012, col=False); a.add(decal(n, .66, glow=.5), None, at=(.068, Y + 1.36, z), ry=90); a.light(.5, Y + 2.1, z, 0xffd8a0, 16, .1)
    for x, z in ((2.2, -2.2), (2.2, -4.5), (5.0, -.8), (8.0, -8.0), (11.6, -1.4), (11.6, -7.6)): a.c(.07, .014, 'emit', 0xfff0d0, x, H - .015, z, em=9, col=False); a.light(x, H - .1, z, 0xffcfa0, 90, .08, 80, (x, 0, z))
    a.rectlight(7, H - .1, -D / 2, 11, 7, 0xb8c0ff, 150)
    a.probe(.8, 5.0, -6.2, -.8, 1.2, 1.1); a.probe(5.9, 7.4, -8.2, -.8, .8, 1.2); a.probe(8.2, 9.7, -8.2, -.8, .4, 1.2); a.probe(10.5, 12.6, -8.2, -.8, 0, 1.2)
    for n, p in dict(spawn=(1.0, Y, -1.6), exit=(.5, Y, -1.53), screen=(12.2, 0, -4.5), sofaIn=(7.6, .8, -2.9), sofaD=(6.85, .8, -2.35), sofaS=(6.85, .8, -3.45), bar=(2.55, Y, -6.35), pop=(1.75, Y, -7.7), vending=(3.95, Y, -7.6)).items(): a.spot(n, *p)
    a.meta = dict(beam=[(.42, 3.7, -4.45), 8.0, 4.5], refl=[dict(p=(8, 2.4, -4.5), a=(0, 0, -9), b=(14, 5.7, 0))], exp=dict(dusk=1.3, night=1.3, rain=1.3, festival=1.3)); return a
