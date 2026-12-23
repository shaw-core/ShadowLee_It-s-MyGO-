// ============================================================
// 和小室打牌 —— 经典 16 张推理卡牌（2 人规则：先拿 3 颗心的人赢）
// 卡面用粉丝站「沙按钮」的李豆沙表情包（已获二创授权）；整段不写字，
// 只有把鼠标停在牌上时，会像「查看」物品那样出现一句效果说明。
//
//   1 ×5 猜：猜对方手里的数字（不能猜 1），猜中她出局
//   2 ×2 看：偷看对方手牌
//   3 ×2 比：两人比手牌大小，小的出局
//   4 ×2 躲：到你下一回合前，不会被指定
//   5 ×2 换：让一个人（可以是自己）弃掉手牌重抽
//   6 ×1 交：和对方交换手牌
//   7 ×1 忍：手里有 5 或 6 时必须打出这张
//   8 ×1 宝：打出或被弃掉就出局
// 一局：每人 1 张，轮流摸 1 打 1；牌堆摸完时手牌大的赢；有人出局时另一人赢。
// ============================================================
import { emoteUrl } from '../../core/fanAssets';
import { synthTone, synthNoise } from '../../core/audio';
import { ensureStyles } from './stream';
import type { CardTable } from './cardTable';
import { keycap } from './icons';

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
const INK = '#4a3b33';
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
const HEART = (on: boolean) => `<svg viewBox="0 0 24 24" width="22" height="22"><path d="M12 21C3 15 2 9 6 6c3-2 5 0 6 2 1-2 3-4 6-2 4 3 3 9-6 15z" fill="${on ? '#ff5a7a' : 'rgba(255,255,255,.25)'}" stroke="#fff" stroke-width="1.4"/></svg>`;
/** 小室的头像（画的：橘色长发 + 猫耳），mood 决定表情 */
const SHITSU = (mood: 'idle' | 'happy' | 'sad' | 'think') => `<svg viewBox="0 0 64 64">
  <path d="M10 26L8 6l14 10zM54 26l2-20-14 10z" fill="#e8793a"/><path d="M12 21l-1-10 7 6zM52 21l1-10-7 6z" fill="#ffc0b0"/>
  <path d="M8 60V30C8 14 18 8 32 8s24 6 24 22v30z" fill="#e8793a"/>
  <ellipse cx="32" cy="35" rx="17" ry="18" fill="#ffe8d8"/>
  <path d="M14 30c4-10 12-14 18-14s14 4 18 14c-6-4-10-4-18-4s-12 0-18 4z" fill="#e8793a"/>
  ${mood === 'happy' ? `<path d="M22 37q3-4 6 0M36 37q3-4 6 0" stroke="${INK}" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M27 45q5 4 10 0" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/>`
    : mood === 'sad' ? `<path d="M22 36q3 3 6 0M36 36q3 3 6 0" stroke="${INK}" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M28 47q4-3 8 0" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M23 40v5" stroke="#7ab8ff" stroke-width="2" stroke-linecap="round"/>`
    : mood === 'think' ? `<ellipse cx="25" cy="37" rx="2.4" ry="3" fill="${INK}"/><ellipse cx="39" cy="37" rx="2.4" ry="3" fill="${INK}"/><path d="M29 46h6" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`
    : `<ellipse cx="25" cy="37" rx="2.6" ry="3.4" fill="${INK}"/><ellipse cx="39" cy="37" rx="2.6" ry="3.4" fill="${INK}"/><path d="M29 45q3 2 6 0" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/>`}
  <ellipse cx="21" cy="43" rx="3" ry="1.6" fill="#ffb3b3" opacity=".7"/><ellipse cx="43" cy="43" rx="3" ry="1.6" fill="#ffb3b3" opacity=".7"/>
