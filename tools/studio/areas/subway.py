"""地铁站：检票厅和站台在同一层。x 是站台方向；+z 是出口，−z 是轨道。DOORS 是六扇屏蔽门的位置。"""
from mascot import *
DOORS = [-11.35, -6.85, -2.25, 2.25, 6.85, 11.35]
def train_car(night=False):
    """一整列（站台能看到的三节），车门是单独的 dyn"""
    g = G(); L = 9.0; c = 0xf08a3a
    for k in range(3):
        x0 = (k - 1) * 9.12; q = G(); q.b(L, .55, 2.6, 'plain', 0xf6f2e8, 0, .02, 0, r=.05, a=.45, skip='y+', col=False); q.b(L, .1, 2.5, 'terrazzo', 0xc8ccd0, 0, .47, 0, col=False); q.b(L, .5, 2.7, 'plain', 0xf6f2e8, 0, 2.62, 0, r=.16, s=3, a=.45, col=False); q.b(L, .04, 2.4, 'plain', 0xffffff, 0, 2.6, 0, col=False); q.b(L, 2.1, .08, 'plain', 0xf6f2e8, 0, .52, -1.28, col=False)
        ds = [d - x0 for d in DOORS if abs(d - x0) < 4.5]; e = [-L / 2] + sum(([d - .65, d + .65] for d in ds), []) + [L / 2]
        for i in range(0, len(e), 2):
            w = e[i + 1] - e[i]; m = (e[i + 1] + e[i]) / 2; q.b(w, .95, .08, 'plain', 0xf6f2e8, m, .52, 1.28, a=.45, col=False); q.b(w, .28, .085, 'plain', c, m, .9, 1.28, a=.45, col=False); q.b(w, .3, .08, 'plain', 0xf6f2e8, m, 2.36, 1.28, a=.45, col=False); n = max(1, int(round(w / 1.3))); [q.b(.08, .95, .08, 'plain', 0xf6f2e8, e[i] + w / n * j, 1.44, 1.28, a=.45, col=False) for j in range(n + 1)]; w > .5 and q.add(quad(w, .9), 'glass', 0xe8f4ff, (m, 1.9, 1.3), col=False)
            if w > .7: q.b(w - .2, .42, .5, 'fabric', 0x3a8a70, m, .55, 1.0, r=.05, col=False); q.b(w - .2, .5, .12, 'fabric', 0x3a8a70, m, 1.0, 1.18, r=.05, col=False)
            [q.add(torus(.055, .009, 16, 6), 'plain', 0xffffff, (m + dx, 1.98, .62), rx=90, col=False) for dx in np.linspace(-w / 2 + .25, w / 2 - .25, max(1, int(w / .4)))] if w > .8 else None
        q.b(L - .4, .42, .5, 'fabric', 0x3a8a70, 0, .55, -.98, r=.05, col=False); q.b(L - .4, .5, .12, 'fabric', 0x3a8a70, 0, 1.0, -1.16, r=.05, col=False); [q.add(decal('win_day', 1.1, .85, .12), None, at=(-3.6 + i * 1.44, 1.95, -1.235)) for i in range(6)]; q.b(L - .6, .03, .16, 'emit', 0xf4f8ff, 0, 2.57, 0, em=6, col=False); [q.add(tube([(x, .55, z), (x, 2.6, z)], .018, 7), 'metal', STEEL, col=False) for x in ds for z in (-.25,)]; [q.add(decal(f'po_{n}', .3, .24), None, at=(-3.2 + i * 1.6, 2.44, -1.22), rx=12) for i, n in enumerate(('idol', 'cake', 'wink', 'light'))]
        for i, kk in enumerate((2, 16, 26)): (k + i) % 2 == 0 and q.add(mascot(kk, 1.3), None, at=(-2.8 + i * 2.6, .8, -.98), sc=.86)
        g.add(q, None, at=(x0, 0, 0))
    [g.b(.14, 2.4, 2.3, 'plain', 0x4a4a52, (k - .5) * 9.12, .3, 0, col=False) for k in (0, 1)]; [g.b(.1, 2.4, 2.4, 'plain', 0xf6f2e8, s * 13.65, .3, 0, r=.04, col=False) for s in (-1, 1)]; [g.add(cyl(.42, 2.2, 16), 'metal', 0x4a4a50, (x, -.02, -1.1), rx=90, col=False) for x in np.arange(-12, 13, 3.0)]; return g
