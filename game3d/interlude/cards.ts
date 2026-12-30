// ============================================================
// 情书对决 —— 经典 16 张推理卡牌，2～4 个人（2、3 人先拿 3 颗心，4 人先拿 2 颗）
// 卡面用粉丝站「沙按钮」的李豆沙表情包（已获二创授权）；整段不写字，
// 只有把鼠标停在牌上时，会像「查看」物品那样出现一句效果说明。
//
//   1 ×5 猜：选一个人，猜她手里的数字（不能猜 1），猜中她出局
//   2 ×2 看：偷看对方手牌
//   3 ×2 比：两人比手牌大小，小的出局
//   4 ×2 躲：到你下一回合前，不会被指定
//   5 ×2 换：让一个人（可以是自己）弃掉手牌重抽
//   6 ×1 交：和对方交换手牌
//   7 ×1 忍：手里有 5 或 6 时必须打出这张
//   8 ×1 宝：打出或被弃掉就出局
// 一局：每人 1 张，轮流摸 1 打 1；牌堆摸完时手牌大的赢；只剩一个人没出局时那个人赢。
// 两个人玩时另外有三张明着放在桌上。
// ============================================================
import { emoteUrl } from '../../core/fanAssets';
import { synthTone, synthNoise } from '../../core/audio';
import type { CardTable } from './cardTable';
import { TableUi, HEART } from './tableui';
import type { Player, TableMood } from './people';

