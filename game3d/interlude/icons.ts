// ============================================================
// 间章里所有提示都用图标，不用字。这里把图标画在 canvas 上，
// 同一张图既能当 3D 场景里的 Sprite，也能当 HUD 上的 <img>。
// ============================================================
import * as THREE from 'three';

export type IconKind = 'pot' | 'alarm' | 'window' | 'wifi' | 'paper' | 'panda' | 'orange' | 'crown' | 'hand'
  | 'eye' | 'heart' | 'note' | 'seat' | 'camera' | 'bang' | 'bed' | 'fridge' | 'cards' | 'paw'
  | 'mic' | 'light' | 'phones' | 'chair' | 'laptop' | 'spread' | 'shield' | 'magnet' | 'cat' | 'double' | 'bolt' | 'play' | 'star'
  | 'foam' | 'whisper' | 'horn' | 'bowl' | 'scissors' | 'rewind' | 'jar' | 'coupon' | 'cup' | 'table' | 'curtain' | 'bulb' | 'slipper' | 'letter' | 'door' | 'fish' | 'mask' | 'party';

const INK = '#4a3b33';
function draw(c: CanvasRenderingContext2D, kind: IconKind) {
  const circle = (x: number, y: number, r: number, fill = INK) => { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  c.lineCap = c.lineJoin = 'round';
  c.strokeStyle = INK; c.fillStyle = INK; c.lineWidth = 7;
  switch (kind) {
    case 'party':
      c.fillStyle = '#ffc83a'; c.beginPath(); c.moveTo(16, 112); c.lineTo(44, 44); c.lineTo(84, 84); c.closePath(); c.fill(); c.strokeStyle = '#ff6a8a'; c.lineWidth = 8; c.beginPath(); c.moveTo(34, 70); c.lineTo(58, 95); c.stroke(); c.fillStyle = '#e8963a'; c.beginPath(); c.ellipse(64, 64, 28, 9, Math.PI / 4, 0, 7); c.fill();
      c.lineWidth = 6; c.strokeStyle = '#4aa8f0'; c.beginPath(); c.moveTo(68, 52); c.quadraticCurveTo(62, 34, 76, 28); c.quadraticCurveTo(88, 22, 82, 8); c.stroke(); c.strokeStyle = '#6ac08a'; c.beginPath(); c.moveTo(78, 62); c.quadraticCurveTo(96, 68, 102, 54); c.quadraticCurveTo(106, 42, 120, 46); c.stroke(); circle(52, 24, 6, '#ff6a8a'); circle(104, 24, 7, '#ffb02a'); circle(104, 84, 6, '#a87aff'); circle(90, 44, 5, '#ff6a8a'); break;
    case 'fish':
      c.fillStyle = '#ff6a3a'; c.beginPath(); c.ellipse(54, 66, 34, 23, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(82, 66); c.quadraticCurveTo(100, 36, 118, 42); c.quadraticCurveTo(108, 66, 118, 92); c.quadraticCurveTo(98, 96, 82, 66); c.fill(); c.beginPath(); c.moveTo(42, 46); c.quadraticCurveTo(56, 26, 74, 48); c.fill(); circle(38, 60, 7, '#fffaf0'); circle(37, 60, 4);
      c.strokeStyle = '#ffd0b0'; c.lineWidth = 4; for (const x of [58, 68]) { c.beginPath(); c.arc(x - 8, 66, 12, -.8, .8); c.stroke(); } break;
    case 'mask':
      circle(38, 38, 13); circle(90, 38, 13); circle(64, 68, 38, '#fffaf0'); c.lineWidth = 6; c.beginPath(); c.arc(64, 68, 38, 0, 7); c.stroke(); for (const s of [-1, 1]) { c.save(); c.translate(64 + s * 16, 64); c.rotate(s * .5); c.beginPath(); c.ellipse(0, 0, 8, 12, 0, 0, 7); c.fill(); c.restore(); } circle(64, 80, 4); break;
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
    case 'foam':
      c.fillStyle = '#6f63b5'; c.beginPath(); c.roundRect(20, 20, 88, 88, 8); c.fill();
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const x = 24 + i * 27, y = 24 + j * 27; c.fillStyle = '#a99cf0'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 26, y); c.lineTo(x + 13, y + 13); c.fill(); c.fillStyle = '#4d4390'; c.beginPath(); c.moveTo(x + 26, y + 26); c.lineTo(x, y + 26); c.lineTo(x + 13, y + 13); c.fill(); }
      c.fillStyle = '#ffd25a'; c.save(); c.translate(98, 26); c.rotate(.7); c.fillRect(-20, -7, 40, 14); c.restore();
      break;
    case 'whisper':
      c.fillStyle = '#ffd9c2'; c.beginPath(); c.arc(64, 64, 44, 0, 7); c.fill(); c.stroke();
      circle(47, 54, 6); circle(81, 54, 6); c.fillStyle = '#ffd9c2'; c.beginPath(); c.roundRect(56, 62, 16, 50, 8); c.fill(); c.lineWidth = 5; c.stroke(); c.beginPath(); c.moveTo(48, 78); c.lineTo(56, 78); c.moveTo(72, 78); c.lineTo(80, 78); c.stroke();
      break;
    case 'horn':
      c.fillStyle = '#ff5a6e'; c.beginPath(); c.moveTo(30, 52); c.lineTo(78, 26); c.lineTo(78, 94); c.lineTo(30, 72); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#fff6e6'; c.beginPath(); c.roundRect(16, 50, 18, 24, 5); c.fill(); c.stroke(); c.beginPath(); c.moveTo(38, 78); c.lineTo(44, 100); c.lineTo(56, 100); c.lineTo(52, 84); c.stroke();
      c.strokeStyle = '#ffb02e'; for (const [y, x] of [[40, 108], [60, 114], [80, 108]]) { c.beginPath(); c.moveTo(90, 60 + (y - 60) * .7); c.lineTo(x, y); c.stroke(); }
      break;
    case 'bowl':
      c.fillStyle = '#ff7a5c'; c.beginPath(); c.moveTo(16, 62); c.lineTo(112, 62); c.quadraticCurveTo(108, 104, 64, 106); c.quadraticCurveTo(20, 104, 16, 62); c.fill(); c.stroke();
      c.strokeStyle = '#ffd98a'; c.lineWidth = 6; for (const x of [36, 54, 72, 90]) { c.beginPath(); c.moveTo(x, 60); c.quadraticCurveTo(x + 8, 46, x - 4, 38); c.stroke(); } c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(70, 56); c.lineTo(108, 16); c.moveTo(82, 58); c.lineTo(118, 24); c.stroke();
      break;
    case 'scissors':
      c.strokeStyle = '#8fa0b8'; c.lineWidth = 10; c.beginPath(); c.moveTo(46, 78); c.lineTo(88, 18); c.moveTo(82, 78); c.lineTo(40, 18); c.stroke();
      c.strokeStyle = '#ff5a7a'; c.lineWidth = 9; for (const x of [38, 90]) { c.beginPath(); c.arc(x, 92, 15, 0, 7); c.stroke(); } circle(64, 52, 5);
      break;
    case 'rewind':
      c.fillStyle = '#6f7cff'; for (const x of [60, 104]) { c.beginPath(); c.moveTo(x, 34); c.lineTo(x, 94); c.lineTo(x - 42, 64); c.closePath(); c.fill(); c.lineWidth = 5; c.stroke(); }
      break;
    case 'jar':
      c.fillStyle = '#c98a4e'; c.beginPath(); c.moveTo(22, 46); c.lineTo(64, 60); c.lineTo(64, 110); c.lineTo(22, 94); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#e3a868'; c.beginPath(); c.moveTo(106, 46); c.lineTo(64, 60); c.lineTo(64, 110); c.lineTo(106, 94); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#f4c48a'; c.beginPath(); c.moveTo(64, 30); c.lineTo(106, 46); c.lineTo(64, 60); c.lineTo(22, 46); c.closePath(); c.fill(); c.stroke(); circle(85, 80, 8); for (const [x, y] of [[77, 68], [86, 65], [95, 67]]) circle(x, y, 3.6);
      break;
    case 'coupon':
      c.save(); c.translate(64, 64); c.rotate(-.22); c.fillStyle = '#ffcf4a'; c.beginPath(); c.roundRect(-50, -28, 100, 56, 8); c.fill(); c.lineWidth = 6; c.stroke(); c.setLineDash([7, 8]); c.lineWidth = 4; c.beginPath(); c.moveTo(18, -26); c.lineTo(18, 26); c.stroke(); c.setLineDash([]); circle(-28, -8, 7, '#d94a3a'); circle(-6, 10, 7, '#d94a3a'); c.strokeStyle = '#d94a3a'; c.lineWidth = 6; c.beginPath(); c.moveTo(-28, 14); c.lineTo(-6, -14); c.stroke(); c.restore();
      break;
    case 'cup':
      c.fillStyle = '#ff9a5c'; c.beginPath(); c.roundRect(26, 40, 60, 66, 10); c.fill(); c.stroke(); c.beginPath(); c.arc(88, 70, 17, -1.4, 1.4); c.stroke();
      circle(47, 66, 4.5); circle(66, 66, 4.5); c.lineWidth = 4; c.beginPath(); c.moveTo(50, 78); c.quadraticCurveTo(56, 84, 62, 78); c.stroke(); c.strokeStyle = '#cfd8e2'; c.lineWidth = 6; for (const x of [44, 64]) { c.beginPath(); c.moveTo(x, 32); c.quadraticCurveTo(x - 8, 24, x, 14); c.stroke(); }
      break;
    case 'table':
      c.fillStyle = '#e8b878'; c.beginPath(); c.moveTo(14, 50); c.lineTo(34, 34); c.lineTo(114, 34); c.lineTo(96, 50); c.closePath(); c.fill(); c.stroke(); c.lineWidth = 6; c.strokeStyle = '#7d8a9a'; c.beginPath(); c.moveTo(28, 52); c.lineTo(84, 104); c.moveTo(84, 52); c.lineTo(28, 104); c.moveTo(104, 46); c.lineTo(112, 92); c.stroke();
      break;
    case 'curtain':
      c.lineWidth = 7; c.beginPath(); c.moveTo(12, 24); c.lineTo(116, 24); c.stroke();
      for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? '#9fd4ff' : '#d8efff'; c.beginPath(); c.moveTo(20 + i * 18, 28); c.lineTo(38 + i * 18, 28); c.lineTo(38 + i * 18, 102); c.quadraticCurveTo(29 + i * 18, 114, 20 + i * 18, 102); c.closePath(); c.fill(); } c.lineWidth = 5; c.beginPath(); c.moveTo(20, 28); c.lineTo(20, 102); c.moveTo(110, 28); c.lineTo(110, 102); c.stroke();
      break;
    case 'bulb':
      circle(64, 52, 32, '#ffe27a'); c.beginPath(); c.arc(64, 52, 32, 0, 7); c.stroke(); c.fillStyle = '#c9d2dc'; c.beginPath(); c.roundRect(50, 82, 28, 24, 5); c.fill(); c.stroke(); c.lineWidth = 5; c.beginPath(); c.moveTo(54, 78); c.lineTo(58, 56); c.lineTo(64, 64); c.lineTo(70, 56); c.lineTo(74, 78); c.stroke();
      break;
    case 'slipper':
      for (const [x, y] of [[42, 60], [86, 72]]) { c.save(); c.translate(x, y); c.rotate(-.12); c.fillStyle = '#f4d3c4'; c.beginPath(); c.ellipse(0, 0, 20, 42, 0, 0, 7); c.fill(); c.lineWidth = 5; c.stroke(); c.fillStyle = '#ff8fb0'; c.beginPath(); c.ellipse(0, -8, 22, 30, 0, Math.PI, 0); c.lineTo(22, 4); c.lineTo(-22, 4); c.fill(); c.stroke(); circle(0, -16, 7, '#fff'); c.restore(); }
      break;
    case 'letter':
      c.fillStyle = '#fffaf0'; c.beginPath(); c.roundRect(16, 32, 96, 66, 6); c.fill(); c.stroke(); c.lineWidth = 6; c.beginPath(); c.moveTo(18, 36); c.lineTo(64, 72); c.lineTo(110, 36); c.stroke(); c.fillStyle = '#ff5a7a'; c.beginPath(); c.moveTo(64, 88); c.bezierCurveTo(44, 74, 52, 60, 64, 69); c.bezierCurveTo(76, 60, 84, 74, 64, 88); c.fill();
      break;
    case 'door':
      c.fillStyle = '#ffd98a'; c.fillRect(30, 16, 68, 96); c.lineWidth = 7; c.strokeRect(30, 16, 68, 96); c.fillStyle = '#c9824e'; c.beginPath(); c.moveTo(30, 16); c.lineTo(78, 26); c.lineTo(78, 122); c.lineTo(30, 112); c.closePath(); c.fill(); c.stroke(); circle(68, 74, 6, '#ffe08a');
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
