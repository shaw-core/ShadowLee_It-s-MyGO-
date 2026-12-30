// 间章的界面：斜切的色块、键帽、图形徽章。除了物品说明和小气泡，画面上尽量不出现字。
import { glyph, type Glyph } from './glyph';
import { iconURL, type IconKind } from '../icons';
import { outdoor } from '../outdoor/state';

export const C = { INK: '#1c1530', CREAM: '#fff6e6', LEMON: '#ffd21f', COBALT: '#2f6bff', CORAL: '#ff4f6d', MINT: '#2fd0a8' };
const CSS = `
.iw{position:absolute;inset:0;pointer-events:none;z-index:25;font-family:"Klee One","KaiTi",system-ui,sans-serif;color:${C.CREAM};overflow:hidden;user-select:none}
.iw *{box-sizing:border-box}
.iw .key{display:inline-grid;place-items:center;min-width:26px;height:26px;padding:0 7px;background:${C.CREAM};color:${C.INK};font:900 14px system-ui;transform:skewX(-10deg);box-shadow:3px 3px 0 ${C.INK};border-radius:3px}
.iw-prompt{position:absolute;display:none;align-items:center;gap:0;transform:translate(-50%,-100%);will-change:left,top}
.iw-prompt>.k{display:grid;place-items:center;width:34px;height:34px;background:${C.LEMON};color:${C.INK};font:900 18px system-ui;transform:skewX(-12deg);box-shadow:4px 4px 0 ${C.INK};z-index:1;animation:iwKey 1.1s infinite}
.iw-prompt>.i{display:grid;place-items:center;height:38px;padding:0 14px 0 18px;margin-left:-8px;background:${C.INK};clip-path:polygon(8px 0,100% 4px,calc(100% - 10px) 100%,0 calc(100% - 3px))}
.iw-prompt img{width:28px;height:28px}
.iw-prompt>.i{display:flex;align-items:center;gap:7px}
.iw-prompt b{font:900 16px/1 "Klee One","KaiTi",system-ui,sans-serif;color:${C.CREAM};white-space:nowrap;padding-right:4px}
.iw-title{position:absolute;left:14px;top:84px;padding:5px 26px 6px 18px;background:${C.CREAM};color:${C.INK};font-weight:900;font-size:19px;letter-spacing:.08em;white-space:nowrap;clip-path:polygon(6px 0,100% 3px,calc(100% - 13px) 100%,0 calc(100% - 3px));animation:iwTitle 4.2s forwards}
@keyframes iwTitle{0%{transform:translateX(-120%) rotate(-3deg)}9%{transform:translateX(8px) rotate(-1.5deg)}13%,82%{transform:rotate(-1.5deg);opacity:1}100%{transform:translateX(-30px) rotate(-1.5deg);opacity:0}}
.iw-card{position:absolute;left:50%;bottom:max(6vh,46px);transform:translateX(-50%) rotate(-.6deg);max-width:min(84vw,600px);display:none;filter:drop-shadow(6px 7px 0 rgba(28,21,48,.85))}
.iw-card>div{background:${C.CREAM};color:${C.INK};padding:13px 30px 14px 26px;font-size:17px;line-height:1.65;clip-path:polygon(10px 4px,100% 0,calc(100% - 14px) 100%,0 calc(100% - 5px))}
.iw-card>i{position:absolute;left:-12px;top:-10px;width:34px;height:20px;background:${C.CORAL};transform:rotate(-14deg) skewX(-12deg)}
.iw-pill{position:absolute;left:50%;transform:translateX(-50%) skewX(-9deg);background:${C.INK};color:${C.CREAM};padding:6px 20px;font-size:15px;box-shadow:4px 4px 0 ${C.CORAL};white-space:nowrap}
.iw-top{position:absolute;left:0;top:0;display:flex;align-items:flex-start;transform:translate(-6px,-4px)}
.iw-mode{width:92px;height:74px;background:${C.INK};clip-path:polygon(0 0,100% 0,78% 100%,0 86%);display:grid;place-items:center;padding:0 16px 6px 6px}
.iw-coin{display:flex;align-items:center;gap:8px;height:38px;margin:10px 0 0 -14px;padding:0 20px 0 20px;background:${C.LEMON};color:${C.INK};font:900 20px system-ui;clip-path:polygon(12px 0,100% 3px,calc(100% - 12px) 100%,0 100%)}
.iw .iw-time{position:absolute;left:80px;top:51px;height:27px;padding:0 18px 0 22px;background:${C.INK};color:${C.CREAM};font:900 14px system-ui;white-space:nowrap;clip-path:polygon(9px 0,100% 2px,calc(100% - 9px) 100%,0 calc(100% - 2px))}
.iw-plus{position:absolute;left:210px;top:12px;font:900 26px system-ui;color:${C.LEMON};text-shadow:3px 3px 0 ${C.INK};animation:iwPlus 1.3s forwards}
.iw-help{position:absolute;right:16px;bottom:14px;display:flex;gap:14px;align-items:center;transition:opacity .8s}
.iw-help span{display:flex;gap:4px;align-items:center}
.iw-help em{font-style:normal;font-weight:900;font-size:15px;padding:0 2px 0 3px;text-shadow:2px 2px 0 ${C.INK},-1px -1px 0 ${C.INK},1px -1px 0 ${C.INK},-1px 1px 0 ${C.INK}}
.iw-say{position:absolute;transform:translate(-50%,-100%);display:none;width:max-content;max-width:min(330px,80vw);padding:7px 16px;background:${C.CREAM};color:${C.INK};font-weight:700;font-size:15px;line-height:1.45;text-wrap:balance;clip-path:polygon(6px 0,100% 3px,calc(100% - 7px) 88%,56% 88%,48% 100%,46% 88%,0 86%);padding-bottom:13px}
.iw-bub{position:absolute;width:52px;height:52px;transform:translate(-50%,-100%);display:none}
.iw-btn{pointer-events:auto;cursor:pointer;border:0;background:none;padding:0}
.iw-x{position:absolute;right:12px;top:12px;width:38px;height:38px;display:grid;place-items:center;background:${C.INK};clip-path:polygon(6px 0,100% 3px,calc(100% - 5px) 100%,0 calc(100% - 4px))}
.iw-modal{position:absolute;inset:0;pointer-events:auto;overflow:hidden;animation:iwFade .16s}
.iw-stick{position:absolute;left:22px;bottom:26px;width:116px;height:116px;border-radius:50%;background:rgba(28,21,48,.35);border:3px solid rgba(255,246,230,.5);pointer-events:auto;touch-action:none;display:none}
.iw-stick>i{position:absolute;left:50%;top:50%;width:50px;height:50px;margin:-25px;border-radius:50%;background:${C.CREAM};opacity:.85}
.iw-act{position:absolute;right:24px;bottom:40px;width:78px;height:78px;border-radius:50%;background:${C.LEMON};color:${C.INK};font:900 26px system-ui;box-shadow:5px 5px 0 ${C.INK};pointer-events:auto;touch-action:none;display:none;place-items:center}
.iw-run{position:absolute;right:112px;bottom:28px;width:54px;height:54px;border-radius:50%;background:${C.INK};pointer-events:auto;touch-action:none;display:none;place-items:center}
@keyframes iwKey{0%,100%{transform:skewX(-12deg) translateY(0)}45%{transform:skewX(-12deg) translateY(4px)}}
@keyframes iwPlus{0%{transform:translate(-14px,10px) scale(.6);opacity:0}15%{transform:translate(0,0) scale(1.25);opacity:1}30%{transform:scale(1)}100%{transform:translateY(-26px);opacity:0}}
@keyframes iwFade{from{opacity:0}}
@keyframes iwIn{from{transform:translateX(-120%) skewX(-10deg)}}
@keyframes iwPop{0%{transform:scale(.4) rotate(-9deg);opacity:0}70%{transform:scale(1.07) rotate(1deg)}100%{transform:none;opacity:1}}
@keyframes iwSpin{to{transform:rotate(360deg)}}
@media (max-height:460px){.iw-card>div{font-size:15px;padding:9px 22px}.iw-help{display:none}}
`;
export const el = (cls = '', html = '', tag = 'div', style = '') => { const d = document.createElement(tag); if (cls) d.className = cls; if (html) d.innerHTML = html; if (style) d.style.cssText = style; return d; };
export const isTouch = () => matchMedia('(pointer:coarse)').matches;
/** 按住不放时系统连发的键：方向可以连着走，确认、取消、开关都不算 */
export const held = (e: KeyboardEvent) => e.repeat && !/^(Arrow\w+|Key[WASD])$/.test(e.code);
/** 全屏的小游戏盖住了下面的说明条：在它自己的画面上放一张一样的 */
export function note(root: HTMLElement, text: string) { root.querySelector('.iw-card')?.remove(); const d = el('iw-card', '<i></i><div></div>', 'div', 'display:block;z-index:9;pointer-events:none;font-family:"Klee One","KaiTi",system-ui,sans-serif;animation:iwFade .18s'); (d.lastChild as HTMLElement).textContent = text; root.appendChild(d); setTimeout(() => d.remove(), Math.max(3.4, 1.4 + text.length * .11) * 1000); }

