// ============================================================
// 餐桌上的牌局菜单：和小室玩什么？+ 战绩记录
// 这张桌子可以放好几种两人卡牌游戏，记录存在本地。
// ============================================================
import { ensureStyles } from './stream';
import { synthTone } from '../../core/audio';
import { iconURL, IconKind } from './icons';

export interface TableGame { id: string; name: string; sub: string; ready: boolean; }
export const TABLE_GAMES: TableGame[] = [
  { id: 'letter', name: '情书对决', sub: '16 张牌的推理小游戏，先拿 3 颗心的人赢', ready: true },
  { id: 'carve', name: '熊猫铭刻', sub: '摆卡牌、献祭熊猫崽、把天平压到小室那边', ready: true },
  { id: 'hanami', name: '熊猫小路', sub: '四个行动抢 7 样东西的好感，11 分或 4 样就赢', ready: true },
  { id: 'tenhalf', name: '黑白10点半', sub: '21 点的翻版：凑 10.5，小室当庄，带爆牌概率提示', ready: true },
];
export interface MatchRec { game: string; won: boolean; me: number; her: number; date: number; }
export interface CardRecords { matches: MatchRec[]; }
const KEY = 'shadowlee.cards.rec';
export function loadRecords(): CardRecords { try { return JSON.parse(localStorage.getItem(KEY) || 'null') ?? { matches: [] }; } catch { return { matches: [] }; } }
export function addRecord(r: MatchRec) { const rec = loadRecords(); rec.matches.push(r); rec.matches = rec.matches.slice(-200); try { localStorage.setItem(KEY, JSON.stringify(rec)); } catch { /* 无痕 */ } }

const div = (p: HTMLElement, s: string, h = '') => { const d = document.createElement('div'); d.style.cssText = s; d.innerHTML = h; p.appendChild(d); return d; };

