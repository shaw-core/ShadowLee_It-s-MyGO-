"""贴花图集：海报、招牌、商品、屏幕、窗景。除了咕咕诊所的导视牌（中英文，字体 Noto Sans CJK，OFL 授权），都只有图形。
输出 public/interlude/mat/decals.webp（2048²，带透明）和 decals.json（名字 → uv 矩形）。
海报里的人物/熊猫图来自粉丝站「沙按钮」（已获二创授权，见 README）。"""
import json, math, os, zlib
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..'); S = 2; A = 2048
items = {}
def rng(s): return np.random.default_rng(zlib.crc32(str(s).encode()))
def C(h, a=255): return (h >> 16 & 255, h >> 8 & 255, h & 255, a)
def mix(a, b, t): return tuple(int(x + (y - x) * t) for x, y in zip(a, b))
def cv(w, h, bg=0xffffff, a=255): im = Image.new('RGBA', (w * S, h * S), C(bg, a)); return im, ImageDraw.Draw(im)
def grad(w, h, stops, ang=90):
    H, W = h * S, w * S; y, x = np.mgrid[0:H, 0:W]; t = ((x / W) * math.cos(math.radians(ang)) + (y / H) * math.sin(math.radians(ang))); t = (t - t.min()) / (t.max() - t.min())
    o = np.zeros((H, W, 4), np.float32); p = [s[0] for s in stops]
    for i in range(3): o[..., i] = np.interp(t, p, [C(s[1])[i] for s in stops])
    o[..., 3] = 255; return Image.fromarray(o.astype(np.uint8))
def D(im): return ImageDraw.Draw(im)
def emo(i, big=True): return Image.open(os.path.join(ROOT, 'assets/fan/emote', f'e{i:03d}.webp' if big else f'e{i:03d}_t.webp')).convert('RGBA')
def cover(im, src, box):
    x0, y0, x1, y1 = [int(v * S) for v in box]; w, h = x1 - x0, y1 - y0; k = max(w / src.width, h / src.height); q = src.resize((max(1, int(src.width * k)), max(1, int(src.height * k))), Image.LANCZOS); ox, oy = (q.width - w) // 2, (q.height - h) // 2; q = q.crop((ox, oy, ox + w, oy + h)); im.paste(q, (x0, y0), q)
def contain(im, src, box):
    x0, y0, x1, y1 = [int(v * S) for v in box]; w, h = x1 - x0, y1 - y0; k = min(w / src.width, h / src.height); q = src.resize((max(1, int(src.width * k)), max(1, int(src.height * k))), Image.LANCZOS); im.paste(q, (x0 + (w - q.width) // 2, y0 + (h - q.height) // 2), q)
def put(n, im): items[n] = im
def E(d, x, y, rx, ry=None, **k): ry = rx if ry is None else ry; d.ellipse([(x - rx) * S, (y - ry) * S, (x + rx) * S, (y + ry) * S], **k)
def R(d, x0, y0, x1, y1, r=0, **k): d.rounded_rectangle([x0 * S, y0 * S, x1 * S, y1 * S], r * S, **k)
def P(d, pts, **k): d.polygon([(x * S, y * S) for x, y in pts], **k)
def Ln(d, pts, w, fill): d.line([(x * S, y * S) for x, y in pts], fill=fill, width=int(w * S), joint='curve'); [E(d, x, y, w / 2, fill=fill) for x, y in (pts[0], pts[-1])]
def star(d, x, y, r, fill, a=-90, k=.45, n=5): P(d, [(x + r * (1 if i % 2 == 0 else k) * math.cos(math.radians(a + i * 180 / n)), y + r * (1 if i % 2 == 0 else k) * math.sin(math.radians(a + i * 180 / n))) for i in range(2 * n)], fill=fill)
def heart(d, x, y, r, fill): P(d, [(x + r * .062 * 16 * math.sin(t) ** 3, y - r * .062 * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))) for t in np.linspace(0, 6.283, 40)], fill=fill)
W_, K_ = C(0xffffff), C(0x24212c)
def panda(d, x, y, r, glasses=False):
    for s in (-1, 1): E(d, x + s * r * .72, y - r * .72, r * .34, fill=K_)
    E(d, x, y, r, r * .9, fill=W_)
    if glasses: [E(d, x + s * r * .4, y - r * .02, r * .33, r * .27, fill=K_) for s in (-1, 1)]; Ln(d, [(x - r * .1, y - r * .05), (x + r * .1, y - r * .05)], r * .1, K_)
    else:
        for s in (-1, 1): E(d, x + s * r * .4, y + r * .02, r * .24, r * .29, fill=K_); E(d, x + s * r * .36, y - r * .03, r * .08, fill=W_)
    E(d, x, y + r * .32, r * .11, r * .08, fill=K_)

# ---------- 海报 / 画 ----------
def poster(n, idx, w, h, c0, c1, motif='star'):
    im = grad(w, h, [(0, c0), (1, c1)], 70); d = D(im); r = rng(n)
    for k in range(9):
        x, y, q = r.random() * w, r.random() * h, 6 + r.random() * 16; f = C(0xffffff, 255)
        f = mix(C(c1), W_, .35 + r.random() * .4)
        star(d, x, y, q, f, r.random() * 90) if motif == 'star' else E(d, x, y, q * .7, fill=f) if motif == 'dot' else heart(d, x, y, q, f)
    P(d, [(0, h * .78), (w, h * .66), (w, h), (0, h)], fill=mix(C(c0), K_, .25)); e = emo(idx); (cover if e.getpixel((2, 2))[3] > 200 else contain)(im, e, (0, h * .1, w, h * .92)) if e.getpixel((2, 2))[3] > 200 else contain(im, e, (w * .04, h * .1, w * .96, h * .92)); P(d, [(0, h * .92), (w, h * .87), (w, h), (0, h)], fill=C(c0)); put(n, im)
poster('po_idol', 122, 150, 210, 0x3a4fd0, 0xff8ac0); poster('po_wink', 113, 150, 210, 0x1f7ae0, 0x9be0ff, 'dot')
poster('po_panda', 70, 150, 210, 0xffb21e, 0xff6a3c); poster('po_cake', 57, 150, 210, 0xff7f9f, 0xffe0c4, 'heart'); poster('po_witch', 50, 150, 210, 0x5a3aa8, 0xff9a4a); poster('po_heart', 104, 150, 210, 0xe8365d, 0xffb3c8, 'heart')
poster('po_light', 126, 150, 210, 0x16204a, 0x37c0e8); poster('po_sheep', 99, 150, 210, 0x3fae7a, 0xd8f08a, 'dot'); poster('po_sleep', 75, 150, 210, 0x2b3a80, 0xa9b8ff)
def sunset(n, w, h):
    im = grad(w, h, [(0, 0x3b4a98), (.45, 0xe88a9a), (.72, 0xffc07a), (1, 0xffe2a8)]); d = D(im); E(d, w * .62, h * .68, h * .11, fill=C(0xfff3cf)); r = rng(n); x = 0
    while x < w: q = 8 + r.random() * 16; t = h * (.74 + r.random() * .12); R(d, x, t, x + q, h, fill=C(0x4a3c70)); x += q
    Ln(d, [(0, h * .3), (w * .5, h * .4), (w, h * .34)], 1.2, C(0x3a2f58)); put(n, im)
sunset('art_dusk', 190, 130)
im = grad(150, 150, [(0, 0x0f1a4a), (1, 0x3f57b8)]); d = D(im); r = rng('n'); [E(d, *(r.random(2) * 150), .6 + r.random(), fill=W_) for _ in range(80)]; star(d, 75, 78, 40, C(0x6fb6ff), -80); star(d, 75, 78, 24, C(0xbfe0ff), -80); put('art_star', im)
im, d = cv(150, 150, 0xffe9c4); [(E(d, x, y, 26, fill=C(0xff8a24)), E(d, x, y, 21, fill=C(0xffc06a)), [Ln(d, [(x, y), (x + 19 * math.cos(a), y + 19 * math.sin(a))], 1.6, C(0xfff0d8)) for a in np.arange(0, 6.28, .785)]) for x, y in ((45, 48), (106, 60), (66, 108))]; put('art_orange', im)
im = grad(190, 130, [(0, 0xbfe3ff), (1, 0xfff1dc)]); cover(im, emo(36), (0, 0, 190, 130)); put('photo_1', im)
im, d = cv(150, 110, 0xf6dfe6); cover(im, emo(117), (0, 0, 150, 110)); put('photo_2', im)
im = grad(256, 120, [(0, 0x222b5c), (1, 0x7a5ad0)], 20); d = D(im); [Ln(d, [(x, 120), (x + 40, 0)], 14, C(0x4a55b0)) for x in range(-40, 256, 52)]; contain(im, emo(88), (70, 4, 186, 118)); put('flag', im)
# ---------- 商品 ----------
pal = [0xff5a5f, 0xffb01f, 0x35b36b, 0x2f8fe8, 0x9a5fe0, 0xff7fb0, 0x23c2c9, 0xf26a2e]
for i in range(12):      # 零食袋
    im = grad(64, 84, [(0, pal[i % 8]), (1, pal[(i * 3 + 2) % 8])], 60 + i * 20); d = D(im); r = rng(i); R(d, 0, 0, 64, 5, fill=mix(C(pal[i % 8]), W_, .55)); R(d, 0, 79, 64, 84, fill=mix(C(pal[i % 8]), W_, .55)); E(d, 32, 34, 21, fill=W_)
    [lambda: panda(d, 32, 35, 14), lambda: star(d, 32, 34, 15, C(pal[(i + 3) % 8])), lambda: E(d, 32, 34, 13, fill=C(0xffa43a)), lambda: heart(d, 32, 34, 14, C(0xff4d6d)), lambda: panda(d, 32, 35, 14, True), lambda: [E(d, 26 + k * 6, 30 + k % 2 * 8, 7, 5, fill=C(0xf2c25a)) for k in range(3)]][i % 6]()
    [R(d, 10, y, 54 - (k * 9) % 14, y + 4, 2, fill=mix(W_, C(pal[i % 8]), .1)) for k, y in enumerate((62, 69))]; put(f'bag{i}', im)