export interface Place { id: string; g: Glyph; x: number; y: number; c: string; hide?: boolean; /** 名字 */ n?: string }
export class Ui {
  root = el('iw'); private prompt = el('iw-prompt'); private promptKey = ''; private card = el('iw-card', '<i></i><div></div>'); private cardT = 0; private mode = el('iw-mode'); private coinEl = el('iw-coin'); private help = el('iw-help'); private sayEl = el('iw-say'); private bub = el('iw-bub', '', 'img') as HTMLImageElement; private sayT = 0; private saying = false; private top = el('iw-top'); private hand = el('', '', 'img', 'position:absolute;left:50%;bottom:16px;width:46px;transform:translateX(-50%);display:none') as HTMLImageElement;
  stick = { x: 0, y: 0 }; touchRun = false; private stickEl = el('iw-stick', '<i></i>'); private actEl = el('iw-act', 'E'); private runEl = el('iw-run', glyph('run', C.CREAM, C.INK, 28)); private helpT = 14; private shown = true;
  constructor(public host: HTMLElement, private on: { press(): void; exit(): void; menu(): void; clock(): void }) {
    if (!document.getElementById('iw-css')) { const s = document.createElement('style'); s.id = 'iw-css'; s.textContent = CSS; document.head.appendChild(s); }
    this.top.append(this.mode, this.coinEl, this.timeEl); this.timeEl.onclick = () => { this.timeEl.blur(); on.clock(); }; const x = el('iw-btn iw-x', glyph('menu', C.CREAM, C.INK, 20), 'button'); x.setAttribute('aria-label', '菜单'); x.onclick = () => { x.blur(); on.menu(); };
    const kk = (k: string, t: string) => `<span>${k.split(' ').map(x => `<b class="key">${x}</b>`).join('')}<em>${t}</em></span>`; this.help.innerHTML = kk('W A S D', '走') + kk('Shift', '跑') + kk('E', '互动') + kk('Tab', '地图') + kk('B', '背包') + kk('T', '时间') + kk('P', '拍照');
    this.root.append(this.top, this.prompt, this.sayEl, this.bub, this.card, this.help, this.hand, x, this.stickEl, this.actEl, this.runEl); host.appendChild(this.root); this.touch(); this.coin();
  }
  private touch() {
    if (!isTouch()) return; this.stickEl.style.display = 'block'; this.actEl.style.display = this.runEl.style.display = 'grid'; this.help.style.display = 'none'; const k = this.stickEl.firstChild as HTMLElement; let id = -1;
    const mv = (e: PointerEvent) => { if (e.pointerId !== id) return; const r = this.stickEl.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / 46, y = (e.clientY - r.top - r.height / 2) / 46; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } this.stick.x = x; this.stick.y = y; k.style.transform = `translate(${x * 40}px,${y * 40}px)`; }; const up = (e: PointerEvent) => { if (e.pointerId !== id) return; id = -1; this.stick.x = this.stick.y = 0; k.style.transform = ''; };
    this.stickEl.onpointerdown = e => { e.stopPropagation(); id = e.pointerId; this.stickEl.setPointerCapture(id); mv(e); }; this.stickEl.onpointermove = mv; this.stickEl.onpointerup = this.stickEl.onpointercancel = up;
    this.actEl.onpointerdown = e => { e.stopPropagation(); this.on.press(); }; this.runEl.onpointerdown = e => { e.stopPropagation(); this.touchRun = !this.touchRun; this.runEl.style.background = this.touchRun ? C.CORAL : C.INK; };
  }
  /** 左上角的钟：点一下能自己拨 */ private timeEl = el('iw-btn iw-time', '', 'button'); time(t: string) { this.timeEl.textContent = t; }
  setMode(g: Glyph) { this.mode.innerHTML = glyph(g, C.LEMON, C.INK, 40); }
  coin(add = 0) { this.coinEl.innerHTML = `${glyph('coin', C.INK, C.LEMON, 24)}${outdoor().wallet}`; if (add) { const p = el('iw-plus', (add > 0 ? '+' : '−') + Math.abs(add)); if (add < 0) p.style.color = C.CORAL; this.root.appendChild(p); setTimeout(() => p.remove(), 1300); } }
  /** 走进一个新地方：左上角报一下名字 */
  title(t: string) { this.titleEl?.remove(); this.titleEl = null; if (!t) return; const e = this.titleEl = el('iw-title'); e.textContent = t; e.onanimationend = () => e.remove(); this.root.appendChild(e); }
  private titleEl: HTMLElement | null = null;
  /** 物品旁边的提示：键帽 + 图标 + 名字 */
  showPrompt(icon: IconKind | null, x = 0, y = 0, name = '') { if (!icon) { if (this.promptKey) { this.prompt.style.display = 'none'; this.promptKey = ''; } return; } if (icon + name !== this.promptKey) { this.promptKey = icon + name; this.prompt.innerHTML = `<div class="k">E</div><div class="i"><img src="${iconURL(icon, 'none')}"/>${name ? `<b>${name}</b>` : ''}</div>`; this.prompt.style.display = 'flex'; } this.prompt.style.left = `${Math.max(6, Math.min(94, x * 100))}%`; this.prompt.style.top = `${Math.max(14, Math.min(86, y * 100))}%`; }
  caption(text: string, sec = Math.max(3.4, 1.4 + text.length * .11)) { (this.card.lastChild as HTMLElement).textContent = text; this.card.style.display = 'block'; this.card.style.animation = 'none'; void this.card.offsetWidth; this.card.style.animation = 'iwFade .18s'; this.cardT = sec; }
  pill(text: string, bottom = 132, ms = 1800) { const d = el('iw-pill', '', 'div', `bottom:${bottom}px`); d.textContent = text; this.root.appendChild(d); if (ms < 1e5) setTimeout(() => d.remove(), ms); return d; }
  /** 小室头顶的话 / 图标 */
  say(lines: readonly string[], sec = 2.8) { if (!lines.length) return; this.sayEl.textContent = lines[Math.floor(Math.random() * lines.length)]; this.saying = true; this.sayT = sec; this.bub.style.display = 'none'; }
  bubble(kind: IconKind, sec = 2) { this.bub.src = iconURL(kind); this.saying = false; this.sayT = sec; this.sayEl.style.display = 'none'; }
  holding(kind: IconKind | null) { this.hand.style.display = kind ? '' : 'none'; if (kind) this.hand.src = iconURL(kind); }
  /** head：小室头顶在屏幕上的位置（0–1），看不见时传 null */
  update(dt: number, head: { x: number; y: number } | null, moving: boolean) {
    if (this.cardT > 0 && (this.cardT -= dt) <= 0) this.card.style.display = 'none';
    if (this.sayT > 0) { this.sayT -= dt; const e = this.saying ? this.sayEl : this.bub, on = this.sayT > 0 && !!head && (this.saying || head.x > -.05 && head.x < 1.05 && head.y < 1); e.style.display = on ? 'block' : 'none'; if (head && on) { const W = this.root.clientWidth, H = this.root.clientHeight, hw = e.offsetWidth / 2 + 10, x = Math.min(W - hw, Math.max(hw, head.x * W)), y = Math.min(H * .74, Math.max(e.offsetHeight + (x - hw < 175 || x + hw > W - 50 ? 66 : 14), head.y * H)); e.style.left = `${x}px`; e.style.top = `${y}px`; } }   // 近景时头顶在画面外，气泡也要留在画面里
    if (moving && this.helpT > 0) { this.helpT -= dt; if (this.helpT <= 0) this.help.style.opacity = '0'; }
  }
  clear() { this.cardT = 0; this.card.style.display = 'none'; this.showPrompt(null); }
  /** 小游戏和直播时收起走路用的界面 */
  /** 小玩法里只留上面的钱，走路的提示先收起来 */
  hints(on: boolean) { for (const e of [this.help, this.stickEl, this.actEl, this.runEl]) e.style.opacity = on ? '' : '0', e.style.pointerEvents = on ? '' : 'none'; }
  hud(on: boolean) { if (on === this.shown) return; this.shown = on;  for (const e of [this.top, this.help, this.stickEl, this.actEl, this.runEl]) e.style.visibility = on ? '' : 'hidden'; if (!on) this.showPrompt(null); }
  vis(on: boolean) { this.root.style.visibility = on ? '' : 'hidden'; }
  dispose() { this.root.remove(); }
}

