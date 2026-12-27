"""咕咕火葬场：布置得像一间温馨的面包房。大砖炉、烤红薯、送别花束、饼干罐。「老板是谁」这件事谁都不说。"""
from mascot import *
from cafe import cup
def potato(cut=False):
    g = G(); g.add(sphere(.06, 16, 10, .8), 'plain', 0x9a3a5a, sc=(1.9, 1, 1), a=.9, col=False)
    if cut: g.add(sphere(.052, 14, 9, .75), 'plain', 0xffc040, (.07, .012, 0), sc=(.9, 1, 1), a=.7, col=False)
    return g
def urn(c=0xf4e8d8, k=0): g = G(); g.add(lathe([(0, 0), (.07, 0), (.11, .06), (.125, .16), (.09, .25), (.07, .27), (0, .27)], 24, col=False), 'plain', c, a=.35, col=False); g.add(lathe([(.078, .27), (.082, .29), (.03, .33), (0, .335)], 22, col=False), 'plain', shade(c, .8), a=.35, col=False); g.add(sphere(.018, 10, 7), 'metal', GOLD, (0, .35, 0), col=False); g.add(decal(['paw', 'sg_star', 'sg_cup'][k % 3], .1), None, at=(0, .15, .126), col=False); return g
def oven():
    """大砖炉：圆拱炉口，里面一团火（火焰单独做成会动的）"""
    g = G(); BR = 0xd08870; W, H_ = 3.0, 2.5; R_ = .62; pts = [(-W / 2, 0), (-R_, 0), (-R_, .95)] + [(math.cos(q) * R_, .95 + math.sin(q) * R_) for q in np.linspace(math.pi, 0, 17)[1:]] + [(R_, 0), (W / 2, 0), (W / 2, H_), (-W / 2, H_)]
    g.add(prism(pts, .5, col=False), 'brick', BR, (0, 0, .35)); g.b(W, H_, .1, 'brick', 0x5a3028, 0, 0, -.75, col=False); [g.b(.1, 1.7, 1.0, 'brick', 0x6a3a30, s * (R_ + .05), 0, -.35, col=False) for s in (-1, 1)]; g.b(1.3, .1, 1.0, 'brick', 0x6a3a30, 0, 1.6, -.35, col=False); g.b(1.25, .42, .95, 'brick', 0x8a4a3a, 0, 0, -.3, col=False)
    [g.add(box(.17, .24, .56, .02, 2, col=False), 'plain', [0xf6ead8, 0xe8d4b8][i % 2], (math.cos(q) * (R_ + .1), .95 + math.sin(q) * (R_ + .1) - .0, .36), rz=math.degrees(q) - 90, col=False) for i, q in enumerate(np.linspace(0, math.pi, 13))]; g.b(W + .2, .14, .7, 'plain', 0xf6ead8, 0, H_, .34, r=.03, col=False)
    [g.add(tube([(x, .5, -.1), (x + .1 * s, .56, -.6)], .06, 9), 'wood', 0x5a3428, col=False) for x, s in ((-.3, 1), (0, -1), (.3, 1))]; g.parts[0]['g'].col = cbox(W, H_, 1.3, (0, H_ / 2, -.45)); return g
def fire():
    g = G()
    for r, c, em in ((1, 0xff6a1a, 2.4), (.66, 0xffb02a, 4.0), (.36, 0xfff0a0, 7)):
        g.add(sphere(.24 * r, 16, 14, 1.7), 'emit', c, (0, .3 * r, .06 * (1 - r)), em=em, sc=(1, 1, .6), col=False); [g.add(sphere(.13 * r, 12, 10, 2.0), 'emit', c, (s * .24, .2 * r, .08 * (1 - r)), rz=-s * 8, em=em, sc=(1, 1, .6), col=False) for s in (-1, 1)]
    return g
