// 设置：镜头转多快、离多远、走路时跟不跟，还有画质。面板靠下放，上半边看得到画面，拖一下马上看见效果
import type { World } from './main';
import type { Tier } from '../gfx/env';
import { CAM, CAM0, saveCam } from './player';
import { SET } from './texts';
import { C, el } from './ui';
import { glyph } from './glyph';
import { sfx } from '../../../core/audio';

export function openSettings(w: World, close: () => void) {
  const m = el('iw-modal'); m.style.background = 'linear-gradient(0deg,rgba(28,21,48,.72) 0 34%,rgba(28,21,48,0) 78%)'; const box = el('', '', 'div', `position:absolute;left:50%;bottom:max(4vh,60px);width:min(760px,94vw);transform:translateX(-50%) rotate(-1.2deg);background:${C.INK};color:${C.CREAM};padding:20px 32px 24px;clip-path:polygon(1.5% 0,100% 4%,98.5% 100%,0 96%);animation:iwIn .24s;box-sizing:border-box;font:900 18px 'Klee One',system-ui`); m.appendChild(box);
  const L: { d: HTMLElement; step: (k: number) => void; paint: () => void }[] = []; let row = 0;
  const line = (n: string) => { const i = L.length, d = el('', '', 'div', 'display:flex;align-items:center;gap:16px;min-height:46px;padding:2px 12px;clip-path:polygon(.6% 0,100% 5%,99.4% 100%,0 95%)'); d.append(el('', n, 'div', 'width:9.4em;flex:none')); d.onpointerenter = () => { row = i; paint(); }; box.appendChild(d); return d; };
  const slider = (n: string, a: number, b: number, st: number, get: () => number, set: (v: number) => void, show: (v: number) => string) => { const d = line(n), q = el('', '', 'input', `flex:1;min-width:0;accent-color:${C.LEMON};height:28px;cursor:ew-resize`) as HTMLInputElement, t = el('', '', 'div', "width:4.2em;flex:none;text-align:right;font:900 19px system-ui"); q.type = 'range'; q.min = String(a); q.max = String(b); q.step = String(st); q.tabIndex = -1; q.setAttribute('aria-label', n); d.append(q, t); const p = () => { q.value = String(get()); t.textContent = show(get()); }; q.oninput = () => { set(+q.value); p(); saveCam(); }; L.push({ d, step: k => { set(Math.min(b, Math.max(a, +(get() + k * st * 2).toFixed(3)))); p(); saveCam(); }, paint: p }); };
  const choice = <T,>(n: string, V: readonly (readonly [T, string])[], get: () => T, set: (v: T) => void) => { const d = line(n), g = el('', '', 'div', 'display:flex;flex-wrap:wrap;gap:10px'); d.appendChild(g); const B = V.map(([v, s]) => { const b = el('iw-btn', s, 'button', "padding:7px 18px;font:900 16px 'Klee One',system-ui"); b.tabIndex = -1; b.onclick = () => { sfx('click'); set(v); p(); }; g.appendChild(b); return b; }); const p = () => B.forEach((b, i) => { const on = V[i][0] === get(); b.style.background = on ? C.MINT : C.CREAM; b.style.color = C.INK; b.style.opacity = on ? '1' : '.62'; }); L.push({ d, step: k => { const i = V.findIndex(x => x[0] === get()); set(V[(i + k + V.length) % V.length][0]); p(); }, paint: p }); };
  slider(SET.turn, .3, 2, .05, () => CAM.turn, v => { CAM.turn = v; }, v => `${Math.round(v * 100)}%`);
  slider(SET.dist, 1.7, 6.5, .1, () => CAM.dist, v => { CAM.dist = v; }, v => `${v.toFixed(1)} m`);
  choice(SET.follow, [[false, SET.still], [true, SET.auto]] as const, () => CAM.follow, v => { CAM.follow = v; saveCam(); });
  let tier: Tier = w.tier; choice(SET.tier, [['high', SET.hi], ['medium', SET.mid], ['low', SET.low]] as const, () => tier, v => { tier = v; });
  const foot = el('', '', 'div', 'display:flex;gap:14px;justify-content:flex-end;margin-top:12px'); const bt = (n: string, f: () => void, c: string) => { const b = el('iw-btn', n, 'button', `padding:9px 24px;background:${c};color:${C.INK};font:900 17px 'Klee One',system-ui`); b.tabIndex = -1; b.onclick = f; foot.appendChild(b); }; bt(SET.reset, () => { sfx('click'); Object.assign(CAM, CAM0); saveCam(); L.forEach(x => x.paint()); }, C.CREAM); bt(SET.ok, () => done(), C.LEMON); box.appendChild(foot); box.prepend(el('', `${glyph('gear', C.LEMON, C.INK, 30)}<span style="color:${C.LEMON}">${SET.name}</span>`, 'div', 'display:flex;align-items:center;gap:12px;font-size:24px;margin:0 6px 8px'));
  const paint = () => L.forEach((x, i) => { x.d.style.background = i === row ? 'rgba(255,255,255,.13)' : 'none'; }); L.forEach(x => x.paint()); paint();
  const done = () => { removeEventListener('keydown', key, true); m.remove(); close(); if (tier !== w.tier) void w.setTier(tier); };
  const key = (e: KeyboardEvent) => { e.stopPropagation(); const k = e.code; if (/^Arrow|^Space$|^Tab$/.test(k)) e.preventDefault(); if (/^(Escape|Enter|Space|KeyE)$/.test(k)) { if (!e.repeat) done(); return; } const v = /ArrowUp|KeyW/.test(k) ? -1 : /ArrowDown|KeyS/.test(k) ? 1 : 0, h = /ArrowLeft|KeyA/.test(k) ? -1 : /ArrowRight|KeyD/.test(k) ? 1 : 0; if (v) { row = (row + v + L.length) % L.length; paint(); } if (h) L[row].step(h); };
  // 面板外面可以直接拖画面，试试转得快不快
  let at: { x: number; y: number; m: number } | null = null; m.onpointerdown = e => { if (e.target === m) { at = { x: e.clientX, y: e.clientY, m: 0 }; m.setPointerCapture(e.pointerId); } }; m.onpointermove = e => { if (!at) return; const dx = e.clientX - at.x, dy = e.clientY - at.y; at.x = e.clientX; at.y = e.clientY; at.m += Math.abs(dx) + Math.abs(dy); w.player.drag(dx, dy); }; m.onpointerup = () => { const a = at; at = null; if (a && a.m < 7) done(); }; m.onpointercancel = () => { at = null; }; m.addEventListener('wheel', e => { w.player.zoom(e.deltaY); L[1].paint(); }, { passive: true });
  addEventListener('keydown', key, true); w.host.appendChild(m);
}
