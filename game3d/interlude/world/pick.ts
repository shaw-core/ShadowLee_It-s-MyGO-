// 选人：一排斜切的大头像牌。上排选自己操作谁，下排选对手（人数由游戏决定）。还没认识的人是一张问号。
import type { World } from './main';
import { cast, portrait } from './actors';
import { el, C, held } from './ui';
import { EVERYONE, NAME, WHO_COL, type Who } from '../people';
import { sfx, synthTone } from '../../../core/audio';

export interface Picked { me: Who; opp: Who[] }
const PAD = '<svg viewBox="0 0 48 48" width="38" height="38"><path d="M13 14h22c6 0 9 5 10 13 1 7-2 11-6 11-4 0-6-6-9-6H18c-3 0-5 6-9 6-4 0-7-4-6-11 1-8 4-13 10-13z" fill="#fff6e6"/><path d="M15 19v10M10 24h10" stroke="#1c1530" stroke-width="3.4" stroke-linecap="round"/><circle cx="32" cy="21" r="2.6" fill="#ff4f6d"/><circle cx="37" cy="26" r="2.6" fill="#2f6bff"/></svg>', VS = '<svg viewBox="0 0 48 48" width="38" height="38"><path d="M8 8l22 22M40 8L18 30" stroke="#fff6e6" stroke-width="5"/><path d="M26 36l10-10M22 36L12 26M30 32l8 8M18 32l-8 8" stroke="#ffd21f" stroke-width="5"/></svg>';
const CSS = `
.pk{position:absolute;inset:0;z-index:46;pointer-events:auto;user-select:none;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3.4vh;font-family:"Klee One","KaiTi",system-ui,sans-serif;background:radial-gradient(circle,rgba(47,107,255,.3) 1.7px,transparent 2.1px) 0 0/13px 13px,linear-gradient(104deg,rgba(28,21,48,.93) 0 30%,rgba(47,30,92,.86) 30% 70%,rgba(28,21,48,.93) 70%)}
.pk *{box-sizing:border-box}.pk-r{display:flex;align-items:center;gap:7px;transition:opacity .15s}
.pk-r>.h{flex-shrink:0;width:62px;height:62px;display:grid;place-items:center;background:${C.INK};transform:skewX(-9deg);margin-right:12px;box-shadow:6px 6px 0 rgba(0,0,0,.4)}
.pk-c{position:relative;width:min(10.6vw,138px);height:min(29vh,214px);cursor:pointer;transform:skewX(-9deg);transition:width .15s,margin .15s;animation:pkI .28s both}
.pk-c>div{position:absolute;inset:0;overflow:hidden;background:var(--c);filter:saturate(.3) brightness(.6);transition:filter .15s,box-shadow .15s}
.pk-c img{position:absolute;left:50%;top:0;height:108%;object-position:50% 0;width:auto;min-width:125%;object-fit:cover;transform:translateX(-50%) skewX(9deg)}
.pk-c b{position:absolute;left:0;right:0;bottom:0;padding:4px 0 5px;text-align:center;font-size:clamp(11px,1.25vw,16px);white-space:nowrap;background:${C.INK};color:${C.CREAM};border-top:5px solid var(--c)}
.pk-c em{position:absolute;right:-6px;top:-12px;z-index:2;min-width:30px;padding:2px 7px;background:${C.LEMON};color:${C.INK};font:900 17px system-ui;text-align:center;display:none}
.pk-c.on{width:min(11.8vw,156px);margin-top:-12px}.pk-c.on>div{filter:none;box-shadow:0 0 0 5px ${C.CREAM},11px 12px 0 rgba(0,0,0,.5)}.pk-c.on em{display:block}.pk-c.on b{background:${C.CREAM};color:${C.INK}}
.pk-c.cur::after{content:"";position:absolute;inset:-12px;border:4px solid ${C.LEMON};pointer-events:none}
.pk-c.no{opacity:.22;pointer-events:none}.pk-c.lock{width:min(7vw,74px);pointer-events:none}.pk-c.lock>div{display:grid;place-items:center;background:#2c2348;filter:none;color:#6a5c92;font:900 40px system-ui}
.pk-g{display:flex;align-items:center;gap:22px}.pk-n{font:900 22px system-ui;color:${C.CREAM};background:${C.INK};padding:9px 24px;transform:skewX(-9deg)}.pk-n i{font-style:normal;color:${C.LEMON};font-size:28px}
.pk-go{border:0;padding:0;display:grid;place-items:center;cursor:pointer;width:150px;height:66px;background:${C.LEMON};clip-path:polygon(12px 0,100% 4px,calc(100% - 12px) 100%,0 calc(100% - 4px));transition:transform .1s,background .1s}.pk-go:hover{transform:scale(1.07);background:#fff}.pk-go[disabled]{filter:grayscale(1) brightness(.6)}
.pk-no{border:0;padding:0 26px;height:54px;cursor:pointer;color:${C.CREAM};background:${C.CORAL};font:900 19px "Klee One",system-ui;clip-path:polygon(9px 0,100% 3px,calc(100% - 9px) 100%,0 calc(100% - 3px))}
@keyframes pkI{from{translate:-50px 0;opacity:0}}
@media (max-width:760px){.pk{justify-content:safe center;overflow-y:auto;gap:2.6vh;padding:12px 0}.pk-c{height:min(16.5vh,150px);width:16vw}.pk-c.on{width:19vw}.pk-r{flex-wrap:wrap;justify-content:center;row-gap:16px}.pk-r>.h{width:42px;height:42px;margin-right:4px}.pk-c.lock{display:none}}
`;
/** max：最多几个对手；min：最少几个（直播可以不带对手） */
export function openPick(w: World, from: Picked, max: number, min: number, done: (p: Picked | null) => void) {
  if (!document.getElementById('pk-css')) { const s = document.createElement('style'); s.id = 'pk-css'; s.textContent = CSS; document.head.appendChild(s); }
  const who = cast(w), lock = EVERYONE.filter(k => !who.includes(k)); let me: Who = who.includes(from.me) ? from.me : 'dousha', opp = from.opp.filter(x => who.includes(x) && x !== me).slice(0, max), row = 1, cur = 0;
  const fill = () => { opp = opp.filter(x => x !== me); for (const k of who) if (opp.length < min && k !== me && !opp.includes(k)) opp.push(k); }; fill(); cur = Math.max(0, who.indexOf(opp[0] ?? 'shitsu'));
  const root = el('pk iw-modal'), rows = [PAD, VS].map(g => { const r = el('pk-r', `<div class="h">${g}</div>`); root.appendChild(r); return r; }), cards: Record<string, HTMLElement>[] = [{}, {}];
  const act = (r: number, k: Who) => { if (r === 0) { me = k; fill(); } else { if (k === me) return; if (opp.includes(k)) { if (opp.length > min) opp = opp.filter(x => x !== k); } else { opp.push(k); if (opp.length > max) opp.shift(); } } sfx('click'); draw(); };
  rows.forEach((r, i) => { who.forEach((k, j) => { const c = el('pk-c', `<div><img src="${portrait(w, k)}" draggable="false"/><b>${NAME[k]}</b></div><em></em>`, 'div', `--c:${WHO_COL[k]};animation-delay:${i * .08 + j * .035}s`); c.onclick = () => { row = i; cur = j; act(i, k); }; r.appendChild(c); cards[i][k] = c; }); lock.forEach(() => r.appendChild(el('pk-c lock', '<div>?</div>'))); });
  const foot = el('pk-g', `<div class="pk-n"></div>`), num = foot.firstElementChild as HTMLElement, go = el('pk-go', '<svg viewBox="0 0 40 40" width="38" height="38"><path d="M9 5l24 15L9 35z" fill="#1c1530"/></svg>', 'button') as HTMLButtonElement; const no = el('pk-no', '返回', 'button'); no.onclick = () => end(false); foot.prepend(no); foot.appendChild(go); root.appendChild(foot);
  const draw = () => { who.forEach((k, j) => { const a = cards[0][k], b = cards[1][k], i = opp.indexOf(k); a.classList.toggle('on', me === k); b.classList.toggle('on', i >= 0); b.classList.toggle('no', me === k); b.querySelector('em')!.textContent = max > 1 ? String(i + 2) : ''; (b.querySelector('em') as HTMLElement).style.visibility = max > 1 ? '' : 'hidden'; (a.querySelector('em') as HTMLElement).textContent = '1'; (a.querySelector('em') as HTMLElement).style.visibility = max > 1 ? '' : 'hidden'; a.classList.toggle('cur', row === 0 && cur === j); b.classList.toggle('cur', row === 1 && cur === j); }); num.style.display = max > 1 ? '' : 'none'; num.innerHTML = `<i>${opp.length + 1}</i> / ${max + 1}`; go.disabled = opp.length < min; };
  const end = (ok: boolean) => { if (ok && opp.length < min) return; removeEventListener('keydown', kd, true); root.remove(); if (ok) { synthTone(784, .08, 'square', .05); synthTone(1175, .12, 'square', .05, undefined, .08); } done(ok ? { me, opp: [...opp] } : null); };
  const kd = (e: KeyboardEvent) => { const c = e.code; e.stopPropagation(); if (held(e)) { e.preventDefault(); return; } if (c === 'Escape') { e.preventDefault(); return end(false); } if (c === 'Enter') { e.preventDefault(); return end(true); } if (c === 'Space' || c === 'KeyE') { e.preventDefault(); return act(row, who[cur]); } if (/ArrowUp|KeyW/.test(c)) row = 0; else if (/ArrowDown|KeyS/.test(c)) row = 1; else if (/ArrowLeft|KeyA|ArrowRight|KeyD/.test(c)) { const s = /Left|KeyA/.test(c) ? -1 : 1; do cur = (cur + s + who.length) % who.length; while (row === 1 && who[cur] === me); synthTone(1200, .03, 'triangle', .02); if (row === 0 || max === 1) { if (row === 0) { me = who[cur]; fill(); } else opp = [who[cur]]; } } else return; e.preventDefault(); draw(); };
  addEventListener('keydown', kd, true); go.onclick = () => end(true); root.onclick = e => { if (e.target === root) end(false); }; draw(); w.host.appendChild(root);
}