def bouquet(c=0xff8ab0): g = G(); g.add(cyl(.02, .3, 10, .1), 'paper', 0xf4ecd8, col=False); [g.add(sphere(.045, 9, 7, .8), 'plush', [c, 0xffffff, 0xffd86a][i % 3], (math.cos(i * 2.4) * .035 * (i ** .5), .33 + rnd(0, .03), math.sin(i * 2.4) * .035 * (i ** .5)), col=False) for i in range(11)]; [g.add(leaf_blade(.18, .03, .5), 'plain', 0x4a9a50, (0, .26, 0), ry=i * 72, rx=30, col=False) for i in range(5)]; return g
def build():
    a = Area('crema', lm=2048, sun=(-14, 10, 10), spp=(32, 24, 192), outdoor=False); W, D, H = 9.6, 7.8, 3.5; CR, PL = 0xfaeeda, 0x6a4a6a     # x −4.8…4.8  z −3.9…3.9；门在东边（+x）
    a.b(W, .1, D, 'floor', 0xc08858, 0, -.1, 0); a.b(W + .2, .1, D + .2, 'plaster', 0xfff4e4, 0, H, 0, col=False); [a.b(.16, .2, D, 'wood', WALNUT, x, H - .2, 0, col=False) for x in (-3.2, -1.6, 0, 1.6, 3.2)]
    a.add(wall(W + .12, H, .12), 'plaster', CR, (-W / 2 - .06, 0, -D / 2 - .06)); a.add(wall(W + .12, H, .12, [(1.6, 1.0, 3.2, 2.6), (6.4, 1.0, 8.0, 2.6)]), 'plaster', CR, (W / 2 + .06, 0, D / 2 + .06), ry=180); a.add(wall(D + .12, H, .12), 'plaster', CR, (-W / 2 - .06, 0, D / 2 + .06), ry=90); a.add(wall(D + .12, H, .12, [(D / 2 - .84, 0, D / 2 + .96, 2.4)]), 'plaster', CR, (W / 2 + .06, 0, -D / 2 - .06), ry=-90)
    [a.b(W, .95, .04, 'wood', PL, 0, 0, z, r=.008, col=False) for z in (-D / 2 + .02, D / 2 - .02)]; a.b(.04, .95, D, 'wood', PL, -W / 2 + .02, 0, 0, r=.008, col=False); [a.b(.04, .95, 3.0, 'wood', PL, W / 2 - .02, 0, s * 2.4, r=.008, col=False) for s in (-1, 1)]
    for x in (W / 2 + .06 - 2.4, W / 2 + .06 - 7.2): a.place(window(1.6, 1.6, WALNUT, 2, 2, .1), x, 1.8, D / 2 + .06, 180); [a.add(curtain(.4, 2.0, 0xf0a0b8, folds=4, amp=.05), None, at=(x + s * .95, .8, D / 2 - .06), ry=180, col=False) for s in (-1, 1)]
    a.off = (0, .8); a.b(20, .02, 6, 'paver', 0xecdcc8, 0, -.12, 6.4); a.b(22, 5, .1, 'stucco', 0xf0d0b0, 0, -.1, 9.5, col=False); a.off = (1.0, 0); a.b(8, .02, 12, 'paver', 0xecdcc8, 8, -.12, 0); a.b(.1, 5, 14, 'stucco', 0xe8c8b8, 11, -.1, 0, col=False); a.light(0, 3.4, 6.5, 0xffe0b8, 90, .5); a.light(6.5, 3.0, 0, 0xffe0b8, 70, .4)
    a.off = (0, 0); [a.b(.06, 2.3, .82, 'wood', 0x5a3a4a, W / 2 + .5, 0, s * 1.24, r=.02, ry=s * 62, col=False) for s in (-1, 1)]; a.add(casing(1.8, 2.4, WALNUT, .18), None, at=(W / 2 + .06, 0, -.0), ry=90, col=False); a.block(.1, 3, 2, W / 2 + .2, 0, 0)
    # 大砖炉（西墙中间）、火、柴
    a.place(oven(), -W / 2 + .85, 0, 0, 90); a.dyn('fire', fire(), (-W / 2 + .5, .5, 0), 90); a.light(-W / 2 + 1.0, 1.0, 0, 0xff9a4a, 80, .2, halo=.6); a.light(-W / 2 + 1.9, 1.3, 0, 0xffa860, 30, .3); wd = G(); [wd.add(cyl(.07, .6, 12), 'wood', pick([0x9a6a44, 0x8a5a38]), (-.3, .08 + (i // 4) * .13, -.22 + (i % 4) * .15 + (i // 4 % 2) * .06), rz=-90, col=False) for i in range(12)]; a.off = (-.95, -.6); a.place(wd, -3.1, 0, -2.25, 0); a.block(.7, .5, .7, -3.1, 0, -2.25); a.off = (0, 0)
    a.add(decal('gg_fire', .8, glow=1.1), None, at=(-W / 2 + 1.47, 2.05, 0), ry=90)
    # 炉口的烤架：一排红薯
    a.off = (-.8, .4); rk = G(); rk.b(1.1, .04, .5, 'metal', INK, 0, .78, 0, r=.01, col=False); [rk.b(.04, .78, .04, 'metal', INK, sx * .5, 0, sz * .2, col=False) for sx in (-1, 1) for sz in (-1, 1)]; [rk.add(potato(i % 3 == 1), None, at=(-.4 + (i % 4) * .27, .87, -.12 + (i // 4) * .22), ry=70 + i * 13, col=False) for i in range(8)]; rk.parts[0]['g'].col = cbox(1.1, .1, .5, (0, .4, 0)); a.place(rk, -1.75, 0, 1.5, 90); a.dyn('yam', potato(True), (-1.75, .9, 1.0), visible=False)
    # 接待台（企鹅，黑领结）、饼干罐架、长椅、花
    a.off = (.3, -.7); c = G(); c.b(2.2, .98, .55, 'wood', PL, 0, 0, 0, r=.015); c.b(2.3, .05, .7, 'terrazzo', 0xfdf4ea, 0, .98, .03, r=.012); [c.b(.6, .62, .02, 'wood', shade(PL, 1.2), -.7 + i * .7, .18, .285, r=.008, col=False) for i in range(3)]; a.place(c, 1.0, 0, -1.95); a.place(bouquet(), .25, 1.03, -1.95); a.place(urn(0xf4b8c8, 0), 1.75, 1.03, -1.95); a.add(sphere(.05, 14, 8, .8), 'metal', GOLD, (.95, 1.035, -1.78), col=False); a.dyn('keeper', mascot(4, 1.2), (1.0, .62, -2.72), 0, npc=2); a.b(1.4, .62, .8, 'wood', OAK, 1.0, 0, -2.75, col=False)
    a.off = (.3, 0); s_ = G(); [s_.b(3.0, .04, .3, 'wood', WALNUT, 0, y, 0, r=.006, col=False) for y in (1.55, 2.1)]; [s_.add(urn([0xf4e8d8, 0xb8d8e8, 0xf4b8c8, 0xc8e0b8, 0xe0c8f0][(i + j) % 5], i + j), None, at=(-1.3 + i * .44, y, 0), ry=rnd(-10, 10), col=False) for j, y in enumerate((1.59, 2.14)) for i in range(7)]; a.add(s_, None, at=(1.3, 0, -D / 2 + .17)); a.light(1.3, 2.75, -3.1, 0xffd8a8, 38, .15); a.add(led_strip(2.9, 0xffc890, 4), None, at=(1.3, 2.08, -D / 2 + .28))
    a.off = (.6, .5)
    for z in (1.0, 2.2): a.place(bench(1.6, 0x8a5a4a, 0x4a3a4a), 1.9, 0, z, 180)
    a.off = (0, 0); [a.place(planter(.9, 0xd88a6a), x, 0, 3.62) for x in (-4.0, 4.1)]; a.place(plant_pot(.2, .34, 16, .6, .08, pot=0xf4b8c8), 4.35, 0, -3.45); a.add(rug(3.2, 3.2, 0xc85a6a, 0xffe4c0, True, 4), None, at=(-.2, 0, .3)); [a.place(pendant(0xffe4d0, .22, .8, 8), x, H, z) for x, z in ((1.2, -1.6), (2.4, 2.0), (-1.0, 1.9))]; [a.light(x, H - 1.0, z, 0xffd8a8, 116, .15) for x, z in ((1.2, -1.6), (2.4, 2.0), (-1.0, 1.9))]; [a.add(frame(n, .44, WALNUT), None, at=(x, 1.9, D / 2 - .012), ry=180) for n, x in (('art_dusk', 0), ('art_orange', -.75))]; [a.add(decal('jinqi' + str(i), .44), None, at=(W / 2 - .008, 2.1, 1.9 + i * .6), ry=-90) for i in range(3)]
    # 一箱等着处理的一星差评
    bx = G(); bx.b(.55, .4, .45, 'paper', 0xc99a5e, 0, 0, 0, r=.01, col=False); [bx.add(decal('review1', .34, .19), None, at=(-.1 + i * .06, .46 + i * .02, -.08 + i * .06), rx=-16, ry=i * 9 - 12, col=False) for i in range(4)]; bx.parts[0]['g'].col = cbox(.55, .4, .45, (0, 0, 0)); a.place(bx, -2.75, 0, -2.15, 70)
    a.dyn('npc0', mascot(21, .9, True), (2.9, .45, 1.32), 180, npc=2)
    a.probe(-2.6, 4.2, -1.8, .9, 0, 1.1); a.probe(-3.6, 1.6, 1.4, 3.2, 0, 1.1)
    for n, p in dict(spawn=(2.2, 0, 0), exit=(4.2, 0, 0), keeper=(1.3, 0, -1.9), oven=(-2.35, 0, 0), yam=(-1.85, 0, 1.9), jars=(3.3, 0, -3.15), bad=(-2.15, 0, -2.15)).items(): a.spot(n, *p)
    a.meta = dict(refl=[dict(p=(0, 1.7, 0), a=(-4.8, 0, -3.9), b=(4.8, 3.5, 3.9))], exp=dict(dusk=1.05, night=1.05, rain=1.05, festival=1.05)); return a
