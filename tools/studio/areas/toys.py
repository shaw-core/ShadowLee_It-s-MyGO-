"""小东西的模型库：娃娃机、扭蛋、面具、金鱼。娃娃机里、背包里、架子上、头上戴的都从这里拿，永远是同一个样子。"""
from mascot import *
def orange_toy():
    o = G(); o.add(sphere(.085, 16, 11, .9), 'plush', 0xff9422, (0, .08, 0), col=False); o.add(sphere(.018, 8, 5), 'plain', 0x3f7a3a, (0, .155, 0), col=False); o.add(leaf_blade(.06, .03), 'plain', 0x4f9a4a, (0, .155, 0), col=False); [o.add(sphere(.009, 7, 5), 'plain', INK, (s * .03, .095, .079), col=False) for s in (-1, 1)]; return o
def claw_toys():
    """娃娃机的四种：Kimo熊、果冻鱼、打吊针、橘子抱枕"""
    return plush_panda(.36), mascot(22, .215), mascot(20, .23), orange_toy()
def ring(c=GOLD): g = G(); g.add(torus(.018, .003, 22, 6), 'metal', c, (0, .018, 0), rx=90, col=False); [g.add(torus(.0055, .0016, 10, 5), 'metal', STEEL, (0, -.003 - i * .008, 0), rx=90, ry=90 * ((i + 1) % 2), col=False) for i in range(3)]; return g
def penguin():
    g = G(); B = 0x35477a; g.add(sphere(.05, 24, 16, 1.15), 'plush', B, (0, .056, 0), col=False); g.add(sphere(.041, 20, 14, 1.15), 'plush', 0xffffff, (0, .05, .0135), col=False); [g.add(sphere(.021, 14, 10, 1.1), 'plush', 0xffffff, (s * .016, .083, .026), sc=(1, 1, .7), col=False) for s in (-1, 1)]; g.add(cyl(.011, .018, 12, .002), 'plain', 0xffa02a, (0, .072, .043), rx=90, sc=(1.4, 1, 1), col=False); [g.add(sphere(.0052, 10, 7), 'plain', INK, (s * .019, .084, .0415), a=.2, col=False) for s in (-1, 1)]; [g.add(sphere(.03, 12, 8, 1.4), 'plush', B, (s * .052, .055, 0), rz=s * 16, sc=(.32, 1, .7), col=False) for s in (-1, 1)]; [g.add(sphere(.017, 12, 7, .45), 'plain', 0xffa02a, (s * .021, .006, .018), sc=(1, 1, 1.4), col=False) for s in (-1, 1)]; return g
def keyring(g): h = max(float(p['g'].P[:, 1][abs(p['g'].P[:, 0]) < .012].max(initial=0)) for p in g.parts); q = G().add(g, None, col=False); q.add(ring(), None, at=(0, h + .018, 0), col=False); return q
def mini_toilet():
    g = G(); W = 0xffffff; g.add(lathe([(0, 0), (.026, 0), (.021, .02), (.034, .044), (.036, .05), (.024, .05), (.016, .03), (0, .026)], 26, col=False), 'plain', W, (0, 0, .012), sc=(1, 1, 1.18), a=.25, col=False); g.add(torus(.029, .0062, 26, 8), 'plain', 0xffd0dc, (0, .053, .012), sc=(1, .8, 1.18), col=False); g.b(.066, .05, .024, 'plain', W, 0, .044, -.036, r=.007, a=.25, col=False); g.b(.07, .009, .028, 'plain', W, 0, .094, -.036, r=.004, a=.25, col=False); g.add(sphere(.005, 9, 6), 'metal', GOLD, (.024, .078, -.0225), col=False); g.add(disc(.021, 22), 'plain', 0x8ad8f4, (0, .036, .012), sc=(1, 1, 1.18), col=False); return g
