// ============================================================
// 餐桌上的牌局菜单：先选玩什么，再请人（人数跟着游戏走）+ 战绩记录
// ============================================================
import { synthTone } from '../../core/audio';
import { iconURL, type IconKind } from './icons';
import { C, el, held } from './world/ui';
import { NAME, type Who } from './people';

export interface TableGame { id: string; name: string; sub: string; /** 一共几个人玩 */ min: number; max: number; icon: IconKind; c: string }
export const TABLE_GAMES: TableGame[] = [
  { id: 'letter', name: '情书对决', sub: '16 张牌的推理小游戏，先攒够心的人赢', min: 2, max: 4, icon: 'heart', c: '#ff4f6d' },
  { id: 'tenhalf', name: '黑白10点半', sub: '21 点的翻版：凑 10.5，一个人当庄，带爆牌概率提示', min: 2, max: 5, icon: 'star', c: '#2fd0a8' },
  { id: 'hanami', name: '熊猫小路', sub: '四个行动抢 7 样东西的好感，11 分或 4 样就赢', min: 2, max: 2, icon: 'orange', c: '#ff8a3c' },
  { id: 'carve', name: '熊猫铭刻', sub: '摆卡牌、献祭熊猫崽、把天平压到对面那边', min: 2, max: 2, icon: 'panda', c: '#2f6bff' },
];
export interface MatchRec { game: string; won: boolean; me: number; her: number; date: number; /** 和谁打的（旧记录里没有，就是小室） */ opp?: Who[]; who?: Who }
export interface CardRecords { matches: MatchRec[]; }
const KEY = 'shadowlee.cards.rec';
export function loadRecords(): CardRecords { try { return JSON.parse(localStorage.getItem(KEY) || 'null') ?? { matches: [] }; } catch { return { matches: [] }; } }
export function addRecord(r: MatchRec) { const rec = loadRecords(); rec.matches.push(r); rec.matches = rec.matches.slice(-200); try { localStorage.setItem(KEY, JSON.stringify(rec)); } catch { /* 无痕 */ } }

const CSS = `
.cm{position:absolute;inset:0;z-index:34;pointer-events:auto;overflow:hidden;user-select:none;font-family:"Klee One","KaiTi",system-ui,sans-serif;color:${C.CREAM};background:linear-gradient(100deg,rgba(28,21,48,.95) 0 46%,rgba(28,21,48,.35) 46.2% 100%);animation:cmF .2s}
.cm *{box-sizing:border-box}
.cm::before{content:"";position:absolute;left:-6%;top:-10%;width:60%;height:130%;background:radial-gradient(circle,rgba(255,79,109,.35) 1.7px,transparent 2.1px) 0 0/13px 13px;transform:skewX(-10deg);clip-path:polygon(0 0,100% 0,80% 100%,0 100%)}
.cm h2{position:absolute;left:4.5%;top:6%;margin:0;font:900 clamp(34px,5.6vw,72px)/1 "Klee One",system-ui;background:${C.CORAL};color:#fff;padding:12px 46px 15px 30px;transform:rotate(-3.5deg);clip-path:polygon(12px 0,100% 7px,calc(100% - 24px) 100%,0 calc(100% - 7px));animation:cmS .3s both}
.cm-l{position:absolute;left:4%;top:27%;display:flex;flex-direction:column;gap:13px}
.cm-i{position:relative;display:flex;align-items:center;gap:18px;width:min(88vw,540px);height:86px;padding:0 26px 0 14px;cursor:pointer;background:${C.INK};clip-path:polygon(0 0,100% 0,calc(100% - 26px) 100%,16px 100%);transition:transform .13s,background .13s,color .13s,width .13s;animation:cmI .34s both}
.cm-i>i{flex-shrink:0;width:84px;height:100%;display:grid;place-items:center;background:var(--c);clip-path:polygon(0 0,100% 0,calc(100% - 20px) 100%,14px 100%)}
.cm-i b{display:block;font-size:26px;line-height:1.15}.cm-i small{display:block;font:700 13px/1.35 "Klee One",system-ui;opacity:.78}
.cm-i u{margin-left:auto;text-decoration:none;flex-shrink:0;display:flex;flex-direction:column;align-items:flex-end;gap:4px;padding-right:14px;font:900 13px system-ui}
.cm-i u span{display:flex;gap:2px}
.cm-i.on{background:${C.CREAM};color:${C.INK};transform:translateX(26px) scale(1.03)}
.cm-b{position:absolute;bottom:5%;left:5%;display:flex;gap:12px}
.cm-b div{cursor:pointer;font:900 17px "Klee One",system-ui;background:${C.CREAM};color:${C.INK};padding:10px 30px;clip-path:polygon(10px 0,100% 3px,calc(100% - 10px) 100%,0 calc(100% - 3px))}.cm-b div:hover{background:${C.LEMON}}
.cm-r{position:absolute;inset:0;display:grid;place-items:center;background:rgba(28,21,48,.86);z-index:3;animation:cmF .2s}.cm-r>div{background:${C.CREAM};color:${C.INK};padding:24px 34px;max-width:min(94vw,640px);max-height:84vh;overflow:auto;font:15px/1.6 "Klee One",system-ui;clip-path:polygon(12px 0,100% 7px,calc(100% - 10px) 100%,0 calc(100% - 8px))}
.cm-r td,.cm-r th{padding:5px 10px;text-align:center;white-space:nowrap}.cm-r tr+tr{border-top:1px solid #d9cfe0}
@keyframes cmF{0%{opacity:0}}@keyframes cmS{0%{transform:scale(1.8) rotate(6deg);opacity:0}}@keyframes cmI{0%{transform:translateX(-110%)}}
@media (max-height:680px){.cm-t,.cm-l,.cm-b{zoom:.8}}@media (max-height:460px){.cm-t,.cm-l,.cm-b{zoom:.56}}
@media (max-width:760px){.cm-i{height:70px;gap:10px}.cm-i b{font-size:20px}.cm-i small{font-size:11px}.cm-i>i{width:62px}.cm-l{top:22%;gap:9px}}
`;
const MAN = (on: boolean) => `<svg viewBox="0 0 20 24" width="13" height="16"><circle cx="10" cy="6" r="5" fill="currentColor" opacity="${on ? 1 : .35}"/><path d="M1 24c0-8 3-11 9-11s9 3 9 11z" fill="currentColor" opacity="${on ? 1 : .35}"/></svg>`;

