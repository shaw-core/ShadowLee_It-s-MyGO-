// 厕所大战里要「停下来看」的几块界面：Boss 战前后的立绘对话、节点地图、信、结局。样式沿用 dkui.ts。
import { C, isTouch } from './world/ui';
import { synthTone } from '../../core/audio';
import { iconURL, IconKind } from './icons';
import { NODE_INFO, MapNode, STAGES } from './danmakuData';

const BASE = (import.meta as any).env.BASE_URL as string;
const CSS = `
.dt{position:absolute;inset:0;z-index:15;pointer-events:auto;cursor:pointer;overflow:hidden;animation:vfade .22s;background:linear-gradient(0deg,rgba(28,21,48,.72),rgba(28,21,48,.08) 52%)}
.dt-p{position:absolute;bottom:0;height:min(80vh,760px);aspect-ratio:.76;transition:transform .26s cubic-bezier(.2,1.2,.4,1),filter .22s;filter:brightness(.5) saturate(.7)}
.dt-p.l{left:1.5%;transform:translateX(-7%);transform-origin:0 100%}.dt-p.r{right:1.5%;transform:translateX(7%);transform-origin:100% 100%}
.dt-p.on{filter:none;z-index:2}.dt-p.l.on{transform:translateX(0) scale(1.03)}.dt-p.r.on{transform:translateX(0) scale(1.03)}
.dt-p>i{position:absolute;left:4%;right:4%;top:13%;bottom:-2%;background:var(--c);clip-path:polygon(16% 0,100% 5%,84% 100%,0 96%)}
.dt-p>i::after{content:"";position:absolute;inset:0;background:radial-gradient(circle,rgba(255,255,255,.34) 1.8px,transparent 2.4px) 0 0/13px 13px;-webkit-mask:linear-gradient(200deg,#000,transparent 60%);mask:linear-gradient(200deg,#000,transparent 60%)}
.dt-p.r>i{clip-path:polygon(0 5%,84% 0,100% 96%,16% 100%)}
.dt-p>img{position:absolute;left:0;bottom:0;width:100%;height:100%;object-fit:contain;object-position:50% 100%;filter:drop-shadow(8px 8px 0 rgba(28,21,48,.45))}
.dt-p.sq>img{left:9%;right:9%;top:16%;bottom:auto;width:82%;height:84%;object-fit:cover;object-position:50% 12%;clip-path:polygon(9% 0,100% 5%,91% 100%,0 96%);filter:none}
/* 结局：整张画为主，不放立绘 */
.dt.cg{background:none}.dt.cg .dt-p{display:none!important}
.dt-p.in{animation:dtInR .3s both}.dt-p.l.in{animation-name:dtInL}
.dt-p.hop>img{animation:dtHop .3s}
.dt-b{position:absolute;left:50%;bottom:4.5%;transform:translateX(-50%);width:min(90vw,980px);z-index:4}
.dt-b>.nm{position:absolute;left:26px;top:-27px;z-index:2;display:flex;align-items:baseline;gap:12px;font:900 23px/1 "Klee One","KaiTi",system-ui;color:${C.INK};background:var(--c);padding:9px 28px 10px 22px;clip-path:polygon(9px 0,100% 4px,calc(100% - 12px) 100%,0 calc(100% - 3px));transform:rotate(-1.6deg)}
.dt-b.r>.nm{left:auto;right:26px}
.dt-b>.nm small{font:800 12.500px system-ui;opacity:.72}
.dt-b>.tx{min-height:112px;padding:28px 46px 24px 38px;background:${C.CREAM};color:${C.INK};font:700 clamp(18px,2.1vw,25px)/1.6 "Klee One","KaiTi",system-ui;clip-path:polygon(14px 5px,100% 0,calc(100% - 18px) 100%,0 calc(100% - 7px))}
.dt-b>.sh{position:absolute;inset:0;transform:translate(9px,10px);background:rgba(28,21,48,.92);clip-path:polygon(14px 5px,100% 0,calc(100% - 18px) 100%,0 calc(100% - 7px));z-index:-1}
.dt-b>.nx{position:absolute;right:40px;bottom:14px;width:0;height:0;border:9px solid transparent;border-top:13px solid ${C.CORAL};border-bottom:0;animation:dtNx .7s infinite alternate}
.dt-skip{position:absolute;right:16px;top:12px;z-index:5}
@keyframes dtNx{to{transform:translateY(7px)}}@keyframes dtInL{0%{transform:translateX(-90%)}}@keyframes dtInR{0%{transform:translateX(90%)}}@keyframes dtHop{40%{transform:translateY(-16px)}}
.dm{position:relative;width:min(94vw,1040px);height:min(46vh,372px);min-height:250px}
.dm svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.dm-n{position:absolute;width:0;height:0;color:${C.CREAM}}
.dm-n>b{position:absolute;left:-33px;top:-30px;width:66px;height:60px;display:grid;place-items:center;background:var(--c);clip-path:polygon(9px 0,100% 3px,calc(100% - 9px) 100%,0 calc(100% - 3px));transition:transform .13s}
.dm-n>b>img{width:40px;filter:drop-shadow(2px 2px 0 rgba(28,21,48,.35))}
.dm-n>span{position:absolute;left:-70px;width:140px;top:34px;text-align:center;font:900 13px/1.2 "Klee One",system-ui;text-shadow:0 1px 3px #000,0 0 2px #000}
.dm-n.off{opacity:.68}.dm-n.off>b{background:#8a80b8}.dm-n.was>b{background:${C.LEMON}}.dm-n.at>b{outline:4px solid ${C.CREAM}}.dm-n.sel>b{transform:scale(1.18) rotate(-4deg);animation:none!important}
.dm-n.go{cursor:pointer;z-index:2}.dm-n.go>b{animation:dmGo 1s infinite alternate}.dm-n.go:hover>b{transform:scale(1.18) rotate(-4deg);animation:none}
.dm-n.boss>b{left:-46px;top:-43px;width:92px;height:86px}.dm-n.boss>b>img{width:58px}.dm-n.boss>span{top:48px;font-size:15px}
@keyframes dmGo{0%{transform:scale(1);filter:drop-shadow(0 0 0 #fff0)}100%{transform:scale(1.1);filter:drop-shadow(0 0 9px #fff9)}}
.dm-s{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;font:900 14px system-ui}
.dm-s>span{display:flex;align-items:center;gap:6px;background:rgba(28,21,48,.82);padding:5px 16px 5px 12px;transform:skewX(-10deg)}
.dm-i{min-height:46px;max-width:min(90vw,720px);text-align:center;background:${C.CREAM};color:${C.INK};padding:10px 30px;font:700 15px/1.5 "Klee One",system-ui;clip-path:polygon(9px 0,100% 3px,calc(100% - 9px) 100%,0 calc(100% - 3px))}
.dk-noise{display:flex;align-items:center;gap:6px;height:26px;padding:0 14px 0 10px;background:rgba(28,21,48,.78);transform:skewX(-10deg);font:900 12px system-ui}
.dk-noise u{width:9px;height:12px;background:rgba(255,246,230,.2);text-decoration:none}
.dl-pa{position:relative;width:min(88vw,520px);padding:40px 44px 30px;background:#fff8ea repeating-linear-gradient(#0000 0 37px,#d9c9a8 37px 38px);color:${C.INK};font:20px/38px "Klee One","KaiTi",serif;transform:rotate(-1.4deg);box-shadow:9px 10px 0 rgba(10,6,24,.7);animation:dkCard .3s both}
.dl-pa em{display:block;font-style:normal;text-align:right;opacity:.7;margin-top:2px}.dl-pa>img{position:absolute;right:16px;top:-22px;width:58px;transform:rotate(9deg)}
.de{position:absolute;inset:0;z-index:18;background:#0d0a1c;overflow:hidden;animation:vfade 1s}
.de>.im{position:absolute;inset:-3%;background-size:cover;background-position:50% 42%;animation:dePan 26s ease-out both}
.de>.vg{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 42%,#0000 42%,rgba(13,10,28,.72)),linear-gradient(0deg,rgba(13,10,28,.8),#0000 42%)}
.de-t{position:absolute;left:0;top:9%;z-index:3;display:flex;flex-direction:column;align-items:flex-start;pointer-events:none}
.de-t small{background:${C.INK};color:${C.LEMON};font:900 15px system-ui;padding:6px 26px 6px 6vw;animation:dkIn .4s .3s both}
.de-t b{background:${C.CREAM};color:${C.INK};font:900 clamp(30px,5vw,60px)/1.1 "Klee One",system-ui;padding:12px 52px 14px 6vw;clip-path:polygon(0 0,100% 6px,calc(100% - 22px) 100%,0 calc(100% - 5px));animation:dkIn .4s .42s both}
@keyframes dePan{0%{transform:scale(1.1)}100%{transform:scale(1)}}
@media (max-height:640px){.dt-b>.tx{min-height:84px;padding:22px 34px 16px 28px}.dm{height:240px;min-height:200px}}
@media (max-width:760px){.dt-p{height:52vh;bottom:19%}.dm-n>b{left:-24px;top:-22px;width:48px;height:44px}.dm-n>b>img{width:28px}.dm-n>span{font-size:10px;left:-46px;width:92px;top:24px}}
`;
export function sceneStyles() { if (document.getElementById('dt-css')) return; const s = document.createElement('style'); s.id = 'dt-css'; s.textContent = CSS; document.head.appendChild(s); }
const mk = (p: HTMLElement, cls: string, html = '') => { const d = document.createElement('div'); d.className = cls; if (html) d.innerHTML = html; p.appendChild(d); return d; };

