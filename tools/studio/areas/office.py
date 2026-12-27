"""咕咕诊所顶层：一整层都是院长办公室。电梯厅进来，双开门后面铺着长地毯，尽头两面落地窗，窗外就是咕咕街。"""
from mascot import *
import gugu
GD = GOLD; WD = 0x7a4a32; PU = 0x6a4ac0; CR = 0xf6ecdc
class Below:
    """把街上现成的房子搬到窗外脚下：整体平移，不进碰撞"""
    def __init__(s, a, x, y, z): s.a = a; s.o = (x, y, z)
    def add(s, g, mat, tint=0xffffff, at=(0, 0, 0), **k): k['col'] = False; k['dens'] = k.get('dens', 1) * .3; s.a.add(g, mat, tint, at=tuple(p + q for p, q in zip(at, s.o)), **k); return s
    def b(s, w, h, d, mat, tint=0xffffff, x=0, y=0, z=0, **k): k['col'] = False; k['dens'] = k.get('dens', 1) * .3; s.a.b(w, h, d, mat, tint, x + s.o[0], y + s.o[1], z + s.o[2], **k); return s
    def c(s, r, h, mat, tint=0xffffff, x=0, y=0, z=0, **k): k['col'] = False; k['dens'] = k.get('dens', 1) * .3; s.a.c(r, h, mat, tint, x + s.o[0], y + s.o[1], z + s.o[2], **k); return s
    def place(s, g, x=0, y=0, z=0, ry=0, sc=1.0, **k): return s.add(g, None, at=(x, y, z), ry=ry, sc=sc, **k)
    def light(s, x, y, z, *k, **q): s.a.light(x + s.o[0], y + s.o[1], z + s.o[2], *k, **q)
def armchair(c=0x5a3aa8):
    """高背大皮椅：扣钉、金边，坐面高 .48"""
    g = G(); g.add(cyl(.3, .05, 28, .26), 'metal', GD, col=False); g.add(cyl(.05, .34, 14), 'metal', GD, (0, .05, 0), col=False); g.add(box(.72, .14, .66, .06, 3, .04, col=False), 'leather', c, (0, .42, 0)); g.add(box(.7, 1.0, .16, .07, 3, .05, col=False), 'leather', c, (0, .98, -.34), rx=-7, col=False)
    [g.add(sphere(.014, 8, 6), 'metal', GD, (x, .72 + j * .2, -.252 - (j * .2) * .12 + .01), col=False) for j in range(4) for x in ((-.2, 0, .2) if j % 2 else (-.1, .1))]; [(g.add(box(.12, .1, .56, .045, 2, .015, col=False), 'leather', shade(c, .9), (s * .39, .7, -.02), col=False), g.b(.05, .24, .4, 'metal', GD, s * .39, .42, -.02, r=.012, col=False)) for s in (-1, 1)]; g.b(.5, .06, .08, 'metal', GD, 0, 1.47, -.4, r=.025, col=False); g.parts[0]['g'].col = cbox(.8, 1.2, .7, (0, .55, -.05)); return g
def bigdesk():
    """两米六的大班桌，前面板镶金线和鸽子徽章；坐的人在 −z 那侧，桌面高 .78"""
    g = G(); g.b(2.6, .07, 1.05, 'wood', shade(WD, .9), 0, .71, 0, r=.022); g.b(2.64, .018, 1.09, 'metal', GD, 0, .7, 0, r=.006, col=False); [g.b(.62, .7, .92, 'wood', WD, s * .92, 0, 0, r=.016) for s in (-1, 1)]; g.b(1.3, .7, .06, 'wood', WD, 0, 0, .4)
    [g.b(w, h, .012, 'metal', GD, x, y, .468 if abs(x) > .5 else .436, col=False) for x, w in ((-.92, .5), (0, 1.02), (.92, .5)) for y, h in ((.12, .014), (.6, .014))]; g.add(cyl(.17, .02, 32), 'metal', GD, (0, .36, .432), rx=90, col=False); g.add(decal('gg_clinic', .26), None, at=(0, .36, .456)); g.b(1.1, .008, .56, 'leather', 0x3a2a6a, 0, .781, -.14, col=False); return g
