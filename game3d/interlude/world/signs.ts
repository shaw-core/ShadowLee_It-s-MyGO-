// 站台上看得懂的字：时刻屏、出口牌、线路图、站名牌。画在画布上，贴到场景里留好的那几块牌子上。
import * as THREE from 'three';
import { STOP_NAME } from './labels';
import { PRICE } from './eco';
import { glyphImg, type Glyph } from './glyph';

export const planeUv = (m: THREE.Mesh) => { m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox!, p = m.geometry.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) - b.min.x) / (b.max.x - b.min.x); uv[i * 2 + 1] = (p.getY(i) - b.min.y) / (b.max.y - b.min.y); } m.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); };
export const meshOf = (g?: THREE.Object3D | null) => { let r: THREE.Mesh | null = null; g?.traverse(x => { if ((x as THREE.Mesh).isMesh) r = x as THREE.Mesh; }); return r as THREE.Mesh | null; };

const F = (px: number, w = 900) => `${w} ${px}px "PingFang SC","Microsoft YaHei","Noto Sans SC","Noto Sans CJK SC",system-ui,sans-serif`;
const INK = '#1c1530', CREAM = '#fff6e6', LEMON = '#ffd21f';
export type Stop = { id: string; g: Glyph; c: string };

/** 一块会换字的牌子 */
export class Sign {
  c = document.createElement('canvas'); t: THREE.CanvasTexture; g: CanvasRenderingContext2D; private key = '';
  constructor(w: number, h: number, px = 256) { this.c.width = Math.round(w * px); this.c.height = Math.round(h * px); this.g = this.c.getContext('2d')!; this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 8; }
  on(o: THREE.Object3D | undefined, k = 1.1) { const m = meshOf(o); if (!m) return; planeUv(m); const mt = new THREE.MeshBasicMaterial({ map: this.t }); mt.color.setScalar(k); m.material = mt; m.onBeforeRender = () => {}; }
  /** 内容变了才重画 */
  draw(key: string, f: (g: CanvasRenderingContext2D, W: number, H: number) => void) { if (key === this.key) return; this.key = key; f(this.g, this.c.width, this.c.height); this.t.needsUpdate = true; }
}
const fit = (g: CanvasRenderingContext2D, t: string, px: number, max: number, w = 900) => { g.font = F(px, w); const m = g.measureText(t).width; if (m > max) g.font = F(Math.floor(px * max / m), w); };
const icon = (g: CanvasRenderingContext2D, q: Glyph, c: string, x: number, y: number, r: number) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); const im = glyphImg(q, INK, c); if (im.complete && im.width) g.drawImage(im, x - r * .72, y - r * .72, r * 1.44, r * 1.44); };

/** 时刻屏：几号站台、开往哪里、还要等多久 */
export function board(s: Sign, stops: Stop[], state: string, sec: number) {
  const now = state === 'open' ? '请上车' : state === 'in' ? '进站中' : state === 'out' ? '发车了' : `还有 ${sec} 秒`;
  s.draw(now, (g, W, H) => {
    g.fillStyle = '#10142a'; g.fillRect(0, 0, W, H); g.textBaseline = 'middle'; g.fillStyle = LEMON; g.fillRect(0, 0, H * .92, H); g.fillStyle = INK; g.textAlign = 'center'; g.font = F(H * .6); g.fillText('1', H * .46, H * .4); g.font = F(H * .2); g.fillText('站台', H * .46, H * .8);
    g.textAlign = 'left'; g.fillStyle = CREAM; const x = H * 1.08, w = W * .67 - x, n = stops.map(q => STOP_NAME[q.id]), k = Math.ceil(n.length / 2), rows = ['开往 ' + n.slice(0, k).join(' · '), n.slice(k).join(' · ')];
    rows.forEach((t, i) => { fit(g, t, H * .34, w); g.fillText(t, x, H * (.3 + i * .42)); });
    g.textAlign = 'center'; g.fillStyle = state === 'open' ? '#7dffb0' : state === 'in' ? '#ff9a5a' : LEMON; fit(g, now, H * .46, W * .29); g.fillText(now, W * .84, H * .53); g.fillStyle = '#39406a'; g.fillRect(W * .68, H * .16, 3, H * .68);
  });
}
/** 指路牌：图标 + 字 + 箭头 */
export function way(s: Sign, t: string, en: string, arrow: 'up' | 'down' | '', bg = LEMON, fg = INK) {
  s.draw(t, (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = fg; g.textBaseline = 'middle'; g.textAlign = 'center'; const a = arrow ? H * .8 : 0; fit(g, t, H * .5, W - a - H * .4); g.fillText(t, (W + a) / 2, H * .42); fit(g, en, H * .2, W - a - H * .4, 700); g.fillText(en, (W + a) / 2, H * .8); if (arrow) { g.save(); g.translate(H * .5, H * .5); if (arrow === 'down') g.rotate(Math.PI); g.beginPath(); g.moveTo(0, -H * .32); g.lineTo(H * .28, 0); g.lineTo(H * .1, 0); g.lineTo(H * .1, H * .3); g.lineTo(-H * .1, H * .3); g.lineTo(-H * .1, 0); g.lineTo(-H * .28, 0); g.fill(); g.restore(); } });
}
/** 售票机上面的线路图 */
export function lineMap(s: Sign, stops: Stop[]) {
  s.draw('map', (g, W, H) => { g.fillStyle = '#fffaf0'; g.fillRect(0, 0, W, H); g.fillStyle = '#ff8a1f'; g.fillRect(0, 0, W * .155, H); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.font = F(H * .25); g.fillText('线路图', W * .077, H * .34); g.font = F(H * .15, 700); g.fillText(`一张票 ${PRICE.ticket} 枚`, W * .077, H * .68);
    const X = (i: number) => W * (.225 + i * .69 / (stops.length - 1)), y = H * .42; g.fillStyle = '#ff8a1f'; g.fillRect(X(0), y - H * .045, X(stops.length - 1) - X(0), H * .09); stops.forEach((q, i) => { icon(g, q.g, INK, X(i), y, H * .27); icon(g, q.g, q.c, X(i), y, H * .24); g.fillStyle = INK; g.font = F(H * .2); g.fillText(STOP_NAME[q.id], X(i), H * .85); if (!i) { g.fillStyle = '#ff4f6d'; g.font = F(H * .13); g.fillText('▼ 现在在这里', X(i), H * .075); } }); });
}
/** 对面墙上的站名牌 */
export function station(s: Sign) {
  s.draw('st', (g, W, H) => { g.fillStyle = '#fffdf6'; g.fillRect(0, 0, W, H); g.fillStyle = '#ff8a1f'; g.fillRect(0, H * .58, W, H * .34); g.fillStyle = '#2fa86a'; g.fillRect(W * .5 - H * .15, H * .58, H * .3, H * .34); g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillStyle = INK; g.font = F(H * .48); g.fillText('家门口', W / 2, H * .31); g.fillStyle = '#fff'; g.font = F(H * .27); g.textAlign = 'right'; g.fillText('下一站 商店街 ▶', W * .98, H * .755); g.textAlign = 'left'; g.fillText('地铁站', W * .02, H * .755); });
}