def catband(s=1.0, c=0xff8a4a):
    """发箍：半圈细箍，两只立着的猫耳朵。原点在头心，箍的半径 .1"""
    g = G(); t = np.linspace(0, math.pi, 25); g.add(tube(np.stack([np.cos(t) * .1, np.sin(t) * .104, t * 0], 1), .0048, 8), 'plain', 0x2a2030, col=False)
    for q in (-1, 1): e = G(); e.add(prism([(-.031, 0), (.031, 0), (.006, .062), (-.006, .062)], .014, True, col=False), 'plush', c, col=False); e.add(prism([(-.02, .005), (.02, .005), (.0035, .046), (-.0035, .046)], .004, True, col=False), 'plush', 0xffd8d0, (0, 0, .009), col=False); g.add(e, None, at=(q * .058, .083, 0), rz=-q * 24, col=False)
    return G().add(g, None, sc=s, col=False)
def starpin(): g = G(); P_ = lambda R: [(math.cos(math.radians(90 + i * 36)) * (R if i % 2 == 0 else R * .52), math.sin(math.radians(90 + i * 36)) * (R if i % 2 == 0 else R * .52)) for i in range(10)]; g.add(prism(P_(.05), .012, True, col=False), 'metal', 0xf0b030, (0, .05, 0), col=False); g.add(prism(P_(.04), .008, True, col=False), 'plain', 0xffe04a, (0, .05, .006), a=.3, col=False); [g.add(sphere(.004, 9, 6, 1.4), 'plain', INK, (s * .011, .053, .0105), col=False) for s in (-1, 1)]; g.add(tube(bez((-.006, .044, .011), (0, .04, .0112), (.006, .044, .011), n=5), .0014, 5), 'plain', INK, col=False); return g
def tvhead(w=.42):
    """电视头小豆的头：白色方电视、深灰屏幕、两道蓝色斜眼睛和 ω 嘴，头顶两只发蓝光的圆耳朵。原点在底边中心"""
    g = G(); h, d = w * .79, w * .62; W = 0xfbfcfd; BL = 0x9accff; g.add(box(w, h, d, w * .035, 3, col=False), 'plain', W, (0, h / 2, 0), a=.35, col=False); g.b(w * .84, h * .85, .004, 'plain', 0xd4dae2, 0, h * .08, d / 2, r=.0015, col=False); g.b(w * .82, h * .82, .004, 'plain', 0x3b3e42, 0, h * .095, d / 2 + .002, r=.0015, a=.15, col=False); z = d / 2 + .0085
    [g.add(box(w * .235, w * .06, .005, w * .018, 2, col=False), 'emit', BL, (s * w * .225, h * .55, z), rz=-s * 15, em=1.35, col=False) for s in (-1, 1)]; g.add(tube(np.array([(x, h * .36 - w * .05 * abs(math.sin(x / (w * .1) * math.pi)), z) for x in np.linspace(-w * .1, w * .1, 21)]), w * .0095, 7), 'emit', BL, em=1.35, col=False)
    for s in (-1, 1): g.add(cyl(w * .145, d * .3, 34, bev=w * .018), 'plain', W, (s * w * .28, h * .99, -d * .15), rx=90, a=.35, col=False); g.add(cyl(w * .1, .006, 30), 'plain', 0xd8e8fa, (s * w * .28, h * 1.0, d * .15), rx=90, col=False); g.add(cyl(w * .078, .009, 28), 'emit', 0x9cd0ff, (s * w * .28, h * 1.0, d * .15), rx=90, em=1.6, col=False)
    [g.add(box(.004, h * .3, d * .3, .0015, 1, col=False), 'plain', 0xcfd6de, (s * w * .501, h * .42, 0), col=False) for s in (-1, 1)]; [g.b(w * .46, .004, .012, 'plain', 0xb8c2cc, 0, h * (.3 + i * .1), -d / 2 - .001, col=False) for i in range(5)]; return g
