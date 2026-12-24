// ============================================================
// 对话头像：64×64 精修像素半身像，12 种表情全覆盖
// 忠实保留游戏最初的人设与配色（宝蓝外套墨镜豆沙 / 奶油高领猫耳小室 / 单侧蓝星大红围巾 Kimo熊），
// 细化发丝分层、高光、眼神光、领口褶皱与柔和光影，让像素立绘在对话与分镜里更耐看。
// ============================================================
import { Pix, inkRemap } from './pixel';
import type { Face } from '../story/types';

type Who = 'dousha' | 'novus' | 'kimo';

const OUT = '#1c1f3b';
const SKIN = '#ffe7d6', SKIN_S = '#f2bfa6', SKIN_HI = '#fff3ea', BLUSH = '#ffa4b8';
const DARK = '#241f38';

// ---------------- 眼睛与嘴 ----------------
const eyePair = (p: Pix, face: Face, iris: string, irisLo: string, lx: number, rx: number, y: number) => {
  const closedArc = (cx: number, up: boolean) => {
    for (let i = -3; i <= 3; i++) {
      const dy = up ? -Math.round(Math.sqrt(9 - i * i) * 0.72) : Math.round(Math.sqrt(9 - i * i) * 0.5);
      p.px(cx + i, y + 3 + dy, DARK);
      p.px(cx + i, y + 4 + dy, DARK);
    }
    if (up) { p.px(cx - 4, y + 3, DARK); p.px(cx + 4, y + 3, DARK); }
  };
  const open = (cx: number, tall = 4.2, lid = 0, sparkle = false) => {
    // 眼白底
    p.ellipse(cx, y + 4.4, 3.8, tall, '#ffffff');
    // 虹膜双层渐变
    p.ellipse(cx, y + 4.6, 3.2, tall - 0.3, iris);
    p.ellipse(cx, y + 6.1, 2.5, Math.max(1.2, tall - 1.7), irisLo);
    // 瞳孔
    p.ellipse(cx, y + 4.5, 1.4, Math.max(1.1, tall - 2.3), '#111834');
    // 双重眼神光
    p.rect(cx - 2, y + 2 + lid, 2, 2, '#ffffff');
    p.px(cx + 2, y + 6 + (tall > 4.5 ? 1 : 0), '#ffffff');
    if (sparkle) p.px(cx + 1, y + 3 + lid, '#e0f2fe');
    // 上睫毛（带微微翘起的眼尾）
    p.rect(cx - 4, y + lid, 8, 2, DARK);
    p.px(cx - 4, y + lid + 1, DARK);
    p.px(cx + 4, y + lid + 1, DARK);
    if (lid > 0) p.rect(cx - 4, y, 9, lid, SKIN);
  };
  const spiral = (cx: number) => {
    p.circle(cx, y + 4.5, 3.6, '#ffffff');
    for (let a = 0; a < Math.PI * 4; a += 0.22) {
      const r = a * 0.27;
      p.px(cx + Math.cos(a) * r, y + 4.5 + Math.sin(a) * r, DARK);
    }
  };
  switch (face) {
    case 'grin': closedArc(lx, true); closedArc(rx, true); break;
    case 'closed': closedArc(lx, false); closedArc(rx, false); break;
    case 'dizzy': spiral(lx); spiral(rx); break;
    case 'surprised': open(lx, 4.9, 0, true); open(rx, 4.9, 0, true); break;
    case 'sad': open(lx, 4.1, 1); open(rx, 4.1, 1); p.px(lx - 2, y + 8, '#93c5fd'); p.px(rx + 2, y + 8, '#93c5fd'); break;
    case 'worried': open(lx, 4.0, 1); open(rx, 4.0, 1); break;
    case 'serious': open(lx, 3.6, 2); open(rx, 3.6, 2); break;
    case 'tease': open(lx, 3.7, 1, true); closedArc(rx, true); break;
    case 'pout': open(lx, 3.8, 1); open(rx, 3.8, 1); break;
    case 'smile': case 'blush': open(lx, 4.3, 0, true); open(rx, 4.3, 0, true); break;
    default: open(lx); open(rx);
  }
  const brow = (cx: number, tilt: number, dy = 0) => {
    for (let i = -3; i <= 3; i++) p.px(cx + i, y - 4 + dy + Math.round(i * tilt * (cx < 32 ? 1 : -1)), DARK);
  };
  if (face === 'sad' || face === 'worried') { brow(lx, -0.35); brow(rx, -0.35); }
  else if (face === 'serious' || face === 'pout') { brow(lx, 0.32, 1); brow(rx, 0.32, 1); }
  else if (face === 'surprised') { brow(lx, 0, -1); brow(rx, 0, -1); }
  else if (face === 'tease') { brow(lx, 0.12); brow(rx, -0.15, -1); }
};