/** 对话里的一个人：图、名字、称号、颜色；sq = 图自带底色（方形照片），否则是抠好的立绘 */
export interface Face { key: string; name: string; title?: string; pic: string; color: string; sq?: boolean; pitch?: number }
export interface Say { side: 0 | 1; who: Face; text: string }
/** 放一段对话：点一下 / 空格 / 回车 / Z 往下走，X 或右上角跳过。字没出完时先把字出完 */
export function talk(root: HTMLElement, lines: Say[], done: () => void, host?: HTMLElement) {
  sceneStyles(); if (!lines.length) { done(); return () => {}; }
  const o = mk(host ?? root, 'dt'); if (host) o.classList.add('cg'); const P = [mk(o, 'dt-p l'), mk(o, 'dt-p r')], cur = ['', '']; P.forEach(p => p.style.display = 'none');
  const box = mk(o, 'dt-b', '<div class="sh"></div><div class="nm"></div><div class="tx"></div><div class="nx"></div>'), nm = box.children[1] as HTMLElement, tx = box.children[2] as HTMLElement, nx = box.children[3] as HTMLElement;
  const skip = mk(o, 'dk-btn dt-skip', '跳过'); let i = -1, n = 0, timer = 0, full = '', over = false;
  const end = () => { if (over) return; over = true; clearInterval(timer); removeEventListener('keydown', kd, true); o.remove(); done(); };
  const flush = () => { clearInterval(timer); n = full.length; tx.textContent = full; nx.style.display = ''; };
  const next = () => {
    if (n < full.length) { flush(); return; } if (++i >= lines.length) { end(); return; }
    const L = lines[i], s = L.side, p = P[s], f = L.who; full = L.text; n = 0; tx.textContent = ''; nx.style.display = 'none';
    if (cur[s] !== f.key + f.pic) { const same = cur[s].startsWith(f.key); cur[s] = f.key + f.pic; p.style.display = ''; p.style.setProperty('--c', f.color); p.innerHTML = '<i></i>'; const im = new Image(); im.src = f.pic; im.draggable = false; p.appendChild(im); p.classList.toggle('sq', !!f.sq); if (!same) { p.classList.remove('in'); void p.offsetWidth; p.classList.add('in'); } }
    P.forEach((q, k) => q.classList.toggle('on', k === s)); p.classList.remove('hop'); void p.offsetWidth; p.classList.add('hop');
    box.classList.toggle('r', s === 1); box.style.setProperty('--c', f.color); nm.innerHTML = f.name + (f.title ? `<small>${f.title}</small>` : ''); let k = 0; const pitch = f.pitch ?? 520;
    timer = window.setInterval(() => { n++; tx.textContent = full.slice(0, n); if (k++ % 3 === 0 && /[\u4e00-\u9fff]/.test(full[n - 1])) synthTone(pitch + Math.random() * 60, .03, 'triangle', .018); if (n >= full.length) flush(); }, 30);
  };
  const kd = (e: KeyboardEvent) => { if (['Space', 'Enter', 'KeyZ', 'KeyE'].includes(e.code)) { e.preventDefault(); if (!e.repeat) next(); } else if (e.code === 'KeyX') end(); };
  addEventListener('keydown', kd, true); o.addEventListener('click', e => { if (e.target !== skip) next(); }); skip.addEventListener('click', e => { e.stopPropagation(); end(); });
  [...new Set(lines.map(l => l.who.pic))].forEach(u => { new Image().src = u; }); next(); return () => { if (!over) { over = true; clearInterval(timer); removeEventListener('keydown', kd, true); o.remove(); } };
}

