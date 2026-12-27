"""家附近 · 箱庭街区：一整张能走通的小镇。
主街（东西向，z −10…−4）；西头台阶上神社；北侧便利店（走得进去）、拉面、理发、地铁口；南侧花店、旧书唱片、咖啡店、公园；
豆沙家在西南的小巷里；咖啡店背后是挂着红灯笼的里巷，一头通小巷一头通公园；东边是通公交的大路。"""
from mascot import *
YS = 3.2      # 神社地面高度

def shop(w, d, h, c, mat='stucco', sw=None, sx=0, fr=0x4a3226, items=None, door_x=None, em=1.0, fascia=None, fc=0x4a3226, up=2, lit=.6, roof=None, rc=0x4a5a78, awn=None, light=0xffe0a8, base=.45, balc=False, inner='wood', wh=1.15):
    """带店面的小楼。前墙在 z=0 朝 +z，身子在 z −d…0"""
    g = G(); sw = sw or w - .5; H1 = 2.75; g.b(w, H1, d - .9, mat, c, 0, 0, -.9 - (d - .9) / 2, skip='y-y+')
    for s, x0, x1 in ((-1, -w / 2, sx - sw / 2), (1, sx + sw / 2, w / 2)):
        if x1 - x0 > .02: g.b(x1 - x0, H1, .9, mat, c, (x0 + x1) / 2, 0, -.45, skip='y-y+'); g.b(x1 - x0 + .02, .4, .92, 'stonewall', 0x9a9088, (x0 + x1) / 2, 0, -.45)
    g.b(sw, .12, .9, 'plaster', 0xfff0dc, sx, H1 - .14, -.45, col=False); g.add(shopfront(sw, 2.62, fr, base, door_x, .95, inner, light, em, items), None, at=(sx, 0, -.02)); g.b(w, h - H1, d, mat, c, 0, H1, -d / 2, skip='y-'); g.b(w + .1, .1, .12, 'concrete', shade(c, .8), 0, H1 - .02, .02, col=False)
    if fascia: g.b(sw + .1, .52, .08, 'wood', fc, sx, 2.72, .05, r=.01, col=False); [g.add(decal(n, .4 * rect(n)[4] / rect(n)[5]), None, at=(sx + x, 2.98, .093)) for n, x in fascia]; g.b(sw * .9, .03, .05, 'emit', 0xffe8c0, sx, 3.28, .16, em=5, col=False)
    if awn: g.add(awning(sw + .1, .85, awn, .34), None, at=(sx, 2.74, .05))
    nf = int(round((h - H1) / 2.6)); n = max(1, up)
    for f in range(nf):
        for i in range(n): x = -w / 2 + w / n * (i + .5); g.add(win_unit(min(1.3, w / n - .6), wh, rnd() < lit, balc and (i + f) % 2 == 0), None, at=(x, H1 + 2.6 * f + 1.45, 0))
    for s in (-1, 1): [g.add(win_unit(.8, .9, rnd() < .4), None, at=(s * w / 2, H1 + 2.6 * f + 1.4, -d * .45), ry=90 * s) for f in range(nf)]
    if roof: g.add(roof_gable(w, d, roof, rc, wallc=c, wm=mat), None, at=(0, h, -d / 2))
    else: g.b(w + .16, .42, .16, mat, shade(c, .9), 0, h, -.02, col=False); [g.b(.16, .42, d, mat, shade(c, .9), s * w / 2, h, -d / 2, col=False) for s in (-1, 1)]; g.b(1.1, .9, 1.1, 'corrugated', 0xc0c4c4, w * .2, h, -d * .55, r=.02, col=False)
    return g
def counter_items(kind):
    def f(g, z):
        if kind == 'cafe': g.b(1.6, .95, .3, 'wood', WALNUT, .9, 0, z - .1, col=False); [g.add(cyl(.05, .09, 12, .06), 'plain', c, (.4 + i * .28, .95, z - .1), col=False) for i, c in enumerate((0xffffff, 0xf0a04a, 0x5aa0c8, 0xffffff))]; g.add(plush_panda(.5), None, at=(1.5, .95, z - .1), col=False); [g.add(pendant(0x2f5a50, .13, .5, 9), None, at=(x, 2.5, z + .1), col=False) for x in (-.8, .2, 1.2)]; g.add(stool(OAK, .5, .15), None, at=(.7, 0, z + .28), col=False); g.add(frame('photo_1', .4), None, at=(1.0, 1.75, -.8), col=False)
        if kind == 'books': shelf_goods(g, 1.7, 1.9, z - .25, ('book',), 6, -1.2); shelf_goods(g, 1.7, 1.9, z - .25, ('lp', 'book'), 5, .6); g.b(1.5, .5, .4, 'wood', OAK, 1.2, 0, z + .15, col=False); [g.add(decal(f'mag{i}', .2), None, at=(.65 + i * .25, .505, z + .15), rx=-90, col=False) for i in range(5)]
        if kind == 'flower': [g.add(plant_pot(.12, .3 + (i % 2) * .15, 10, .34, .05, 0x4f9a48, pick([0xd8dce0, 0xe8a060, 0x7ab0c8])), None, at=(-1.6 + i * .42, 0, z + .1), col=False) for i in range(8)]; [potted_bloom(g, i % 8, z + .1) for i in range(44)]
        if kind == 'ramen': g.b(2.6, 1.0, .35, 'wood', 0xb0623a, .4, 0, z - .15, col=False); [g.add(lathe([(0, 0), (.05, 0), (.11, .08), (.1, .08), (0, .05)], 16, col=False), 'plain', 0xd8402f, (-.5 + i * .5, 1.0, z - .1), a=.4, col=False) for i in range(4)]; [g.add(stool(0x8a3a2a, .55, .15, 'leather', 0xd8402f), None, at=(-.5 + i * .5, 0, z + .22), col=False) for i in range(4)]; [g.add(pendant(0xd8402f, .13, .5, 9), None, at=(x, 2.5, z), col=False) for x in (-.4, .5, 1.3)]; g.add(decal('po_cake', .4), None, at=(.9, 1.8, -.82), col=False)
        if kind == 'barber': g.b(.5, .5, .5, 'leather', 0xb83a3a, .6, .25, z, r=.06, col=False); g.b(.5, .7, .14, 'leather', 0xb83a3a, .6, .7, z - .2, r=.05, col=False); g.add(cyl(.06, .3, 12), 'metal', STEEL, (.6, 0, z), col=False); g.add(mirror_rect(1.0, 1.0, OAK), None, at=(.6, 1.6, -.8), col=False)
        if kind == 'pharm': [shelf_goods(g, 1.24, 1.8, z - .2, ('box', 'can'), 5, x) for x in (-1.32, 0, 1.32)]
        if kind == 'toys': shelf_goods(g, 1.7, 1.9, z - .2, ('plush', 'box'), 4, -.6); shelf_goods(g, 1.7, 1.9, z - .2, ('plush', 'bag'), 4, 1.2)
    return f

MH = (14.3 - MW / 2 - .1, 14.3 + MW / 2 + .1, -11.4 - ML - .1, -11.4)      # 地铁口的洞
def grounds(a):
    a.b(49, .2, 3.4, 'asphalt', 0xa8a8b0, .1, -.2, -7.0); a.b(49, .24, 1.3, 'paver', 0xe8dccc, .1, -.2, -4.65); a.b(49, .24, 1.3, 'paver', 0xe8dccc, .1, -.2, -9.35); a.b(16.6, .24, .72, 'paver', 0xe8dccc, 12.2, -.2, -3.65); a.b(49, .15, 7.6, 'concrete', 0xd8d0c4, .1, -.18, -6.95, dens=.2)      # 主街 + 两侧人行带
    a.b(5.6, .2, 6, 'asphalt', 0xa8a8b0, -27.2, -.2, -7); a.b(3.5, .2, 19.4, 'cobble', 0xe0d4c4, -11.75, -.2, 5.7); a.b(14.0, .2, 2.4, 'paver', 0xc8b8a8, -3, -.2, 7.6)              # 小巷、里巷
    a.b(2.2, .2, 9, 'concrete', 0xc8c0b4, 2.0, -.2, -14.5); slab(a, 7.4, .2, 5.4, 'paver', 0xf0e6d8, 14.3, -.196, -12.7, MH)                                                                     # 便利店旁的死巷、地铁口小广场
    a.b(7, .2, 80, 'asphalt', 0xa0a0aa, 28.2, -.24, 0); a.b(1.7, .2, 80, 'paver', 0xe0d8cc, 32.4, -.18, 0); [a.b(.12, .004, 2.2, 'plain', 0xf4f0e4, 28.2, -.042, z, col=False) for z in range(-36, 38, 4)]
    [a.b(.5, .004, 2.9, 'plain', 0xf4f0e4, 25.6 + k * .95, -.041, -7, col=False) for k in range(6)]; [a.b(47, .004, .09, 'plain', 0xf4f0e4, -.6, .001, z, col=False) for z in (-5.42, -8.58)]
    for n, x, z, r, w in (('manhole', -9, -7.4, 10, .74), ('manhole', 6, -6.4, 60, .74), ('manhole', -11.7, 1.2, 0, .7), ('manhole', 27, 9, 0, .8), ('arrow', 21, -6.2, -90, .5), ('yield', 23.6, -6.2, 90, 1.3), ('paw', -12.2, -2.2, 160, .2), ('paw', -11.9, -2.9, 170, .2)): a.add(decal(n, w), None, at=(x, .003, z), rx=-90, ry=r)
    # 爪印：从家门口一路走到公交站背后（藏着熊猫摆件）
    pth = [(-12.4, 3), (-12, -.6), (-11.2, -4), (-8.4, -5.2), (-2, -5.6), (6, -5.5), (14, -5.3), (20.4, -5.0), (21.0, -2.0), (21.05, 3.0)]
    for i in range(len(pth) - 1):
        (x0, z0), (x1, z1) = pth[i], pth[i + 1]; L = math.hypot(x1 - x0, z1 - z0); an = math.atan2(-(x1 - x0), -(z1 - z0)) / D2R
        for k in range(int(L / .55)): t = (k + .5) / int(L / .55); s = .09 if k % 2 else -.09; a.add(decal('paw', .15), None, at=(x0 + (x1 - x0) * t + s * math.cos(an * D2R), .045 if (-5.3 < z0 + (z1 - z0) * t < -4 or -10 < z0 + (z1 - z0) * t < -8.7) else .004, z0 + (z1 - z0) * t - s * math.sin(an * D2R)), rx=-90, ry=an)
    slab(a, 90, .1, 90, 'grass', 0x7aa858, 0, -.62, 0, (MH[0] - .1, MH[1] + .1, MH[2] - 3.4, MH[3]), col=False, dens=.15); a.b(11, .55, 16.6, 'grass', 0x7aa858, -19.0, -.55, 9.7)      # 最后一块：豆沙家和邻居的前院

