// ============================================================
// 漫画分镜的精修像素插画（100% 纯像素风，与原版风格与人物形象完全一致）
// 每格按「格子数 × 20px」原生像素绘制，显示时整数倍锐利放大。
// ink=true 时自动转为黑白漫画网点。
// ============================================================
import { Pix, inkRemap, rng, shadeCol } from './pixel';
import { portrait } from './portraits';
import { ArtId } from '../story/cutscenes';

export const CELL = 20;

const fromCanvas = (c: HTMLCanvasElement): Pix => {
  const p = new Pix(c.width, c.height);
  const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height);
  p.buf.set(new Uint32Array(d.data.buffer));
  return p;
};

const blitS = (dst: Pix, src: Pix, x: number, y: number, s = 1, flip = false, clip?: (dx: number, dy: number) => boolean) => {
  for (let j = 0; j < src.h; j++) for (let i = 0; i < src.w; i++) {
    const v = src.buf[j * src.w + (flip ? src.w - 1 - i : i)];
    if ((v >>> 24) < 128) continue;
    for (let b = 0; b < s; b++) for (let a = 0; a < s; a++) {
      const dx = x + i * s + a, dy = y + j * s + b;
      if (dx < 0 || dy < 0 || dx >= dst.w || dy >= dst.h) continue;
      if (clip && !clip(dx, dy)) continue;
      dst.buf[dy * dst.w + dx] = v;
    }
  }
};

const vgrad = (p: Pix, stops: string[], y0 = 0, y1 = p.h) => {
  const toRGB = (c: string) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const cols = stops.map(toRGB);
  const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  for (let y = y0; y < y1; y++) {
    const t = ((y - y0) / Math.max(1, y1 - y0 - 1)) * (cols.length - 1);
    const i = Math.min(cols.length - 2, Math.floor(t));
    const f = t - i;
    for (let x = 0; x < p.w; x++) {
      const k = f > (bayer[(y % 4) * 4 + (x % 4)] + 0.5) / 16 ? 1 : 0;
      const c = cols[i + k];
      p.px(x, y, '#' + c.map(v => v.toString(16).padStart(2, '0')).join(''));
    }
  }
};

const stars = (p: Pix, n: number, hMax: number, seed: number) => {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = Math.floor(r() * p.w), y = Math.floor(r() * hMax);
    p.px(x, y, r() > 0.78 ? '#fff8d6' : '#c7d2fe');
    if (r() > 0.9) { p.px(x - 1, y, '#8ea0e0'); p.px(x + 1, y, '#8ea0e0'); p.px(x, y - 1, '#8ea0e0'); p.px(x, y + 1, '#8ea0e0'); }
  }
};

const skyline = (p: Pix, base: number, minH: number, maxH: number, col: string, win: string, seed: number, lit = 0.25) => {
  const r = rng(seed);
  let x = -4;
  while (x < p.w) {
    const w = 10 + Math.floor(r() * 16), h = minH + Math.floor(r() * (maxH - minH));
    p.rect(x, base - h, w, h, col);
    if (r() > 0.55) p.rect(x + 2, base - h - 3, 2, 3, col);
    if (r() > 0.8) p.rect(x + Math.floor(w / 2), base - h - 6, 1, 6, col);
    for (let wy = base - h + 3; wy < base - 2; wy += 4) for (let wx = x + 2; wx < x + w - 2; wx += 3) if (r() < lit) p.px(wx, wy, win);
    x += w + Math.floor(r() * 3);
  }
};

const speedLines = (p: Pix, cx: number, cy: number, col: string, n = 40, inner = 18, seed = 5) => {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, r0 = inner + r() * 12, len = Math.max(p.w, p.h);
    p.line(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, cx + Math.cos(a) * len, cy + Math.sin(a) * len, col);
  }
};