const mouth = (p: Pix, face: Face, cx: number, y: number) => {
  const M = '#b24258';
  switch (face) {
    case 'grin':
      p.poly([[cx - 4, y - 1], [cx + 4, y - 1], [cx + 2, y + 3], [cx - 2, y + 3]], '#8c263a');
      p.rect(cx - 2, y + 1, 4, 2, '#f88ea4');
      p.rect(cx - 3, y - 1, 6, 1, '#ffffff');
      break;
    case 'surprised':
      p.ellipse(cx, y + 1, 2.1, 2.5, '#8c263a');
      p.px(cx, y + 2, '#f88ea4');
      break;
    case 'smile': case 'tease':
      p.px(cx - 3, y - 1, M); p.rect(cx - 2, y, 4, 1, M); p.px(cx + 2, y - 1, M); break;
    case 'sad':
      p.px(cx - 2, y + 1, M); p.rect(cx - 1, y, 2, 1, M); p.px(cx + 1, y + 1, M); break;
    case 'pout':
      p.rect(cx - 1, y - 1, 2, 3, M); p.px(cx + 1, y, M); break;
    case 'worried': case 'dizzy':
      for (let i = -3; i <= 3; i++) p.px(cx + i, y + (i % 2 === 0 ? 0 : 1), M); break;
    case 'serious':
      p.rect(cx - 2, y, 4, 1, M); break;
    default:
      p.rect(cx - 1, y, 3, 1, M); p.px(cx - 2, y - 1, M);
  }
};

const blushLines = (p: Pix, x: number, y: number) => {
  for (let i = 0; i < 3; i++) p.line(x + i * 3, y + 2, x + i * 3 + 2, y, '#f06b88');
};
const sweat = (p: Pix, x: number, y: number) => {
  p.poly([[x, y], [x - 2, y + 4], [x + 2, y + 4]], '#9ed0ff');
  p.ellipse(x, y + 4.5, 2.2, 2, '#9ed0ff');
  p.px(x - 1, y + 3, '#ffffff');
};

