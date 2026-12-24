// ============================================================
// 黑白10点半 —— 21 点的翻版（玩法来自 B 站 UP 九晴九晴九 的视频），小室当庄
//
//   · 一副 52 张：A = 1，2–10 按点数，J / Q / K 算半点
//   · 先下注（1 / 2 / 3 个筹码），然后一张张「要牌」，凑得越接近 10.5 越好，超过 10.5 就爆了
//   · 每手先抛硬币决定谁先，然后两人轮流，一次只能做一个动作：要一张，或者停牌；停牌以后就不能再要
//   · 谁爆了这手直接输；两人都停牌后亮牌，点数大的赢，一样大算平手退回下注
//   · 两人各有一张扣着的牌：你的你自己看得到，小室的到最后才翻；小室也看不到你那张
//   · 特殊牌型（从大到小）：天王（5 张正好 10.5，×5）> 人五小（5 张全是 J/Q/K，×4）> 五小（5 张没爆，×3）> 十点半（×2）
//   · 画面上一直显示「下一张爆牌的概率」（按还没见过的牌算）
//   · 一场 8 手，各自 20 个筹码，最后谁筹码多谁赢（有人输光就提前结束）
// ============================================================
import { outdoor, saveOutdoor } from './outdoor/state';
import * as THREE from 'three';
import { synthTone, synthNoise } from '../../core/audio';
import { ensureStyles } from './stream';
import type { CardTable } from './cardTable';

interface Card { r: number; s: number; }       // r: 1–13，s: 0–3
const SUITS = ['♠', '♥', '♣', '♦'];
const RANK = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const val = (c: Card) => (c.r >= 11 ? 0.5 : c.r);
const total = (h: Card[]) => h.reduce((s, c) => s + val(c), 0);
const CW = 0.08, CH = 0.115;
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const wait = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
const div = (p: HTMLElement, s: string, h = '') => { const d = document.createElement('div'); d.style.cssText = s; d.innerHTML = h; p.appendChild(d); return d; };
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

export class TenHalfGame {
  private g = new THREE.Group();
  private ui: HTMLDivElement; private help: HTMLDivElement; private panel: HTMLDivElement; private odds: HTMLDivElement; private chipsEl: HTMLDivElement;
  private deck: Card[] = []; private seen: Card[] = [];
  private me: { c: Card; obj: THREE.Group }[] = []; private her: { c: Card; obj: THREE.Group; down: boolean }[] = [];
  private chips = [20, 20]; private bet = 1; private hand = 0; private readonly HANDS = 8;
  private tex = new Map<string, THREE.Texture>(); private backMat: THREE.Material; private geo = new THREE.BoxGeometry(CW, 0.0015, CH);
  private phase: 'bet' | 'play' | 'dealer' | 'over' = 'bet';
  private ended = false;