def home(a):
    """豆沙家：米白外墙、宝蓝屋顶、二楼阳台、晾衣台"""
    x, z = -19.6, 6.4; c = 0xfbf0dc; w, d, h = 9.2, 8.2, 7.7; a.place(house_box(w, d, h, c, 'siding', 0xb8a898, 0x2f5fa8, 1.9, axis='z'), x, 0, z)
    F = lambda g, y, zz, **k: a.add(g, None, at=(x + w / 2, y, zz), ry=90, **k)
    F(door(.95, 2.1, 0x8a4a30, True), .16, 5.0); F(casing(.97, 2.12, WHITE, .2), .16, 5.0); a.b(1.5, .16, 2.2, 'paver', 0xe8dcc8, -14.3, 0, 5.0, r=.01); a.b(1.5, .1, 2.4, 'roof', 0x2f5fa8, -14.4, 2.62, 5.0, r=.02); [a.b(.09, 2.5, .09, 'wood', 0xb87848, -13.78, .14, 5 + s * 1.05, r=.01) for s in (-1, 1)]; a.add(lantern('lantern_w', .1, .22, 4), None, at=(-14.2, 2.6, 5.75)); a.light(-14.3, 2.2, 5, 0xffc88a, 45, .1, halo=.4)
    F(win_unit(1.5, 1.2, True), 1.6, 7.7); F(win_unit(1.0, 1.0, True), 1.7, 3.0); F(win_unit(1.8, 1.3, True, True), 4.0, 7.4); F(win_unit(1.2, 1.2, True), 4.1, 4.0); F(win_unit(2.2, 1.1, True), 6.45, 6.4); F(win_unit(.9, .9, True), 6.5, 3.6); a.b(.06, .1, 8.4, 'plain', 0xe8d8c0, x + w / 2 + .03, 5.35, z, col=False); F(sign_box('sg_panda', .3, em=1.2, d=.06), 1.75, 6.05); a.add(meter(), None, at=(-14.96, 1.0, 2.7), ry=90); a.add(ac_unit(), None, at=(-14.75, 0, 9.6), ry=90)
    [a.add(wallrun(ww, 1.0, 0xe8dcc8), None, at=(-13.62, 0, zz), ry=90) for ww, zz in ((2.0, 2.85), (3.9, 8.2))]; [a.b(.36, 1.4, .36, 'stonewall', 0xd8c8b0, -13.62, 0, zz, r=.02) for zz in (3.8, 6.2)]; a.place(planter(1.1), -14.5, 0, 7.9, 90); a.place(planter(.9, 0x5a8ab0), -14.5, 0, 6.65, 90); a.place(tree(3.4, .95, 0x8ac24e, n=140, size=.42), -14.4, 0, 9.0); a.place(bicycle(0x3f8cf0), -13.05, 0, 7.9, 88)
    a.place(postbox(), -13.05, 0, .6, 90); a.add(sphere(.09, 12, 8), 'plain', 0x3f8cf0, (-13.62, 1.42, 3.8), col=False)
    # 屋后/南边邻居
    a.place(house_box(8.6, 6.4, 5.2, 0xe0c4a8, 'stucco', roof=0x7a4a3a, axis='x'), -19.4, 0, 14.4); a.add(win_unit(1.3, 1.1, True), None, at=(-15.1, 4, 14.6), ry=90); a.add(win_unit(1.1, 1.1), None, at=(-15.1, 1.6, 13), ry=90); a.add(wallrun(5.2, 1.7, 0xd0c4b0, 'concrete'), None, at=(-13.6, 0, 12.8), ry=90); a.place(hedge(3.6, .8, .6), -14.4, 1.4, 13, 90)

def west_block(a):
    """花店（转角，朝北对着主街）"""
    a.add(shop(6.2, 5.4, 5.6, 0xa8d0c0, 'stucco', 5.4, 0, 0x2f5a50, counter_items('flower'), 1.9, fascia=[('nm_flower', 0)], fc=0x2f5a50, awn='awning_green', roof=1.2, rc=0x8a4a3a, up=2), None, at=(-16.7, 0, -4.0), ry=180)
    for i in range(6): a.place(plant_pot(.14, .22, 11, .32, .06, 0x5aa84a, pick([0xd88a5a, 0xf2ede2, 0x6a9ab8])), -19.0 + i * .38 - (.0), .04, -4.75, 0); [a.add(sphere(.05, 8, 6, .75), 'plush', pick([0xff6a8a, 0xffd040, 0xffffff, 0xff8a3a]), (-19.0 + i * .38 + rnd(-.13, .13), .4 + rnd(0, .16), -4.75 + rnd(-.13, .13)), col=False) for _ in range(7)]
    a.place(aframe('sg_star', 0x2f5a50), -14.2, .04, -4.9, 200); a.add(ac_unit(), None, at=(-13.4, 0, -1.4), ry=90); a.add(pipe(5), None, at=(-13.52, 0, -.2))
    # 西头：施工围挡、小货车、背景房
    a.block(.2, 3, 7, -26.2, 0, -7); TE = 0x22b2a6
    [a.b(.34, 3.7, .34, 'plain', TE, -24.4, 0, z, r=.04) for z in (-9.5, -4.6)]; [a.b(.5, .3, .5, 'stonewall', 0xd8d0c0, -24.4, 0, z, r=.02, col=False) for z in (-9.5, -4.6)]; a.b(.3, .34, 5.6, 'plain', TE, -24.4, 3.6, -7.05, r=.05, col=False); a.add(tube(bez((-24.4, 3.9, -9.5), (-24.4, 4.9, -8.2), (-24.4, 4.9, -5.9), (-24.4, 3.9, -4.6), n=18), .07, 9), 'plain', 0xffffff, col=False); a.add(sign_box('gg_clinic', .8, em=2.0, d=.16), None, at=(-24.22, 4.15, -7.05), ry=90, col=False)
    [(a.add(sign_box(n, .5, em=1.8, d=.12), None, at=(-24.2, 3.0, z), ry=90, col=False), a.b(.04, .3, .04, 'metal', STEEL, -24.3, 3.32, z, col=False)) for n, z in (('gg_eye', -8.7), ('gg_fire', -5.4))]; a.light(-23.6, 3.1, -7.05, 0xd8fff4, 40, .3); a.place(kei_truck(0xfdfdfb), -28.6, 0, -8.9, 96)
    a.place(house_box(6, 7, 5.4, 0xf0d0a8, 'stucco', roof=0x3a6a7a), -24.0, 0, -.4); a.add(win_unit(1.4, 1.2, True), None, at=(-23.6, 1.6, -3.9), ry=180); a.add(win_unit(1.4, 1.2, True, True), None, at=(-24.4, 4.1, -3.9), ry=180); a.add(vending(0x2f6fd0), None, at=(-21.4, .04, -4.45), ry=180); a.light(-21.4, 1.3, -5.2, 0xe8f2ff, 22, .3)
    a.place(planter(1.1, 0x8a5a3a), -22.6, .04, -4.4, 180)

def center_block(a):
    """旧书唱片 + 咖啡店（朝北对主街），背面是里巷"""
    a.add(shop(5.8, 10.3, 8.0, 0xf4ece4, 'brick', 5.0, 0, 0x2f4a68, counter_items('books'), 2.0, fascia=[('sg_book', -1.0), ('nm_books', 0), ('sg_note', 1.0)], fc=0x2f4a68, up=2, balc=True), None, at=(-7.05, 0, -3.95), ry=180)
    a.add(shop(7.6, 10.3, 5.5, 0xf6e8d0, 'stucco', 5.6, .7, 0x4a3226, counter_items('cafe'), -2.2, fascia=[('sg_cup', -.95), ('nm_cafe', .1)], fc=0x4a3226, awn='awning_red', roof=1.5, rc=0x5a6a48, up=3), None, at=(-.25, 0, -3.95), ry=180)
    a.add(sign_box('sg_book', .5, em=2.2), None, at=(-9.6, 3.6, -4.4), ry=90); a.add(sign_box('sg_cup', .5, em=2.2), None, at=(3.3, 3.5, -4.4), ry=90); a.place(aframe('sg_cup'), .9, .04, -5.0, 186); a.b(1.2, .5, .5, 'wood', OAK, -8.9, .04, -4.5, r=.01); q = G(); shelf_goods(q, 1.1, .5, 0, ('book',), 2, d=.3, c=0xc89058); a.add(q, None, at=(-8.9, .5, -4.45), ry=180, col=False)
    # 咖啡店露天座
    for x in (-2.2, 2.6 - .1): a.place(round_table(.32, .68, 0xf4f0e6, 0x3a5a50), x, .04, -4.72); a.place(stool(0x3a5a50, .44, .16), x - .5, .04, -4.6); a.place(stool(0x3a5a50, .44, .16), x + .5, .04, -4.72)
    a.place(plant_pot(.18, .34, 14, .5, .07), 3.75, .04, -4.45); a.place(plant_pot(.18, .34, 14, .5, .07), -4.1, .04, -4.4)
    # 朝小巷的侧面（西墙 x=−9.95）：海报墙、窗、管线
    for i, n in enumerate(('po_idol', 'po_light', 'po_witch', 'po_wink', 'po_cake')): a.add(decal(n, .55), None, at=(-9.965, 1.55 + (i % 2) * .06, -2.6 + i * .68), ry=-90, rz=(i % 3 - 1) * 1.5)
    a.add(win_unit(1.0, 1.0, True), None, at=(-9.96, 1.7, 2.4), ry=-90); a.add(ac_unit(), None, at=(-10.13, 0, 3.9), ry=-90); a.add(ac_unit(), None, at=(-10.13, 2.9, 1.4), ry=-90); a.add(pipe(7.6), None, at=(-10.02, 0, 5.9)); a.add(pipe(7.6, 0xa8b8b0), None, at=(-10.02, 0, .9)); [a.add(meter(), None, at=(-10.02, 1.1, 4.7 + k * .34), ry=-90) for k in range(2)]; a.add(vending(0xe8443a), None, at=(-10.34, 0, -.35), ry=-90); a.light(-11, 1.3, -.35, 0xfff0e4, 26, .3); a.add(bins(), None, at=(-10.25, 0, 1.0), ry=-90, sc=.9)