def mini_tv():
    """扭蛋里的电视头小豆：小身子、蓝外套、白袜子，抱着熊猫"""
    g = G(); BL = 0xaecdee; g.add(lathe([(0, .03), (.03, .03), (.032, .036), (.02, .068), (.012, .076), (0, .076)], 24, col=False), 'fabric', BL, col=False); [g.add(tube([(s * .011, .032, 0), (s * .012, .012, 0)], .0066, 8), 'plain', 0xffeadc, col=False) for s in (-1, 1)]; [g.add(lathe([(0, 0), (.0115, 0), (.0125, .006), (.0105, .02), (0, .02)], 14, col=False), 'fabric', 0xffffff, (s * .0125, 0, .001), sc=(1, 1, 1.2), col=False) for s in (-1, 1)]; [g.add(tube(bez((s * .017, .066, 0), (s * .034, .056, .006), (s * .03, .046, .02), n=6), .0078, 8, taper=np.linspace(.8, 1.25, 7)), 'fabric', BL, col=False) for s in (-1, 1)]; g.add(plush_panda(.09), None, at=(-.012, .03, .026), col=False); g.add(tvhead(.082), None, at=(0, .072, 0), col=False); return g
def mini_mic(): g = G(); g.add(lathe([(0, 0), (.0085, 0), (.0125, .078), (.014, .084), (0, .084)], 22, col=False), 'plain', 0xff8ac0, a=.35, col=False); g.add(torus(.0145, .0036, 22, 7), 'metal', GOLD, (0, .086, 0), col=False); g.add(sphere(.0225, 22, 15), 'metal', 0xd8dce8, (0, .105, 0), col=False); [g.add(torus(.0228 * math.cos(q), .0008, 22, 4), 'metal', 0x9aa2b4, (0, .105 + .0228 * math.sin(q), 0), col=False) for q in (-.6, -.2, .2, .6)]; g.b(.005, .012, .003, 'plain', 0xffffff, 0, .05, .0108, r=.001, col=False); return g
def goldfish(c, c2, L=.05, veil=1.0):
    """金鱼：头朝 +x；圆肚子、三片尾巴、背鳍"""
    g = G(); g.add(sphere(L * .34, 20, 13, .92), 'plain', c, sc=(1.45, 1, .78), a=.3, col=False); g.add(sphere(L * .22, 14, 9, .7), 'plain', c2, (L * .02, -L * .13, 0), sc=(1.6, 1, .8), a=.4, col=False); [g.add(sphere(L * .058, 11, 8), 'plain', 0xffffff, (L * .33, L * .07, s * L * .2), col=False) for s in (-1, 1)]; [g.add(sphere(L * .036, 9, 7), 'plain', INK, (L * .35, L * .07, s * L * .235), a=.15, col=False) for s in (-1, 1)]
    F = lambda P, th=.0012: prism([(x * L, y * L) for x, y in P], th, True, col=False); [g.add(F([(0, .04), (-.34 * veil, .3), (-.52 * veil, .22), (-.4 * veil, .02), (-.1, -.03)]), 'plain', c, (-L * .4, 0, 0), ry=s * 22, rx=s * 16, a=.4, col=False) for s in (-1, 1)]; g.add(F([(0, .03), (-.4 * veil, .02), (-.5 * veil, -.2), (-.3 * veil, -.24), (-.02, -.04)]), 'plain', c2, (-L * .4, 0, 0), a=.4, col=False); g.add(F([(.12, 0), (-.02, .2), (-.24, .14), (-.3, 0)]), 'plain', c, (0, L * .27, 0), a=.4, col=False); [g.add(F([(0, 0), (-.14, -.16), (-.26, -.1), (-.08, .02)]), 'plain', c2, (L * .12, -L * .16, s * L * .2), rx=s * -34, a=.4, col=False) for s in (-1, 1)]; return g