def door_leaf(): g = G(); g.b(.64, 2.05, .06, 'plain', 0xf08a3a, 0, 0, 0, r=.012, a=.45, col=False, skip=''); return g
def door_pane(s=1): g = G(); [g.b(w, h, .06, 'plain', 0xf08a3a, x, y, 0, a=.45, col=False) for w, h, x, y in ((.64, .85, 0, 0), (.64, .22, 0, 1.83), (.12, .98, -.26, .85), (.12, .98, .26, .85))]; g.add(quad(.4, .98), 'glass', 0xe8f4ff, (0, 1.34, .0), col=False); return g
def psd_leaf(): g = G(); g.b(.72, .12, .07, 'metal', STEEL, 0, 0, 0, col=False); g.b(.72, .08, .07, 'metal', STEEL, 0, 1.32, 0, col=False); [g.b(.05, 1.4, .07, 'metal', STEEL, s * .335, 0, 0, col=False) for s in (-1, 1)]; g.add(quad(.64, 1.2), 'glass', 0xe8f6ff, (0, .72, 0), col=False); g.add(decal('paw', .16), None, at=(0, .95, .004)); g.b(.64, .06, .005, 'plain', 0xf08a3a, 0, .74, .003, col=False); return g
def station(a, terminus=False):
    """站台的公共部分：地面、柱子、屏蔽门、轨道、顶"""
    X = 15.5; W_ = 0xd8f0f4 if not terminus else 0x9ab0c8; a.b(2 * X, .3, 6.0, 'terrazzo', 0xffffff, 0, -.3, .2); [a.b(2 * X, .012, .34, 'plain', 0xffc83a, 0, 0, z, col=False) for z in (-2.2,)]; [a.b(.05, .014, .3, 'plain', 0xe0a820, -X + .2 + i * .4, .003, -2.2, col=False) for i in range(77)]; a.b(2 * X, 1.4, .3, 'concrete', 0xb8b4a8, 0, -1.5, -2.95); a.b(2 * X + 20, .3, 5, 'concrete', 0x8a8880, 0, -1.8, -5.3, dens=.4); [a.b(2 * X + 20, .12, .08, 'metal', 0xb0b0b0, 0, -1.5, z, col=False) for z in (-4.0, -5.4)]; [a.b(.22, .06, 2.2, 'wood', 0x6a5a4a, x, -1.52, -4.7, col=False) for x in np.arange(-X, X, .7)]
    a.b(2 * X + 20, 5.2, .3, 'subwaytile', W_, 0, -1.6, -7.2); a.b(2 * X + 20, .5, .02, 'plain', 0xf08a3a, 0, 1.15, -7.04, col=False); a.b(2 * X + 20, .16, .02, 'plain', 0x3a9a6a, 0, .92, -7.04, col=False); a.block(2 * X, 3, .12, 0, 0, -2.75)
    for i, n in enumerate(('po_idol', 'po_wink', 'po_cake', 'po_light', 'po_witch', 'po_sheep')): x = -12 + i * 4.8; a.b(1.5, 2.1, .1, 'plain', 0xf4f4f0, x, .25 + 1.2 - .3, -7.02, r=.02, col=False); a.add(decal(n, 1.36, 1.94, 1.5), None, at=(x, 2.2, -6.96))
    for i, d in enumerate(DOORS): p = i  # 屏蔽门左右两扇
    e = [-X] + sum(([d - .72, d + .72] for d in DOORS), []) + [X]
    for i in range(0, len(e), 2):
        w = e[i + 1] - e[i]; m = (e[i] + e[i + 1]) / 2
        if w < .05: continue
        a.b(w, .3, .16, 'metal', 0xd0d4d6, m, 0, -2.75, r=.01, col=False); a.b(w, .07, .16, 'metal', 0xd0d4d6, m, 1.36, -2.75, r=.01, col=False); [a.b(.08, 1.4, .16, 'metal', 0xd0d4d6, x, 0, -2.75, r=.01, col=False) for x in (e[i] + .04, e[i + 1] - .04)]; a.add(quad(w - .1, 1.06), 'glass', 0xe8f6ff, (m, .83, -2.75), col=False); w > 1.5 and a.add(decal('sg_panda', .4), None, at=(m, .85, -2.735))
    for i, d in enumerate(DOORS): [a.dyn(f'psd{i * 2 + k}', psd_leaf(), (d + s * .36, 0, -2.75), sd=s, x0=d) for k, s in enumerate((-1, 1))]; a.add(decal('arrow', .32), None, at=(d, .004, -1.7), rx=-90); [a.add(decal('white', .06, .9), None, at=(d + s * .8, .004, -1.6), rx=-90) for s in (-1, 1)]
    for x in (-13.2, -8.9, -4.5, 4.5, 8.9, 13.2) if not terminus else (-13.2, -4.5, 4.5, 13.2): a.add(lathe([(.3, 0), (.3, 3.2)], 24), 'smalltile', W_, (x, 0, .1)); a.add(lathe([(.32, 1.2), (.32, 1.5)], 24, col=False), 'plain', 0xf08a3a, (x, 0, .1), col=False)
    a.b(2 * X + 20, .2, 5.4, 'plaster', 0xeceae4 if not terminus else 0xb8bcc8, 0, 3.4, -4.7, col=False, dens=.5)
