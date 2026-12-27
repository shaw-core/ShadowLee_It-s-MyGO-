// 转场：斜切的色带盖上来 → 图形徽章 → 从熊猫头形状的洞里露出新地方。日历翻页是同一套的变体。
import { glyphImg, type Glyph } from './glyph';
import type { SkyMode } from '../outdoor/state';

const INK = '#1c1530', CREAM = '#fff6e6', LEMON = '#ffd21f', COBALT = '#2f6bff', CORAL = '#ff4f6d', MINT = '#2fd0a8';
const ease = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3), back = (t: number) => { t = Math.min(1, Math.max(0, t)); const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
export const THEME: Partial<Record<Glyph, [string, string]>> = { house: [LEMON, CORAL], bed: [CORAL, LEMON], roof: [MINT, LEMON], town: [COBALT, LEMON], subway: ['#ff8a1f', INK], river: ['#1fa8e8', CREAM], shotengai: [CORAL, LEMON], beach: ['#19b8d8', LEMON], arcade: ['#7a3cff', '#ff5ac8'], backstage: ['#e8308a', INK], terminus: ['#3a3550', '#8a84a8'], bus: [MINT, INK], morning: ['#ff9f7a', '#ffe9b0'], day: ['#2f9bff', '#ffffff'], dusk: ['#ff8a4a', LEMON], night: ['#2438a8', '#8ab0ff'], rain: ['#4a86c8', '#c8e4ff'], festival: ['#d8285a', LEMON] };
export function pandaPath(c: CanvasRenderingContext2D, x: number, y: number, r: number) { c.moveTo(x + r, y); c.arc(x, y, r, 0, 7); for (const s of [-1, 1]) { c.moveTo(x + s * r * .78 + r * .4, y - r * .82); c.arc(x + s * r * .78, y - r * .82, r * .4, 0, 7); } }

const CAL: Glyph[] = ['morning', 'day', 'dusk', 'night', 'rain', 'festival'];
export class Wipe {
  private cv = document.createElement('canvas'); private c = this.cv.getContext('2d')!; private raf = 0; private t0 = 0; private phase: 'in' | 'hold' | 'out' | 'off' = 'off'; private g: Glyph = 'house'; private th: [string, string] = [COBALT, LEMON]; private done: (() => void) | null = null; private cal: { from: number; to: number } | null = null; private held = 0; /** 测试时跳过动画 */ static instant = false;
  constructor(host: HTMLElement) { Object.assign(this.cv.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', zIndex: '70', pointerEvents: 'none', display: 'none' }); host.appendChild(this.cv); }
  get covered() { return this.phase === 'hold'; }
  get busy() { return this.phase !== 'off'; }
  /** 盖住画面 */
  cover(g: Glyph) { this.g = g; this.th = THEME[g] ?? [COBALT, LEMON]; this.cal = null; glyphImg(g, CREAM, this.th[0]); return this.go('in'); }
  calendar(from: SkyMode, to: SkyMode) { const o: string[] = CAL; this.g = to; this.th = THEME[to]!; this.cal = { from: o.indexOf(from), to: o.indexOf(to) }; (o as Glyph[]).forEach(k => glyphImg(k, CREAM, INK)); return this.go('in'); }
  /** 露出画面 */
  reveal() { return this.go('out'); }
  private go(p: 'in' | 'out') {
    this.phase = p; this.t0 = performance.now(); this.cv.style.display = ''; this.cv.style.pointerEvents = 'auto'; const w = this.cv.clientWidth || innerWidth, h = this.cv.clientHeight || innerHeight, k = Math.min(1.5, devicePixelRatio || 1); this.cv.width = w * k; this.cv.height = h * k;
    if (Wipe.instant) { if (p === 'out') { this.phase = 'off'; this.cv.style.display = 'none'; } else { this.phase = 'hold'; this.draw(1); } return Promise.resolve(); }
    cancelAnimationFrame(this.raf); const loop = () => { this.frame(); if (this.phase !== 'off') this.raf = requestAnimationFrame(loop); }; loop(); return new Promise<void>(r => { this.done = r; });
  }
  private frame() {
    const t = (performance.now() - this.t0) / 1000, D = this.phase === 'in' ? this.cal ? .95 : .52 : .62; if (this.phase === 'in') { this.draw(t / D); if (t >= D) { this.phase = 'hold'; this.held = performance.now(); this.done?.(); this.done = null; } }
    else if (this.phase === 'hold') this.draw(1, (performance.now() - this.held) / 1000); else if (this.phase === 'out') { this.draw(1, .3, t / D); if (t >= D) { this.phase = 'off'; this.cv.style.display = 'none'; this.done?.(); this.done = null; } }
  }
  private draw(k: number, hold = 0, out = 0) {
    const { c } = this, w = this.cv.width, h = this.cv.height, [A, B] = this.th; c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, w, h); const sk = h * .34, time = performance.now() / 1000;
    // 斜色带一条追一条
    const cols = [B, INK, CREAM, A]; cols.forEach((col, i) => { const p = ease(k * 1.55 - i * .16); if (p <= 0) return; const x = -sk - w * .1 + (w + sk * 2 + w * .1) * p; c.fillStyle = col; c.beginPath(); c.moveTo(-sk * 2, 0); c.lineTo(x, 0); c.lineTo(x - sk, h); c.lineTo(-sk * 2, h); c.fill(); });
    if (k > .62) {
      const q = Math.min(1, (k - .62) / .38); c.save(); c.globalAlpha = q; // 流动的斜纹 + 网点
      c.fillStyle = 'rgba(28,21,48,.12)'; const st = h * .16, of = (time * h * .22) % (st * 2); for (let x = -h - st * 2 + of; x < w + h; x += st * 2) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + st, h); c.lineTo(x + st + h * .5, 0); c.lineTo(x + h * .5, 0); c.fill(); }
      c.fillStyle = 'rgba(255,246,230,.2)'; const s = h / 30; for (let j = 0; j < 12; j++) for (let i = 0; i < w / s + 1; i++) { const r = s * .5 * (1 - j / 12); c.beginPath(); c.arc(i * s + (j % 2) * s / 2, h - j * s * .86, r, 0, 7); c.fill(); }
      c.restore(); const cy = h * .5, cx = w * .5, R = h * .19 * (this.cal ? 1 : back(q));
      if (this.cal) this.drawCal(k, cx, cy, h); else {
        c.save(); c.translate(cx, cy); c.rotate(-.12 + Math.sin(time * 2.2) * .03); c.fillStyle = INK; this.star(c, 0, 0, R * 1.42, 12, .8, time * .25); c.fill(); c.fillStyle = B; this.star(c, -R * .05, -R * .05, R * 1.28, 12, .8, time * .25); c.fill(); c.fillStyle = INK; c.beginPath(); pandaPath(c, 0, 0, R * .8); c.fill(); const im = glyphImg(this.g, CREAM, INK); if (im.complete && im.naturalWidth) c.drawImage(im, -R * .5, -R * .5, R, R); c.restore();
        if (hold > .5) for (let i = 0; i < 5; i++) { const on = Math.floor(time * 5) % 6 > i; c.save(); c.translate(cx + (i - 2) * R * .48, cy + R * 1.95 + (i % 2) * R * .1); c.rotate(.2 * (i % 2 ? 1 : -1) + 1.2); c.globalAlpha = on ? 1 : .25; c.fillStyle = CREAM; this.paw(c, R * .13); c.restore(); }
      }
    }
    if (out > 0) { // 熊猫头形状的洞
      const e = Math.pow(Math.min(1, out), 2.2), R = Math.hypot(w, h) * .75 * e; c.fillStyle = INK; c.beginPath(); pandaPath(c, w / 2, h * .52, R * 1.16 + h * .02); c.fill(); c.fillStyle = B; c.beginPath(); pandaPath(c, w / 2, h * .52, R * 1.07 + h * .008); c.fill(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); pandaPath(c, w / 2, h * .52, R); c.fill(); }
  }
  private drawCal(k: number, cx: number, cy: number, h: number) {
    const c = this.c, L = this.cal!, S = h * .3, u = ease((k - .66) / .3), d = ((L.to - L.from) % CAL.length + CAL.length) % CAL.length || CAL.length, pos = L.from + d * u; c.save(); c.translate(cx, cy); c.rotate(-.1);
    for (let i = Math.floor(pos) - 4; i <= pos + 5; i++) { const x = (i - pos) * S * 1.12; if (Math.abs(x) > this.cv.width) continue; const n = ((i % CAL.length) + CAL.length) % CAL.length, g = CAL[n], near = Math.max(0, 1 - Math.abs(i - pos)), s = S * (.72 + near * .4); c.save(); c.translate(x, (i % 2 ? 1 : -1) * S * .05); c.rotate((i % 2 ? .05 : -.04)); c.fillStyle = INK; c.fillRect(-s / 2 + s * .05, -s * .62 + s * .06, s, s * 1.24); c.fillStyle = CREAM; c.fillRect(-s / 2, -s * .62, s, s * 1.24); c.fillStyle = THEME[g]![0]; c.fillRect(-s / 2, -s * .62, s, s * .22); c.fillStyle = CREAM; for (const q of [-.28, .28]) { c.beginPath(); c.arc(q * s, -s * .51, s * .045, 0, 7); c.fill(); } const im = glyphImg(g, near > .5 ? THEME[g]![0] : '#b8aebc', CREAM); if (im.complete && im.naturalWidth) c.drawImage(im, -s * .32, -s * .26, s * .64, s * .64); c.restore(); }
    c.restore();
  }
  private star(c: CanvasRenderingContext2D, x: number, y: number, r: number, n: number, k: number, a: number) { c.beginPath(); for (let i = 0; i < n * 2; i++) { const q = a + i * Math.PI / n, R = i % 2 ? r * k : r; c.lineTo(x + Math.cos(q) * R, y + Math.sin(q) * R); } c.closePath(); }
  private paw(c: CanvasRenderingContext2D, r: number) { c.beginPath(); c.ellipse(0, r * .3, r, r * .8, 0, 0, 7); c.fill(); for (const [x, y] of [[-1, -.6], [-.36, -1.1], [.36, -1.1], [1, -.6]]) { c.beginPath(); c.arc(x * r, y * r, r * .34, 0, 7); c.fill(); } }
  dispose() { cancelAnimationFrame(this.raf); this.cv.remove(); }
}