export function openCardMenu(host: HTMLElement, hk: { pick(g: TableGame): void; exit(): void }) {
  if (!document.getElementById('cm-css')) { const s = document.createElement('style'); s.id = 'cm-css'; s.textContent = CSS; document.head.appendChild(s); }
  const root = el('cm', '<h2>玩什么？</h2>'), list = el('cm-l'), rec = loadRecords(); root.appendChild(list); host.appendChild(root); let foc = 0; const items: HTMLElement[] = [];
  const draw = () => items.forEach((d, i) => d.classList.toggle('on', i === foc));
  TABLE_GAMES.forEach((g, i) => { const m = rec.matches.filter(x => x.game === g.id), w = m.filter(x => x.won).length, d = el('cm-i', `<i><img src="${iconURL(g.icon, 'none')}" width="52"/></i><div><b>${g.name}</b><small>${g.sub}</small></div><u><span>${Array.from({ length: g.max }, (_, q) => MAN(q < g.min)).join('')}</span>${g.min === g.max ? g.max : g.min + '–' + g.max} 人${m.length ? `<em style="font-style:normal;opacity:.7">${w} 胜 ${m.length - w} 负</em>` : ''}</u>`, 'div', `--c:${g.c};animation-delay:${i * .05}s`); d.onmouseenter = () => { if (foc !== i) synthTone(1200, .03, 'triangle', .02); foc = i; draw(); }; d.onclick = () => { off(); synthTone(988, .1, 'triangle', .05); hk.pick(g); }; items.push(d); list.appendChild(d); }); draw();
  const row = el('cm-b'); root.appendChild(row); const btn = (t: string, f: () => void) => { const b = el('', t); b.onclick = f; row.appendChild(b); }; let sheet: HTMLElement | null = null; const shut = () => { sheet?.remove(); sheet = null; };
  btn('战绩', () => { const all = rec.matches; let k = 0; for (let i = all.length - 1; i >= 0 && all[i].won; i--) k++; const d = (t: number) => { const x = new Date(t); return `${x.getMonth() + 1}/${x.getDate()} ${String(x.getHours()).padStart(2, '0')}:${String(x.getMinutes()).padStart(2, '0')}`; };
    sheet = el('cm-r', `<div><div style="font:900 24px 'Klee One',system-ui">战绩</div><div style="display:flex;gap:18px;font:900 15px system-ui;margin:6px 0 10px"><span>一共 ${all.length} 场</span><span style="color:${C.CORAL}">赢 ${all.filter(x => x.won).length}</span><span>输 ${all.filter(x => !x.won).length}</span><span>当前连胜 ${k}</span></div>${all.length ? `<table style="border-collapse:collapse;font:14px system-ui"><tr style="opacity:.6;font-size:12px"><th>时间</th><th>游戏</th><th>对手</th><th>比分</th><th>结果</th></tr>${all.slice(-15).reverse().map(m => `<tr><td style="opacity:.7">${d(m.date)}</td><td>${TABLE_GAMES.find(g => g.id === m.game)?.name ?? m.game}</td><td>${(m.opp ?? ['shitsu'] as Who[]).map(x => NAME[x] ?? x).join('、')}</td><td>${m.me} : ${m.her}</td><td style="font-weight:900;color:${m.won ? C.CORAL : '#6a7a8a'}">${m.won ? '赢' : '输'}</td></tr>`).join('')}</table>` : '还没有记录。'}</div>`); sheet.onclick = shut; root.appendChild(sheet); });
  btn('离开桌子', () => { off(); hk.exit(); });
  const kd = (e: KeyboardEvent) => { const c = e.code; if (held(e)) { e.preventDefault(); e.stopPropagation(); return; } if (sheet) { if (/Escape|Enter|Space|KeyE/.test(c)) { e.preventDefault(); e.stopPropagation(); shut(); } return; } if (c === 'Escape') { off(); hk.exit(); } else if (/ArrowUp|KeyW/.test(c)) { foc = (foc + items.length - 1) % items.length; synthTone(1200, .03, 'triangle', .02); draw(); } else if (/ArrowDown|KeyS/.test(c)) { foc = (foc + 1) % items.length; synthTone(1200, .03, 'triangle', .02); draw(); } else if (/Enter|Space|KeyE/.test(c)) items[foc].click(); else return; e.preventDefault(); e.stopPropagation(); };
  const off = () => { removeEventListener('keydown', kd, true); root.remove(); }; addEventListener('keydown', kd, true); return off;
}