for i in range(8):       # 饮料瓶/罐标签（绕一圈）
    im = grad(96, 48, [(0, pal[(i * 5 + 1) % 8]), (1, mix(C(pal[(i * 5 + 1) % 8]), W_, .5)[0] << 16 | mix(C(pal[(i * 5 + 1) % 8]), W_, .5)[1] << 8 | mix(C(pal[(i * 5 + 1) % 8]), W_, .5)[2])], 90); d = D(im)
    for x in (24, 72): E(d, x, 24, 15, fill=W_); (panda(d, x, 25, 10) if i % 4 == 0 else star(d, x, 24, 12, C(pal[i])) if i % 4 == 1 else E(d, x, 24, 9, fill=C(pal[(i + 4) % 8])) if i % 4 == 2 else P(d, [(x, 12), (x + 9, 28), (x, 36), (x - 9, 28)], fill=C(pal[i])))
    put(f'can{i}', im)
for i in range(6):       # 杂志/漫画封面
    im = grad(70, 96, [(0, pal[(i + 2) % 8]), (1, pal[(i * 3 + 5) % 8])], 45 + i * 31); d = D(im); contain(im, emo([96, 116, 131, 146, 90, 54][i]), (2, 18, 68, 96)); R(d, 5, 5, 65, 16, 2, fill=W_); [R(d, 9 + k * 11, 8, 17 + k * 11, 13, 1, fill=C(pal[(i + k) % 8])) for k in range(5)]; put(f'mag{i}', im)
im, d = cv(256, 96, 0x5a4334); r = rng('bk'); x = 0       # 一排书脊
while x < 256: w = 7 + r.random() * 11; h = 66 + r.random() * 28; c = C([0xd9604c, 0x3f6fb5, 0xe9b44c, 0x4d8f6b, 0xf2e6d0, 0x7a5a9c, 0x2f3a5c, 0xe58fa8, 0xffffff][int(r.random() * 9)]); R(d, x, 96 - h, x + w - .7, 96, 1, fill=c); R(d, x + 1.5, 96 - h * .8, x + w - 2.2, 96 - h * .72, fill=mix(c, W_, .5)); R(d, x + 1.5, 96 - h * .25, x + w - 2.2, 96 - h * .2, fill=mix(c, K_, .3)); x += w
put('books', im)
im, d = cv(256, 96, 0x2a2430); r = rng('rc'); x = 0        # 唱片脊
while x < 256: w = 2.2 + r.random() * 2.4; R(d, x, 3 + r.random() * 4, x + w - .5, 96, fill=C([0xd9604c, 0x3f6fb5, 0xe9b44c, 0x4d8f6b, 0xf2e6d0, 0x7a5a9c, 0x111111, 0xe58fa8, 0xffffff][int(r.random() * 9)])); x += w
put('records', im)
for i in range(4):
    im = grad(90, 90, [(0, pal[(i * 3) % 8]), (1, pal[(i * 3 + 4) % 8])], 30 + 60 * i); d = D(im); [lambda: (E(d, 45, 45, 30, fill=K_), E(d, 45, 45, 10, fill=C(0xffc94a))), lambda: panda(d, 45, 48, 25, True), lambda: [Ln(d, [(8, 20 + k * 12), (45, 30 + k * 12), (82, 16 + k * 12)], 4, W_) for k in range(5)], lambda: star(d, 45, 47, 34, C(0xffe27a))][i](); put(f'lp{i}', im)