/** 斜切大菜单：竖排图形条，方向键 / 鼠标 / E 选择（暂停菜单、选歌以外的选择都用它） */
export interface Row { g?: Glyph; icon?: string; label?: string; c?: string; act(): void }
export function openMenu(host: HTMLElement, rows: Row[], close: () => void, title: Glyph | null = 'panda') {
  const m = el('iw-modal'); m.style.background = `linear-gradient(100deg,rgba(28,21,48,.94) 0 ${title ? 46 : 34}%,rgba(28,21,48,${title ? .35 : 0}) ${title ? 46.2 : 34.2}%)`; let i = 0; const box = el('', '', 'div', 'position:absolute;left:7vw;top:calc(50% + 26px);transform-origin:left center;transform:translateY(-50%) rotate(-4deg);display:flex;flex-direction:column;gap:12px'); { const k = Math.min(1, ((host.clientHeight || innerHeight) - 150) / (rows.length * 66)); if (k < 1) box.style.transform = `translateY(-50%) rotate(-4deg) scale(${Math.max(.5, k).toFixed(3)})`; } const badge = el('', title === null ? '' : glyph(title, C.LEMON, C.INK, 260), 'div', 'position:absolute;right:9vw;top:50%;transform:translateY(-50%) rotate(9deg);opacity:.9;animation:iwPop .3s'); m.append(badge, box);
  const bs = rows.map((r, k) => { const b = el('iw-btn', `<span style="display:grid;place-items:center;width:58px;height:46px">${r.g ? glyph(r.g, 'currentColor', 'var(--k)', 32) : r.icon ? `<img src="${r.icon}" style="width:34px">` : ''}</span>${r.label ? `<span style="font:900 21px 'Klee One',system-ui;padding-right:26px">${r.label}</span>` : ''}`, 'button', `display:flex;align-items:center;gap:6px;min-width:150px;padding:4px 16px 4px 12px;transform-origin:left;transition:transform .12s;animation:iwIn .28s ${k * .035}s backwards cubic-bezier(.2,1.3,.4,1)`); b.onmouseenter = () => { i = k; paint(); }; b.onclick = () => go(k); box.appendChild(b); return b; });
  const paint = () => bs.forEach((b, k) => { const on = k === i; b.style.background = on ? rows[k].c ?? C.LEMON : C.CREAM; b.style.color = C.INK; b.style.setProperty('--k', on ? rows[k].c ?? C.LEMON : C.CREAM); b.style.clipPath = on ? 'polygon(0 6%,100% 0,96% 100%,2% 92%)' : 'polygon(2% 0,98% 5%,100% 96%,0 100%)'; b.style.transform = on ? 'translateX(34px) scale(1.16) rotate(-1.5deg)' : `rotate(${k % 2 ? .8 : -.8}deg)`; }); paint();
  const end = () => { removeEventListener('keydown', key, true); m.remove(); }; const go = (k: number) => { end(); rows[k].act(); };
  const t0 = performance.now(), key = (e: KeyboardEvent) => { const k = e.code; if (held(e) || (/^(Enter|Space|KeyE)$/.test(k) && performance.now() - t0 < 350)) { e.preventDefault(); e.stopPropagation(); return; } /* 刚弹出来的一小会儿不认确认键：前面按着、连点着的不算数 */ if (['ArrowUp', 'KeyW'].includes(k)) i = (i + rows.length - 1) % rows.length; else if (['ArrowDown', 'KeyS'].includes(k)) i = (i + 1) % rows.length; else if (['Enter', 'Space', 'KeyE'].includes(k)) { e.preventDefault(); e.stopPropagation(); go(i); return; } else if (k === 'Escape') { e.stopPropagation(); end(); close(); return; } else { e.stopPropagation(); return; } e.preventDefault(); e.stopPropagation(); paint(); };
  addEventListener('keydown', key, true); m.onpointerdown = e => { if (e.target === m) { end(); close(); } }; host.appendChild(m); return { close: end };
}