export function openCardMenu(host: HTMLElement, hk: { pick(id: string): void; exit(): void }) {
  ensureStyles();
  const root = div(host, 'position:absolute;inset:0;z-index:40;font-family:system-ui,sans-serif;user-select:none;background:radial-gradient(ellipse at center,rgba(10,5,0,.25) 30%,rgba(10,5,0,.7) 100%);animation:vfade .4s');
  div(root, 'position:absolute;left:50%;top:7%;transform:translateX(-50%);text-align:center;white-space:nowrap;animation:cin .5s', `
    <div style="font:900 clamp(38px,6vw,64px)/1.1 'Klee One',system-ui;color:#fff4e0;text-shadow:0 4px 0 #8a4a2a,0 10px 24px rgba(0,0,0,.6)">和小室玩什么？</div>`);
  const list = div(root, 'position:absolute;left:50%;top:54%;transform:translate(-50%,-50%);display:flex;gap:16px;flex-wrap:nowrap;justify-content:center;max-width:96vw');
  const rec = loadRecords();
  const stat = (id: string) => { const m = rec.matches.filter(x => x.game === id); const w = m.filter(x => x.won).length; return { n: m.length, w, l: m.length - w }; };
  for (const g of TABLE_GAMES) {
    const s = stat(g.id);
    const card = div(list, `width:180px;padding:14px 12px;box-sizing:border-box;border-radius:18px;background:${g.ready ? '#fffaf0' : 'rgba(255,250,240,.6)'};color:#4a3b33;box-shadow:0 10px 30px rgba(0,0,0,.5);display:flex;flex-direction:column;align-items:center;gap:10px;cursor:${g.ready ? 'pointer' : 'default'};transition:transform .12s;border:4px solid ${g.ready ? '#e8a25a' : '#bbb'};animation:cin .4s`,
      `<div style="width:72px;height:96px;border-radius:10px;background:${({ letter: 'repeating-linear-gradient(45deg,#2b3d7a 0 8px,#33478a 8px 16px)', carve: 'repeating-linear-gradient(-45deg,#5a3b2c 0 8px,#6a4630 8px 16px)', hanami: 'repeating-linear-gradient(45deg,#7a3a4a 0 8px,#8a4a5a 8px 16px)', tenhalf: 'repeating-linear-gradient(-45deg,#1f5a3e 0 8px,#2a6a4a 8px 16px)' } as Record<string, string>)[g.id]};border:4px solid #fffaf0;box-shadow:0 4px 10px rgba(0,0,0,.3);display:grid;place-items:center"><img src="${iconURL(({ letter: 'heart', carve: 'panda', hanami: 'orange', tenhalf: 'star' } as Record<string, IconKind>)[g.id] ?? 'heart', '#fffaf0')}" style="width:54px;border-radius:12px"/></div>
       <div style="font:900 22px 'Klee One',system-ui">${g.name}</div>
       <div style="font:13px/1.5 'Klee One',system-ui;text-align:center;opacity:.8">${g.sub}</div>
       <div style="font:700 13px system-ui;opacity:.75">${s.n ? `${s.w} 胜 ${s.l} 负` : g.ready ? '还没玩过' : '敬请期待'}</div>`);
    if (g.ready) {
      card.addEventListener('mouseenter', () => { card.style.transform = 'translateY(-8px)'; synthTone(1200, 0.03, 'triangle', 0.02); });
      card.addEventListener('mouseleave', () => { card.style.transform = ''; });
      card.addEventListener('click', () => { cleanup(); hk.pick(g.id); });
    }
  }
  const row = div(root, 'position:absolute;left:50%;bottom:8%;transform:translateX(-50%);display:flex;gap:14px');
  const btn = (label: string, fn: () => void) => { const b = div(row, 'padding:10px 26px;border-radius:999px;background:rgba(255,250,240,.93);color:#4a3b33;font:800 16px "Klee One",system-ui;cursor:pointer;box-shadow:0 5px 0 #c9b8a6,0 10px 24px rgba(0,0,0,.35)', label); b.addEventListener('click', fn); return b; };
  btn('战绩', () => {
    const ov = div(root, 'position:absolute;inset:0;z-index:5;background:rgba(10,5,0,.7);display:grid;place-items:center;animation:vfade .25s');
    const box = div(ov, 'background:#fbf7ef;color:#4a3b33;border-radius:20px;padding:20px 24px;max-width:min(92vw,560px);max-height:84vh;overflow:auto;display:flex;flex-direction:column;align-items:center;gap:12px;animation:cpop .35s;font:14px/1.6 "Klee One",system-ui');
    div(box, 'font:900 24px "Klee One",system-ui', '和小室的战绩');
    const all = rec.matches;
    let streak = 0; for (let i = all.length - 1; i >= 0 && all[i].won; i--) streak++;
    div(box, 'display:flex;gap:18px;font:800 15px system-ui', `<span>一共 ${all.length} 场</span><span style="color:#c23a5a">赢 ${all.filter(x => x.won).length}</span><span>输 ${all.filter(x => !x.won).length}</span><span>当前连胜 ${streak}</span>`);
    if (!all.length) div(box, 'opacity:.7', '还没有记录。');
    else {
      const d = (t: number) => { const x = new Date(t); return `${x.getMonth() + 1}/${x.getDate()} ${String(x.getHours()).padStart(2, '0')}:${String(x.getMinutes()).padStart(2, '0')}`; };
      div(box, 'width:100%', `<table style="width:100%;border-collapse:collapse;font:14px system-ui"><tr style="opacity:.6;font-size:12px"><th>时间</th><th>游戏</th><th>比分</th><th>结果</th></tr>
        ${all.slice(-15).reverse().map(m => `<tr style="border-top:1px solid #eadfd0"><td style="text-align:center;padding:5px;opacity:.7">${d(m.date)}</td><td style="text-align:center">${TABLE_GAMES.find(g => g.id === m.game)?.name ?? m.game}</td><td style="text-align:center">${m.me} : ${m.her}</td><td style="text-align:center;font-weight:800;color:${m.won ? '#c23a5a' : '#6a7a8a'}">${m.won ? '赢' : '输'}</td></tr>`).join('')}</table>`);
    }
    const back = div(box, 'padding:8px 26px;border-radius:999px;background:#4a3b33;color:#fff;font:800 15px system-ui;cursor:pointer', '返回');
    back.addEventListener('click', () => ov.remove());
  });
  btn('离开桌子', () => { cleanup(); hk.exit(); });
  const kd = (e: KeyboardEvent) => { if (e.code === 'Escape') { e.stopPropagation(); cleanup(); hk.exit(); } };
  window.addEventListener('keydown', kd, true);
  const cleanup = () => { window.removeEventListener('keydown', kd, true); root.remove(); };
  return cleanup;
}