type V = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export const COUNTS: Record<V, number> = { 1: 5, 2: 2, 3: 2, 4: 2, 5: 2, 6: 1, 7: 1, 8: 1 };
export const EMOTE: Record<V, string> = { 1: 'e094', 2: 'e030', 3: 'e033', 4: 'e075', 5: 'e014', 6: 'e120', 7: 'e079', 8: 'e087' };
export const COLOR: Record<V, string> = { 1: '#8fb8e8', 2: '#9fd6c0', 3: '#f2a07a', 4: '#b7a6e8', 5: '#f7c96b', 6: '#f29bb5', 7: '#e8d9b0', 8: '#ff8fa8' };
export const CARD_TEXT: Record<V, string> = {
  1: '猜对方手里是几（不能猜 1），猜中她就出局。',
  2: '偷看对方的手牌。',
  3: '和对方比手牌大小，小的出局。',
  4: '到你下一回合之前，不会被指定。',
  5: '让一个人（可以是自己）弃掉手牌重抽。',
  6: '和对方交换手牌。',
  7: '手里有 5 或 6 的时候，必须打出这张。',
  8: '打出或被弃掉就出局。',
};
const INK = '#1c1530';
export const ICON: Record<V, string> = {
  1: `<svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="6" fill="none" stroke="${INK}" stroke-width="2.6"/><path d="M14.5 14.5L20 20" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="M8.3 8.2a1.9 1.9 0 1 1 2.4 1.9v1" fill="none" stroke="${INK}" stroke-width="1.7" stroke-linecap="round"/></svg>`,
  2: `<svg viewBox="0 0 24 24"><path d="M2 12s4-6.5 10-6.5S22 12 22 12s-4 6.5-10 6.5S2 12 2 12z" fill="none" stroke="${INK}" stroke-width="2.4"/><circle cx="12" cy="12" r="3.2" fill="${INK}"/></svg>`,
  3: `<svg viewBox="0 0 24 24"><path d="M12 4v16M5 8h14" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/><path d="M5 8l-3 6h6zM19 8l-3 6h6z" fill="${INK}"/></svg>`,
  4: `<svg viewBox="0 0 24 24"><path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z" fill="${INK}"/></svg>`,
  5: `<svg viewBox="0 0 24 24"><path d="M19 12a7 7 0 1 1-2-4.9" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/><path d="M18 3v5h-5" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  6: `<svg viewBox="0 0 24 24"><path d="M4 8h14l-4-4M20 16H6l4 4" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  7: `<svg viewBox="0 0 24 24"><path d="M12 2l3 7h-6zM6 10h12l-6 12z" fill="${INK}"/></svg>`,
  8: `<svg viewBox="0 0 24 24"><path d="M12 21C3 15 2 9 6 6c3-2 5 0 6 2 1-2 3-4 6-2 4 3 3 9-6 15z" fill="#ff5a7a"/></svg>`,
};
const wait = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
const shuffle = <T,>(a: T[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export function cardFace(v: V, w = 110) {
  const h = Math.round(w * 1.45);
  return `<div style="position:relative;width:${w}px;height:${h}px;border-radius:${w * 0.09}px;background:#fffaf0;box-shadow:0 4px 12px rgba(0,0,0,.35);overflow:hidden;border:${Math.max(2, w * 0.03)}px solid ${COLOR[v]}">
    <img src="${emoteUrl(EMOTE[v], w < 90)}" style="position:absolute;left:0;top:0;width:100%;height:72%;object-fit:cover;background:#fff" draggable="false"/>
    <div style="position:absolute;left:${w * 0.05}px;top:${w * 0.05}px;width:${w * 0.3}px;height:${w * 0.3}px;border-radius:50%;background:${COLOR[v]};color:#fff;font:900 ${w * 0.2}px/${w * 0.3}px system-ui;text-align:center;box-shadow:0 0 0 ${Math.max(2, w * 0.025)}px #fff">${v}</div>
    <div style="position:absolute;left:0;right:0;bottom:0;height:28%;background:${COLOR[v]}33;display:flex;align-items:center;justify-content:center;gap:${w * 0.05}px">
      <div style="width:${w * 0.22}px;height:${w * 0.22}px">${ICON[v]}</div>
      <div style="display:flex;gap:2px">${Array.from({ length: COUNTS[v] }, () => `<span style="width:${w * 0.045}px;height:${w * 0.045}px;border-radius:50%;background:${INK};opacity:.55"></span>`).join('')}</div>
    </div>
  </div>`;
}
interface P { hand: V[]; discards: V[]; prot: boolean; out: boolean; tokens: number; }
const ALL = [1, 2, 3, 4, 5, 6, 7, 8] as V[];
const SHIELD = `<span style="width:26px;height:26px;display:inline-block">${ICON[4]}</span>`;
const badge = (v: V, w = 26) => `<span style="display:inline-grid;place-items:center;width:${w}px;height:${w}px;transform:skewX(-8deg);background:${COLOR[v]};color:#1c1530;text-shadow:none;font:900 ${Math.round(w * .62)}px system-ui;flex-shrink:0">${v}</span>`;
const line = (v: V) => `<span style="display:flex;align-items:center;gap:9px;margin-top:5px">${badge(v)}<span>${CARD_TEXT[v]}</span></span>`;
const MARK = (ok: boolean) => ok ? '<svg viewBox="0 0 24 24" width="26"><path d="M4 12l6 6L21 5" stroke="#2fb880" stroke-width="5" fill="none"/></svg>' : '<svg viewBox="0 0 24 24" width="26"><path d="M4 4l16 16M20 4L4 20" stroke="#ff4f6d" stroke-width="5"/></svg>';

/** 对手的牌手逻辑可以单独拿出来测：给出全桌的情况，返回打哪张、对谁、猜几 */
export interface Seat { hand: V[]; prot: boolean; out: boolean; tokens: number; discards: V[] }
export const mustCountess = (h: V[]) => h.includes(7) && (h.includes(5) || h.includes(6));
/** k 眼里还没露过面的牌 */
export function unseen(ps: Seat[], k: number, faceUp: V[]) { const c = { ...COUNTS }; for (const v of [...faceUp, ...ps.flatMap(p => p.discards), ...ps[k].hand]) c[v] = Math.max(0, c[v] - 1); return c; }
export function think(ps: Seat[], k: number, know: (V | null)[][], faceUp: V[], rnd = Math.random): { i: number; t: number; g: V } {
  const hand = ps[k].hand, T = ps.map((p, i) => i).filter(i => i !== k && !ps[i].out && !ps[i].prot), c = unseen(ps, k, faceUp), left = ALL.reduce((a, v) => a + c[v], 0) || 1;
  const guess = (t: number): V => { const q = know[k][t]; if (q && q !== 1) return q; let b: V = 2, n = -1; for (const v of ALL.slice(1)) if (c[v] > n || (c[v] === n && v > b)) { n = c[v]; b = v; } return b; };
  // 心最多的人更想拦
  const lead = (t: number) => ps[t].tokens * .8 + rnd() * .8; let best = { i: 0, t: -1, g: 2 as V }, bs = -1e9; const must = mustCountess(hand);
  hand.forEach((v, i) => {
    if (must && v !== 7) return; const keep = hand[1 - i]; const put = (s: number, t = -1) => { s += keep * 1.2 + rnd() * 1.2; if (s > bs) { bs = s; best = { i, t, g: t >= 0 ? guess(t) : 2 }; } };
    if (v === 8) return put(-1000); if (v === 4) return put(5); if (v === 7) return put(1);
    if (v === 5) { for (const t of T) put((know[k][t] === 8 ? 40 : 2 + (know[k][t] ?? 0) * .3) + lead(t), t); return put(T.length ? (keep <= 2 ? .5 : -14) : keep === 8 ? -900 : -6, k); }
    if (!T.length) return put(v === 6 ? -2 : 1);
    for (const t of T) { const q = know[k][t]; const less = ALL.reduce((a, x) => a + (x < keep ? c[x] : 0), 0) / left;
      if (v === 1) put((q && q !== 1 ? 30 : 3) + lead(t), t); else if (v === 2) put((q ? 0 : 4) + lead(t), t);
      else if (v === 3) put((q ? (keep > q ? 25 : keep < q ? -25 : 0) : less * 20 - 11) + lead(t), t); else put((q ? (q - keep) * 1.6 : keep <= 3 ? 4 : -8) + lead(t), t); }
  }); return best;
}

export class CardGame {
  private ui: TableUi; private deck: V[] = []; private aside: V = 1; private faceUp: V[] = []; private p: P[]; private n: number;
  private turn = 0; private busy = false; private ended = false; private round = 0;
  /** know[a][b]：a 知道 b 手里是几 */
  private know: (V | null)[][] = [];
  readonly goal: number; private coachRounds = 0; private last = '';

  constructor(host: HTMLElement, private onEnd: (won: boolean, me: number, her: number, quit?: boolean) => void, private table: CardTable, private ps: Player[], private mood: (k: number, m: TableMood) => void = () => {}) {
    this.n = ps.length; this.goal = this.n >= 4 ? 2 : 3; this.p = ps.map(() => ({ hand: [], discards: [], prot: false, out: false, tokens: 0 }));
    try { if (!localStorage.getItem('shadowlee.cards.tut')) this.coachRounds = 2; } catch { this.coachRounds = 2; }
    table.setView('letter'); this.ui = new TableUi(host, ps, table, { exit: () => this.finish(true), rules: () => this.rules() });
    table.letterProps(true); table.onHand = i => void this.clickCard(i); table.onRules = () => this.ui.sheet(this.rules()); void this.newRound(0);
  }
  private rules() { return `<div style="margin-bottom:8px">每人一张手牌。轮到你：摸一张，再从两张里打出一张。<br>别人都出局了，或者牌堆摸完时手牌最大，就赢下这一局，拿一颗心；先拿到 ${this.goal} 颗心的人赢。</div>` + [...ALL].reverse().map(v => `<div style="display:flex;align-items:center;gap:9px;padding:2px 0">${badge(v)}<span style="flex:1">${CARD_TEXT[v]}</span><b>×${COUNTS[v]}</b></div>`).join('') + `<div style="opacity:.7;font-size:13px;margin-top:6px">一局开始时，牌堆里有一张暗着拿掉${this.n === 2 ? '、三张明着放在桌上' : ''}。</div>`; }
  /** 教学：第一次打牌时，前两局边打边说 */
  private coach(html: string) { if (this.coachRounds > 0) { this.last = html; this.ui.say(html, true); } }
  showTipPublic(v: number | null) { if (this.ended) return; if (v) this.ui.say(`<span style="display:flex;align-items:center;gap:9px">${badge(v as V)}<span>${CARD_TEXT[v as V]}</span><span style="opacity:.6;font-size:13px">一共 ${COUNTS[v as V]} 张</span></span>`); else this.ui.say(this.coachRounds > 0 && this.last ? this.last : null, true); }

  private render() {
    if (this.gone) return; const me = this.p[0]; this.table.sync({ hands: this.p.map(p => p.hand), known: this.p.map((p, k) => k > 0 && this.know[0]?.[k] != null && p.hand[0] === this.know[0][k]), discs: this.p.map(p => p.discards), deck: this.deck.length, faceUp: this.faceUp, tok: this.p.map(p => p.tokens), goal: this.goal, prot: this.p.map(p => p.prot), turn: this.turn, canPlay: this.turn === 0 && !this.busy && me.hand.length === 2 && !this.ended });
    this.p.forEach((p, k) => this.ui.state(k, { pips: [p.tokens, this.goal, '#ff4f6d'], on: this.turn === k && !p.out, out: p.out, prot: p.prot }));
  }
  private get alive() { return this.p.map((_, i) => i).filter(i => !this.p[i].out); }
  /** 自己出局以后，别人打快一点 */
  private get pace() { return this.p[0].out ? .5 : 1; }

  // ---------------- 流程 ----------------
  private async newRound(first: number) {
    this.round++; const all: V[] = []; for (const v of ALL) for (let i = 0; i < COUNTS[v]; i++) all.push(v);
    this.deck = shuffle(all); this.aside = this.deck.pop()!; this.faceUp = this.n === 2 ? [this.deck.pop()!, this.deck.pop()!, this.deck.pop()!] : [];
    for (const q of this.p) Object.assign(q, { hand: [this.deck.pop()!], discards: [], prot: false, out: false });
    this.know = this.p.map(() => this.p.map(() => null)); this.turn = first; this.p.forEach((_, k) => this.mood(k, 'idle')); this.render();
    this.coach('每人先拿一张牌。轮流摸一张、打一张；别人都出局，或者牌堆摸完时手里的牌最大，就赢这一局。'); await wait(700); this.begin(first);
  }
  private draw(k: number) { this.p[k].hand.push(this.deck.length ? this.deck.pop()! : this.aside); synthTone(880, .05, 'square', .03); }
  private begin(k: number) {
    if (this.ended) return; this.turn = k; this.p[k].prot = false; this.draw(k); this.render();
    if (k) { this.mood(k, 'think'); void this.aiTurn(k); return; }
    const h = this.p[0].hand; this.coach(`${mustCountess(h) ? '手里有 5 或 6，这回合只能打出 7。' : h.includes(8) ? '8 一定要留在手里：打出去就输了。' : '点一张打出去，留下的那张就是你的手牌。牌堆摸完时手里大的赢，所以大的牌值得留着。'}${line(h[0])}${h[1] === h[0] ? '' : line(h[1])}<span style="opacity:.6;font-size:13px">左上角或 R 随时看规则；W 抬头，S 低头看桌面。</span>`);
  }
  private async clickCard(i: number) {
    const h = this.p[0].hand; if (this.turn !== 0 || this.busy || h.length !== 2 || this.ended) return; const v = h[i];
    if (mustCountess(h) && v !== 7) { this.table.shake(i); synthTone(200, .15, 'square', .05); return; }
    this.busy = true; h.splice(i, 1); await this.play(0, v, -1, 2); this.busy = false; this.render();
  }
  /** 要不要选人：能选的不止一个时点头像牌 */
  private async target(self: boolean): Promise<number> { const T = this.alive.filter(i => i && !this.p[i].prot); if (self) T.push(0); if (!T.length) return -1; if (T.length === 1) return T[0]; this.ui.say(self ? '让谁弃掉手牌重抽？点那个人（也可以点自己的名牌）' : '对谁用？点那个人'); const t = await this.ui.choose(T); this.ui.say(null); return t; }
  private forget(k: number, v: V) { for (const r of this.know) if (r[k] === v) r[k] = null; }

  /** 打出一张牌并结算。t：对谁（-1 = 没有能选的人），g：猜几 */
  private async play(k: number, v: V, t: number, g: V) {
    const me = this.p[k]; me.discards.push(v); this.forget(k, v); this.render(); synthTone(k ? 520 : 660, .12, 'triangle', .06); synthNoise(.08, .05, 2500, 1); if (k) this.coach(`${this.ps[k].name}打出了${line(v)}`);
    await this.table.showPlay(k, 1250 * this.pace); if (this.ended) return;
    if (k === 0 && [1, 2, 3, 5, 6].includes(v)) t = await this.target(v === 5); if (this.ended) return;
    const op = this.p[t], miss = async () => { const s = this.p.findIndex((p, i) => i !== k && p.prot && !p.out); await this.ui.bubble(s >= 0 ? s : k, SHIELD, 900 * this.pace); };
    if (v === 4) { me.prot = true; this.render(); await this.ui.bubble(k, SHIELD, 900 * this.pace); }
    else if (v === 8) await this.knock(k);
    else if (v === 5) { const q = t < 0 ? k : t, o = this.p[q], old = o.hand.pop()!; if (k !== q) await this.ui.bubble(q, `<span style="width:26px;height:26px">${ICON[5]}</span>`, 600 * this.pace); o.discards.push(old); for (const r of this.know) r[q] = null; this.render(); await wait(700 * this.pace); if (old === 8) await this.knock(q, false); else { this.draw(q); this.render(); } }
    else if (v !== 7) {
      if (t < 0) await miss();
      else if (v === 1) {
        if (k === 0) { this.ui.say(`猜${this.ps[t].name}手里是几`); g = await this.table.chooseCard(ALL.slice(1)) as V; this.ui.say(null); if (this.ended) return; }
        await this.ui.bubble(k, `${this.n > 2 ? this.ps[t].name : ''}${badge(g, 30)}?`, 1150 * this.pace); const hit = op.hand[0] === g; await this.ui.bubble(t, MARK(hit), 800 * this.pace); if (hit) await this.knock(t);
      } else if (v === 2) { this.know[k][t] = op.hand[0]; this.render(); if (k) await this.ui.bubble(k, `<span style="width:26px;height:26px">${ICON[2]}</span>${this.n > 2 ? this.ps[t].name : ''}`, 1000 * this.pace); else await wait(1800); }
      else if (v === 3) { const a = me.hand[0], b = op.hand[0]; synthNoise(.1, .05, 3000, 1); if (k === 0 || t === 0) await this.table.reveal(k === 0 ? [0, t] : [0, k]); else await this.ui.bubble(k, `<span style="width:26px;height:26px">${ICON[3]}</span>${this.ps[t].name}`, 1100 * this.pace); if (a !== b) { const w = a > b ? k : t, l = a > b ? t : k; this.know[l][w] = null; await this.knock(l); } else { this.know[k][t] = b; this.know[t][k] = a; await this.ui.bubble(t, '=', 700 * this.pace); } }
      else if (v === 6) { const a = me.hand[0], b = op.hand[0]; me.hand[0] = b; op.hand[0] = a; for (const r of this.know) [r[k], r[t]] = [r[t], r[k]]; this.know[k][t] = a; this.know[t][k] = b; synthTone(700, .1, 'triangle', .05); synthTone(900, .1, 'triangle', .05, undefined, .1); if (k && this.n > 2) await this.ui.bubble(k, `<span style="width:26px;height:26px">${ICON[6]}</span>${this.ps[t].name}`, 700); this.render(); await wait(800 * this.pace); }
    }
    this.render(); await wait(350 * this.pace); if (this.ended) return; const A = this.alive;
    if (A.length === 1) return this.endRound(A[0]);
    if (!this.deck.length) { synthNoise(.1, .05, 3000, 1); await this.table.reveal(A, 2200); const sum = (i: number) => this.p[i].discards.reduce((x, y) => x + y, 0); A.sort((a, b) => this.p[b].hand[0] - this.p[a].hand[0] || sum(b) - sum(a) || a - b); return this.endRound(A[0]); }
    let q = (k + 1) % this.n; while (this.p[q].out) q = (q + 1) % this.n; this.begin(q);
  }
  /** 出局：手里的牌翻开放进弃牌 */
  private async knock(k: number, flip = true) { if (this.gone) return; const p = this.p[k]; p.out = true; p.prot = false; if (flip && p.hand.length) p.discards.push(...p.hand.splice(0)); for (const r of this.know) r[k] = null; this.mood(k, 'sad'); synthTone(300, .3, 'sine', .07, 150); this.table.bump(.8); this.table.focus(k, 900); this.render(); await wait(500 * this.pace); }
  private async endRound(win: number) {
    if (this.ended) return; this.p[win].tokens++; this.p.forEach((_, k) => this.mood(k, k === win ? 'happy' : 'sad')); this.turn = win; this.render();
    if (this.coachRounds > 0) { this.coach(`${win ? `这一局${this.ps[win].name}赢了，` : '这一局你赢了，'}拿到一颗心。谁先拿到 ${this.goal} 颗心，谁就赢下这场。`); if (!--this.coachRounds) { this.last = ''; try { localStorage.setItem('shadowlee.cards.tut', '1'); } catch { /* 无痕 */ } } }
    else this.ui.say(win ? `${this.ps[win].name}赢下这一局` : '你赢下这一局'); (win === 0 ? [523, 659, 784, 1046] : [392, 349, 330]).forEach((f, i) => synthTone(f, .25, 'triangle', .07, undefined, i * .1));
    await wait(1200); if (this.ended) return; if (this.p[win].tokens >= this.goal) return this.finish(); await this.ui.next(); if (this.ended) return; this.ui.say(null); this.table.reset(); void this.newRound((win + 1) % this.n);
  }
  private finish(quit = false) {
    if (this.ended) return; this.ended = true; const r = this.p.map((_, i) => i).sort((a, b) => this.p[b].tokens - this.p[a].tokens || a - b), won = !quit && r[0] === 0; this.p.forEach((_, k) => this.mood(k, k === r[0] ? 'happy' : 'idle'));
    this.ui.result(quit ? '先到这里' : won ? '你赢了！' : `${this.ps[r[0]].name}赢了`, k => Array.from({ length: this.goal }, (_, i) => HEART(i < this.p[k].tokens, 24)).join(''), r); setTimeout(() => { if (this.gone) return; this.dispose(); this.onEnd(won, this.p[0].tokens, Math.max(...this.p.slice(1).map(p => p.tokens)), quit); }, quit ? 900 : 2800);
  }
  private async aiTurn(k: number) { await wait(900 * this.pace); if (this.ended) return; const d = think(this.p, k, this.know, this.faceUp), v = this.p[k].hand.splice(d.i, 1)[0]; this.mood(k, 'idle'); await this.play(k, v, d.t, d.g); }
  private gone = false;
  dispose() { this.ended = this.gone = true; this.ui.dispose(); this.table.onHand = this.table.onRules = null; this.table.reset(); }
}
