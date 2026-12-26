"""间章的 PBR 贴图：全部由程序生成（没有外部素材），四边无缝。
每种材质两张 WebP：<name>_c（底色，sRGB）和 <name>_n（R=法线X G=法线Y B=粗糙度，线性）。
用法：python textures.py [材质名…]   输出到 public/interlude/mat/
"""
import os, sys, zlib
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'public', 'interlude', 'mat')
N = 1024
yy, xx = np.mgrid[0:N, 0:N].astype(np.float32) / N


def rng(s): return np.random.default_rng(zlib.crc32(str(s).encode()))
def sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, t):
    t = np.asarray(t)
    if t.ndim == 2: t = t[..., None]
    return np.asarray(a) * (1 - t) + np.asarray(b) * t
def col(h): return np.array([(h >> 16 & 255), (h >> 8 & 255), h & 255], np.float32) / 255
def norm(a): a = a - a.min(); return a / max(a.max(), 1e-9)
def blur(a, s): return gaussian_filter(a, s, mode='wrap')


def spec(seed, beta=1.0, lo=0.0, hi=1e9, ax=1.0, ay=1.0):
    """频谱噪声：幂律 1/f^beta，只留 [lo, hi] 频段；ax/ay 拉伸方向。输出均值 0、标准差 1。"""
    r = rng(seed); f = np.fft.fft2(r.standard_normal((N, N)))
    fx = np.fft.fftfreq(N) * N * ax; fy = np.fft.fftfreq(N)[:, None] * N * ay
    k = np.sqrt(fx ** 2 + fy ** 2); k[0, 0] = 1
    amp = k ** -beta * (k >= lo) * (k <= hi); amp[0, 0] = 0
    a = np.real(np.fft.ifft2(f * amp)); return ((a - a.mean()) / a.std()).astype(np.float32)


def worley(seed, n, k=2, jitter=1.0, sx=1.0):
    r = rng(seed); g = int(np.sqrt(n)); p = []
    for i in range(g):
        for j in range(g): p.append(((i + .5 + (r.random() - .5) * jitter) / g, (j + .5 + (r.random() - .5) * jitter) / g))
    p = np.array(p); allp = np.concatenate([p + (dx, dy) for dx in (-1, 0, 1) for dy in (-1, 0, 1)])
    d, i = cKDTree(allp * (sx, 1)).query(np.stack([xx.ravel() * sx, yy.ravel()], 1), k=k, workers=-1)
    return d.reshape(N, N, k).astype(np.float32), (i % len(p)).reshape(N, N, k)


def bricks(cols, rows, gap, shift=0.5, bevel=0.004, seed=0, jitter=0.0):
    """砖/板布局：返回 (高度 0..1 带倒角, 每块随机数, 块内坐标 u v, 块编号)"""
    v = yy * rows; r = np.floor(v).astype(int); off = (r * shift) % 1.0
    if jitter: off = off + rng(seed).random(rows)[r % rows] * jitter
    u = xx * cols + off; c = np.floor(u).astype(int) % cols
    fu, fv = u - np.floor(u), v - np.floor(v)
    du = np.minimum(fu, 1 - fu) / cols; dv = np.minimum(fv, 1 - fv) / rows
    d = np.minimum(du, dv) - gap / 2
    ident = c + r * cols
    rnd = rng(seed + 1 if isinstance(seed, int) else seed).random((cols * rows, 4)).astype(np.float32)[ident]
    return sm(0, bevel, d), rnd, fu, fv, ident