def chandelier(r=.62, c=GD):
    g = G(); g.c(.09, .04, 'metal', c, 0, -.04, 0, col=False); [g.add(tube([(math.cos(q) * r * .9, -.8, math.sin(q) * r * .9), (0, -.05, 0)], .006, 5), 'metal', c, col=False) for q in np.linspace(0, 6.283, 7)[:-1]]
    for R_, y in ((r, -.86), (r * .62, -1.02)): g.add(torus(R_, .028, 44, 8), 'metal', c, (0, y, 0), col=False); g.add(torus(R_, .02, 44, 8), 'emit', 0xffeacc, (0, y - .025, 0), em=6, col=False)
    return g
def lift(led='led_3'):
    """电梯门：不锈钢双开、上方楼层灯、旁边呼叫钮。原点在门口地面中央，朝 +z"""
    g = G(); [g.b(.06, 2.3, .16, 'metal', 0xd8dce4, s * .78, 0, 0, r=.01, col=False) for s in (-1, 1)]; g.b(1.62, .34, .16, 'metal', 0xd8dce4, 0, 2.18, 0, r=.01, col=False); [g.b(.73, 2.18, .05, 'metal', 0xe8ecf4, s * .37, 0, -.02, r=.006, a=.55) for s in (-1, 1)]; g.b(.012, 2.18, .056, 'plain', 0x3a3e4a, 0, 0, -.02, col=False); g.b(.46, .2, .03, 'plain', 0x14161e, 0, 2.25, .07, r=.01, col=False); g.add(decal(led, .4, glow=1.7), None, at=(0, 2.35, .088)); g.b(1.5, .02, .1, 'metal', 0x9aa0ac, 0, 0, .08, col=False)
    g.b(.13, .3, .03, 'metal', 0xd8dce4, 1.06, 1.0, .0, r=.01, col=False); [g.add(cyl(.03, .02, 18), 'emit', c, (1.06, y, .02), rx=90, em=2.2, col=False) for y, c in ((1.21, 0x9affd8), (1.1, 0xffe2a0))]; return g