// ---------------- 李豆沙（宝蓝外套 + 白内搭 + 头顶圆墨镜 + 熊猫耳 + 右脸蓝十字） ----------------
const drawDousha = (face: Face): Pix => {
  const p = new Pix(64, 64);
  const HAIR = '#eff2fa', HAIR_M = '#dce3f2', HAIR_S = '#c2cce0';
  const HAIR_IN = '#6ea0f2', HAIR_IN_HI = '#a4c8ff';
  // 后发（带层次阴影与右侧蓝挑染）
  p.ellipse(32, 27, 21.5, 17, HAIR);
  p.poly([[10.5, 30], [53.5, 30], [57, 63], [7, 63]], HAIR);
  p.poly([[10.5, 32], [17, 34], [15, 63], [7, 63]], HAIR_M);
  p.poly([[10, 44], [13, 44], [9, 63], [7, 63]], HAIR_S);
  p.poly([[49, 34], [55, 39], [57, 63], [51, 63]], HAIR_IN);
  p.poly([[51, 41], [54, 44], [55, 60], [52, 60]], HAIR_IN_HI);
  // 衣服：宝蓝开衫外套 + 白内搭 + 翻领与肩部折痕
  p.poly([[6, 64], [9, 55], [20, 49], [44, 49], [55, 55], [58, 64]], '#3b6fd8');
  p.poly([[25, 49], [39, 49], [32, 62]], '#ffffff');
  p.poly([[27, 49], [37, 49], [32, 54]], '#eef4ff');
  p.line(25, 49, 31, 62, '#274da3'); p.line(39, 49, 33, 62, '#274da3');
  p.line(24, 50, 30, 62, '#6292ef'); p.line(40, 50, 34, 62, '#6292ef');
  p.poly([[9, 55], [20, 49], [22, 52], [12, 60]], '#274da3');
  p.poly([[55, 55], [44, 49], [42, 52], [52, 60]], '#274da3');
  p.rect(14, 58, 4, 1, '#5888e8'); p.rect(46, 58, 4, 1, '#5888e8');
  p.px(32, 56, '#f9a8d4'); // 小粉饰扣细节
  // 脖子与锁骨影
  p.rect(27, 42, 10, 9, SKIN); p.rect(27, 42, 10, 2, SKIN_S); p.rect(29, 44, 6, 1, SKIN_S);
  // 脸（柔和下巴轮廓 + 顶部刘海投影）
  p.ellipse(32, 32.5, 14.2, 13.5, SKIN);
  p.poly([[20, 38], [44, 38], [36, 47], [28, 47]], SKIN);
  p.rect(28, 45, 8, 1, SKIN_HI);
  // 顶发 + 刘海层次
  p.ellipse(32, 22, 17.5, 12.5, HAIR);
  p.ellipse(32, 20, 15, 7, '#f8faff');
  const bang = (x: number, len: number, w = 3.4) => {
    p.poly([[x - w, 21], [x + w, 21], [x + 0.6, 21 + len]], HAIR);
    p.line(x - w * 0.45, 22, x + 0.2, 20 + len, HAIR_M);
  };
  bang(17, 13); bang(21, 10); bang(25, 12); bang(29.5, 8); bang(34, 11); bang(38.5, 9); bang(42.5, 12); bang(46.5, 14);
  // 侧发与蓝挑染
  p.poly([[13, 22], [19, 24], [19, 49], [14, 52]], HAIR);
  p.line(14, 28, 15, 49, HAIR_M);
  p.poly([[45, 24], [51, 22], [50, 52], [45, 49]], HAIR);
  p.poly([[47, 34], [50, 32], [50, 50], [47, 47]], HAIR_IN);
  p.line(48, 36, 48, 46, HAIR_IN_HI);
  // 头顶天使环高光
  p.rect(20, 14, 24, 1, '#ffffff'); p.rect(23, 13, 18, 1, '#ffffff');
  // 熊猫耳（带内耳质感与小高光）
  p.circle(14, 10, 6.6, '#262733'); p.circle(14, 10.5, 3.2, '#434556'); p.px(12, 7, '#5c5f74');
  p.circle(50, 10, 6.6, '#262733'); p.circle(50, 10.5, 3.2, '#434556'); p.px(48, 7, '#5c5f74');
  // 头顶大墨镜（双色镜片 + 镜框高光）
  p.circle(24.5, 14, 5.2, '#3d2a27'); p.circle(39.5, 14, 5.2, '#3d2a27');
  p.circle(24.5, 14, 4.0, '#543c37'); p.circle(39.5, 14, 4.0, '#543c37');
  p.rect(29, 13, 6, 2, '#3d2a27'); p.rect(30, 13, 4, 1, '#8c6e60');
  p.line(21, 12, 24, 10, '#c8a795'); p.px(21, 13, '#ffffff');
  p.line(36, 12, 39, 10, '#c8a795'); p.px(36, 13, '#ffffff');
  // 眼 / 嘴 / 腮红
  eyePair(p, face, '#2c5bd6', '#6da0fa', 24.5, 39.5, 29);
  if (face !== 'dizzy') {
    p.ellipse(22, 41, 2.8, 1.2, BLUSH);
    p.ellipse(43, 41, 2.8, 1.2, BLUSH);
    p.px(21, 41, '#ffd4df'); p.px(42, 41, '#ffd4df');
  }
  if (face === 'blush') { blushLines(p, 17, 39); blushLines(p, 39, 39); }
  // 标志性右脸蓝十字（画面左侧脸颊）
  p.rect(17, 40, 3, 1, '#3b82f6'); p.rect(18, 39, 1, 3, '#3b82f6'); p.px(18, 40, '#93c5fd');
  p.px(32, 38, SKIN_S);
  mouth(p, face, 32, 44);
  if (face === 'worried' || face === 'dizzy') sweat(p, 49, 24);
  p.outline(OUT);
  return p;
};

