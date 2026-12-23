// ============================================================
// 间章里所有提示都用图标，不用字。这里把图标画在 canvas 上，
// 同一张图既能当 3D 场景里的 Sprite，也能当 HUD 上的 <img>。
// ============================================================
import * as THREE from 'three';

export type IconKind = 'pot' | 'alarm' | 'window' | 'wifi' | 'paper' | 'panda' | 'orange' | 'crown' | 'hand'
  | 'eye' | 'heart' | 'note' | 'seat' | 'camera' | 'bang' | 'bed' | 'fridge' | 'cards' | 'paw'
  | 'mic' | 'light' | 'phones' | 'chair' | 'laptop' | 'spread' | 'shield' | 'magnet' | 'cat' | 'double' | 'bolt' | 'play' | 'star';

const INK = '#4a3b33';
function draw(c: CanvasRenderingContext2D, kind: IconKind) {
  const circle = (x: number, y: number, r: number, fill = INK) => { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  c.lineCap = c.lineJoin = 'round';
  c.strokeStyle = INK; c.fillStyle = INK; c.lineWidth = 7;
  switch (kind) {
    case 'pot':
      c.fillStyle = '#7d8a9a'; c.beginPath(); c.roundRect(30, 60, 68, 38, 8); c.fill();
      c.fillRect(22, 56, 84, 8); c.fillRect(14, 66, 14, 6); c.fillRect(100, 66, 14, 6);
      c.strokeStyle = '#c9d2dc'; c.lineWidth = 6;
      for (const x of [46, 64, 82]) { c.beginPath(); c.moveTo(x, 48); c.bezierCurveTo(x - 8, 40, x + 8, 34, x, 24); c.stroke(); }
      break;
    case 'alarm':
      circle(64, 70, 32); circle(64, 70, 25, '#fffaf0');
      circle(38, 40, 11); circle(90, 40, 11);
      c.lineWidth = 6; c.beginPath(); c.moveTo(64, 70); c.lineTo(64, 52); c.moveTo(64, 70); c.lineTo(64, 88); c.stroke(); // 七点……其实是六点对面
      c.beginPath(); c.moveTo(64, 70); c.lineTo(50, 80); c.stroke();
      c.lineWidth = 5; for (const s of [-1, 1]) { c.beginPath(); c.arc(64, 70, 46, -Math.PI / 2 + s * 0.9 - 0.25, -Math.PI / 2 + s * 0.9 + 0.25); c.stroke(); }
      break;
    case 'window':
      c.fillStyle = '#a8d2ff'; c.fillRect(26, 30, 44, 68); c.strokeRect(26, 30, 44, 68);
      c.save(); c.translate(70, 30); c.transform(1, -0.25, 0, 1, 0, 0); c.fillStyle = '#d6ebff'; c.fillRect(0, 0, 30, 68); c.strokeRect(0, 0, 30, 68); c.restore();
      c.lineWidth = 5; for (const y of [44, 64, 84]) { c.beginPath(); c.moveTo(4, y); c.quadraticCurveTo(14, y - 8, 22, y); c.stroke(); }
      break;
    case 'wifi':
      c.lineWidth = 9; for (const r of [16, 32, 48]) { c.beginPath(); c.arc(64, 92, r, -Math.PI * 0.78, -Math.PI * 0.22); c.stroke(); }
      circle(64, 92, 7);
      c.strokeStyle = '#ff4d5e'; c.lineWidth = 8; c.beginPath(); c.moveTo(30, 30); c.lineTo(98, 98); c.stroke();
      break;
    case 'paper':
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(52, 64, 22, 30, 0, 0, 7); c.fill(); c.stroke();
      c.fillRect(52, 34, 34, 60); c.beginPath(); c.moveTo(52, 34); c.lineTo(86, 34); c.moveTo(52, 94); c.lineTo(86, 94); c.stroke();
      c.beginPath(); c.ellipse(86, 64, 10, 30, 0, -Math.PI / 2, Math.PI / 2); c.stroke();
      circle(52, 64, 8, '#d9c9b4');
      c.fillStyle = '#fff'; c.fillRect(70, 92, 20, 22); c.strokeRect(70, 92, 20, 22);
      break;
    case 'panda':
      circle(36, 36, 15); circle(92, 36, 15);
      c.fillStyle = '#fff'; c.beginPath(); c.arc(64, 68, 40, 0, 7); c.fill(); c.lineWidth = 5; c.stroke();
      c.beginPath(); c.ellipse(48, 64, 10, 13, -0.5, 0, 7); c.ellipse(80, 64, 10, 13, 0.5, 0, 7); c.fill();
      circle(64, 84, 5);
      // 墨镜
      c.fillStyle = 'rgba(30,30,40,.85)'; c.fillRect(34, 56, 26, 14); c.fillRect(68, 56, 26, 14); c.fillRect(58, 58, 12, 4);
      break;
    case 'orange':
      circle(64, 72, 34, '#f08a24');
      c.fillStyle = '#4f9a4a'; c.beginPath(); c.ellipse(76, 34, 18, 9, -0.5, 0, 7); c.fill();
      c.lineWidth = 5; c.beginPath(); c.moveTo(64, 40); c.lineTo(66, 30); c.stroke();
      circle(52, 62, 6, 'rgba(255,255,255,.55)');
      break;
    case 'crown':
      c.fillStyle = '#f2c14e'; c.beginPath(); c.moveTo(24, 92); c.lineTo(20, 40); c.lineTo(44, 62); c.lineTo(64, 30); c.lineTo(84, 62); c.lineTo(108, 40); c.lineTo(104, 92); c.closePath(); c.fill();
      c.lineWidth = 5; c.stroke(); circle(64, 74, 7, '#d94a6a');
      break;
    case 'hand':
      c.fillStyle = '#ffe2c8'; c.beginPath(); c.roundRect(40, 50, 50, 50, 14); c.fill(); c.stroke();
      for (const [x, h] of [[46, 34], [58, 42], [70, 40], [82, 30]] as const) { c.beginPath(); c.roundRect(x - 5, 56 - h, 11, h + 8, 6); c.fill(); c.stroke(); }
      break;
    case 'eye':
      c.lineWidth = 7; c.beginPath(); c.moveTo(18, 64); c.quadraticCurveTo(64, 20, 110, 64); c.quadraticCurveTo(64, 108, 18, 64); c.stroke();
      circle(64, 64, 14);
      break;
    case 'heart':
      c.fillStyle = '#ff6b8b'; c.beginPath(); c.moveTo(64, 100); c.bezierCurveTo(14, 66, 30, 26, 64, 48); c.bezierCurveTo(98, 26, 114, 66, 64, 100); c.fill();
      break;
    case 'note':
      c.fillRect(70, 30, 8, 54); c.beginPath(); c.ellipse(60, 86, 16, 12, -0.4, 0, 7); c.fill(); c.fillRect(70, 30, 28, 10);
      break;
    case 'seat':
      c.fillStyle = '#c99a62'; c.fillRect(28, 64, 72, 34); c.strokeRect(28, 64, 72, 34);
      c.beginPath(); c.moveTo(28, 64); c.lineTo(40, 50); c.lineTo(88, 50); c.lineTo(100, 64); c.stroke();
      c.lineWidth = 6; c.beginPath(); c.moveTo(64, 30); c.lineTo(64, 44); c.moveTo(52, 36); c.lineTo(64, 46); c.lineTo(76, 36); c.stroke();
      break;
    case 'camera':
      c.fillStyle = INK; c.beginPath(); c.roundRect(20, 42, 88, 56, 10); c.fill(); c.fillRect(44, 32, 26, 14);
      circle(64, 70, 20, '#fffaf0'); circle(64, 70, 12);
      break;
    case 'bang':
      c.fillRect(57, 24, 14, 56); circle(64, 98, 9);
      break;
    case 'bed':
      c.fillStyle = '#a8c6f0'; c.fillRect(20, 66, 88, 22); c.strokeRect(20, 66, 88, 22);
      c.fillStyle = '#fff'; c.fillRect(24, 54, 28, 14); c.strokeRect(24, 54, 28, 14);
      c.lineWidth = 6; c.beginPath(); c.moveTo(64, 46); c.lineTo(64, 20); c.moveTo(52, 30); c.lineTo(64, 18); c.lineTo(76, 30); c.stroke();
      break;
    case 'mic':
      c.fillStyle = INK; c.beginPath(); c.roundRect(50, 20, 28, 50, 14); c.fill();
      c.lineWidth = 7; c.beginPath(); c.moveTo(38, 56); c.quadraticCurveTo(64, 96, 90, 56); c.stroke(); c.fillRect(60, 84, 8, 18); c.fillRect(46, 100, 36, 8);
      break;
    case 'light':
      c.lineWidth = 12; c.strokeStyle = '#ffd25a'; c.beginPath(); c.arc(64, 52, 30, 0, 7); c.stroke();
      c.lineWidth = 6; c.strokeStyle = INK; c.beginPath(); c.moveTo(64, 82); c.lineTo(64, 112); c.moveTo(48, 112); c.lineTo(80, 112); c.stroke();
      break;
    case 'phones':
      c.lineWidth = 9; c.beginPath(); c.arc(64, 66, 34, Math.PI, 0); c.stroke();
      c.fillStyle = '#ff8fb0'; c.beginPath(); c.roundRect(22, 62, 20, 34, 8); c.roundRect(86, 62, 20, 34, 8); c.fill();
      break;
    case 'chair':
      c.fillStyle = '#ff8fb0'; c.beginPath(); c.roundRect(40, 22, 48, 50, 10); c.fill(); c.fillRect(34, 70, 60, 12);
      c.fillStyle = INK; c.fillRect(60, 82, 8, 18); c.fillRect(38, 100, 52, 6);
      break;
    case 'laptop':
      c.fillStyle = '#d8dce4'; c.beginPath(); c.roundRect(30, 28, 68, 46, 6); c.fill(); c.fillStyle = '#6fa6ee'; c.fillRect(36, 34, 56, 34);
      c.fillStyle = INK; c.beginPath(); c.moveTo(22, 80); c.lineTo(106, 80); c.lineTo(98, 94); c.lineTo(30, 94); c.closePath(); c.fill();
      break;
    case 'spread':
      c.lineWidth = 7; for (const a of [-0.5, 0, 0.5]) { c.beginPath(); c.moveTo(64, 100); c.lineTo(64 + Math.sin(a) * 60, 100 - Math.cos(a) * 70); c.stroke(); }
      break;
    case 'double':
      c.fillStyle = '#ff6b8b'; for (const x of [46, 82]) { c.beginPath(); c.moveTo(x, 96); c.bezierCurveTo(x - 24, 74, x - 16, 44, x, 60); c.bezierCurveTo(x + 16, 44, x + 24, 74, x, 96); c.fill(); }
      break;
    case 'shield':
      c.fillStyle = '#6fa6ee'; c.beginPath(); c.moveTo(64, 18); c.lineTo(100, 32); c.lineTo(100, 62); c.quadraticCurveTo(98, 94, 64, 110); c.quadraticCurveTo(30, 94, 28, 62); c.lineTo(28, 32); c.closePath(); c.fill();
      break;
    case 'magnet':
      c.lineWidth = 18; c.strokeStyle = '#e86a6a'; c.beginPath(); c.arc(64, 58, 28, Math.PI, 0); c.stroke();
      c.fillStyle = '#e86a6a'; c.fillRect(27, 56, 18, 30); c.fillRect(83, 56, 18, 30); c.fillStyle = '#ddd'; c.fillRect(27, 86, 18, 14); c.fillRect(83, 86, 18, 14);
      break;
    case 'cat':
      c.fillStyle = '#e8793a'; c.beginPath(); c.moveTo(30, 60); c.lineTo(34, 22); c.lineTo(56, 44); c.lineTo(72, 44); c.lineTo(94, 22); c.lineTo(98, 60); c.quadraticCurveTo(98, 104, 64, 104); c.quadraticCurveTo(30, 104, 30, 60); c.fill();
      circle(50, 70, 5); circle(78, 70, 5);
      break;
    case 'bolt':
      c.fillStyle = '#ffd25a'; c.beginPath(); c.moveTo(70, 14); c.lineTo(36, 70); c.lineTo(60, 70); c.lineTo(52, 114); c.lineTo(92, 52); c.lineTo(66, 52); c.closePath(); c.fill(); c.lineWidth = 4; c.stroke();
      break;
    case 'star':
      c.fillStyle = '#4aa8ff'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 20 : 46; c.lineTo(64 + Math.cos(a) * r, 66 + Math.sin(a) * r); } c.closePath(); c.fill(); c.lineWidth = 5; c.stroke();
      break;
    case 'play':
      c.beginPath(); c.moveTo(46, 30); c.lineTo(100, 64); c.lineTo(46, 98); c.closePath(); c.fill();
      break;
    case 'paw':
      c.fillStyle = '#c99a62'; c.beginPath(); c.roundRect(22, 34, 84, 66, 8); c.fill(); c.lineWidth = 5; c.stroke();
      c.fillStyle = INK; c.beginPath(); c.ellipse(64, 76, 13, 10, 0, 0, 7); c.fill();
      for (const [x, y] of [[47, 62], [57, 54], [71, 54], [81, 62]]) { c.beginPath(); c.ellipse(x, y, 5, 6, 0, 0, 7); c.fill(); }
      break;
    case 'cards':
      c.save(); c.translate(52, 66); c.rotate(-0.25); c.fillStyle = '#2b3d7a'; c.beginPath(); c.roundRect(-20, -30, 40, 58, 6); c.fill(); c.restore();
      c.save(); c.translate(76, 62); c.rotate(0.2); c.fillStyle = '#fffaf0'; c.beginPath(); c.roundRect(-20, -30, 40, 58, 6); c.fill(); c.lineWidth = 4; c.stroke();
      c.fillStyle = '#ff5a7a'; c.beginPath(); c.moveTo(0, 14); c.bezierCurveTo(-16, 2, -10, -12, 0, -4); c.bezierCurveTo(10, -12, 16, 2, 0, 14); c.fill(); c.restore();
      break;
    case 'fridge':
      c.fillStyle = '#eef3f6'; c.beginPath(); c.roundRect(36, 18, 56, 94, 8); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(36, 50); c.lineTo(92, 50); c.moveTo(80, 30); c.lineTo(80, 42); c.moveTo(80, 60); c.lineTo(80, 78); c.stroke();
      break;
  }
}

