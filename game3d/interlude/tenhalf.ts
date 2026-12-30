// ============================================================
// 黑白10点半 —— 21 点的翻版（玩法来自 B 站 UP 九晴九晴九 的视频），2～5 个人，一个人当庄
//
//   · 一副 52 张：A = 1，2–10 按点数，J / Q / K 算半点
//   · 闲家先下注（1 / 2 / 3 个筹码），然后一张张「要牌」，凑得越接近 10.5 越好，超过 10.5 就爆了
//   · 每手先抛硬币决定从谁开始，然后轮流，一次只能做一个动作：要一张，或者停牌；停牌以后就不能再要
//   · 每个闲家只和庄家比。闲家爆了马上输掉下注；庄家爆了，还没爆的闲家都赢
//   · 都停牌后亮牌，点数大的赢，一样大算平手退回下注
//   · 每人各有一张扣着的牌：自己的自己看得到，别人的到最后才翻
//   · 特殊牌型（从大到小）：天王（5 张正好 10.5，×5）> 人五小（5 张全是 J/Q/K，×4）> 五小（5 张没爆，×3）> 十点半（×2）
//   · 画面上一直显示「下一张爆牌的概率」（按还没见过的牌算）
//   · 一场 8 手（3 人以上 6 手），各自 20 个筹码，最后筹码最多的人赢（自己或庄家输光就提前结束）
// ============================================================
import { EARN } from './world/eco';
import { outdoor, saveOutdoor } from './outdoor/state';
import * as THREE from 'three';
import { synthTone, synthNoise } from '../../core/audio';
import { PAPER, type CardTable } from './cardTable';
import { TableUi, CHIP } from './tableui';
import type { Player, TableMood } from './people';

interface Card { r: number; s: number; }       // r: 1–13，s: 0–3
const SUITS = ['♠', '♥', '♣', '♦'];
const RANK = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const val = (c: Card) => (c.r >= 11 ? 0.5 : c.r);
const total = (h: Card[]) => h.reduce((s, c) => s + val(c), 0);
const CW = 0.08, CH = 0.115;
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const wait = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
function shuffle<T>(a: T[]) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/** 牌型：等级越高越大；mult = 赔率 */
function handType(h: Card[]): { name: string; rank: number; mult: number; bust: boolean } {
  const t = total(h);
  if (t > 10.5) return { name: '爆了', rank: -1, mult: 1, bust: true };
  if (h.length >= 5 && t === 10.5) return { name: '天王', rank: 5, mult: 5, bust: false };
  if (h.length >= 5 && h.every(c => c.r >= 11)) return { name: '人五小', rank: 4, mult: 4, bust: false };
  if (h.length >= 5) return { name: '五小', rank: 3, mult: 3, bust: false };
  if (t === 10.5) return { name: '十点半', rank: 2, mult: 2, bust: false };
  return { name: `${t} 点`, rank: 1, mult: 1, bust: false };
}

interface Hand { c: Card; obj: THREE.Group; down: boolean }
interface P { h: Hand[]; chips: number; bet: number; stood: boolean; done: boolean; res: number; sit: boolean }
/** 拿满 5 张或正好十点半就自动停牌 */
const autoStand = (h: Card[]) => { const t = handType(h); return h.length >= 5 || t.rank >= 2; };
/** 对手要不要再来一张。mine：手里的牌；foe：要比的人明着的点数和是不是停了 */
export function wantHit(mine: Card[], foe: { shown: number; stood: boolean }[], rnd = Math.random) {
  const t = total(mine); if (t < 8) return true; const worst = Math.max(0, ...foe.filter(f => f.stood).map(f => f.shown));
  if (worst > t && t < 10.5) return true; return !foe.every(f => f.stood) && t < 8.5 && rnd() < .3;
}
/** >0 a 赢，<0 b 赢，0 平手（退回下注）。庄家和闲家都爆时，先爆的闲家已经结掉了 */
export function compare(a: Card[], b: Card[]) { const x = handType(a), y = handType(b); if (x.bust) return -1; if (y.bust) return 1; if (x.rank !== y.rank) return x.rank - y.rank; return x.rank === 1 ? Math.sign(total(a) - total(b)) : 0; }

