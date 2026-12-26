"""地铁车厢内部：能走进去、能坐下、能抓吊环。窗外的隧道和夜景由运行时的着色器滚动。x 是行进方向。"""
from street import *
DOORS = [-4.6, 0, 4.6]
def strap(): g = G(); g.add(tube([(0, 0, 0), (0, -.24, 0)], .009, 5), 'fabric', 0xf4efe2, col=False); g.add(torus(.052, .009, 18, 6), 'plain', 0xffffff, (0, -.29, 0), rx=90, col=False); return g
def leaf(): g = G(); [g.b(w, h, .05, 'plain', 0xf08a3a, x, y, 0, a=.45, col=False) for w, h, x, y in ((.66, .85, 0, 0), (.66, .2, 0, 1.85), (.12, 1.0, -.27, .85), (.12, 1.0, .27, .85))]; g.add(quad(.42, 1.0), 'glass', 0xe8f4ff, (0, 1.35, 0), col=False); return g
def build():
    seed('car'); a = Area('car', lm=2048, sun=(-14, 10, 10), spp=(16, 16, 192), outdoor=False); L = 13.6; W2 = 1.42; H = 2.34; WH = 0xf6f2e8; OR = 0xf08a3a; GR = 0x3a8a70
    a.b(L, .1, 2 * W2, 'terrazzo', 0xd8dcda, 0, -.1, 0); a.b(L, .08, 2 * W2, 'plain', 0xffffff, 0, H, 0, col=False)
    for s in (-1, 1): a.b(L, .34, .34, 'plain', WH, 0, H - .22, s * (W2 - .1), r=.1, s=2, rx=s * -30, col=False)
    e = [-L / 2] + sum(([d - .68, d + .68] for d in DOORS), []) + [L / 2]
    for s in (-1, 1):
        z = s * W2
        for i in range(0, len(e), 2):
            w = e[i + 1] - e[i]; m = (e[i] + e[i + 1]) / 2; a.b(w, .92, .08, 'plain', WH, m, 0, z, a=.5); a.b(w, .52, .08, 'plain', WH, m, 1.86, z, a=.5); n = max(1, round(w / 1.55)); [a.b(.1, 1.0, .08, 'plain', WH, m - w / 2 + (w - .1) * k / n + .05, .9, z, a=.5) for k in range(n + 1)]; [a.add(quad((w - .1) / n - .1, .96), 'glass', 0xe8f4ff, (m - w / 2 + (w - .1) * (k + .5) / n + .05, 1.38, z), ry=0 if s < 0 else 180, col=False) for k in range(n)]; a.block(w, 2.3, .1, m, 0, z)
            sw = w - .12; a.b(sw, .1, .5, 'fabric', GR, m, .38, z - s * .3, r=.04, s=2); a.b(sw, .44, .1, 'fabric', GR, m, .5, z - s * .09, r=.04, s=2, col=False); a.b(sw, .3, .06, 'metal', 0xb8bcc0, m, .06, z - s * .5, col=False); [a.b(.012, .01, .44, 'plain', shade(GR, .7), m - sw / 2 + sw * k / max(1, round(sw / .5)), .482, z - s * .3, col=False) for k in range(1, max(1, round(sw / .5)))]
            for sx in (-1, 1): x = m + sx * (w / 2 - .03); a.b(.05, .8, .5, 'plain', shade(OR, 1.1), x, .3, z - s * .3, r=.015, col=False); a.add(tube([(x, 1.1, z - s * .5), (x, H - .04, z - s * .5)], .016, 7), 'metal', STEEL, col=False); a.add(tube([(x, .06, z - s * .54), (x, 1.1, z - s * .5)], .016, 7), 'metal', STEEL, col=False)
            a.b(sw, .03, .3, 'metal', STEEL, m, 1.9, z - s * .2, r=.01, col=False); a.add(tube([(m - w / 2 + .1, 1.84, z - s * .34), (m + w / 2 - .1, 1.84, z - s * .34)], .012, 6), 'metal', STEEL, col=False)
        a.add(tube([(-L / 2 + .1, H - .16, z - s * .58), (L / 2 - .1, H - .16, z - s * .58)], .016, 7), 'metal', STEEL, col=False); a.b(L - .5, .02, .12, 'emit', 0xfff8ee, 0, H - .035, s * .42, em=8, col=False); a.rectlight(0, H - .06, s * .42, L - .6, .14, 0xfff2e0, 120)
        for k, d in enumerate(DOORS): [a.dyn(f'cd{(s > 0) * 6 + k * 2 + (q > 0)}', leaf(), (d + q * .335, .0, z), sd=q, x0=d) for q in (-1, 1)]; a.b(1.36, .4, .1, 'plain', WH, d, 2.05, z, r=.01, col=False); a.b(1.3, .02, .3, 'plain', 0xffd040, d, 0, z - s * .2, col=False); a.block(1.4, 2.3, .1, d, 0, z); a.dyn(f'led{(s > 0) * 3 + k}', G().add(quad(1.0, .2), 'emit', 0x9fd8ff, em=1.2, col=False), (d, 2.18, z - s * .058), 0 if s < 0 else 180)
    # 车端：贯通门
    for s in (-1, 1): x = s * L / 2; a.b(.08, H, .95, 'plain', WH, x, 0, -.95, a=.5); a.b(.08, H, .95, 'plain', WH, x, 0, .95, a=.5); a.b(.08, .4, 1.0, 'plain', WH, x, H - .4, 0, a=.5); a.b(.04, 1.94, .95, 'plain', OR, x, 0, 0, a=.5); a.add(quad(.5, .8), 'glass', 0xdfefff, (x - s * .03, 1.35, 0), ry=-90 * s, col=False)
    # 吊环（一排排会晃）、吊挂广告、座位上的小东西
    k = 0
    for s in (-1, 1):
        for x in np.arange(-6.2, 6.3, .52):
            if min(abs(x - d) for d in DOORS) > .4: a.dyn(f'st{k}', strap(), (float(x), H - .17, s * (W2 - .58))); k += 1
    for i in range(6): x = -5.75 + i * 2.3; a.add(decal(['po_idol', 'po_cake', 'po_light', 'po_wink', 'po_sheep', 'po_witch'][i], .28), None, at=(x, H - .22, .012)); a.add(decal(['po_cake', 'po_wink', 'po_witch', 'po_idol', 'po_heart', 'po_light'][i], .28), None, at=(x, H - .22, -.012), ry=180); a.b(.3, .02, .02, 'metal', STEEL, x, H - .02, 0, col=False)
    # 窗外：两张长幕布，运行时换成滚动的隧道/城市
    [a.dyn(['outN', 'outS'][s > 0], G().add(quad(24, 3.4), 'emit', 0x1a2040, em=.3, col=False), (0, 1.3, s * 2.6), 0 if s < 0 else 180) for s in (-1, 1)]
    for i, (kk, c, t, p, x, z, r) in enumerate((('cat', 0xf0a050, 0x3f8cf0, 'book', -2.6, -1.13, 0), ('bear', 0xf4ece0, 0x9a5fe0, 'headphones', 2.9, 1.13, 180), ('rabbit', 0xfff4f0, 0x5ab0a0, 'bag', 6.1, -1.13, 0), ('penguin', 0x3a4a6a, 0xffc83a, 'scarf', -6.1, 1.13, 180))): a.dyn(f'npc{i}', critter(kk, c, t, p, sit=True), (x, .48, z), r, npc=1)
    a.probe(-6, 6, -.8, .8, 0, 1.2)
    for n, p in dict(spawn=(0, 0, .7), seatN=(2.3, .48, -1.1), seatS=(-2.4, .48, 1.1), seatNIn=(2.3, 0, -.5), seatSIn=(-2.4, 0, .5), map=(0, 0, -.75), stand=(1.2, 0, 0), **{f'door{i}': (d, 0, .85) for i, d in enumerate(DOORS)}).items(): a.spot(n, *p)
    a.meta = dict(refl=[dict(p=(0, 1.4, 0), a=(-6.8, 0, -1.42), b=(6.8, 2.34, 1.42))], exp=dict(dusk=1.0, night=1.0, rain=1.0, festival=1.0), noSky=1); return a