def back_alley(a):
    """里巷：红灯笼、居酒屋、管子、箱子、晾衣服"""
    a.add(shop(6.4, 6.2, 5.6, 0x9a5a48, 'wood', 5.6, 0, 0x3a2418, counter_items('ramen'), -2.1, fc=0x3a2418, roof=1.3, rc=0x3a3a4a, up=2, light=0xffb860, em=1.3, wh=.95), None, at=(-6.8, 0, 8.85), ry=180)
    a.add(noren('noren_wave', 1.3), None, at=(-4.72, 2.16, 8.72), ry=180); [a.add(lantern('lantern_r', .2, .42, 5), None, at=(x, 2.55, 8.45)) for x in (-9.4, -8.6, -7.8, -7.0, -6.2)]; a.light(-7.6, 2.0, 8.2, 0xff8a4a, 50, .2); a.light(-4.6, 2.3, 8.2, 0xffb060, 26, .15); a.place(crate(0xf2c230, 3), -9.75, 0, 8.55, 3); a.place(crate(0xd84a3a, 2), -9.2, 0, 8.6, -5); a.place(nobori(0), -3.4, 0, 8.6, 180); a.place(critter_statue(), -5.75, 0, 8.55, 180, sc=.55)
    # 公寓：外楼梯、一排门
    a.place(house_box(7.4, 6.2, 8.2, 0xb8c4c8, 'concrete', flat=True), .15, 0, 11.95); st = G(); [st.b(.9, .05, .28, 'metal', 0x7a8a88, 0, .27 * (i + 1) - .05, -.26 * i) for i in range(10)]; [st.add(tube([(s * .45, 0, .1), (s * .45, 2.7, -2.5)], .03, 6), 'metal', 0x5a6a68, col=False) for s in (-1, 1)]; [st.add(tube([(s * .45, .9, .1), (s * .45, 3.6, -2.5)], .02, 6), 'metal', 0x5a6a68, col=False) for s in (-1, 1)]; a.add(st, None, at=(3.1, 0, 8.38), ry=90); a.block(2.9, 5, .06, 1.85, 0, 7.86)
    # 二楼走廊只到楼梯口为止：楼梯从东头接上来，头顶不能有板子；走得上去
    a.b(4.08, .12, .92, 'concrete', CONC, -1.41, 2.58, 8.4); [a.b(.03, .9, .03, 'metal', 0x5a6a68, -3.4 + i * .3, 2.7, 7.98, col=False) for i in range(14)]; a.b(4.0, .05, .05, 'metal', 0x5a6a68, -1.42, 3.58, 7.98, col=False); [a.b(.03, .9, .03, 'metal', 0x5a6a68, -3.4, 2.7, 8.25 + i * .28, col=False) for i in range(3)]; a.b(.05, .05, .9, 'metal', 0x5a6a68, -3.4, 3.58, 8.4, col=False)
    a.block(4.0, 1.6, .06, -1.42, 2.7, 7.93); a.block(.06, 1.6, .9, -3.44, 2.7, 8.4); a.place(planter(.7, 0x5a8ab0), -1.35, 2.7, 8.68)
    for i, x in enumerate((-2.4, -.2)): a.add(door(.82, 2.0, [0x4a7a8a, 0x8a5a4a][i % 2]), None, at=(x, 0, 8.83), ry=180); a.add(door(.82, 2.0, [0x8a5a4a, 0x4a7a8a][i % 2]), None, at=(x, 2.74, 8.83), ry=180); a.add(win_unit(.8, .8, i == 0), None, at=(x - 1.0, 1.5, 8.84), ry=180); a.add(win_unit(.8, .8, True), None, at=(x - 1.0, 4.3, 8.84), ry=180); a.add(win_unit(1.0, 1.0), None, at=(x, 6.6, 8.84), ry=180)
    a.add(washer(), None, at=(-3.15, 0, 8.45 + .05), ry=180); a.add(laundry(1.9), None, at=(-2.0, 4.6, 8.1))
    # 咖啡店/书店的背面（z=6.35 朝南）
    for x, c in ((-6.6, 0x3a5a78), (1.4, 0x6a4a38)): a.add(door(.85, 2.02, c), None, at=(x, 0, 6.36)); a.add(casing(.87, 2.04, 0xa89888, .12), None, at=(x, 0, 6.36)); a.add(cyl(.09, .12, 12, .13), 'emit', 0xffd294, (x, 2.32, 6.48), em=7, col=False); a.light(x, 2.2, 6.75, 0xffc080, 24, .08)
    for x, y in ((-8.6, 0), (-4.9, 2.7), (-2.3, 0), (2.6, 2.6)): a.add(ac_unit(), None, at=(x, y, 6.52))
    for x, cc in ((-9.3, 0xd8d2c4), (-5.6, 0xb8b0a0), (-3.95, 0xd8d2c4), (-1.0, 0xa8b0a8), (3.2, 0xd8d2c4)): a.add(pipe(5.2, cc), None, at=(x, 0, 6.42))
    a.place(crate(0x5a9ad0, 2), -7.75, 0, 6.65, 4); a.place(crate(0xf2c230, 1), -.2, 0, 6.65, -6); a.place(boxes_pile(), -3.5, 0, 6.72, 0, sc=.85); a.add(win_unit(.9, .7, True), None, at=(-8.4, 1.8, 6.36)); a.add(win_unit(1.1, .9, True), None, at=(-1.0, 1.75, 6.36)); [a.add(win_unit(1.1, 1.0), None, at=(x, 4.2, 6.36)) for x in (-8.2, -6, -2.2, .6)]
    [a.add(decal(n, w), None, at=(x, y, 6.362)) for n, w, x, y in (('po_sheep', .45, -7.5, 1.5), ('po_sleep', .45, .35, 1.5))]
    a.light(-1.2, 3.2, 7.5, 0xffc080, 20, .1)

def critter_statue(): return critter('bear', 0xb08a5a, 0x6a4a30, belly=0xe8d4b0)