const urls = new Map<string, string>();
const texes = new Map<string, THREE.Texture>();
function canvasFor(kind: IconKind, bg: string) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const c = cv.getContext('2d')!;
  if (bg !== 'none') {
    c.fillStyle = bg; c.beginPath(); c.arc(64, 64, 60, 0, 7); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 5; c.stroke();
    c.save(); c.translate(64, 64); c.scale(0.78, 0.78); c.translate(-64, -64); draw(c, kind); c.restore();
  } else draw(c, kind);
  return cv;
}
export function iconURL(kind: IconKind, bg = '#fffaf0') {
  const k = kind + bg; if (!urls.has(k)) urls.set(k, canvasFor(kind, bg).toDataURL()); return urls.get(k)!;
}
export function iconTex(kind: IconKind, bg = '#fffaf0') {
  const k = kind + bg;
  if (!texes.has(k)) { const t = new THREE.CanvasTexture(canvasFor(kind, bg)); t.colorSpace = THREE.SRGBColorSpace; texes.set(k, t); }
  return texes.get(k)!;
}
/** 透过墙也看得见的提示图标 */
export function iconSprite(kind: IconKind, bg = '#fffaf0', size = 0.4) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: iconTex(kind, bg), depthTest: false, depthWrite: false, transparent: true, toneMapped: false }));
  s.scale.setScalar(size); s.renderOrder = 20;
  return s;
}
/** 键帽（只有一个字母，当成图形用） */
export const keycap = (k: string, w = 30) =>
  `<span style="display:inline-grid;place-items:center;min-width:${w}px;height:30px;padding:0 6px;border-radius:7px;background:#fffaf0;color:${INK};font:800 15px system-ui,sans-serif;box-shadow:0 3px 0 #c9b8a6">${k}</span>`;