/** 节点地图。at = 现在站的 [列, 行]（-1 = 还没出发），trail = 每一列走过的行 */
export function mapView(parent: HTMLElement, map: MapNode[][], at: [number, number], trail: number[], bossName: string, info: HTMLElement, go: (row: number) => void) {
  const d = mk(parent, 'dm'), n = map.length, X = (c: number) => 6 + c / (n - 1) * 87, Y = (c: number, r: number) => { const m = map[c].length; return m === 1 ? 46 : 46 + (r - (m - 1) / 2) * (m === 2 ? 44 : 35) + Math.sin(c * 2.3 + r * 1.7) * 3; };
  const open = at[0] < 0 ? map[0].map((_, r) => r) : map[at[0]][at[1]].next; let svg = '<svg viewBox="0 0 100 100" preserveAspectRatio="none">';
  map.forEach((col, c) => col.forEach((q, r) => q.next.forEach(t => { const was = trail[c] === r && trail[c + 1] === t, can = c === at[0] && r === at[1], x0 = X(c), x1 = X(c + 1), m = (x0 + x1) / 2; svg += `<path d="M${x0} ${Y(c, r)}C${m} ${Y(c, r)} ${m} ${Y(c + 1, t)} ${x1} ${Y(c + 1, t)}" fill="none" vector-effect="non-scaling-stroke" stroke="${was ? C.LEMON : can ? C.CREAM : 'rgba(255,246,230,.3)'}" stroke-width="${was || can ? 5 : 3}" ${was ? '' : 'stroke-dasharray="9 7"'}/>`; })));
  d.innerHTML = svg + '</svg>'; const tp = isTouch(), base = tp ? '沿着线往右走。点一下看说明，再点一下就出发。' : '沿着线往右走。把鼠标放在格子上看说明。'; let sel: HTMLElement | null = null; info.textContent = base;
  map.forEach((col, c) => col.forEach((q, r) => {
    const I = NODE_INFO[q.k], st = q.stage ? STAGES[q.stage] : null, can = c === at[0] + 1 && open.includes(r), was = trail[c] === r, e = mk(d, `dm-n ${can ? 'go' : was ? 'was' : 'off'}${q.k === 'boss' ? ' boss' : ''}${at[0] === c && at[1] === r ? ' at' : ''}`, `<b><img src="${iconURL(I.icon, 'none')}"/></b><span>${q.k === 'boss' ? bossName : st?.name ?? I.name}</span>`);
    e.style.left = X(c) + '%'; e.style.top = Y(c, r) + '%'; e.style.setProperty('--c', I.color); if (q.k === 'boss') e.style.opacity = '1';
    const tell = (more = '') => { info.innerHTML = `<b>${q.k === 'boss' ? bossName : st?.name ?? I.name}</b>　${st ? st.text + '打完挑一个道具。' : I.text}${more}`; if (can) synthTone(1200, .03, 'triangle', .02); };
    if (tp) e.addEventListener('click', () => { if (sel === e && can) { go(r); return; } sel?.classList.remove('sel'); sel = e; e.classList.add('sel'); tell(can ? '　再点一下就出发。' : ''); }); // 手指没有「放在上面」：先点出说明
    else { e.addEventListener('mouseenter', () => tell()); e.addEventListener('mouseleave', () => { info.textContent = base; }); if (can) e.addEventListener('click', () => go(r)); }
  }));
  return d;
}
/** 动静表 */
export const noiseBar = (n: number, label = true) => `<div class="dk-noise"><img src="${iconURL(n >= 7 ? 'horn' : n <= 3 ? 'whisper' : 'mic', 'none')}" style="width:18px"/>${label ? '动静' : ''}<span style="display:flex;gap:2px">${Array.from({ length: 10 }, (_, i) => `<u style="${i < n ? `background:${i < 3 ? '#7fe0c0' : i < 7 ? '#ffd21f' : '#ff4f6d'}` : ''}"></u>`).join('')}</span></div>`;
/** 一封信 */
export function letterView(root: HTMLElement, text: string, from: string, n: string, done: () => void) {
  sceneStyles(); const o = mk(root, 'dk-pan'); o.style.zIndex = '12'; mk(o, 'dl-pa', `<img src="${iconURL('letter', 'none')}"/>${text}<em>——${from}</em>`); mk(o, 'dm-s', `<span>信 ${n}</span>`); const b = mk(o, 'dk-btn', '收好'); b.addEventListener('click', () => { o.remove(); done(); }); synthTone(784, .25, 'triangle', .05); synthTone(1175, .3, 'triangle', .04, undefined, .12);
}
/** 结局：整张画 + 标题 + 对话 */
export function endingView(root: HTMLElement, id: string, title: string, lines: Say[], done: () => void) {
  sceneStyles(); const o = mk(root, 'de', '<div class="im"></div><div class="vg"></div>'); (o.firstChild as HTMLElement).style.backgroundImage = `url(${endPic(id)})`; mk(o, 'de-t', `<small>结局</small><b>${title}</b>`); [523, 659, 784, 1046].forEach((f, i) => synthTone(f, .6, 'triangle', .045, undefined, .3 + i * .16)); let stop = () => {}; const id0 = setTimeout(() => { if (o.isConnected) stop = talk(root, lines, () => { o.remove(); done(); }, o); }, 1900); return () => { clearTimeout(id0); stop(); };
}
export const endPic = (id: string) => `${BASE}interlude/end_${id}.webp`;
export const talkPic = (n: string) => `${BASE}interlude/talk/${n}.webp`;
export const hdPic = (n: string) => `${BASE}portraits_hd/${n}.webp`;
export const small = (k: IconKind, t: string, c = '') => `<span style="${c}"><img src="${iconURL(k, 'none')}" style="width:20px"/>${t}</span>`;
