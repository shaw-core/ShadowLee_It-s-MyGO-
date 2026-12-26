"""贴花图集：海报、招牌、商品、屏幕、窗景……只有图形，没有文字。
输出 public/interlude/mat/decals.webp（2048²，带透明）和 decals.json（名字 → uv 矩形）。
海报里的人物/熊猫图来自粉丝站「沙按钮」（已获二创授权，见 README）。"""
import json, math, os, zlib
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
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
im, d = cv(70, 60, 0, 0); P(d, [(6, 18), (35, 3), (64, 18), (64, 57), (6, 57)], fill=C(0xe2bd86)); panda(d, 35, 38, 12); put('ema0', im)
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


def main():
    pad = 3; o = sorted(items.items(), key=lambda t: -t[1].height); sheet = Image.new('RGBA', (A, A), (0, 0, 0, 0)); x = y = pad; sh = 0; J = {}
    for n, im in o:
        w, h = im.width // S, im.height // S; q = im.resize((w, h), Image.LANCZOS)
        if x + w + pad > A: x = pad; y += sh + pad * 2; sh = 0
        assert y + h + pad < A, '图集满了'
        # 边缘外扩，防止 mip 混色
        for dx in range(-pad, pad + 1, pad):
            for dy in range(-pad, pad + 1, pad): sheet.paste(q, (x + dx, y + dy))
        sheet.paste(q, (x, y)); J[n] = [round(v, 5) for v in ((x + .5) / A, (y + .5) / A, (x + w - .5) / A, (y + h - .5) / A)] + [w, h]; x += w + pad * 2; sh = max(sh, h)
    f = os.path.join(ROOT, 'public/interlude/mat/decals.webp'); sheet.save(f, quality=88, method=6); json.dump(J, open(os.path.join(HERE, 'decals.json'), 'w')); print(len(J), '用到高度', y + sh, os.path.getsize(f) // 1024, 'KB')
    sheet.convert('RGB').crop((0, 0, A, min(A, y + sh + 8))).save('/tmp/decals_preview.png') if os.environ.get('PREVIEW') else None
main()
