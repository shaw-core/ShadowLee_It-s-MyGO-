"""终点站：一样的站台，但是没有人，灯一盏盏地暗。"""
from street import *
import subway
def build():
    seed('terminus'); a = Area('terminus', lm=2048, sun=(-14, 10, 10), spp=(16, 16, 160), outdoor=False); subway.station(a, True); X = 15.5
    a.b(2 * X, .3, 2.2, 'terrazzo', 0xd8d4cc, 0, -.3, 4.2); a.add(wall(2 * X, 3.4, .2, [(X - 1.1, 0, X - .1, 2.2), (X + 7.4, 0, X + 8.4, 2.2)]), 'subwaytile', 0x9ab0c8, (-X, 0, 4.6)); [a.b(.2, 3.4, 13, 'subwaytile', 0x9ab0c8, s * (X + .1), 0, -1.6) for s in (-1, 1)]; a.b(2 * X, .2, 7.4, 'plaster', 0xb8bcc8, 0, 3.4, 1.4, col=False)
    for x in (-.6, 7.9): a.add(door(1.0, 2.2, 0x3a5a6a, False), None, at=(x, 0, 4.62), ry=180); a.add(cyl(.06, .1, 12), 'emit', 0x5affa0, (x, 2.42, 4.44), rx=90, em=4, col=False); a.light(x, 2.2, 3.9, 0x5affb0, 8, .1)
    bd = G(); bd.b(3.2, .75, .18, 'plain', INK, 0, 0, 0, r=.02, col=False); [bd.add(decal('ledboard', 3.0, .6, 2.2), None, at=(0, .375, s * .095), ry=0 if s > 0 else 180) for s in (-1, 1)]; [bd.add(tube([(x, .75, 0), (x, 1.2, 0)], .02, 6), 'metal', STEEL, col=False) for x in (-1.2, 1.2)]; a.add(bd, None, at=(0, 2.25, .1))
    for x in (-9.0, 9.0, -1.9 + 0): a.place(bench(1.5, 0x5a7a8a, 0x4a5a60), x, 0, .5, 180)
    for i in range(12): x = -14.3 + i * 2.6; g = G(); g.b(1.5, .05, .2, 'emit', 0xe8f0ff, 0, 0, 0, em=7, col=False); a.dyn(f'light{i}', g, (x, 3.33, 1.2)); a.b(1.56, .05, .26, 'plain', 0x8a929a, x, 3.36, 1.2, col=False); a.rectlight(x, 3.3, 1.2, 1.5, .2, 0xe0ecff, 30)
    t = plush_tv(); a.dyn('tv', t, (13.2, .0, -.8), -90); a.dyn('train', subway.train_car(True), (0, -.5, -4.35)); [a.dyn(f'td{i * 2 + k}', subway.door_pane(), (d + s * .325, .06, -3.03), sd=s, x0=d) for i, d in enumerate(subway.DOORS) for k, s in enumerate((-1, 1))]; a.light(13.0, 1.4, -.4, 0x9ab8ff, 10, .2)
    a.probe(-14.5, 14.5, -2, 4, 0, 1.6)
    for n, p in dict(spawn=(2.25, 0, -1.4), arrive=(2.25, 0, -1.4), door=(-.6, 0, 3.8), door2=(7.9, 0, 3.8), board=(0, 0, 1.0), tv=(13.2, 0, -.8)).items(): a.spot(n, *p)
    a.meta = dict(refl=[dict(p=(0, 1.7, -.6), a=(-15.5, 0, -7), b=(15.5, 3.4, 4.5))], doors=subway.DOORS, exp=dict(dusk=1.1, night=1.1, rain=1.1, festival=1.1)); return a
def plush_tv():
    """电视头小豆的剪影：站台尽头那个"""
    g = critter('bear', 0x2a2c3a, 0x2f3f5f); g.b(.62, .5, .44, 'plain', 0x3a3a48, 0, .92, 0, r=.05, s=2, a=.5, col=False); g.add(decal('scr_tv', .46, .34, 3), None, at=(0, 1.17, .225)); [g.add(tube([(0, 1.42, 0), (s * .2, 1.68, 0)], .01, 5), 'metal', STEEL, col=False) for s in (-1, 1)]; return g