/** 街区地图：等距小方块 + 图标，选中就过去 */
export function openMap(host: HTMLElement, here: string, places: Place[], pick: (id: string) => void, close: () => void) {
  const m = el('iw-modal'); m.style.background = 'rgba(28,21,48,.82)'; const iso = (x: number, z: number, y = 0): [number, number] => [500 + (x - z) * 8.4, 285 + (x + z) * 4.5 - y * 8.4]; let i = Math.max(0, places.findIndex(p => p.id === here));
  const q = (a: [number, number][], c: string) => `<polygon points="${a.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ')}" fill="${c}"/>`; const flat = (x0: number, z0: number, x1: number, z1: number, c: string, y = 0) => q([iso(x0, z0, y), iso(x1, z0, y), iso(x1, z1, y), iso(x0, z1, y)], c);
  const bx = (x0: number, z0: number, x1: number, z1: number, h: number, c: string, d: string, e: string, y = 0) => q([iso(x0, z1, y), iso(x1, z1, y), iso(x1, z1, y + h), iso(x0, z1, y + h)], d) + q([iso(x1, z0, y), iso(x1, z1, y), iso(x1, z1, y + h), iso(x1, z0, y + h)], e) + flat(x0, z0, x1, z1, c, y + h);
  let s = `<svg viewBox="70 -56 880 680" style="position:absolute;inset:2% 4%;width:92%;height:96%;overflow:visible;animation:iwPop .3s;filter:drop-shadow(10px 12px 0 rgba(0,0,0,.35))">`; s += flat(-48, -16, -33.9, 2, '#e9dcc4') + flat(-34, -34, 32, 24, '#e9dcc4') + flat(-34, -34, 32, -31, '#3aa8e8') + flat(-48, -8.6, 32, -5.6, '#6f6a86') + flat(20.6, -31, 27, 24, '#6f6a86') + flat(-10.8, -6.4, -8, 24, '#8d88a4') + flat(4, -3, 20, 14, '#8fcf62') + flat(-31, -31, -12.4, -14.6, '#7cbf5c', 2.2); s += bx(-31, -31, -12.4, -14.6, 2.2, '#8ed06a', '#5d9a4c', '#4e8641'); for (let k = 0; k < 6; k++) s += bx(-24, -14.6 + k * .7, -20.4, -13.9 + k * .7, 2.2 - k * .36, '#d8cfc0', '#b0a696', '#a0968a');
  s += bx(-25.6, -30, -18.8, -25.2, 2.2, '#3f7a70', '#e0543c', '#c84430', 2.2) + bx(-9.6, -20, -1, -12, 3.4, '#f4f0e4', '#4aa86a', '#e0dccc') + bx(2, -20, 12, -12, 3, '#ffd8a8', '#e8945a', '#d8844c') + bx(12.6, -14, 17, -10.8, 2, '#5a90f0', '#3a6ad0', '#2f58b4') + bx(-30, .6, -15, 13, 4.2, '#ffcf5a', '#ff7a5a', '#e8654a') + bx(-7, -3, 1.6, 5.6, 3.2, '#f6b8c4', '#d8889a', '#c87a8c') + bx(-7, 8, 1.6, 16, 3.4, '#b8d4e8', '#7fa8c8', '#6f98b8');
  s += bx(-46, -5.6, -39.6, .6, 2.6, '#c8b8a4', '#a08c78', '#907c6a') + bx(-46, -14.4, -36, -8.6, 4.4, '#e6fbf6', '#38b8ae', '#c8ece6') + bx(-38.4, -5.6, -34.6, .6, 3.2, '#f0c878', '#b08248', '#987040');
  for (const [x, z, c] of [[8, 2, '#5da84a'], [16, 11, '#5da84a'], [7, 12, '#ff9ab8'], [-29, -18, '#ff9ab8'], [-14.6, -18, '#ff9ab8'], [-29, -28, '#4f9a44'], [-14, -29, '#4f9a44'], [18, 1, '#f6b04a']] as const) { const p = iso(x, z, x < -12 && z < -14 ? 3.6 : 1.4); s += `<circle cx="${p[0]}" cy="${p[1]}" r="17" fill="${c}"/>`; }
  s += '<g class="pins"></g></svg>'; m.innerHTML = s; const g = m.querySelector('.pins')!; const draw = () => { g.innerHTML = places.map((p, k) => { const [x, y] = iso(p.x, p.y, p.id === 'shrine' ? 5.6 : 4.4), on = k === i, r = on ? 33 : 24; return `<g data-k="${k}" style="cursor:pointer" transform="translate(${x},${y - 26})"><path d="M0 ${r + 14}L-9 ${r - 6}H9z" fill="${C.INK}"/><rect x="${-r}" y="${-r}" width="${r * 2}" height="${r * 2}" transform="rotate(${on ? -8 : 4})" fill="${C.INK}"/><rect x="${-r + 4}" y="${-r + 4}" width="${r * 2 - 8}" height="${r * 2 - 8}" transform="rotate(${on ? -8 : 4})" fill="${on ? C.LEMON : p.c}"/><g transform="translate(${-r * .62},${-r * .62}) scale(${r * 1.24 / 64})">${glyph(p.g, on ? C.INK : C.CREAM, on ? C.LEMON : p.c, 64)}</g>${p.n ? `<g transform="translate(0,${r + 26})"><rect x="${-p.n.length * 9.5 - 9}" y="-13" width="${p.n.length * 19 + 18}" height="27" transform="skewX(-10)" fill="${on ? C.LEMON : C.INK}"/><text text-anchor="middle" y="7" font-size="18" font-weight="900" fill="${on ? C.INK : C.CREAM}">${p.n}</text></g>` : ''}${p.id === here ? `<circle cx="${r * .9}" cy="${-r * .9}" r="8" fill="${C.CORAL}" stroke="${C.CREAM}" stroke-width="3"/>` : ''}</g>`; }).join(''); }; draw();
  const end = () => { removeEventListener('keydown', key, true); m.remove(); }; const go = () => { end(); pick(places[i].id); }; const near = (dx: number, dy: number) => { const a = iso(places[i].x, places[i].y); let b = -1, bd = 1e9; places.forEach((p, k) => { if (k === i) return; const c = iso(p.x, p.y), ux = c[0] - a[0], uy = c[1] - a[1], f = ux * dx + uy * dy; if (f <= 4) return; const d = Math.hypot(ux, uy) + Math.abs(ux * dy - uy * dx) * 1.6; if (d < bd) { bd = d; b = k; } }); if (b >= 0) { i = b; draw(); } };
  const key = (e: KeyboardEvent) => { e.stopPropagation(); const k = e.code; if (k === 'Tab' || k.startsWith('Arrow') || k === 'Space') e.preventDefault(); if (held(e)) return; if (['ArrowLeft', 'KeyA'].includes(k)) near(-1, 0); else if (['ArrowRight', 'KeyD'].includes(k)) near(1, 0); else if (['ArrowUp', 'KeyW'].includes(k)) near(0, -1); else if (['ArrowDown', 'KeyS'].includes(k)) near(0, 1); else if (['Enter', 'Space', 'KeyE'].includes(k)) go(); else if (['Escape', 'Tab', 'KeyM'].includes(k)) { end(); close(); } };
  addEventListener('keydown', key, true); m.onpointermove = e => { const t = (e.target as Element).closest('[data-k]'); if (t && +t.getAttribute('data-k')! !== i) { i = +t.getAttribute('data-k')!; draw(); } }; m.onclick = e => { const t = (e.target as Element).closest('[data-k]'); if (t) { i = +t.getAttribute('data-k')!; go(); } else { end(); close(); } }; host.appendChild(m); return { close: end };
}