# ---------------- 周边店里值得攒钱买的
def crown():
    """小皇冠：原点在帽圈中心，帽圈半径 .062"""
    g = G(); g.add(lathe([(.058, 0), (.062, 0), (.066, .026), (.062, .026), (.058, 0)], 40, col=False), 'metal', 0xf4c030, col=False); [g.add(torus(.0635, .0032, 40, 6), 'metal', 0xffdc70, (0, y, 0), col=False) for y in (.002, .026)]
    for i in range(6): q = i / 6 * 6.2832; x, z = math.sin(q) * .065, math.cos(q) * .065; g.add(prism([(-.024, 0), (.024, 0), (0, .042)], .005, True, col=False), 'metal', 0xf4c030, (x, .024, z), ry=math.degrees(q), col=False); g.add(sphere(.0066, 12, 8), 'plain', 0xfff6ea, (x, .07, z), a=.2, col=False); g.add(sphere(.0062, 12, 8), 'plain', [0xff4a6a, 0x4a9aff, 0x5ad08a][i % 3], (x * 1.03, .014, z * 1.03), sc=(1, 1, .7), ry=math.degrees(q), a=.1, col=False)
    g.add(sphere(.055, 26, 12, .55), 'plush', 0xe83a5a, (0, .012, 0), col=False); return g
def neon():
    """熊猫霓虹灯：深色亚克力底板上一圈白、一圈粉的灯管。背面贴墙，正面 +z"""
    g = G(); W, P, B = 0xfff4e8, 0xff6ab4, 0x6ad0ff; g.add(box(1.16, .74, .02, .04, 3, col=False), 'plain', 0x1c1830, (0, 0, .012), a=.2, col=False); [g.add(cyl(.012, .03, 10), 'metal', STEEL, (sx * .52, sy * .31, .02), rx=90, col=False) for sx in (-1, 1) for sy in (-1, 1)]; Z = .052
    T = lambda P_, c, em=2.6, r=.0105: g.add(tube(np.asarray(P_, float), r, 8), 'emit', c, em=em, col=False); C_ = lambda x, y, rx, ry_, a0=0, a1=6.2832, n=40: [(x + math.cos(t) * rx, y + math.sin(t) * ry_, Z) for t in np.linspace(a0, a1, n)]
    T(C_(0, -.02, .27, .225), W); [T(C_(s * .205, .185, .075, .075, *((-.35, 3.6) if s > 0 else (-.46, 3.5))), W) for s in (-1, 1)]; [T([(s * (.12 + math.cos(t) * .05 * 1), -.005 + math.sin(t) * .062, Z) for t in np.linspace(0, 6.2832, 24)], P, 2.4, .009) for s in (-1, 1)]; [T([(s * .021 + math.cos(t) * .021, -.105 + math.sin(t) * .02, Z) for t in np.linspace(3.1416, 6.2832, 10)], W, 2.6, .008) for s in (-1, 1)]
    T([(.4 + math.sin(i * math.pi / 5) * (.075 if i % 2 == 0 else .034), .14 + math.cos(i * math.pi / 5) * (.075 if i % 2 == 0 else .034), Z) for i in range(11)], B, 2.8, .009); T([(-.42 + 16 * math.sin(t) ** 3 * .0048, -.14 + (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) * .0048, Z) for t in np.linspace(0, 6.2832, 34)], P, 2.6, .009); return g
def discoball():
    """彩球灯：原点在球心，正上方一根吊杆"""
    g = G(); R = .2; n = 13
    for i in range(1, n):
        q = math.pi * i / n; m = max(5, int(26 * math.sin(q))); r_, y = R * math.sin(q), R * math.cos(q)
        for k in range(m): f = (k + .5 * (i % 2)) / m * 6.2832; g.add(box(2 * math.pi * r_ / m * .9, math.pi * R / n * .88, .008, 0, 0, col=False), 'metal', [0xf4f8ff, 0xd8e4ff, 0xfff0f8][(i * 7 + k * 3) % 3], (math.sin(f) * r_, y, math.cos(f) * r_), ry=math.degrees(f), rx=-(90 - math.degrees(q)), col=False)
    g.add(sphere(R * .97, 26, 18), 'plain', 0x8a94b8, a=.3, col=False); g.add(cyl(.03, .05, 18, bev=.006), 'metal', 0xc8ccd8, (0, R - .012, 0), col=False); g.add(cyl(.007, 1.5, 8), 'metal', 0xc8ccd8, (0, R + .03, 0), col=False); return g