/** 精致像素小背影（豆沙：熊猫耳+白发蓝挑染+宝蓝外套；小室：猫耳+橘色长发+奶油毛衣） */
const drawBackPair = (p: Pix, cx: number, footY: number, silhouette = false) => {
  const dOut = silhouette ? '#475569' : '#1c1f3b';
  const dHair = silhouette ? '#7d8ba3' : '#eef1f8';
  const dIn = silhouette ? '#64748b' : '#6ea0f2';
  const dEar = silhouette ? '#334155' : '#262733';
  const dTop = silhouette ? '#475569' : '#3b6fd8';
  const nHair = silhouette ? '#7d8ba3' : '#e07a43';
  const nTop = silhouette ? '#64748b' : '#fbf0dc';

  // 左：豆沙
  const dx = cx - 6;
  p.rect(dx - 3, footY - 10, 6, 7, dTop);
  p.rect(dx - 2, footY - 3, 2, 3, dOut); p.rect(dx + 1, footY - 3, 2, 3, dOut);
  p.circle(dx, footY - 13, 4.2, dHair);
  p.rect(dx - 3, footY - 11, 6, 4, dHair);
  p.rect(dx + 1, footY - 11, 2, 4, dIn);
  p.circle(dx - 3.5, footY - 17, 1.8, dEar); p.circle(dx + 3.5, footY - 17, 1.8, dEar);

  // 右：室友姐
  const nx = cx + 6;
  p.rect(nx - 3, footY - 11, 6, 8, nTop);
  p.rect(nx - 2, footY - 3, 2, 3, dOut); p.rect(nx + 1, footY - 3, 2, 3, dOut);
  p.circle(nx, footY - 14, 4.2, nHair);
  p.rect(nx - 3, footY - 12, 6, 6, nHair);
  p.poly([[nx - 4, footY - 16], [nx - 3, footY - 20], [nx - 1, footY - 17]], nHair);
  p.poly([[nx + 1, footY - 17], [nx + 3, footY - 20], [nx + 4, footY - 16]], nHair);

  // 牵在一起的手
  p.rect(cx - 3, footY - 7, 6, 2, silhouette ? '#475569' : '#ffe7d6');
};

const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** 16-bit 抖动光晕（纯不透明像素点阵，避免向 Uint32 缓冲写入生硬半透色块） */
const ditherHalo = (p: Pix, cx: number, cy: number, rx: number, ry: number, col: string, strength = 0.55) => {
  const x0 = Math.max(0, Math.floor(cx - rx)), x1 = Math.min(p.w - 1, Math.ceil(cx + rx));
  const y0 = Math.max(0, Math.floor(cy - ry)), y1 = Math.min(p.h - 1, Math.ceil(cy + ry));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const nx = (x - cx) / rx, ny = (y - cy) / ry;
    const d = Math.sqrt(nx * nx + ny * ny);
    if (d >= 1) continue;
    const prob = (1 - d) * (1 - d) * strength;
    if (prob > (BAYER4[(y & 3) * 4 + (x & 3)] + 0.5) / 16) p.px(x, y, col);
  }
};

