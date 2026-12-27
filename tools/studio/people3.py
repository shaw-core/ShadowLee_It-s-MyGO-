"""电视头小豆：站台尽头那位。身体来自 VRoid 官方样例，衣服、电视头、怀里的熊猫都是这里现做的（对着 docs/reference/forms/03_tvhead_xiaodou.jpg）。
用法：python people3.py [输出文件]，再用 packchar.mjs 压缩成 public/interlude/alt_xiaodou.glb"""
from people2 import *
BL, BD, SK, WH = '#b4cdec', '#86a9d8', '#dfeaf8', '#fbfcff'
def rrect(w, h, r, n=5):
    P = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 1.5708), (-w / 2 + r, -h / 2 + r, 3.1416), (w / 2 - r, -h / 2 + r, 4.7124)):
        for k in range(n + 1): a = a0 + 1.5708 * k / n; P.append([cx + np.cos(a) * r, cy + np.sin(a) * r])
    return np.array(P)
def tor(c, R, r, rx=0, rz=0, n=28, m=8, sx=1., sy=1.):
    a = np.linspace(0, 6.28319, n + 1); e = np.linspace(0, 6.28319, m + 1); A, E = np.meshgrid(a, e, indexing='ij'); g = grid(np.stack([np.cos(A) * (R * sx + r * np.cos(E)), np.sin(A) * (R * sy + r * np.cos(E)), r * np.sin(E)], -1)); g.normals(); o = np.stack([np.cos(A) * R * sx, np.sin(A) * R * sy, 0 * A], -1).reshape(-1, 3); g = g if ((g.P - o) * g.N).sum() > 0 else g.flip(); g.P = turn(g.P, rx, rz) + np.asarray(c); g.N = None; g.normals(); return g
def pom(c, r, seed=0):
    o = sphere((0, 0, 0), 1, 18, 12); k = 1 + .10 * np.sin(o.P[:, 0] * 23 + seed) * np.sin(o.P[:, 1] * 19 + seed) * np.sin(o.P[:, 2] * 21); o.P = o.P * k[:, None] * r + np.asarray(c); return outward(o, np.asarray(c))