def starlamp():
    """星空投影灯：小底座上一颗挖满星星孔的深蓝圆球"""
    g = G(); g.add(lathe([(0, 0), (.07, 0), (.074, .012), (.05, .04), (.03, .052), (0, .052)], 30, col=False), 'plain', 0xf4f0e8, a=.3, col=False); g.add(sphere(.082, 30, 20), 'plain', 0x2a3a7a, (0, .122, 0), a=.2, col=False); R_ = np.random.RandomState(5)
    for i in range(64): y = R_.uniform(-.75, 1); f = R_.uniform(0, 6.2832); r_ = math.sqrt(1 - y * y); g.add(sphere(R_.choice([.0028, .0038, .0052]), 7, 5), 'emit', [0xfff4c8, 0xd8e8ff, 0xffe0f0][i % 3], (math.sin(f) * r_ * .0825, .122 + y * .0825, math.cos(f) * r_ * .0825), em=4, col=False)
    g.add(cyl(.011, .012, 14, bev=.003), 'plain', 0xffc83a, (0, .026, .062), rx=70, col=False); return g
def loco():
    """小火车头：红色蒸汽小车，车头朝 +z，轮底 y=0"""
    g = G(); R_ = 0xe8483a; K = 0x2a2634; g.b(.09, .018, .2, 'plain', K, 0, .024, 0, r=.004, col=False); g.add(cyl(.036, .115, 26, bev=.006), 'plain', R_, (0, .078, -.02), rx=90, a=.3, col=False); g.add(cyl(.0375, .012, 26), 'metal', GOLD, (0, .078, .02), rx=90, col=False); g.add(cyl(.03, .008, 24), 'plain', K, (0, .078, .092), rx=90, col=False); g.add(cyl(.013, .034, 16, .018), 'plain', K, (0, .108, .066), col=False); g.add(sphere(.014, 14, 9), 'metal', GOLD, (0, .114, .02), col=False); g.b(.086, .078, .07, 'plain', 0xf4f0e6, 0, .042, -.064, r=.006, col=False); g.b(.1, .012, .086, 'plain', R_, 0, .12, -.064, r=.005, col=False); g.b(.05, .03, .072, 'plain', 0x5ab0e8, 0, .078, -.064, col=False); g.add(sphere(.009, 12, 8), 'emit', 0xfff0b0, (0, .096, .1), em=6, col=False); [g.add(cyl(.022 if z < .05 else .016, .01, 20, bev=.002), 'plain', 0xffc83a, (s * .046, .022 if z < .05 else .016, z), rz=90, col=False) for s in (-1, 1) for z in (-.066, 0, .07)]; g.add(plush_panda(.055), None, at=(0, .133, -.064), col=False); return g