/** 线路图选站 */
export interface Stop { id: string; g: Glyph; c: string; n?: string }
export function openLine(host: HTMLElement, from: string, stops: Stop[], pick: (id: string) => void, close: () => void) {
  const m = el('iw-modal'); m.style.background = `linear-gradient(172deg,${C.INK} 0 22%,rgba(28,21,48,.55) 22.2% 77%,${C.INK} 77.2%)`; let i = Math.max(0, stops.findIndex(s => s.id !== from)); const X = (k: number) => 130 + k * (740 / Math.max(1, stops.length - 1)), Y = (k: number) => 300 + (k % 2 ? -52 : 44); const svg = el('', '', 'div', 'position:absolute;inset:0'); m.appendChild(svg);
  const draw = () => { const f = stops.findIndex(s => s.id === from), P = stops.map((_, k) => `${X(k)},${Y(k)}`).join(' '), a = Math.min(f, i), b = Math.max(f, i), Q = stops.slice(a, b + 1).map((_, k) => `${X(k + a)},${Y(k + a)}`).join(' '); svg.innerHTML = `<svg viewBox="0 0 1000 600" style="width:100%;height:100%"><polyline points="-40,310 ${P} 1040,300" fill="none" stroke="${C.INK}" stroke-width="42"/><polyline points="-40,310 ${P} 1040,300" fill="none" stroke="${C.CREAM}" stroke-width="28"/><polyline points="${Q}" fill="none" stroke="${C.CORAL}" stroke-width="28" stroke-dasharray="30 12"><animate attributeName="stroke-dashoffset" from="${i > f ? 42 : 0}" to="${i > f ? 0 : 42}" dur=".6s" repeatCount="indefinite"/></polyline>${stops.map((s, k) => { const on = k === i, r = on ? 74 : 46; return `<g data-k="${k}" style="cursor:${s.id === from ? 'default' : 'pointer'}" transform="translate(${X(k)},${Y(k)}) rotate(${on ? -7 : 3})"><path d="M${-r} ${-r * .9}L${r * .94} ${-r}L${r} ${r * .92}L${-r * .92} ${r}z" fill="${C.INK}"/><path d="M${-r + 7} ${-r * .9 + 7}L${r * .94 - 7} ${-r + 7}L${r - 7} ${r * .92 - 7}L${-r * .92 + 7} ${r - 7}z" fill="${on ? C.LEMON : s.c}"/><g transform="translate(${-r * .6},${-r * .6}) scale(${r * 1.2 / 64})">${glyph(s.g, on ? C.INK : C.CREAM, on ? C.LEMON : s.c, 64)}</g>${s.n ? `<g transform="translate(0,${r + 26})"><rect x="${-s.n.length * 12 - 8}" y="-16" width="${s.n.length * 24 + 16}" height="33" transform="skewX(-10)" fill="${on ? C.LEMON : C.INK}"/><text text-anchor="middle" y="8" font-size="22" font-weight="900" fill="${on ? C.INK : C.CREAM}">${s.n}</text></g>` : ''}${s.id === from ? `<g transform="translate(0,${-r - 30}) scale(.62)">${glyph('panda', C.CORAL, C.INK, 64).replace('<svg', '<svg x="-32" y="-32"')}</g>` : ''}</g>`; }).join('')}</svg>`; }; draw();
  const end = () => { removeEventListener('keydown', key, true); m.remove(); }; const step = (d: number) => { let k = i; do k = (k + d + stops.length) % stops.length; while (stops[k].id === from); i = k; draw(); }; const go = () => { if (stops[i].id === from) return; end(); pick(stops[i].id); };
  const key = (e: KeyboardEvent) => { e.stopPropagation(); const k = e.code; if (k.startsWith('Arrow') || k === 'Space') e.preventDefault(); if (held(e)) return; if (['ArrowLeft', 'KeyA'].includes(k)) step(-1); else if (['ArrowRight', 'KeyD'].includes(k)) step(1); else if (['Enter', 'Space', 'KeyE'].includes(k)) go(); else if (k === 'Escape') { end(); close(); } };
  addEventListener('keydown', key, true); m.onpointermove = e => { const t = (e.target as Element).closest('[data-k]'); if (t) { const k = +t.getAttribute('data-k')!; if (k !== i && stops[k].id !== from) { i = k; draw(); } } }; m.onclick = e => { const t = (e.target as Element).closest('[data-k]'); if (t && stops[+t.getAttribute('data-k')!].id !== from) { i = +t.getAttribute('data-k')!; go(); } else if (!t) { end(); close(); } }; host.appendChild(m); return { close: end };
}