def cup3(h=.34, c=GD): return G().add(lathe([(0, 0), (.09, 0), (.08, .04), (.022, .08), (.026, .15), (.1, .24), (.11, h), (.095, h), (.08, .25), (0, .18)], 22, col=False), 'metal', c, col=False)
def build():
    a = Area('office', lm=2560, sun=(-14, 10, 10), spp=(48, 32, 176), outdoor=False); H = 3.7; X0, XL, X1 = -8.4, -4.7, 8.0; Z = 4.7     # x −8.4…8（隔墙 −4.7）  z −4.7…4.7；落地窗在 +z（朝街）和 +x
    D = Z * 2
    a.b(X1 - XL, .1, D, 'floor', 0x8a5438, (X1 + XL) / 2, -.1, 0); a.b(XL - X0, .1, D, 'terrazzo', 0xffffff, (X0 + XL) / 2, -.1, 0); a.b(X1 - X0 + .3, .12, D + .3, 'plaster', 0xfffaf2, (X0 + X1) / 2, H, 0, col=False)
    # ---- 墙：北面整墙、西面电梯墙、隔墙带双开门
    a.add(wall(X1 - X0 + .12, H, .12), 'plaster', CR, (X0 - .06, 0, -Z - .06)); a.add(wall(D + .12, H, .12), 'plaster', 0xffffff, (X0 - .06, 0, Z + .06), ry=90); a.add(wall(D, H, .14, [(Z - 1.0, 0, Z + 1.0, 2.7)]), 'plaster', 0xffffff, (XL, 0, Z), ry=90); a.add(wall(D, H, .012, [(Z - 1.0, 0, Z + 1.0, 2.7)]), 'plaster', 0xe8dcf4, (XL + .078, 0, Z), ry=90, col=False)
    a.add(wall(XL - X0 + .1, H, .12, [(.9, .9, 2.9, 2.6)]), 'plaster', 0xffffff, (XL + .06, 0, Z + .06), ry=180); a.place(window(2.0, 1.7, 0xffffff, 2, 1, .1), XL - 1.84, 1.75, Z + .06, 180)
    # ---- 两面落地窗：矮窗台、细窗框、金色横线
    def glass(L, x, z, ry, n):
        g = G(); g.b(L, .16, .24, 'wood', WD, 0, 0, 0, r=.01); g.b(L, .03, .3, 'metal', GD, 0, .16, 0, r=.008, col=False); g.b(L, H - 3.3, .16, 'plaster', CR, 0, 3.3, 0); g.b(L, .05, .1, 'metal', GD, 0, 3.27, 0, col=False); [g.b(.06, 3.12, .1, 'metal', 0xfaf6ee, -L / 2 + L * i / n, .17, 0, r=.008, col=False) for i in range(n + 1)]; g.b(L, .035, .07, 'metal', 0xfaf6ee, 0, 2.5, 0, col=False)
        g.add(quad(L, 3.1), 'glass', 0xf2f8ff, (0, 1.73, 0), col=False); a.place(g, x, 0, z, ry); a.block(L if ry % 180 == 0 else .12, H, .12 if ry % 180 == 0 else L, x, 0, z)
    glass(X1 - XL, (X1 + XL) / 2, Z + .06, 180, 8); glass(D, X1 + .06, 0, -90, 6); a.b(.2, H, .2, 'plain', 0xfaf6ee, X1 + .06, 0, Z + .06, r=.02); [a.add(curtain(.62, 3.1, PU, folds=6, amp=.05, tie=True), None, at=(x, .2, z), ry=r, col=False) for x, z, r in ((XL + .5, Z - .16, 180), (X1 - .18, -Z + .5, -90))]
    # ---- 天花：回字吊顶灯带、水晶环灯
    [a.b(w, .16, d, 'plaster', 0xffffff, x, H - .16, z, col=False) for w, d, x, z in ((X1 - XL, .8, (X1 + XL) / 2, -Z + .4), (X1 - XL, .8, (X1 + XL) / 2, Z - .4), (.9, D, XL + .5, 0), (.9, D, X1 - .45, 0))]; [a.b(w, .03, d, 'emit', 0xffe6c0, x, H - .07, z, em=3.2, col=False) for w, d, x, z in ((X1 - XL - 1.9, .06, (X1 + XL) / 2, -Z + .84), (X1 - XL - 1.9, .06, (X1 + XL) / 2, Z - .84), (.06, D - 1.7, XL + .99, 0), (.06, D - 1.7, X1 - .94, 0))]
    for x in (-1.6, 3.6): a.place(chandelier(), x, H, 0); a.light(x, H - 1.1, 0, 0xffe2b8, 170, .25, halo=.5)
    for x, z in ((-2.8, -3.3), (.6, -3.3), (4.2, -3.3), (-2.8, 3.2), (6.8, 3.2)): a.light(x, H - .35, z, 0xffe0b4, 40, .2)
    # ---- 护墙板、壁柱、金线
    a.b(X1 - XL, 1.05, .04, 'wood', WD, (X1 + XL) / 2, 0, -Z + .02, col=False); a.b(X1 - XL, .025, .06, 'metal', GD, (X1 + XL) / 2, 1.05, -Z + .03, col=False); [a.b(.04, 1.05, Z - 1.1, 'wood', WD, XL + .1, 0, s * (Z + 1.1) / 2, col=False) for s in (-1, 1)]; [a.b(.05, .025, Z - 1.1, 'metal', GD, XL + .1, 1.05, s * (Z + 1.1) / 2, col=False) for s in (-1, 1)]
    # ---- 双开门：敞着，门牌在门头，两边壁灯
    a.add(casing(2.0, 2.7, WD, .24, .12), None, at=(XL, 0, 0), ry=90); a.b(.3, .1, 2.5, 'metal', GD, XL, 2.84, 0, r=.02, col=False)
    for s in (-1, 1):
        lf = G(); lf.b(.98, 2.66, .06, 'wood', WD, .49, 0, 0, r=.01); [lf.b(.7, h, .076, 'wood', shade(WD, 1.18), .49, y, 0, r=.01, col=False) for y, h in ((.25, .75), (1.2, 1.2))]; [lf.add(tube([(.86, .95, q * .06), (.86, 1.35, q * .06)], .016, 8), 'metal', GD, col=False) for q in (-1, 1)]; a.place(lf, XL + .1, 0, s * 1.02, 8 * s if s < 0 else -8)
        sc = G(); sc.b(.1, .24, .05, 'metal', GD, 0, 0, 0, r=.015, col=False); sc.add(lathe([(.05, .1), (.075, .3), (.07, .3), (.045, .1)], 18, col=False), 'emit', 0xffe2b0, (0, 0, .09), em=3, col=False); a.place(sc, XL - .075, 1.75, s * 1.5, -90); a.light(XL - .3, 2.0, s * 1.5, 0xffd8a0, 12, .1, halo=.3)
    a.b(.06, .62, 2.1, 'metal', GD, XL - .1, 2.98, 0, r=.02, col=False); a.add(decal('cl_office', 1.92, glow=.75), None, at=(XL - .134, 3.29, 0), ry=-90)
    # ---- 电梯厅：电梯在西墙，楼梯间的门在北墙，候客的椅子
    a.place(lift('led_3'), X0 + .04, 0, 0, 90); a.block(.1, 2.5, 1.7, X0 - .02, 0, 0); a.b(.02, .62, 9.3, 'smalltile', TEAL, X0 + .012, 0, 0, col=False); a.b(XL - X0, .62, .02, 'smalltile', TEAL, (X0 + XL) / 2, 0, -Z + .012, col=False)
    sx = -6.5; a.b(1.02, 2.12, .06, 'metal', 0x4a9a86, sx, 0, -Z + .03, r=.01, col=False); a.add(casing(1.06, 2.16, 0xffffff, .14), None, at=(sx, 0, -Z), col=False); a.add(quad(.3, .9), 'emit', 0xd8fff0, (sx + .22, 1.45, -Z + .068), em=1.0, col=False); a.b(.5, .05, .07, 'metal', STEEL, sx - .14, 1.0, -Z + .1, r=.01, col=False); a.b(.68, .28, .06, 'plain', 0x0f8a4a, sx, 2.34, -Z + .04, r=.01, col=False); a.add(decal('cl_exit', .6, glow=1.3), None, at=(sx, 2.48, -Z + .075)); a.add(G().b(.56, .26, .02, 'wood', OAK, 0, -.13, 0, r=.006, col=False).add(decal('pl_stair', .48), None, at=(0, 0, .0115)), None, at=(sx - .92, 1.6, -Z + .015))
    a.add(G().b(.56, .26, .02, 'wood', OAK, 0, -.13, 0, r=.006, col=False).add(decal('pl_lift', .48), None, at=(0, 0, .0115)), None, at=(X0 + .015, 1.75, 1.12), ry=90)
    a.place(sofa(1.6, PU, WALNUT), X0 + .55, 0, 3.1, 90); a.place(round_table(.3, .42, WALNUT), X0 + 1.45, 0, 3.1); a.add(boba(), None, at=(X0 + 1.4, .43, 3.15)); [a.place(plant_pot(.2, .36, 16, .7, .09, pot=GD), x, 0, z) for x, z in ((XL - .4, -4.2), (X0 + .5, 1.75))]; a.add(plate('cl_doctor', .62), None, at=(XL - .075, 1.75, 3.9), ry=-90)
    # 一出电梯、一出楼梯间就看得到往哪走：紫地毯从电梯铺到双开门、门边齐眼高的大门牌、墙上挑出来的指路牌
    rn = G(); [rn.b(w_, h_, d_, 'plush', c_, 0, y_, 0, col=False) for w_, d_, y_, h_, c_ in ((3.35, 1.9, 0, .014, PU), (3.11, 1.66, .014, .003, 0xe8c070), (2.99, 1.54, .016, .003, PU))]; a.add(rn, None, at=(-6.62, 0, 0));
    pq = G(); pq.b(1.86, .62, .05, 'metal', GD, 0, -.31, 0, r=.02, col=False); pq.add(decal('pl_office', 1.76, glow=1.05), None, at=(0, 0, .0275)); [a.add(pq, None, at=(XL - .096, 1.62, z), ry=-90) for z in (-2.72, 2.72)]; [a.light(XL - .55, 2.35, z, 0xffe6c4, 16, .15) for z in (-2.72, 2.72)]
    for s in (-1, 1):
        fg = G(); fg.b(1.02, .32, .06, 'metal', GD, 0, -.16, 0, r=.012, col=False); [fg.add(decal('fg_office_' + ('l' if (q < 0) == (s < 0) else 'r'), .96, glow=1.3), None, at=(0, 0, q * .034), ry=0 if q > 0 else 180) for q in (-1, 1)]; a.add(fg, None, at=(XL - .62, 2.5, s * 1.24)); a.b(.12, .05, .05, 'metal', GD, XL - .1, 2.47, s * 1.24, col=False); a.place(monstera(1.1), X0 + .55, 0, -3.9)
    for z in (-2.6, 0, 2.6): a.b(1.2, .03, .6, 'emit', 0xfff8ea, -6.55, H - .03, z, em=4.2, col=False); a.rectlight(-6.55, H - .06, z, 1.2, .6, 0xfff4e4, 84)
    # ---- 长地毯通到大班桌；高一级的台子、大皮椅，背后就是窗
    a.b(3.3, .14, 5.2, 'wood', shade(WD, 1.05), 5.75, 0, 0, r=.012); a.b(3.34, .02, 5.24, 'metal', GD, 5.75, .1, 0, col=False); a.add(rug(8.3, 1.9, PU, 0xe8c070, False, 3), None, at=(-.25, 0, 0)); a.add(rug(2.6, 3.8, PU, 0xe8c070, False, 3), None, at=(5.8, .14, 0))
    dx, dy = 4.95, .14; a.place(bigdesk(), dx, dy, 0, -90); a.place(armchair(), dx + 1.05, dy, 0, -90); T_ = dy + .78
    np_ = G(); np_.add(prism([(-.24, 0), (.24, 0), (.24, .1), (-.24, .1)], .03, col=False), 'wood', shade(WD, .8), rx=-18, col=False); np_.b(.6, .03, .1, 'metal', GD, 0, -.012, .0, r=.006, col=False); np_.add(decal('pl_boss', .5), None, at=(0, .055, .022), rx=-18); a.add(np_, None, at=(dx - .36, T_ + .012, 0), ry=-90)
    a.place(table_lamp(0x5a3aa8, 3.2), dx + .05, T_, 1.02); a.light(dx, T_ + .4, 1.0, 0xffd8a0, 18, .1, halo=.3); a.place(table_lamp(0x5a3aa8, 3.2), dx + .05, T_, -1.02); a.light(dx, T_ + .4, -1.0, 0xffd8a0, 18, .1, halo=.3); a.add(boba(), None, at=(dx - .1, T_, .62)); a.add(boba(0xd8b0c8), None, at=(dx + .08, T_, .74)); a.place(mascot(20, .4), dx - .12, T_, -.62, -110, col=False); a.place(books(.4, .22, .16), dx + .22, T_, -.62, -90)
    [a.b(.22, .012, .3, 'paper', 0xfdf8ec, dx + .1 + i * .02, T_ + .006 + i * .012, .08 + i * .05, ry=i * 11, col=False) for i in range(3)]; fl = G(); fl.b(.32, .05, .24, 'paper', 0xd8b070, 0, 0, 0, r=.005, col=False); fl.add(decal('gg_fire', .16), None, at=(0, .0535, 0), rx=-90); a.add(fl, None, at=(dx + .06, T_, .36), ry=-82)
    [a.place(chair(WALNUT, 0xb89ae0, .46), dx - 1.5, 0, z, 90, sc=1.06) for z in (-.95, .95)]
    # 角落的地球仪、大盆栽
    gl = G(); gl.add(cyl(.22, .04, 26), 'wood', WD, col=False); gl.add(cyl(.03, .62, 12), 'wood', WD, (0, .04, 0), col=False); gl.add(torus(.34, .014, 36, 7), 'metal', GD, (0, .98, 0), rx=68, col=False); gl.add(sphere(.3, 30, 20, 1), 'plain', 0x4aa8d8, (0, .98, 0), a=.5, col=False); [gl.add(sphere(.1 + .03 * (i % 3), 14, 9, 1), 'plain', 0x8ad07a, (math.cos(i * 1.7) * .225, .98 + math.sin(i * 2.3) * .15, math.sin(i * 1.7) * .225), col=False) for i in range(6)]; gl.parts[0]['g'].col = cbox(.6, 1.3, .6, (0, .6, 0)); a.place(gl, 6.9, .0, 3.6); a.place(monstera(1.35, 0xf4ecff), 7.2, 0, -3.9); a.place(plant_pot(.22, .4, 18, .8, .1, pot=GD), 2.6, 0, 4.1)
    # ---- 北墙：一整面书墙、玻璃奖杯柜、带框的曲线图和锦旗
    def bk(g, i, y, w):
        if i in (2, 5): small_stuff(g, y, -w / 2, w / 2, .02, .24, False)
        else: g.add(books(w * .62, .27, .2), None, at=(-w * .16, y, .02), col=False); g.add(books(w * .28, .24, .2), None, at=(w * .33, y, .02), col=False)
    for x in (-3.55, -2.25, 2.95, 4.25): a.place(shelf(1.26, 3.1, .34, 8, WD, fill=bk), x, 0, -Z + .18)
    [a.b(2.66, .1, .42, 'wood', WD, x, 3.1, -Z + .22, r=.01, col=False) for x in (-2.9, 3.6)]
    tx = .35; sh = G(); sh.b(3.5, .5, .46, 'wood', WD, 0, 0, 0, r=.01); sh.b(3.5, .06, .46, 'wood', WD, 0, 2.5, 0, r=.01, col=False); [sh.b(.05, 2.0, .46, 'wood', WD, s * 1.725, .5, 0, col=False) for s in (-1, 1)]; sh.b(3.4, 2.0, .02, 'fabric', 0x4a2f92, 0, .5, -.21, col=False); [sh.b(3.4, .02, .4, 'glass', 0xe8f4ff, 0, y, 0, col=False) for y in (1.16, 1.82)]; [sh.b(3.36, .015, .02, 'emit', 0xffe8c0, 0, y, .18, em=4, col=False) for y in (2.48, 1.14, 1.8)]
    [sh.add(cup3(.3 + .05 * ((i + j) % 3), [GD, 0xe8eef8, GD][(i + j) % 3]), None, at=(-1.4 + i * .56, y, .02), ry=i * 20, sc=1.0 + .15 * ((i + j) % 2), col=False) for j, y in enumerate((.5, 1.18, 1.84)) for i in range(6)]; sh.add(quad(3.4, 1.98), 'glass', 0xeaf6ff, (0, 1.5, .23), col=False); a.place(sh, tx, 0, -Z + .24); a.light(tx, 2.4, -Z + .75, 0xffe6c0, 22, .3)
    a.b(3.5, .05, .06, 'metal', GD, tx, 2.6, -Z + .3, col=False); import clinic; [a.add(clinic.jinqi(i, .42), None, at=(tx - 1.3 + i * .52, 3.42, -Z + .02)) for i in range(6)]
    a.add(decal('curve', 1.25), None, at=(6.0, 2.05, -Z + .066)); a.b(1.42, 1.0, .05, 'wood', WD, 6.0, 1.58, -Z + .03, r=.012, col=False); a.b(1.36, .94, .012, 'metal', GD, 6.0, 1.61, -Z + .054, col=False); a.place(cabinet(1.5, .85, .44, WD, 3), 6.0, 0, -Z + .24); a.place(kettle(0xf4f0e8), 5.6, .85, -Z + .26, 30); [a.add(boba([0xc79a78, 0xd8b0c8, 0x9ad0a8][i]), None, at=(6.0 + i * .16, .85, -Z + .26 + (i % 2) * .06)) for i in range(3)]
    # ---- 南窗边的会客角：两张沙发、矮桌、落地灯、鱼缸样的模型台（诊所的小模型）
    a.add(rug(3.8, 2.5, 0xf0e0c0, 0xb89ae0, False, 3), None, at=(-.5, 0, 2.85))
    a.place(sofa(1.7, 0x7a5ad0, WALNUT), -2.35, 0, 2.95, 90); a.place(sofa(1.7, 0x7a5ad0, WALNUT), 1.35, 0, 2.95, -90); a.place(round_table(.5, .42, WALNUT), -.5, 0, 2.95); a.add(boba(), None, at=(-.62, .43, 2.85)); a.place(plant_pot(.06, .09, 9, .2, .045, pot=0xffffff), -.3, .43, 3.1); a.place(floor_lamp(0xfff2dc, 2.4, 1.6), -3.7, 0, 3.7); a.light(-3.7, 1.7, 3.6, 0xffd8a8, 34, .16, halo=.4)
    md = G(); md.b(1.2, .8, .8, 'wood', WD, 0, 0, 0, r=.015); md.b(1.12, .02, .72, 'grass', 0x8ac060, 0, .8, 0, col=False); md.b(.62, .38, .34, 'plain', 0xffffff, -.1, .82, -.08, r=.01, col=False); [md.b(.63, .014, .35, 'plain', TEAL, -.1, .82 + y, -.08, col=False) for y in (.13, .25, .37)]; [md.b(.07, .06, .01, 'emit', 0xfff0c8, -.34 + i * .12, .87 + j * .12, .093, em=1.4, col=False) for i in range(5) for j in range(3)]; md.add(dove3(.16), None, at=(-.1, 1.2, -.08), col=False); md.b(.2, .14, .2, 'brick', 0xd08a78, .4, .82, -.2, col=False); md.add(cyl(.03, .3, 10, .024), 'brick', 0xc87a68, (.46, .82, -.24), col=False); [md.add(sphere(.05, 10, 7), 'leaf', 0x6fae4a, (x, .87, z), col=False) for x, z in ((.3, .2), (.45, .1), (-.45, .22))]
    [md.add(quad(w, .52), 'glass', 0xeef8ff, (x, 1.08, z), ry=r, col=False) for w, x, z, r in ((1.12, 0, .36, 0), (1.12, 0, -.36, 180), (.72, .56, 0, 90), (.72, -.56, 0, -90))]; a.place(md, 3.35, 0, 3.55, 180)
    # ---- 窗外：脚下的咕咕街（对面就是事务所）、远处的镇子
    B = Below(a, 2.0, -6.05, 9.0); gugu.agency(B); B.b(60, .2, 5.2, 'asphalt', 0xa8a8b4, 0, -.24, .4); [B.b(60, .2, w, 'paver', 0xf0e0d0, 0, -.16, z) for z, w in ((-3.05, 1.7), (3.95, 1.9))]; [B.b(.42, .004, 3.6, 'plain', 0xf8f4e8, -3.3 + i * .72, -.037, .4) for i in range(6)]; [B.b(1.4, .004, .12, 'plain', 0xf8f4e8, x, -.038, .4) for x in range(-26, 27, 3)]; B.b(150, .2, 150, 'grass', 0x86b85a, 0, -.34, 0)
    for x, z, h, r, c in ((9.6, 5.8, 5.0, 1.8, 0xffa6c0), (-10.0, 6.4, 5.4, 1.9, 0x6fae4a), (14.5, -5.0, 5.2, 1.9, 0xff9ab8), (14, 4.6, 5.0, 1.7, 0x7ab84a), (-15, 5.0, 5.0, 1.8, 0xffb0c8), (20, -3.4, 5.4, 1.9, 0x64a048)): B.add(tree(h, r, c, n=90), None, at=(x, -.1, z))
    for x, z in ((9.2, -2.6), (4.4, 3.4), (-7.6, 3.4), (15.5, 3.4), (18, -2.6)): B.place(street_lamp(4.2), x, 0, z, 0 if z < 0 else 180); B.light(x, 3.7, z + (.7 if z < 0 else -.7), 0xffca88, 100, .12, halo=.7)
    fo = G(); fo.add(lathe([(0, 0), (.95, 0), (1.0, .1), (1.0, .42), (.86, .42), (.84, .14), (0, .14)], 32), 'terrazzo', 0xeef2ee); fo.add(disc(.84, 28), 'water', 0x8ad0e0, (0, .34, 0), col=False); fo.add(cyl(.2, .8, 18, .15), 'terrazzo', 0xeef2ee, col=False); fo.add(dove3(1.1, 0xf4f8f6), None, at=(0, .8, 0)); B.place(fo, 7.2, -.06, 4.6, 200); B.place(gugu.van(), 7.75, -.01, -7.0, 0); B.place(vending(0x22b2a6), 2.3, -.06, 4.75, 180); B.place(bench(1.5), 4.6, -.06, 4.55, 180)
    for i, (x, z, w, h, c, r, ry) in enumerate(((17, 9.5, 9, 6.4, 0xc8d8d8, None, 180), (5.6, 9.8, 6, 5.6, 0xf0dcb8, 0x8a4a3a, 180), (-11.6, 10.5, 8, 6.2, 0xb8c8d8, None, 180), (-20, 10, 8, 5.6, 0xe8dcc0, 0x4a5a78, 180), (27, 6, 8, 5.4, 0xe8c0a8, 0x4a5a78, 180), (21, -10, 9, 5.8, 0xe8c8b8, 0x4a5a78, -90), (26, -3, 7, 6.6, 0xd8d0e0, None, -90), (30, -14, 9, 7.6, 0xf0d8b8, None, -90), (-2, 20, 9, 7.2, 0xd8c8d8, 0x4a5a78, 180), (9, 21, 9, 8.8, 0xc8d0e0, None, 180), (-13, 22, 9, 8, 0xf0d0b8, 0x8a4a3a, 180), (20, 21, 9, 9.6, 0xe0d8c8, None, 180), (33, 16, 9, 8.6, 0xc8b8c8, None, -130), (38, 2, 9, 9.6, 0xb8c8d8, None, -90), (4, 34, 12, 13, 0xb8c0d8, None, 180), (-16, 34, 11, 11, 0xd0c0d0, None, 180), (24, 36, 12, 15, 0xc0c8dc, None, 180), (44, 22, 12, 14, 0xc8c0d8, None, -120), (46, -10, 11, 12, 0xd8ccd0, None, -90), (36, -24, 10, 10, 0xb8c4d8, 0x4a5a78, -60))): B.place(backdrop(w, 7, h, c, .6, r), x, -.1, z, ry)
    a.dyn('npc0', mascot(24, .95, True), (-2.05, .54, 3.12), 90, npc=2); a.dyn('npc1', mascot(3, 1.1), (XL - 1.15, 0, 1.45), -120, npc=2)
    a.probe(-7.6, -5.4, -3.6, 3.6, 0, 1.2); a.probe(-3.9, 7.2, -3.6, 3.9, 0, 1.3)
    for n, p in dict(spawn=(-6.35, 0, 0), exit=(-7.75, 0, 0), stairs=(sx, 0, -3.85), stairOut=(sx - .1, 0, -2.6), ludis=(dx + 1.13, dy + .46, 0), desk=(3.0, 0, 0), trophy=(tx, 0, -3.65), folder=(4.05, 0, 1.75), curve=(6.0, 0, -3.65), model=(3.35, 0, 2.7), view=(1.0, 0, 4.1), viewE=(7.2, .14, 2.0), globe=(6.6, 0, 3.0), seatIn=(.45, 0, 2.95), seat=(1.22, .46, 2.95)).items(): a.spot(n, *p)
    a.meta = dict(seatRy=-90, refl=[dict(p=(-6.5, 1.7, 0), a=(X0, 0, -Z), b=(XL, H, Z)), dict(p=(1.6, 1.7, 0), a=(XL, 0, -Z), b=(X1, H, Z))], planar=['terrazzo'], exp=dict(dusk=1.12, night=1.12, rain=1.12, festival=1.12)); return a