# ---------- 招牌（图标） ----------
def sign(n, bg, fg, fn, w=120, h=120, rnd=0): im, d = cv(w, h, bg); fn(d, C(fg), im); put(n, im)
sign('sg_train', 0x1560c8, 0xffffff, lambda d, f, im: (R(d, 32, 22, 88, 90, 14, fill=f), R(d, 40, 34, 80, 58, 5, fill=C(0x1560c8)), E(d, 45, 74, 5.5, fill=C(0x1560c8)), E(d, 75, 74, 5.5, fill=C(0x1560c8)), Ln(d, [(40, 92), (30, 106)], 6, f), Ln(d, [(80, 92), (90, 106)], 6, f)))
sign('sg_fish', 0xb8402c, 0xffe9c0, lambda d, f, im: (E(d, 54, 60, 34, 22, fill=f), P(d, [(82, 60), (108, 38), (102, 60), (108, 82)], fill=f), E(d, 36, 54, 4, fill=C(0xb8402c)), [d.arc([(x - 9) * S, 48 * S, (x + 9) * S, 72 * S], -70, 70, fill=C(0xb8402c), width=3 * S) for x in (50, 62, 74)]))
sign('sg_cup', 0x4a3226, 0xfff0d8, lambda d, f, im: (P(d, [(30, 46), (82, 46), (74, 92), (38, 92)], fill=f), d.arc([72 * S, 50 * S, 100 * S, 78 * S], -100, 110, fill=f, width=6 * S), [Ln(d, [(x, 36), (x + 4, 28), (x - 2, 20)], 4, f) for x in (42, 56, 70)]))
sign('sg_note', 0x2a2348, 0xff9ad0, lambda d, f, im: (E(d, 42, 84, 14, 11, fill=f), E(d, 84, 76, 14, 11, fill=f), Ln(d, [(53, 84), (53, 34), (95, 26), (95, 76)], 6, f), Ln(d, [(53, 44), (95, 36)], 8, f)))
sign('sg_panda', 0x3a78e0, 0xffffff, lambda d, f, im: panda(d, 60, 64, 36, True)); sign('sg_mic', 0x18141f, 0xffd24a, lambda d, f, im: (R(d, 46, 20, 74, 66, 14, fill=f), d.arc([34 * S, 40 * S, 86 * S, 82 * S], 0, 180, fill=f, width=6 * S), Ln(d, [(60, 82), (60, 98)], 6, f), Ln(d, [(44, 100), (76, 100)], 6, f)))
sign('sg_bowl', 0xd43c2c, 0xffffff, lambda d, f, im: (P(d, [(20, 56), (100, 56), (82, 92), (38, 92)], fill=f), [Ln(d, [(x, 50), (x + 6, 40), (x, 30)], 4, f) for x in (42, 58, 74)], Ln(d, [(70, 50), (104, 22)], 4, f)))
sign('sg_cross', 0x1f9a5a, 0xffffff, lambda d, f, im: (R(d, 46, 24, 74, 96, 4, fill=f), R(d, 24, 46, 96, 74, 4, fill=f))); sign('sg_star', 0xff3f86, 0xffffff, lambda d, f, im: star(d, 60, 64, 44, f)); sign('sg_book', 0x2f6a58, 0xfff0d0, lambda d, f, im: (P(d, [(16, 34), (58, 42), (58, 94), (16, 84)], fill=f), P(d, [(104, 34), (62, 42), (62, 94), (104, 84)], fill=f)))
sign('sg_scissor', 0xf4efe6, 0x2f5fb0, lambda d, f, im: ([d.ellipse([(x - 13) * S, 72 * S, (x + 13) * S, 98 * S], outline=f, width=6 * S) for x in (38, 82)], Ln(d, [(44, 74), (80, 20)], 7, f), Ln(d, [(76, 74), (40, 20)], 7, f)))
sign('sg_bus', 0xf6f3ea, 0x2f8a5a, lambda d, f, im: (R(d, 22, 28, 98, 84, 9, fill=f), [R(d, 28 + k * 22, 36, 46 + k * 22, 56, 3, fill=W_) for k in range(3)], E(d, 40, 86, 8, fill=K_), E(d, 80, 86, 8, fill=K_))); sign('sg_shirt', 0xe8dcc8, 0x7a4a6a, lambda d, f, im: P(d, [(40, 28), (52, 36), (68, 36), (80, 28), (104, 46), (92, 62), (82, 56), (82, 96), (38, 96), (38, 56), (28, 62), (16, 46)], fill=f))
sign('sg_wc', 0x2f6fc0, 0xffffff, lambda d, f, im: (E(d, 40, 32, 9, fill=f), P(d, [(28, 46), (52, 46), (52, 96), (28, 96)], fill=f), E(d, 82, 32, 9, fill=f), P(d, [(82, 44), (102, 92), (62, 92)], fill=f)))
im, d = cv(360, 60, 0xffffff); [R(d, 0, y0, 360, y1, fill=C(c)) for y0, y1, c in ((0, 14, 0x1f8a5a), (14, 24, 0xffffff), (24, 34, 0xf0803a), (34, 40, 0xffffff), (40, 60, 0x1f6fc8))]; R(d, 130, 0, 230, 60, fill=W_); panda(d, 180, 33, 21); put('sg_konbini', im)
def noren(n, bg, fn): im, d = cv(240, 80, bg); [R(d, x - .8, 14, x + .8, 80, fill=C(0x000000)) for x in (60, 120, 180)]; fn(d); put(n, im)
noren('noren_fish', 0x2a3f78, lambda d: [(E(d, x, 46, 16, 10, fill=W_), P(d, [(x + 13, 46), (x + 25, 36), (x + 25, 56)], fill=W_)) for x in (54, 170)]); noren('noren_wave', 0xb8322a, lambda d: [d.arc([(x - 22) * S, 30 * S, (x + 22) * S, 74 * S], 180, 360, fill=W_, width=4 * S) for x in range(20, 240, 40)])
im, d = cv(120, 64, 0xffffff); [R(d, x, 0, x + 12, 64, fill=C(0xe2473a)) for x in range(0, 120, 24)]; put('awning_red', im); im, d = cv(120, 64, 0xffffff); [R(d, x, 0, x + 12, 64, fill=C(0x2f7fd8)) for x in range(0, 120, 24)]; put('awning_blue', im); im, d = cv(120, 64, 0xfff4dc); [R(d, x, 0, x + 12, 64, fill=C(0x2f9a68)) for x in range(0, 120, 24)]; put('awning_green', im)
im, d = cv(64, 128, 0xffffff); [P(d, [(-10, y), (74, y - 50), (74, y - 34), (-10, y + 16)], fill=C(c)) for k, y in enumerate(range(-20, 220, 27)) for c in [[0xd83a3a, 0x2f5fc0][k % 2]]]; put('barber', im)
# ---------- 屏幕 ----------
im = grad(256, 144, [(0, 0x1c2a66), (1, 0x5fa0f0)], 30); cover(im, emo(43), (0, 0, 176, 144)); d = D(im); R(d, 180, 6, 250, 138, 5, fill=C(0x141a3c)); [R(d, 186, 14 + i * 12, 200 + (i * 37) % 44, 20 + i * 12, 3, fill=C([0xffd27a, 0xffffff, 0x9ad0ff][i % 3])) for i in range(10)]; E(d, 14, 14, 5, fill=C(0xff4458)); put('scr_live', im)
im = grad(256, 144, [(0, 0xff9a7a), (.5, 0xffd79a), (1, 0x6aa8c8)]); d = D(im); P(d, [(0, 144), (0, 100), (60, 60), (110, 104), (160, 50), (256, 120), (256, 144)], fill=C(0x3f5a80)); put('scr_tv', im)
def arcade(n, fn, a, b): im = grad(128, 108, [(0, a), (1, b)]); fn(D(im), im); put(n, im)
arcade('arc0', lambda d, im: ([E(d, *(rng(k).random(2) * (128, 60)), 1.2, fill=W_) for k in range(30)], P(d, [(64, 78), (74, 98), (54, 98)], fill=C(0x6ff0ff)), [(E(d, 22 + i * 21, 24 + (i % 2) * 14, 7, fill=C(pal[i])), E(d, 22 + i * 21, 24 + (i % 2) * 14, 3, fill=W_)) for i in range(5)], Ln(d, [(64, 74), (64, 44)], 2.5, C(0xfff27a))), 0x0a0a2a, 0x3a1a6a)
arcade('arc1', lambda d, im: [(Ln(d, [(26 + i * 25, 0), (26 + i * 25, 108)], 1, C(0x8a7ad0)), [R(d, 16 + i * 25, y, 36 + i * 25, y + 8, 3, fill=C(pal[(i * 2) % 8])) for y in rng(i).integers(0, 90, 4)]) for i in range(4)], 0x1a1040, 0x7a2a8a)
arcade('arc2', lambda d, im: (cover(im, emo(41), (0, 0, 128, 108)), [star(d, 14 + i * 25, 12, 8, C(0xffe04a)) for i in range(5)]), 0xffffff, 0xffffff); arcade('arc3', lambda d, im: [R(d, 24 + x * 10, 98 - y * 10, 33 + x * 10, 107 - y * 10, 1.5, fill=C(pal[(x * 3 + y) % 8])) for x in range(8) for y in range(int(rng(x).integers(2, 8)))], 0x101830, 0x203a6a)
im, d = cv(300, 90, 0xfbfbf8); [Ln(d, [tuple(p) for p in q], 6, C(c)) for q, c in (([(12, 20), (110, 20), (150, 46), (288, 46)], 0x1f9a5a), ([(12, 72), (90, 72), (150, 46), (210, 14), (288, 14)], 0xe2473a), ([(60, 6), (60, 60), (100, 84), (250, 84), (270, 60)], 0x2f7fd8))]; [E(d, x, y, 5.5, fill=W_, outline=K_, width=3) for x, y in ((40, 20), (80, 20), (150, 46), (200, 46), (250, 46), (40, 72), (60, 50), (110, 84), (180, 84), (230, 14))]; put('linemap', im)
im, d = cv(256, 48, 0x0c0c10); r = rng('led'); [E(d, 6 + x * 5, 6 + y * 5, 1.9, fill=C(0xff9a3a if y < 4 else 0x7fe08a)) for y in range(8) for x in range(49) if y != 4 and r.random() < .42 and (x // 6) % 3 != 2]; put('ledboard', im)
im, d = cv(120, 100, 0x18305a); [R(d, 8 + (i % 3) * 36, 10 + (i // 3) * 28, 38 + (i % 3) * 36, 32 + (i // 3) * 28, 4, fill=C([0x4ad0a0, 0xffc04a, 0xff7a8a, 0x7ab8ff][i % 4])) for i in range(9)]; put('scr_ticket', im)
im = grad(150, 220, [(0, 0xffffff), (1, 0xdfeeff)]); d = D(im)          # 贩卖机
for r_ in range(4):
    R(d, 6, 42 + r_ * 38, 144, 46 + r_ * 38, fill=C(0x9ab0c8))
    for k in range(7): c = C(pal[(k * 3 + r_ * 5) % 8]) if (r_, k) != (0, 3) else C(0xe8f4ff); x = 9 + k * 19.5; R(d, x, 14 + r_ * 38, x + 14, 42 + r_ * 38, 3, fill=c); R(d, x + 2, 22 + r_ * 38, x + 12, 32 + r_ * 38, 2, fill=W_ if (r_, k) != (0, 3) else C(0x3a8af0)); E(d, x + 7, 51 + r_ * 38 - 2, 1.8, fill=C(0x3affa0))
put('vending', im)
# ---------- 窗景：亮灯的房间 ----------
for i in range(4):
    c = [0xffd9a0, 0xffe6bc, 0xffc98a, 0xd9e6ff][i]; im = grad(80, 96, [(0, c), (1, 0xffb870 if i < 3 else 0xa8c0ff)]); d = D(im)
    if i == 0: [P(d, [(x, 0), (x + 22, 0), (x + 14 * (1 if x else -.2) + 4, 96), (x, 96)], fill=C(0xf4a878)) for x in (0,)]; P(d, [(58, 0), (80, 0), (80, 96), (68, 96)], fill=C(0xf4a878)); E(d, 40, 20, 9, fill=C(0xfffbe8))
    if i == 1: R(d, 8, 58, 40, 96, 2, fill=C(0x8a5a3a)); R(d, 46, 44, 72, 96, 2, fill=C(0xa06a44)); [R(d, 49, 50 + k * 11, 69, 58 + k * 11, 1, fill=C(pal[k])) for k in range(4)]
    if i == 2: E(d, 42, 60, 11, fill=C(0x6a4030)); P(d, [(22, 96), (30, 74), (54, 74), (62, 96)], fill=C(0x6a4030))
    if i == 3: [R(d, 0, k * 8, 80, k * 8 + 5.5, fill=C(0xf4f8ff)) for k in range(12)]
    R(d, 38.5, 0, 41.5, 96, fill=C(0xf4f0e8)); R(d, 0, 46, 80, 48, fill=C(0xf4f0e8)); put(f'win{i}', im)
im = grad(80, 96, [(0, 0x93b4d8), (.55, 0xe8c0b8), (1, 0xffd9a8)], 80); d = D(im); P(d, [(0, 70), (34, 0), (56, 0), (0, 96)], fill=mix(C(0xe8c8c0), W_, .5)); R(d, 38.5, 0, 41.5, 96, fill=C(0xf4f0e8)); R(d, 0, 46, 80, 48, fill=C(0xf4f0e8)); put('win_day', im)
# ---------- 小物 ----------
im, d = cv(110, 110, 0xfffaf0); E(d, 55, 55, 52, fill=C(0xfffaf0)); [Ln(d, [(55 + 43 * math.sin(a), 55 - 43 * math.cos(a)), (55 + 48 * math.sin(a), 55 - 48 * math.cos(a))], 3, K_) for a in np.arange(0, 6.2, .5236)]; Ln(d, [(55, 55), (55 + 26 * math.sin(3.665), 55 - 26 * math.cos(3.665))], 5, K_); Ln(d, [(55, 55), (55, 16)], 3.5, K_); E(d, 55, 55, 4, fill=C(0xe2473a)); put('clock7', im)
im, d = cv(100, 120, 0xffffff); cover(im, emo(36), (0, 0, 100, 54)); d = D(im); [R(d, 7 + (i % 7) * 12.6, 62 + (i // 7) * 11, 16 + (i % 7) * 12.6, 69 + (i // 7) * 11, 1.5, fill=C(0xd6dce8 if i not in (17,) else 0xff5a7a)) for i in range(31)]; put('calendar', im)
im, d = cv(70, 60, 0, 0); P(d, [(6, 18), (35, 3), (64, 18), (64, 57), (6, 57)], fill=C(0xe2bd86)); q = C(0xc8321e); [Ln(d, a_, w_, q) for a_, w_ in (([(18, 25), (52, 25)], 3.4), ([(21, 32), (49, 32)], 2.6), ([(25, 25), (24, 52)], 3.2), ([(45, 25), (46, 52)], 3.2))]; [E(d, x, y, 1.7, fill=C(0xf0a0b0)) for x, y in ((14, 48), (55, 45), (35, 44), (51, 52), (18, 39))]; put('ema0', im)
for i in range(1, 4): im, d = cv(70, 60, 0, 0); P(d, [(6, 18), (35, 3), (64, 18), (64, 57), (6, 57)], fill=C(0xe2bd86)); [lambda: heart(d, 35, 37, 13, C(0xd8453a)), lambda: star(d, 35, 38, 15, C(0x3f78c8)), lambda: [Ln(d, [(16, 26 + k * 8), (54 - k * 7, 26 + k * 8)], 2.4, C(0x5a4030)) for k in range(4)]][i - 1](); put(f'ema{i}', im)
im, d = cv(64, 64, 0, 0); E(d, 32, 40, 14, 12, fill=C(0x2c2a34, 170)); [E(d, x, y, 5.6, fill=C(0x2c2a34, 170)) for x, y in ((14, 24), (25, 14), (39, 14), (50, 24))]; put('paw', im)
im, d = cv(120, 120, 0x6a665f); [d.ellipse([(60 - q) * S, (60 - q) * S, (60 + q) * S, (60 + q) * S], outline=C(0x8c877e), width=4 * S) for q in (56, 40, 24)]; [Ln(d, [(60 + 24 * math.cos(a), 60 + 24 * math.sin(a)), (60 + 55 * math.cos(a), 60 + 55 * math.sin(a))], 3, C(0x8c877e)) for a in np.arange(0, 6.28, .5236)]; panda(d, 60, 62, 16); put('manhole', im)
im, d = cv(128, 128, 0, 0); f = C(0xfff6e6, 235); [Ln(d, [(x, y + sy * 26), (x, y), (x + sx * 26, y)], 6, f) for x, y, sx, sy in ((12, 12, 1, 1), (116, 12, -1, 1), (12, 116, 1, -1), (116, 116, -1, -1))]; R(d, 40, 48, 88, 82, 6, fill=f); E(d, 64, 65, 11, fill=C(0x3a3640)); E(d, 64, 65, 6, fill=f); put('camspot', im)
im, d = cv(60, 160, 0, 0); f = C(0xf4f0e6, 235); P(d, [(30, 4), (54, 60), (38, 60), (38, 156), (22, 156), (22, 60), (6, 60)], fill=f); put('arrow', im)
im, d = cv(200, 70, 0, 0); P(d, [(4, 4), (196, 4), (100, 66)], fill=C(0xf4f0e6, 235)); put('yield', im)
im, d = cv(120, 60, 0xc99a5e); R(d, 0, 26, 120, 34, fill=C(0xe0bd8a)); [E(d, 90 + a, 14 + b, 3 if b else 4, fill=C(0x6a4a2c)) for a, b in ((0, 4), (-5, -1), (0, -4), (5, -1))]; put('parcel', im)
im, d = cv(120, 60, 0xe8392c); [R(d, 0, y, 120, y + 6, fill=C(0x24212c)) for y in (0, 54)]; [E(d, x, 30, 15, fill=W_) for x in (30, 90)]; [star(d, x, 31, 11, C(0xe8392c)) for x in (30, 90)]; put('lantern_r', im); im, d = cv(120, 60, 0xfff2dc); [R(d, 0, y, 120, y + 6, fill=C(0x24212c)) for y in (0, 54)]; [panda(d, x, 32, 12) for x in (30, 90)]; put('lantern_w', im)
im = grad(256, 128, [(0, 0x2a1a5a), (1, 0xff5a9a)], 20); cover(im, emo(122), (60, 0, 196, 128)); d = D(im); [star(d, 20 + i * 52 % 256, 20 + i * 41 % 100, 8, C(0xffe27a)) for i in range(7)]; put('puri', im)
im = grad(300, 150, [(0, 0x141a48), (.6, 0x8a3ac0), (1, 0xff6aa8)], 60); d = D(im); [Ln(d, [(150, 160), (150 + 260 * math.cos(a), 160 - 260 * math.sin(a))], 7, C(0xb86ae0)) for a in np.arange(.2, 3, .26)]; contain(im, emo(121), (80, 8, 220, 150)); put('bigscreen', im)
for i, (a, b) in enumerate(((0xff6a5a, 0xffc06a), (0x3a8af0, 0x8af0e0), (0x9a5af0, 0xff9ad8), (0x2faa6a, 0xe8f07a))): im = grad(48, 150, [(0, a), (1, b)]); d = D(im); (panda if i % 2 == 0 else (lambda d, x, y, r: star(d, x, y, r * 1.2, W_)))(d, 24, 34, 15); [R(d, 14, 64 + k * 14, 34, 72 + k * 14, 3, fill=W_) for k in range(5)]; put(f'nobori{i}', im)
im, d = cv(8, 8, 0xffffff); put('white', im)

# ---------- 咕咕三家店（诊所 / 火葬场 / 侦探事务所）：只有图形，字写在「查看」里。排在后面一批，前面的位置不变 ----------
LATE = len(items)
def dove(d, x, y, r, c=W_, bk=C(0xffa02a), eye=K_):
    """一只胖鸽子（咕咕）：朝右"""
    P(d, [(x - r * .5, y - r * .1), (x - r * 1.5, y - r * .5), (x - r * 1.35, y + r * .15), (x - r * .4, y + r * .5)], fill=c); E(d, x, y + r * .12, r * .92, r * .68, fill=c); E(d, x + r * .62, y - r * .5, r * .44, fill=c); P(d, [(x + r * .98, y - r * .62), (x + r * 1.42, y - r * .44), (x + r * .98, y - r * .32)], fill=bk); E(d, x + r * .74, y - r * .58, r * .085, fill=eye)
    P(d, [(x - r * .55, y - r * .12), (x + r * .3, y - r * .02), (x + r * .12, y + r * .4), (x - r * .75, y + r * .42)], fill=mix(c, C(0x8ab0d8), .45)); [Ln(d, [(x + q * r, y + r * .74), (x + q * r, y + r * 1.0)], r * .09, bk) for q in (-.1, .22)]
def flame(d, x, y, r, a=C(0xff6a2a), b=C(0xffd23a)): [P(d, [(x + k * q * (math.sin(t) * (1 - .35 * math.cos(t))) * .78, y - k * q * (-math.cos(t) * (1.25 if math.cos(t) < 0 else .8)) + (r - k * q) * .55) for t in np.linspace(0, 6.283, 40)], fill=f) for k, q, f in ((1, r, a), (1, r * .56, b))]
def cross(d, x, y, r, c, w=.36): R(d, x - r, y - r * w, x + r, y + r * w, r * .12, fill=c); R(d, x - r * w, y - r, x + r * w, y + r, r * .12, fill=c)
im, d = cv(150, 150, 0xffffff); R(d, 5, 5, 145, 145, 12, fill=C(0x22b2a6)); cross(d, 75, 75, 56, W_, .42); dove(d, 72, 74, 29, C(0x22b2a6), C(0xffc23a), W_); put('gg_clinic', im)
im = grad(150, 150, [(0, 0x3a2a4a), (1, 0x7a3a4a)]); d = D(im); flame(d, 75, 82, 56); dove(d, 72, 92, 25); put('gg_fire', im)
im, d = cv(150, 150, 0x1f3a5a); E(d, 66, 66, 48, fill=C(0xf2c040)); E(d, 66, 66, 40, fill=C(0xf6ecd2)); Ln(d, [(102, 102), (134, 134)], 15, C(0xf2c040)); dove(d, 62, 66, 23, C(0x1f3a5a), C(0xe8483a), W_); put('gg_eye', im)
_F = {}
def F(px, bold=True): k = (round(px * S), bold); _F[k] = _F.get(k) or ImageFont.truetype(f'/usr/share/fonts/opentype/noto/NotoSansCJK-{"Bold" if bold else "Regular"}.ttc', k[0], index=2); return _F[k]
def T(d, t, x, y, px, c=K_, an='lm', bold=True): d.text((x * S, y * S), t, font=F(px, bold), fill=c, anchor=an)
def TV(d, t, x, y, px, c, gap=1.08): [T(d, ch, x, y + i * px * gap, px, c, 'mm') for i, ch in enumerate(t)]
TE = 0x169a90
for i, t in enumerate(('妙手回春', '医者仁心', '药到病除', '随叫随咕', '好评如潮', '再也不敢')):       # 锦旗：红绒底、金边、竖排金字，两条金穗在模型上
    im = grad(110, 160, [(0, 0xd42a30), (1, 0xa8161e)]); d = D(im); g = C(0xffcf4a); d.rectangle([5 * S, 5 * S, 105 * S, 155 * S], outline=g, width=3 * S); d.rectangle([10 * S, 10 * S, 100 * S, 150 * S], outline=g, width=1 * S)
    TV(d, t, 55, 36, 28, g, 1.06); TV(d, '赠咕咕诊所', 90, 24, 9.5, g, 1.2); TV(d, ('果冻鱼', '热心街坊', '卡波恰', '热心熊', '打吊针', '某位顾客')[i], 20, 92, 9.5, g, 1.2); put(f'jinqi{i}', im)
im = grad(110, 140, [(0, 0x0a141c), (.5, 0x24485a), (1, 0x0e1c26)]); d = D(im); g = C(0xa8dcec); f = C(0x5c98ac)      # X 光片：正经的胸片，只是心脏是爱心形的
[E(d, 55 + q * 21, 74, 17, 36, fill=C(0x0c1a24)) for q in (-1, 1)]; [Ln(d, [(52, 26), (55 + q * 22, 20), (55 + q * 44, 30)], 4, g) for q in (-1, 1)]; [R(d, 51, 10 + k * 10, 59, 17 + k * 10, 2, fill=f) for k in range(12)]
[[Ln(d, [(55 + q * 5, 34 + k * 11), (55 + q * 27, 31 + k * 11), (55 + q * (40 + min(k, 3)), 42 + k * 11), (55 + q * 33, 52 + k * 11)], 2.4, mix(f, g, .5)) for k in range(7)] for q in (-1, 1)]; heart(d, 63, 80, 15, C(0xff9ab4)); T(d, 'L', 100, 14, 11, W_, 'mm'); put('xray', im)
im, d = cv(190, 130, 0xfdfcf6); [Ln(d, [(20, 20 + k * 22), (180, 20 + k * 22)], 1, C(0xd8e0e4)) for k in range(5)]; Ln(d, [(20, 12), (20, 110), (182, 110)], 3, K_); Ln(d, [(20 + t * 156, 108 - 90 * (.18 + .82 * math.exp(-t * 4.2))) for t in np.linspace(0, 1, 40)], 4.5, C(0xe8483a)); [E(d, 20 + a * 156, 108 - 90 * (.18 + .82 * math.exp(-a * 4.2)), 5, fill=C(0x2f8fe8)) for a in (.06, .2, .42, .8)]; T(d, '艾宾浩斯遗忘曲线', 104, 18, 11, K_, 'mm'); dove(d, 152, 46, 13, C(TE)); put('curve', im)
im, d = cv(110, 165, 0xffffff); r = rng('E')                                                  # 标准对数视力表
def bigE(x, y, q, a): u = q / 5; [d.rectangle([(x + X0 * u) * S, (y + Y0 * u) * S, (x + X1 * u) * S, (y + Y1 * u) * S], fill=K_) for X0, Y0, X1, Y1 in {0: ((-2.5, -2.5, 2.5, -1.5), (-2.5, -.5, 2.5, .5), (-2.5, 1.5, 2.5, 2.5), (-2.5, -2.5, -1.5, 2.5)), 1: ((-2.5, -2.5, 2.5, -1.5), (-2.5, -.5, 2.5, .5), (-2.5, 1.5, 2.5, 2.5), (1.5, -2.5, 2.5, 2.5)), 2: ((-2.5, -2.5, -1.5, 2.5), (-.5, -2.5, .5, 2.5), (1.5, -2.5, 2.5, 2.5), (-2.5, -2.5, 2.5, -1.5)), 3: ((-2.5, -2.5, -1.5, 2.5), (-.5, -2.5, .5, 2.5), (1.5, -2.5, 2.5, 2.5), (-2.5, 1.5, 2.5, 2.5))}[a]]
T(d, '标准对数视力表', 55, 9, 8, K_, 'mm')
for n, q, y, v in ((1, 28, 32, '4.0'), (2, 20, 61, '4.2'), (3, 14.5, 83, '4.4'), (4, 10.5, 101, '4.6'), (5, 8, 116, '4.8'), (6, 6, 129, '4.9')): [bigE(55 + (k - (n - 1) / 2) * min(q * 1.75, 76 / max(1, n - 1)), y, q, int(r.integers(4))) for k in range(n)]; T(d, v, 7, y, 5.5, K_, 'lm', False); T(d, v, 103, y, 5.5, K_, 'rm', False)
Ln(d, [(8, 138), (102, 138)], 1.4, C(0xe8323a)); [dove(d, 22 + k * 11, 150, 2.9, K_, K_, W_) for k in range(7)]; T(d, '5.0', 7, 150, 5.5, K_, 'lm', False); put('eyechart', im)
im, d = cv(130, 120, 0xffc81e); P(d, [(65, 8), (124, 112), (6, 112)], fill=K_); P(d, [(65, 24), (110, 104), (20, 104)], fill=C(0xffc81e)); dove(d, 61, 78, 19, K_, K_, C(0xffc81e)); put('hazard', im)
for i, (n, c) in enumerate(((1, 0xe8483a), (5, 0x2aa87a))):                                 # 一星差评 / 五星好评
    im, d = cv(170, 96, 0, 0); R(d, 2, 2, 168, 80, 14, fill=C(0xffffff)); P(d, [(30, 74), (24, 95), (54, 78)], fill=W_); E(d, 24, 26, 13, fill=C(c)); [star(d, 54 + k * 24, 28, 11, C(0xffb81e) if k < n else C(0xd8d8e0)) for k in range(5)]; [R(d, 16, 50 + k * 12, 150 - k * 46, 56 + k * 12, 3, fill=C(0xc8ccd8)) for k in range(2)]; put(f'review{n}', im)
im, d = cv(150, 150, 0x232634); E(d, 75, 75, 66, fill=C(0xf2f2f6)); E(d, 75, 75, 58, fill=C(0x232634)); [P(d, [(75 + 60 * math.cos(a) + 9 * math.sin(a), 75 + 60 * math.sin(a) - 9 * math.cos(a)), (75 + 60 * math.cos(a) - 9 * math.sin(a), 75 + 60 * math.sin(a) + 9 * math.cos(a)), (75 + 30 * math.cos(a), 75 + 30 * math.sin(a))], fill=C(0xf2f2f6)) for a in (math.radians(-90), math.radians(30), math.radians(150))]; dove(d, 72, 76, 21, C(0xf2f2f6), C(0xe8483a), C(0x232634)); put('squad', im)
im, d = cv(190, 130, 0xc89a68); r = rng('board')                                             # 侦探的线索板：照片 + 红绳
pts = [(28, 28), (88, 22), (154, 32), (38, 88), (100, 80), (160, 94)]
for i, (x, y) in enumerate(pts): P(d, [(x - 17, y - 14), (x + 17, y - 14 + r.random() * 3), (x + 17, y + 20), (x - 17, y + 20)], fill=W_); R(d, x - 14, y - 11, x + 14, y + 11, fill=C((0x9fd0f0, 0xffd08a, 0xf0a8c0, 0xa8d8a0, 0xd0b0f0, 0xf0e090)[i])); (lambda: panda(d, x, y, 8), lambda: dove(d, x - 2, y, 7), lambda: flame(d, x, y, 9), lambda: heart(d, x, y, 9, C(0xe8365d)), lambda: E(d, x, y, 8, fill=C(0xff8a24)), lambda: cross(d, x, y, 8, C(0x22b2a6)))[i]()
[Ln(d, [pts[a], pts[b]], 1.8, C(0xd8232a)) for a, b in ((0, 1), (1, 2), (0, 4), (4, 2), (3, 4), (4, 5), (1, 5), (3, 0))]; [E(d, x, y - 13, 3, fill=C(0xd8232a)) for x, y in pts]; put('caseboard', im)
im, d = cv(190, 130, 0x2a2436); pts = [(32, 32), (95, 26), (156, 36), (50, 92), (118, 88)]         # 密室的照片墙：全是零食和豆沙的墨镜
[(P(d, [(x - 21, y - 16), (x + 21, y - 14), (x + 20, y + 22), (x - 20, y + 20)], fill=W_), R(d, x - 17, y - 12, x + 17, y + 12, fill=C(c)), f()) for (x, y), c, f in zip(pts, (0xffd9a0, 0xa8d8f0, 0xf8c0d0, 0xc8e8b0, 0xe0c8f8), (lambda: panda(d, 32, 32, 10, True), lambda: E(d, 95, 26, 10, fill=C(0xff8a24)), lambda: (E(d, 156, 34, 10, 8, fill=C(0xb8a0f0)), [Ln(d, [(150 + k * 4, 38), (149 + k * 4.4, 47)], 1.6, C(0xb8a0f0)) for k in range(4)]), lambda: star(d, 50, 92, 11, C(0xffb81e)), lambda: heart(d, 118, 88, 11, C(0xe8365d))))]; [Ln(d, [pts[a], pts[b]], 1.8, C(0xe8323a)) for a, b in ((0, 1), (1, 2), (0, 3), (3, 4), (4, 2), (1, 4))]; put('redstring', im)
im, d = cv(170, 110, 0x0e1a2a); [Ln(d, [(0, y), (170, y)], .8, C(0x1f3a50)) for y in range(10, 110, 14)]; Ln(d, [(0, 60), (30, 60), (38, 48), (46, 60), (58, 60), (66, 16), (76, 92), (84, 60), (110, 60), (118, 50), (126, 60), (170, 60)], 3, C(0x5affa0)); heart(d, 148, 24, 10, C(0xff5a7a)); put('ecg', im)
im, d = cv(120, 150, 0xf6e8c4); [R(d, 14, 60 + k * 14, 106 - (k * 23) % 40, 65 + k * 14, 2, fill=C(0xb8a078)) for k in range(5)]; dove(d, 56, 32, 17, C(0x8a6a4a)); E(d, 88, 126, 13, fill=C(0xd8323a)); star(d, 88, 126, 7, C(0xf6e8c4)); put('paper_gg', im)

# ---------- 咕咕诊所导视：白底、青绿色带、图标 + 中英文 ----------
def ic(d, k, x, y, r, c=W_, b=C(TE)):
    """小图标：画在 2r 见方里"""
    L_ = lambda p, w=.16: Ln(d, [(x + a * r, y + q * r) for a, q in p], w * r, c)
    if k == 'info': E(d, x, y - r * .56, r * .2, fill=c); R(d, x - r * .17, y - r * .2, x + r * .17, y + r * .78, r * .08, fill=c); R(d, x - r * .36, y - r * .2, x + r * .1, y + r * .04, r * .05, fill=c); R(d, x - r * .4, y + r * .56, x + r * .4, y + r * .8, r * .05, fill=c)
    if k == 'pay': R(d, x - r * .62, y - r * .8, x + r * .4, y + r * .8, r * .1, fill=c); [R(d, x - r * .42, y - r * .5 + i * r * .34, x + r * .2, y - r * .36 + i * r * .34, 0, fill=b) for i in range(3)]; E(d, x + r * .44, y + r * .42, r * .46, fill=b); E(d, x + r * .44, y + r * .42, r * .38, fill=c); T(d, '币', x + r * .44, y + r * .4, r * .5, b, 'mm')
    if k == 'drug': [R(d, x - r * .8, y - r * .7, x + r * .02, y + r * .74, r * .14, fill=c), R(d, x - r * .7, y - r * .88, x - r * .08, y - r * .62, r * .06, fill=c)]; cross(d, x - r * .39, y + r * .08, r * .28, b); P(d, [(x + r * .3, y - r * .1), (x + r * .62, y - r * .32), (x + r * .94, y + r * .5), (x + r * .6, y + r * .74)], fill=c)
    if k == 'drip': R(d, x - r * .4, y - r * .84, x + r * .4, y + r * .16, r * .18, fill=c); R(d, x - r * .28, y - r * .24, x + r * .28, y + r * .04, r * .1, fill=b); L_([(0, .16), (0, .46), (.5, .66), (.62, .86)], .1); E(d, x, y + r * .36, r * .13, fill=c)
    if k == 'office': E(d, x, y - r * .1, r * .4, fill=c); P(d, [(x - r * .72, y + r * .86), (x - r * .5, y + r * .4), (x + r * .5, y + r * .4), (x + r * .72, y + r * .86)], fill=c); dove(d, x - r * .04, y - r * .66, r * .26, c, c, b)
    if k == 'bed': R(d, x - r * .86, y + r * .06, x + r * .86, y + r * .36, r * .06, fill=c); E(d, x - r * .5, y - r * .16, r * .2, fill=c); R(d, x - r * .24, y - r * .2, x + r * .8, y + r * .08, r * .1, fill=c); [L_([(q, .3), (q, .66)], .14) for q in (-.72, .72)]; T(d, 'z', x + r * .1, y - r * .52, r * .5, c, 'mm'); T(d, 'z', x + r * .5, y - r * .74, r * .36, c, 'mm')
    if k == 'snow': [Ln(d, [(x - math.cos(a) * r * .8, y - math.sin(a) * r * .8), (x + math.cos(a) * r * .8, y + math.sin(a) * r * .8)], r * .13, c) for a in (0, 1.047, 2.094)]; [[Ln(d, [(x + math.cos(a) * r * .5, y + math.sin(a) * r * .5), (x + math.cos(a + q) * r * .78, y + math.sin(a + q) * r * .78)], r * .09, c) for q in (-.32, .32)] for a in np.arange(0, 6.2, 1.047)]
    if k == 'flask': P(d, [(x - r * .22, y - r * .8), (x + r * .22, y - r * .8), (x + r * .22, y - r * .2), (x + r * .76, y + r * .8), (x - r * .76, y + r * .8), (x - r * .22, y - r * .2)], fill=c); P(d, [(x - r * .36, y + r * .28), (x + r * .36, y + r * .28), (x + r * .56, y + r * .66), (x - r * .56, y + r * .66)], fill=b); R(d, x - r * .34, y - r * .92, x + r * .34, y - r * .72, r * .04, fill=c)
    if k == 'op': L_([(-.7, .7), (.12, -.12)], .2); P(d, [(x + r * .02, y - r * .02), (x + r * .6, y - r * .84), (x + r * .84, y - r * .56), (x + r * .28, y + r * .22)], fill=c); [E(d, x + q * r * .3 + r * .34, y + r * .62, r * .2, fill=c) for q in (-1, 1)]; [E(d, x + q * r * .3 + r * .34, y + r * .62, r * .1, fill=b) for q in (-1, 1)]
    if k == 'brain': [E(d, x + q * r * .36, y - r * .1, r * .48, r * .6, fill=c) for q in (-1, 1)]; [Ln(d, [(x + q * r * .1, y - r * .4 + i * r * .32), (x + q * r * .5, y - r * .3 + i * r * .32)], r * .08, b) for q in (-1, 1) for i in range(3)]; Ln(d, [(x, y - r * .66), (x, y + r * .48)], r * .08, b)
    if k == 'box': P(d, [(x - r * .8, y - r * .4), (x, y - r * .8), (x + r * .8, y - r * .4), (x + r * .8, y + r * .5), (x, y + r * .86), (x - r * .8, y + r * .5)], fill=c); T(d, '?', x, y + r * .06, r * 1.1, b, 'mm')
    if k == 'dove': dove(d, x - r * .06, y, r * .56, c, c, b)
    if k == 'exit': E(d, x + r * .22, y - r * .62, r * .19, fill=c); L_([(.08, -.3), (-.1, .2)], .3); L_([(.06, -.32), (.46, -.12), (.66, -.3)], .13); L_([(.02, -.32), (-.4, -.24), (-.5, .04)], .13); L_([(-.08, .2), (.3, .42), (.24, .82)], .16); L_([(-.1, .2), (-.34, .54), (-.78, .6)], .16)
def sg(n, w, h, zh, en, k, c=TE, bg=0xffffff):
    im, d = cv(w, h, bg); d.rectangle([0, 0, h * S, h * S], fill=C(c)); ic(d, k, h / 2, h / 2, h * .36, W_, C(c)); T(d, zh, h * 1.2, h * .4, h * .4, C(0x20303a)); T(d, en, h * 1.22, h * .77, h * .17, C(0x6a7a84), 'lm', False); put(n, im)
sg('cl_info', 210, 56, '导诊台', 'Information', 'info'); sg('cl_pay', 210, 56, '挂号收费', 'Registration · Cashier', 'pay', 0xf09a28); sg('cl_drug', 210, 56, '药房', 'Pharmacy', 'drug', 0x2aa85a); sg('cl_drip', 210, 56, '输液区', 'Infusion', 'drip', 0x2f8fd8); sg('cl_office', 210, 56, '院长办公室', "Director's Office", 'office', 0x7a5ad0)
sg('lb_bed', 210, 56, '太平间', 'Mortuary · 午休', 'bed', 0x4a7ab8); sg('lb_cold', 216, 56, '器官冷藏室', 'Organ Storage', 'snow', 0x2fa8c8); sg('lb_lab', 210, 56, '实验室', 'Laboratory', 'flask', 0x4aa84a); sg('lb_op', 210, 56, '手术室', 'Operating Room', 'op', TE); sg('lb_scp', 216, 56, '特殊收容处', 'Containment', 'box', 0x3a4250); sg('lb_mem', 210, 56, '记忆门诊', 'Memory Clinic', 'brain', 0x8a5ad8); sg('lb_squad', 210, 56, '外勤小组', 'Field Unit', 'dove', 0x2a2f40); sg('gg_boss', 300, 56, '咕咕侦探事务所', 'Gugu Detective Agency', 'dove', 0x1f3a5a, 0xf6ecd2); sg('gg_cre', 236, 56, '咕咕火葬场', 'Gugu Crematorium', 'dove', 0x7a3a4a, 0xf6ead8)
im, d = cv(380, 100, 0xffffff); R(d, 8, 8, 92, 92, 10, fill=C(TE)); cross(d, 50, 50, 34, W_, .42); dove(d, 48, 49, 17, C(TE), C(0xffc23a), W_); T(d, '咕咕诊所', 108, 40, 52, C(TE)); T(d, 'GUGU  CLINIC', 111, 81, 18, C(0x5a7a80)); put('cl_name', im)
im, d = cv(76, 34, 0x0f8a4a); ic(d, 'exit', 16, 17, 13, W_, C(0x0f8a4a)); T(d, '安全出口', 32, 12, 10, W_); T(d, 'EXIT', 32, 25, 8, W_); put('cl_exit', im)
im, d = cv(110, 34, 0xc8202a); T(d, '手术中', 55, 16, 24, W_, 'mm'); put('cl_oping', im)
im, d = cv(230, 110, 0x0c1218); d.rectangle([0, 0, 230 * S, 24 * S], fill=C(TE)); T(d, '叫号信息', 10, 12, 13, W_); T(d, '随机开门', 220, 12, 11, W_, 'rm'); T(d, '请  0001  号', 14, 48, 24, C(0xff5a3a)); T(d, '到  诊室  就诊', 14, 78, 18, C(0x5af08a)); T(d, '等候 0 人', 216, 78, 13, C(0xffd23a), 'rm'); T(d, '过号请重新咕一声', 14, 100, 9, C(0x9ab0b8)); put('cl_queue', im)
im, d = cv(150, 200, 0xffffff); d.rectangle([0, 0, 150 * S, 34 * S], fill=C(TE)); T(d, '楼层索引', 12, 17, 17, W_); T(d, 'DIRECTORY', 140, 18, 9, W_, 'rm', False)                 # 楼层索引：地下一层用胶带贴掉了
T(d, '3F', 12, 50, 24, C(0x7a5ad0)); T(d, '院长办公室', 54, 50, 12.5, K_); Ln(d, [(10, 65), (140, 65)], 1, C(0xc8d4d8)); T(d, '1F', 12, 82, 24, C(TE)); [T(d, t, 54, 76 + k * 15.4, 11, K_) for k, t in enumerate(('导诊台', '挂号收费', '药房 · 输液区', '电梯 · 楼梯'))]; Ln(d, [(10, 132), (140, 132)], 1, C(0xc8d4d8)); T(d, 'B1', 12, 152, 26, C(0x8a98a0)); [T(d, t, 54, 142 + k * 16, 11, C(0x8a98a0)) for k, t in enumerate(('仓库', '（真的是仓库）'))]; P(d, [(44, 176), (146, 170), (147, 188), (45, 194)], fill=C(0xffe27a)); T(d, '闲人免进', 95, 182, 12, K_, 'mm'); put('cl_dir', im)
im, d = cv(150, 200, 0xffffff); d.rectangle([0, 0, 150 * S, 34 * S], fill=C(0xf09a28)); T(d, '收费公示', 12, 17, 17, W_); T(d, '单位：熊猫币', 141, 18, 8, W_, 'rm', False); [(T(d, a_, 12, 54 + k * 20, 12, K_), T(d, b_, 138, 54 + k * 20, 12, C(0xd8323a), 'rm')) for k, (a_, b_) in enumerate((('挂号', '1'), ('打吊针', '2'), ('测血压（低）', '1'), ('隔夜奶茶', '0'), ('记忆套餐', '面议'), ('好评', '免费'), ('差评', '不受理')))]; put('cl_price', im)
im = grad(150, 200, [(0, 0xe8f6f4), (1, 0xc8e4f4)]); d = D(im); d.rectangle([0, 0, 150 * S, 30 * S], fill=C(0x7a5ad0)); T(d, '医师介绍', 12, 15, 15, W_); E(d, 75, 96, 30, 33, fill=C(0xf4f0fa)); P(d, [(28, 150), (44, 124), (106, 124), (122, 150)], fill=W_); E(d, 75, 98, 20, 22, fill=C(0xffe6da)); P(d, [(53, 96), (58, 74), (92, 74), (97, 96), (84, 84), (72, 90), (62, 84)], fill=C(0xf4f0fa)); [E(d, 75 + q * 9, 101, 2.6, 3.6, fill=C(0x7a5ad0)) for q in (-1, 1)]; Ln(d, [(70, 111), (75, 113.5), (80, 111)], 1.4, C(0xc86a7a)); dove(d, 73, 58, 12, W_, C(0xffa02a)); cross(d, 104, 138, 6, C(TE)); T(d, '露蒂丝  院长', 75, 162, 15, K_, 'mm'); T(d, '良心的人类医生', 75, 178, 11, C(0x5a4a8a), 'mm'); T(d, '专治低血压 · 出诊随机', 75, 191, 8.5, C(0x5a6a74), 'mm'); put('cl_doctor', im)
im, d = cv(150, 200, 0xffffff); d.rectangle([0, 0, 150 * S, 34 * S], fill=C(0x2f8fd8)); T(d, '七步洗手法', 12, 17, 17, W_)
for k, t in enumerate('内外夹弓大立腕'): x, y = (28 + k % 3 * 47, 62 + k // 3 * 48) if k < 6 else (75, 158); E(d, x, y, 19, fill=C(0xd8eefa)); [E(d, x + q * 5 - 1, y + 3, 5, 9, fill=C(0xffd8b8)) for q in (-1, 1)]; [E(d, x - 9 + q * 7, y - 8 - (q % 2) * 4, 2.6, fill=C(0x7ac0f0)) for q in range(4)]; E(d, x + 13, y + 13, 8, fill=C(0x2f8fd8)); T(d, t, x + 13, y + 12.4, 10, W_, 'mm')
T(d, '洗完再咕', 75, 190, 9, C(0x5a6a74), 'mm'); put('cl_wash', im)
im, d = cv(200, 66, 0xffffff); [(E(d, 33 + k * 66, 27, 21, fill=C(0xd8232a)), E(d, 33 + k * 66, 27, 16.5, fill=W_)) for k in range(3)]; R(d, 22, 24, 42, 30, 1, fill=K_); [Ln(d, [(36, 21), (39, 15)], 1.6, C(0x8a98a0))]; P(d, [(88, 23), (94, 23), (103, 15), (103, 39), (94, 31), (88, 31)], fill=K_); Ln(d, [(107, 20), (109, 27), (107, 34)], 2, K_); [E(d, 165 + math.cos(a) * 7, 27 + math.sin(a) * 7, 4, fill=C(0xffb81e)) for a in np.arange(0, 6.2, 1.25)]; E(d, 165, 27, 4, fill=C(0xffe27a)); [Ln(d, [(21 + k * 66, 15), (45 + k * 66, 39)], 4, C(0xd8232a)) for k in range(3)]; [T(d, t, 33 + k * 66, 57, 10, K_, 'mm') for k, t in enumerate(('禁止吸烟', '保持安静', '禁止差评'))]; put('cl_ban', im)
im, d = cv(190, 56, 0xffffff); d.rectangle([0, 0, 190 * S, 56 * S], outline=C(TE), width=2 * S); T(d, '中文 / 日本語 / English  均可就诊', 95, 18, 11, C(TE), 'mm'); T(d, '营业时间：随机', 95, 39, 13, K_, 'mm'); put('cl_hours', im)
im, d = cv(300, 34, 0xffc81e); [P(d, [(k * 24 - 12, 0), (k * 24, 0), (k * 24 - 34, 34), (k * 24 - 46, 34)], fill=K_) for k in range(0, 16)]; R(d, 86, 4, 214, 30, 3, fill=C(0xffc81e)); T(d, '闲人免进', 150, 16.5, 19, K_, 'mm'); put('cl_keep', im)

im, d = cv(120, 24, 0xffffff); T(d, 'Lovely', 60, 11, 20, C(0xff4f8a), 'mm'); put('lovely', im)

# ---------- 神社：匾额、奉納、授与所、参拜的规矩（排在最后一组，前面的位置不受影响） ----------
LATE2 = len(items)
def FS(px): return ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc', round(px * S), index=2)
def TS(d, t, x, y, px, c=K_): d.text((x * S, y * S), t, font=FS(px), fill=c, anchor='mm')
im, d = cv(72, 128, 0x2a1a14); d.rectangle([3 * S, 3 * S, 69 * S, 125 * S], outline=C(0xe8b84a), width=2 * S); [TS(d, ch, 36, 22 + i * 28, 27, C(0xffd873)) for i, ch in enumerate('鎮守神社')]; put('sh_name', im)
im, d = cv(170, 64, 0, 0); [TS(d, ch, 45 + i * 80, 31, 54, C(0x2a1810)) for i, ch in enumerate('奉納')]; put('sh_hono', im)
im, d = cv(230, 44, 0xf4e4c4); d.rectangle([2 * S, 2 * S, 228 * S, 42 * S], outline=C(0x8a4a2a), width=S); TS(d, '御神籤', 64, 21, 28, C(0xb8281e)); TS(d, '御守', 176, 21, 28, C(0x2a1810)); E(d, 124, 22, 2.6, fill=C(0x8a4a2a)); put('sh_shop', im)
im, d = cv(150, 170, 0xe8c890); d.rectangle([3 * S, 3 * S, 147 * S, 167 * S], outline=C(0x8a5a34), width=2 * S); TS(d, '参拜', 75, 25, 25, C(0xb8281e)); Ln(d, [(22, 45), (128, 45)], 1.4, C(0x8a5a34)); [TS(d, t, 75, 68 + i * 36, 27) for i, t in enumerate(('二礼', '二拍手', '一礼'))]; put('sh_rule', im)
im, d = cv(30, 44, 0xfff8ea); [TS(d, ch, 15, 13 + i * 18, 16, C(0x2a1810)) for i, ch in enumerate('御守')]; put('sh_mamori', im)

# ---------- 家里二楼三台游戏机的灯牌和待机画面（再往后排一组） ----------
LATE3 = len(items)
def marquee(n, t, bg, bg2, fg, ol): im = grad(256, 58, [(0, bg), (1, bg2)]); d = D(im); f = ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', 42 * S, index=2); [P(d, [(128 + math.cos(a) * 300, 29 + math.sin(a) * 300), (128, 29), (128 + math.cos(a + .1) * 300, 29 + math.sin(a + .1) * 300)], fill=C(bg2)) for a in np.arange(0, 6.2, .2)]; d.text((128 * S, 28 * S), t, font=f, fill=C(fg), anchor='mm', stroke_width=5 * S, stroke_fill=C(ol)); put(n, im)
marquee('mq_taiko', '咚咚太鼓', 0xffc82a, 0xffab1e, 0xe8301e, 0xffffff); marquee('mq_mai', '音乐转盘', 0xff7ac0, 0xff5aae, 0xffffff, 0x4a2a8a); marquee('mq_race', '极速赛车', 0x1c2a6a, 0x24388a, 0xffe23a, 0xd8281e)
im = grad(240, 140, [(0, 0xffb84a), (1, 0xff6a3a)]); d = D(im); [E(d, 20 + i * 34, 20 + (i % 2) * 14, 9, fill=C([0xffffff, 0xffe08a, 0xffd0d8][i % 3])) for i in range(7)]; R(d, 0, 46, 240, 98, fill=C(0x2a2028)); R(d, 0, 49, 240, 95, fill=C(0x4a3e48)); R(d, 0, 46, 48, 98, fill=C(0xd8301e)); E(d, 72, 72, 21, fill=C(0x8a7e88)); E(d, 72, 72, 17, fill=C(0x5a4e58))
for x, r, c in ((72, 15, 0xf04a2a), (110, 15, 0x4ab8e0), (144, 15, 0xf04a2a), (186, 21, 0xf04a2a), (228, 15, 0x4ab8e0)): E(d, x, 72, r + 2.4, fill=W_); E(d, x, 72, r, fill=C(c)); [E(d, x + q * r * .36, 70, r * .13, fill=K_) for q in (-1, 1)]; E(d, x, 72 + r * .3, r * .18, r * .13, fill=K_)
E(d, 24, 72, 18, fill=C(0xfff2dc)); d.ellipse([6 * S, 54 * S, 42 * S, 90 * S], outline=C(0xf0a020), width=4 * S); panda(d, 60, 122, 15); panda(d, 180, 122, 15); [E(d, x, 121, 12, 14, fill=C(0xf0402a)) for x in (100, 120, 140)]; put('scr_taiko', im)
im = Image.new('RGBA', (220 * S, 220 * S), (0, 0, 0, 0)); d = D(im); E(d, 110, 110, 109, fill=C(0x3a1a78)); E(d, 110, 110, 86, fill=C(0x6a2ab0)); E(d, 110, 110, 56, fill=C(0xa04ae0)); d.ellipse([12 * S, 12 * S, 208 * S, 208 * S], outline=W_, width=3 * S)
for i in range(6): a = math.radians(i * 60); E(d, 110 + math.cos(a) * 98, 110 + math.sin(a) * 98, 6, fill=W_); r_ = (98, 62, 80, 98, 58, 76)[i]; x, y = 110 + math.cos(a) * r_, 110 + math.sin(a) * r_; c = [0xff5a9a, 0xffc824, 0xff5a9a, 0x3ab4ff, 0xffc824, 0xff5a9a][i]; (E(d, x, y, 17, fill=W_), E(d, x, y, 14.5, fill=C(c)), E(d, x, y, 6.5, fill=C(0x5a2aa0))) if i != 3 else (star(d, x, y, 21, W_), star(d, x, y, 16.5, C(c)))
panda(d, 110, 114, 27); put('scr_mai', im)
im = grad(240, 140, [(0, 0xff7a4a), (.42, 0xffd88a), (.43, 0x3a8a5a), (1, 0x2a6a4a)]); d = D(im); E(d, 176, 46, 18, fill=C(0xfff2c0)); P(d, [(0, 60), (40, 32), (84, 60)], fill=C(0x7a4a8a)); P(d, [(54, 60), (100, 40), (150, 60)], fill=C(0x5a3a7a)); P(d, [(104, 60), (136, 60), (250, 140), (-10, 140)], fill=C(0x3a3e4a)); [P(d, [(120 - w_ * .5, y0), (120 + w_ * .5, y0), (120 + w1 * .5, y1), (120 - w1 * .5, y1)], fill=W_) for y0, y1, w_, w1 in ((64, 70, 1.6, 2.4), (76, 86, 3, 5), (96, 114, 6, 9))]
[P(d, [(120 + q * (16 + 114 * k), 60 + 80 * k), (120 + q * (18 + 126 * k), 60 + 80 * k), (120 + q * (18 + 126 * (k + .1)), 60 + 80 * (k + .1)), (120 + q * (16 + 114 * (k + .1)), 60 + 80 * (k + .1))], fill=C([0xe8301e, 0xffffff][int(k * 10) % 2])) for q in (-1, 1) for k in np.arange(0, 1, .1)]
R(d, 82, 104, 158, 128, 7, fill=C(0xe8281e)); P(d, [(94, 105), (104, 88), (136, 88), (146, 105)], fill=C(0xc81e18)); P(d, [(100, 104), (107, 92), (133, 92), (140, 104)], fill=C(0x2a3a5a)); [R(d, x, 122, x + 15, 136, 3, fill=K_) for x in (84, 141)]; [R(d, x, 108, x + 13, 115, 2, fill=C(0xffe08a)) for x in (86, 141)]; R(d, 78, 82, 162, 87, 2, fill=C(0xffc81e)); R(d, 8, 8, 78, 26, 3, fill=C(0x1c1c2a)); P(d, [(14, 17), (24, 11), (24, 23)], fill=C(0xffe23a)); [R(d, 30 + i * 9, 12, 36 + i * 9, 22, 1, fill=C([0x5aff8a, 0x5aff8a, 0xffe23a, 0xffe23a, 0xff5a3a][i])) for i in range(5)]; put('scr_race', im)

# ---------- 店铺名字、夏日祭摊位、客房门牌（再往后排一组） ----------
LATE4 = len(items)
def SS(px): return ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', round(px * S), index=2)
def shopname(n, t): im, d = cv(42 * len(t) + 8, 46, 0, 0); d.text((im.width / 2, im.height / 2 - S), t, font=SS(38), fill=W_, anchor='mm', stroke_width=round(2.6 * S), stroke_fill=C(0x241a2c)); put(n, im)
for n_, t_ in dict(nm_ramen='拉面', nm_barber='理发店', nm_drug='药妆店', nm_toys='玩具店', nm_flower='花店', nm_books='旧书店', nm_record='唱片店', nm_cafe='咖啡店', nm_taiyaki='鲷鱼烧', nm_claw='抓娃娃', nm_zakka='杂货店', nm_metro='地铁站', nm_mall='商店街').items(): shopname(n_, t_)
def gfish(d, x, y, r, c, fl=1, c2=0xffd0a0):
    """金鱼：圆身子、大裙摆尾巴；fl=1 头朝左"""
    k = lambda a, b: (x + fl * a * r, y + b * r); P(d, [k(.7, -.1), k(1.9, -1.0), k(1.65, -.25), k(2.1, .2), k(1.6, .45), k(1.75, 1.05), k(.7, .25)], fill=C(c2)); P(d, [k(.7, -.06), k(1.6, -.72), k(1.45, -.18), k(1.75, .16), k(1.4, .3), k(1.45, .74), k(.7, .2)], fill=C(c)); P(d, [k(-.2, -.6), k(.35, -1.15), k(.65, -.5)], fill=C(c)); P(d, [k(-.1, .5), k(.35, 1.0), k(.4, .42)], fill=C(c2)); E(d, x, y, r, r * .72, fill=C(c)); E(d, x - fl * r * .1, y + r * .3, r * .62, r * .34, fill=C(c2)); E(d, x - fl * r * .58, y - r * .16, r * .2, fill=W_); E(d, x - fl * r * .62, y - r * .16, r * .11, fill=K_)
def stallsign(n, t, bg, w, fn, x): im, d = cv(w, 62, bg); d.rectangle([3 * S, 3 * S, (w - 3) * S, 59 * S], outline=C(0xfff2d0), width=2 * S); fn(d); d.text((x * S, 30 * S), t, font=SS(42), fill=C(0xfff6dc), anchor='mm', stroke_width=round(2.4 * S), stroke_fill=C(0x3a1420)); put(n, im)
stallsign('st_fish', '捞金鱼', 0x1f7ac8, 268, lambda d: (gfish(d, 38, 31, 17, 0xff4a2a), gfish(d, 232, 31, 17, 0xff4a2a, -1)), 134)
stallsign('st_shoot', '射击', 0xc8302a, 216, lambda d: [(E(d, x, 31, 21, fill=W_), E(d, x, 31, 15, fill=C(0xe83a2a)), E(d, x, 31, 9, fill=W_), E(d, x, 31, 4, fill=C(0xe83a2a))) for x in (32, 184)], 108)
stallsign('st_mask', '面具', 0x2f8a5a, 216, lambda d: [panda(d, x, 34, 18) for x in (32, 184)], 108)
def plate(n, t, c): im, d = cv(26 * len(t) + 22, 34, 0xf6e6c8); d.rectangle([S, S, im.width - S - 1, 33 * S], outline=C(0x8a5a34), width=round(1.6 * S)); E(d, 9, 17, 3.4, fill=C(c)); d.text((im.width / 2 + 5 * S, 16.4 * S), t, font=SS(22), fill=C(0x3a2418), anchor='mm'); put(n, im)
plate('pl_kaoru', '海月薰', 0x3f9ae0); plate('pl_0', '客房 松', 0x3a8a4a); plate('pl_1', '客房 竹', 0x8aba3a); plate('pl_2', '客房 梅', 0xe8607a); plate('pl_wing', '客房', 0xf0a030)
plate('pl_rcp', '接待处', 0x3a8a7a); plate('pl_det', '侦探办公室', 0xc88a2a); plate('pl_arc', '档案室', 0x5a7ab0); plate('pl_par', '会客室', 0xc8603a); plate('pl_drk', '暗房', 0xd83a3a)
plate('pl_lift', '电梯', 0x22a89a); plate('pl_stair', '楼梯', 0x3a8a4a)
im, d = cv(170, 34, 0x3a2418); d.rectangle([S, S, im.width - S - 1, 33 * S], outline=C(0xf0c860), width=round(1.6 * S)); d.text((im.width / 2, 16.4 * S), '院长  露蒂丝', font=SS(22), fill=C(0xffdf8a), anchor='mm'); put('pl_boss', im)      # 桌上的名牌
def led(n, t): im, d = cv(56, 34, 0x14161e); d.text((im.width / 2, 16.4 * S), t, font=SS(24), fill=C(0xffb04a), anchor='mm'); put(n, im)
led('led_1', '1F'); led('led_3', '3F')

# ---------- 院长办公室的指路、海边栈桥、站里的钢琴（再往后排一组） ----------
LATE5 = len(items)
def arrow_(d, x, y, r, c, s=1): P(d, [(x + s * r, y), (x - s * r * .1, y - r * .8), (x - s * r * .1, y - r * .3), (x - s * r, y - r * .3), (x - s * r, y + r * .3), (x - s * r * .1, y + r * .3), (x - s * r * .1, y + r * .8)], fill=c)
for n_, s_ in (('fg_office_r', 1), ('fg_office_l', -1)): im, d = cv(196, 50, 0x5a3ab0); d.rectangle([2 * S, 2 * S, 194 * S, 48 * S], outline=C(0xf0c860), width=round(1.6 * S)); T(d, '院长办公室', 98 - s_ * 17, 24, 27, W_, 'mm'); arrow_(d, 98 + s_ * 76, 25, 13, C(0xffdf8a), s_); put(n_, im)
im, d = cv(250, 74, 0x5a3ab0); d.rectangle([3 * S, 3 * S, 247 * S, 71 * S], outline=C(0xf0c860), width=2 * S); ic(d, 'office', 36, 37, 21, C(0xffdf8a), C(0x5a3ab0)); T(d, '院长办公室', 68, 29, 33, W_); T(d, "Director's Office", 69, 57, 11.5, C(0xffdf8a), 'lm', False); put('pl_office', im)
def fishy(d, x, y, r, c, s=1): E(d, x, y, r, r * .52, fill=c); P(d, [(x + s * r * .8, y), (x + s * r * 1.55, y - r * .55), (x + s * r * 1.55, y + r * .55)], fill=c); E(d, x - s * r * .5, y - r * .12, r * .11, fill=W_)
def pengy(d, x, y, r): E(d, x, y, r * .7, r, fill=C(0x35507e)); E(d, x, y + r * .22, r * .48, r * .7, fill=W_); [E(d, x + q * r * .25, y - r * .4, r * .09, fill=K_) for q in (-1, 1)]; P(d, [(x - r * .13, y - r * .22), (x + r * .13, y - r * .22), (x, y - r * .02)], fill=C(0xffa02a)); [E(d, x + q * r * .3, y + r * .98, r * .24, r * .11, fill=C(0xffa02a)) for q in (-1, 1)]
im, d = cv(170, 46, 0xf6fbff); d.rectangle([2 * S, 2 * S, 168 * S, 44 * S], outline=C(0x2f7ab0), width=round(1.8 * S)); T(d, '海边栈桥', 85, 22, 30, C(0x1f5a8a), 'mm'); put('pr_name', im)
im, d = cv(150, 46, 0x2f8fc8); fishy(d, 27, 23, 12, W_); T(d, '钓鱼处', 97, 22, 28, W_, 'mm'); put('pr_fish', im)
im, d = cv(196, 96, 0x1f3a6a); d.rectangle([3 * S, 3 * S, 193 * S, 93 * S], outline=C(0xffe08a), width=2 * S); pengy(d, 32, 46, 27); T(d, '企鹅观察处', 124, 33, 24, W_, 'mm'); T(d, '请小声　不要开闪光灯', 124, 66, 11.5, C(0xffe08a), 'mm'); put('pr_peng', im)
im, d = cv(250, 48, 0x2f9a86); fishy(d, 24, 24, 11, C(0xfff6dc)); T(d, '栈桥小卖部', 122, 23, 30, C(0xfff6dc), 'mm'); E(d, 228, 24, 11, fill=C(0xffc83a)); T(d, '币', 228, 23.4, 13, C(0x8a5a1a), 'mm'); put('pr_kiosk', im)
im, d = cv(170, 46, 0xfff6e4); d.rectangle([2 * S, 2 * S, 168 * S, 44 * S], outline=C(0xf08a3a), width=round(1.8 * S)); T(d, '请随意弹奏', 85, 22, 28, C(0x3a2a24), 'mm'); put('pn_free', im)

def main():
    pad = 3; L = list(items.items()); o = sorted(L[:LATE], key=lambda t: -t[1].height) + [None] + sorted(L[LATE:LATE2], key=lambda t: -t[1].height) + [None] + sorted(L[LATE2:LATE3], key=lambda t: -t[1].height) + [None] + sorted(L[LATE3:LATE4], key=lambda t: -t[1].height) + [None] + sorted(L[LATE4:LATE5], key=lambda t: -t[1].height); sheet = Image.new('RGBA', (A, A), (0, 0, 0, 0)); x = y = pad; sh = 0; J = {}
    for q in o:
        if q is None: x = pad; y += sh + pad * 2; sh = 0; continue
        n, im = q
        w, h = im.width // S, im.height // S; q = im.resize((w, h), Image.LANCZOS)
        if x + w + pad > A: x = pad; y += sh + pad * 2; sh = 0
        assert y + h + pad < A, '图集满了'
        # 边缘外扩，防止 mip 混色
        for dx in range(-pad, pad + 1, pad):
            for dy in range(-pad, pad + 1, pad): sheet.paste(q, (x + dx, y + dy))
        sheet.paste(q, (x, y)); J[n] = [round(v, 5) for v in ((x + .5) / A, (y + .5) / A, (x + w - .5) / A, (y + h - .5) / A)] + [w, h]; x += w + pad * 2; sh = max(sh, h)
    # 最后一组塞进前面排剩的空当里（图集已经排到底了）
    occ = np.zeros((A // 4, A // 4), bool)
    for u0, v0, *_, w, h in J.values(): a_, b_ = int(u0 * A) - pad - 1, int(v0 * A) - pad - 1; occ[max(0, b_ // 4):(b_ + h + pad * 2 + 6) // 4 + 1, max(0, a_ // 4):(a_ + w + pad * 2 + 6) // 4 + 1] = True
    for n, im in sorted(L[LATE5:], key=lambda t: -t[1].width * t[1].height):
        w, h = im.width // S, im.height // S; q = im.resize((w, h), Image.LANCZOS); cw, ch = (w + pad * 2) // 4 + 2, (h + pad * 2) // 4 + 2; I = np.pad(occ.astype(np.int32).cumsum(0).cumsum(1), ((1, 0), (1, 0))); fr = I[ch:, cw:] - I[:-ch, cw:] - I[ch:, :-cw] + I[:-ch, :-cw]; at = np.argwhere(fr == 0); assert len(at), '图集满了 ' + n
        x, y = int(at[0][1]) * 4 + pad, int(at[0][0]) * 4 + pad; occ[at[0][0]:at[0][0] + ch, at[0][1]:at[0][1] + cw] = True
        for dx in range(-pad, pad + 1, pad):
            for dy in range(-pad, pad + 1, pad): sheet.paste(q, (x + dx, y + dy))
        sheet.paste(q, (x, y)); J[n] = [round(v, 5) for v in ((x + .5) / A, (y + .5) / A, (x + w - .5) / A, (y + h - .5) / A)] + [w, h]
    f = os.path.join(ROOT, 'public/interlude/mat/decals.webp'); sheet.save(f, quality=88, method=6); json.dump(J, open(os.path.join(HERE, 'decals.json'), 'w')); print(len(J), '用到高度', y + sh, os.path.getsize(f) // 1024, 'KB')
    sheet.convert('RGB').crop((0, 0, A, min(A, y + sh + 8))).save('/tmp/decals_preview.png') if os.environ.get('PREVIEW') else None
main()