def xiaodou(dst):
    s = Person(skin='#fff3e8', scalp='#ffffff', eye=dict(rim='#8a8a8a', dark='#8a8a8a', mid='#8a8a8a', light='#8a8a8a', pupil='#8a8a8a', glow='#8a8a8a')); b = s.b; A = s.atlas; blue = A.cell(16, 16, flat(BL)); deep = A.cell(16, 16, flat(BD)); white = A.cell(16, 16, flat(WH)); steel = A.cell(16, 32, lambda u, v: ramp(v, [(0, '#ffffff'), (1, '#b8c0d0')]))
    s.skinmesh(lambda P: np.max([np.minimum(P[:, 1] - 1.262, 1.35 - P[:, 1]), np.abs(P[:, 0]) - .44, np.minimum(.80 - P[:, 1], P[:, 1] - .30)], 0))
    # ---- 灯笼裤 + 两层荷叶边
    under(s, .74, .925, '#c3d7f1'); B = b.body.P
    def legring(y, sg): q = B[(np.abs(B[:, 1] - y) < .018) & (B[:, 0] * sg > .004) & (np.abs(B[:, 0]) < .2)]; c = (q.min(0) + q.max(0)) / 2; th = np.arctan2(q[:, 0] - c[0], q[:, 2] - c[2]); r = np.hypot(q[:, 0] - c[0], q[:, 2] - c[2]); a = np.linspace(-3.1416, 3.1416, 25); return c, a, np.array([np.max(r[np.abs((th - x + 3.1416) % 6.28319 - 3.1416) < .45]) if (np.abs((th - x + 3.1416) % 6.28319 - 3.1416) < .45).any() else r.max() for x in a])
    def cuff(sg, ys, offs, cell, wave=0., nw=16, inner='#cfdcf0', n=73):
        a = np.linspace(-3.1416, 3.1416, n); G = np.zeros((n, len(ys), 3))
        for j, (y, o) in enumerate(zip(ys, offs)): c, aa_, rr = legring(np.clip(y, .32, .80), sg); r = np.interp(a, aa_, rr) + o + wave * j / (len(ys) - 1) * np.sin(a * nw); x = c[0] + np.sin(a) * r; G[:, j] = np.stack([sg * np.maximum(sg * x, .003), np.full(n, y), c[2] + np.cos(a) * r], 1)
        c = legring(np.clip(np.mean(ys), .32, .80), sg)[0]; m = outward(grid(G), np.array([c[0], np.mean(ys), c[2]])); return lined(s, m, cell, inner, .003, b.skin(m.P, 10, noarm=1))
    pant = A.cell(256, 128, lambda u, v: shade(flat('#c3d7f1')(u, v), 1 - .10 * (.5 + .5 * np.sin(u * 6.283 * 14)) - .06 * v)); fr = A.cell(256, 64, lambda u, v: over(shade(flat('#ffffff')(u, v), 1 - .10 * (.5 + .5 * np.sin(u * 6.283 * 16)) * v), '#a9c3e8', line(v - .12, .06, .04))); fb = A.cell(256, 64, lambda u, v: over(shade(flat('#cfe0f6')(u, v), 1 - .10 * (.5 + .5 * np.sin(u * 6.283 * 16)) * v), '#ffffff', line(v - .9, .10, .05)))
    for sg in (1, -1): cuff(sg, np.linspace(.815, .742, 7), [.012, .020, .026, .029, .028, .022, .012], pant, .003, 14); cuff(sg, np.linspace(.752, .712, 5), [.012, .018, .023, .028, .033], fr, .007, 16); cuff(sg, np.linspace(.765, .732, 4), [.014, .021, .028, .034], fb, .007, 15)
    # ---- 上衣：淡蓝，胸前一块白的带荷叶边，中间一列蓝盘扣
    def knot(c, x, y, x0, y0, k=1.): return over(c, '#6f9ad2', np.max([line(np.hypot((x - x0 - g * .0085 * k) / 1.7, y - y0) - .0036 * k, .0016, .0007) for g in (1, -1)] + [disc(x - x0, y - y0, .0022 * k, .0007)], 0))
    def coat(u, v):
        x = (u - .5) * .32; y = v * .31; c = shade(np.ones(u.shape + (3,)) * hexc(BL), 1 - .05 * v); e = np.max([np.abs(x) - .064, y - .236 + .010 * np.cos(x * 60) * 0, .016 - y], 0); sc = e + .0035 * np.sin((x + y) * 420); c = over(c, '#ffffff', aa(sc - .013, .002)); c = over(c, '#d5e0f1', line(sc - .013, .0016, .001)); c = over(c, '#f7f9fe', aa(e, .002)); c = over(c, '#c2d2ea', line(e, .0014, .001)); c = over(c, '#9db8dc', line(x, .0018, .0008)); c = shade(c, 1 - .03 * (np.sin(x * 190) > .6) * (e < 0))
        for k in range(5): c = knot(c, x, y, 0, .034 + k * .046)
        return c
    torso(s, .955, 1.264, .138, .013, A.cell(768, 640, coat), plain=True); collar(s, A.cell(256, 64, lambda u, v: over(flat('#ffffff')(u, v), '#8fb2e0', line(v - .88, .07, .03))), h=.9, spread=.95, g=.20)
    # 衣摆：前面开一条缝，两只带花边的口袋
    def hem(u, v):
        a = u * 6.28319; c = shade(np.ones(u.shape + (3,)) * hexc(BL), 1 - .06 * v - .035 * np.sin(a * 7) ** 2 * v); c = over(c, '#9db8dc', line(v - .955, .012, .006))
        for g in (1, -1):
            p = (a if g > 0 else 6.28319 - a) - .78; q = v - .60; top = -.20 + .16 * np.clip((p + .42) / .84, 0, 1); d = np.max([(np.abs(p) - .44) * .5, top - q, q - .22 - .02 * np.sin(p * 44)], 0); c = over(c, '#ffffff', aa(d, .014)); c = over(c, '#a7c3e9', aa(np.max([(np.abs(p) - .42) * .5, top - q, q - .15], 0), .01)); c = over(c, '#7fa3d6', line(q - .13, .008, .006) * (np.abs(p) < .42)); c = over(c, '#5f8ccb', np.max([line(np.hypot((p - k * .055) / 1.3, (q - .10) * 1.6) - .026, .012, .008) for k in (1, -1)], 0))
        return c
    skirt(s, 1.0, .765, .30, A.cell(1024, 256, hem), nc=9, gap=.035, pleat=(7, .003), off=.027, name='skirt', rows=14, inner='#dbe6f6'); skirtband(s, 1.006, .984, .0275, blue)
    # ---- 袖子：很长很宽；肩膀一圈白荷叶边，小臂一道斜带和一颗心
    x = np.linspace(.082, .478, 26); t = (x - .082) / .396
    def slv(u, v):
        c = shade(np.ones(u.shape + (3,)) * hexc(BL), 1 - .05 * (.5 + .5 * np.sin(v * 6.283 * 7 + u * 9)) * u); d = u - .80 - .05 * np.sin(v * 6.283); c = over(c, '#eef4ff', line(d, .05, .01)); c = over(c, '#8fa9cc', line(np.abs(d) - .025, .006, .004)); hx, hy = (u - .80) * 3.0, ((v - .75 + .5) % 1 - .5) * 2.2; hx, hy = hy, hx; r = np.hypot(hx, hy); hr = .16 * (1.0 - .45 * np.sin(np.arctan2(hy, hx)) * np.sign(1)) * (.75 + .25 * np.abs(np.cos(np.arctan2(hy, hx)))); c = over(c, '#8592ab', line(r - hr, .035, .015)); c = over(c, '#8592ab', np.maximum(line(hx - hy, .02, .012), line(hx + hy, .02, .012)) * (r < .07)); return over(c, '#8fb2e0', line(u - .985, .012, .006))
    sleeve(s, x, .010 + .040 * sm(.15, 1, t) ** 1.2, .010 + .048 * sm(.15, 1, t) ** 1.2, A.cell(512, 512, slv), folds=.005, nf=7, drop=.55, inner='#dfe9f8'); fl = A.cell(64, 256, lambda u, v: shade(flat('#ffffff')(u, v), 1 - .10 * (.5 + .5 * np.sin(v * 6.283 * 14)))); sleeve(s, np.linspace(.112, .150, 5), np.array([.012, .020, .026, .031, .034]), None, fl, folds=.010, nf=14, inner='#e6edf8')
    for sg in (1, -1): s.add(bow(b, (sg * .128, 1.292, .012), .046, .022, lambda m: m, f'J_Bip_{"L" if sg > 0 else "R"}_UpperArm', .03, tw=.005), deep, None) if False else s.cloth.append(bow(b, (sg * .118, 1.262, .034), .044, .022, deep, f'J_Bip_{"L" if sg > 0 else "R"}_UpperArm', .034, tw=.005))
    s.add(pom((.098, 1.288, .040), .019, 2), blue)
    # ---- 袜子：松松垮垮堆着，一高一低，袜口挂蓝白两个毛球
    shoes(s, '#f2f4fa', 1.4, .0); rib = A.cell(512, 256, lambda u, v: shade(over(flat('#fdfdff')(u, v), '#dde4f0', line((u * 34) % 1 - .5, .20, .12) * .9), 1 - .09 * (.5 + .5 * np.cos(v * 6.283 * 5.5)) * sm(.1, .5, v)))
    for sg, top in ((1, .455), (-1, .335)):
        n = 57; a = np.linspace(-3.1416, 3.1416, n); q = np.linspace(0, 1, 26); Y = top - (top - .045) * q; G = np.zeros((n, 26, 3))
        for j, y in enumerate(Y):
            Q = B[(np.abs(B[:, 1] - max(y, .10)) < .02) & (B[:, 0] * sg > .004) & (np.abs(B[:, 0]) < .2)]; c = (Q.min(0) + Q.max(0)) / 2; r0 = np.hypot(Q[:, 0] - c[0], Q[:, 2] - c[2]).max(); slouch = np.abs(np.sin(q[j] * 3.1416 * (4.5 if sg > 0 else 3.5))) ** .7; r = r0 + .006 + .012 * sm(0, .15, q[j]) * slouch + .016 * sm(.35, 1, q[j]) + .003 * np.sin(a * 5 + q[j] * 17); G[:, j] = np.stack([sg * np.maximum(sg * (c[0] + np.sin(a) * r), .004), np.full(n, y) + .006 * np.sin(a * 2 + j) * sm(.1, .5, q[j]), c[2] + np.cos(a) * r * 1.04 + .008 * sm(.7, 1, q[j])], 1)
        c = np.array([sg * .07, (top + .045) / 2, -.01]); m = outward(grid(G), c); lined(s, m, rib, '#e8ecf5', .004, b.skin(m.P, 10, noarm=1)); o = G[int(n * (.62 if sg > 0 else .38)), 1]; low = f'J_Bip_{"L" if sg > 0 else "R"}_LowerLeg'
        for k, (dx, cc) in enumerate(((.0, white), (.026, blue))): p = pom(o + [sg * (.012 + dx), -.010 + k * .006, .012 - k * .014], .0215, k + sg); s.add(p, cc, b.one(low, len(p.P)))
    # ---- 膝盖的创可贴、大腿上的星星翅膀环
    def stick(bone, p, w, h, cell, rz=0., th=.003): m = slab(rrect(w, h, min(w, h) * .35), th); m.P = turn(m.P, 0, rz) + p; m.N = turn(m.N, 0, rz); return s.add(m, cell, b.one(bone, len(m.P)))
    fz = lambda x, y: B[(np.abs(B[:, 1] - y) < .018) & (np.abs(B[:, 0] - x) < .018)][:, 2].max(); kx = -.072; pink = A.cell(16, 16, flat('#f6b8d0'))
    for w, h, cc, dz in ((.052, .046, white, .0012), (.016, .062, deep, .0036), (.062, .016, deep, .0046)): stick('J_Bip_R_LowerLeg', [kx, .452, fz(kx, .452) + dz], w, h, cc, .12, .004)
    stick('J_Bip_R_LowerLeg', [-.086, .372, fz(-.086, .372) + .001], .030, .014, pink, .15); stick('J_Bip_L_UpperLeg', [.082, .575, fz(.082, .575) + .001], .030, .014, white, -.1)
    c, a, r = legring(.672, 1); G = np.stack([np.stack([c[0] + np.sin(a) * (r + o), np.full(25, y), c[2] + np.cos(a) * (r + o)], 1) for y, o in ((.680, .001), (.680, .0035), (.664, .0035), (.664, .001))], 1); m = outward(grid(G), np.array([c[0], .672, c[2]])); s.add(m, deep, b.one('J_Bip_L_UpperLeg', len(m.P))); z = c[2] + r[12] + .005
    m = slab(poly_star(.021, 5, .52), .005, (c[0], .672, z)); s.add(m, steel, b.one('J_Bip_L_UpperLeg', len(m.P))); m = slab(poly_star(.0125, 5, .52), .006, (c[0], .672, z + .001)); s.add(m, blue, b.one('J_Bip_L_UpperLeg', len(m.P)))
    for g in (1, -1):
        for k in range(3): m = blob([c[0] + g * (.026 + k * .008), .674 + .004 * (1 - k), z - .003 - k * .003], .0085, (1.4, .75 - k * .12, .45), rz=g * (.5 - k * .3), n=10, m=8); s.add(m, white, b.one('J_Bip_L_UpperLeg', len(m.P)))
    for w, h, y in ((.004, .026, .640), (.014, .004, .646)): m = slab(rrect(w, h, .0015), .003, (c[0], y, z)); s.add(m, steel, b.one('J_Bip_L_UpperLeg', len(m.P)))
    # ---- 电视头
    w, h, d = .440, .345, .235; cy = 1.478; tv = A.cell(64, 128, lambda u, v: ramp(v, [(0, '#ffffff'), (.7, '#f6f8fc'), (1, '#dfe5f0')])); frame = A.cell(16, 16, flat('#cfd6e2')); dark = A.cell(16, 16, flat('#3c3f43')); lt = A.cell(64, 16, lambda u, v: ramp(u, [(0, '#e4e9f2'), (1, '#c4cbd8')])); zf = .002 + d / 2
    def box(w, h, d, r, at, cell): m = slab(rrect(w, h, r, 6), d, at, bev=.035); return onhead(s, m, cell)
    box(w, h, d, .020, (0, cy, .002), tv); box(w * .84, h * .85, .006, .008, (0, cy, zf), frame); box(w * .81, h * .81, .007, .006, (0, cy, zf + .0015), dark); [box(.006, h * .32, d * .3, .002, (sg * w * .5, cy + (.03 if sg > 0 else -.05), .002), lt) for sg in (1, -1)]; [box(w * .5, .006, .006, .002, (0, cy - .05 + k * .028, .002 - d / 2), lt) for k in range(5)]
    for sg in (1, -1):
        ex, ey, ez = sg * .128, cy + h / 2 - .006, -.012; L = [(0, .040), (.050, .040), (.062, .034), (.064, .026), (.064, -.026), (.062, -.034), (.050, -.040), (0, -.040)]; m = lathe(L, (0, 0, 0), (1.5708, 0), n=36, q=26); m.P += [ex, ey, ez]; onhead(s, m, tv); m = lathe([(0, .004), (.044, .004), (.046, 0), (.046, -.002)], (0, 0, 0), (1.5708, 0), n=32, q=8); m.P += [ex, ey, ez + .040]; onhead(s, m, frame)
    # 发光的部分单独一张材质：眼睛、嘴、耳朵、头顶的二进制圈
    glow = []; add = lambda m: (setattr(m, 'D', b.one(HD, len(m.P))), glow.append(m)); zz = zf + .0065
    for sg in (1, -1): m = slab(rrect(.104, .028, .008), .004, (0, 0, 0)); m.P = turn(m.P, 0, -sg * .27) + [sg * .100, cy + .012, zz]; add(m); m = lathe([(0, .003), (.030, .003), (.032, 0), (.032, -.002)], (0, 0, 0), (1.5708, 0), n=28, q=8); m.P += [sg * .128, cy + h / 2 - .006, .0315]; add(m)
    t = np.linspace(-1, 1, 33); pa = np.stack([t * .046, cy - .052 - .017 * np.abs(np.sin(t * 3.1416)), np.full(33, zz)], 1); G, _, _ = ribbon(pa, np.full(33, .0075), (0, 0, 1), seg=2); m = grid(G); m.normals(); m = m if m.N[:, 2].mean() > 0 else m.flip(); add(m)
    R = np.random.RandomState(9); N = 26
    for k in range(N):
        a = k / N * 6.28319; hc = np.array([-.150, cy + h / 2 + .080, -.012]); p = np.array([np.sin(a) * .085, 0, np.cos(a) * .085]); one = R.rand() < .55; m = slab(rrect(.0045, .021, .0012), .003) if one else tor((0, 0, 0), .0075, .0018, n=16, m=6, sx=.72, sy=1.15); q = m.P; ca, sa = np.cos(a), np.sin(a); m.P = np.stack([q[:, 0] * ca + q[:, 2] * sa, q[:, 1], -q[:, 0] * sa + q[:, 2] * ca], 1) + p; m.P = turn(m.P, .18, .20) + hc; m.N = None; m.normals(); add(m)
    g = join(glow); s.hd = None
    # ---- 怀里的熊猫：蓝色猫耳斗篷
    P = np.array([-.088, 1.045, float(np.ravel(front(b, -.088, 1.045))[0]) + .085]); ch = 'J_Bip_C_UpperChest'; bk = A.cell(16, 16, flat('#33343c')); ey = A.cell(16, 16, flat('#15151a')); pk = A.cell(16, 16, flat('#f4a3a0')); pad = A.cell(16, 16, flat('#d98088')); hood = A.cell(64, 64, lambda u, v: ramp(v, [(0, '#a9c4e8'), (1, '#c1d6f1')]))
    def pz(m, cell): m.P = turn(m.P - P, 0, .10) + P; m.N = None; m.normals(); s.add(m, cell, b.one(ch, len(m.P)))
    pz(blob(P + [0, -.045, 0], .066, (1, 1.0, .86), n=20, m=14), white); pz(blob(P + [0, -.022, -.004], .072, (1.02, .78, .9), n=20, m=14), hood); H = P + [0, .062, .006]; pz(blob(H, .070, (1.12, .94, .92), n=24, m=16), white)
    a = np.linspace(.62, 6.28319 - .62, 27); e = np.linspace(-1.1, 1.5708, 14); Q, E = np.meshgrid(a, e, indexing='ij'); G = np.stack([np.sin(Q) * np.cos(E) * .086, np.sin(E) * .076, np.cos(Q) * np.cos(E) * .076], -1); open_ = np.clip(1 - np.abs(Q - 3.1416) / 2.52, 0, 1); G = G + H + [0, .004, -.004]; m = outward(grid(G), H); i = m.copy().flip(); i.P = i.P + i.N * .005; pz(m, hood); pz(i, A.cell(16, 16, flat('#8fb0dc')))
    for g_ in (1, -1):
        m = blob(H + [g_ * .052, .078, -.004], .028, (.85, 1.15, .42), rz=-g_ * .42, n=14, m=10); pz(m, hood); m = blob(H + [g_ * .052, .076, .006], .018, (.8, 1.15, .4), rz=-g_ * .42, n=12, m=8); pz(m, pk)
        pz(blob(H + [g_ * .030, .004, .0585], .017, (.95, 1.25, .5), rz=g_ * .55, n=14, m=10), bk); pz(blob(H + [g_ * .0275, .006, .0665], .0052, n=8, m=6), ey); pz(blob(H + [g_ * .0262, .0085, .0710], .0017, n=6, m=5), white); pz(blob(H + [g_ * .050, -.020, .0495], .0085, (1.2, .7, .5), n=10, m=7), pk)
        pz(blob(P + [g_ * .052, -.018, .034], .025, (.95, 1.35, .95), rz=g_ * .5, n=14, m=10), hood); pz(blob(P + [g_ * .056, -.046, .046], .019, n=12, m=9), bk); pz(blob(P + [g_ * .040, -.098, .040], .028, (1, 1, 1.15), n=14, m=10), bk); pz(blob(P + [g_ * .041, -.098, .0715], .014, (1, 1.1, .35), n=12, m=8), pad)
    pz(blob(H + [0, -.011, .0665], .0055, (1.3, .9, .8), n=10, m=7), ey); s.cloth.append(bow(b, tuple(P + [.004, .008, .066]), .040, .020, deep, ch, .024, tw=.004))
    s.save(dst, [('Glow', g, '发光', Image.new('RGBA', (16, 16), (174, 212, 255, 255)), None, None)])
if __name__ == '__main__': xiaodou(sys.argv[1] if len(sys.argv) > 1 else 'xiaodou_raw.glb')
