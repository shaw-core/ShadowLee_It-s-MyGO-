"""家：地上三层。一楼挑空客厅 + 餐桌 + 开放厨房 + 玄关 + 厕所直播间 + 浴室；二楼回廊、游戏区、卧室门；三楼整层阁楼；还有往地下影院的楼梯和能走出去的院子。"""
from street import *
from arcade import home_taiko, home_mai, home_racer
from backstage import amp, guitar
from base import pool
HW = .12; H = 2.62; LY = 2.9; TY = 5.8; XE = 9.6; W0, W1, D1 = 2.6, 15.0, -9.0   # LY 二楼、TY 三楼地面高度；挑空部分 x W0…XE  z −5…0；二楼是 L 形：北边一条 + 东边一块
GZ = -4.6                                                  # 二楼东墙上客房门的位置
CREAMW, TEAL, SLAT = 0xfdf6ea, 0x2f6f88, 0xb87a48
EAVE, RIDGE = 7.2, 8.8                                     # 屋檐、屋脊高度（屋脊在 z=−4.5）
class Off:
    """把一组按旧坐标写的摆设整体平移"""
    def __init__(s, a, dx, dy, dz): s.a = a; s.o = (dx, dy, dz)
    def _p(s, at): return tuple(float(u) + v for u, v in zip(at, s.o))
    def add(s, g, mat, tint=0xffffff, at=(0, 0, 0), **k): s.a.add(g, mat, tint, s._p(at), **k); return s
    def b(s, w, h, d, mat, tint=0xffffff, x=0, y=0, z=0, r=0.0, **k): x, y, z = s._p((x, y, z)); s.a.b(w, h, d, mat, tint, x, y, z, r, **k); return s
    def c(s, r, h, mat, tint=0xffffff, x=0, y=0, z=0, **k): x, y, z = s._p((x, y, z)); s.a.c(r, h, mat, tint, x, y, z, **k); return s
    def place(s, g, x=0, y=0, z=0, *r, **k): x, y, z = s._p((x, y, z)); s.a.place(g, x, y, z, *r, **k); return s
    def dyn(s, n, g, at=(0, 0, 0), *r, **k): s.a.dyn(n, g, s._p(at), *r, **k); return s
    def light(s, x, y, z, *r, **k): x, y, z = s._p((x, y, z)); s.a.light(x, y, z, *r, **k); return s
    def block(s, w, h, d, x, y, z, *r): x, y, z = s._p((x, y, z)); s.a.block(w, h, d, x, y, z, *r); return s
def ceil(z): return EAVE + (RIDGE - EAVE) * (1 - abs(z + 4.5) / 4.5)

