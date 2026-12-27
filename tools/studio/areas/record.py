"""商店街里的唱片店：一箱箱黑胶、试听椅、能换唱片的唱机、霓虹。"""
from mascot import *
from base import guitar, amp
from cafe import DARK
def bin_(n0=0):
    g = G(); g.b(1.5, .62, .62, 'wood', 0x8a5a3a, 0, 0, 0, r=.01); g.b(1.5, .3, .03, 'wood', OAK, 0, .62, .3, col=False); g.b(1.5, .3, .03, 'wood', OAK, 0, .62, -.3, col=False); [g.b(.03, .3, .62, 'wood', OAK, x, .62, 0, col=False) for x in (-.74, -.25, .25, .74)]
    for k in range(3): [g.add(decal(f'lp{(n0 + k + j) % 4}', .3), None, at=(-.5 + k * .5 + rnd(-.03, .03), .8, .22 - j * .1), rx=-14 - rnd(0, 6), dens=.6, col=False) for j in range(5)]
    return g
def turntable(): g = G(); g.b(.5, .1, .38, 'wood', DARK, 0, 0, 0, r=.012); g.add(cyl(.15, .018, 32), 'metal', STEEL, (-.05, .1, 0), col=False); g.add(tube([(.18, .13, -.12), (.18, .14, .02), (.08, .135, .09)], .006, 6), 'metal', STEEL, col=False); g.add(cyl(.03, .03, 14), 'metal', INK, (.18, .1, -.12), col=False); return g
def disc_lp(): g = G(); g.add(cyl(.142, .004, 40), 'plain', 0x14141a, a=.35, col=False); g.add(disc(.05, 24), 'plain', 0xff5a6a, (0, .0045, 0), col=False); g.add(sphere(.005, 6, 4), 'metal', STEEL, (0, .006, 0), col=False); g.b(.012, .001, .03, 'plain', WHITE, 0, .0048, .03, col=False); return g
def build():
    a = Area('record', lm=2048, sun=(-14, 10, 10), spp=(48, 32, 176), outdoor=False); W_, D_, H = 9.6, 7.8, 3.15; NV = 0x35508a
    a.b(W_, .1, D_, 'wood', 0xb07848, 0, -.1, 0); a.b(W_ + .2, .1, D_ + .2, 'plaster', 0x4a5478, 0, H, 0, col=False)
    a.add(wall(W_ + .1, H, .12), 'plaster', NV, (-W_ / 2 - .05, 0, -D_ / 2 - .06)); [a.add(wall(D_ + .1, H, .12), ['brick', 'plaster'][s > 0], [0xf0d0c0, NV][s > 0], (-W_ / 2 - .06, 0, D_ / 2 + .05) if s < 0 else (W_ / 2 + .06, 0, -D_ / 2 - .05), ry=90 * -s) for s in (-1, 1)]
    a.add(wall(W_ + .1, H, .12, [(2.6, .75, 8.0, 2.5), (.8, 0, 1.9, 2.4)]), 'plaster', 0xf0e6d4, (-W_ / 2 - .05, 0, D_ / 2 + .06)); a.place(window(5.4, 1.75, 0x2a3a5a, 4, 1, .1), .45, 1.625, D_ / 2 + .06, 180); dx = -3.5; a.add(quad(1.0, 2.3), 'glass', 0xf0f8ff, (dx, 1.2, D_ / 2 + .06), ry=180, col=False); [a.b(.07, 2.4, .14, 'wood', 0x2a3a5a, dx + s * .55, 0, D_ / 2 + .06, col=False) for s in (-1, 1)]; a.b(1.17, .08, .14, 'wood', 0x2a3a5a, dx, 2.36, D_ / 2 + .06, col=False); a.block(1.1, 2.4, .1, dx, 0, D_ / 2 + .1)
    a.off = (0, .8); a.b(16, .02, 3.0, 'paver', 0xf4e4d0, 0, -.12, 4.8); a.b(16, 4.4, .1, 'stucco', 0xc8d8e0, 0, -.1, 6.4, col=False); [a.b(1.7, 1.9, .03, 'emit', c, x, .6, 6.34, em=1.3, col=False) for x, c in ((-3.0, 0xffe0b0), (0, 0xffd8e0), (3.0, 0xfff0d0))]; [a.light(x, 2.6, 5.3, 0xffe0b8, 60, .4) for x in (-2, 2)]
    a.off = (0, .15); [a.place(bin_(i * 2), x, 0, z) for i, (x, z) in enumerate(((-1.4, -.35), (.3, -.35), (2.0, -.35), (-1.4, .75), (.3, .75), (2.0, .75)))]; a.block(4.9, .9, .3, .3, 0, .2); a.off = (1.1, 0)
    for i in range(5): x = -2.9 + i * .72; a.place(bin_(i), 3.3, 0, -1.9 + i * .0, -90) if i == 0 else None
    a.place(bin_(3), 3.3, 0, -.3, -90); a.place(bin_(1), 3.3, 0, 1.3, -90)
    # 墙上的唱片墙
    a.off = (0, 0)
    for j in range(3): [a.add(decal(f'lp{(i + j * 3) % 4}', .4), None, at=(W_ / 2 - .015, 1.32 + j * .5, -3.3 + i * .52), ry=-90) for i in range(12)]; a.b(.06, .03, 6.3, 'wood', OAK, W_ / 2 - .03, 1.1 + j * .5, -.45, col=False)
    [a.add(cyl(.16, .006, 30), 'plain', 0x14141a, (-W_ / 2 + .02, 1.55 + (i % 2) * .5, -2.2 + i * .42), rz=-90, a=.4, col=False) for i in range(8)]; [a.add(disc(.055, 20), 'plain', pal2(i), (-W_ / 2 + .03, 1.55 + (i % 2) * .5, -2.2 + i * .42), rz=-90, col=False) for i in range(8)]
    # 柜台（北）+ 唱机 + 音响
    a.off = (-.3, -.7); b = G(); b.b(3.4, .95, .46, 'wood', DARK, 0, 0, .07, r=.015); b.b(3.5, .05, .56, 'wood', OAK, 0, .95, .07, r=.012); [b.add(decal(n, .4), None, at=(x, .5, .305)) for n, x in (('sg_note', -1.1), ('sg_panda', 0), ('sg_star', 1.1))]; a.place(b, -.9, 0, -1.94); a.place(turntable(), -1.6, 1.0, -1.87); a.dyn('lp', disc_lp(), (-1.65, 1.121, -1.87)); a.place(plush_panda(.4, 0x3f8cf0), .4, 1.0, -1.88, -14)
    a.off = (-.3, 0)
    for x in (-2.9, 1.25): sp = G(); sp.b(.42, 1.25, .36, 'wood', WALNUT, 0, 0, 0, r=.02); [(sp.add(torus(r, .013, 24, 6), 'metal', STEEL, (0, y, .185), rx=90, col=False), sp.add(disc(r, 24), 'plain', 0x1a1a22, (0, y, .183), rx=90, col=False)) for r, y in ((.14, .4), (.08, .8), (.045, 1.05))]; a.place(sp, x, 0, -D_ / 2 + .25, 0)
    s = G(); [s.b(3.3, .035, .3, 'wood', OAK, 0, y, 0, r=.006, col=False) for y in (1.5, 2.05)]; [s.add(box(.022, .3, .28, col=False), 'paper', pal2(i * 5 + j), (-1.6 + i * .045 + rnd(0, .01), y + .17, 0), dens=.4, col=False) for j, y in enumerate((1.517, 2.067)) for i in range(70) if (i // 9) % 5 != 4]; a.add(s, None, at=(-.9, 0, -D_ / 2 + .17))
    # 霓虹音符 + 试听椅
    a.off = (.6, 0); N = lambda P, c, r=.018, em=7: a.add(tube(P, r, 7), 'emit', c, em=em, col=False); zq = -D_ / 2 + .06; N([(2.2, 1.6, zq), (2.2, 2.45, zq), (2.85, 2.62, zq), (2.85, 1.75, zq)], 0xff6ac0); [N([(cx + math.cos(t) * .14, cy + math.sin(t) * .1, zq) for t in np.linspace(0, 6.4, 20)], 0x5ae0ff) for cx, cy in ((2.07, 1.58), (2.72, 1.73))]; a.light(2.5, 2.0, -3.3, 0xffa0e0, 44, .3)
    a.off = (-.95, .1); ch = G(); ch.add(lathe([(0, .3), (.3, .32), (.42, .5), (.44, .8), (.36, 1.1), (.33, 1.1), (.4, .8), (.38, .54), (.26, .42), (0, .4)], 26, -205, 25, col=False), 'plain', 0xf4f0e8, a=.4, col=False); ch.add(sphere(.3, 20, 10, .35), 'leather', 0xff7a4a, (0, .46, 0), col=False); ch.add(cyl(.03, .32, 12), 'metal', STEEL, col=False); ch.add(cyl(.25, .02, 24), 'metal', STEEL, col=False); ch.parts[0]['g'].col = cbox(.8, .9, .8, (0, .45, 0)); a.place(ch, -2.85, 0, 1.0, 60); a.place(round_table(.24, .5, OAK, DARK), -2.95, 0, .15); a.add(rug(1.5, 1.5, 0xe8a83a, 0x35508a, True), None, at=(-2.8, 0, .95)); a.off = (-1.1, -.4); a.place(guitar(0xe8483a), -3.3, 0, -.9, 90); a.place(amp(.6, .5), -3.35, 0, -1.6, 90)
    a.off = (0, 0)
    for x, z in ((-1.9, -1.4), (1.3, -1.3), (-1.4, 2.0), (2.2, 1.9)): a.place(pendant(0xf0b040, .18, .6, 10), x, H, z); a.light(x, H - .72, z, 0xffd0a0, 118, .12)
    [a.add(decal(n, .52), None, at=(x, 2.0, D_ / 2 - .012), ry=180) for n, x in (('po_idol', 3.95),)]; a.place(plant_pot(.18, .3, 14, .55, .08, pot=0x3f8cb0), -4.42, 0, 3.5)
    a.dyn('keeper', mascot(12, .98, up=0.78), (-.9, 0, -3.25), 0, npc=2); a.dyn('npc0', mascot(17, 1.25), (1.1, 0, 1.78), 180, npc=2)
    a.probe(-4.3, 3.8, -1.8, 3.4, 0, 1.0)
    for n, p in dict(spawn=(dx + .7, 0, 2.3), exit=(dx, 0, 3.55), counter=(-1.9, 0, -2.0), chair=(-3.1, 0, 1.45), chairSeat=(-3.8, .52, 1.1), bins=(-.2, 0, 1.7), wall=(3.45, 0, .5)).items(): a.spot(n, *p)
    a.meta = dict(refl=[dict(p=(0, 1.6, 1.8), a=(-4.8, 0, -3.9), b=(4.8, 3.15, 3.9))], exp=dict(dusk=1.1, night=1.1, rain=1.1, festival=1.1), neon=1); return a