def konbini(a):
    x0, x1, z0, z1, H = -9.0, 1.0, -18.4, -10.1, 2.95; cx = -4
    a.b(10, .24, 8.4, 'terrazzo', 0xf4f2ec, cx, -.2, -14.25); a.add(wall(10, H + .9, .14), 'stucco', 0xf0f0ea, (x0, 0, z0)); [a.add(wall(8.3, H + .9, .14), 'stucco', 0xf0f0ea, (x, 0, z1), ry=90) for x in (x0, x1)]; a.b(10.14, .1, 8.4, 'plain', 0xffffff, cx, H, -14.25, col=False); a.b(10.3, .12, 8.6, 'concrete', 0xb8bcbc, cx, H + .9, -14.25, col=False)
    # 正面：玻璃 + 自动门（x −2…−.2）
    a.b(10.2, .95, .2, 'plain', 0xffffff, cx, H, z1 + .06, r=.01, col=False); a.add(decal('sg_konbini', 5.76, .95, 2.6), None, at=(-4.2, H + .475, z1 + .172)); [a.b(2.0, .13, .012, 'emit', c, x, H + y, z1 + .16, em=1.6, col=False) for x in (-8.05, -.1) for c, y in ((0x1f8a5a, .7), (0xf0803a, .45), (0x1f6fc8, .12))]
    for xa, xb in ((-8.93, -2.1), (-.1, .93)): a.b(xb - xa, .3, .12, 'plain', 0x8a9494, (xa + xb) / 2, .04, z1); n = max(1, int((xb - xa) / 1.4)); [a.b(.05, H, .1, 'metal', STEEL, xa + (xb - xa) / n * i, 0, z1, col=False) for i in range(n + 1)]; a.add(quad(xb - xa, H - .3), 'glass', 0xf0f8ff, ((xa + xb) / 2, .3 + (H - .3) / 2, z1), col=False); a.block(xb - xa, 2.5, .1, (xa + xb) / 2, 0, z1)
    a.b(2.0, .12, .16, 'metal', STEEL, -1.1, 2.3, z1, col=False); a.add(quad(1.9, .5), 'glass', 0xf0f8ff, (-1.1, 2.68, z1), col=False)
    for i in (0, 1): d = G(); d.add(quad(.92, 2.2), 'glass', 0xf0f8ff, (0, 1.14, 0), col=False); [d.b(.05, 2.24, .04, 'metal', STEEL, s * .46, .02, 0, col=False) for s in (-1, 1)]; d.b(.96, .06, .04, 'metal', STEEL, 0, .02, 0, col=False); d.b(.96, .06, .04, 'metal', STEEL, 0, 2.2, 0, col=False); d.add(decal('paw', .18), None, at=(0, 1.3, .004)); a.dyn(f'kdoor{i}', d, (-1.57 + i * .94, .04, z1 + .02), sd=[-1, 1][i])
    a.b(1.9, .012, .9, 'plush', 0x3a6a5a, -1.1, .04, -10.8, col=False)
    # 灯板
    [a.b(1.5, .02, .3, 'emit', 0xf4f8ff, x, H - .02, z, em=6, col=False) for x in (-7.4, -5, -2.6, -.4) for z in (-11.6, -14.2, -16.8)]; [a.rectlight(x, H - .06, z, 1.5, .5, 0xf6f8ff, 58) for x in (-7, -4, -1) for z in (-12.2, -15.8)]
    # 杂志架（靠窗）
    q = G(); shelf_goods(q, 5.6, 1.1, 0, ('mag', 'mag'), 3, d=.4, base=.2); a.add(q, None, at=(-5.6, .04, -10.62), ry=180); a.block(5.6, 1.1, .4, -5.6, 0, -10.62)
    # 两排货架
    for z in (-13.0, -15.2):
        for ry, dz in ((0, .17), (180, -.17)): q = G(); shelf_goods(q, 4.6, 1.42, 0, ('bag', 'box', 'bag', 'can'), 4, d=.34); a.add(q, None, at=(-5.6, .04, z + dz), ry=ry)
        a.block(4.6, 1.5, .7, -5.6, 0, z); [a.b(.05, 1.5, .72, 'plain', 0xf0803a, -5.6 + s * 2.33, .04, z, col=False) for s in (-1, 1)]; a.add(decal('po_cake' if z < -14 else 'po_panda', .5), None, at=(-5.6 + 2.36, .95, z), ry=90)
    # 冷柜（北墙）
    for i in range(5):
        x = -8.1 + i * 1.32; q = G(); shelf_goods(q, 1.24, 1.95, 0, ('can',), 5, d=.4, base=.18); a.add(q, None, at=(x, .04, -18.05)); a.b(1.26, .05, .05, 'emit', 0xffffff, x, 2.04, -17.82, em=6, col=False); a.b(1.32, .35, .5, 'plain', 0x2f6fc8, x, 2.1, -18.0, col=False); a.add(quad(1.22, 1.85), 'glass', 0xf0f8ff, (x, 1.08, -17.78), col=False); [a.b(.05, 2.05, .06, 'metal', STEEL, x + s * .64, .04, -17.8, col=False) for s in (-1, 1)]; a.add(tube([(x + .5, .8, -17.74), (x + .5, 1.4, -17.74)], .014, 6), 'metal', STEEL, col=False)
    a.block(6.7, 2.4, .7, -5.45, 0, -18.05); a.light(-5.5, 1.6, -17.4, 0xeaf4ff, 40, .5)
    # 面包架（西墙）、冰柜（中间北侧）
    q = G(); shelf_goods(q, 2.6, 1.4, 0, ('bread',), 4, d=.36, c=0xe0b880); a.add(q, None, at=(-8.72, .04, -14.2), ry=90); a.block(.4, 1.4, 2.6, -8.72, 0, -14.2)
    a.b(1.7, .85, .8, 'plain', 0xffffff, -1.75, .04, -17.6, r=.04, s=2, a=.6); a.b(1.72, .3, .82, 'plain', 0x4ab0e8, -1.75, .3, -17.6, col=False); a.add(quad(1.55, .68), 'glass', 0xe0f4ff, (-1.75, .9, -17.6), rx=-90, col=False); [a.b(.13, .09, .2, 'paper', pal2(i), -2.4 + (i % 7) * .22, .78, -17.75 + (i // 7) * .3, r=.02, col=False) for i in range(14)]
    # 收银台（东侧）
    a.b(.75, .95, 4.4, 'plain', 0xf8f4ea, -.75 + .1, .04, -14.3, r=.02); a.b(.8, .05, 4.5, 'wood', 0xe8c090, -.65, .97, -14.3, r=.01); a.b(.02, .5, 4.2, 'plain', 0x1f8a5a, -1.04, .3, -14.3, col=False); a.b(.02, .1, 4.2, 'plain', 0xf0803a, -1.045, .2, -14.3, col=False)
    for z in (-13.3, -15.2): a.b(.3, .06, .3, 'plain', 0x2a2a30, -.55, 1.02, z, r=.01, col=False); q = monitor(.34, 'scr_ticket', 1.2); a.add(q, None, at=(-.6, 1.06, z), ry=-90, col=False); a.b(.2, .004, .14, 'plain', 0x3a78e0, -.88, 1.022, z + .4, col=False)
    od = G(); od.b(.42, .16, .62, 'metal', STEEL, 0, 0, 0, r=.02, col=False); od.b(.36, .01, .56, 'water', 0xe0b060, 0, .15, 0, col=False); [od.add(pick([cyl(.045, .05, 12), sphere(.045, 12, 8), box(.08, .05, .08, .01)]), 'plain', pick([0xf8efd8, 0xf0d8a0, 0xd8a868]), (rnd(-.14, .14), .15, rnd(-.23, .23)), a=.5, col=False) for _ in range(12)]; a.add(od, None, at=(-.68, 1.02, -12.5)); q = G(); q.b(.4, .5, .6, 'plain', 0xf0803a, 0, 0, 0, r=.02, col=False); q.b(.02, .36, .5, 'emit', 0xffd8a0, -.2, .08, 0, em=2.5, col=False); [q.add(sphere(.05, 12, 8, .8), 'plain', 0xc8803a, (-.23, .14 + j * .16, -.18 + i * .12), col=False) for i in range(4) for j in range(2)]; a.add(q, None, at=(-.68, 1.02, -16.1))
    q = G(); shelf_goods(q, 3.6, 2.2, 0, ('box', 'can', 'box', 'bag'), 5, d=.3); a.add(q, None, at=(.78, .04, -14.4), ry=-90); a.b(.6, 1.5, .6, 'plain', 0x2f6fc8, .5, .04, -10.75, r=.03); a.add(decal('scr_ticket', .4, glow=1.6), None, at=(.19, 1.15, -10.75), ry=-90); a.dyn('clerk', mascot(28, 1.2, up=0.66), (.05, .04, -14.0), -90, npc=2)
    # 店外
    a.add(bins(), None, at=(-3.2, .04, -9.78)); [a.place(nobori(i), -8.6 + i * 1.5, .04, -9.65) for i in range(3)]; a.light(-4, 2.7, -9.2, 0xf0f6ff, 60, .5); a.light(-1, 2.6, -9.3, 0xf0f6ff, 26, .3)

def north_block(a):
    a.add(shop(4.4, 5.6, 5.5, 0xf4dcb8, 'stucco', 3.9, 0, 0x7a2a20, counter_items('ramen'), -1.3, fascia=[('sg_bowl', -.65), ('nm_ramen', .2)], fc=0xb8322a, roof=1.3, rc=0x4a4a58, up=1, light=0xffc070, em=1.2), None, at=(-16.2, 0, -10.05)); a.add(noren('noren_wave', 1.2), None, at=(-17.5, 2.14, -9.95)); [a.add(lantern('lantern_r', .17, .36, 5), None, at=(x, 2.6, -9.75)) for x in (-15.9, -15.2, -14.5)]; a.light(-16, 2.2, -9.4, 0xff9a50, 40, .2)
    a.add(shop(4.6, 5.6, 5.5, 0xbcd8e4, 'tile', 4.1, 0, 0xf4f0e8, counter_items('barber'), 1.4, fascia=[('sg_scissor', -.95), ('nm_barber', .1)], fc=0xf4f0e8, up=2, em=1.1, light=0xffffff), None, at=(-11.55, 0, -10.05)); a.dyn('barber', G().add(cyl(.09, .62, 18), 'plain', 0xffffff), (-9.35, 1.5, -9.9), visible=False); bp = G(); r = rect('barber'); q = lathe([(.1, 0), (.1, .62)], 18, col=False); q.T = np.stack([np.tile(np.linspace(r[0], r[2], 19), 2), np.repeat([r[3], r[1]], 19)], 1); q.uvfix = True; bp.add(q, 'decal_e', em=2.2, col=False); [bp.add(cyl(.12, .06, 18), 'metal', STEEL, (0, y, 0), col=False) for y in (-.06, .62)]; a.add(bp, None, at=(-9.42, 1.5, -9.85))
    # 便利店右边的死巷
    a.add(wallrun(2.2, 2.4, 0xb8b0a4, 'concrete'), None, at=(2.0, 0, -18.9)); a.place(crate(0x5ab06a, 3), 1.45, 0, -13.6); a.place(crate(0xf2c230, 1), 1.5, 0, -14.2, 12); a.add(ac_unit(), None, at=(1.25, 0, -11.6), ry=90); a.add(ac_unit(), None, at=(1.25, 0, -12.6), ry=90); a.add(pipe(3.6), None, at=(1.12, 0, -15.4)); a.add(pipe(6.0, 0xb8b0a0), None, at=(2.95, 0, -13)); a.place(boxes_pile(), 2.5, 0, -18.2, -4); a.add(cyl(.09, .12, 12, .13), 'emit', 0xffd294, (2.9, 2.6, -16), em=7, col=False); a.light(2.4, 2.4, -16, 0xffc080, 26, .1); a.place(planter(.8, 0x5a7a6a, False), 1.42, 0, -17, 90)
    # 药妆 + 玩具店
    a.add(shop(7.2, 7, 8.1, 0xf0c4c0, 'stucco', 6.4, 0, 0xffffff, counter_items('toys'), 2.5, fascia=[('sg_cross', -2.7), ('nm_drug', -1.7), ('sg_panda', .5), ('nm_toys', 1.5)], fc=0xff6a8a, awn='awning_blue', up=3, balc=True, light=0xfff4e8, em=1.3), None, at=(6.65, 0, -10.05)); a.add(sign_box('sg_cross', .55, em=2.6), None, at=(3.35, 3.7, -9.55), ry=90); a.add(sign_box('sg_panda', .55, em=2.4), None, at=(3.35, 4.45, -9.55), ry=90); [a.place(gacha_machine(c), 4.4 + i * .5, .04, -9.7) for i, c in enumerate((0xe8483a, 0xffc83a, 0x3f8cf0))]
    # 地铁口
    a.add(metro(), None, at=(14.3, 0, -11.4)); a.light(14.3, 1.9, -12.6, 0xf0f6ff, 40, .3); [a.light(14.3, -MD + 1.7, -11.4 - ML - z, 0xeef6ff, 46, .3) for z in (.3, 2.0)]; a.light(14.3, -.5, -13.4, 0xeef6ff, 26, .3); a.place(sign_box('sg_train', .7, em=2.6, c=0x1560c8), 11.4, 3.0, -10.6); a.add(tube([(11.4, 0, -10.6), (11.4, 2.7, -10.6)], .05, 9), 'metal', 0x3a78c8)
    a.add(wall(7.2, 8.4, .2), 'brick', 0xf0e0d8, (10.7, 0, -15.6)); a.b(7.4, .4, .5, 'concrete', CONC, 14.3, 8.4, -15.6, col=False); mur = decal('bigscreen', 5.4, 2.7, 1.8); a.b(5.7, 3.0, .16, 'plain', INK, 14.3, 4.15, -15.45, r=.02, col=False); a.add(mur, None, at=(14.3, 5.65, -15.36)); a.light(14.3, 5.6, -14.4, 0xc080ff, 40, .8); a.place(bicycle(0xe85a6a), 17.2, .004, -12.0, 78); a.place(bicycle(0xf0c040), 17.2, .004, -12.8, 84); a.place(bicycle(0x5ac0a0), 17.2, .004, -13.6, 80); a.place(bench(1.4), 11.35, .004, -13.6, 90)
    a.add(shop(3.6, 5.6, 8.0, 0xe4e0f0, 'stucco', 3.1, 0, 0x3a3448, counter_items('pharm'), 1.0, fascia=[('sg_cross', -.9), ('nm_drug', .1)], fc=0x1f9a5a, up=1, balc=True, light=0xffffff, em=1.2), None, at=(20.0 - .2, 0, -10.05))
    # 去河堤：台阶上土坡
    [a.b(2.6, .2 * (k + 1), .36, 'stonewall', 0xd4ccbc, 23.2, 0, -10.6 - k * .34) for k in range(10)]; a.b(9, 1.86, 12, 'stonewall', 0xc4bcac, 25.4, 0, -20, skip='y-'); a.b(9.12, .16, 12.12, 'grass', 0x86c050, 25.4, 1.84, -20, r=.03); [a.b(.24, 1.0 + k * .2, .36, 'concrete', CONC, 23.2 + s * 1.42, 0, -10.6 - k * .34) for k in range(10) for s in (-1, 1)]; [a.add(tube([(23.2 + s * 1.42, 1.38, -10.5), (23.2 + s * 1.42, 3.2, -13.66)], .025, 7), 'metal', 0x5a8a7a, col=False) for s in (-1, 1)]; [a.add(tube([(23.2 + s * 1.42, .98 + k * .2, -10.6 - k * .34), (23.2 + s * 1.42, 1.44 + k * .2, -10.6 - k * .34)], .018, 6), 'metal', 0x5a8a7a, col=False) for s in (-1, 1) for k in (0, 3, 6, 9)]; a.place(tree(4.4, 1.6, 0xffc8d8, n=230, size=.5), 26.6, 2, -15.6); a.block(3, 4, .2, 23.2, 1.2, -13.6); a.b(2.6, .02, 2, 'paver', 0xe0d4c0, 23.2, 2.0, -15, col=False)

def gacha_machine(c): g = G(); g.b(.42, .5, .4, 'plain', c, 0, 0, 0, r=.02, a=.6); g.b(.4, .52, .38, 'plain', 0xffffff, 0, .5, 0, r=.02, a=.6); g.b(.42, .12, .4, 'plain', c, 0, 1.02, 0, r=.03, a=.6); [g.add(sphere(.045, 10, 7), 'plain', pal2(i * 3 + c), (-.13 + (i % 4) * .088, .58 + (i // 4) * .085, .165), a=.3, col=False) for i in range(16)]; g.add(quad(.34, .4), 'glass', 0xffffff, (0, .76, .215), col=False); g.add(cyl(.05, .03, 14), 'metal', STEEL, (0, .3, .2), rx=90, col=False); g.b(.12, .1, .01, 'plain', 0x1a1a20, 0, .08, .203, col=False); return g

def shrine(a):
    Y = YS; a.b(18.5, .2, 16, 'dirt', 0xd8ccb8, -21.6, Y - .2, -22.4); a.b(2.6, .02, 9.4, 'paver', 0xf0e8d8, -22.2, Y, -18.9, col=False)
    for x0, x1 in ((-30.8, -24.0), (-20.4, -12.4)): a.b(x1 - x0, Y, .4, 'stonewall', 0xb8b0a0, (x0 + x1) / 2, 0, -14.6); a.add(fence(x1 - x0, 1.0, 0xe0442c, int((x1 - x0) / .3)), None, at=((x0 + x1) / 2, Y, -14.7))
    # 长石阶：16 级，两侧垂带石和杜鹃花坡
    [a.b(3.8, .2 * (k + 1), .32, 'stonewall', 0xdcd4c4, -22.2, 0, -10.0 - k * .3) for k in range(16)]; [a.b(.4, .34 + k * .2, .32, 'stonewall', 0xc4bcac, -22.2 + s * 2.1, 0, -10.0 - k * .3) for k in range(16) for s in (-1, 1)]; [a.add(tube([(-22.2 + s * .0, 1.0, -9.9), (-22.2, 4.1, -14.6)], .028, 8), 'metal', 0x3a4a44, col=False) for s in (0,)]; [a.add(tube([(-22.2, .2 * k, -10.0 - k * .3), (-22.2, .2 * k + 1.0, -10.0 - k * .3)], .016, 6), 'metal', 0x3a4a44, col=False) for k in range(1, 16, 3)]
    for s_, x0, w_ in ((-1, -27.3, 5.8), (1, -18.4, 3.0)):
        for j, (zz, h_) in enumerate(((-11.0, .8), (-12.3, 1.6), (-13.6, 2.4))): a.b(w_, h_, 1.35, 'stonewall', vary(0xb8b0a0, .05), x0, 0, zz, r=.03); q = int(w_ / 1.0); [a.place(hedge(1.05, .5, .8, pick([0x5a9a48, 0x68a850, 0xe0608a, 0xf08ab0])), x0 - w_ / 2 + (i + .5) * w_ / q, h_, zz, 0) for i in range(q)]
    a.place(torii(3.8, 4.2), -22.2, 0, -9.35); a.place(torii(4.6, 5.0, rope=True), -22.2, Y, -15.6); [a.place(stone_lantern(), -22.2 + s * 2.3, Y, z) for s in (-1, 1) for z in (-17.6, -20.0, -22.4)]; [a.light(-22.2 + s * 2.3, Y + 1.2, z, 0xffb060, 18, .12, halo=.4) for s in (-1, 1) for z in (-17.6, -20.0, -22.4)]
    a.place(shrine_hall(), -22.2, Y, -27.5); [a.place(komainu_on(s > 0), -22.2 + s * 1.75, Y, -23.3, -s * 14) for s in (-1, 1)]; rp = G(); rp.add(tube([(0, 0, 0), (0, -1.5, 0)], .03, 8), 'fabric', 0xe8483a, col=False); rp.add(sphere(.15, 18, 12), 'metal', GOLD, (0, .02, 0), col=False); a.dyn('rope', rp, (-22.2, Y + 2.74, -24.62)); a.light(-22.2, Y + 2.5, -24.3, 0xffc080, 50, .2); [a.light(-22.2 + s * 1.7, Y + 2.3, -28.3, 0xffb868, 64, .14, halo=.3) for s in (-1, 1)]; a.light(-22.2, Y + 2.7, -26.9, 0xffe4bc, 120, .4)
    touhou(a, Y); a.place(temizu(), -27.2, Y, -18.6, 90); a.add(tree_big(), None, at=(-28.4, Y, -22.4)); ema_tree(a, -28.4, Y, -22.4)
    # 御神签摊 + 绘马架
    s = G(); s.b(2.2, .95, .8, 'wood', 0xb5603c, 0, 0, 0, r=.01); s.b(2.3, .05, .95, 'wood', 0xf0d4a0, 0, .95, 0, r=.01); [s.b(.09, 2.3, .09, 'wood', 0xb5603c, x, 0, z, col=False) for x in (-1.1, 1.1) for z in (-1.42, .4)]; s.add(roof_gable(2.6, 2.3, .7, 0x3f7a70, .25, 0xe8c890, 'wood'), None, at=(0, 2.3, -.5)); s.b(2.2, 2.3, .06, 'wood', 0xe8c890, 0, 0, -1.46); [s.b(.05, 2.3, .98, 'wood', 0xe8c890, x_, 0, -.94, col=False) for x_ in (-1.09, 1.09)]; [s.b(.16, .02, .1, 'paper', pick([0xffffff, 0xffc0d0, 0xc0e0ff, 0xffe8a0]), -.1 + i % 4 * .24, .98, -.05 + i // 4 * .16, col=False) for i in range(8)]; q = G(); q.b(1.0, .02, .34, 'wood', 0xc89058, 0, 0, 0, r=.004, col=False); [q.add(omamori([0xd8402f, 0xf4f0e6, 0x3f6ab8, 0xe8a0b4, 0x5a9a6a, 0x7a4a9a][i % 6]), None, at=(-.38 + i % 6 * .152, .02, -.1 + i // 6 * .17), rx=-62) for i in range(12)]; s.add(q, None, at=(.45, 1.1, -.12), rx=24, col=False); s.b(.9, .1, .03, 'wood', 0xb5603c, .45, 1.0, -.24, col=False); s.b(1.56, .32, .05, 'wood', 0x5a3420, 0, 1.96, .43, r=.008, col=False); s.add(decal('sh_shop', 1.46), None, at=(0, 2.12, .457)); a.add(s, None, at=(-16.4, Y, -17.8), ry=-90); ru = G(); [ru.b(.07, 1.55, .07, 'wood', 0x8a5a34, x, 0, 0, r=.006) for x in (-.34, .34)]; ru.add(roof_gable(.95, .3, .12, 0x3f7a70, .08, 0x8a5a34, 'wood'), None, at=(0, 1.55, 0)); ru.b(.66, .75, .03, 'wood', 0xe8c890, 0, .72, 0, col=False); ru.add(decal('sh_rule', .62), None, at=(0, 1.095, .016)); a.add(ru, None, at=(-19.35, Y, -23.5), ry=-12); om = G(); om.add(cyl(.085, .27, 6), 'wood', 0xd8483a, (0, 0, 0), col=False); om.add(cyl(.087, .02, 6), 'metal', GOLD, (0, .25, 0), col=False); om.add(decal('sg_star', .09), None, at=(0, .14, .076)); a.dyn('omi', om, (-16.5, Y + 1.0, -17.2), -90); a.dyn('omiStick', G().b(.014, .24, .014, 'wood', 0xf0d8a8, 0, 0, 0, col=False), (-16.5, Y + 1.02, -17.2), visible=False); a.dyn('miko', mascot(24, 1.2, up=0.66), (-15.46, Y, -17.8), -90, npc=2); a.light(-16.6, Y + 2.1, -17.8, 0xffc080, 30, .15)
    e = G(); [e.b(.1, 1.9, .1, 'wood', 0xb5603c, x, 0, 0, r=.01) for x in (-1.5, 1.5)]; [e.b(3.1, .05, .06, 'wood', 0xd8a070, 0, y, .02, col=False) for y in (.72, 1.12, 1.52)]; e.add(roof_gable(3.4, .7, .3, 0x3f7a70, .12, 0xb5603c, 'wood'), None, at=(0, 1.9, 0)); a.add(e, None, at=(-15.4, Y, -22.4), ry=-90)
    # 架上的绘马：一块一块挂在横杆前面，左右留缝、不歪进木头里
    for i in range(21): i % 5 != 3 and a.add(ema_board(f'ema{[0, 3, 1, 2, 0, 3, 2][i % 7]}', .92), None, at=(-15.4 - .064, Y + [1.545, 1.145, .745][i // 7], -22.4 - 1.17 + (i % 7) * .39), ry=-90)
    for x, z, h, r, c in ((-29.6, -16.6, 5.2, 1.9, 0xff9ab8), (-14.2, -16.4, 4.8, 1.8, 0xffa6c0), (-13.7, -20.4, 4.4, 1.6, 0xff9ab8), (-14.4, -27.6, 5.6, 2.0, 0xffaac4), (-17.0, -30.8, 6.6, 2.1, 0x5a9a44), (-21.0, -32.2, 7.4, 2.3, 0x64a048), (-25.4, -32.0, 7.0, 2.2, 0x5a9a44), (-29.4, -30.6, 6.6, 2.1, 0x6aa84c), (-29.8, -26.6, 5.0, 1.8, 0xff9ab8), (-12.6, -31.0, 6.4, 2.0, 0x64a048), (-32.2, -20.4, 6.4, 2.0, 0x5a9a44), (-32.4, -25.0, 6.8, 2.1, 0x64a048)): a.place(tree(h, r, c, n=230, size=.6), x, Y, z)
    a.add(fence(15.8, 1.2, 0xd8d0c0, 40), None, at=(-30.8, Y, -22.4), ry=90); a.add(fence(15.8, 1.2, 0xd8d0c0, 40), None, at=(-12.5, Y, -22.4), ry=90); a.add(fence(18.4, 1.2, 0xd8d0c0, 46), None, at=(-21.6, Y, -30.2)); a.place(bench(1.5), -25.5, Y, -20.3, 90); a.b(.5, .4, .5, 'rock', 0xc0b8a8, -18.9, Y, -25.2, r=.1, s=2)
def yinyang(r=.2):
    """阴阳玉：把球面按两仪的分界拆成红白两半"""
    g = G(); q = sphere(r, 72, 48); c = q.P[q.F].mean(1) / r; x, y = c[:, 0], c[:, 1]
    up = np.hypot(x, y - .5); dn = np.hypot(x, y + .5); red = np.where(up < .5, False, np.where(dn < .5, True, x > 0)); red = np.where(c[:, 2] < 0, red, red); red = np.where(up < .15, True, np.where(dn < .15, False, red))
    for m, col in ((red, 0xe0342c), (~red, 0xfffaf2)): g.add(Geo(q.P, q.N, q.T, q.L, q.K, q.F[m]), 'plain', col, a=.35, col=False)
    return g
def broom(): g = G(); g.add(tube([(0, .42, 0), (0, 1.5, 0)], .014, 8), 'wood', 0xb8834e, col=False); g.add(lathe([(.03, .5), (.055, .42), (.13, .02), (.1, 0), (0, 0)], 18), 'wood', 0xd8a85a, col=False, uvs=3); [g.add(torus(q, .008, 18, 5), 'fabric', RED, (0, y, 0), col=False) for q, y in ((.05, .43), (.07, .34))]; return g
def witch_hat(): g = G(); g.add(lathe([(0, .0), (.24, 0), (.25, .012), (.12, .03), (.105, .06), (.06, .2), (.02, .3), (0, .31)], 26), 'fabric', 0x22202c, col=False); g.add(torus(.112, .014, 26, 7), 'fabric', 0xfffaf4, (0, .045, 0), sc=(1, 1.5, 1), col=False); [g.add(sphere(.035, 10, 7), 'fabric', 0xfffaf4, (.1 * 0 + k * .035, .055, .118), sc=(1.1, .7, .4), col=False) for k in (-1, 1)]; return g
def mushroom(r=.06, c=0xe0483a): g = G(); g.add(cyl(r * .32, r * 1.1, 10, r * .24), 'plain', 0xfff4e0, col=False); g.add(sphere(r, 16, 9, .7), 'plain', c, (0, r * 1.15, 0), a=.5, col=False); [g.add(sphere(r * .16, 7, 5), 'plain', 0xffffff, (math.cos(t) * r * .68, r * 1.62, math.sin(t) * r * .68), col=False) for t in (0, 1.4, 2.7, 4.1, 5.2)]; g.add(sphere(r * .18, 7, 5), 'plain', 0xffffff, (0, r * 1.86, 0), col=False); return g
def gourd(): g = G(); g.add(lathe([(0, 0), (.07, .01), (.09, .07), (.06, .13), (.04, .15), (.055, .19), (.045, .235), (.015, .255), (.012, .28), (0, .28)], 20), 'plain', 0x9a5fd0, a=.5, col=False); g.add(torus(.042, .007, 18, 5), 'fabric', RED, (0, .152, 0), col=False); return g
def ice_nine():
    """一大块冰，里面冻着一只青蛙，正面刻着 ⑨"""
    g = G(); g.b(.62, .66, .5, 'plain', 0xa8e4ff, 0, 0, 0, r=.06, s=2, a=.12); [g.b(rnd(.1, .2), rnd(.12, .3), rnd(.1, .18), 'plain', 0xc4eeff, x, 0, z, r=.03, ry=rnd(0, 60), a=.12, col=False) for x, z in ((-.36, .1), (.38, .12), (.3, -.22), (-.3, -.2))]
    g.add(torus(.17, .014, 40, 7), 'emit', 0xf4fdff, (0, .36, .256), rx=90, em=1.6, col=False); t = np.linspace(-.2, 2 * math.pi - .2, 22); g.add(tube([(math.cos(a) * .058, .4 + math.sin(a) * .058, .258) for a in t] , .013, 7), 'emit', 0xf4fdff, em=1.6, col=False); g.add(tube(bez((.058, .4, .258), (.06, .33, .258), (.03, .28, .258), (-.03, .272, .258), n=8), .013, 7), 'emit', 0xf4fdff, em=1.6, col=False)
    f = G(); f.add(sphere(.1, 16, 10, .75), 'plain', 0x5ac05a, (0, .07, 0), col=False); [f.add(sphere(.034, 10, 7), 'plain', 0x5ac05a, (s_ * .05, .145, .05), col=False) for s_ in (-1, 1)]; [f.add(sphere(.02, 8, 6), 'plain', INK, (s_ * .052, .15, .076), col=False) for s_ in (-1, 1)]; [f.add(sphere(.045, 10, 7, .6), 'plain', 0x4aae4c, (s_ * .1, .03, .03), col=False) for s_ in (-1, 1)]; g.add(f, None, at=(0, .655, .0)); return g
def gap():
    """隙间：紫黑色的一道口子，两头系着红蝴蝶结，里面有好多眼睛"""
    g = G(); t = np.linspace(-1, 1, 25); W_ = .62; up = [(x * W_, (1 - x * x) * .2) for x in t]; lo = [(x * W_, -(1 - x * x) * .2) for x in t[::-1][1:-1]]
    g.add(prism(lo + up, .012, col=False), 'plain', 0x180a24, (0, 0, -.008), a=.9); g.add(tube([(x, y, .004) for x, y in up], .014, 6), 'emit', 0x9a4ae0, em=2.2, col=False); g.add(tube([(x, y, .004) for x, y in [(-W_, 0)] + lo[::-1] + [(W_, 0)]], .014, 6), 'emit', 0x9a4ae0, em=2.2, col=False)
    for x, y, r_ in ((-.3, .03, .05), (-.12, -.07, .042), (0, .06, .062), (.16, -.04, .05), (.33, .02, .04), (-.18, .1, .03), (.2, .09, .032), (.05, -.11, .03)): e = G(); e.add(sphere(r_, 16, 9, .55), 'plain', 0xfff4f4, sc=(1, 1, .25), a=.3, col=False); e.add(sphere(r_ * .42, 12, 8), 'emit', 0xd02a4a, (0, 0, r_ * .2), sc=(1, 1, .3), em=1.6, col=False); e.add(sphere(r_ * .16, 8, 6), 'plain', INK, (0, 0, r_ * .32), sc=(1, 1, .3), col=False); g.add(e, None, at=(x, y, .012))
    for s_ in (-1, 1): b = G(); [b.add(sphere(.075, 12, 8), 'fabric', 0xe0243c, (k * .07, .015 * 0, 0), rz=k * 24, sc=(1.1, .72, .3), col=False) for k in (-1, 1)]; b.add(sphere(.028, 10, 7), 'fabric', 0xb01a30, (0, 0, .02), col=False); [b.b(.045, .16, .01, 'fabric', 0xe0243c, k * .035, -.17, 0, rz=k * 14, col=False) for k in (-1, 1)]; g.add(b, None, at=(s_ * (W_ + .02), 0, .02))
    return g
def potted_bloom(g, k, z):
    """花店里的一朵花：茎从盆里长出来，花开在茎的顶上"""
    c = pick([0xff6a8a, 0xffd040, 0xffffff, 0xc080f0, 0xff8a3a]); x = -1.6 + k * .42; h = .3 + (k % 2) * .15; dx = rnd(-.14, .14); y = h + .2 + rnd(0, .22); dz = rnd(-.1, .1)
    g.add(tube([(x + dx * .2, h * .84, z + dz * .2), (x + dx * .7, (h + y) / 2, z + dz * .7), (x + dx, y, z + dz)], .006, 4), 'plain', 0x4f9a48, col=False, tag='nolm'); g.add(sphere(.055, 8, 6, .8), 'plush', c, (x + dx, y, z + dz), col=False)
def touhou(a, Y):
    F = Y + .62; a.dyn('orb', yinyang(.19), (-24.75, Y + 2.05, -24.2)); 
    a.add(broom(), None, at=(-17.35, Y, -25.2), rz=15); a.add(witch_hat(), None, at=(-18.05, F, -26.1), ry=60); m = G(); [m.add(mushroom(r_, c), None, at=(x, 0, z), rz=rnd(-9, 9)) for x, z, r_, c in ((0, 0, .075, 0xe0483a), (.13, .06, .05, 0xf0a030), (-.1, .09, .045, 0x9a5fe0), (.05, .14, .036, 0xe0483a), (-.05, -.1, .05, 0x5a9ae0))]; b = G(); b.add(lathe([(0, 0), (.17, 0), (.21, .1), (.195, .1), (.16, .015), (0, .015)], 22), 'wood', 0xc89058, uvs=2, col=False); b.add(m, None, at=(0, .015, -.02)); a.add(b, None, at=(-18.06, F, -26.98)); a.add(gourd(), None, at=(-26.4, F, -27.3))
    [a.add(mushroom(r_, c), None, at=(-28.4 + dx, Y, -22.4 + dz)) for dx, dz, r_, c in ((.85, .5, .09, 0xe0483a), (1.02, .34, .06, 0xf0a030), (.74, .72, .05, 0xe0483a), (-.6, .8, .07, 0x9a5fe0))]
    a.add(ice_nine(), None, at=(-29.6, Y, -18.4), ry=62); a.light(-29.1, Y + .5, -18.1, 0xa0e0ff, 8, .1)
    a.dyn('gap', gap(), (-14.1, Y + 1.25, -29.2), -32)
def komainu_on(opened): g = G(); g.b(.84, .16, .96, 'rock', 0xb8b4a8, 0, 0, 0, r=.02); g.b(.7, .62, .82, 'rock', 0xc8c4b8, 0, .16, 0, r=.02); g.b(.8, .08, .92, 'rock', 0xd4d0c4, 0, .78, 0, r=.02); g.add(decal('sh_hono', .5), None, at=(0, .47, .412)); g.add(komainu(opened), None, at=(0, .86, .02), sc=1.1); return g
def tree_big():
    g = tree(7.5, 2.7, 0x5a9a46, 0x7a5a44, n=420, size=.75); g.add(lathe([(.66, 0), (.55, .22), (.49, .6), (.455, 1.1), (.4, 1.6), (.33, 2.1), (.29, 2.6)], 18), 'bark', 0x7a5a44, uvs=2.2, col=False); g.add(torus(.475, .06, 30, 9), 'fabric', 0xf0dc9a, (0, 1.2, 0), col=False); [g.add(prism([(-.05, 0), (.05, 0), (.05, -.12), (.09, -.12), (.09, -.26), (0, -.26), (0, -.14), (-.05, -.14)], .004, col=False), 'paper', 0xffffff, (math.cos(t) * .54, 1.14, math.sin(t) * .54), ry=90 - t / D2R, col=False) for t in np.arange(0, 6.2, 1.05)]; g.add(sphere(.13, 14, 9, 1.3), 'plain', 0x2a1c14, (.272, 1.72, .226), sc=(1, 1, .3), ry=50, col=False); return g

def ema_tree(a, x, y, z):
    """老树伸出来的六根低枝，每根挂四块绘马（24 个位置）：牌子顺着树枝排开、间隔比牌子宽，挂绳从枝条底下垂下来；树叶只长在枝梢，不碰牌子。正面朝走过来的方向"""
    hang = []; gx, gz = -26.6 - x, -22.0 - z
    for t, h in ((-80, 2.24), (-38, 2.34), (4, 2.2), (46, 2.36), (88, 2.22), (130, 2.3)):
        c, s = math.cos(t * D2R), math.sin(t * D2R); L = 2.05; P = np.array(bez((x + c * .3, y + h - .4, z + s * .3), (x + c * .7, y + h - .02, z + s * .7), (x + c * 1.35, y + h - .02, z + s * 1.35), (x + c * L, y + h + .22, z + s * L), n=18)); tp = np.linspace(1.3, .4, 19)
        a.add(tube(P, .055, 9, taper=tp), 'bark', 0x7a5a44, col=False); [a.add(sphere(.13, 10, 7, .8), 'plush', pick([0x5a9a46, 0x6aac50]), (x + c * (L + dx) - s * dz, y + h + .32 + dy, z + s * (L + dx) + c * dz), col=False) for dx, dy, dz in ((-.06, 0, 0), (.1, .05, .08), (.06, .1, -.1), (-.02, .13, .04))]; R_ = np.hypot(P[:, 0] - x, P[:, 2] - z)
        n = (-s, c); f = 1 if n[0] * gx + n[1] * gz > 0 else -1; ry = math.atan2(n[0] * f, n[1] * f) / D2R
        for j in range(4): r = .8 + j * .27; hang.append((x + c * r, float(np.interp(r, R_, P[:, 1]) - np.interp(r, R_, tp) * .055 - .1), z + s * r, ry))
    for k, (hx, hy, hz, ry) in enumerate(hang): q = G(); q.add(ema_board(f'ema{[0, 3, 2][k % 3]}', .667), None, at=(0, .1, 0)); a.dyn(f'ema{k}', q, (hx, hy, hz), ry, visible=False)

def park(a):
    a.b(16, .2, 17.4, 'dirt', 0xe4d4b4, 12, -.2, 5.4); a.b(4.6, .02, 3.6, 'sand', 0xf4e4c0, 17.6, 0, 9.6, col=False); [a.b(w, .12, d, 'concrete', CONC, x, 0, z, r=.02) for w, d, x, z in ((4.9, .16, 17.6, 7.75), (4.9, .16, 17.6, 11.45), (.16, 3.7, 15.2, 9.6), (.16, 3.7, 20.0, 9.6))]
    for w, d, x, z in ((3.6, 3, 7.0, .1), (3.4, 3.4, 18.0, -1.2), (2.2, 4.5, 6.2, 11.6)): a.b(w, .06, d, 'grass', 0x90d058, x, 0, z, r=.02, col=False); a.grass.append([x - w / 2, x + w / 2, z - d / 2, z + d / 2, .06])
    # 北边低篱笆（对主街，留门 x 11…14.6），东边对大路
    for x0, x1 in ((4.2, 11.0), (14.6, 20.0)): a.place(hedge(x1 - x0, .85, .55, 0x6ab04a), (x0 + x1) / 2, .02, -3.2)
    [a.b(.4, 1.2, .4, 'stonewall', 0xd8ccb8, x, 0, -3.2, r=.03) for x in (11.1, 14.5)]; [a.add(critter_head_panda(.6), None, at=(x, 1.36, -3.2), ry=180) for x in (11.1, 14.5)]
    a.place(hedge(12.8, 1.0, .6, 0x5a9a48), 20.4, 0, 7.4, 90); a.place(hedge(3.0, .85, .55, 0x6ab04a), 20.4, .0, -1.6, 90); a.add(fence(16.4, 1.5, 0x5a9a8a, 60), None, at=(12.2, 0, 14.1)); a.add(fence(4.8, 1.5, 0x5a9a8a, 18), None, at=(3.95, 0, 11.6), ry=90)
    a.place(swing_set(), 9.2, 0, 10.6); [a.dyn(n, swing_seat(c), (9.2 + x, 2.4, 10.6)) for n, x, c in (('seatL', -.65, 0xe8483a), ('seatR', .65, 0x3f8cf0))]; a.block(.1, .1, .1, 0, -9, 0); a.place(slide(), 17.4, 0, 3.6, -90); a.block(1.0, 2.4, .8, 17.8, 0, 3.6); a.block(2.2, .9, .7, 16.0, 0, 3.6); a.place(spring_panda(), 12.4, 0, 11.6, 150); a.place(spring_panda(0xffd8a0), 13.8, 0, 12.0, 190)
    # 沙子熊猫：三步堆一只。sp1 身子、sp2 脑袋、sp3 耳朵眼圈鼻子，三样叠在同一个地方
    q = [G(), G(), G()]; SD = 0xe8cf9c; DK = 0x8a6a42; q[0].add(sphere(.27, 22, 13, .82), 'sand', SD, (0, .15, 0), col=False); [q[0].add(sphere(.08, 14, 9), 'sand', SD, (k * .15, .06, .17), sc=(.9, .75, 1.1), col=False) for k in (-1, 1)]; q[1].add(sphere(.2, 22, 13, .9), 'sand', SD, (0, .47, .03), col=False)
    [(q[2].add(sphere(.066, 13, 9), 'sand', DK, (k * .145, .625, 0), col=False), q[2].add(sphere(.052, 13, 9), 'sand', DK, (k * .078, .485, .186), sc=(.85, 1.15, .5), rz=k * 22, col=False), q[2].add(sphere(.014, 8, 6), 'plain', 0xffffff, (k * .07, .495, .213), col=False)) for k in (-1, 1)]; q[2].add(sphere(.02, 9, 6), 'plain', INK, (0, .43, .226), sc=(1.3, .8, .7), col=False); [a.dyn(f'sp{i + 1}', q[i], (17.45, .02, 9.25), -127, visible=False) for i in range(3)]
    a.c(.1, .16, 'plain', 0xe8483a, 18.8, .02, 8.7, r2=.13, col=False); a.add(tube([(18.4, .06, 8.9), (18.7, .05, 9.0)], .014, 6), 'plain', 0x3f8cf0, col=False)
    # 公厕、长椅、饮水台、大树
    w = G(); w.b(3.2, 2.7, 2.6, 'smalltile', 0xbcdce0, 0, 0, 0, skip='y-'); w.b(3.7, .16, 3.2, 'concrete', 0xe8e4da, 0, 2.7, 0, r=.02, col=False); [w.b(.95, 2.1, .06, 'plain', c, x, 0, 1.29, r=.01, col=False) for x, c in ((-.75, 0x3f7fd0), (.75, 0xe85a7a))]; w.add(decal('sg_wc', .4, glow=1.4), None, at=(0, 2.35, 1.31)); a.add(w, None, at=(6.2, 0, 4.4), ry=90); a.light(8.1, 2.5, 4.4, 0xf0f6ff, 26, .2)
    a.place(bench(), 12.6, 0, .2, 0); a.place(bench(1.5, 0xc88a58), 14.6, 0, 13.3, 180); a.place(tree(5.6, 2.3, 0x7ec04e, n=360, size=.62), 15.0, 0, .2); a.place(tree(5.2, 1.9, 0xffc8d8, n=300, size=.55), 6.4, .0, 12.4); a.place(tree(4.8, 1.7, 0xf6b04a, n=250, size=.55), 18.9, 0, -.8); a.place(tree(4.6, 1.6, 0x86c456, n=240, size=.55), 19.2, 0, 13.0); f = G(); f.b(.4, .8, .4, 'stonewall', 0xd8d0c0, 0, 0, 0, r=.04); f.add(lathe([(0, .8), (.24, .8), (.27, .9), (.23, .9), (.2, .84), (0, .83)], 20, col=False), 'plain', 0xf4f4f0, a=.4, col=False); f.add(tube(bez((0, .85, -.12), (0, 1.1, -.12), (0, 1.08, .02), n=6), .014, 7), 'metal', STEEL, col=False); a.add(f, None, at=(10.2, 0, -1.6)); a.place(street_lamp(3.6), 11.2, 0, 3.6, 40); a.light(11.6, 3.2, 4.0, 0xffca88, 130, .12, halo=.7); a.place(street_lamp(3.6, em=11), 14.6, 0, 7.0, 200); a.light(14.4, 3.2, 6.5, 0xffca88, 130, .12, halo=.7)

def east(a):
    [a.add(guard(L), None, at=(24.35, .0, z), ry=90) for L, z in ((3.4, 12), (5.2, 5.4), (3.2, -1.6 - .8))]; [a.block(.2, 3, L, 24.6, 0, z) for L, z in ((36, 14.2), (3, -9.3))]; a.block(.2, 3, 6.4, 24.9, 0, -7); a.b(4.2, .2, 20, 'paver', 0xe8dccc, 22.4, -.2, 6.2); a.place(bus_stop(), 23.6, 0, 1.6, 90); a.place(bench(1.5, 0x4a90b8, 0x5a6a70), 22.0, 0, 3.2, 90); sh = G(); [sh.b(.08, 2.4, .08, 'metal', 0x5a8a8a, x, 0, z, r=.01) for x in (-1.3, 1.3) for z in (-.5,)]; sh.b(3.0, .08, 1.5, 'metal', 0x4a9a8a, 0, 2.4, 0, r=.02, col=False); sh.add(quad(2.6, 1.7), 'glass', 0xd8f0ff, (0, 1.3, -.52), col=False); sh.b(2.2, .03, .14, 'emit', 0xfff4e0, 0, 2.37, 0, em=5, col=False); a.add(sh, None, at=(21.95, 0, 3.2), ry=90); a.light(22.2, 2.2, 3.2, 0xfff0d8, 30, .3); a.add(decal('po_wink', .6), None, at=(21.44, 1.35, 2.6), ry=90); a.add(decal('linemap', .9), None, at=(21.44, 1.4, 3.7), ry=90)
    a.place(traffic_mirror(), 24.0, 0, -4.4, -150); bd = bus_group = G(); a.dyn('bus', bus(), (27.0, -.04, 60), 180); a.dyn('busDoor', bus_door(), (0, 0, 0), 0)
    for i, (z, w, h, c, r) in enumerate(((-30, 9, 9, 0xd8c8b8, None), (-20, 8, 6, 0xb8d0d8, 0x4a5a78), (-11, 8, 11, 0xf0d8c0, None), (-2, 7, 7, 0xe0b8a0, None), (6, 7, 6, 0xc8d8b8, 0x8a4a3a), (15, 9, 12, 0xd8d8e4, None), (25, 9, 7, 0xf0dcb0, 0x3a6a7a))): a.place(backdrop(w, 7, h, c, .6, r), 37.2, 0, z, -90)
    for i in range(4): a.place(tree(4.4, 1.5, 0x7ab84e, n=130, size=.62), 32.6, 0, -16 + i * 10)
    [a.place(street_lamp(5.2, 0x5a6a70), 32.0, 0, z, -90) for z in (-12, 4, 20)]

def furniture(a):
    lamps = [(-19.6, -4.35, 180), (-4.6 + .1, -9.4, 0), (4.2, -4.4, 180), (18.0, -9.5, 0), (-9.6 - .0, -4.4, 180)]
    for x, z, r in lamps: a.place(street_lamp(4.2), x, .04, z, r); s = -1 if r == 180 else 1; a.light(x, 3.75, z + s * .6, 0xffca88, 170, .12, halo=.8)
    for i, (x, z, r) in enumerate(((-13.2, 1.6, 90), (-10.25, 10.8, -90))): a.place(street_lamp(3.8), x, 0, z, r); a.light(x + (.6 if r == 90 else -.6), 3.35, z, 0xffca88, 130, .12, halo=.7)
    fl = street_lamp(3.8, 0x3a4a68, 0.02); a.place(fl, -13.25, 0, 11.6, 90); a.spot('flicker', -12.6, 0, 11.6); b = G(); b.add(sphere(.11, 16, 10), 'emit', 0xffe0a8, em=14, col=False); a.dyn('flickerBulb', b, (-12.65, 3.49, 11.6))
    P = [(-19.2, -9.75), (-10.0, -4.3 + .1), (3.75 + .2, -9.8), (20.2, -4.2), (-10.3, 6.0 + .2), (-10.3, 14.6), (4.2, 5.6)]; [a.place(utility_pole(8.4), x, 0, z, r) for (x, z), r in zip(P, (0, 180, 0, 180, 90, 90, 90))]
    W = lambda i, j, s=.6: [a.add(wire((P[i][0] + dx, 7.95 - dy, P[i][1]), (P[j][0] + dx, 7.95 - dy, P[j][1]), s), None) for dx, dy in ((-.4, 0), (.4, 0), (.0, .6))]
    for i, j in ((0, 1), (1, 2), (2, 3), (1, 4), (4, 5), (4, 6), (6, 3)): W(i, j)
    a.add(wire((P[3][0], 8, P[3][1]), (36, 9, -8), .8), None); a.add(wire((P[0][0], 8, P[0][1]), (-34, 8, -6), .8), None); a.add(wire((P[5][0], 8, P[5][1]), (-10.3, 8, 34), .8), None)
    a.place(planter(1.0, 0x7a8a9a), -19.4 - .8, .04, -9.65); a.place(planter(1.0), 9.6, .04, -9.65); a.place(crate(0xd84a3a, 1), -13.6 + .0, .04, -9.75, 8)
    a.add(traffic_mirror(), None, at=(-13.3, 0, -3.6), ry=30)
    # 小巷尽头：台阶 + 小祠 + 铁门
    [a.b(3.4, .18 * (k + 1), .34, 'stonewall', 0xd0c8b8, -11.75, 0, 14.9 + k * .32) for k in range(3)]; a.b(3.4, .72, 1.5, 'stonewall', 0xd0c8b8, -11.75, 0, 16.63); a.add(fence(3.4, 1.8, 0x3a5a50, 22), None, at=(-11.75, .72, 17.3)); a.place(stone_lantern(4), -13.0, .72, 16.75); a.place(plush_panda(1.0), -12.4, .72, 16.7, 170); a.block(3.6, 4, .2, -11.75, 0, 17.35)
    a.place(planter(1.0), -10.35, 0, 12.3, -90); a.place(bicycle(0x9ac860), -10.45, 0, 13.4, 92)
    # 快递箱（冲刺）
    pc = G(); pc.b(.42, .32, .34, 'paper', 0xd8a868, 0, 0, 0, r=.004); pc.add(decal('parcel', .36), None, at=(0, .17, .172)); a.dyn('parcel', pc, (-19.75, .04, -9.3), 20, visible=False); a.add(decal('parcel', .3), None, at=(-14.985, 1.5, 4.15), ry=90)
    # 南边和北边远处的背景
    for x, z, w, h, c, r in ((-28, 9, 8, 6.5, 0xd8c0b0, 0x4a5a78), (-26, 20, 9, 7, 0xe8dcc0, 0x8a4a3a), (-15, 22.5, 8, 6, 0xc0d0d8, 0x3a6a5a), (-5, 20.5, 9, 9, 0xe8c8b8, None), (5, 20.5, 9, 7, 0xf0e4c8, 0x4a5a78), (15, 20.5, 9, 10.5, 0xb8c8d8, None), (22, 23, 6, 7, 0xe8d0b0, 0x8a4a3a), (-6, -24, 9, 9.5, 0xd0c8d8, None), (5, -23.5, 9, 11, 0xe0c0a8, None), (16, -21, 9, 7, 0xc8d8c8, 0x5a4a48), (-33.5, -4, 7, 6, 0xe8c8a0, 0x3a5a7a), (-36, -14, 7, 7.5, 0xc8d0d8, None), (3.2 + .0, 17.6, 1, 1, 0xffffff, None)):
        if w > 1: a.place(backdrop(w, 7, h, c, .55, r), x, 0, z)
    for x, z, w, h, c in ((-40, -38, 10, 20, 0x9aa8c8), (-22, -46, 9, 16, 0xa8a8c8), (-4, -48, 12, 26, 0x98a4c8), (14, -44, 8, 18, 0xb0a8c4), (30, -46, 11, 23, 0x9ca8c8), (50, -28, 10, 21, 0xa4a8c8), (52, 2, 10, 17, 0xb0a8c0), (50, 26, 12, 24, 0x98a4c4), (24, 44, 11, 17, 0xa8a8c4), (0, 46, 12, 21, 0xa0a8c8), (-24, 42, 10, 15, 0xb0a8c0), (-46, 14, 9, 18, 0xa0a8c8)): a.place(backdrop(w, w * .8, h, c, .5), x, 0, z)

def npcs(a):
    """街上的居民：名字 npcK；walk=[[x,z]…] 会来回走"""
    L = [(4, -15.0, .04, -9.35, 0, None), (14, -15.0, .04, -4.66, 180, None), (3, -7.6, .04, -9.3, 20, None), (11, -2.15, .04, -5.45, 180, None), (18, 12.6, 0, 1.03, 180, None), (7, 16.6, .02, 10.3, 120, None), (9, 22.9, 0, 2.2, 90, None), (24, 12.4, .004, -10.6, 160, None), (17, -6.75, 0, 7.9, 180, None), (26, -9.0, 0, 7.4, 90, None),
        (25, 0, .02, 0, 0, [[-20, -8.0], [20, -8.0]]), (23, 0, .02, 0, 0, [[19, -7.1], [-18, -7.1]]), (15, 0, .0, 0, 0, [[-11.2, 10], [-11.2, -5.4], [2, -5.6], [-11.2, -5.4]]), (12, 0, 0, 0, 0, [[9, 2.2], [13, 6], [10, 8.2], [13, 6]])]
    for i, (k, x, y, z, r, w) in enumerate(L): a.dyn(f'npc{i}', mascot(k, 1.25), (w[0][0] if w else x, y, w[0][1] if w else z), r, npc=2, **({'walk': w} if w else {}))
    for i, (c, b) in enumerate(((0x9a9aa2, 0xf4f0ea),)): B_, H_, T_ = cat(c, b); a.dyn('catBody', B_, (0, 0, 0)); a.dyn('catHead', H_, (0, .3, .05)); a.dyn('catTail', T_, (0, .08, -.1))
    a.dyn('pandaFigure', plush_panda(.6, 0x3f8cf0), (21.1, 0, 3.7), 170); c = G(); c.add(cyl(.033, .115, 14, bev=.005), 'metal', 0xffffff, (0, -.057, 0), a=.8, col=False); a.dyn('can', c, (-11.0, .06, .2), visible=False)

def festival(a):
    """夏日祭：摊子和灯笼串（只在那天出现），灯光单独一层"""
    g = G(); 
    sh = stall('awning_red', 0xe8483a); sh.b(2.2, .6, .05, 'wood', WALNUT, 0, 2.5, 1.1, r=.015, col=False); sh.add(decal('st_shoot', 1.95, glow=1.3), None, at=(0, 2.8, 1.13))
    for x, z, q in ((8.2, -4.9, fish_stall()), (17.6, -4.9, sh), (11.4, -9.2, mask_stall())): g.add(q, None, at=(x, .04, z), ry=180 if z > -6 else 0); a.light(x, 2.1, z + (-.9 if z > -6 else .9), 0xffb060, 55, .2, layer='fest')
    a.light(8.2, 1.5, -5.3, 0xe8f6ff, 30, .4, layer='fest'); g.add(shelf_goods(G(), 2.1, 1.5, 0, ('plush', 'box', 'plush'), 3, d=.3, c=0xe0b880), None, at=(17.6, .04, -4.2), ry=180, col=False)
    for x0, z0, x1, z1 in ((-19, -9.6, -9, -4.2), (-9, -9.6, 4, -4.2), (4, -9.6, 18, -4.2), (-19, -4.2, -9, -9.6), (-9, -4.2, 4, -9.6), (4, -4.2, 18, -9.6), (11, -3, 14.6, 6)):
        n = max(4, int(math.hypot(x1 - x0, z1 - z0) / 1.35)); y0 = 5.0
        g.add(wire((x0, y0, z0), (x1, y0, z1), .5), None)
        for i in range(1, n): t = i / n; g.add(lantern('lantern_r' if i % 2 else 'lantern_w', .15, .32, 3.0 if i % 2 else 1.7), None, at=(x0 + (x1 - x0) * t, y0 - 4 * t * (1 - t) * .5 - .06, z0 + (z1 - z0) * t))
        for i in range(0, n, 3): t = (i + 1) / (n + 1); a.light(x0 + (x1 - x0) * t, y0 - .7, z0 + (z1 - z0) * t, 0xff9a58, 36, .25, layer='fest')
    a.dyn('festival', g, (0, 0, 0), visible=False)
    [a.dyn(f'fish{i}', goldfish([1.5, 1.25, 1.7, 1.3, 1.5, 1.2, 1.6, 1.35, 1.4][i], [0xff4a2a, 0xff8a1e, 0xff4a2a, 0xfff4ea, 0xff4a2a, 0x2a2430, 0xff6a1e, 0xff4a2a, 0xffb02a][i]), (8.2, .53, -5.18), visible=False) for i in range(9)]
    for i in range(3): t = plush_panda(.5, [0xe03a34, 0x3f8cf0, 0xffc83a][i]); a.dyn(f'target{i}', t, (17.0 + i * .6, 1.15, -4.45), 180, visible=False)
    a.light(-22.2, YS + 3.4, -18.5, 0xff8a48, 90, .4, layer='fest')

def build():
    a = Area('town', lm=4096, sun=(-14, 10, 10), passes=('sky', 'sun', 'lamp', 'fest'), spp=(96, 64, 128, 96)); a.chunk = 13
    for f in (grounds, home, west_block, center_block, back_alley, konbini, north_block, shrine, park, east, furniture, npcs, festival): seed('town' + f.__name__); f(a)
    # 边界
    for w, d, x, z in ((.1, .1, 0, -60), (.2, 11, -14.0 + .3, 12.3), (.2, 6.4, -9.9, 12)): a.block(w, 3, d, x, 0, z)
    a.block(20, 3, .2, 12, 0, 14.3); a.block(.2, 3, 5.6, 21.8, 0, -12.9); a.block(6.0, 3, .2, 14.3, 0, -15.3); a.block(4.2, 3, .2, 22.4, 0, 14.2)
    for r in ((-24, 24, -9.5, -4.5, 0, 1.6), (-13.2, -10.4, -3.5, 14.5, 0, 1.4), (-9.5, 3.5, 6.8, 8.4, 0, 1.3), (4.5, 20, -2.6, 13.5, 0, 1.8), (-8.6, .6, -17.6, -10.6, 0, 1.2), (1.5, 2.6, -18, -10.5, 0, 1.0), (11.2, 17.3, -14.8, -10.6, 0, 1.4), (-30, -13, -29.5, -15.2, YS, 1.7), (-23.6, -20.8, -14.2, -12.6, 2.2, 1.3), (-23.6, -20.8, -12.2, -10.2, .8, 1.3), (-24.6, -19.8, -29.2, -25.8, YS + .62, 1.1), (21.2, 24, -3.5, 14, 0, 1.5)): a.probe(*r)
    S = dict(spawn=(-13.2, 0, 5), gugu=(-24.2, 0, -7.0), guguOut=(-23.0, 0, -7.0), rinco=(-18.7, YS, -20.9), k_front=(-1.1, 0, -8.9), s_front=(-22.2, 0, -9.0), doorOut=(-13.9, 0, 5), subway=(14.3, 0, -10.9), river=(23.2, 0, -10.0), pandaFigure=(21.15, 0, 2.9), photo=(9.8, 0, -5.4), courier=(-13.9, 0, 4.0), parcelEnd=(-19.7, 0, -8.8), busStop=(23.0, 0, 1.6), goldfish=(8.2, 0, -6.45), shooting=(17.6, 0, -6.45), masks=(11.4, .04, -7.75), bin=(-10.6, 0, 1.0), canSpawn=(-11.2, 0, -.9), postbox=(-12.5, 0, .6), vending=(-11.2, 0, -.35), vending2=(-21.4, 0, -5.4),
        k_register=(-1.5, 0, -13.7), k_snack=(-5.6, 0, -14.1), k_drink=(-6.4, 0, -17.2), k_icecream=(-1.75, 0, -16.8), k_bread=(-8.1, 0, -14.2), k_oden=(-1.5, 0, -12.4), k_magazine=(-5.6, 0, -11.3), k_cat=(-3.4, 0, -9.2),
        p_swing=(9.2, 0, 9.6), p_slide=(18.9, 0, 3.6), p_sand=(16.6, 0, 8.6), p_wc=(8.4, 0, 4.4), p_bench=(12.6, 0, .9), s_temizu=(-26.2, YS, -18.6), s_bell=(-22.2, YS + .47, -24.05), s_omikuji=(-17.3, YS, -17.8), s_ema=(-16.4, YS, -22.4), s_tree=(-26.6, YS, -22.0), s_drum=(-23.95, YS + .62, -27.85), s_altar=(-22.2, YS + .62, -27.6), s_mikoshi=(-20.95, YS + .62, -28.0), s_hall=(-22.2, YS + .62, -26.4), s_engawa=(-17.75, YS + .62, -28.2), s_box=(-22.2, YS, -23.9), s_orb=(-24.6, YS, -23.6), s_broom=(-17.2, YS, -25.9), s_nine=(-28.9, YS, -18.0), s_gap=(-14.5, YS, -28.5), s_gourd=(-27.2, YS, -27.1), cat0=(-9.5, 0, 9.0 - .9), cat1=(1.5, 0, -15.8), cat2=(-25.5, YS + .45, -20.3), cat3=(13.0, 0, 11.2), cat4=(-13.3, 0, 13.3), slideTop=(17.8, 1.6, 3.6), slideEnd=(14.7, 0, 3.6))
    [a.spot(k, *v) for k, v in S.items()]
    a.meta = dict(refl=[dict(p=(-6, 2.2, -7)), dict(p=(-11.7, 1.8, 6)), dict(p=(-4, 1.7, -14.2), a=(-9, 0, -18.4), b=(1, 2.95, -10.1)), dict(p=(12, 2.0, 5)), dict(p=(-22.2, 3.4, -20)), dict(p=(-22.2, YS + 2.0, -27.2), a=(-25.3, YS + .6, -29.8), b=(-19.1, YS + 3.0, -25.1)), dict(p=(-3, 1.6, 7.6)), dict(p=(15, 2.2, -8))], planar=['asphalt', 'paver', 'cobble'], shadowBox=[(-34, -.5, -33), (34, 13, 24)], look=dict(dusk=dict(lamp=.95)))
    return a