</svg>`;
const DOUSHA_FACE: Record<'idle' | 'happy' | 'sad' | 'think', string> = { idle: 'e071', happy: 'e113', sad: 'e069', think: 'e147' };

const css = (el: HTMLElement, s: string) => { el.style.cssText = s; return el; };
const div = (p: HTMLElement, s: string, h = '') => { const d = document.createElement('div'); d.style.cssText = s; d.innerHTML = h; p.appendChild(d); return d; };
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
export function cardBack(w = 110) {
  const h = Math.round(w * 1.45);
  return `<div style="width:${w}px;height:${h}px;border-radius:${w * 0.09}px;background:repeating-linear-gradient(45deg,#2b3d7a 0 8px,#33478a 8px 16px);border:${Math.max(2, w * 0.03)}px solid #fffaf0;box-shadow:0 4px 12px rgba(0,0,0,.35);display:grid;place-items:center">
    <svg viewBox="0 0 40 30" width="${w * 0.5}"><rect x="2" y="4" width="36" height="24" rx="3" fill="#fffaf0"/><path d="M2 6l18 12L38 6" fill="none" stroke="#d9c9b4" stroke-width="2"/><path d="M20 22c-5-3-6-6-4-8 1.5-1.2 3-.4 4 1 1-1.4 2.5-2.2 4-1 2 2 1 5-4 8z" fill="#ff5a7a"/></svg>
  </div>`;
}

interface P { hand: V[]; discards: V[]; prot: boolean; out: boolean; tokens: number; }

export class CardGame {
  private root: HTMLDivElement;
  private ui: Record<string, HTMLDivElement> = {};
  private deck: V[] = []; private aside: V = 1; private faceUp: V[] = [];
  private p: [P, P] = [this.blank(), this.blank()];
  private turn = 0; private busy = false; private ended = false;
  private aiKnows: V | null = null;       // 小室知道豆沙手里的牌
  private iKnow: V | null = null;         // 豆沙知道小室手里的牌（偷看后显示）
  private resolveChoice: ((x: any) => void) | null = null;
  private tip!: HTMLDivElement;
  static readonly GOAL = 3;
  private rulesEl!: HTMLDivElement; private offRules = () => {};
  toggleRules() { const on = this.rulesEl.style.display === 'none'; this.rulesEl.style.display = on ? 'flex' : 'none'; synthTone(on ? 740 : 560, 0.06, 'triangle', 0.04); }
  // 教学：第一次打牌时，前两局边打边说
  private coachEl!: HTMLDivElement; private coachRounds = 0;
  private get coaching() { return this.coachRounds > 0; }
  private coach(html: string | null) {
    if (!this.coaching || !html) { this.coachEl.style.display = 'none'; return; }
    this.coachEl.innerHTML = html; this.coachEl.style.display = 'flex';
    this.coachEl.style.animation = 'none'; void this.coachEl.offsetWidth; this.coachEl.style.animation = 'cin .3s';
  }
  private badge(v: V) { return `<span style="display:inline-grid;place-items:center;width:24px;height:24px;border-radius:50%;background:${COLOR[v]};color:#fff;font:900 14px system-ui;flex-shrink:0">${v}</span>`; }

  constructor(host: HTMLElement, private onEnd: (won: boolean, me: number, her: number) => void, private table: CardTable | null = null, private moodHook?: (who: 0 | 1, m: 'idle' | 'happy' | 'sad' | 'think') => void) {
    ensureStyles();
    if (!document.getElementById('cstyle')) {
      const st = document.createElement('style'); st.id = 'cstyle';
      st.textContent = '@keyframes cflip{0%{transform:rotateY(90deg)}100%{transform:rotateY(0)}}@keyframes cin{from{transform:translateY(40px) scale(.8);opacity:0}}@keyframes cshake{20%,60%{transform:translateX(-6px)}40%,80%{transform:translateX(6px)}}@keyframes cbig{0%{transform:translate(-50%,-50%) scale(.6);opacity:0}15%{transform:translate(-50%,-50%) scale(1.05);opacity:1}85%{transform:translate(-50%,-50%) scale(1);opacity:1}100%{transform:translate(-50%,-50%) scale(.9);opacity:0}}@keyframes cpop{0%{transform:scale(.3);opacity:0}60%{transform:scale(1.2)}100%{transform:scale(1);opacity:1}}';
      document.head.appendChild(st);
    }
    this.root = div(host, 'position:absolute;inset:0;z-index:40;background:radial-gradient(ellipse at center,#5a3b2c 0%,#3a2620 70%,#22160f 100%);font-family:system-ui,sans-serif;user-select:none;overflow:hidden;animation:vfade .4s');
    div(this.root, 'position:absolute;inset:4% 3%;border-radius:40px;background:radial-gradient(ellipse at center,#2f6b4f 0%,#245640 70%,#1b4532 100%);box-shadow:inset 0 0 60px rgba(0,0,0,.5),0 0 0 10px #6a4630,0 0 0 13px #3a2620');
    // 小室一侧
    this.ui.oppFace = div(this.root, 'position:absolute;left:6%;top:8%;width:76px;height:76px;border-radius:50%;background:#fffaf0;overflow:hidden;box-shadow:0 0 0 4px #fff,0 4px 12px rgba(0,0,0,.4);transition:filter .3s');
    this.ui.oppTok = div(this.root, 'position:absolute;left:6%;top:calc(8% + 86px);display:flex;gap:2px');
    this.ui.oppHand = div(this.root, 'position:absolute;left:50%;top:7%;transform:translateX(-50%);display:flex;gap:12px;perspective:600px');
    this.ui.oppDisc = div(this.root, 'position:absolute;right:6%;top:9%;display:flex;gap:4px;flex-wrap:wrap;width:30%;justify-content:flex-end');
    // 中间：牌堆、暗置的一张、明置的三张
    this.ui.deck = div(this.root, 'position:absolute;left:30%;top:50%;transform:translate(-50%,-50%)');
    this.ui.faceUp = div(this.root, 'position:absolute;left:70%;top:50%;transform:translate(-50%,-50%);display:flex;gap:6px;opacity:.85');
    this.ui.stage = div(this.root, 'position:absolute;left:50%;top:50%;width:0;height:0');
    // 豆沙一侧
    this.ui.meFace = div(this.root, 'position:absolute;left:6%;bottom:9%;width:76px;height:76px;border-radius:50%;background:#fffaf0;overflow:hidden;box-shadow:0 0 0 4px #fff,0 4px 12px rgba(0,0,0,.4);transition:filter .3s');
    this.ui.meTok = div(this.root, 'position:absolute;left:6%;bottom:calc(9% - 30px);display:flex;gap:2px');
    this.ui.meHand = div(this.root, 'position:absolute;left:50%;bottom:6%;transform:translateX(-50%);display:flex;gap:18px');
    this.ui.meDisc = div(this.root, 'position:absolute;right:6%;bottom:10%;display:flex;gap:4px;flex-wrap:wrap;width:30%;justify-content:flex-end');
    this.ui.picker = div(this.root, 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:none;gap:10px;padding:16px;border-radius:20px;background:rgba(20,14,30,.7);box-shadow:0 8px 30px rgba(0,0,0,.5);z-index:5');
    this.tip = div(this.root, 'position:absolute;left:50%;bottom:calc(6% + 190px);transform:translateX(-50%);background:#fbf7ef;color:#4a3b33;padding:8px 16px;border-radius:12px;font:15px/1.5 "Klee One","KaiTi",serif;box-shadow:0 6px 20px rgba(0,0,0,.35);display:none;white-space:nowrap;pointer-events:none;z-index:6');
    // 离开
    const ex = div(this.root, 'position:absolute;right:16px;top:12px;width:36px;height:36px;border-radius:50%;background:rgba(0,0,0,.35);display:grid;place-items:center;cursor:pointer;z-index:9',
      '<svg viewBox="0 0 20 20" width="16" height="16"><path d="M4 4l12 12M16 4L4 16" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/></svg>');
    ex.addEventListener('click', () => this.finish(false));
    if (table) {
      // 3D 桌面：不铺绿桌布，界面只留离开、选择框和提示
      this.root.style.background = 'radial-gradient(ellipse at center,transparent 45%,rgba(10,5,0,.55) 100%)'; this.root.style.pointerEvents = 'none';
      (this.root.children[0] as HTMLElement).style.display = 'none';
      for (const k of ['oppFace', 'oppTok', 'oppHand', 'oppDisc', 'deck', 'faceUp', 'meFace', 'meTok', 'meHand', 'meDisc']) this.ui[k].style.display = 'none';
      this.ui.picker.style.pointerEvents = 'auto'; ex.style.pointerEvents = 'auto';
      this.tip.style.bottom = '8%';
      table.onHand = i => this.clickCard(i, null);
    }
    this.coachEl = div(this.root, 'position:absolute;left:50%;top:64px;transform:translateX(-50%);display:none;flex-direction:column;gap:6px;background:rgba(251,247,239,.95);color:#4a3b33;padding:10px 18px;border-radius:14px;font:16px/1.55 "Klee One","KaiTi",serif;box-shadow:0 6px 20px rgba(0,0,0,.35);z-index:7;max-width:min(86vw,620px);pointer-events:none');
    try { if (!localStorage.getItem('shadowlee.cards.tut')) this.coachRounds = 2; } catch { this.coachRounds = 2; }
    // 规则卡：随时可以看（像平时桌上放的那张参考卡）
    this.rulesEl = div(this.root, 'position:absolute;left:16px;top:50%;transform:translateY(-50%);display:none;flex-direction:column;gap:5px;background:rgba(251,247,239,.97);color:#4a3b33;padding:14px 16px;border-radius:16px;font:14px/1.5 "Klee One","KaiTi",serif;box-shadow:0 8px 28px rgba(0,0,0,.45);z-index:9;width:min(86vw,380px);pointer-events:auto;animation:cin .25s');
    this.rulesEl.innerHTML = `<div style="font-size:15px">每人一张手牌。轮到你：摸一张，再从两张里打出一张。<br>有人出局，或牌堆摸完时手牌大的人，赢下这一局，拿一颗心；先拿到 ${CardGame.GOAL} 颗心的人赢。</div>`
      + ([8, 7, 6, 5, 4, 3, 2, 1] as V[]).map(v => `<div style="display:flex;align-items:center;gap:8px">${this.badge(v)}<span style="flex:1">${CARD_TEXT[v]}</span><span style="opacity:.6">×${COUNTS[v]}</span></div>`).join('')
      + '<div style="opacity:.65;font-size:13px">一局开始时，牌堆里有一张暗着拿掉、三张明着放在桌上。</div>';
    const rb = div(this.root, 'position:absolute;left:16px;top:12px;height:36px;padding:0 10px;border-radius:18px;background:rgba(0,0,0,.4);display:flex;align-items:center;gap:6px;cursor:pointer;z-index:9;pointer-events:auto;color:#fff;font:700 14px system-ui',
      `<svg viewBox="0 0 24 24" width="18"><path d="M5 4h10l4 4v12H5z" fill="#fffaf0"/><path d="M8 11h8M8 14h8M8 17h5" stroke="#4a3b33" stroke-width="1.6"/></svg>${keycap('R', 22)}`);
    rb.addEventListener('click', () => this.toggleRules());
    const kr = (e: KeyboardEvent) => { if (e.code === 'KeyR' && !this.ended) this.toggleRules(); };
    window.addEventListener('keydown', kr); this.offRules = () => window.removeEventListener('keydown', kr);
    if (table) table.onRules = () => this.toggleRules();
    this.face(0, 'idle'); this.face(1, 'idle');
    this.newRound(0);
  }
  private blank(): P { return { hand: [], discards: [], prot: false, out: false, tokens: 0 }; }

  // ---------------- 画面 ----------------
  private face(who: 0 | 1, mood: 'idle' | 'happy' | 'sad' | 'think') {
    this.moodHook?.(who, mood);
    if (who === 0) this.ui.meFace.innerHTML = `<img src="${emoteUrl(DOUSHA_FACE[mood], true)}" style="width:100%;height:100%;object-fit:cover"/>`;
    else this.ui.oppFace.innerHTML = SHITSU(mood);
  }
  showTipPublic(v: number | null) { if (v) this.showTip(v as V); else this.tip.style.display = 'none'; }
  private render() {
    const me = this.p[0], op = this.p[1];
    if (this.table) {
      this.table.sync({ meHand: me.hand, opHand: op.hand, opKnown: this.iKnow !== null && op.hand.length === 1 && op.hand[0] === this.iKnow, meDisc: me.discards, opDisc: op.discards,
        deck: this.deck.length, faceUp: this.faceUp, meTok: me.tokens, opTok: op.tokens, goal: CardGame.GOAL, meProt: me.prot, opProt: op.prot, meOut: me.out, opOut: op.out,
        canPlay: this.turn === 0 && !this.busy && me.hand.length === 2 && !this.ended });
      return;
    }
    // 我的手牌
    this.ui.meHand.innerHTML = '';
    me.hand.forEach((v, i) => {
      const c = div(this.ui.meHand, `cursor:${this.turn === 0 && !this.busy && me.hand.length === 2 ? 'pointer' : 'default'};transition:transform .15s;animation:cin .3s`, cardFace(v, 120));
      c.addEventListener('mouseenter', () => { if (this.turn === 0 && me.hand.length === 2 && !this.busy) c.style.transform = 'translateY(-14px)'; this.showTip(v); });
      c.addEventListener('mouseleave', () => { c.style.transform = ''; this.tip.style.display = 'none'; });
      c.addEventListener('click', () => this.clickCard(i, c));
    });
    // 小室的手牌（偷看到的显示正面）
    this.ui.oppHand.innerHTML = '';
    op.hand.forEach(v => div(this.ui.oppHand, 'animation:cin .3s', this.iKnow === v && op.hand.length === 1 ? cardFace(v, 86) : cardBack(86)));
    // 弃牌
    for (const [k, el] of [[0, this.ui.meDisc], [1, this.ui.oppDisc]] as const) {
      el.innerHTML = '';
      for (const v of this.p[k].discards) { const d = div(el, '', cardFace(v, 46)); d.addEventListener('mouseenter', () => this.showTip(v)); d.addEventListener('mouseleave', () => { this.tip.style.display = 'none'; }); }
    }
    // 牌堆
    this.ui.deck.innerHTML = '';
    const stack = div(this.ui.deck, 'position:relative;width:80px;height:116px');
    for (let i = 0; i < Math.min(5, this.deck.length); i++) div(stack, `position:absolute;left:${i * 2}px;top:${-i * 2}px`, cardBack(80));
    div(this.ui.deck, 'position:absolute;left:50%;top:calc(100% + 8px);transform:translateX(-50%);color:#fff;font:800 18px system-ui;text-shadow:0 2px 4px rgba(0,0,0,.5)', String(this.deck.length));
    this.ui.faceUp.innerHTML = '';
    for (const v of this.faceUp) { const d = div(this.ui.faceUp, '', cardFace(v, 52)); d.addEventListener('mouseenter', () => this.showTip(v)); d.addEventListener('mouseleave', () => { this.tip.style.display = 'none'; }); }
    // 心
    this.ui.meTok.innerHTML = Array.from({ length: CardGame.GOAL }, (_, i) => HEART(i < me.tokens)).join('');
    this.ui.oppTok.innerHTML = Array.from({ length: CardGame.GOAL }, (_, i) => HEART(i < op.tokens)).join('');
    // 保护 / 出局
    for (const [k, el] of [[0, this.ui.meFace], [1, this.ui.oppFace]] as const) {
      const pl = this.p[k];
      el.style.filter = pl.out ? 'grayscale(1) brightness(.7)' : '';
      el.style.boxShadow = pl.prot ? '0 0 0 4px #fff,0 0 0 9px #b7a6e8,0 4px 12px rgba(0,0,0,.4)' : '0 0 0 4px #fff,0 4px 12px rgba(0,0,0,.4)';
    }
  }
  private showTip(v: V) { this.tip.innerHTML = `<span style="display:flex;align-items:center;gap:8px">${this.badge(v)}<span>${CARD_TEXT[v]}</span><span style="opacity:.6;font-size:13px">这种牌一共 ${COUNTS[v]} 张</span></span>`; this.tip.style.display = ''; }
  /** 打出的牌在桌子中间放大停一下 */
  private async showPlay(who: 0 | 1, v: V) {
    if (this.table) { synthTone(who === 0 ? 660 : 520, 0.12, 'triangle', 0.06); synthNoise(0.08, 0.05, 2500, 1); await this.table.showPlay(who); return; }
    const el = div(this.ui.stage, `position:absolute;left:0;top:${who === 0 ? 30 : -30}px;transform:translate(-50%,-50%);animation:cbig 1.3s forwards;z-index:3`, cardFace(v, 140));
    synthTone(who === 0 ? 660 : 520, 0.12, 'triangle', 0.06); synthNoise(0.08, 0.05, 2500, 1);
    await wait(1300); el.remove();
  }
  /** 在某人头像旁边冒一个小图标 */
  bubbleAt: ((who: 0 | 1) => { x: number; y: number }) | null = null;
  private async bubble(who: 0 | 1, html: string, ms = 1100) {
    const host = who === 0 ? this.ui.meFace : this.ui.oppFace;
    const r = host.getBoundingClientRect(), rr = this.root.getBoundingClientRect();
    const at = this.bubbleAt?.(who) ?? { x: r.right - rr.left + 6, y: r.top - rr.top - 10 };
    const b = div(this.root, `position:absolute;left:${at.x}px;top:${at.y}px;background:#fffaf0;border-radius:14px;padding:6px 10px;box-shadow:0 4px 12px rgba(0,0,0,.35);animation:cpop .3s;z-index:8;display:flex;align-items:center;gap:6px`, html);
    await wait(ms); b.remove();
  }
  private numBadge(v: number) { return `<span style="display:inline-grid;place-items:center;width:30px;height:30px;border-radius:50%;background:${COLOR[v as V]};color:#fff;font:900 18px system-ui">${v}</span>`; }
  private mark(ok: boolean) { return ok ? '<svg viewBox="0 0 24 24" width="26"><circle cx="12" cy="12" r="11" fill="#5ac08a"/><path d="M6 12l4 4 8-8" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/></svg>' : '<svg viewBox="0 0 24 24" width="26"><circle cx="12" cy="12" r="11" fill="#e86a6a"/><path d="M7 7l10 10M17 7L7 17" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>'; }

  // ---------------- 流程 ----------------
  private newRound(first: 0 | 1) {
    if (this.coachEl && this.coaching) this.coach('<div>每人先拿一张牌。轮流摸一张、打一张；有人出局，或者牌堆摸完时手里的牌大，就赢这一局。</div>');
    const all: V[] = []; (Object.keys(COUNTS) as unknown as V[]).forEach(k => { for (let i = 0; i < COUNTS[k]; i++) all.push(+k as V); });
    this.deck = shuffle(all);
    this.aside = this.deck.pop()!;
    this.faceUp = [this.deck.pop()!, this.deck.pop()!, this.deck.pop()!];
    for (const pl of this.p) { pl.hand = [this.deck.pop()!]; pl.discards = []; pl.prot = false; pl.out = false; }
    this.aiKnows = null; this.iKnow = null;
    this.face(0, 'idle'); this.face(1, 'idle');
    this.render();
    setTimeout(() => this.beginTurn(first), 500);
  }
  private draw(k: 0 | 1) { const v = this.deck.length ? this.deck.pop()! : this.aside; this.p[k].hand.push(v); synthTone(880, 0.05, 'square', 0.03); return v; }
  private beginTurn(k: 0 | 1) {
    if (this.ended) return;
    this.turn = k; this.p[k].prot = false;
    this.draw(k); this.render();
    if (k === 1) { this.face(1, 'think'); setTimeout(() => this.aiTurn(), 900); }
    else if (this.coaching) {
      const [a, b] = this.p[0].hand;
      const rows = `<div style="display:flex;align-items:center;gap:8px">${this.badge(a)}<span>${CARD_TEXT[a]}</span></div><div style="display:flex;align-items:center;gap:8px">${this.badge(b)}<span>${CARD_TEXT[b]}</span></div>`;
      const tip = this.mustCountess(this.p[0].hand) ? '手里有 5 或 6，这回合只能打出 7。'
        : this.p[0].hand.includes(8) ? '8 一定要留在手里：打出去就输了。'
        : '摸了一张，现在手里两张：点一张打出去，留下的那张就是你的手牌。牌堆摸完时手里大的赢，所以大的牌值得留着。';
      this.coach(`<div>${tip}</div>${rows}<div style="opacity:.7;font-size:14px">鼠标停在牌上也能看效果；R 或左上角随时翻规则；按 W 抬头看小室。</div>`);
    }
  }
  private mustCountess(hand: V[]) { return hand.includes(7) && (hand.includes(5) || hand.includes(6)); }

  private async clickCard(i: number, el: HTMLElement | null) {
    if (this.turn !== 0 || this.busy || this.p[0].hand.length !== 2 || this.ended) return;
    const hand = this.p[0].hand, v = hand[i];
    if (this.mustCountess(hand) && v !== 7) { if (!el) { this.table?.shake(i); synthTone(200, 0.15, 'square', 0.05); return; } el.style.animation = 'cshake .4s'; synthTone(200, 0.15, 'square', 0.05); setTimeout(() => { el.style.animation = ''; }, 450); return; }
    this.busy = true; this.tip.style.display = 'none';
    hand.splice(i, 1);
    await this.play(0, v);
    this.busy = false;
  }
  private choose<T>(items: { html: string; value: T }[]): Promise<T> {
    const pk = this.ui.picker; pk.innerHTML = ''; pk.style.display = 'flex';
    return new Promise(res => {
      for (const it of items) {
        const b = div(pk, 'cursor:pointer;transition:transform .12s;animation:cin .25s', it.html);
        b.addEventListener('mouseenter', () => { b.style.transform = 'translateY(-8px)'; });
        b.addEventListener('mouseleave', () => { b.style.transform = ''; });
        b.addEventListener('click', () => { pk.style.display = 'none'; res(it.value); });
      }
    });
  }

  /** 打出一张牌并结算 */
  private async play(k: 0 | 1, v: V) {
    const me = this.p[k], o = (1 - k) as 0 | 1, op = this.p[o];
    me.discards.push(v); this.render();
    if (this.coaching) this.coach(k === 1 ? `<div style="display:flex;align-items:center;gap:8px">小室打出了 ${this.badge(v)}<span>${CARD_TEXT[v]}</span></div>` : null);
    if (k === 0 && this.aiKnows === v) this.aiKnows = null;
    if (k === 1 && this.iKnow === v) this.iKnow = null;
    await this.showPlay(k, v);
    const blocked = op.prot || op.out;
    switch (v) {
      case 1: {
        if (blocked) { await this.bubble(o, ICON_SHIELD); break; }
        const guess: V = k === 0
          ? (this.coach('<div>猜她手里是几。桌上明着的三张、打出过的牌都不会在她手里，剩下的里面数量多的更可能。</div>'), this.table ? await this.table.chooseCard([2, 3, 4, 5, 6, 7, 8]) as V : await this.choose(([2, 3, 4, 5, 6, 7, 8] as V[]).map(g => ({ html: cardFace(g, 64), value: g }))))
          : this.aiGuess();
        await this.bubble(k, this.numBadge(guess) + '<span style="font:900 18px system-ui;color:#4a3b33">?</span>');
        const hit = op.hand[0] === guess;
        await this.bubble(o, this.mark(hit));
        if (hit) this.knockOut(o);
        break;
      }
      case 2: {
        if (blocked) { await this.bubble(o, ICON_SHIELD); break; }
        if (k === 0) { this.iKnow = op.hand[0]; this.render(); await wait(1800); }
        else { this.aiKnows = op.hand[0]; await this.bubble(1, `<span style="width:26px;height:26px">${ICON[2]}</span>`); }
        break;
      }
      case 3: {
        if (blocked) { await this.bubble(o, ICON_SHIELD); break; }
        const a = me.hand[0], b = op.hand[0];
        await this.reveal(k === 0 ? a : b, k === 0 ? b : a);
        if (a !== b) this.knockOut(a > b ? o : k);
        else { this.aiKnows = this.p[0].hand[0]; this.iKnow = this.p[1].hand[0]; }
        break;
      }
      case 4: me.prot = true; await this.bubble(k, ICON_SHIELD); break;
      case 5: {
        let target: 0 | 1;
        if (blocked) target = k;
        else if (k === 0) target = (this.coach('<div>选一个人：她（或你自己）把手牌弃掉重摸一张。弃掉的是 8 就出局。</div>'), await this.choose([
          { html: `<div style="width:84px;height:84px;border-radius:50%;overflow:hidden;background:#fffaf0;box-shadow:0 0 0 4px #fff"><img src="${emoteUrl(DOUSHA_FACE.idle, true)}" style="width:100%;height:100%;object-fit:cover"/></div>`, value: 0 as const },
          { html: `<div style="width:84px;height:84px;border-radius:50%;overflow:hidden;background:#fffaf0;box-shadow:0 0 0 4px #fff">${SHITSU('idle')}</div>`, value: 1 as const },
        ]));
        else target = this.aiPrinceTarget();
        const t = this.p[target], old = t.hand.pop()!;
        t.discards.push(old); this.render(); await wait(600);
        if (target === 0 && this.aiKnows === old) this.aiKnows = null;
        if (target === 1 && this.iKnow === old) this.iKnow = null;
        if (old === 8) this.knockOut(target);
        else { this.draw(target); this.render(); }
        break;
      }
      case 6: {
        if (blocked) { await this.bubble(o, ICON_SHIELD); break; }
        const a = me.hand[0], b = op.hand[0]; me.hand[0] = b; op.hand[0] = a;
        // 交换后双方都知道对方手里是什么
        if (k === 0) { this.aiKnows = b; this.iKnow = a; } else { this.aiKnows = a; this.iKnow = b; }
        synthTone(700, 0.1, 'triangle', 0.05); synthTone(900, 0.1, 'triangle', 0.05, undefined, 0.1);
        this.render(); await wait(900);
        break;
      }
      case 7: break;
      case 8: this.knockOut(k); break;
    }
    this.render();
    await wait(300);
    // 回合结束
    if (this.p[0].out || this.p[1].out) { await this.endRound(this.p[0].out ? 1 : 0); return; }
    if (!this.deck.length) {
      const a = this.p[0].hand[0], b = this.p[1].hand[0];
      await this.reveal(a, b);
      let win: 0 | 1 = a > b ? 0 : 1;
      if (a === b) { const sa = this.p[0].discards.reduce((x, y) => x + y, 0), sb = this.p[1].discards.reduce((x, y) => x + y, 0); win = sa >= sb ? 0 : 1; }
      await this.endRound(win); return;
    }
    this.beginTurn(o);
  }
  private knockOut(k: 0 | 1) {
    this.p[k].out = true; this.face(k, 'sad'); this.face((1 - k) as 0 | 1, 'happy');
    synthTone(300, 0.3, 'sine', 0.07, 150);
  }
  /** 两人亮牌 */
  private async reveal(mine: V, theirs: V) {
    if (this.table) { synthNoise(0.1, 0.05, 3000, 1); await this.table.reveal(); return; }
    const a = div(this.ui.stage, 'position:absolute;left:-150px;top:60px;transform:translate(-50%,-50%);animation:cflip .35s', cardFace(mine, 110));
    const b = div(this.ui.stage, 'position:absolute;left:150px;top:-60px;transform:translate(-50%,-50%);animation:cflip .35s', cardFace(theirs, 110));
    synthNoise(0.1, 0.05, 3000, 1);
    await wait(1700); a.remove(); b.remove();
  }
  private async endRound(win: 0 | 1) {
    this.p[win].tokens++;
    if (this.coaching) {
      this.coach(`<div>${win === 0 ? '这一局你赢了，' : '这一局小室赢了，'}拿到一颗心。谁先拿到 ${CardGame.GOAL} 颗心，谁就赢下这场。</div>`);
      this.coachRounds--; if (!this.coachRounds) { try { localStorage.setItem('shadowlee.cards.tut', '1'); } catch { /* 无痕 */ } setTimeout(() => this.coachEl.style.display = 'none', 2600); }
    }
    this.face(win, 'happy'); this.face((1 - win) as 0 | 1, 'sad');
    this.render();
    if (this.table) this.render();
    const tokEl = win === 0 ? this.ui.meTok : this.ui.oppTok;
    const last = tokEl.children[this.p[win].tokens - 1] as HTMLElement | undefined; if (last) last.style.animation = 'cpop .5s';
    (win === 0 ? [523, 659, 784, 1046] : [392, 349, 330]).forEach((f, i) => synthTone(f, 0.25, 'triangle', 0.07, undefined, i * 0.1));
    await wait(1400);
    if (this.p[win].tokens >= CardGame.GOAL) { this.finish(win === 0); return; }
    // 下一局：点一下继续
    const go = div(this.root, 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:84px;height:84px;border-radius:50%;background:#fffaf0;display:grid;place-items:center;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.4);animation:cpop .3s;z-index:7',
      '<svg viewBox="0 0 24 24" width="40"><path d="M8 5l11 7-11 7z" fill="#4a3b33"/></svg>');
    go.style.pointerEvents = 'auto';
    await new Promise<void>(r => go.addEventListener('click', () => r()));
    go.remove();
    this.newRound((1 - win) as 0 | 1);
  }
  private finish(won: boolean) {
    if (this.ended) return;
    this.ended = true;
    const res = div(this.root, 'position:absolute;inset:0;display:grid;place-items:center;background:rgba(20,14,30,.55);z-index:20;animation:vfade .4s;pointer-events:auto');
    const box = div(res, 'display:flex;align-items:center;gap:24px;animation:cpop .5s');
    div(box, 'width:120px;height:120px;border-radius:50%;overflow:hidden;background:#fffaf0;box-shadow:0 0 0 5px #fff', `<img src="${emoteUrl(won ? 'e113' : 'e069', true)}" style="width:100%;height:100%;object-fit:cover"/>`);
    div(box, 'display:flex;gap:4px', Array.from({ length: CardGame.GOAL }, (_, i) => HEART(i < this.p[0].tokens)).join(''));
    div(box, 'width:120px;height:120px;border-radius:50%;overflow:hidden;background:#fffaf0;box-shadow:0 0 0 5px #fff', SHITSU(won ? 'sad' : 'happy'));
    this.offRules(); setTimeout(() => { this.root.remove(); this.table?.reset(); this.onEnd(won, this.p[0].tokens, this.p[1].tokens); }, 2600);
  }

  // ---------------- 小室怎么打 ----------------
  /** 还没见过的牌（对小室来说） */
  private unseen(): Record<V, number> {
    const c = { ...COUNTS };
    const seen = [...this.faceUp, ...this.p[0].discards, ...this.p[1].discards, ...this.p[1].hand];
    for (const v of seen) c[v] = Math.max(0, c[v] - 1);
    return c;
  }
  private aiGuess(): V {
    if (this.aiKnows && this.aiKnows !== 1) return this.aiKnows;
    const c = this.unseen(); let best: V = 2, bn = -1;
    for (const v of [2, 3, 4, 5, 6, 7, 8] as V[]) if (c[v] > bn || (c[v] === bn && v > best)) { bn = c[v]; best = v; }
    return best;
  }
  private aiPrinceTarget(): 0 | 1 {
    if (this.p[0].prot) return 1;
    const keep = this.p[1].hand[0];
    if (this.aiKnows === 8) return 0;
    if (keep <= 2 && !this.p[0].prot && Math.random() < 0.3) return 1;
    return 0;
  }
  private async aiTurn() {
    if (this.ended) return;
    const hand = this.p[1].hand;
    let pick: number;
    if (this.mustCountess(hand)) pick = hand.indexOf(7);
    else {
      const score = (i: number) => {
        const v = hand[i], keep = hand[1 - i];
        if (v === 8) return -1000;
        let s = keep * 1.2;
        const oppProt = this.p[0].prot;
        switch (v) {
          case 1: s += this.aiKnows && this.aiKnows !== 1 && !oppProt ? 30 : 3; break;
          case 2: s += this.aiKnows ? 0 : 4; break;
          case 3: s += oppProt ? 1 : this.aiKnows ? (keep > this.aiKnows ? 25 : -25) : (keep >= 6 ? 8 : keep <= 3 ? -12 : 0); break;
          case 4: s += 5; break;
          case 5: s += this.aiKnows === 8 && !oppProt ? 40 : 2; break;
          case 6: s += keep <= 3 ? 4 : -8; break;
          case 7: s += 1; break;
        }
        return s + Math.random() * 1.5;
      };
      pick = score(0) >= score(1) ? 0 : 1;
    }
    const v = hand.splice(pick, 1)[0];
    this.face(1, 'idle');
    await this.play(1, v);
  }

  dispose() { this.ended = true; this.offRules(); this.root.remove(); this.table?.reset(); }
}
const ICON_SHIELD = `<span style="width:26px;height:26px;display:inline-block">${ICON[4]}</span>`;
void css;