  constructor(private host: HTMLElement, private table: CardTable, private onEnd: (won: boolean, me: number, her: number) => void, private mood?: (who: 0 | 1, m: 'idle' | 'happy' | 'sad' | 'think') => void) {
    // 神社抽到大吉：这一局多 1 个筹码
    { const o = outdoor(); if (o.omikujiBonus) { this.chips[0] += 1; o.omikujiBonus = false; saveOutdoor(); } }
    ensureStyles();
    table.letterProps(false);
    table.root.add(this.g);
    this.backMat = new THREE.MeshBasicMaterial({ map: this.backTex(), color: 0xcfcfcf });
    this.ui = div(host, 'position:absolute;inset:0;z-index:40;pointer-events:none;font-family:system-ui,sans-serif;user-select:none');
    this.help = div(this.ui, 'position:absolute;left:50%;top:14px;transform:translateX(-50%);background:rgba(251,247,239,.93);color:#4a3b33;padding:7px 16px;border-radius:12px;font:15px/1.5 "Klee One","KaiTi",serif;box-shadow:0 4px 14px rgba(0,0,0,.35);white-space:nowrap');
    this.panel = div(this.ui, 'position:absolute;left:50%;bottom:5%;transform:translateX(-50%);display:flex;gap:12px;pointer-events:auto');
    this.odds = div(this.ui, 'position:absolute;right:4%;top:38%;background:rgba(20,14,30,.72);color:#fff;padding:10px 14px;border-radius:14px;font:14px/1.6 system-ui;min-width:150px;box-shadow:0 6px 20px rgba(0,0,0,.4)');
    this.chipsEl = div(this.ui, 'position:absolute;left:16px;bottom:16px;background:rgba(0,0,0,.45);color:#fff;padding:8px 12px;border-radius:12px;font:700 14px/1.6 system-ui');
    const ex = div(this.ui, 'position:absolute;right:16px;top:12px;width:36px;height:36px;border-radius:50%;background:rgba(0,0,0,.35);display:grid;place-items:center;cursor:pointer;pointer-events:auto',
      '<svg viewBox="0 0 20 20" width="16" height="16"><path d="M4 4l12 12M16 4L4 16" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/></svg>');
    ex.addEventListener('click', () => this.finish());
    const rules = div(this.ui, 'position:absolute;left:16px;top:12px;padding:6px 14px;border-radius:999px;background:rgba(0,0,0,.4);color:#fff;font:700 14px system-ui;cursor:pointer;pointer-events:auto', '规则');
    rules.addEventListener('click', () => this.showRules());
    // 牌堆
    for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(this.geo, this.backMat); m.position.set(0.4, 0.002 + i * 0.002, -0.02); m.rotation.set(0, 0.1, Math.PI); this.g.add(m); }
    table.ext = { click: () => {}, update: dt => this.update(dt) };
    this.newShoe();
    this.betPhase();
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
    const front = new THREE.MeshBasicMaterial({ map: this.faceTex(c), color: 0xe6e6e6 }), edge = new THREE.MeshBasicMaterial({ color: 0xeeeeee });
    g.add(new THREE.Mesh(this.geo, [edge, edge, front, this.backMat, edge, edge]));
    g.position.set(0.4, 0.03, -0.02); g.quaternion.setFromEuler(new THREE.Euler(0, 0, Math.PI));
    this.g.add(g); return g;
  }

  // ---------------- 流程 ----------------
  private newShoe() { this.deck = shuffle(Array.from({ length: 52 }, (_, i) => ({ r: i % 13 + 1, s: Math.floor(i / 13) }))); this.seen = []; }
  /** 只在两手之间洗牌（一手最多 10 张，剩不到 12 张就重洗）：以前一手打到一半洗牌，桌上的牌会再出现一次、爆牌概率也跟着算错 */
  private take(): Card { return this.deck.pop()!; }
  private betPhase() {
    if (this.ended) return;
    this.hand++;
    if (this.deck.length < 12) { this.newShoe(); }
    for (const h of [...this.me, ...this.her]) this.g.remove(h.obj);
    this.me = []; this.her = [];
    this.phase = 'bet'; this.mood?.(1, 'idle');
    this.setHelp(`第 ${this.hand} / ${this.HANDS} 手：先下注`);
    this.buttons([[1, '下 1'], [2, '下 2'], [3, '下 3']].filter(([n]) => (n as number) <= this.chips[0]).map(([n, l]) => [l as string, () => { this.bet = n as number; this.deal(); }]));
    this.render();
  }
  private hitMe() { const c = this.take(); this.seen.push(c); this.me.push({ c, obj: this.makeCard(c) }); synthTone(880, 0.04, 'square', 0.02); synthNoise(0.05, 0.03, 3000, 1); this.render(); }
  /** 抛硬币决定谁先，之后两人轮流：每轮只能做一个动作（要一张，或者停牌）。停牌以后就不能再要了；谁爆了这手直接输 */
  private stood = [false, false];
  private turn: 0 | 1 = 0;
  private async deal() {
    this.phase = 'play'; this.buttons([]); this.stood = [false, false];
    // 各发一张：你的那张你自己看得到；小室的那张扣着，到最后才翻
    this.hitMe(); await wait(300);
    const hc = this.take(); this.her.push({ c: hc, obj: this.makeCard(hc), down: true }); synthTone(880, 0.04, 'square', 0.02);
    this.render(); await wait(300);
    this.turn = Math.random() < 0.5 ? 0 : 1;
    this.setHelp(`抛硬币……${this.turn === 0 ? '正面，你先' : '反面，小室先'}`);
    synthTone(1320, 0.05, 'triangle', 0.04); synthTone(1660, 0.05, 'triangle', 0.04, undefined, 0.12);
    await wait(1100);
    this.nextTurn();
  }
  /** 拿满 5 张或正好十点半就自动停牌 */
  private autoStand(h: Card[]) { const t = handType(h); return h.length >= 5 || t.rank >= 2; }
  private nextTurn() {
    if (this.ended) return;
    const mh = this.me.map(x => x.c), hh = this.her.map(x => x.c);
    if (handType(mh).bust || handType(hh).bust) { this.settle(); return; }
    if (this.autoStand(mh)) this.stood[0] = true;
    if (this.autoStand(hh)) this.stood[1] = true;
    if (this.stood[0] && this.stood[1]) { setTimeout(() => this.settle(), 500); return; }
    // 轮到的人已经停牌了，就跳过
    if (this.stood[this.turn]) this.turn = (1 - this.turn) as 0 | 1;
    if (this.turn === 0) this.playerTurn(); else this.dealerTurn();
  }
  private playerTurn() {
    this.phase = 'play'; this.render();
    const t = total(this.me.map(x => x.c));
    const herNote = this.stood[1] ? '（小室已经停牌）' : '';
    this.setHelp(`轮到你：现在 ${t} 点${herNote}，要一张还是停牌？`);
    this.buttons([
      ['要牌', () => { this.buttons([]); this.hitMe(); const h = this.me.map(x => x.c); const ty = handType(h);
        if (ty.bust) { this.setHelp(`爆了！(${total(h)})`); this.mood?.(1, 'happy'); setTimeout(() => this.settle(), 900); return; }
        if (this.autoStand(h)) { this.stood[0] = true; this.setHelp(`${ty.name}！自动停牌`); }
        this.turn = 1; setTimeout(() => this.nextTurn(), 650); }],
      ['停牌', () => { this.buttons([]); this.stood[0] = true; this.setHelp('你停牌了'); this.turn = 1; setTimeout(() => this.nextTurn(), 500); }],
    ]);
  }
  /** 小室只看得到你明着的牌（你的第一张她看不到），按这个决定要不要 */
  private async dealerTurn() {
    this.phase = 'dealer'; this.buttons([]); this.render(); this.mood?.(1, 'think');
    this.setHelp(`轮到小室……${this.stood[0] ? '（你已经停牌）' : ''}`);
    await wait(750); if (this.ended) return;
    const hh = this.her.map(x => x.c), t = total(hh);
    const myShown = total(this.me.slice(1).map(x => x.c));
    let hit = t < 8;
    // 你停牌了、而且光你明着的牌就比她大：她只能硬着头皮再要
    if (!hit && this.stood[0] && myShown > t && t < 10.5) hit = true;
    // 你还没停，她也差得多：多半会冒险
    if (!hit && !this.stood[0] && t < 8.5 && Math.random() < 0.35) hit = true;
    if (hit) {
      const c = this.take(); this.seen.push(c); this.her.push({ c, obj: this.makeCard(c), down: false }); synthTone(780, 0.04, 'square', 0.02);
      this.render(); this.setHelp('小室要了一张');
      const h2 = this.her.map(x => x.c);
      if (handType(h2).bust) { await wait(600); this.settle(); return; }
      if (this.autoStand(h2)) this.stood[1] = true;
    } else {
      this.stood[1] = true; this.setHelp('小室停牌了');
    }
    await wait(700);
    this.turn = 0; this.nextTurn();
  }
  /** >0 豆沙赢，<0 小室赢，0 平手（退回下注）。谁爆了谁输（一爆这手就结束，不会两人都爆） */
  private compare(a: ReturnType<typeof handType>, b: ReturnType<typeof handType>, ah: Card[], bh: Card[]) {
    if (a.bust) return -1; if (b.bust) return 1;
    if (a.rank !== b.rank) return a.rank - b.rank;
    if (a.rank === 1) return Math.sign(total(ah) - total(bh));
    return 0;
  }
  private async settle() {
    const mh = this.me.map(x => x.c), hh = this.her.map(x => x.c);
    if (this.her[0]?.down) { this.her[0].down = false; this.seen.push(this.her[0].c); }
    const a = handType(mh), b = handType(hh);
    const r = this.compare(a, b, mh, hh);
    const mult = r > 0 ? (b.bust ? 1 : a.mult) : (a.bust ? 1 : b.mult);
    const amt = r === 0 ? 0 : Math.min(this.bet * mult, r > 0 ? this.chips[1] : this.chips[0]);
    if (r === 0) { this.mood?.(1, 'think'); synthTone(523, 0.15, 'triangle', 0.05); }
    else if (r > 0) { this.chips[0] += amt; this.chips[1] -= amt; this.mood?.(1, 'sad'); [659, 784, 988].forEach((f, i) => synthTone(f, 0.18, 'triangle', 0.06, undefined, i * 0.07)); }
    else { this.chips[0] -= amt; this.chips[1] += amt; this.mood?.(1, 'happy'); [392, 330].forEach((f, i) => synthTone(f, 0.2, 'triangle', 0.06, undefined, i * 0.1)); }
    this.render();
    this.setHelp(`你：${a.name}　小室：${b.name}　→ ${r === 0 ? '平手，下注退回' : r > 0 ? `你赢 ${amt} 个筹码` : `小室赢 ${amt} 个筹码`}`);
    await wait(2000);
    if (this.hand >= this.HANDS || this.chips[0] <= 0 || this.chips[1] <= 0) { this.finish(); return; }
    this.betPhase();
  }

  // ---------------- 画面 ----------------
  private setHelp(t: string) { this.help.textContent = t; }
  private buttons(list: [string, () => void][]) {
    this.panel.innerHTML = '';
    for (const [l, fn] of list) { const b = div(this.panel, 'padding:11px 28px;border-radius:999px;background:#fffaf0;color:#4a3b33;font:800 18px "Klee One",system-ui;cursor:pointer;box-shadow:0 5px 0 #c9b8a6,0 10px 24px rgba(0,0,0,.35)', l); b.addEventListener('click', () => { synthTone(1100, 0.04, 'triangle', 0.03); fn(); }); }
  }
  /** 下一张爆牌的概率：按还没见过的牌算（小室的暗牌也算没见过） */
  private bustOdds() {
    const t = total(this.me.map(x => x.c));
    const unseen = Array.from({ length: 52 }, (_, i) => ({ r: i % 13 + 1, s: Math.floor(i / 13) })).filter(c => !this.seen.some(x => x.r === c.r && x.s === c.s));
    const pool = unseen.length ? unseen : [];
    const bust = pool.filter(c => t + val(c) > 10.5).length, exact = pool.filter(c => t + val(c) === 10.5).length;
    return { bust: pool.length ? bust / pool.length : 0, exact: pool.length ? exact / pool.length : 0, t };
  }
  private render() {
    const n = this.me.length, m = this.her.length;
    this.me.forEach((h, i) => { h.obj.userData.tp = V3((i - (n - 1) / 2) * 0.09, 0.003 + i * 0.001, 0.2); h.obj.userData.tq = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0)); });
    this.her.forEach((h, i) => { h.obj.userData.tp = V3((i - (m - 1) / 2) * 0.09, 0.003 + i * 0.001, -0.17); h.obj.userData.tq = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, h.down ? Math.PI : 0)); });
    this.chipsEl.innerHTML = `筹码　豆沙 <b style="color:#ffd25a">${this.chips[0]}</b> · 小室 <b style="color:#ffd25a">${this.chips[1]}</b><br><span style="opacity:.7">第 ${this.hand} / ${this.HANDS} 手${this.phase !== 'bet' ? ` · 下注 ${this.bet}` : ''}</span>`;
    const o = this.bustOdds();
    const herShown = this.her.filter(h => !h.down).map(h => h.c);
    const col = o.bust >= 0.6 ? '#ff6b6b' : o.bust >= 0.3 ? '#ffd25a' : '#7fe0a0';
    this.odds.innerHTML = `<div style="opacity:.7;font-size:12px">你的点数</div><div style="font:900 26px system-ui">${this.me.length ? o.t : '—'}</div>`
      + (this.phase !== 'bet' && this.phase !== 'over' && !this.stood[0] && this.me.length ? `<div style="margin-top:6px;opacity:.7;font-size:12px">下一张爆牌概率</div><div style="font:900 24px system-ui;color:${col}">${Math.round(o.bust * 100)}%</div><div style="font-size:12px;opacity:.85">正好十点半 ${Math.round(o.exact * 100)}%</div>` : '')
      + `<div style="margin-top:6px;opacity:.7;font-size:12px">小室${this.her.some(h => h.down) ? '（一张暗牌）' : ''}</div><div style="font:800 16px system-ui">${herShown.length ? total(herShown) + ' 点' : '?'}</div>`;
  }
  private update(dt: number) {
    const a = Math.min(1, dt * 9);
    for (const h of [...this.me, ...this.her]) { const o = h.obj; if (!o.userData.tp) continue; o.position.lerp(o.userData.tp, a); o.quaternion.slerp(o.userData.tq, a); o.scale.setScalar(1.2); }
  }
  private showRules() {
    const ov = div(this.ui, 'position:absolute;inset:0;background:rgba(10,5,0,.7);display:grid;place-items:center;pointer-events:auto;z-index:10;animation:vfade .25s');
    const box = div(ov, 'background:#fbf7ef;color:#4a3b33;border-radius:18px;padding:18px 22px;max-width:min(92vw,520px);font:14px/1.7 "Klee One",system-ui;animation:cpop .3s');
    box.innerHTML = `<div style="font:900 22px 'Klee One',system-ui;text-align:center;margin-bottom:6px">黑白10点半</div>
      A 算 1，2–10 按点数，J / Q / K 算半点。先下注，再一张张要牌，越接近 10.5 越好，超过就爆。<br>
      每手先<b>抛硬币</b>决定谁先，然后两人<b>轮流</b>，一次只能做一个动作：要一张，或者停牌。<b>停牌后就不能再要了</b>。谁爆了这手直接输；两人都停牌后亮牌，点数大的赢，一样大算平手退回下注。<br>两人的第一张都扣着：你的你自己看得到，小室看不到；小室的那张最后才翻。<br>
      特殊牌型：<b>天王</b>（5 张正好 10.5，×5）&gt; <b>人五小</b>（5 张全是 J/Q/K，×4）&gt; <b>五小</b>（5 张没爆，×3）&gt; <b>十点半</b>（×2）。<br>
      右边一直显示下一张爆牌的概率。一场 8 手，各 20 个筹码，最后筹码多的人赢。
      <div style="text-align:center;margin-top:10px"><span style="padding:6px 22px;border-radius:999px;background:#4a3b33;color:#fff;cursor:pointer" id="trb">知道了</span></div>`;
    box.querySelector('#trb')!.addEventListener('click', () => ov.remove());
  }
  private finish() {
    // 赢来的筹码进熊猫币钱包（室外坐地铁、抓娃娃用）
    if (!this.ended) { const won = Math.max(0, this.chips[0] - 20); if (won > 0) { const o = outdoor(); o.wallet += won; saveOutdoor(); } }
    if (this.ended) return;
    this.ended = true; this.buttons([]);
    const won = this.chips[0] > this.chips[1];
    this.mood?.(1, won ? 'sad' : 'happy');
    const res = div(this.ui, 'position:absolute;inset:0;display:grid;place-items:center;background:rgba(20,14,30,.5);pointer-events:auto;animation:vfade .4s;z-index:20');
    div(res, 'color:#fff4e0;font:900 38px "Klee One",system-ui;text-shadow:0 4px 0 #1f5a3e,0 8px 20px #000;animation:cpop .5s;text-align:center', (won ? '你赢了！' : this.chips[0] === this.chips[1] ? '平手' : '小室赢了') + `<div style="font:700 18px system-ui;margin-top:8px">筹码 ${this.chips[0]} : ${this.chips[1]}</div>`);
    setTimeout(() => { this.dispose(); this.onEnd(won, this.chips[0], this.chips[1]); }, 2400);
  }
  dispose() { this.ended = true; this.table.ext = null; this.table.letterProps(true); this.table.root.remove(this.g); this.ui.remove(); }
}
