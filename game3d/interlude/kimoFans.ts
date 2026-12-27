// ============================================================
// 直播间里的 Kimo熊（观众）：名字 + 头像。
//
// 现在这些都是编出来的名字，头像是程序画的小熊猫。
// 想放真实的 Kimo熊：先征得本人同意，再把 { id: 'B站昵称', avatar: '图片地址' } 加进 KIMO_FANS，
// 头像图片建议下载后放到 public/interlude/fans/ 里，avatar 写成 'interlude/fans/xxx.png'（相对路径）。
// 没写 avatar 的会用程序画的头像。
// ============================================================
export interface KimoFan { id: string; avatar?: string; }

export const KIMO_FANS: KimoFan[] = [
  { id: '熊猫打工人' }, { id: '今天也来看豆沙' }, { id: '竹子味的kimo' }, { id: '不睡觉的熊' },
  { id: 'kimo熊0421' }, { id: '橘子汽水熊' }, { id: '路过的熊猫' }, { id: '戴墨镜的kimo' },
  { id: '小豆保护协会' }, { id: '熬夜kimo熊' }, { id: '一只普通的熊' }, { id: '黑眼圈kimo' },
  { id: '熊猫奶茶去冰' }, { id: '星星收集员' }, { id: '在线等开播' }, { id: '弹幕制造机' },
  { id: '复读熊' }, { id: '打call熊' }, { id: '豆沙糕不是豆沙' }, { id: '马桶前排' },
  { id: '王冠保管员' }, { id: '想吃竹笋' }, { id: '蹲一个开麦' }, { id: '圆滚滚kimo' },
];

/** 程序画的头像：彩色圆底 + 小熊猫脸（不同的配色、配件） */
const cache = new Map<number, HTMLCanvasElement>();
export function fanAvatar(seed: number): HTMLCanvasElement {
  if (cache.has(seed)) return cache.get(seed)!;
  const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d')!;
  const bgs = ['#ffb3c4', '#a8d2ff', '#ffe08a', '#c8f0b0', '#d7c4ff', '#ffc9a8', '#9fe3e0', '#f7a8d8'];
  x.fillStyle = bgs[seed % bgs.length]; x.beginPath(); x.arc(48, 48, 48, 0, 7); x.fill();
  // 熊猫脸：和 Kimo熊 一个模子的馒头脸
  const D = '#4b4854', I = '#17141d'; x.fillStyle = D; x.beginPath(); x.arc(21, 33, 11, 0, 7); x.arc(75, 33, 11, 0, 7); x.fill();
  x.fillStyle = '#fdfbf6'; x.beginPath(); x.moveTo(48, 19); x.bezierCurveTo(67, 19, 83, 38, 83, 57); x.bezierCurveTo(83, 72, 70, 78, 48, 78); x.bezierCurveTo(26, 78, 13, 72, 13, 57); x.bezierCurveTo(13, 38, 29, 19, 48, 19); x.fill();
  x.fillStyle = D; for (const s of [-1, 1]) { x.save(); x.translate(48 + s * 15, 43); x.rotate(s * .35); x.beginPath(); x.ellipse(0, 0, 11, 8.5, 0, 0, 7); x.fill(); x.restore(); }
  x.strokeStyle = I; x.lineCap = 'round'; x.lineWidth = 3.6; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(48 + s * 10.5, 44); x.lineTo(48 + s * 17.5, 44); x.stroke(); }
  x.lineWidth = 2.6; x.beginPath(); for (const s of [-1, 1]) { x.moveTo(48, 50.5); x.quadraticCurveTo(48 + s * .6, 54.5, 48 + s * 3.8, 54.5); x.quadraticCurveTo(48 + s * 6.8, 54.5, 48 + s * 7.2, 51); } x.stroke();
  x.fillStyle = '#ffb2bf'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(48 + s * 20, 57.5, 4.2, 2.5, 0, 0, 7); x.fill(); }
  // 配件
  const acc = Math.floor(seed / 8) % 5;
  if (acc === 1) { x.fillStyle = '#1b1b22'; x.fillRect(28, 38, 40, 4); x.beginPath(); x.ellipse(34, 44, 11, 8, 0, 0, 7); x.ellipse(62, 44, 11, 8, 0, 0, 7); x.fill(); }      // 墨镜
  if (acc === 2) { x.fillStyle = '#ff5a7a'; x.beginPath(); x.moveTo(64, 22); x.lineTo(80, 14); x.lineTo(78, 32); x.closePath(); x.moveTo(64, 22); x.lineTo(50, 12); x.lineTo(54, 30); x.closePath(); x.fill(); } // 蝴蝶结
  if (acc === 3) { x.fillStyle = '#ffd25a'; x.beginPath(); x.moveTo(30, 26); x.lineTo(34, 10); x.lineTo(42, 20); x.lineTo(48, 6); x.lineTo(54, 20); x.lineTo(62, 10); x.lineTo(66, 26); x.closePath(); x.fill(); } // 小王冠
  if (acc === 4) { x.fillStyle = '#4caf50'; x.beginPath(); x.ellipse(48, 18, 6, 12, 0.4, 0, 7); x.fill(); }                                         // 竹叶
  cache.set(seed, c); return c;
}