def garden(a):
    """院子：大木平台、草地、步石、秋千椅、小菜畦、篱笆、邻居家"""
    a.b(12.6, .1, 3.0, 'deck', 0xd09460, 8.8, -.14, 1.56); a.b(34, .1, 18, 'grass', 0x9ccf6a, 8, -.42, 9.8); [a.b(1.6, .11 * (k + 1), .34, 'deck', 0xc08450, 8.8, -.32, 3.55 - k * .3) for k in range(2)]
    # 墙根到草坪、屋子两侧和屋后都要有地；墙脚一圈勒脚，不能看见楼底下是空的
    a.b(34, .1, .9, 'grass', 0x9ccf6a, 8, -.42, .39, col=False); a.b(8.6, .1, 15, 'grass', 0x9ccf6a, -4.7, -.42, -7.5, col=False, dens=.4); a.b(9.5, .1, 15, 'grass', 0x9ccf6a, 20.2, -.42, -7.5, col=False, dens=.4); a.b(34, .1, 6, 'grass', 0x9ccf6a, 8, -.42, -12.2, col=False, dens=.3)
    a.b(15.9, .5, .12, 'concrete', 0xc8c0b4, 7.55, -.45, .0, col=False); [a.b(.12, .5, 9.2, 'concrete', 0xc8c0b4, x, -.45, -4.55, col=False) for x in (-.3, 15.4)]
    for i in range(6): a.add(lathe([(0, 0), (.3, 0), (.3, .05), (0, .05)], 14), 'stonewall', 0xd8d2c6, (8.8 + rnd(-.25, .25), -.33, 4.1 + i * .62), sc=(1.1, 1, .8), ry=i * 40)
    for i in range(62): x = -2.6 + i * .36; a.b(.3, 1.35 + (i % 2) * .05, .03, 'wood', vary(0xc89464, .1), x, -.32, 8.4, r=.006, col=False)
    a.b(22.4, .07, .05, 'wood', 0xa87446, 8.4, .2, 8.44, col=False); a.b(22.4, .07, .05, 'wood', 0xa87446, 8.4, .8, 8.44, col=False)
    for x in (-2.7, 19.4): [a.b(.03, 1.35, .3, 'wood', vary(0xc89464, .1), x, -.32, .3 + i * .36, r=.006, col=False) for i in range(23)]
    a.block(24, 3, .2, 8.4, -.4, 8.3); a.block(.2, 3, 9, 2.2, -.4, 4.4); a.block(.2, 3, 9, 15.6, -.4, 4.4)
    a.place(tree(5.0, 1.8, 0x86bf50, n=230, size=.52), 14.0, -.35, 6.2); a.place(tree(4.4, 1.45, 0xff9ab0, n=200, size=.46), 4.2, -.35, 6.6); a.place(hedge(3.4, .7, .6), 11.0, -.35, 7.7); a.place(hedge(2.2, .55, .55, 0x6fae48), 6.6, -.35, 7.7)
    # 平台上的桌椅、灯串、花盆
    a.place(round_table(.42, .7, 0xf4f0e8, 0x8a8a90), 12.2, -.04, 1.75); a.place(chair(0xf4f0e8, 0xff7a6a), 12.2, -.04, 2.45, 180); a.place(chair(0xf4f0e8, 0x4aa0d0), 12.95, -.04, 1.75, -90); um = G(); um.add(lathe([(1.25, 0), (.65, .34), (0, .5)], 10, col=False), 'fabric', 0xffc83a, (0, 2.05, 0), col=False); um.add(tube([(0, 0, 0), (0, 2.5, 0)], .022, 8), 'metal', WHITE, col=False); a.place(um, 12.2, -.04, 1.75)
    for x in (3.0, 7.3, 14.8): a.add(tube([(x, -.1, 2.95), (x, 2.7, 2.95)], .035, 8), 'wood', WALNUT, col=True)
    for x0 in (3.0, 7.3): 
        w_ = 4.3 if x0 < 7 else 7.5; P = [(x0 + w_ * t, 2.66 - math.sin(t * math.pi) * .38, 2.95) for t in np.linspace(0, 1, 13)]; a.add(tube(P, .008, 5), 'plain', INK, col=False)
        for q in P[1:-1]: a.add(sphere(.045, 10, 7), 'emit', 0xffe0a8, (q[0], q[1] - .06, q[2]), em=6, col=False)
        a.light(x0 + w_ / 2, 2.2, 2.9, 0xffc880, 60, .3, halo=0)
    fl = (0xff7f7f, 0xffd04a, 0xff9ad0, 0xfff0f0, 0xb08aff)
    for i, x in enumerate((3.2, 3.75, 5.6, 6.1, 14.4)): a.place(plant_pot(.16, .24, 12, .34, .07, 0x5aa84a, 0xd88a5a), x, -.04, .55); [a.add(sphere(.045, 9, 6, .7), 'plush', fl[i % 5], (x + rnd(-.16, .16), .38 + rnd(0, .16), .55 + rnd(-.16, .16)), col=False) for _ in range(8)]
    # 菜畦
    a.b(2.4, .22, 1.1, 'wood', 0xa8703c, 12.4, -.32, 4.7); a.b(2.24, .02, .94, 'dirt', 0x8a6040, 12.4, -.1, 4.7, col=False); [a.add(sphere(.12, 12, 8, .8), 'plush', [0x7ac84a, 0x9ad85a][i % 2], (11.5 + i % 5 * .45, -.03, 4.48 + i // 5 * .44), col=False) for i in range(10)]
    # 东窗、北窗外面：草地、树篱、邻居家
    a.b(16, .1, 26, 'grass', 0x9ccf6a, 23.2, -.42, -5, col=False, dens=.4); a.b(22, .1, 14, 'grass', 0x9ccf6a, 8, -.42, -16.4, col=False, dens=.4)
    for x_, z_, r_ in ((17.6, -2.2, 90), (17.6, -7.4, 90), (4.2, -12.2, 0), (8.0, -12.2, 0), (11.8, -12.2, 0)): a.place(hedge(3.4, 1.1, .6, 0x7ab84e), x_, -.38, z_, r_)
    for x_, z_, w_, h_, c_, r_, rc_ in ((23, -15, 8, 7, 0xd8e4e4, -90, 0x8a4a3a), (4, -20, 9, 6.4, 0xe8c8b0, 0, 0x5a6a4a), (15, -20, 8, 7, 0xd8d0e8, 0, 0x4a5a78)): a.place(backdrop(w_, 7, h_, c_, .6, rc_), x_, -.4, z_, r_, dens=.4)
    a.place(tree(4.6, 1.5, 0xffb0c4, n=180, size=.5), 19.4, -.38, -8.6)
    # 连着二楼的客房别馆：一段带窗的连廊架到隔壁小楼
    a.b(3.2, .16, 1.5, 'wood', OAK, 16.7, LY - .2, GZ, col=False); [a.b(3.2, 2.3, .1, 'siding', 0xf4ead8, 16.7, LY - .04, GZ + s_ * .7, col=False) for s_ in (-1, 1)]; a.b(3.3, .14, 1.8, 'roof', 0x4a6a8a, 16.7, LY + 2.26, GZ, col=False); [(a.b(.9, 1.0, .04, 'plain', WHITE, x_, LY + .85, GZ + .765, col=False), a.add(decal('win0', .78, .86, 1.4), None, at=(x_, LY + 1.35, GZ + .79))) for x_ in (16.0, 17.4)]; [a.b(.14, LY + .2, .14, 'wood', OAK, 16.9, -.4, GZ + s_ * .6, col=False) for s_ in (-1, 1)]
    a.place(backdrop(10.2, 6, 6.4, 0xf6ecd8, .7, 0x4a6a8a), 21.35, -.4, GZ + .2, -90, dens=.6)
    # 秋千椅
    s = G(); [s.add(tube([(sx * .95, 0, sz * .5), (sx * .85, 1.95, 0)], .04, 9), 'wood', OAK, col=True) for sx in (-1, 1) for sz in (-1, 1)]; s.add(tube([(-.95, 1.95, 0), (.95, 1.95, 0)], .04, 9), 'wood', OAK, col=False); s.b(1.35, .06, .5, 'wood', OAK, 0, .45, 0, r=.01); s.b(1.35, .5, .05, 'wood', OAK, 0, .5, -.24, r=.01, rx=-8); [s.add(tube([(sx * .62, .5, z), (sx * .62, 1.95, 0)], .008, 5), 'metal', STEEL, col=False) for sx in (-1, 1) for z in (-.2, .2)]; s.add(cushion(0xff9a5a, .5, .4), None, at=(-.3, .56, 0), rx=4); s.add(cushion(0x5ac0d8, .5, .4), None, at=(.3, .56, 0), rx=4); a.place(s, 5.6, -.32, 5.2, 24)
    for x, z, w, h, d, c, rc in ((-3.5, 15, 7, 5.2, 6, 0xf0d9b8, 0x4a5a78), (6.2, 16, 6.8, 6, 6, 0xe8efe8, 0x8a4a3a), (15.4, 15.5, 7, 4.8, 6, 0xd8b8a8, 0x3a5a6a)):
        a.b(w, h, d, 'siding', c, x, -.4, z, dens=.5); p = [(-w / 2 - .5, 0), (w / 2 + .5, 0), (0, 1.9)]; a.add(prism(p, d + .8), 'roof', rc, (x, h - .4, z), dens=.4)
        for k in range(3): xx = x - w / 3 + k * w / 3; a.b(1.15, 1.3, .06, 'plain', WHITE, xx, 2.75, z - d / 2 - .01, col=False); a.add(decal(f'win{(k + int(abs(x))) % 4}', .95, glow=1.6), None, at=(xx, 3.4, z - d / 2 - .05), ry=180)
    a.add(tube([(17.6, -.4, 9.2), (17.6, 8.2, 9.2)], .14, 10), 'concrete', 0xc8c2b8); a.b(1.6, .08, .08, 'wood', 0x8a6a4a, 17.6, 7.4, 9.2, col=False)
    for dy in (0, .35): a.add(tube([(-6 + t * 23.6, 7.4 + dy - math.sin(t * math.pi) * .8, 9.2) for t in np.linspace(0, 1, 16)], .014, 4), 'plain', INK, col=False)

def shell(a):
    W = 'plaster'; L = W1 - W0; cx = (W0 + W1) / 2
    # 地面：客餐厅到厨房一整片；玄关低一阶；楼梯间留洞
    a.b(L, .1, 9.0, 'floor', 0xfff2e0, cx, -.1, -4.5); a.b(1.3, .1, 4.7, 'smalltile', 0xb8ccd4, .65, -.22, -2.35); a.b(1.3, .1, 4.7, 'floor', 0xfff2e0, 1.95, -.1, -2.35); a.b(.06, .14, 4.6, 'wood', WALNUT, 1.3, -.13, -2.35, r=.01)
    a.b(2.6, .1, 1.5, 'floor', 0xfff2e0, 1.3, -.1, -5.45); a.b(1.2, .1, 2.8, 'floor', 0xfff2e0, .6, -.1, -7.6)
    # 南墙：四跨两层高的大窗；第三跨下层是敞开的拉门
    bays = [3.0, 6.0, 9.0, 12.0]; bw = 2.7; holes = [(b - W0, .0, b - W0 + bw, 2.3) for b in bays] + [(b - W0, 3.05, b - W0 + bw, 5.35) for b in bays] + [(b - W0 + .5, 6.05, b - W0 + bw - .5, 6.85) for b in bays]
    a.add(wall(L + .06, EAVE + .05, HW, holes), W, CREAMW, (W0, 0, 0)); a.add(wall(W0 + .06, H + .1, HW, [(.8, .95, 1.8, 1.95)]), W, CREAMW, (-.06, 0, 0))
    for i, b in enumerate(bays):
        x = b + bw / 2; a.add(casing(bw, 2.3, OAK, .2, .06), None, at=(x, 0, 0)); a.add(window(bw, 2.3, 0xffffff, 3, 1, .1), None, at=(x, 4.2, 0)); a.add(window(bw - 1.0, .8, 0xffffff, 2, 1, .1), None, at=(x, 6.45, 0))
        if i != 2: a.add(window(bw, 2.3, 0xffffff, 3, 1, .1, sill=False), None, at=(x, 1.15, 0))
        else: [a.add(window(.92, 2.28, 0xffffff, 1, 1, .05, sill=False), None, at=(b + bw - .46, 1.14, z)) for z in (-.05, .02)]
    a.add(window(1.0, 1.0, 0xffffff, 1, 2), None, at=(1.24, 1.45, 0))
    # 东墙（山墙）、西侧隔墙、北墙
    g = wall(9.12, EAVE, HW, [(1.0, .9, 2.3, 2.15), (3.2, .9, 4.4, 2.15), (1.3, 3.85, 3.1, 5.2), (5.9, 3.85, 7.5, 5.2), (3.5, 6.0, 5.6, 7.1), (4.21, LY, 5.11, LY + 2.02)]); a.add(g, W, CREAMW, (W1, 0, .06), ry=90)
    tri = [(-4.56, 0), (4.56, 0), (0, RIDGE - EAVE + .04)]; [a.add(prism(tri, HW, col=False), W, CREAMW, (x, EAVE, -4.5), ry=90, col=False) for x in (W1, W0)]; [a.block(HW, RIDGE - EAVE, 9.0, x, EAVE, -4.5) for x in (W1, W0)]   # 山墙尖：不给碰撞的话镜头会从这儿钻出去
    for z, w_ in ((-1.59, 1.3), (-3.74, 1.2)): a.add(window(w_, 1.25, 0xffffff, 2, 1), None, at=(W1, 1.525, z), ry=90)
    [a.add(window(w_, h_, 0xffffff, 2, 1), None, at=(W1, y, .06 - xx), ry=90) for w_, h_, y, xx in ((1.8, 1.35, 4.525, 2.2), (1.6, 1.35, 4.525, 6.7), (2.1, 1.1, 6.55, 4.55))]
    a.add(wall(9.12, EAVE, .1, [(3.5, 0, 4.45, 2.08), (5.3, 0, 6.25, 2.08), (5.5, LY, 6.4, LY + 2.02)]), W, CREAMW, (W0, 0, .06), ry=90)
    a.add(wall(W1 - .0, EAVE, HW, [(3.6, 1.55, 4.2, 2.05), (6.0, 1.5, 7.1, 2.1), (9.6, 1.05, 11.8, 2.3), (6.2, 4.0, 7.8, 5.1), (9.8, 4.0, 11.4, 5.1)]), W, CREAMW, (W1, 0, D1), ry=180); [a.add(window(w_, h_, 0xffffff, n, 1), None, at=(W1 - (x0 + x1) / 2, (y0 + y1) / 2, D1), ry=180) for x0, y0, x1, y1, w_, h_, n in ((3.6, 1.55, 4.2, 2.05, .6, .5, 1), (6.0, 1.5, 7.1, 2.1, 1.1, .6, 2), (9.6, 1.05, 11.8, 2.3, 2.2, 1.25, 3), (6.2, 4.0, 7.8, 5.1, 1.6, 1.1, 2), (9.8, 4.0, 11.4, 5.1, 1.6, 1.1, 2))]
    # 玄关和楼梯间
    a.add(wall(9.12, H + .1, HW, [(6.18, 0, 7.10, 2.08)]), W, CREAMW, (0, 0, -9.06), ry=-90)
    a.add(wall(2.6, H + .1, .1), W, CREAMW, (0, 0, -4.75)); a.b(2.7, .12, 9.1, W, 0xffffff, 1.3, H, -4.5, col=False); a.add(wall(2.6, H + .1, HW), W, CREAMW, (0, 0, -9.0))
    # 屋顶：两坡，带天窗
    sl = math.hypot(4.5, RIDGE - EAVE); an = math.degrees(math.atan2(4.5, RIDGE - EAVE)); sk = [(1.6, 1.5, 3.2, 2.9), (5.4, 1.5, 7.0, 2.9), (9.2, 1.5, 10.8, 2.9)]
    a.add(wall(L + .1, sl + .04, .14, sk), W, 0xfffaf0, (W0 - .05, EAVE + .07, 0), rx=-an, col=False); a.add(wall(L + .1, sl + .04, .14, [(8.2, 1.2, 9.8, 2.6), (10.62, 1.2, 12.02, 2.6)]), W, 0xfffaf0, (W0 - .05, EAVE + .07, D1), rx=an, col=False)
    for x0, y0, x1, y1 in sk: t = (y0 + y1) / 2 / sl; a.add(window(x1 - x0, y1 - y0, OAK, 2, 1, .16, sill=False), None, at=(W0 - .05 + (x0 + x1) / 2, EAVE + .07 + t * (RIDGE - EAVE), -t * 4.5), rx=-an, col=False)
    t = 1.9 / sl; [a.add(window(w_, 1.4, OAK, 1, 1, .16, sill=False), None, at=(W0 - .05 + x_, EAVE + .07 + t * (RIDGE - EAVE), D1 + t * 4.5), rx=an, col=False) for x_, w_ in ((9.0, 1.6), (11.32, 1.4))]   # 右边这扇在望远镜正前上方
    for x in np.linspace(W0 + .12, W1 - .12, 7):          # 人字梁 + 横拉梁
        for sg in (-1, 1): a.add(box(.13, sl, .2, .012), 'wood', OAK, (x, (EAVE + RIDGE) / 2 - .1, -4.5 + sg * 2.25), rx=-an * sg, col=False)
    for x in np.linspace(W0 + .12, W1 - .12, 7)[1:-1:2]: a.b(.12, .18, 4.4, 'wood', OAK, x, EAVE + .62, -4.5, r=.012, col=False)
    a.b(L, .26, .16, 'wood', OAK, cx, RIDGE - .3, -4.5, r=.012, col=False)
    # 二楼楼板（北边一条 + 东边一块）
    for x0, x1, z0, z1 in ((W0, W1, -9, -5), (XE, W1, -5, 0)): a.b(x1 - x0, .1, z1 - z0, 'floor', 0xf4e2c8, (x0 + x1) / 2, LY - .1, (z0 + z1) / 2); a.b(x1 - x0, .14, z1 - z0, W, 0xffffff, (x0 + x1) / 2, LY - .24, (z0 + z1) / 2, col=False)
    a.b(XE - W0 + .07, .3, .14, 'wood', OAK, (W0 + XE) / 2, LY - .3, -5.0, r=.012); a.b(.14, .3, 5.0, 'wood', OAK, XE, LY - .3, -2.5, r=.012); a.b(W1 - XE, .12, .14, 'wood', OAK, (W1 + XE) / 2, LY - .34, -5.0, r=.012, col=False); [a.b(.16, LY - .3, .16, 'wood', OAK, x, 0, z, r=.015) for x, z in ((4.62, -5.0), (XE, -5.0), (XE, -.2))]; [a.b(.16, TY - LY - .24, .16, 'wood', OAK, x, LY, -5.0, r=.015) for x in (4.62, XE + .3)]
    # 三楼楼板：整层，留楼梯口
    for x0, x1, z0, z1 in ((W0, 5.85, -9, 0), (9.62, W1, -9, 0), (5.85, 9.62, -9, -6.06), (5.85, 9.62, -4.94, 0)): a.b(x1 - x0, .1, z1 - z0, 'floor', 0xe8c8a0, (x0 + x1) / 2, TY - .1, (z0 + z1) / 2); a.b(x1 - x0, .14, z1 - z0, W, 0xffffff, (x0 + x1) / 2, TY - .24, (z0 + z1) / 2, col=False)
    [a.b(w_, .3, d_, 'wood', OAK, x, TY - .3, z, r=.01, col=False) for w_, d_, x, z in ((3.9, .08, 7.735, -6.08), (3.9, .08, 7.735, -4.92), (.08, 1.2, 5.83, -5.5), (.08, 1.2, 9.64, -5.5))]; [a.b(.14, .2, 9.0, 'wood', OAK, x, TY - .42, -4.5, r=.012, col=False) for x in (3.6, 11.3, 13.2)]
    # 玄关上面那一截（里面是卧室）的外墙
    a.add(wall(W0 + .3, 2.95, HW, [(.8, 1.0, 1.9, 2.1)]), W, CREAMW, (-.3, H + .12, 0)); a.add(window(1.1, 1.1, 0xffffff, 1, 2), None, at=(1.05, H + .12 + 1.55, 0)); a.b(.05, 1.1, .02, 'emit', 0xffd8a0, 1.05, H + 1.1, -.12, em=.8, col=False); a.b(W0 + .5, .14, 2.0, 'plain', WHITE, 1.1, H + 3.05, -.9, col=False); a.add(fence(W0 + .4, .9, 0x3a4a5a, 14), None, at=(1.1, H + 3.19, -.05), col=False)
    # 里间隔墙（z=−6.35）：直播间门、浴室门；厨房敞开
    a.add(wall(5.75, H + .06, .1, [(.95, 0, 1.8, 2.05), (2.55, 0, 3.35, 2.05)]), W, CREAMW, (W0, 0, -6.35)); [a.add(wall(2.65, H + .06, .1), W, CREAMW, (x, 0, -6.4), ry=90) for x in (4.82, 8.35)]; a.add(wall(2.65, H + .06, .1), W, CREAMW, (W0 + .1, 0, -6.4), ry=90)
    # 踢脚线
    for x0, x1, z, s in ((2.7, 3.5, -6.29, 1), (4.45, 5.1, -6.29, 1), (6.0, 8.3, -6.29, 1)): a.b(x1 - x0, .08, .018, 'plain', WHITE, (x0 + x1) / 2, 0, z, r=.003, col=False)
    a.b(.018, .08, 9.0, 'plain', WHITE, W1 - .07, 0, -4.5, r=.003, col=False)
    # 高窗帘
    for x in (2.86, 5.85, 8.85): a.place(curtain(.36, 5.24, 0x8fc0e4, amp=.05), x, .04, -.17, col=False)
    a.add(tube([(2.75, 5.36, -.17), (9.45, 5.36, -.17)], .016, 8), 'metal', GOLD, col=False)
    for y, c in ((.04, 0x8fc0e4), (LY + .04, 0xffc88a)): [a.place(curtain(.34, 2.42 if y < 1 else 2.36, c, amp=.05), x, y, -.17, col=False) for x in (11.85, 14.82)]; a.add(tube([(9.8, y + 2.47, -.17), (14.95, y + 2.47, -.17)], .014, 8), 'metal', GOLD, col=False)

def living(a):
    X = W0 + .065
    # 电视墙（西）
    a.b(.03, 4.1, 3.0, 'plaster', TEAL, X, .08, -1.75, col=False); [a.b(.035, 4.0, .035, 'wood', SLAT, X + .03, .08, z0 + i * .075, r=.006, col=False) for z0 in (-3.3, -.75) for i in range(9)]
    a.add(cabinet(2.5, .42, .42, OAK, 0, 1, knob=WALNUT), None, at=(X + .25, 0, -1.75), ry=90); t = G(); t.b(1.86, 1.08, .035, 'plain', 0x16161c, 0, 0, 0, r=.01, a=.35); t.b(.5, .012, .2, 'metal', 0x303038, 0, -.07, 0, r=.004); t.b(.06, .08, .03, 'metal', 0x303038, 0, -.07, -.01); a.add(t, None, at=(X + .2, .49, -1.75), ry=90); a.dyn('tvScreen', G().add(quad(1.8, 1.0125), 'emit', 0x0c0f16, em=.3, col=False), (X + .2225, 1.035, -1.75), 90)
    s = G(); small_stuff(s, 0, -.3, -.02, plants=False); a.add(s, None, at=(X + .3, .42, -.62), ry=90, col=False); a.place(plush_panda(.62), X + .3, .42, -2.88, 78); a.add(frame('art_dusk', .62, OAK), None, at=(X + .02, 2.55, -1.3), ry=90); a.add(frame('art_star', .4, 0x2c3a5a), None, at=(X + .02, 2.55, -2.1), ry=90); a.add(frame('po_panda', .5, WHITE), None, at=(X + .02, 3.45, -1.75), ry=90); a.add(led_strip(2.4, 0xffd8a0, 5), None, at=(X + .02, .455, -1.75), ry=90)
    # 沙发区
    a.add(rug(3.3, 2.7, 0xf6ead2, 0x5a9ac8), None, at=(4.9, 0, -1.8)); a.add(sofa(2.5, 0x2f8f9e), None, at=(6.55, 0, -1.8), ry=-90); [a.add(cushion(c, .4, .4), None, at=(6.62, .68, z), ry=-90, rx=68) for c, z in ((0xff9a3a, -2.72), (0xffe2a0, -.92))]; a.place(plush_panda(.8), 6.62, .5, -.72, -100)
    a.place(round_table(.5, .38), 5.0, 0, -1.8); a.place(kettle(0x5aa0c8), 5.1, .38, -1.66, 40, sc=.8); [a.c(.035, .08, 'plain', c, x, .38, z, r2=.04, a=.4) for c, x, z in ((0xffffff, 4.8, -1.62), (0xf6c04a, 4.88, -2.06))]; a.add(decal('mag0', .2), None, at=(5.22, .384, -2.02), rx=-90, ry=24); a.place(pouf(0xff8a5a, .3, .38), 4.7, 0, -.62); a.place(pouf(0x5ab06a, .27, .34), 4.3, 0, -3.35); a.place(floor_lamp(), 6.9, 0, -3.35); a.light(6.9, 1.52, -3.35, 0xffc88a, 34, .1, halo=.5)
    # 竖琴熊：客厅的立式钢琴
    p = G(); p.b(1.5, 1.15, .32, 'plain', 0x1c2a44, 0, 0, -.16, r=.02, a=.35); p.b(1.5, .1, .34, 'plain', 0x1c2a44, 0, .64, .14, r=.015, a=.35); [p.b(.07, .64, .07, 'plain', 0x1c2a44, sx * .7, 0, .26, r=.01, a=.35) for sx in (-1, 1)]; p.add(manual(1.3, 4, .15), None, at=(0, .765, .2), ry=180, col=False); p.b(.5, .28, .012, 'wood', WALNUT, 0, .92, .04, rx=-14, col=False); p.b(.2, .26, .003, 'paper', 0xffffff, -.11, .94, .05, rx=-14, col=False); p.b(.2, .26, .003, 'paper', 0xffffff, .11, .94, .05, rx=-14, col=False); q = G(); small_stuff(q, 0, -.6, .6); p.add(q, None, at=(0, 1.15, -.16), col=False); a.place(p, 14.6, 0, -2.7, -90); a.place(stool(0x1c2a44, .48, .18, 'leather', 0xe8584a), 13.85, 0, -2.7)
    # 沙发背后的鱼缸：两面都能看；水草、石头、小鸟居。鱼是运行时放进去的（捞到几条养几条）
    fk = G(); fk.b(1.86, .66, .46, 'wood', OAK, 0, 0, 0, r=.012); [fk.b(.58, .54, .012, 'wood', shade(OAK, 1.08), -.61 + i * .61, .07, q * .232, r=.006, col=False) for i in range(3) for q in (-1, 1)]; [fk.add(sphere(.016, 10, 7), 'metal', GOLD, (-.61 + i * .61 + .22, .36, q * .246), col=False) for i in range(3) for q in (-1, 1)]; fk.b(1.84, .03, .44, 'plain', 0x2c3a5a, 0, .66, 0, r=.008, col=False); fk.b(1.76, .05, .38, 'plain', 0xf0dcb0, 0, .69, 0, a=.95, col=False)
    [fk.add(sphere(.03 + .02 * (i % 3), 9, 6, .7), 'plain', [0xe8e4dc, 0xb8c0c8, 0xd8a888][i % 3], (-.8 + i * .125, .745, math.sin(i * 2.3) * .13), col=False) for i in range(14)]; [fk.add(plant_pot(.012, .012, n_, L, .03, c=c, bend=.35), None, at=(x, .735, z), col=False) for x, z, L, n_, c in ((-.74, -.08, .36, 9, 0x3fae5a), (-.6, .08, .26, 8, 0x6ac85a), (.42, -.1, .3, 9, 0x3fae7a), (.76, .02, .38, 10, 0x4ab85a), (.62, .1, .2, 7, 0xe8607a))]
    tg = 0xe0432c; [fk.add(cyl(.014, .3, 10), 'plain', tg, (-.12 + q * .1, .735, 0), col=False) for q in (-1, 1)]; fk.b(.32, .025, .035, 'plain', 0x3a2a2a, -.12, 1.03, 0, r=.006, col=False); fk.b(.28, .02, .028, 'plain', tg, -.12, 1.008, 0, r=.004, col=False); fk.b(.22, .016, .02, 'plain', tg, -.12, .95, 0, col=False); fk.add(stone_lantern(5), None, at=(.2, .735, .04), sc=.16, col=False)
    [fk.add(quad(1.8, .62), 'glass', 0xd8f4ff, (0, 1.04, q * .205), ry=0 if q > 0 else 180, col=False) for q in (-1, 1)]; [fk.add(quad(.41, .62), 'glass', 0xd8f4ff, (q * .9, 1.04, 0), ry=90 * q, col=False) for q in (-1, 1)]; [fk.b(.02, .64, .02, 'metal', 0xe8ecf0, q * .9, .7, r_ * .205, col=False) for q in (-1, 1) for r_ in (-1, 1)]; fk.b(1.86, .05, .46, 'plain', 0xfaf6ee, 0, 1.35, 0, r=.015, col=False); fk.b(1.6, .012, .12, 'emit', 0xe8faff, 0, 1.336, 0, em=6, col=False)
    fk.parts[0]['g'].col = cbox(1.88, 1.4, .48, (0, .37, 0)); a.add(fk, None, at=(7.5, 0, -1.8), ry=90); a.light(7.5, 1.28, -1.8, 0xc8f0ff, 14, .2)
    # 餐桌（打牌的地方）
    a.place(rug(2.5, 2.5, 0xe8d6b8, 0xd8785a, True, 5), 11.7, 0, -2.3); a.place(round_table(.62, .72, OAK, WALNUT), 11.7, 0, -2.3); [a.dyn('dc%d' % i, chair(OAK, c), at, ry, i < 2) for i, (c, at, ry) in enumerate(((0xff9a4a, (11.7, 0, -1.43), 180), (0x4aa0d0, (11.7, 0, -3.17), 0), (0xff6a86, (12.55, 0, -2.6), -70), (0x5ab98a, (10.85, 0, -2.6), 70), (0xf2c14e, (12.3, 0, -2.95), -40)))]; a.place(pendant(0xffb03a, .3, .62), 11.7, LY - .24, -2.3); a.light(11.7, 1.86, -2.3, 0xffcf90, 60, .12, halo=.6)
    b = G(); b.add(lathe([(0, 0), (.06, 0), (.14, .07), (.13, .07), (.055, .012), (0, .012)], 24, col=False), 'wood', WALNUT); [b.add(sphere(.04, 14, 9, .9), 'plain', 0xff9422, (math.cos(i * 1.26) * .065, .055, math.sin(i * 1.26) * .065), a=.9, col=False) for i in range(5)]; b.add(sphere(.04, 14, 9, .9), 'plain', 0xff9e2e, (0, .1, 0), a=.9, col=False); a.dyn('bowl', b, (12.1, .72, -2.55))
    # 东墙：展示架（4 层 × 7 格，空着，东西由玩家亲手摆），下面一排抽屉，两边灯带
    d = G(); w_, h_ = 3.0, 1.85; d.add(cabinet(w_, .5, .4, OAK, 0, 1, knob=GOLD), None); [d.b(.035, h_, .32, 'wood', OAK, sx * (w_ / 2 - .018), .5, -.03, r=.005) for sx in (-1, 1)]; d.b(w_ - .06, h_, .014, 'wood', 0xf6e8d0, 0, .5, -.185); [d.b(w_ - .06, .028, .31, 'wood', OAK, 0, .5 + (i + 1) * h_ / 4 - .028, -.03, r=.005) for i in range(4)]; [d.b(w_ - .1, .008, .014, 'emit', 0xffe0b0, 0, .5 + (i + 1) * h_ / 4 - .04, .1, em=6, col=False) for i in range(4)]; d.add(decal('sg_star', .2, glow=1.4), None, at=(0, 2.52, -.12)); d.b(.3, .3, .03, 'wood', WALNUT, 0, 2.37, -.15, r=.02, col=False)
    return d

def display(a, d):
    """展示架靠东墙，在餐桌和橱柜之间，前面没有东西挡"""
    x, z = W1 - .28, -6.0; a.add(d, None, at=(x, 0, z), ry=-90); [a.light(x - .75, 1.6, z + s * .8, 0xffe2b8, 12, .3) for s in (-1, 1)]
    a.meta['display'] = dict(x=x + .02, z=z, ry=-90, cols=7, dx=.4, ys=[.5, .9625, 1.425, 1.8875], y0=.0)

def corner(a):
    """东南角：阳光角（吊椅、龟背竹、小书架）；东墙：书架和咖啡角"""
    def fill(g, i, y, w): g.add(books(w * .46, .24, .17), None, at=(-w * .26 if i % 2 else w * .26, y, 0), col=False); small_stuff(g, y, *((0.02, w / 2) if i % 2 else (-w / 2, -.02)))
    e = G(); R = .62; e.add(lathe([(R * math.cos(t), R * 1.25 * math.sin(t)) for t in np.linspace(-1.5, .2, 12)], 22, 150, 390, caps=False, col=False), 'wood', 0xe8c088, (0, 1.0, 0)); [e.add(tube([(R * math.cos(b_) * math.cos(t), 1.0 + R * 1.25 * math.sin(t), R * math.sin(b_) * math.cos(t)) for t in np.linspace(-1.5, 1.57, 16)], .013, 6), 'wood', 0xd8a868, col=False) for b_ in np.linspace(2.9, 6.6, 11)]; e.add(torus(.3, .012, 20, 6), 'wood', 0xd8a868, (0, 1.72, 0), col=False); e.add(tube([(0, 1.78, 0), (0, LY - .24, 0)], .012, 6), 'metal', GOLD, col=False); e.add(cushion(0xffe2a0, .8, .7), None, at=(0, .5, -.02), rx=6); e.add(cushion(0xff8a7a, .42, .42), None, at=(0, .82, -.3), rx=66)
    a.add(e, None, at=(14.05, 0, -.95), ry=-30, col=False); a.block(.9, 1.4, .9, 14.05, 0, -.95); a.place(monstera(1.3), 14.5, 0, -.35); a.place(monstera(.9, 0xe87a4a), 13.2, 0, -.4); a.place(plant_pot(.16, .26, 16, .6, .07), 14.7, 0, -1.62)
    a.add(shelf(1.1, .8, .3, 2, OAK, fill=fill), None, at=(6.7, 0, -6.14)); q = G(); small_stuff(q, 0, -.5, .5); a.add(q, None, at=(6.7, .8, -6.14), col=False); a.place(plant_pot(.18, .3, 16, .7, .08), 7.65, 0, -6.05); a.add(frame('art_dusk', .7, WALNUT), None, at=(6.7, 1.75, -6.285))
    # 挂旗和纸灯笼：横跨挑高
    fl = [0xff7a6a, 0xffc84a, 0x5ab0e0, 0x7ac86a, 0xff9ac0]
    for i in range(26): t = i / 25; x = W0 + .3 + t * (L_ := XE - W0 - .5); y = 4.6 - math.sin(t * math.pi) * .55; a.add(prism([(-.1, 0), (0, -.19), (.1, 0)], .003, col=False), 'fabric', fl[i % 5], (x, y, -.7 - 2.2 * t), col=False)
    a.add(tube([(W0 + .3 + t * (XE - W0 - .5), 4.6 - math.sin(t * math.pi) * .55, -.7 - 2.2 * t) for t in np.linspace(0, 1, 26)], .006, 5), 'fabric', WHITE, col=False)
    for x, y, z, r in ((5.0, 4.2, -2.2, .34), (6.0, 4.75, -1.5, .26), (4.3, 4.85, -1.2, .22), (7.6, 4.5, -2.6, .3)): a.add(sphere(r, 20, 14), 'emit', 0xffecd0, (x, y, z), em=1.5, col=False); a.add(tube([(x, y + r, z), (x, TY - .24, z)], .005, 5), 'plain', INK, col=False); a.light(x, y, z, 0xffd6a0, 60 * r / .3, r, halo=0)

def kitchen_(a):
    a.add(kitchen(4.4, 0x3f8296, upper=False), None, at=(10.75, 0, D1 + .4)); a.b(6.4, .7, .012, 'subwaytile', 0xfdfbf4, 11.8, .86, D1 + .075, col=False); a.add(fridge(), None, at=(13.5, 0, D1 + .42)); a.add(cabinet(.9, 2.1, .6, 0x3f8296, 2), None, at=(14.45, 0, D1 + .37)); a.place(ricecooker(), 9.0, .86, D1 + .35); a.place(microwave(), 12.6, .86, D1 + .32)
    for x0 in (9.6, 12.1): a.b(1.5, .03, .24, 'wood', OAK, x0, 2.42, D1 + .2, r=.006, col=False); q = G(); small_stuff(q, 0, -.7, .7, hmax=.16); a.add(q, None, at=(x0, 2.45, D1 + .2), col=False)
    a.light(9.4, 1.9, D1 + .7, 0xffd9a0, 24, .1); a.light(12.0, 1.9, D1 + .7, 0xffe6c4, 24, .1)
    # 中岛吧台
    g = G(); g.b(3.0, .88, .7, 'wood', 0x3f8296, 0, 0, 0, r=.01); [g.b(.68, .7, .02, 'wood', shade(0x3f8296, 1.12), -1.1 + i * .74, .1, .35, r=.006, col=False) for i in range(4)]; g.b(3.2, .05, .95, 'terrazzo', 0xfaf4ea, 0, .88, .06, r=.012, a=.5)
    o = Off(a, -1.2, 0, 0); o.add(g, None, at=(12.1, 0, -6.75)); [o.place(stool(OAK, .66, .17, 'leather', c), 11.1 + i * .85, 0, -5.95) for i, c in enumerate((0xff9a4a, 0xffd04a, 0x5ab0d8))]; o.place(kettle(0xffc83a), 13.2, .93, -6.8, 60); q = G(); [q.add(sphere(.04, 14, 9, .9), 'plain', c, (math.cos(i * 1.3) * .07, .05, math.sin(i * 1.3) * .07), col=False) for i, c in enumerate((0xff9422, 0xff9422, 0xe8483a, 0x9ad04a, 0xff9422))]; q.add(lathe([(0, 0), (.07, 0), (.17, .07), (.16, .07), (.06, .012), (0, .012)], 24, col=False), 'plain', WHITE, col=False); o.place(q, 11.5, .93, -6.75); [o.c(.035, .1, 'plain', c, x, .93, z, r2=.042, a=.4, col=False) for c, x, z in ((0xffffff, 12.0, -6.5), (0x7ac0e0, 12.22, -6.62), (0xffb0a0, 12.7, -6.5))]
    for x in (11.3, 12.1, 12.9): o.place(pendant([0xffb03a, 0xf4efe4, 0x4aa8b8][int((x - 11.3) / .8 + .1)], .13, .62, 9), x, LY - .24, -6.7); o.light(x, 1.92, -6.7, 0xffd09a, 22, .08, halo=.35)
    for x, z in ((4.2, -5.7), (7.0, -5.7), (9.6, -5.7), (9.4, -7.7), (13.9, -7.6), (13.9, -5.7)): a.c(.055, .012, 'emit', 0xfff0d0, x, LY - .252, z, em=9, col=False); a.light(x, LY - .33, z, 0xffe0b0, 26, .06, 120, (x, 0, z))
    ck = G(); ck.add(cyl(.19, .05, 32, bev=.012), 'plain', 0xf4f0e8, rx=90, col=False); ck.add(decal('clock7', .33), None, at=(0, 0, .051)); [ck.add(sphere(.068, 14, 9), 'plush', INK, (s * .14, .17, .02), sc=(1, 1, .5), col=False) for s in (-1, 1)]; a.add(ck, None, at=(4.78, 2.05, -6.29)); a.place(umbrella_stand(), 2.86, 0, -6.02); a.place(plant_pot(.15, .24, 11, .46), 3.24, 0, -5.98)

def rail(a, P, n_, h=.94):
    for t in np.linspace(0, 1, n_): p = np.array(P[0]) * (1 - t) + np.array(P[1]) * t; a.add(tube([tuple(p), (p[0], p[1] + h, p[2])], .012, 6), 'metal', 0x2c3444, col=False)
    a.add(tube([(P[0][0], P[0][1] + h, P[0][2]), (P[1][0], P[1][1] + h, P[1][2])], .026, 8), 'wood', WALNUT, col=False); (x0, y0, z0), (x1, y1, z1) = P; L = math.hypot(x1 - x0, z1 - z0); k = max(1, int(L / .5)) if abs(y1 - y0) > .1 else 1; ry = -math.degrees(math.atan2(z1 - z0, x1 - x0))
    for i in range(k): u = (i + .5) / k; a.block(L / k, 1.2, .06, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, z0 + (z1 - z0) * u, ry)
def flight(a, x0, y0, z, d, w=.96, n=15, run=.27):
    """悬空楼梯：从 x0 往 d 方向升一层。返回顶端 x"""
    rise = LY / n; top = x0 + d * run * (n - 1)
    for i in range(n - 1): a.b(run + .05, .055, w, 'wood', OAK, x0 + d * run * (i + .5), y0 + (i + 1) * rise - .055, z, r=.012)
    for s in (-1, 1): a.add(tube([(x0 + d * .05, y0 + .02, z + s * .4), (top - d * .05, y0 + LY - .16, z + s * .4)], .05, 6), 'wood', WALNUT, col=False)
    [a.block(run + .02, (i + 1) * rise, w, x0 + d * run * (i + .5), y0, z) for i in range(8)]; return top
def up_stairs(a):
    """一楼 → 二楼：沿回廊边往西升；二楼 → 三楼：叠在它后面往东升"""
    z = -4.45; w = .96; x0 = 9.35; top = flight(a, x0, 0, z, -1); s = z + w / 2; a.b(1.0, .1, w + .1, 'floor', 0xf4e2c8, top - .5, LY - .1, z); a.b(1.0, .16, w + .06, 'wood', OAK, top - .5, LY - .25, z, col=False)
    rail(a, ((x0, 0, s), (top, LY, s)), 17); rail(a, ((top, LY, s), (top - 1.0, LY, s)), 6); rail(a, ((top - 1.0, LY, s), (top - 1.0, LY, -4.97)), 5); rail(a, ((top - 1.0, LY, -4.97), (W0 + .1, LY, -4.97)), 11); rail(a, ((top, LY, -4.97), (XE, LY, -4.97)), 19); rail(a, ((XE, LY, -4.97), (XE, LY, -.14)), 24)
    a.block(x0 - top, 3.0, .05, (x0 + top) / 2, 0, -4.95)
    z2 = -5.5; x1 = 5.75; t2 = flight(a, x1, LY, z2, 1); rail(a, ((x1, LY, z2 - w / 2), (t2, TY, z2 - w / 2)), 17); rail(a, ((x1 + .5, LY + .38, z2 + w / 2), (t2, TY, z2 + w / 2)), 15)
    # 三楼楼梯口围栏
    rail(a, ((5.8, TY, -6.1), (9.62, TY, -6.1)), 18); rail(a, ((5.8, TY, -4.9), (9.62, TY, -4.9)), 18); rail(a, ((5.8, TY, -6.1), (5.8, TY, -4.9)), 6)

def second(a):
    """二楼：卧室门、街机、台球桌、乐队角、窗边沙发"""
    Y = LY; a.add(door(.88, 2.0, WHITE), None, at=(W0, Y, -5.89), ry=90); a.add(casing(.9, 2.02, WHITE, .16), None, at=(W0, Y, -5.89), ry=90); a.b(.6, .015, .8, 'plush', 0x5a8ad0, W0 + .5, Y, -5.89, col=False); a.add(decal('sg_star', .2, glow=1.5), None, at=(W0 + .06, Y + 2.28, -5.89), ry=90)
    # 街机一排（北墙）+ 霓虹熊猫
    for x, z, g_, c in ((11.75, D1 + .56, home_taiko(), 0xffb070), (13.08, D1 + .56, home_mai(), 0xff9ae0), (14.42, D1 + .64, home_racer(), 0xffb090)): a.place(g_, x, Y, z, 0); a.light(x, Y + 1.5, D1 + 1.5, c, 8, .2)
    N = lambda P, c, r=.018, em=7: a.add(tube(P, r, 7), 'emit', c, em=em, col=False); C = lambda cx, cy, r, c, a0=0, a1=360, z=D1 + .1: N([(cx + math.cos(t * D2R) * r, Y + cy + math.sin(t * D2R) * r, z) for t in np.linspace(a0, a1, 26)], c)
    C(10.3, 1.65, .36, 0xffffff); C(10.03, 1.95, .13, 0xff6ac0, -20, 215); C(10.57, 1.95, .13, 0xff6ac0, -35, 200); C(10.17, 1.69, .07, 0x5ae0ff); C(10.43, 1.69, .07, 0x5ae0ff); a.light(10.3, Y + 1.65, D1 + .7, 0xffb0e8, 16, .3); a.add(shelf(1.3, .8, .3, 2, WALNUT, fill=lambda g, i, y, w: g.add(books(w * .8, .24, .17), None, at=(0, y, 0), col=False)), None, at=(10.3, Y, D1 + .24)); q = G(); small_stuff(q, 0, -.55, .55); a.add(q, None, at=(10.3, Y + .8, D1 + .24), col=False)
    # 台球桌（东边那块）
    a.add(rug(3.6, 2.6, 0x3a5a7a, 0xffc86a), None, at=(12.4, Y, -2.5)); a.place(pool(), 12.4, Y, -2.5, 0); lp = G(); lp.b(1.5, .06, .4, 'plain', 0x1f6f5a, 0, 0, 0, r=.02, col=False); lp.b(1.4, .02, .3, 'emit', 0xffe8c0, 0, -.012, 0, em=8, col=False); [lp.add(tube([(x, .06, 0), (x, .82, 0)], .006, 5), 'metal', GOLD, col=False) for x in (-.6, .6)]; a.add(lp, None, at=(12.4, TY - .24 - .82, -2.5)); a.rectlight(12.4, TY - 1.1, -2.5, 1.4, .3, 0xffe2b8, 44)
    ck = G(); ck.b(.7, 1.0, .06, 'wood', WALNUT, 0, 0, 0, r=.02, col=False); [ck.add(tube([(x, -.45, .06), (x, .85, .05)], .012, 6), 'wood', 0xe8c088, col=False) for x in (-.24, -.08, .08, .24)]; a.add(ck, None, at=(W1 - .1, Y + .9, -3.5), ry=-90)
    # 客房的门（东墙，通连廊）
    a.add(door(.88, 2.0, OAK), None, at=(W1, Y, GZ), ry=-90); a.add(casing(.9, 2.02, WHITE, .16), None, at=(W1, Y, GZ), ry=90); a.b(.6, .015, .8, 'plush', 0xf0a85a, W1 - .5, Y, GZ, col=False); a.add(decal('pl_wing', .62), None, at=(W1 - .07, Y + 2.25, GZ), ry=-90); a.light(W1 - .8, TY - .5, GZ, 0xffdcb0, 24, .1)
    a.add(sofa(1.7, 0xd8653a), None, at=(12.4, Y, -.6), ry=180); a.place(plush_panda(.6, 0x3f8cf0), 13.0, Y + .48, -.6, 170); a.place(plant_pot(.2, .34, 16, .6, .08, pot=0x5a9ad8), 14.6, Y, -.5); a.place(floor_lamp(0xffd8a0), 10.2, Y, -.55); a.light(10.2, Y + 1.5, -.55, 0xffc88a, 30, .1, halo=.4)
    # 乐队角（西北）
    a.add(rug(3.2, 1.9, 0xc85a4a, 0xffd8a0, False, 5), None, at=(6.2, Y, -7.9)); a.place(amp(.8, .6), 4.9, Y, D1 + .32); a.place(guitar(0xffc83a), 5.75, Y, D1 + .32, 0); a.place(guitar(0x3f8cf0), 6.35, Y, D1 + .32, 0); kb = G(); kb.b(1.25, .1, .32, 'plain', 0x22222a, 0, .78, 0, r=.012, a=.5); kb.add(manual(1.16, 4, .15), None, at=(0, .9, .06), ry=180, col=False); [kb.add(tube([(s * .5, .02, -.16 * s_), (-s * .5, .78, .12 * s_)], .013, 6), 'metal', 0x2c2c34, col=False) for s in (-1, 1) for s_ in (1,)]; a.place(kb, 7.7, Y, D1 + .42)
    [a.add(frame(n, .5, WHITE), None, at=(x, Y + y, D1 + .075)) for n, x, y in (('po_idol', 3.4, 1.6), ('po_light', 4.7, 1.75), ('po_witch', 9.35, 1.7))]; a.place(monstera(1.0, 0x5a9ad8), 3.1, Y, -8.5); a.place(pouf(0x5ab0a0, .36, .38), 3.6, Y, -7.5); a.place(pouf(0xffb03a, .3, .34), 4.5, Y, -7.0)
    for x, z in ((4.0, -7.2), (6.4, -7.4), (9.0, -7.4), (11.2, -6.6), (13.4, -6.6), (10.6, -3.4), (14.0, -3.4)): a.c(.055, .012, 'emit', 0xfff0d0, x, TY - .252, z, em=9, col=False); a.light(x, TY - .33, z, 0xffdcb0, 34, .06, 130, (x, LY, z))

HM = (8.15, -3.35)                                         # 吊床中心：三楼中间那块空地，四面都不挨着东西
def loft(a):
    """阁楼：望远镜、懒人沙发、唱片角、收藏柜、书桌、吊床"""
    Y = TY; a.add(rug(2.6, 1.9, 0xfff2dc, 0xb07ad8), None, at=(11.6, Y, -6.6)); a.place(pouf(0x7a8ae0, .42, .42), 11.0, Y, -6.9); a.place(pouf(0xff9ac0, .4, .4), 12.2, Y, -7.0); a.place(plush_panda(1.1, 0x3f8cf0), 11.65, Y, -7.7, 6); a.place(round_table(.32, .3), 11.65, Y, -6.2)
    # 望远镜对着北坡右边那扇天窗
    t = G(); [t.add(tube([(0, 1.0, 0), (math.cos(k) * .42, 0, math.sin(k) * .42)], .02, 7), 'wood', WALNUT, col=False) for k in (.5, 2.6, 4.7)]; t.add(cyl(.05, .1, 14), 'metal', GOLD, (0, .96, 0), col=False); tt = G(); tt.add(cyl(.062, .78, 20, .075), 'plain', 0x24407a, (0, -.3, 0), rx=0, a=.3, col=False); tt.add(cyl(.085, .09, 20), 'metal', GOLD, (0, .46, 0), col=False); tt.add(cyl(.03, .16, 12), 'metal', GOLD, (0, -.45, 0), col=False); tt.add(cyl(.018, .22, 8), 'metal', GOLD, (.09, -.02, 0), col=False); t.add(tt, None, at=(0, 1.16, 0), rx=-46, col=False); a.add(t, None, at=(13.87, Y, -6.25)); a.block(.6, 1.3, .6, 13.87, Y, -6.25)
    # 收藏矮柜（北侧矮墙一排）
    def fill(g, i, y, w): (small_stuff(g, y, -w / 2, -.04), g.add(books(w * .42, .24, .17), None, at=(w * .27, y, 0), col=False)) if i % 2 else (g.add(books(w * .5, .24, .17), None, at=(-w * .24, y, 0), col=False), small_stuff(g, y, .06, w / 2))
    for i in range(5): a.add(shelf(1.3, .82, .3, 2, OAK, fill=fill), None, at=(6.0 + i * 1.34, Y, D1 + .24)); q = G(); small_stuff(q, 0, -.55, .55); a.add(q, None, at=(6.0 + i * 1.34, Y + .82, D1 + .24), col=False)
    # 唱片角
    rc = G(); rc.add(cabinet(1.1, .6, .42, WALNUT, 2), None); rc.b(.46, .09, .36, 'plain', 0xe8583a, -.2, .6, 0, r=.015, a=.5); rc.add(cyl(.15, .012, 30), 'plain', 0x14141a, (-.24, .69, 0), a=.3, col=False); rc.add(cyl(.05, .014, 20), 'plain', 0xffc83a, (-.24, .69, 0), col=False); rc.add(tube([(-.03, .72, -.1), (-.06, .73, .06), (-.14, .715, .1)], .006, 5), 'metal', STEEL, col=False); rc.add(books(.34, .3, .3), None, at=(.32, .6, 0), col=False); a.add(rc, None, at=(4.4, Y, D1 + .3)); a.add(frame('po_idol', .4, OAK), None, at=(4.4, Y + 1.12, D1 + .075), rx=0)
    # 书桌（对着东窗）
    a.add(table(1.5, .6, .72, OAK), None, at=(14.55, Y, -4.4), ry=-90); a.add(monitor(.56, 'scr_live', 1.6), None, at=(14.68, Y + .72, -4.2), ry=-90); a.add(keyboard(), None, at=(14.4, Y + .72, -4.25), ry=-90, col=False); a.place(table_lamp(0xffb03a), 14.6, Y + .72, -4.95); a.light(14.6, Y + 1.05, -4.95, 0xffc88a, 16, .07, halo=.3); a.place(stool(OAK, .46, .18, 'fabric', 0x5ab06a), 13.85, Y, -4.3)
    # 吊床
    hx, hz = HM; hm = G(); hy = lambda x: .44 + .30 * np.abs(x / 1.2) ** 2 + .16 * np.clip(x / 1.2, 0, 1) ** 2      # 布面高度：头那边（+x）略高
    hm.add(grid(lambda u, v: ((u - .5) * 2.5, hy((u - .5) * 2.5) + .17 * np.abs(2 * v - 1) ** 2.4, (v - .5) * 1.04), 28, 12, 2.5, 1.1, two=True), 'fabric', 0xffb84a, col=False); [hm.add(grid(lambda u, v: ((u - .5) * 2.5, hy((u - .5) * 2.5) + .172 * np.abs(2 * (q + v * .07) - 1) ** 2.4 + .004, (q + v * .07 - .5) * 1.04), 28, 2, 2.5, .08, two=True), 'fabric', 0xfff4e0, col=False) for q in (.12, .3, .63, .81)]
    [hm.add(tube([(s_ * 1.26, hy(s_ * 1.25) + .06, -.5), (s_ * 1.26, hy(s_ * 1.25) + .06, .5)], .022, 8), 'wood', OAK, col=False) for s_ in (-1, 1)]; [hm.add(tube([(s_ * 1.26, hy(s_ * 1.25) + .06, z_), (s_ * 1.72, 1.3, 0)], .008, 5), 'fabric', WHITE, col=False) for s_ in (-1, 1) for z_ in (-.46, -.23, 0, .23, .46)]
    hm.add(tube([(1.78 * math.sin(q), .07 + 1.3 * (1 - math.cos(q)) / (1 - math.cos(1.35)) if abs(q) < 1.35 else 1.37, 0) for q in np.linspace(-1.35, 1.35, 25)], .05, 9), 'wood', OAK, col=False); [hm.b(.1, .07, 1.15, 'wood', OAK, x_, 0, 0, r=.015, col=False) for x_ in (-.62, .62)]; hm.add(box(.3, .11, .52, .05, 3, .04, col=False), 'fabric', 0x5ac0d8, (.98, float(hy(.98)) + .09, 0), rz=22)
    a.add(hm, None, at=(hx, Y, hz)); a.block(3.4, 1, .9, hx, Y, hz)
    # 原来那块空出来的地方：矮桌、坐垫
    a.add(rug(2.4, 1.5, 0xe8f0d8, 0x6fae6a), None, at=(6.9, Y, -7.3)); a.place(round_table(.36, .32), 6.9, Y, -7.3); a.place(pouf(0x6fc08a, .3, .2), 6.2, Y, -7.3); a.place(pouf(0xffb03a, .3, .2), 7.6, Y, -7.3); a.place(kettle(0x5aa0c8), 6.9, Y + .32, -7.32, 60, sc=.7)
    # 南半边：天窗下的大床垫、画架、矮桌、行李箱
    a.b(2.2, .2, 1.7, 'fabric', 0xfff4e6, 5.0, Y, -2.2, r=.06, s=2); a.add(box(2.24, .1, 1.2, .05, 2, .03, col=False), 'fabric', 0x7a9ae0, (5.0, Y + .24, -1.95)); [a.add(cushion(c, .5, .36), None, at=(x, Y + .27, -2.82), ry=r, rx=14) for c, x, r in ((0xffe2a0, 4.45, 6), (0xffb0c4, 5.4, -8))]; a.place(plush_panda(.7), 5.9, Y + .2, -2.5, -30); a.place(table_lamp(0xffb03a), 6.42, Y, -2.2); a.light(6.42, Y + .34, -2.2, 0xffc88a, 14, .07, halo=.3)
    es = G(); [es.add(tube([(0, 1.5, 0), (x, 0, z)], .018, 6), 'wood', OAK, col=False) for x, z in ((-.34, .16), (.34, .16), (0, -.4))]; es.b(.8, .04, .08, 'wood', OAK, 0, .62, .14, col=False); es.b(.74, .6, .025, 'plain', WHITE, 0, .66, .13, rx=-9, col=False); a.add(es, None, at=(10.6, Y, -4.5), ry=-90); a.dyn('easelart', G().add(quad(.7, .56), 'plain', WHITE, (0, .96, .149), rx=-9, col=False), (10.6, Y, -4.5), -90); a.block(.5, 1.3, .6, 10.6, Y, -4.5); [a.c(.035, .09, 'plain', c, 10.1 + i * .1, Y, -5.1 + (i % 2) * .08, col=False) for i, c in enumerate((0xe8483a, 0xffc83a, 0x3f8cf0, 0x5ab06a))]
    a.add(rug(2.6, 2.0, 0xdfeaf4, 0xe8785a, True, 4), None, at=(12.2, Y, -2.2)); a.add(sofa(1.9, 0x7a8ae0), None, at=(12.2, Y, -1.15), ry=180); a.place(round_table(.4, .34), 12.2, Y, -2.3); a.place(kettle(0xe8584a), 12.25, Y + .34, -2.3, 30, sc=.8); tr = G(); tr.b(.9, .46, .5, 'leather', 0xb87a48, 0, 0, 0, r=.03); [tr.b(.05, .48, .52, 'metal', GOLD, s * .3, -.005, 0, col=False) for s in (-1, 1)]; a.place(tr, 3.2, Y, -7.9, 80); a.place(monstera(1.0), 14.4, Y, -2.2); a.place(tr, 3.25, Y + .5, -7.9, 74, sc=.72)
    # 星星灯串绕梁 + 灯
    for i in range(34): t_ = i / 33; x = W0 + .4 + t_ * (W1 - W0 - .8); y = Y + 2.35 - abs(math.sin(t_ * math.pi * 6)) * .22; st = [(math.cos(-math.pi / 2 + k * math.pi / 5) * (.04 if k % 2 == 0 else .018), -math.sin(-math.pi / 2 + k * math.pi / 5) * (.04 if k % 2 == 0 else .018)) for k in range(10)]; a.add(prism(st, .012, col=False), 'emit', [0xffd890, 0xbfdcff, 0xffc0e0][i % 3], (x, y, -4.5), em=5, col=False)
    for x, z in ((4.6, -6.9), (8.0, -6.9), (12.2, -6.9), (7.6, -2.6), (12.2, -2.6)): a.place(pendant(0xfff2dc, .16, .36, 8), x, ceil(z) - .1, z); a.light(x, ceil(z) - .7, z, 0xffd6a4, 46, .12, halo=.4)

def genkan(a):
    a.add(door(.9, 2.06, 0x9a5a38, True), None, at=(0, 0, -2.42), ry=90); a.add(casing(.92, 2.08, WHITE, .2), None, at=(0, 0, -2.42), ry=90)
    a.add(cabinet(1.5, 1.05, .36, OAK, 3, top=('wood', 0xf4e6cc)), None, at=(.86, -.12, -4.5)); q = G(); small_stuff(q, 0, -.7, .7); a.add(q, None, at=(.86, .96, -4.5), col=False); a.add(mirror_rect(.5, .8, OAK), None, at=(.86, 1.75, -4.68)); a.place(umbrella_stand(), .25, -.12, -1.5)
    for c, x, z, r in ((0x3f8cf0, .78, -2.7, -84), (0xe8583a, .8, -2.28, -95), (0xf4f0e8, .42, -3.55, 0)): a.place(shoes(c), x, -.12, z, r)
    a.b(.75, .02, .5, 'plush', 0x4a86b0, 1.8, 0, -2.42, r=.008, col=False); a.add(tube([(1.5, 1.72, -.12), (2.5, 1.72, -.12)], .014, 8), 'wood', WALNUT, col=False); [a.place(coat(c), x, 1.7, -.2, 180) for c, x in ((0x2f62c8, 1.7), (0xf6ead0, 2.0), (0xd84a4a, 2.3))]; a.b(1.0, .42, .34, 'wood', OAK, 2.0, 0, -.26, r=.02); a.add(cushion(0x8ac0d8, .95, .3), None, at=(2.0, .45, -.26))
    a.place(pendant(0xf6efe0, .16, .5, 9), 1.4, H, -2.6); a.light(1.4, 2.02, -2.6, 0xffd6a0, 40, .1, halo=.4); a.add(frame('art_orange', .34, OAK), None, at=(2.54, 1.6, -1.2), ry=-90); a.add(frame('photo_2', .26, WHITE), None, at=(2.54, 1.68, -1.75), ry=-90); a.add(frame('po_panda', .34, 0x2c3a5a), None, at=(2.54, 1.62, -2.35), ry=-90); a.place(monstera(.85, 0xe87a4a), .45, -.12, -.5)
    a.add(casing(.95, 2.08, WHITE, .16), None, at=(W0, 0, -3.915), ry=90)
    # 楼梯间：往地下室下去（向北），踏步 10 级；旁边是收纳
    a.add(casing(.95, 2.08, WHITE, .16), None, at=(W0, 0, -5.715), ry=90)
    for i in range(10): a.b(1.3, .2, .29, 'wood', 0xe0ac70, 1.9, -.2 * (i + 1) - .2 + .0, -6.33 - i * .27, r=.008)
    a.b(.08, 2.9, 2.9, 'plaster', CREAMW, 1.21, -2.4, -7.6); a.b(.08, 2.6, 3.0, 'plaster', CREAMW, 2.56, -2.5, -7.6); a.b(1.5, 2.6, .1, 'plaster', 0x5a6a90, 1.9, -2.5, -9.0); a.b(1.4, .1, .5, 'floor', 0xe0ac70, 1.9, -2.3, -9.0); a.add(led_strip(1.2, 0x6ab0ff, 8), None, at=(1.9, -.35, -8.93)); a.light(1.9, -.9, -8.5, 0x80b0ff, 22, .12); a.add(decal('sg_note', .34, glow=2), None, at=(1.9, .95, -8.93)); a.light(1.4, 2.3, -5.5, 0xffe0b0, 24, .08); a.c(.055, .012, 'emit', 0xfff0d0, 1.4, H - .013, -5.5, em=9, col=False)
    a.add(shelf(1.05, 1.9, .34, 4, OAK, fill=lambda g, i, y, w: [g.b(w * .4, .2, .28, 'fabric', pick([0xf2ede2, 0x8ac0d8, 0xffc0a0]), (j - .5) * w * .5, y, 0, r=.02, col=False) for j in (0, 1)]), None, at=(.6, 0, -8.75)); a.add(washer(), None, at=(.45, 0, -7.5), ry=90); a.add(tube([(1.25, .92, -6.3), (1.25, -1.1, -9.0)], .02, 8), 'wood', WALNUT, col=False)

def studio(a):
    """厕所直播间：四面隔音棉、马桶盖当桌子、粉色电竞椅"""
    x0, x1, z0, z1 = 3.05, 5.17, -7.5, -4.9; cx = 4.12
    a.b(2.12, .02, 2.6, 'smalltile', 0x5a4a88, 4.11, -.005, -6.2, col=False); a.add(rug(1.5, 1.5, 0xff9ac8, 0xfff0f8, True, 4), None, at=(cx, .015, -6.0))
    a.add(foam(1.2, 1.5, 0x3a2f70, 0x5a48a8), None, at=(x0 + .005, .6, -5.65), ry=90); a.add(foam(1.2, 1.5, 0x3a2f70, 0x5a48a8), None, at=(x0 + .005, .6, -6.85), ry=90); a.add(foam(2.4, 1.5, 0x3a2f70, 0x5a48a8), None, at=(x1 - .005, .6, -6.2), ry=-90)
    a.add(foam(.6, 1.5, 0x5a48a8, 0x3a2f70), None, at=(3.38, .6, z0 + .005)); a.add(foam(.6, 1.5, 0x5a48a8, 0x3a2f70), None, at=(4.85, .6, z0 + .005)); a.add(foam(.9, .6, 0x5a48a8, 0x3a2f70), None, at=(4.1, .92, z0 + .005))
    a.place(toilet(0xfbfbff, 0xff9ac8), cx, 0, -7.02); a.b(.42, .02, .5, 'wood', OAK, cx, .455, -6.95, r=.008)
    lp = G(); lp.b(.36, .016, .24, 'metal', 0xe0e4ec, 0, 0, 0, r=.005, col=False); lp.b(.3, .003, .12, 'plain', 0x30303a, 0, .016, -.03, col=False); sc_ = G(); sc_.b(.36, .23, .012, 'metal', 0xe0e4ec, 0, 0, 0, r=.005, col=False); sc_.add(decal('scr_live', .335, glow=2.2), None, at=(0, .115, .007)); lp.add(sc_, None, at=(0, .012, -.12), rx=-16); a.place(lp, cx, .475, -6.93); a.place(mic(0xff6aa8), 4.42, .475 - .02, -7.12, -36, sc=.7)
    a.dyn('chair', gaming_chair(), (cx, 0, -5.98), 180); a.place(ringlight(1.55), 3.42, 0, -7.12, 24); a.light(3.5, 1.55, -6.95, 0xfff0e4, 16, .16); a.place(ringlight(1.25, 7), 4.93, 0, -7.0, -36)
    [a.add(led_strip(2.55, c, 9), None, at=(x, y, -6.2), ry=90) for x, c, y in ((x0 + .03, 0xff4aa8, 2.16), (x1 - .03, 0x4a8cff, 2.16), (x0 + .03, 0x4a8cff, .56), (x1 - .03, 0xff4aa8, .56))]; a.add(led_strip(2.1, 0xa86aff, 9), None, at=(cx, 2.16, z0 + .03))
    for x, c in ((x0 + .25, 0xff5ab0), (x1 - .25, 0x5a90ff)): a.light(x, 2.1, -6.2, c, 16, .25); a.light(x, .5, -6.2, c, 6, .2)
    a.b(.6, .025, .18, 'wood', 0xffffff, 4.8, 1.52, -7.38, r=.006, col=False); a.place(plush_panda(.42), 4.72, 1.545, -7.36, -12); a.c(.035, .11, 'plain', 0x5ac8e8, 4.98, 1.545, -7.37, a=.4, col=False)
    # 「骨折」的小折叠桌靠在墙角
    ft = G(); ft.b(.55, .02, .38, 'wood', 0xf4d8a8, 0, 0, 0, r=.008); ft.add(tube([(-.22, 0, .1), (-.3, .32, .12)], .01, 6), 'metal', STEEL, col=False); ft.add(tube([(.2, 0, .1), (.05, .26, .1), (.2, .3, .2)], .01, 6), 'metal', STEEL, col=False); a.add(ft, None, at=(3.24, .3, -5.2), rx=78, ry=60)
    a.dyn('roll', G().add(cyl(.055, .1, 18), 'paper', 0xffffff, (0, 0, -.05), rx=90, col=False), (4.98, .75, -6.62))
    a.add(door(.83, 2.03, 0xffffff), None, at=(3.74, 0, -5.3), ry=86); a.add(casing(.85, 2.05, WHITE, .16), None, at=(4.175, 0, -4.85)); a.add(decal('sg_mic', .16, glow=1.6), None, at=(4.175, 2.28, -4.79)); a.add(led_strip(.8, 0xff5ab0, 6), None, at=(4.175, 2.135, -4.775))

def bathroom(a):
    a.b(3.1, .02, 2.6, 'tile', 0xe8f4f4, 6.82, -.005, -6.2, col=False); a.b(3.08, 1.3, .015, 'smalltile', 0x9ad0d8, 6.82, 0, -7.49, col=False); a.b(.015, 1.3, 2.55, 'smalltile', 0x9ad0d8, 8.34, 0, -6.2, col=False)
    a.place(tub(1.6, .78), 7.4, 0, -7.05); a.place(vanity(.95), 7.0, 0, -5.18, 180); a.add(mirror_round(.33), None, at=(7.0, 1.55, -4.915), ry=180); a.add(washer(), None, at=(8.03, 0, -5.45), ry=-90)
    rl = G(); [rl.add(cyl(.055, .1, 16), 'paper', 0xffffff, ((i % 3) * .125 - .125, (i // 3) * .1, 0), col=False) for i in range(6)]; a.add(rl, None, at=(8.02, .85, -5.45), ry=-90); a.add(towel(0xff9ab0), None, at=(5.29, 1.45, -6.6), ry=90); a.add(towel(0x7ac0e0), None, at=(5.29, 1.45, -6.05), ry=90); a.add(rug(.8, .5, 0xffffff, 0x8ad0e0), None, at=(7.3, .015, -6.2)); a.place(plant_pot(.09, .13, 12, .3, .05), 8.15, .02, -6.45); a.light(6.8, 2.35, -6.2, 0xfff2e0, 44, .15); a.c(.14, .04, 'emit', 0xfff4e4, 6.8, H - .04, -6.2, em=5, col=False)
    a.add(door(.78, 2.03, 0xffffff), None, at=(5.42, 0, -5.28), ry=88); a.add(casing(.8, 2.05, WHITE, .16), None, at=(5.75, 0, -4.85)); a.add(shelf(.5, 1.3, .3, 4, WHITE, fill=lambda g, i, y, w: [g.b(w * .4, .09, .24, 'plush', pick([0xffc0d0, 0xa8dcec, 0xfff4e0]), s * w * .23, y, 0, r=.03, col=False) for s in (-1, 1)]), None, at=(5.55, 0, -7.3))

def build():
    a = Area('house', lm=4096, sun=(-14, 10, 10), spp=(112, 64, 144), outdoor=False)
    shell(a); garden(a); d = living(a); display(a, d); corner(a); kitchen_(a); up_stairs(a); second(a); loft(a); genkan(a); studio(Off(a, -.37, 0, -1.5)); bathroom(Off(a, -.45, 0, -1.5))
    a.probe(3.2, 14.5, -4.2, -.4, 0, 1.1); a.probe(3.2, 14.5, -8.4, -5.4, 0, 1.1); a.probe(3.2, 14.5, -8.0, -5.4, LY, 1.2); a.probe(10.2, 14.4, -4.2, -.6, LY, 1.2); a.probe(3.2, 9.0, -4.0, -.4, LY, 1.8); a.probe(3.2, 14.5, -7.8, -1.0, TY, 1.4); a.probe(.3, 2.3, -4.4, -.3, 0, .9); a.probe(.4, 2.3, -6.0, -5.1, 0, .8); a.probe(1.6, 2.3, -8.8, -6.4, -1.6, .8); a.probe(3.0, 4.6, -8.7, -6.6, 0, .6); a.probe(5.1, 8.0, -8.7, -6.6, 0, .9); a.probe(3.0, 15.0, .5, 7.8, -.1, 1.8)
    D = dict(spawn=(8.6, 0, -3.3), doorIn=(.75, -.12, -2.42), stairs=(W0 + .75, LY, -5.89), upDoor=(W0 + .75, LY, -5.89), baseDoor=(1.9, -1.4, -7.9), baseIn=(1.95, 0, -5.8), chair=(3.75, .5, -7.48), throne=(3.75, 0, -6.95), toilet=(3.75, 0, -8.5), sofaD=(6.45, 0, -2.2), sofaS=(6.45, 0, -1.35), sofaIn=(5.75, 0, -1.8), table=(11.7, .72, -2.3), tableIn=(10.85, 0, -2.75), seatA=(11.7, 0, -1.43), seatB=(11.7, 0, -3.17), fridge=(13.45, 0, -8.05), clock=(4.78, 0, -5.9), tv=(3.7, 0, -1.75), bath=(6.55, 0, -7.85), cook=(12.0, 0, -7.8), window=(4.4, 0, -.6), shelf=(14.2, 0, -2.72),
        display=(13.75, 0, -6.0), piano=(13.75, 0, -2.7), pianoSeat=(13.85, 0, -2.7), scope=(13.87, TY, -5.6), hammock=(8.15, TY, -2.45), guestDoor=(14.45, LY, GZ), guestIn=(14.2, LY, GZ), record=(4.4, TY, -8.1), loft=(11.6, TY, -5.7), attic=(10.2, TY, -5.5), mattress=(5.0, TY, -3.3), easel=(9.9, TY, -4.5), cab0=(11.75, LY, D1 + 1.6), cab1=(13.08, LY, D1 + 1.75), cab2=(14.42, LY, D1 + 2.6), pool=(12.4, LY, -3.5), keys=(7.7, LY, D1 + 1.15), guitar=(6.05, LY, D1 + 1.0), second=(8.0, LY, -7.0), egg=(13.5, 0, -1.4), garden=(8.8, -.04, 1.2), gswing=(5.75, -.32, 5.75), island=(10.8, 0, -5.55), fishtank=(8.2, 0, -1.8))
    for n, p in D.items(): a.spot(n, *p)
    a.meta.update(yard=1, exp=dict(dusk=1.3, night=1.25, rain=1.5, festival=1.25), look=dict(night=dict(lamp=1.15)), refl=[dict(p=(8.4, 1.7, -2.4), a=(2.6, 0, -9), b=(9.6, 5.56, 0)), dict(p=(11.5, LY + 1.5, -5.5), a=(2.6, LY, -9), b=(15, TY, 0)), dict(p=(9.0, TY + 1.4, -3.4)), dict(p=(3.75, 1.3, -7.3), a=(2.7, 0, -9), b=(4.8, 2.62, -6.4)), dict(p=(6.4, 1.3, -7.5), a=(4.85, 0, -9), b=(8.3, 2.62, -6.4)), dict(p=(1.4, 1.4, -2.4), a=(.06, -.1, -4.7), b=(2.55, 2.62, -.06))], shadowBox=[(-1, -.6, -9.4), (17, 9.0, 9)])
    return a