// ---------------- 室友姐（橘发猫耳 + 琥珀眼 + 奶油色高领毛衣） ----------------
const drawNovus = (face: Face): Pix => {
  const p = new Pix(64, 64);
  const HAIR = '#e07a43', HAIR_M = '#cb6632', HAIR_S = '#ad4f23', HAIR_HI = '#f7aa74', HAIR_SPEC = '#ffd0a6';
  // 猫耳（蓬松绒毛层次）
  p.poly([[12, 20], [16, 2], [27, 13]], HAIR);
  p.poly([[15, 16], [17, 6], [23, 13]], '#ffcca8');
  p.poly([[16, 15], [17, 9], [21, 13]], '#ffa894');
  p.poly([[37, 13], [48, 2], [52, 20]], HAIR);
  p.poly([[41, 13], [47, 6], [49, 16]], '#ffcca8');
  p.poly([[43, 13], [47, 9], [48, 15]], '#ffa894');
  // 后发（披肩长发 + 底部层次影）
  p.ellipse(32, 31, 19.5, 18, HAIR);
  p.rect(12, 30, 40, 34, HAIR);
  p.rect(12, 48, 40, 8, HAIR_M);
  p.rect(12, 56, 40, 8, HAIR_S);
  // 衣服：奶油色竖纹高领针织毛衣
  p.poly([[6, 64], [9, 55], [21, 50], [43, 50], [55, 55], [58, 64]], '#fbf0dc');
  p.rect(25, 45, 14, 8, '#f4e3c4');
  p.rect(25, 45, 14, 2, '#fff8ea');
  p.rect(25, 51, 14, 2, '#e3caa0');
  for (let x = 11; x < 54; x += 4) {
    p.line(x, 55, x - 1, 63, '#e8d2ad');
    p.line(x + 1, 55, x, 63, '#fff9ee');
  }
  // 脖子 + 脸
  p.rect(28, 42, 8, 5, SKIN); p.rect(28, 42, 8, 2, SKIN_S);
  p.ellipse(32, 32.5, 13.8, 13.2, SKIN);
  p.poly([[21, 38], [43, 38], [36, 46], [28, 46]], SKIN);
  p.rect(28, 44, 8, 1, SKIN_HI);
  // 刘海（厚实顺滑 + 暖色高光带）
  p.ellipse(32, 21, 17, 11, HAIR);
  const bang = (x: number, len: number) => {
    p.poly([[x - 4, 20], [x + 4, 20], [x, 20 + len]], HAIR);
    p.line(x - 1, 21, x, 19 + len, HAIR_M);
  };
  bang(18, 11); bang(24, 9); bang(30, 10); bang(36, 9); bang(42, 10); bang(47, 12);
  p.line(21, 14, 42, 13, HAIR_HI); p.line(24, 13, 38, 12, HAIR_SPEC);
  // 包脸长侧发
  p.poly([[14, 22], [20, 25], [21, 58], [18, 63], [14, 60]], HAIR);
  p.poly([[44, 25], [50, 22], [50, 60], [46, 63], [43, 58]], HAIR);
  p.line(16, 30, 16, 48, HAIR_HI); p.line(48, 30, 48, 48, HAIR_HI);
  p.line(16, 50, 17, 61, HAIR_S); p.line(48, 50, 47, 61, HAIR_S);
  // 眼 / 嘴
  eyePair(p, face, '#9a5b2e', '#d99352', 25, 39, 29);
  if (face !== 'dizzy') {
    p.ellipse(22, 41, 2.6, 1.1, BLUSH);
    p.ellipse(42, 41, 2.6, 1.1, BLUSH);
  }
  if (face === 'blush') { blushLines(p, 17, 39); blushLines(p, 39, 39); }
  p.px(32, 38, SKIN_S);
  mouth(p, face, 32, 43);
  if (face === 'worried') sweat(p, 48, 26);
  p.outline('#3b2318');
  return p;
};