def build():
    seed('subway'); a = Area('subway', lm=2048, sun=(-14, 10, 10), spp=(48, 32, 160), outdoor=False); station(a); X = 15.5
    # 检票厅
    a.b(2 * X, .3, 6.6, 'terrazzo', 0xffffff, 0, -.3, 6.5); a.add(wall(2 * X, 3.4, .2, [(X - 2.0, 0, X + 2.0, 2.7)]), 'smalltile', 0xe4f6f6, (-X, 0, 9.8)); [a.b(.2, 3.4, 13, 'smalltile', 0xe4f6f6, s * (X + .1), 0, 3.4) for s in (-1, 1)]; a.b(2 * X, .2, 7.8, 'plaster', 0xf4f2ec, 0, 3.4, 1.9, col=False); a.b(2 * X, .2, 4.2, 'plaster', 0xf4f2ec, 0, 3.4, 7.9, col=False)
    for z in (-1.0, 1.6, 4.6, 7.6): [(a.b(2.6, .05, .22, 'emit', 0xfffaf0, x, 3.34, z, em=6, col=False), a.rectlight(x, 3.3, z, 2.6, .3, 0xfff6ea, 62)) for x in (-12, -6, 0, 6, 12)]
    [a.b(3.0, .04, .14, 'emit', 0xf4f8ff, x, 3.34, -6.4, em=5, col=False) for x in (-12, -6, 0, 6, 12)]; [a.rectlight(x, 3.3, -6.3, 3, .2, 0xf0f6ff, 40) for x in (-10, 0, 10)]
    # 出口楼梯（通街区）
    [a.b(4.0, .2 * (k + 1), .32, 'terrazzo', 0xd8d4cc, 0, 0, 10.1 + k * .32) for k in range(11)]; [a.b(.2, 5.4, 4.2, 'smalltile', 0xe4f6f6, s * 2.1, 0, 11.8) for s in (-1, 1)]; [a.add(tube([(x, .9, 10), (x, 3.1, 13.5)], .025, 7), 'metal', STEEL, col=False) for x in (-1.85, 0, 1.85)]; a.add(decal('bigscreen', 4.0, 2.6, 1.2), None, at=(0, 3.6, 13.9), ry=180); a.block(4, 3, .3, 0, 0, 10.4); a.b(1.6, .5, .14, 'plain', 0xffc83a, 0, 2.78, 9.7, r=.01, col=False); a.dyn('exitT', G().add(quad(1.54, .44), 'emit', 0xffffff, em=1, col=False), (0, 3.03, 9.62), 180)
    # 闸机
    for i in range(6):
        x = -4.5 + i * 1.8; g = G(); g.b(.34, 1.02, 1.8, 'metal', 0xe4e8ea, 0, 0, 0, r=.05, s=2); g.b(.28, .02, 1.5, 'plain', 0x3a4a5a, 0, 1.015, 0, r=.005, col=False); g.b(.2, .012, .24, 'emit', [0x5ab0ff, 0x5affa0][i % 2], 0, 1.035, .5, em=3, col=False); g.add(decal('arrow', .2, glow=2), None, at=(0, .8, .905)); a.place(g, x, 0, 3.6)
        if i < 5: [a.dyn(f'flap{i * 2 + k}', G().b(.6, .5, .03, 'plain', 0xff6a4a, 0, 0, 0, r=.02, col=False), (x + .9 + s * .42, .42, 3.6), sd=s) for k, s in enumerate((-1, 1))]
    for w, x in ((X - 4.9, -(X + 4.9) / 2), (X - 4.9, (X + 4.9) / 2)): a.add(fence(w, 1.15, 0xd0d6d8, int(w / .16)), None, at=(x, 0, 3.6)); a.block(w, 2.5, .1, x, 0, 3.6)
    bt = G(); bt.b(2.2, 2.6, 1.6, 'plain', 0xf4f2ea, 0, 0, 0, r=.03, skip=''); [bt.add(quad(1.8, 1.1), 'glass', 0xe8f4ff, (0, 1.55, .812), col=False)]; bt.b(1.8, 1.1, .01, 'plaster', 0xffe8c0, 0, 1.0, .803, col=False); bt.b(2.3, .08, .4, 'wood', OAK, 0, .95, .85, r=.01, col=False); bt.b(1.7, .04, .04, 'emit', 0xffe8c0, 0, 2.2, .82, em=5, col=False); a.place(bt, -7.4, 0, 5.0, 0); a.dyn('staff', mascot(10, 1.35), (-5.48, 0, 4.8), 20, npc=2); a.light(-7.4, 2.0, 6.2, 0xffd8a0, 16, .2)
    # 售票机 + 线路图
    for i in range(4): x = 6.4 + i * 1.15; g = G(); g.b(.95, 1.75, .6, 'plain', 0xf4f6f6, 0, 0, 0, r=.02); g.b(.96, .3, .61, 'plain', 0xf08a3a, 0, 1.45, 0, r=.01, col=False); g.add(decal('scr_ticket', .6, glow=2.2), None, at=(0, 1.12, .305), rx=0); g.b(.7, .08, .14, 'metal', STEEL, 0, .72, .33, r=.01, col=False); g.add(decal('sg_train', .18), None, at=(0, 1.6, .312)); a.place(g, x, 0, 9.35, 180)
    a.b(5.0, .9, .06, 'plain', 0xffffff, 8.1, 2.1, 9.66, r=.01, col=False); a.dyn('mapT', G().add(quad(4.9, .82), 'emit', 0xffffff, em=1, col=False), (8.1, 2.55, 9.62), 180)
    # 时刻屏、长椅、贩卖机、寄存柜、海报、导视
    bd = G(); bd.b(3.2, .75, .18, 'plain', INK, 0, 0, 0, r=.02, col=False); [bd.add(tube([(x, .75, 0), (x, 1.2, 0)], .02, 6), 'metal', STEEL, col=False) for x in (-1.2, 1.2)]; [a.add(bd, None, at=(x, 2.25, .1)) for x in (-6.7, 6.7)]; a.add(bd, None, at=(0, 2.25, 3.3))
    face = lambda n, w, h, x, y, z, ry: a.dyn(n, G().add(quad(w, h), 'emit', 0xffffff, em=1, col=False), (x, y, z), ry)
    [face(f'board{i * 2 + k}', 3.06, .63, x, 2.625, z + s * .096, 0 if s > 0 else 180) for i, (x, z) in enumerate(((-6.7, .1), (6.7, .1), (0, 3.3))) for k, s in enumerate((1, -1))]
    [(a.b(3.0, .62, .06, 'plain', 0xffffff, x, 1.62, -6.99, r=.01, col=False), face(f'dir{i}', 2.94, .56, x, 1.93, -6.955, 0)) for i, x in enumerate((-9.6, 0, 9.6))]
    [a.b(.2, 5.6, 5.6, 'plain', 0x0c0c14, s * 25.4, -1.8, -4.9, col=False, tag='nolm') for s in (-1, 1)]; a.b(4.0, .02, .34, 'plain', 0x2a2a30, 0, -.012, 9.92, col=False, tag='nolm')
    for x in (-10.9, -2.4, 2.4, 10.9): a.place(bench(1.5, 0xf08a3a, 0x5a6a70), x, 0, .5, 180)
    for i, c in enumerate((0x3f8cf0, 0xe8443a)): a.place(vending(c), -12.6 + i * 1.12, 0, 9.35, 180)
    lk = G(); [lk.b(.42, .52, .5, 'metal', [0xffc83a, 0xf0a03a, 0xffd86a][(i + j) % 3], (i - 3) * .43, j * .54, 0, r=.01, a=.7, col=False) for i in range(7) for j in range(4)]; [lk.b(.03, .08, .01, 'metal', STEEL, (i - 3) * .43 + .14, j * .54 + .24, .255, col=False) for i in range(7) for j in range(4)]; lk.b(3.05, 2.17, .5, 'metal', 0x8a8a88, 0, 0, -.02); a.place(lk, -7.7, 0, 9.4, 180); [(a.b(.9, 1.28, .05, 'plain', 0xffffff, x, .85, 9.68, r=.01, col=False), a.add(decal(n, .84, 1.2, 1.0), None, at=(x, 1.49, 9.65), ry=180)) for n, x in (('po_cake', 3.4), ('po_witch', -3.4), ('po_sheep', -4.6), ('po_heart', 4.6))]
    a.place(bins(), 13.4, 0, 9.3, 180); [a.place(plant_pot(.2, .4, 16, .6, .08), x, 0, 9.2) for x in (-2.75, 2.75)]
    kk = G(); kk.b(2.4, .95, .9, 'wood', 0x3a7a6a, 0, 0, 0, r=.02); kk.b(2.5, .05, 1.0, 'wood', 0xf0d8a8, 0, .95, 0, r=.01); [kk.b(.08, 2.4, .08, 'wood', 0x3a7a6a, sx * 1.2, 0, -.4, col=False) for sx in (-1, 1)]; kk.add(awning(2.6, .9, 'awning_green', .28), None, at=(0, 2.45, -.4)); q = G(); shelf_goods(q, 2.3, 1.1, 0, ('bag', 'bread'), 3, d=.26, c=0xe8c890); kk.add(q, None, at=(0, 1.0, -.5), col=False); a.place(kk, 12.4, 0, 7.4, -120); a.dyn('kiosk', mascot(7, 1.2, up=0.62), (13.54, 0, 8.08), -120, npc=2); a.light(12, 2.1, 7, 0xffd8a0, 20, .2)
    a.dyn('train', train_car(), (0, -.5, -4.35), visible=False); [a.dyn(f'td{i * 2 + k}', door_pane(), (d + s * .325, .06, -3.03), sd=s, x0=d, visible=False) for i, d in enumerate(DOORS) for k, s in enumerate((-1, 1))]
    h = G(); [h.add(cyl(.13, .05, 18), 'emit', 0xfff4d8, (0, .7, z), rz=90, em=14, col=False) for z in (-.8, .8)]; a.dyn('head', h, (13.7, 0, -4.35), visible=False)
    for i, (k, x, z, r) in enumerate(((6, -6.85, -1.5, 180), (12, 6.5, -1.4, 180), (18, 7.5, 8.4, 0), (28, 10.9, .44, 180))): a.dyn(f'npc{i}', mascot(k, 1.25 if i < 3 else .84), (x, 0 if i < 3 else .46, z), r, npc=2)
    a.dyn('npc4', mascot(1, 1.25), (0, 0, 0), npc=2, walk=[[-12, 6.6], [10, 6.4]])
    for r in ((-14.5, 14.5, -2, 2.8, 0, 1.8), (-14.5, 14.5, 4.4, 9, 0, 1.8), (-13, 13, -4.6, -4, .2, 2.2)): a.probe(*r)
    for n, p in dict(spawn=(0, 0, 8.6), exit=(0, 0, 9.4), ticket=(8.1, 0, 8.5), gate=(0, 0, 4.7), gateIn=(0, 0, 2.6), board=(0, 0, 1.6), arrive=(2.25, 0, -1.6), **{f'door{i}': (d, 0, -2.0) for i, d in enumerate(DOORS)}).items(): a.spot(n, *p)
    a.meta = dict(refl=[dict(p=(0, 1.7, -.6), a=(-15.5, 0, -7), b=(15.5, 3.4, 9.7))], doors=DOORS, exp=dict(dusk=.9, night=.9, rain=.9, festival=.9)); return a