export class TenHalfGame {
  private g = new THREE.Group(); private ui: TableUi; private deck: Card[] = []; private seen: Card[] = []; private p: P[]; private n: number; private hand = 0; private readonly HANDS: number;
  private tex = new Map<string, THREE.Texture>(); private backMat: THREE.Material; private geo = new THREE.BoxGeometry(CW, 0.0015, CH); private deckAt: THREE.Vector3; private chipG = new THREE.CylinderGeometry(.021, .021, .0065, 24); private chipM = [0xffd21f, 0xff4f6d, 0x2f6bff].map(c => new THREE.MeshLambertMaterial({ color: c, emissive: new THREE.Color(c).multiplyScalar(.18) })); private stacks: THREE.Group[] = []; private piles: THREE.Group[] = [];
  private betting = true; private ended = false; private turn = 0; private gone = false;

  /** ps[0] 是自己，ps[1] 当庄 */
  constructor(host: HTMLElement, private table: CardTable, private onEnd: (won: boolean, me: number, her: number, quit?: boolean) => void, private ps: Player[], private mood: (k: number, m: TableMood) => void = () => {}) {
    this.n = ps.length; this.HANDS = this.n > 2 ? 6 : 8; this.p = ps.map(() => ({ h: [], chips: 20, bet: 0, stood: false, done: false, res: 0, sit: false }));
    // 神社抽到大吉：这一局多 1 个筹码
    { const o = outdoor(); if (o.omikujiBonus) { this.p[0].chips += 1; o.omikujiBonus = false; saveOutdoor(); } }
    table.setView('tenhalf'); table.letterProps(false); table.root.add(this.g); this.deckAt = V3(-.19, 0, -.06);
    this.backMat = new THREE.MeshBasicMaterial({ map: this.backTex(), color: 0xa8957c });
    this.ui = new TableUi(host, ps, table, { exit: () => this.finish(true), rules: () => this.rules() }); this.ui.state(1, { tag: '庄' });
    for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(this.geo, this.backMat); m.position.copy(this.deckAt).setY(0.002 + i * 0.002); m.rotation.set(0, 0.1, Math.PI); this.g.add(m); if (!i) table.shade(m, CW, CH); }
    for (let k = 0; k < this.n; k++) { const s = new THREE.Group(); s.position.copy(k ? table.at(k, 0, 0, .2) : this.n > 2 ? V3(.16, 0, .2) : V3(.17, 0, .08 - table.big * .08)); this.g.add(s); this.stacks.push(s); const w = new THREE.Group(); w.position.copy(k ? this.n > 2 ? table.at(k, -.125, 0, .375) : table.at(k, -.165 - table.big * .05, 0, .4) : table.mine('chip')); if (k) w.rotation.y = table.yaw(k); this.g.add(w); this.piles.push(w); }
    table.ext = { click: () => {}, update: dt => this.update(dt) }; this.newShoe(); void this.betPhase();
  }

  // ---------------- 外观 ----------------
  private backTex() {
    const c = document.createElement('canvas'); c.width = 128; c.height = 184; const x = c.getContext('2d')!;
    x.fillStyle = '#1f5a3e'; x.fillRect(0, 0, 128, 184); x.strokeStyle = '#e8c86a'; x.lineWidth = 6; x.strokeRect(8, 8, 112, 168);
    x.fillStyle = '#e8c86a'; x.beginPath(); x.arc(64, 92, 26, 0, 7); x.fill(); x.fillStyle = '#1f5a3e'; x.beginPath(); x.arc(52, 82, 8, 0, 7); x.arc(76, 82, 8, 0, 7); x.fill();
    x.fillStyle = '#e8c86a'; x.beginPath(); x.arc(44, 66, 9, 0, 7); x.arc(84, 66, 9, 0, 7); x.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  private faceTex(c: Card) {
    const key = `${c.r}${c.s}`; if (this.tex.has(key)) return this.tex.get(key)!;
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 184; const x = cv.getContext('2d')!;
    const red = c.s % 2 === 1;
    x.fillStyle = '#fffdf6'; x.fillRect(0, 0, 128, 184); x.strokeStyle = '#ccc'; x.lineWidth = 3; x.strokeRect(3, 3, 122, 178);
    x.fillStyle = red ? '#d23a3a' : '#222'; x.textAlign = 'center';
    x.font = '900 34px system-ui'; x.fillText(RANK[c.r], 26, 40); x.font = '28px system-ui'; x.fillText(SUITS[c.s], 26, 70);
    x.save(); x.translate(128, 184); x.rotate(Math.PI); x.font = '900 34px system-ui'; x.fillText(RANK[c.r], 26, 40); x.font = '28px system-ui'; x.fillText(SUITS[c.s], 26, 70); x.restore();
    if (c.r >= 11) { x.font = '900 60px "Klee One",system-ui'; x.fillText(['J', 'Q', 'K'][c.r - 11], 64, 110); x.font = '700 15px system-ui'; x.fillText('半点', 64, 138); }
    else { x.font = '64px system-ui'; x.fillText(SUITS[c.s], 64, 116); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; this.tex.set(key, t); return t;
  }
  private makeCard(c: Card) {
    const g = new THREE.Group();
    const front = new THREE.MeshBasicMaterial({ map: this.faceTex(c), color: PAPER }), edge = new THREE.MeshBasicMaterial({ color: 0xa8957c });
    g.add(new THREE.Mesh(this.geo, [edge, edge, front, this.backMat, edge, edge]));
    g.position.copy(this.deckAt).setY(0.03); g.quaternion.setFromEuler(new THREE.Euler(0, 0, Math.PI));
    this.g.add(g); this.table.shade(g, CW, CH); return g;
  }

  // ---------------- 流程 ----------------
  private newShoe() { this.deck = shuffle(Array.from({ length: 52 }, (_, i) => ({ r: i % 13 + 1, s: Math.floor(i / 13) }))); this.seen = []; }
  private cards(k: number) { return this.p[k].h.map(x => x.c); }
  private shown(k: number) { return total(this.p[k].h.filter(x => !x.down || k === 0).map(x => x.c)); }
  /** 还在这手里的闲家 */
  private get live() { return this.p.map((_, i) => i).filter(i => i !== 1 && !this.p[i].sit && !this.p[i].done); }
  private async betPhase() {
    if (this.ended) return; this.hand++; this.betting = true;
    // 只在两手之间洗牌，不够一手用就重洗：打到一半洗牌会让桌上的牌再出现一次
    if (this.deck.length < this.n * 5 + 2) this.newShoe();
    for (const q of this.p) { for (const h of q.h) this.g.remove(h.obj); q.sit = q.chips <= 0; Object.assign(q, { h: [], bet: 0, stood: false, done: false, res: 0 }); }
    this.ps.forEach((_, k) => this.mood(k, 'idle')); this.render(); this.ui.say(`第 ${this.hand} / ${this.HANDS} 手：先下注`);
    for (let k = 2; k < this.n; k++) if (!this.p[k].sit) this.p[k].bet = Math.min(this.p[k].chips, 1 + Math.floor(Math.random() * 3));
    const me = this.p[0]; me.bet = await new Promise<number>(r => this.ui.buttons([1, 2, 3].filter(n => n <= me.chips).map(n => [`下 ${n}`, () => { this.ui.buttons([]); r(n); }] as [string, () => void]), 1)); if (this.ended) return; synthNoise(.05, .05, 5000, 2); this.p.forEach((q, k) => { if (!q.sit && k !== 1) this.table.act(k, 'play', this.stacks[k].position); }); this.betting = false; this.render(); await wait(420); if (this.ended) return; await this.deal();
  }
  private give(k: number, down: boolean) { this.table.act(k, 'draw', this.deckAt); const c = this.deck.pop()!; if (!down || k === 0) this.seen.push(c); this.p[k].h.push({ c, obj: this.makeCard(c), down }); synthTone(k ? 780 : 880, .04, 'square', .02); synthNoise(.05, .03, 3000, 1); this.render(); }
  private async deal() {
    for (let k = 0; k < this.n; k++) if (!this.p[k].sit) { this.give(k, true); await wait(220); if (this.ended) return; }
    const A = this.p.map((_, i) => i).filter(i => !this.p[i].sit); this.turn = pickOne(A); this.render(); this.ui.say(this.n === 2 ? `抛硬币……${this.turn === 0 ? '正面，你先' : `反面，${this.ps[1].name}先`}` : `从${this.turn === 0 ? '你' : this.ps[this.turn].name}开始`);
    synthTone(1320, .05, 'triangle', .04); synthTone(1660, .05, 'triangle', .04, undefined, .12); await wait(1100); void this.loop();
  }
  private async loop() {
    while (!this.ended) {
      const A = this.p.map((_, i) => i).filter(i => !this.p[i].sit && !this.p[i].done); for (const k of A) if (autoStand(this.cards(k))) this.p[k].stood = true;
      // 闲家全爆了，或者大家都停了：亮牌
      if (!this.live.length || A.every(k => this.p[k].stood)) { await wait(500); return void this.settle(); }
      while (this.p[this.turn].sit || this.p[this.turn].done || this.p[this.turn].stood) this.turn = (this.turn + 1) % this.n;
      const k = this.turn, hit = k === 0 ? await this.askMe() : await this.askHer(k); if (this.ended) return; const nm = k ? this.ps[k].name : '你';
      if (hit) { this.give(k, false); const h = this.cards(k), ty = handType(h); if (ty.bust) { this.ui.say(`${nm}爆了！（${total(h)}）`); { const h0 = this.p[k].h[0]; h0.down = false; if (!this.seen.includes(h0.c)) this.seen.push(h0.c); } this.mood(k, 'sad'); this.table.bump(1); synthTone(240, .25, 'square', .05, 120); this.render(); await wait(900); if (this.ended) return; if (k === 1) return void this.settle(); if (this.n === 2) return void this.settle(); this.pay(k, -1); this.p[k].done = true; this.render(); } else { if (autoStand(h)) { this.p[k].stood = true; this.ui.say(`${nm}：${k && ty.rank < 3 ? '停牌' : ty.name + '！自动停牌'}`); } else this.ui.say(`${nm}要了一张`); await wait(k ? 650 : 450); } }
      else { this.p[k].stood = true; this.table.act(k, 'stop', k ? this.table.at(k, .08, 0, .36) : V3(.1, 0, .2)); this.ui.say(`${nm}停牌了`); await wait(500); }
      this.turn = (this.turn + 1) % this.n;
    }
  }
  private askMe(): Promise<boolean> { this.render(); const b = this.p[1]; this.ui.say(`轮到你：现在 ${total(this.cards(0))} 点${b.stood ? `（${this.ps[1].name}已经停牌）` : ''}，要一张还是停牌？`); return new Promise(r => this.ui.buttons([['要牌', () => { this.ui.buttons([]); r(true); }], ['停牌', () => { this.ui.buttons([]); r(false); }]], total(this.cards(0)) < 7 ? 0 : 1)); }
  /** 对手只看得到别人明着的牌（第一张看不到），按这个决定要不要 */
  private async askHer(k: number) { this.render(); this.mood(k, 'think'); this.ui.say(`轮到${this.ps[k].name}……`); await wait(this.n > 2 ? 620 : 800); if (this.ended) return false; const foe = (k === 1 ? this.live : [1]).map(i => ({ shown: total(this.cards(i).slice(1)), stood: this.p[i].stood })); this.mood(k, 'idle'); return wantHit(this.cards(k), foe); }
  /** 闲家 k 和庄家结账：r > 0 闲家赢 */
  private pay(k: number, r: number) { const q = this.p[k], b = this.p[1], a = handType(this.cards(k)), z = handType(this.cards(1)), mult = r > 0 ? (z.bust ? 1 : a.mult) : a.bust ? 1 : z.mult, amt = r === 0 ? 0 : Math.min(q.bet * mult, r > 0 ? b.chips : q.chips); q.res = Math.sign(r) * amt; q.chips += q.res; b.chips -= q.res; b.res -= q.res; }
  private async settle() {
    if (this.ended) return; for (const q of this.p) for (const h of q.h) if (h.down) { h.down = false; if (!this.seen.includes(h.c)) this.seen.push(h.c); } const L = this.live; for (const k of L) { const r = compare(this.cards(k), this.cards(1)); this.pay(k, r); this.p[k].done = true; } this.turn = -1; this.render(); synthNoise(.1, .05, 3000, 1);
    const a = this.p[0], w = a.res; this.ps.forEach((_, k) => !this.p[k].sit && this.mood(k, this.p[k].res > 0 ? 'happy' : this.p[k].res < 0 ? 'sad' : 'think')); if (!w) synthTone(523, .15, 'triangle', .05); else if (w > 0) [659, 784, 988].forEach((f, i) => synthTone(f, .18, 'triangle', .06, undefined, i * .07)); else [392, 330].forEach((f, i) => synthTone(f, .2, 'triangle', .06, undefined, i * .1));
    this.ui.say(`你：${handType(this.cards(0)).name}　${this.ps[1].name}：${handType(this.cards(1)).name}　→ ${!w ? '平手，下注退回' : w > 0 ? `你赢 ${w} 个筹码` : `你输 ${-w} 个筹码`}`); await wait(this.n > 2 ? 2900 : 2100); if (this.ended) return;
    if (this.hand >= this.HANDS || a.chips <= 0 || this.p[1].chips <= 0) return this.finish(); void this.betPhase();
  }

  // ---------------- 画面 ----------------
  /** 下一张爆牌的概率：按还没见过的牌算（别人的暗牌也算没见过） */
  private bustOdds() { const t = total(this.cards(0)), pool = Array.from({ length: 52 }, (_, i) => ({ r: i % 13 + 1, s: Math.floor(i / 13) })).filter(c => !this.seen.some(x => x.r === c.r && x.s === c.s)), m = pool.length || 1; return { bust: pool.filter(c => t + val(c) > 10.5).length / m, exact: pool.filter(c => t + val(c) === 10.5).length / m, t }; }
  private render() {
    if (this.ended) return; const far = this.n > 2, T = this.table; this.p.forEach((q, k) => {
      // 扣着的那张自己拿在手里，明牌摊在面前；亮牌以后全放到桌上
      const up = q.h.filter(h => !h.down || k === 0 && (this.turn < 0 || q.done)), m = up.length; let i = 0; T.holding(k, q.h.length - m); for (const h of q.h) { const u = h.obj.userData; if (up.includes(h)) { const o = i - (m - 1) / 2; u.tp = k ? T.at(k, o * .062, .003 + i * .0016, .31) : V3(o * .078, .003 + i * .0016, far ? .2 : .06); u.tq = T.flat(true, 0); u.s = k ? .86 : 1; i++; } else { const r = k ? T.theirHand(k, 0, 1) : T.inHand(0, 1, { size: 1.1 }); u.tp = r.p; u.tq = r.q; u.s = k ? .82 : 1.14; } }
      // 下的注推到前面，剩下的筹码码在手边，十个一摞
      const chips = (g: THREE.Group, n: number, f: (i: number) => [number, number, number]) => { while (g.children.length > n) g.remove(g.children[g.children.length - 1]); while (g.children.length < n) { const i = g.children.length, c = new THREE.Mesh(this.chipG, this.chipM[(k + i) % 3]); c.rotation.y = i * 1.7; g.add(c); } g.children.forEach((c, i) => c.position.set(...f(i))); };
      const bet = k === 1 || q.done || this.turn < 0 ? 0 : q.bet; chips(this.stacks[k], bet, i => [0, .004 + i * .007, 0]); const left = Math.min(60, Math.max(0, q.chips - bet)), hi = left > 30 ? 10 : 5; /* 别人的筹码摞矮一点，别挡住后面的名牌 */ chips(this.piles[k], left, k ? i => { const c = Math.floor(i / hi); return [-(c % 2) * .044, .004 + (i % hi) * .007, -Math.floor(c / 2) * .044]; } : i => [(Math.floor(i / 10) % 3 - 1) * .046, .004 + (i % 10) * .007, -Math.floor(i / 30) * .046]);
      const pts = q.h.length && !this.betting ? (k === 0 || q.h.every(h => !h.down) ? `${total(q.h.map(h => h.c))}点` : q.h.length > 1 ? `${this.shown(k)}+?` : '') : '';
      this.ui.state(k, { icon: 'chip', big: String(q.chips), note: q.res ? `${q.res > 0 ? '+' : ''}${q.res}` : pts, col: q.res ? (q.res > 0 ? '#8fe08a' : '#ff7a6a') : undefined, on: !this.betting && this.turn === k && !q.stood && !q.done, out: q.sit });
    });
    const o = this.bustOdds(), me = this.p[0], act = !this.betting && this.turn >= 0 && !me.done && me.h.length > 0, b = Math.round(o.bust * 100), z = Math.round(o.exact * 100);
    this.ui.board(act ? `${o.t}|${b}|${z}` : null, (x, W, H) => { const F = '"Klee One","KaiTi",system-ui'; x.textBaseline = 'middle'; x.fillStyle = '#f2efe2'; x.textAlign = 'left'; x.font = `900 96px ${F}`; x.fillText(String(o.t), 26, H * .24); x.font = `900 34px ${F}`; const w = String(o.t).length * 52; x.fillText('点', 40 + w, H * .29); x.font = `900 34px ${F}`; x.fillText('再要会爆', 26, H * .54); x.textAlign = 'right'; x.fillStyle = b >= 60 ? '#ff8f7a' : b >= 30 ? '#ffe08a' : '#a5e8a0'; x.font = `900 62px ${F}`; x.fillText(`${b}%`, W - 22, H * .53); x.fillStyle = '#f2efe2'; x.globalAlpha = .25; x.fillRect(26, H * .68, W - 52, 9); x.globalAlpha = 1; x.fillStyle = b >= 60 ? '#ff8f7a' : b >= 30 ? '#ffe08a' : '#a5e8a0'; x.fillRect(26, H * .68, (W - 52) * b / 100, 9); x.fillStyle = '#cfd6c8'; x.textAlign = 'left'; x.font = `700 28px ${F}`; x.fillText(`正好十点半 ${z}%`, 26, H * .86); });
  }
  private update(dt: number) { const a = Math.min(1, dt * 9); for (const q of this.p) for (const h of q.h) { const o = h.obj; if (!o.userData.tp) continue; o.position.lerp(o.userData.tp, a); o.quaternion.slerp(o.userData.tq, a); o.scale.setScalar(o.scale.x + (o.userData.s - o.scale.x) * a); } }
  private rules() { return `<div style="font:900 22px 'Klee One',system-ui;margin-bottom:6px">黑白10点半</div>A 算 1，2–10 按点数，J / Q / K 算半点。先下注，再一张张要牌，越接近 10.5 越好，超过就爆。<br>${this.n > 2 ? `${this.ps[1].name}当<b>庄</b>，其他人都只和庄家比。大家<b>轮流</b>` : '每手先<b>抛硬币</b>决定谁先，然后两人<b>轮流</b>'}，一次只能做一个动作：要一张，或者停牌。<b>停牌后就不能再要了</b>。${this.n > 2 ? '自己爆了马上输掉下注；庄家爆了，没爆的人都赢。' : '谁爆了这手直接输。'}都停牌后亮牌，点数大的赢，一样大算平手退回下注。<br>每人的第一张都扣着：自己的自己看得到，别人的最后才翻。<br>特殊牌型：<b>天王</b>（5 张正好 10.5，×5）&gt; <b>人五小</b>（5 张全是 J/Q/K，×4）&gt; <b>五小</b>（5 张没爆，×3）&gt; <b>十点半</b>（×2）。<br>右边的小黑板上一直写着下一张爆牌的概率。一场 ${this.HANDS} 手，各 20 个筹码，最后筹码最多的人赢。`; }
  private finish(quit = false) {
    if (this.ended) return; this.ended = true; this.ui.buttons([]); const me = this.p[0].chips, others = Math.max(...this.p.slice(1).map(q => q.chips));
    // 赢来的筹码进熊猫币钱包（室外坐地铁、抓娃娃用）
    if (!quit && me > 20) { const o = outdoor(); o.wallet += EARN.chips(me); saveOutdoor(); }
    const r = this.p.map((_, i) => i).sort((a, b) => this.p[b].chips - this.p[a].chips || a - b), won = !quit && me > others; this.ps.forEach((_, k) => this.mood(k, this.p[k].chips >= Math.max(me, others) ? 'happy' : 'sad'));
    this.ui.result(quit ? '先到这里' : won ? '你赢了！' : me === others ? '平手' : `${this.ps[r[0]].name}赢了`, k => `${CHIP(22)}<b style="font-size:20px">${this.p[k].chips}</b>`, r); setTimeout(() => { if (this.gone) return; this.dispose(); this.onEnd(won, me, others, quit); }, quit ? 1200 : 2800);
  }
  dispose() { this.ended = this.gone = true; this.table.ext = null; this.table.letterProps(true); this.table.root.remove(this.g); this.ui.dispose(); }
}
const pickOne = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