const painters: Record<ArtId, (w: number, h: number) => Pix> = {
  city_night: (w, h) => {
    const p = new Pix(w, h);
    vgrad(p, ['#0d1330', '#1e275c', '#453e86', '#9d689b', '#d993ad']);
    stars(p, 72, h * 0.62, 3);
    // 月牙与柔光点阵晕
    ditherHalo(p, w - 26, 15, 13, 13, '#fff4c8', 0.42);
    p.circle(w - 26, 15, 7, '#fff4c8'); p.circle(w - 23, 13, 6, '#1e275c');
    skyline(p, h, 20, 38, '#282d5e', '#ffd56b', 7, 0.16);
    skyline(p, h, 10, 26, '#181c3b', '#ffe08a', 11, 0.34);
    // 她们的窗：暖粉灯光 + 小窗帘
    const wx = Math.floor(w * 0.42), wy = h - 22;
    p.rect(wx - 7, wy - 11, 28, 33, '#161936');
    ditherHalo(p, wx + 4, wy, 10, 8, '#ffd4e8', 0.45);
    p.rect(wx, wy - 4, 9, 7, '#ffd4e8');
    p.rect(wx + 1, wy - 3, 7, 5, '#fff0f7');
    p.rect(wx + 4, wy - 4, 1, 7, '#2a2e52');
    p.rect(wx, wy - 4, 2, 7, '#93c5fd');
    return p;
  },
  dousha_desk: (w, h) => {
    const p = new Pix(w, h);
    vgrad(p, ['#dbe8ff', '#eaf2ff', '#f7ecfa']);
    // 蓝白条纹墙纸呼应第 1 关房间
    for (let x = 0; x < w; x += 12) p.rect(x, 0, 5, h - 10, '#d2e2ff');
    // 顶部串灯 + 柔光点阵
    for (let x = 0; x < w; x++) {
      const y = 10 + Math.round(Math.sin(x / 13) * 3);
      p.px(x, y, '#8b7a9e');
      if (x % 10 === 0) {
        const lc = ['#fde68a', '#fbcfe8', '#bfdbfe'][(x / 10) % 3];
        ditherHalo(p, x, y + 2, 4, 4, lc, 0.5);
        p.rect(x - 1, y + 1, 2, 3, lc); p.px(x, y + 1, '#ffffff');
      }
    }
    // 屏幕反光网点
    for (let y = h - 46; y < h; y++) for (let x = 0; x < w; x++) if ((x + y) % 3 === 0 && y > h - 46 + (Math.abs(x - w / 2) / 3)) p.px(x, y, '#cfe3ff');
    const por = fromCanvas(portrait('dousha', 'grin'));
    blitS(p, por, Math.floor(w / 2 - 32), h - 70, 1);
    // 书桌 + 悬臂麦
    p.rect(0, h - 10, w, 10, '#c48f63'); p.rect(0, h - 10, w, 2, '#f0c495'); p.rect(0, h - 8, w, 1, '#9b6c46');
    p.rect(w - 22, h - 34, 2, 24, '#3d465e'); p.ellipse(w - 21, h - 38, 4, 6, '#262b40'); p.rect(w - 24, h - 40, 6, 1, '#78849e');
    // 桌边 Kimo 熊猫玩偶（单侧蓝星 + 红围巾）
    p.circle(14, h - 16, 7, '#ffffff'); p.circle(9, h - 22, 2.5, '#262733'); p.circle(19, h - 22, 2.5, '#262733');
    p.px(12, h - 17, '#262733'); p.px(16, h - 17, '#262733');
    p.px(18, h - 15, '#8db8f5'); p.rect(9, h - 11, 10, 2, '#dc2626');
    p.outline('#1c1f3b');
    return p;
  },
  danmaku_screen: (w, h) => {
    const p = new Pix(w, h);
    p.rect(0, 0, w, h, '#1c1f3b');
    p.rect(3, 3, w - 6, h - 12, '#2b3152');
    vgrad(p, ['#b6d4ff', '#e4efff'], 4, h - 10);
    p.rect(4, h - 10, w - 8, 6, '#262b45');
    // LIVE 小红标
    p.rect(w - 18, 6, 11, 4, '#ef4444'); p.rect(w - 16, 7, 2, 2, '#ffffff'); p.rect(w - 13, 7, 4, 2, '#ffffff');
    const r = rng(9);
    const cols = ['#ffffff', '#f472b6', '#facc15', '#60a5fa', '#a78bfa', '#34d399'];
    for (let y = 12; y < h - 16; y += 5) {
      let x = 6 + Math.floor(r() * 16);
      while (x < w - 10) {
        const l = 8 + Math.floor(r() * 18);
        const c = cols[Math.floor(r() * cols.length)];
        p.rect(x, y, Math.min(l, w - 8 - x), 2, c);
        p.rect(x, y + 2, Math.min(l, w - 8 - x), 1, shadeCol(c === '#ffffff' ? '#94a3b8' : c, 0.58));
        x += l + 6 + Math.floor(r() * 14);
      }
    }
    // 屏幕前的豆沙小背影
    const cx = Math.floor(w / 2);
    p.rect(cx - 6, h - 29, 12, 14, '#3b6fd8'); p.rect(cx - 6, h - 29, 12, 2, '#5e8ef0');
    p.circle(cx, h - 34, 6.2, '#eef1f8'); p.rect(cx + 2, h - 33, 3, 7, '#6ea0f2');
    p.circle(cx - 5.5, h - 40, 2.3, '#262733'); p.circle(cx + 5.5, h - 40, 2.3, '#262733');
    return p;
  },
  novus_door: (w, h) => {
    const p = new Pix(w, h);
    vgrad(p, ['#322b4d', '#54436a', '#7c5f7e']);
    // 门框木纹 + 室内暖光边
    p.rect(0, 0, 14, h, '#8a6646'); p.rect(4, 0, 1, h, '#745337'); p.rect(12, 0, 2, h, '#563c27');
    for (let y = 0; y < h; y += 2) p.px(14, y, '#9b7b9e');
    const por = fromCanvas(portrait('novus', 'smile'));
    blitS(p, por, w - 54, h - 74, 1, true, dx => dx > 13);
    // 手里的暖水马克杯 + 热气像素缕
    p.rect(w - 30, h - 14, 9, 10, '#ffffff'); p.rect(w - 21, h - 12, 3, 5, '#ffffff');
    p.rect(w - 29, h - 13, 7, 2, '#7c4a2b');
    p.px(w - 27, h - 17, '#e2d4e8'); p.px(w - 26, h - 19, '#c4b2d0');
    p.px(w - 24, h - 16, '#e2d4e8'); p.px(w - 23, h - 18, '#c4b2d0');
    p.outline('#1c1f3b');
    return p;
  },
  glitch: (w, h) => {
    const p = new Pix(w, h);
    vgrad(p, ['#b6d4ff', '#e4efff']);
    const r = rng(17);
    for (let y = 0; y < h; y += 1 + Math.floor(r() * 3)) {
      const off = Math.floor((r() - 0.5) * 32);
      const band = 1 + Math.floor(r() * 3);
      for (let j = 0; j < band; j++) for (let x = 0; x < w; x++) {
        const c = (Math.floor((x + off) / 6) + y) % 5 === 0 ? '#1c1f3b' : (x + off) % 9 < 2 ? '#f472b6' : '#93c5fd';
        if (r() > 0.28) p.px(x, y + j, c);
      }
    }
    p.rect(w * 0.18, h * 0.34, w * 0.64, 3, '#ffffff');
    p.rect(w * 0.1, h * 0.62, w * 0.48, 2, '#1c1f3b');
    return p;
  },
  rooftop_door: (w, h) => {
    const p = new Pix(w, h);
    vgrad(p, ['#0a0f2a', '#192252', '#353978', '#684e8d']);
    stars(p, 96, h * 0.72, 21);
    skyline(p, h - 8, 6, 20, '#181e46', '#ffd56b', 4, 0.28);
    // 天台栏杆
    p.rect(0, h - 14, w, 2, '#6c7794');
    for (let x = 2; x < w; x += 8) p.rect(x, h - 14, 1, 10, '#47506e');
    p.rect(0, h - 4, w, 4, '#363e5e');
    // 天台上凭空出现的发光白门（柔和像素抖动光晕）
    const dx = Math.floor(w / 2 - 10), dy = h - 41;
    ditherHalo(p, dx + 10, dy + 19, 54, 34, '#6d75b2', 0.65);
    ditherHalo(p, dx + 10, dy + 19, 36, 25, '#c7cdf2', 0.72);
    ditherHalo(p, dx + 10, dy + 19, 22, 20, '#fff8de', 0.85);
    p.rect(dx - 1, dy - 1, 22, 38, '#cbd5e1');
    p.rect(dx + 1, dy + 1, 18, 36, '#fffbe8');
    p.rect(dx + 7, dy + 1, 6, 36, '#ffffff');
    // 豆沙与小室牵手看着门的背影
    drawBackPair(p, dx - 22, h - 4, false);
    return p;
  },
  hands: (w, h) => {
    const p = new Pix(w, h);
    vgrad(p, ['#fff6db', '#ffe2ee']);
    speedLines(p, w / 2, h / 2, '#ffe5a8', 68, 18, 8);
    // 左：豆沙宝蓝袖子（带袖口折边）
    p.poly([[-4, h * 0.6], [w * 0.37, h * 0.45], [w * 0.41, h * 0.6], [-4, h * 0.82]], '#3b6fd8');
    p.poly([[-4, h * 0.69], [w * 0.39, h * 0.54], [w * 0.41, h * 0.6], [-4, h * 0.82]], '#264ba0');
    p.line(w * 0.35, h * 0.46, w * 0.39, h * 0.59, '#7aa7ee');
    // 右：小室奶油色针织袖子（带竖纹）
    p.poly([[w + 4, h * 0.38], [w * 0.61, h * 0.46], [w * 0.59, h * 0.6], [w + 4, h * 0.58]], '#fbf0dc');
    p.poly([[w + 4, h * 0.5], [w * 0.6, h * 0.55], [w * 0.59, h * 0.6], [w + 4, h * 0.58]], '#e5cfa8');
    p.line(w * 0.63, h * 0.46, w * 0.61, h * 0.59, '#fff9ee');
    // 交握的手与暖光
    ditherHalo(p, w * 0.5, h * 0.52, 18, 14, '#ffffff', 0.6);
    p.ellipse(w * 0.47, h * 0.53, 12, 8.5, '#ffe7d6');
    p.ellipse(w * 0.53, h * 0.52, 11.5, 8, '#fff1e6');
    for (let i = 0; i < 4; i++) p.line(w * 0.44 + i * 3.8, h * 0.47, w * 0.46 + i * 3.8, h * 0.58, '#efb89e');
    // 飘起的像素小爱心
    p.circle(w * 0.5, h * 0.29, 3, '#f472b6'); p.circle(w * 0.5 + 5, h * 0.29, 3, '#f472b6');
    p.poly([[w * 0.5 - 3, h * 0.3], [w * 0.5 + 8, h * 0.3], [w * 0.5 + 2.5, h * 0.3 + 7]], '#f472b6');
    p.px(w * 0.5 - 1, h * 0.28, '#ffffff');
    p.outline('#1c1f3b');
    return p;
  },
  door_light: (w, h) => {
    const p = new Pix(w, h);
    p.rect(0, 0, w, h, '#fffdf4');
    speedLines(p, w / 2, h * 0.45, '#ffe8a8', 84, 12, 13);
    p.rect(w / 2 - 22, h * 0.12, 44, h * 0.82, '#ffffff');
    p.rect(w / 2 - 24, h * 0.12, 2, h * 0.82, '#cbd5e1');
    p.rect(w / 2 + 22, h * 0.12, 2, h * 0.82, '#cbd5e1');
    // 牵手迈进光里的像素小背影剪影（带熊猫耳与猫耳！）
    drawBackPair(p, Math.floor(w / 2), Math.floor(h * 0.88), true);
    return p;
  },
  falling: (w, h) => {
    const p = new Pix(w, h);
    vgrad(p, ['#9ec5ff', '#b9d7ff', '#e4d5ff', '#fce0ee']);
    const r = rng(33);
    // 下方隐约出现的体素浮空草岛像素剪影
    const island = (ix: number, iy: number, iw: number) => {
      p.rect(ix, iy, iw, 4, '#60cf8e'); p.rect(ix, iy, iw, 1, '#a7f3d0');
      p.rect(ix + 2, iy + 4, iw - 4, 5, '#b68a64'); p.rect(ix + 5, iy + 9, iw - 10, 4, '#8d6446');
    };
    island(22, h - 22, 26); island(w - 58, h - 18, 32); island(Math.floor(w * 0.28), h - 14, 18);
    // 碎开的彩色与漫画格碎片
    const cols = ['#ffffff', '#e0e7ff', '#fbcfe8', '#bfdbfe', '#fde68a'];
    for (let i = 0; i < 65; i++) {
      const x = r() * w, y = r() * h * 0.85, s = 2 + r() * 6, a = r() * Math.PI * 2;
      const c = cols[Math.floor(r() * cols.length)];
      p.poly([[x + Math.cos(a) * s, y + Math.sin(a) * s], [x + Math.cos(a + 2.2) * s, y + Math.sin(a + 2.2) * s], [x + Math.cos(a + 4.1) * s * 0.7, y + Math.sin(a + 4.1) * s * 0.7]], c);
    }
    for (let i = 0; i < 9; i++) {
      const x = r() * w, y = r() * h * 0.68, s = 10 + r() * 12;
      p.poly([[x, y], [x + s, y + s * 0.3], [x + s * 0.2, y + s]], '#fffcf0');
      p.line(x + 2, y + 3, x + s * 0.7, y + s * 0.4, '#94a3b8');
    }
    // 失重下落的像素豆沙（熊猫耳 + 墨镜 + 蓝挑染 + 宝蓝外套）
    const cx = Math.floor(w * 0.54), cy = Math.floor(h * 0.56);
    p.poly([[cx - 7, cy - 1], [cx - 11, cy + 12], [cx - 3, cy + 6]], '#6ea0f2');
    p.circle(cx, cy, 6.2, '#eef1f8');
    p.circle(cx - 5.5, cy - 5, 2.5, '#262733'); p.circle(cx + 5.5, cy - 5, 2.5, '#262733');
    p.circle(cx - 2, cy - 3.5, 1.8, '#4a3632'); p.circle(cx + 2, cy - 3.5, 1.8, '#4a3632');
    p.rect(cx - 4, cy + 5, 8, 9, '#3b6fd8'); p.rect(cx - 1, cy + 5, 2, 7, '#ffffff');
    p.line(cx - 4, cy + 7, cx - 10, cy + 1, '#3b6fd8', 2); p.line(cx + 4, cy + 7, cx + 10, cy + 1, '#3b6fd8', 2);
    p.line(cx - 2, cy + 14, cx - 4, cy + 20, '#27304f', 2); p.line(cx + 2, cy + 14, cx + 5, cy + 19, '#27304f', 2);
    return p;
  },
  block_hand: (w, h) => {
    const p = new Pix(w, h);
    vgrad(p, ['#d8e6ff', '#f6e2f4']);
    const cx = Math.floor(w * 0.42), cy = Math.floor(h * 0.62);
    const tri = (pts: [number, number][], c: string) => p.poly(pts.map(([x, y]) => [cx + x, cy + y] as [number, number]), c);
    // 几何低模方块手（明暗面分明）
    tri([[-26, 30], [-12, -4], [6, 0], [10, 30]], '#f2bfa6');
    tri([[-12, -4], [6, 0], [-2, -14]], '#ffe7d6');
    tri([[-14, -6], [-10, -30], [-4, -30], [-4, -10]], '#ffe7d6');
    tri([[-4, -10], [-2, -36], [4, -36], [4, -8]], '#fff2e8');
    tri([[4, -8], [6, -32], [12, -31], [10, -4]], '#ffe7d6');
    tri([[10, -4], [14, -24], [19, -22], [14, 2]], '#f2bfa6');
    tri([[6, 0], [24, -6], [26, -1], [10, 8]], '#ffe7d6');
    tri([[-26, 30], [10, 30], [8, 40], [-24, 40]], '#3b6fd8');
    tri([[-26, 30], [-10, 30], [-12, 40], [-24, 40]], '#264ba0');
    p.line(cx - 12, cy - 4, cx + 6, cy, '#ffffff');
    p.line(cx - 2, cy - 36, cx - 2, cy - 12, '#ffffff');
    p.outline('#3d4268');
    return p;
  },
};

const cache = new Map<string, HTMLCanvasElement>();
export const paintPanel = (art: ArtId, cw: number, ch: number, ink = false): HTMLCanvasElement => {
  const k = `${art}:${cw}:${ch}:${ink}`;
  let c = cache.get(k);
  if (c) return c;
  const p = painters[art](cw * CELL, ch * CELL);
  if (ink) inkRemap(p);
  c = p.toCanvas();
  cache.set(k, c);
  return c;
};