def save(name, alb, h, rough, strength=1.0, size=None, qc=84, qn=88):
    """h：高度，单位是“贴图宽度的比例”×1000；strength 放大法线"""
    os.makedirs(OUT, exist_ok=True)
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .5; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * .5
    s = strength * N / 1000.0
    nx, ny = -gx * s, gy * s; nz = np.ones_like(nx); l = np.sqrt(nx ** 2 + ny ** 2 + 1)
    n = np.stack([nx / l * .5 + .5, ny / l * .5 + .5, np.broadcast_to(np.clip(rough, 0.03, 1), nx.shape)], -1)
    im = Image.fromarray((np.clip(alb, 0, 1) * 255 + .5).astype(np.uint8)); im2 = Image.fromarray((np.clip(n, 0, 1) * 255 + .5).astype(np.uint8))
    if size: im = im.resize((size, size), Image.LANCZOS); im2 = im2.resize((size, size), Image.LANCZOS)
    im.save(f'{OUT}/{name}_c.webp', quality=qc, method=6); im2.save(f'{OUT}/{name}_n.webp', quality=qn, method=6)
    avg = (np.asarray(im, np.float32) / 255); lin = np.where(avg <= .04045, avg / 12.92, ((avg + .055) / 1.055) ** 2.4).reshape(-1, 3).mean(0)
    AVG[name] = [round(float(x), 4) for x in lin]
    print(name, os.path.getsize(f'{OUT}/{name}_c.webp') // 1024, os.path.getsize(f'{OUT}/{name}_n.webp') // 1024, 'KB')


AVG = {}
T = {}
def tex(f): T[f.__name__] = f; return f


def woodgrain(seed, fu, scale=1.0, along='x'):
    """木纹：长向拉伸的噪声 + 年轮扭曲"""
    a, b = (1, .06) if along == 'y' else (.06, 1)
    # ax 小 → 该方向频率低（拉长）
    fine = spec(f'{seed}f', 0.7, 30, 400, 1 / a if along == 'x' else 1, 1 if along == 'x' else 1 / b * .06 / .06)
    return fine


@tex
def floor():        # 橡木地板：长条，2.4 m 一张
    H, rnd, fu, fv, ident = bricks(2, 14, 0.0016, 0, 0.0022, 11, 1.0)
    r = rng('fl'); warp = spec('fw', 1.6, 1, 24, 6, 1) * .5
    phase = rnd[..., 1] * 40
    ring = np.sin((yy * 14 * 5.2 + warp * 1.9 + phase + spec('fw2', 1.3, 2, 40, 9, 1) * .35) * 2 * np.pi * .55)
    fine = spec('fg', 0.55, 40, 500, 14, 1); pores = np.clip(spec('fp', 0.25, 90, 512, 16, 1) - 1.55, 0, 2)
    base = mix(col(0xc99561), col(0xb27a48), rnd[..., 0]); base = mix(base, col(0xd9ab78), np.clip(rnd[..., 2] - .55, 0, 1) * 1.2)
    a = base * (1 + .055 * ring + .035 * fine)[..., None]; a = mix(a, col(0x7a4c28), np.clip(pores * .42, 0, .55))
    a = mix(col(0x4a2d18), a, sm(0, .75, H))
    h = H * 1.3 + fine * .03 - pores * .12 + rnd[..., 3] * .25
    save('floor', a, h, .34 + .05 * fine + .1 * rnd[..., 1] + pores * .15 + (1 - H) * .4, .9)


@tex
def wood():         # 家具木料（浅色，可染色）
    warp = spec('w1', 1.7, 1, 16, 5, 1)
    ring = np.sin((yy * 9 + warp * .55 + spec('w1b', 1.3, 3, 60, 10, 1) * .06) * 2 * np.pi)
    fine = spec('w2', .55, 40, 500, 14, 1); pores = np.clip(spec('w3', .25, 100, 512, 18, 1) - 1.7, 0, 2)
    v = .86 + .045 * ring + .03 * fine - pores * .16
    a = np.stack([v, v * (.965 - .012 * ring), v * (.91 - .025 * ring)], -1)
    save('wood', a, fine * .035 - pores * .1 + ring * .03, .46 + fine * .04 + pores * .1, .9)


@tex
def plaster():      # 室内墙：细颗粒壁纸
    a = spec('p1', .5, 30, 420); b = spec('p2', 1.6, 1, 10)
    v = .93 + a * .008 + b * .008
    save('plaster', np.stack([v, v * .995, v * .985], -1), a * .055, .86 + a * .02, 1, 512)


@tex
def stucco():       # 外墙灰泥
    a = spec('s1', .9, 12, 300); b = spec('s2', 1.7, 1, 8); d, _ = worley('s3', 3600, 1)
    v = .9 + a * .018 + b * .018
    h = a * .16 - sm(0, .012, d[..., 0]) * .12
    save('stucco', np.stack([v, v * .99, v * .97], -1), h, .9 + a * .02, 1)


@tex
def siding():       # 横向外墙挂板，1.6 m 一张 8 条
    v = yy * 8; f = v - np.floor(v); g = spec('sd', .6, 20, 300, 5, 1); b = spec('sd2', 1.7, 1, 8)
    h = (1 - f) * .0 + f * 2.2 * 1.0; edge = sm(.0, .05, f) * sm(1, .965, f)
    c = .9 + g * .012 + b * .012; c = c * (.62 + .38 * edge)
    save('siding', np.stack([c, c * .995, c * .98], -1), h * .9 + edge * 1.6 + g * .05, .66 + g * .03 + (1 - edge) * .2, .8)


@tex
def tile():         # 方瓷砖，1 m 一张 5×5
    H, rnd, *_ = bricks(5, 5, .008, 0, .006, 21); w = spec('t1', 1.8, 1, 14)
    v = .93 + (rnd[..., 0] - .5) * .035 + w * .006
    a = mix(col(0xa7a39c), np.stack([v, v * 1.0, v * .995], -1), sm(0, .6, H))
    save('tile', a, H * 2.2 + w * .03, mix2(.75, .13 + rnd[..., 1] * .05 + w * .01, sm(0, .5, H)), .9)


def mix2(a, b, t): return a * (1 - t) + b * t


@tex
def smalltile():    # 小方砖马赛克（浴室、鸟居手水、老地铁）
    H, rnd, *_ = bricks(16, 16, .0085, 0, .004, 23); w = spec('t3', 1.6, 2, 30)
    v = .9 + (rnd[..., 0] - .5) * .1
    a = mix(col(0x8f8c86), np.stack([v, v, v * .99], -1), sm(0, .6, H))
    save('smalltile', a, H * 1.5 + w * .05, mix2(.8, .16 + rnd[..., 1] * .1, sm(0, .5, H)), .9)


@tex
def subwaytile():   # 横长砖
    H, rnd, *_ = bricks(6, 12, .006, .5, .005, 25); w = spec('t4', 1.7, 1, 14)
    v = .92 + (rnd[..., 0] - .5) * .05
    a = mix(col(0x9a968f), np.stack([v, v, v * .985], -1), sm(0, .6, H))
    save('subwaytile', a, H * 2 + w * .05, mix2(.75, .12 + rnd[..., 1] * .06, sm(0, .5, H)), .9)


@tex
def terrazzo():     # 水磨石大板 2 m 一张 3×3
    H, rnd, *_ = bricks(3, 3, .0022, 0, .0016, 27); d, i = worley('tz', 5200, 2, 1.2); e = d[..., 1] - d[..., 0]
    r = rng('tz2').random((80000, 3)).astype(np.float32); chip = sm(.0012, .0026, e) * (r[i[..., 0], 0] > .45)
    pal = np.stack([col(c) for c in (0xf4efe6, 0xc9bba8, 0x9a948c, 0xe2d6c4, 0x7d766e, 0xd8c6ae)])
    c = pal[(r[i[..., 0], 1] * 6).astype(int)]
    v = .84 + spec('tz3', 1.7, 1, 12) * .012 + (rnd[..., 0] - .5) * .03
    a = mix(np.stack([v, v * .985, v * .955], -1), c, chip * .72); a = mix(col(0x77716a), a, sm(0, .8, H))
    save('terrazzo', a, H * .9, .2 + spec('tz4', 1.4, 2, 40) * .025 + (1 - H) * .5, .8, None, 80)


@tex
def asphalt():      # 沥青 3 m 一张
    d, i = worley('as', 16000, 2, 1.2); r = rng('as2').random(40000).astype(np.float32)[i[..., 0]]
    st = sm(.0055, .001, d[..., 0]); big = spec('as3', 1.7, 1, 12); f = spec('as4', .5, 60, 512)
    v = .44 + big * .025 + f * .02 + st * (r - .4) * .16
    # 细裂缝
    cr, _ = worley('as5', 25, 2, 1.4); cw = spec('as6', 1.3, 3, 80) * .006; e = np.abs(cr[..., 1] - cr[..., 0] + cw); crack = sm(.0032, .0006, e) * sm(-.4, .9, spec('as7', 1.5, 1, 6))
    v = v * (1 - crack * .5)
    a = np.stack([v, v * .985, v * 1.01], -1)
    save('asphalt', a, st * (.4 + r) * .55 + f * .08 - crack * 1.6, .86 - st * .12 + big * .02, 1)


@tex
def concrete():
    a = spec('c1', 1.5, 1, 40); b = spec('c2', .7, 30, 400); d, i = worley('c3', 400, 1, 1.4); r = rng('c4').random(4000)[i[..., 0]]
    hole = sm(.007, .003, d[..., 0]) * (r > .8)
    v = .66 + a * .022 + b * .014 - hole * .2
    save('concrete', np.stack([v, v * .985, v * .955], -1), a * .12 + b * .09 - hole * 1.4, .84 + a * .03, 1)


@tex
def paver():        # 人行道砖 2 m 一张
    H, rnd, *_ = bricks(6, 12, .005, .5, .006, 31); g = spec('pv', .6, 30, 420); b = spec('pv2', 1.6, 1, 14)
    c = mix(col(0xc9bdae), col(0xa99b8d), rnd[..., 0]); c = mix(c, col(0xb98d76), (rnd[..., 2] > .78) * .5)
    a = c * (1 + g * .05 + b * .025)[..., None]; a = mix(col(0x5e564e), a, sm(0, .7, H))
    save('paver', a, H * 2.4 + g * .12 + rnd[..., 3] * .6, .82 + g * .03, .9)


@tex
def cobble():       # 不规则石板（神社参道、公园小路）
    d, i = worley('cb', 64, 2, .8); e = d[..., 1] - d[..., 0] + spec('cb2', 1.2, 4, 60) * .0022; H = sm(.006, .022, e)
    r = rng('cb3').random((600, 3)).astype(np.float32)[i[..., 0]]; g = spec('cb4', .9, 8, 300)
    c = mix(col(0xa8a39a), col(0x86827c), r[..., 0]); c = mix(c, col(0x9c9484), r[..., 1] * .5) * (1 + g * .05)[..., None]
    moss = np.clip(spec('cb5', 1.3, 2, 30) * .5, 0, 1) * (1 - H)
    a = mix(mix(col(0x7a705c), col(0x6d8040), moss), c, H)
    save('cobble', a, H * 3 + g * .3 + r[..., 2] * 1.0, .84 - .1 * H, .9)


@tex
def stonewall():    # 石垒挡土墙 2 m 一张 4×8
    H, rnd, *_ = bricks(4, 8, .009, .5, .012, 33); g = spec('sw', .9, 10, 320); b = spec('sw2', 1.6, 1, 14)
    c = mix(col(0xb9aa93), col(0x978a78), rnd[..., 0]) * (1 + g * .07 + b * .04)[..., None]
    a = mix(col(0x776a5a), c, sm(0, .8, H)); drip = np.clip(spec('sw3', 1.4, 2, 60, 1, 6) - .6, 0, 2) * .12; a = a * (1 - drip)[..., None]
    save('stonewall', a, H * 5 + g * .7 + rnd[..., 3] * 1.3, .9, .8)


@tex
def brick():
    H, rnd, *_ = bricks(5, 15, .007, .5, .006, 35); g = spec('br', .8, 14, 380)
    c = mix(col(0xc98568), col(0xb06a54), rnd[..., 0]); c = mix(c, col(0xdba888), (rnd[..., 1] > .8) * .6) * (1 + g * .07)[..., None]
    a = mix(col(0xa8927f), c, sm(.05, .8, H)); save('brick', a, H * 3 + g * .4 + rnd[..., 3] * .6, .88 - H * .06, .8)


@tex
def roof():         # 波形瓦 1.6 m 一张：8 列 6 行
    u = xx * 8; v = yy * 6; fu = u - np.floor(u); fv = v - np.floor(v)
    r = rng('rf').random((48, 3)).astype(np.float32)[(np.floor(u).astype(int) % 8) + (np.floor(v).astype(int) % 6) * 8]
    wave = np.sin(fu * 2 * np.pi) * .5 + .5; h = wave * 5 + fv * 5; edge = sm(0, .06, fv); g = spec('rf2', .8, 10, 300)
    v2 = (.62 + (r[..., 0] - .5) * .1 + g * .02) * (.55 + .45 * edge) * (.82 + .18 * wave)
    save('roof', np.stack([v2, v2 * 1.0, v2 * 1.02], -1), h + g * .2 + r[..., 1] * .5, .5 + g * .03 + (1 - edge) * .3, .7)


@tex
def grass():        # 草地底色
    a = spec('g1', .5, 40, 512); b = spec('g2', 1.5, 1, 14); d, i = worley('g3', 9000, 1, 1.4); r = rng('g4').random((30000, 2)).astype(np.float32)[i[..., 0]]
    c = mix(col(0x4f7a30), col(0x86a848), np.clip(.5 + a * .22 + (r[..., 0] - .5) * .5, 0, 1)); c = mix(c, col(0x3c5f2a), np.clip(b * .25, 0, .5))
    save('grass', c, a * .7 + r[..., 1] * .9, .92, .8)


@tex
def dirt():
    a = spec('d1', 1.0, 4, 300); b = spec('d2', 1.7, 1, 10); d, i = worley('d3', 2500, 1, 1.4); r = rng('d4').random((9000, 2)).astype(np.float32)[i[..., 0]]
    peb = sm(.008, .004, d[..., 0]) * (r[..., 0] > .62)
    c = mix(col(0xb08d64), col(0x8a6b4a), np.clip(.5 + a * .2 + b * .15, 0, 1)); c = mix(c, col(0xc4b49c), peb * .7)
    save('dirt', c, a * .5 + peb * 1.8, .94 - peb * .1, .9)


@tex
def sand():         # 沙滩：细颗粒 + 风纹
    w = spec('sa1', 1.8, 1, 10); rip = np.sin((yy * 18 + w * .55) * 2 * np.pi); g = spec('sa2', .2, 100, 512); sp = np.clip(spec('sa3', 0, 200, 512) - 2.6, 0, 3)
    c = mix(col(0xe6cfa2), col(0xd2b483), np.clip(.5 - rip * .28 + w * .12, 0, 1)) * (1 + g * .035)[..., None]; c = mix(c, col(0xffffff), np.clip(sp, 0, .8))
    save('sand', c, rip * 1.1 + w * 1.2 + g * .08, .92 - np.clip(sp, 0, .5), .9)


@tex
def fabric():       # 亚麻织物（可染色），0.5 m 一张
    k = 90; a = np.sin(xx * k * 2 * np.pi); b = np.sin(yy * k * 2 * np.pi); ck = ((np.floor(xx * k * 2) + np.floor(yy * k * 2)) % 2)
    slub = spec('fb1', .6, 4, 200, 1, 9) * (ck > .5) + spec('fb2', .6, 4, 200, 9, 1) * (ck <= .5); w = np.where(ck > .5, np.abs(a), np.abs(b))
    v = .84 + w * .08 + slub * .025 + spec('fb3', 1.6, 1, 12) * .012
    save('fabric', np.stack([v, v * .99, v * .975], -1), w * .55 + slub * .09, .95, .9)


@tex
def plush():        # 毛绒 / 地毯
    a = spec('pl1', .35, 60, 360); b = spec('pl2', 1.2, 6, 60)
    v = .915 + a * .03 + b * .018
    save('plush', np.stack([v, v * .99, v * .98], -1), a * .6 + b * .8, .98, .9, 512)


@tex
def leather():
    d, i = worley('le', 5000, 2, 1.1); e = sm(.0008, .005, d[..., 1] - d[..., 0]); a = spec('le2', 1.6, 1, 14)
    v = .82 * (.8 + .2 * e) + a * .012
    save('leather', np.stack([v, v * .985, v * .97], -1), e * .55, .46 - e * .06 + a * .02, .9, 512)


@tex
def metal():        # 拉丝 / 喷漆金属
    a = spec('m1', .4, 60, 512, 26, 1); b = spec('m2', 1.7, 1, 14)
    v = .86 + a * .012 + b * .01
    save('metal', np.stack([v, v, v * 1.005], -1), a * .012 + b * .06, .34 + a * .045 + b * .03, .9, 512)


@tex
def corrugated():   # 波纹板 / 卷帘门
    f = yy * 14 - np.floor(yy * 14); h = np.sin(f * np.pi) ** .6; g = spec('co', 1.5, 1, 20); s = np.clip(spec('co2', 1.2, 2, 90, 1, 8) - .9, 0, 2)
    v = (.8 + g * .015) * (.72 + .28 * sm(0, .25, f) * sm(1, .9, f)); c = np.stack([v, v, v * .99], -1); c = mix(c, col(0x8a6a4c), s * .16)
    save('corrugated', c, h * 5, .44 + s * .15 + g * .02, .8)


@tex
def deck():         # 户外木平台 / 神社板材
    H, rnd, fu, fv, _ = bricks(1, 8, .006, 0, .004, 41); fine = spec('dk1', .5, 40, 500, 16, 1); warp = spec('dk2', 1.6, 1, 20, 6, 1)
    ring = np.sin((yy * 8 * 3 + warp * 1.2 + rnd[..., 1] * 20) * 2 * np.pi * .7)
    v = (.74 + (rnd[..., 0] - .5) * .16) * (1 + ring * .06 + fine * .05); a = np.stack([v, v * .9, v * .78], -1); a = mix(col(0x241a12), a, sm(0, .8, H))
    save('deck', a, H * 2.6 + fine * .14 + ring * .1, .74 + fine * .05, .9)


@tex
def bark():
    a = spec('b1', 1.1, 3, 200, 4, 1); b = spec('b2', .8, 20, 400, 2, 1); r = 1 - np.abs(np.tanh(a))
    c = mix(col(0x8a7058), col(0x4a382a), np.clip(r * .9, 0, 1)) * (1 + b * .07)[..., None]
    save('bark', np.transpose(c, (1, 0, 2)), (-r * 5 + b * .6).T, .93, .8, 512)


@tex
def rock():
    a = spec('rk1', 1.35, 1, 200); b = spec('rk2', .7, 30, 400); r = 1 - np.abs(np.tanh(a * 1.4))
    c = mix(col(0x9a948a), col(0x67635e), np.clip(.45 - a * .25, 0, 1)) * (1 + b * .06)[..., None]
    save('rock', c, a * 3 - r * 1.6 + b * .5, .88, .8)


@tex
def tatami():
    k = 64; a = np.sin(yy * k * 2 * np.pi) * .5 + .5; s = spec('tt', .5, 10, 400, 16, 1)
    v = .8 + s * .03 + a * .05; save('tatami', np.stack([v * .98, v * .95, v * .72], -1), a * .8 + s * .06, .8, .9, 512)


@tex
def paper():        # 障子纸、灯笼
    a = spec('pp', .8, 10, 300, 1, 1); b = np.clip(spec('pp2', .6, 20, 300, 10, 1) - 1.7, 0, 1) + np.clip(spec('pp3', .6, 20, 300, 1, 10) - 1.7, 0, 1)
    v = .95 + a * .01 - b * .05; save('paper', np.stack([v, v * .985, v * .95], -1), a * .05, .9, .9, 512)


@tex
def plain():        # 纯色漆面 / 塑料
    a = spec('pn', 1.4, 2, 60); v = .95 + a * .004
    save('plain', np.stack([v, v, v], -1), a * .035, .38 + a * .012, .8, 256)


@tex
def arcadecarpet(): # 电玩城地毯：深色底 + 霓虹几何（不发光，灯光照亮）
    S = 2048; im = Image.new('RGB', (S, S), (22, 18, 48)); d = ImageDraw.Draw(im); r = rng('ac')
    pal = [(255, 79, 154), (56, 214, 232), (255, 200, 64), (140, 104, 255), (74, 232, 160)]
    pts = []
    for k in range(900):
        x, y = r.random(2) * S
        if any(min(abs(x - a), S - abs(x - a)) ** 2 + min(abs(y - b), S - abs(y - b)) ** 2 < 150 ** 2 for a, b in pts): continue
        pts.append((x, y)); c = pal[len(pts) % 5]; t = len(pts) % 5; s = 28 + r.random() * 34; an = r.random() * 6.28
        for ox in (-S, 0, S):
            for oy in (-S, 0, S):
                X, Y = x + ox, y + oy
                if t == 0: d.arc([X - s, Y - s, X + s, Y + s], np.degrees(an), np.degrees(an) + 230, fill=c, width=11)
                elif t == 1: d.polygon([(X + s * np.cos(an + q), Y + s * np.sin(an + q)) for q in (0, 2.09, 4.19)], outline=c, width=9)
                elif t == 2: d.ellipse([X - s * .4, Y - s * .4, X + s * .4, Y + s * .4], fill=c)
                elif t == 3: d.line([(X + (q - 2) * s * .7, Y + (s * .45 if q % 2 else -s * .45)) for q in range(5)], fill=c, width=10, joint='curve')
                else:
                    p = [(X + s * (1 if q % 2 == 0 else .45) * np.cos(an + q * .628), Y + s * (1 if q % 2 == 0 else .45) * np.sin(an + q * .628)) for q in range(10)]; d.polygon(p, fill=c)
    a = np.asarray(im.resize((N, N), Image.LANCZOS), np.float32) / 255; f = spec('ac2', .3, 80, 420); a = a * (1 + f * .09)[..., None]
    save('arcadecarpet', a, f * .5, .95, .9)


@tex
def water():        # 水面法线（只用 _n 的 RG）
    h = sum(spec(f'wa{i}', 1.55, lo, hi) * w for i, (lo, hi, w) in enumerate([(2, 10, 1.0), (8, 40, .55), (30, 140, .2)]))
    save('water', np.full((N, N, 3), .5, np.float32), h * 3.0, .1, 1, 512)


@tex
def leaf():         # 叶簇（带透明度）：给树冠的叶片卡片用
    S = 1024; r = rng('leaf'); im = Image.new('RGBA', (S, S), (70, 110, 46, 0)); dep = Image.new('L', (S, S), 128)
    order = []
    for k in range(230):
        a = r.random() * 6.283; q = np.sqrt(r.random()) * .40; order.append((q, a, r.random(4)))
    order.sort(key=lambda t: -t[0])
    for q, a, t in order:
        x, y = S * (.5 + q * np.cos(a)), S * (.5 + q * np.sin(a)); L = S * (.055 + .035 * t[0]); w = L * (.40 + .12 * t[1]); an = a + (t[2] - .5) * 1.7
        ca, sa = np.cos(an), np.sin(an); pts = []
        for s in np.linspace(0, 1, 9): pts.append((s, np.sin(np.pi * s ** .8) * .5))
        poly = [(x + (p - .3) * 2 * L * ca - b * 2 * w * sa, y + (p - .3) * 2 * L * sa + b * 2 * w * ca) for p, b in pts] + [(x + (p - .3) * 2 * L * ca + b * 2 * w * sa, y + (p - .3) * 2 * L * sa - b * 2 * w * ca) for p, b in pts[::-1]]
        g = .55 + .45 * (1 - q / .42) * .5 + t[3] * .25; c = (int(255 * min(1, g * .98)), int(255 * min(1, g)), int(255 * min(1, g * .9)))
        d = ImageDraw.Draw(im); d.polygon(poly, fill=c + (255,)); d.line([(x - .6 * L * ca, y - .6 * L * sa), (x + 1.3 * L * ca, y + 1.3 * L * sa)], fill=tuple(int(v * .84) for v in c) + (255,), width=4)
    a = np.asarray(im, np.float32); al = a[..., 3]; rgb = a[..., :3].copy()
    m = (al > 0).astype(np.float32); bl = np.stack([gaussian_filter(rgb[..., i] * m, 24) / np.maximum(gaussian_filter(m, 24), 1e-3) for i in range(3)], -1); rgb = np.where(m[..., None] > 0, rgb, bl)
    im = Image.fromarray(np.dstack([rgb, al]).astype(np.uint8)).resize((512, 512), Image.LANCZOS); im.save(f'{OUT}/leaf_c.webp', quality=86, method=6); print('leaf', os.path.getsize(f'{OUT}/leaf_c.webp') // 1024)
    AVG['leaf'] = [.55, .56, .47]


if __name__ == '__main__':
    import json
    names = sys.argv[1:] or list(T); p = os.path.join(HERE, 'tex_avg.json')
    if os.path.exists(p): AVG.update(json.load(open(p)))
    os.makedirs(OUT, exist_ok=True)
    for n in names: T[n]()
    json.dump(AVG, open(p, 'w'), indent=0)