// ---------------- Kimo熊（圆团子熊猫 + 单侧右脸蓝星 + 大红针织围巾） ----------------
const drawKimo = (face: Face): Pix => {
  const p = new Pix(64, 64);
  const BLACK = '#272a32', BLACK_HI = '#424754';
  // 圆耳（带柔和高光）
  p.circle(14, 14, 8.5, BLACK); p.circle(12, 11, 2.4, BLACK_HI);
  p.circle(50, 14, 8.5, BLACK); p.circle(48, 11, 2.4, BLACK_HI);
  // 身体
  p.ellipse(32, 62, 22, 10, '#ffffff');
  p.ellipse(32, 63, 20, 6, '#edf0f7');
  // 大红色针织围巾（红底 + 暗红折纹 + 亮红针织高光）
  p.rect(13, 51, 38, 7, '#dc2626');
  p.rect(13, 51, 38, 1, '#f87171');
  p.rect(13, 57, 38, 1, '#991b1b');
  for (let x = 16; x < 48; x += 5) p.line(x, 52, x - 1, 56, '#b91c1c');
  // 垂下的围巾尾
  p.rect(38, 52, 7, 11, '#dc2626');
  p.rect(38, 52, 1, 11, '#991b1b');
  p.rect(44, 52, 1, 11, '#991b1b');
  p.rect(40, 53, 2, 8, '#ef4444');
  p.rect(38, 62, 7, 2, '#991b1b');
  // 圆润白脸（底部柔和暖阴影）
  p.ellipse(32, 34.5, 23, 20.5, '#ffffff');
  p.ellipse(32, 43.5, 20, 9.5, '#f6f3ee');
  p.ellipse(32, 48, 17, 5, '#ebe7e2');
  p.rect(24, 17, 16, 2, '#ffffff');
  // 黑眼圈
  p.ellipse(21.5, 34, 6.5, 8, BLACK); p.ellipse(42.5, 34, 6.5, 8, BLACK);
  const eye = (cx: number) => {
    if (face === 'smile' || face === 'grin' || face === 'closed') {
      for (let i = -2; i <= 2; i++) {
        const dy = Math.round(Math.sqrt(4 - i * i) * (face === 'closed' ? -0.6 : 0.85));
        p.px(cx + i, 34 - dy, '#ffffff');
        p.px(cx + i, 35 - dy, '#dbeafe');
      }
      return;
    }
    const h = face === 'sad' ? 2.2 : face === 'serious' ? 2 : 3.1;
    p.ellipse(cx, 34.5, 2.5, h, '#3556c9');
    p.ellipse(cx, 35.5, 1.8, Math.max(1, h - 1.2), '#60a5fa');
    p.px(cx - 1, 33, '#ffffff'); p.px(cx + 1, 36, '#dbeafe');
    if (face === 'sad') { p.rect(cx - 3, 31, 6, 2, BLACK); p.px(cx - 2, 38, '#93c5fd'); }
  };
  eye(22); eye(42);
  // 鼻子 + ω 嘴
  p.ellipse(32, 41.5, 3.1, 2, BLACK); p.px(31, 40.5, BLACK_HI);
  p.px(30, 44, BLACK); p.px(31, 45, BLACK); p.px(32, 44, BLACK); p.px(33, 45, BLACK); p.px(34, 44, BLACK);
  // 仅右侧脸颊一颗浅蓝小星星（左侧纯白+粉腮红）
  const star: [number, number][] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const r = i % 2 === 0 ? 4.2 : 1.9;
    star.push([47 + Math.cos(a) * r, 43.5 + Math.sin(a) * r]);
  }
  p.poly(star, '#8db8f5');
  p.px(47, 43, '#d8ebff');
  p.ellipse(17.5, 43.5, 2.8, 1.2, '#ffb8c8');
  p.outline('#1a1c22');
  return p;
};

const cacheMap = new Map<string, HTMLCanvasElement>();
export const portrait = (who: Who, face: Face = 'normal', ink = false): HTMLCanvasElement => {
  const k = `${who}:${face}:${ink}`;
  let c = cacheMap.get(k);
  if (c) return c;
  const p = who === 'dousha' ? drawDousha(face) : who === 'novus' ? drawNovus(face) : drawKimo(face);
  if (ink) inkRemap(p);
  c = p.toCanvas();
  cacheMap.set(k, c);
  return c;
};

export const ALL_FACES: Face[] = ['normal', 'smile', 'grin', 'blush', 'surprised', 'sad', 'worried', 'dizzy', 'pout', 'closed', 'serious', 'tease'];