def wagon(c, load):
    g = G(); g.b(.084, .016, .15, 'plain', 0x2a2634, 0, .024, 0, r=.004, col=False); [g.b(.09, .042, .008, 'plain', c, 0, .04, s * .07, r=.002, col=False) for s in (-1, 1)]; [g.b(.008, .042, .148, 'plain', c, s * .041, .04, 0, r=.002, col=False) for s in (-1, 1)]; g.b(.08, .006, .14, 'wood', OAK, 0, .04, 0, col=False); [g.add(cyl(.016, .01, 18, bev=.002), 'plain', 0xffc83a, (s * .044, .016, z), rz=90, col=False) for s in (-1, 1) for z in (-.045, .045)]
    if load == 0: [g.add(sphere(.02, 14, 10, .9), 'plain', 0xf79a2e, ((i % 2 - .5) * .036, .064 + (i > 5) * .022, (i // 2 % 3 - 1) * .042), col=False) for i in range(8)]
    else: [g.add(mascot(k, .115), None, at=(0, .046, z), ry=90 if z > 0 else -80, col=False) for k, z in ((22, .036), (20, -.036))]
    return g
def track(R=1.5):
    g = G(); [g.add(torus(R + s * .034, .0045, 96, 5), 'metal', 0xc8ccd8, (0, .012, 0), col=False) for s in (-1, 1)]; [g.b(.11, .008, .018, 'wood', WALNUT, math.sin(q) * R, 0, math.cos(q) * R, ry=math.degrees(q), col=False) for q in np.linspace(0, 6.2832, 97)[:-1]]; return g
def castle():
    """鱼缸里的小城堡：两座塔、一道拱门，鱼能从门里钻过去"""
    g = G(); W = 0xf0e4f4; P = 0xff8ab0; t = lambda x, z, r, h: (g.add(cyl(r, h, 22, r * .94, bev=.003), 'plain', W, (x, 0, z), col=False), [g.b(r * .5, .012, .012, 'plain', W, x + math.sin(q) * r * .94, h, z + math.cos(q) * r * .94, ry=math.degrees(q), col=False) for q in np.arange(0, 6.2, .785)], g.add(cyl(r * .98, h * .5, 22, .002), 'plain', P, (x, h + .006, z), col=False), g.add(sphere(.006, 10, 7), 'metal', GOLD, (x, h * 1.5 + .008, z), col=False), g.b(.014, .026, .006, 'plain', 0x5a4a8a, x, h * .6, z + r * .97, r=.003, col=False))
    t(-.085, 0, .036, .16); t(.085, 0, .036, .2); g.add(prism([(-.056, 0), (-.034, 0), (-.034, .05), (-.024, .072), (0, .082), (.024, .072), (.034, .05), (.034, 0), (.056, 0), (.056, .115), (-.056, .115)], .05, True, col=False), 'plain', shade(W, .94), col=False); [g.b(.016, .016, .05, 'plain', W, x, .115, 0, col=False) for x in (-.045, -.015, .015, .045)]; return g
# ---------------- 开派对
def balloon(c):
    """气球：原点在绳子下端，球心在 y=1.05"""
    g = G(); g.add(lathe([(max(.0001, .131 * math.sin(q) ** .92 * (1 - .24 * math.cos(q))), .176 - .176 * math.cos(q)) for q in np.linspace(0, math.pi, 22)], 30, col=False), 'plain', c, (0, .88, 0), a=.12, col=False); g.add(cyl(.016, .022, 12, .006), 'plain', shade(c, .8), (0, .862, 0), col=False); g.add(tube(np.asarray([(math.sin(t * 5) * .012 * (1 - t), t * .862, math.cos(t * 4) * .008) for t in np.linspace(0, 1, 14)]), .0022, 5), 'plain', 0xfff6ea, col=False); return g
def bunting(L=3.0, n=11):
    """三角彩旗：两头在 (±L/2, 0, 0)，中间垂下来"""
    g = G(); y = lambda u: -.30 * (1 - (2 * u - 1) ** 2); P = [((u - .5) * L, y(u), 0) for u in np.linspace(0, 1, 25)]; g.add(tube(np.asarray(P), .005, 6), 'plain', 0xfff6ea, col=False)
    for i in range(n): u = (i + .5) / n; a = math.degrees(math.atan2(y(u + .02) - y(u - .02), .04 * L)); g.add(prism([(-.088, 0), (.088, 0), (0, -.2)], .004, True, col=False), 'plain', [0xff5a7a, 0xffd21f, 0x3fc0a0, 0x4a9aff, 0xff9a3a, 0xa87aff][i % 6], ((u - .5) * L, y(u), 0), rz=a, col=False)
    return g
def cake():
    """草莓蛋糕：两层奶油，顶上坐一只小 Kimo熊"""
    g = G(); g.add(cyl(.2, .012, 36, bev=.004), 'plain', 0xf6f0e8, (0, 0, 0), a=.2, col=False)
    for r, h, y in ((.165, .085, .012), (.108, .075, .097)):
        g.add(cyl(r, h, 36, bev=.012), 'plain', 0xfff4ea, (0, y, 0), a=.5, col=False); g.add(cyl(r + .0015, .016, 36), 'plain', 0xff9ab4, (0, y + h * .42, 0), col=False); n = int(r * 90)
        for i in range(n): q = i / n * 6.2832; g.add(sphere(.013, 10, 8, .8), 'plain', 0xffffff, (math.sin(q) * (r - .012), y + h, math.cos(q) * (r - .012)), a=.5, col=False); i % 3 == 0 and g.add(sphere(.014, 10, 8, 1.15), 'plain', 0xf03a4a, (math.sin(q) * (r - .03), y + h + .008, math.cos(q) * (r - .03)), a=.1, col=False)
    g.add(plush_panda(.075), None, at=(0, .172, 0), col=False)
    for i in range(5): q = i / 5 * 6.2832 + .3; x, z = math.sin(q) * .068, math.cos(q) * .068; g.add(cyl(.0035, .045, 8), 'plain', [0xff6a9a, 0x5ab0ff, 0xffc83a, 0x6ad09a, 0xb07aff][i], (x, .172, z), col=False); g.add(sphere(.005, 8, 6, 1.7), 'emit', 0xffd070, (x, .225, z), em=7, col=False)
    return g
def bubbler(): g = G(); g.add(sphere(.03, 16, 10, .55), 'rock', 0x9ab0c8, (0, .012, 0), col=False); g.add(sphere(.02, 12, 8, .6), 'rock', 0xb8c8d8, (.022, .01, .014), col=False); return g
FISH = [(0xff5a2a, 0xffa04a, 1.0), (0xffffff, 0xff6a4a, 1.15), (0x2a2634, 0x4a4458, 1.35), (0xffb52e, 0xffe08a, 1.0), (0xff7a4a, 0xffffff, 1.2)]
def build():
    a = Area('toys', lm=256, spp=(1, 1, 1), outdoor=False); a.b(.01, .01, .01, 'plain'); P = lambda n, g: a.dyn(n, g, (0, 0, 0))
    for i, t in enumerate(claw_toys()): P(f'toy{i}', t)
    caps = [keyring(plush_panda(.2)), keyring(penguin()), keyring(G().add(orange_toy(), None, sc=.6)), mini_toilet(), G().add(catband(.62), None, at=(0, .004, 0), col=False), starpin(), mini_tv(), mini_mic()]
    for i, t in enumerate(caps): P(f'cap{i}', t)
    P('fig', plush_panda(.26)); [P(f'mask{k}', G().add(mask(k), None, col=False)) for k in range(3)]; P('band', catband(1.0)); [P(f'fish{i}', goldfish(c, c2, .06, v)) for i, (c, c2, v) in enumerate(FISH)]
    P('crown', crown()); P('neon', neon()); P('disco', discoball()); P('starlamp', starlamp()); P('loco', loco()); P('wagon0', wagon(0x3f8cf0, 0)); P('wagon1', wagon(0x5ab06a, 1)); P('track', track()); P('castle', castle()); P('bubbler', bubbler()); P('bigkimo', plush_panda(1.55)); [P(f'balloon{i}', balloon(c)) for i, c in enumerate((0xff5a7a, 0xffd21f, 0x4ab8ff, 0xb48aff, 0xfff4ea))]; P('bunting', bunting()); P('cake', cake())
    a.spot('spawn', 0, 0, 0); return a
