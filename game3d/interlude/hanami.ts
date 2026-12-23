// ============================================================
// 熊猫小路 —— 和小室抢 7 样东西的「好感」（花见小路那种两人卡牌）
//
// 7 样东西：橘子 2、猫 2、耳机 2、闹钟 3、麦克风 3、王冠 4、熊猫 5（数字 = 那样东西的牌有几张，也是它值几分）
// 每局：牌堆 21 张，先拿掉 1 张不用，每人 6 张。轮流：摸 1 张，然后用掉一个还没用过的行动（每人 4 个，每局各用一次）：
//   ① 密约：1 张牌扣着，局末才放到对应的东西上
//   ② 取舍：2 张牌扣着扔掉，这局不算
//   ③ 赠予：亮出 3 张，对方挑 1 张放到她那边，剩下 2 张放到你这边
//   ④ 竞争：亮出 4 张分成两组，对方挑 1 组，另一组归你
// 两人 4 个行动都用完后，每样东西看谁那边的牌多，标记就移到谁那边（一样多就不动，标记跨局保留）。
// 有人拿到 11 分或 4 样东西就赢；都没到就再来一局。
// ============================================================
import * as THREE from 'three';
import { synthTone, synthNoise } from '../../core/audio';
import { iconURL, IconKind } from './icons';
import { ensureStyles } from './stream';
import type { CardTable } from './cardTable';

interface Item { name: string; val: number; icon: IconKind; color: string; }
const ITEMS: Item[] = [
  { name: '橘子', val: 2, icon: 'orange', color: '#ff9a2e' },
  { name: '猫', val: 2, icon: 'cat', color: '#e8793a' },
  { name: '耳机', val: 2, icon: 'phones', color: '#ff8fb0' },
  { name: '闹钟', val: 3, icon: 'alarm', color: '#6fa6ee' },
  { name: '麦克风', val: 3, icon: 'mic', color: '#a35cff' },
  { name: '王冠', val: 4, icon: 'crown', color: '#e8b830' },
  { name: '熊猫', val: 5, icon: 'panda', color: '#3a3a44' },
];
const ACTIONS = [
  { name: '密约', n: 1, text: '1 张扣着，局末才放上去' },
  { name: '取舍', n: 2, text: '2 张扣着扔掉' },
  { name: '赠予', n: 3, text: '亮 3 张，小室挑 1 张，剩下 2 张归你' },
  { name: '竞争', n: 4, text: '亮 4 张分两组，小室挑 1 组，另一组归你' },
];
const CW = 0.075, CH = 0.11;
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const wait = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
const div = (p: HTMLElement, s: string, h = '') => { const d = document.createElement('div'); d.style.cssText = s; d.innerHTML = h; p.appendChild(d); return d; };
const itemX = (i: number) => (i - 3) * 0.115;
function shuffle<T>(a: T[]) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

interface CardObj { v: number; obj: THREE.Group; }
interface Side { hand: CardObj[]; placed: CardObj[][]; secret: CardObj | null; discard: CardObj[]; used: boolean[]; }

export class HanamiGame {
  private g = new THREE.Group();
  private ui: HTMLDivElement; private help: HTMLDivElement; private tip: HTMLDivElement; private confirmBtn: HTMLDivElement; private scoreEl: HTMLDivElement;
  private tex = new Map<number, THREE.Texture>(); private backMat!: THREE.Material;
  private geo = new THREE.BoxGeometry(CW, 0.0015, CH);
  private deck: number[] = [];
  private me!: Side; private her!: Side;
  private markers: number[] = [0, 0, 0, 0, 0, 0, 0];   // 1 = 豆沙这边，-1 = 小室那边，0 = 中间
  private markerObjs: THREE.Group[] = []; private actionObjs: THREE.Group[] = [];
  private turn: 0 | 1 = 0; private first: 0 | 1 = 0; private round = 0;
  private mode: { act: number; picked: CardObj[] } | null = null;
  private resolveOffer: ((i: number) => void) | null = null; private offerObjs: CardObj[][] = [];
  private hover: THREE.Object3D | null = null;
  private ended = false; private busy = false;

  constructor(private host: HTMLElement, private table: CardTable, private onEnd: (won: boolean, me: number, her: number) => void, private mood?: (who: 0 | 1, m: 'idle' | 'happy' | 'sad' | 'think') => void) {
    ensureStyles();
    table.letterProps(false); table.plush.position.set(0.48, 0.062, -0.38);
    table.root.add(this.g);
    this.backMat = new THREE.MeshBasicMaterial({ map: this.backTex(), color: 0xcfcfcf });
    this.ui = div(host, 'position:absolute;inset:0;z-index:40;pointer-events:none;font-family:system-ui,sans-serif;user-select:none');
    this.help = div(this.ui, 'position:absolute;left:50%;top:14px;transform:translateX(-50%);background:rgba(251,247,239,.93);color:#4a3b33;padding:7px 16px;border-radius:12px;font:15px/1.5 "Klee One","KaiTi",serif;box-shadow:0 4px 14px rgba(0,0,0,.35);white-space:nowrap');
    this.tip = div(this.ui, 'position:absolute;left:50%;bottom:6%;transform:translateX(-50%);background:#fbf7ef;color:#4a3b33;padding:7px 14px;border-radius:12px;font:14px/1.5 "Klee One","KaiTi",serif;box-shadow:0 6px 20px rgba(0,0,0,.35);display:none');
    this.confirmBtn = div(this.ui, 'position:absolute;right:6%;bottom:16%;padding:10px 26px;border-radius:999px;background:#ff5a7a;color:#fff;font:800 17px "Klee One",system-ui;cursor:pointer;pointer-events:auto;box-shadow:0 6px 0 #c23a5a;display:none', '确定');
    this.confirmBtn.addEventListener('click', () => this.confirm());
    this.scoreEl = div(this.ui, 'position:absolute;left:16px;bottom:16px;background:rgba(0,0,0,.45);color:#fff;padding:8px 12px;border-radius:12px;font:700 14px/1.6 system-ui');
    const ex = div(this.ui, 'position:absolute;right:16px;top:12px;width:36px;height:36px;border-radius:50%;background:rgba(0,0,0,.35);display:grid;place-items:center;cursor:pointer;pointer-events:auto',
      '<svg viewBox="0 0 20 20" width="16" height="16"><path d="M4 4l12 12M16 4L4 16" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/></svg>');
    ex.addEventListener('click', () => this.finish(false));
    const rules = div(this.ui, 'position:absolute;left:16px;top:12px;padding:6px 14px;border-radius:999px;background:rgba(0,0,0,.4);color:#fff;font:700 14px system-ui;cursor:pointer;pointer-events:auto', '规则');
    rules.addEventListener('click', () => this.showRules());
    this.buildBoard();
    table.ext = { click: (ray, b) => this.click(ray, b), update: (dt, ray) => this.update(dt, ray) };
    this.newRound();
  }

  // ---------------- 外观 ----------------
  private backTex() {
    const c = document.createElement('canvas'); c.width = 128; c.height = 188; const x = c.getContext('2d')!;
    x.fillStyle = '#7a3a4a'; x.fillRect(0, 0, 128, 188); x.strokeStyle = '#f3d9a8'; x.lineWidth = 6; x.strokeRect(8, 8, 112, 172);
    x.fillStyle = '#f3d9a8'; x.beginPath(); x.moveTo(64, 120); x.bezierCurveTo(30, 96, 40, 70, 64, 84); x.bezierCurveTo(88, 70, 98, 96, 64, 120); x.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  private cardTex(v: number) {
    if (this.tex.has(v)) return this.tex.get(v)!;
    const it = ITEMS[v];
    const c = document.createElement('canvas'); c.width = 128; c.height = 188; const x = c.getContext('2d')!;
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const paint = (img?: HTMLImageElement) => {
      x.fillStyle = it.color; x.fillRect(0, 0, 128, 188); x.fillStyle = '#fffaf0'; x.beginPath(); x.roundRect(8, 8, 112, 172, 10); x.fill();
      if (img) x.drawImage(img, 22, 34, 84, 84);
      x.fillStyle = it.color; x.font = '900 26px "Klee One",system-ui'; x.textAlign = 'center'; x.fillText(it.name, 64, 150);
      x.beginPath(); x.arc(24, 24, 15, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = '900 20px system-ui'; x.textBaseline = 'middle'; x.fillText(String(it.val), 24, 25); x.textBaseline = 'alphabetic';
      t.needsUpdate = true;
    };
    paint(); const img = new Image(); img.onload = () => paint(img); img.src = iconURL(it.icon, 'none');
    this.tex.set(v, t); return t;
  }
  private makeCard(v: number): THREE.Group {
    const g = new THREE.Group();
    const front = new THREE.MeshBasicMaterial({ map: this.cardTex(v), color: 0xdedede }), edge = new THREE.MeshBasicMaterial({ color: 0xe0d6c4 });
    const m = new THREE.Mesh(this.geo, [edge, edge, front, this.backMat, edge, edge]); m.name = 'card'; (m as any).v = v;
    g.add(m); g.position.set(-0.42, 0.03, 0); this.g.add(g); return g;
  }
  private buildBoard() {
    for (let i = 0; i < 7; i++) {
      // 东西本身：立着的小牌 + 好感标记
      const it = ITEMS[i];
      const stand = new THREE.Mesh(new THREE.PlaneGeometry(0.085, 0.085), new THREE.MeshBasicMaterial({ map: this.cardTex(i), transparent: true, color: 0xeeeeee, side: THREE.DoubleSide }));
      stand.position.set(itemX(i), 0.05, 0); stand.rotation.x = -0.6; (stand as any).item = i; this.g.add(stand);
      const mk = new THREE.Group();
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.008, 20), new THREE.MeshLambertMaterial({ color: new THREE.Color(it.color), emissive: 0x221111 })); mk.add(disc);
      mk.position.set(itemX(i), 0.004, 0.0); this.g.add(mk); this.markerObjs.push(mk);
    }
    // 四个行动标记（豆沙这边左前）
    for (let a = 0; a < 4; a++) {
      const grp = new THREE.Group();
      const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d')!;
      x.fillStyle = '#fbf3e4'; x.beginPath(); x.arc(64, 64, 60, 0, 7); x.fill(); x.strokeStyle = '#7a3a4a'; x.lineWidth = 8; x.stroke();
      x.fillStyle = '#7a3a4a'; x.font = '900 40px "Klee One",system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ACTIONS[a].name, 64, 60);
      x.font = '700 18px system-ui'; x.fillText('×' + ACTIONS[a].n, 64, 96);
      const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.01, 28), [new THREE.MeshLambertMaterial({ color: 0x7a3a4a }), new THREE.MeshBasicMaterial({ map: tx, color: 0xcccccc }), new THREE.MeshLambertMaterial({ color: 0x555555 })]);
      disc.name = 'act'; (disc as any).act = a; grp.add(disc);
      grp.position.set(-0.43 + a * 0.08, 0.006, 0.3); this.g.add(grp); this.actionObjs.push(grp);
    }
  }
  private blank(): Side { return { hand: [], placed: [[], [], [], [], [], [], []], secret: null, discard: [], used: [false, false, false, false] }; }

  // ---------------- 布局 ----------------
  private layout() {
    const set = (c: CardObj, p: THREE.Vector3, rx: number, faceDown = false, s = 1) => { c.obj.userData.tp = p; c.obj.userData.tq = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, faceDown ? Math.PI : 0)); c.obj.userData.ts = s; };
    const n = this.me.hand.length;
    this.me.hand.forEach((c, i) => { const off = i - (n - 1) / 2, sel = this.mode?.picked.includes(c); set(c, V3(off * Math.min(0.07, 0.56 / Math.max(1, n)), 0.09 + (sel ? 0.03 : 0) - Math.abs(off) * 0.004, 0.45 - (sel ? 0.02 : 0)), 1.0, false, 0.95); });
    this.her.hand.forEach((c, i) => set(c, V3((i - (this.her.hand.length - 1) / 2) * 0.05, 0.004 + i * 0.001, -0.37), 0, true, 0.9));
    for (const [side, sz] of [[this.me, 1], [this.her, -1]] as const) {
      side.placed.forEach((stack, i) => stack.forEach((c, k) => set(c, V3(itemX(i), 0.002 + k * 0.002, sz * (0.11 + k * 0.022)), 0, false, 0.9)));
      if (side.secret) set(side.secret, V3(sz > 0 ? -0.44 : 0.44, 0.003, sz * 0.15), 0, true, 0.9);
      side.discard.forEach((c, k) => set(c, V3(sz > 0 ? -0.36 + k * 0.02 : 0.36 - k * 0.02, 0.003 + k * 0.002, sz * 0.17), 0, true, 0.9));
    }
    this.deckLayout();
    this.markers.forEach((m, i) => { this.markerObjs[i].userData.tp = V3(itemX(i), 0.004, m * 0.055); });
    this.actionObjs.forEach((o, a) => { o.userData.used = this.me.used[a]; });
    this.scoreEl.innerHTML = `豆沙 ${this.score(1)} 分 · ${this.markers.filter(m => m === 1).length} 样<br>小室 ${this.score(-1)} 分 · ${this.markers.filter(m => m === -1).length} 样<br><span style="opacity:.7">第 ${this.round} 局 · 11 分或 4 样就赢</span>`;
  }
  private deckObjs: THREE.Mesh[] = [];
  private deckLayout() {
    while (this.deckObjs.length < 8) { const m = new THREE.Mesh(this.geo, this.backMat); m.rotation.z = Math.PI; this.g.add(m); this.deckObjs.push(m); }
    this.deckObjs.forEach((m, i) => { m.visible = i < Math.min(8, this.deck.length); m.position.set(0.44, 0.002 + i * 0.002, 0.02); });
  }
  private score(side: 1 | -1) { return this.markers.reduce((s, m, i) => s + (m === side ? ITEMS[i].val : 0), 0); }

  // ---------------- 流程 ----------------
  private async newRound() {
    this.round++;
    for (const c of this.g.children.filter(o => (o as THREE.Group).getObjectByName?.('card'))) this.g.remove(c);
    this.me = this.blank(); this.her = this.blank();
    this.deck = shuffle(ITEMS.flatMap((it, i) => Array(it.val).fill(i)));
    this.deck.pop();
    for (let k = 0; k < 6; k++) { this.draw(this.me); this.draw(this.her); }
    this.turn = this.first; this.first = (1 - this.first) as 0 | 1;
    this.layout();
    await wait(600);
    this.beginTurn();
  }
  private draw(s: Side) { const v = this.deck.pop(); if (v === undefined) return; const obj = this.makeCard(v); obj.position.set(0.44, 0.02, 0.02); obj.quaternion.setFromEuler(new THREE.Euler(0, 0, Math.PI)); s.hand.push({ v, obj }); s.hand.sort((a, b) => a.v - b.v); synthTone(880, 0.04, 'square', 0.02); }
  private async beginTurn() {
    if (this.ended) return;
    if (this.me.used.every(Boolean) && this.her.used.every(Boolean)) { await this.endRound(); return; }
    const side = this.turn === 0 ? this.me : this.her;
    if (side.used.every(Boolean)) { this.turn = (1 - this.turn) as 0 | 1; return this.beginTurn(); }
    this.draw(side); this.layout();
    if (this.turn === 0) { this.mood?.(1, 'idle'); this.setHelp('轮到你：点左前方一个还没用过的行动'); }
    else { this.mood?.(1, 'think'); this.setHelp('小室在想……'); await wait(1100); await this.aiTurn(); }
  }
  private setHelp(t: string) { this.help.textContent = t; }
  private next() { this.turn = (1 - this.turn) as 0 | 1; this.layout(); setTimeout(() => this.beginTurn(), 500); }

  // ---------------- 豆沙的操作 ----------------
  private pickables() {
    return [...this.me.hand.map(c => c.obj.getObjectByName('card')!), ...this.actionObjs.map(o => o.getObjectByName('act')!), ...this.offerObjs.flat().map(c => c.obj.getObjectByName('card')!),
      ...this.g.children.filter(o => (o as any).item !== undefined)];
  }
  private click(ray: THREE.Raycaster, button: number) {
    if (this.ended || this.busy) return;
    if (button === 2) { this.cancel(); return; }
    const hit = ray.intersectObjects(this.pickables(), false)[0]?.object; if (!hit) return;
    // 小室赠予 / 竞争时让你挑
    if (this.resolveOffer) { const gi = this.offerObjs.findIndex(gr => gr.some(c => c.obj.getObjectByName('card') === hit)); if (gi >= 0) { const r = this.resolveOffer; this.resolveOffer = null; r(gi); } return; }
    if (this.turn !== 0) return;
    const a = (hit as any).act;
    if (a !== undefined) {
      if (this.me.used[a]) { synthTone(200, 0.1, 'square', 0.04); return; }
      if (this.me.hand.length < ACTIONS[a].n) { this.setHelp('手牌不够用这个行动'); return; }
      this.mode = { act: a, picked: [] }; synthTone(660, 0.06, 'triangle', 0.04);
      this.setHelp(`${ACTIONS[a].name}：选 ${ACTIONS[a].n} 张牌（${ACTIONS[a].text}）${a === 3 ? '；先选的两张是第一组' : ''}，右键取消`);
      this.layout(); return;
    }
    const c = this.me.hand.find(x => x.obj.getObjectByName('card') === hit);
    if (c && this.mode) {
      const i = this.mode.picked.indexOf(c);
      if (i >= 0) this.mode.picked.splice(i, 1); else if (this.mode.picked.length < ACTIONS[this.mode.act].n) this.mode.picked.push(c);
      this.confirmBtn.style.display = this.mode.picked.length === ACTIONS[this.mode.act].n ? '' : 'none';
      synthTone(990, 0.04, 'triangle', 0.03); this.layout();
    }
  }
  private cancel() { this.mode = null; this.confirmBtn.style.display = 'none'; if (this.turn === 0 && !this.resolveOffer) this.setHelp('轮到你：点左前方一个还没用过的行动'); this.layout(); }
  private async confirm() {
    const m = this.mode; if (!m || m.picked.length !== ACTIONS[m.act].n) return;
    this.mode = null; this.confirmBtn.style.display = 'none'; this.busy = true;
    const cards = m.picked; this.me.used[m.act] = true;
    this.me.hand = this.me.hand.filter(c => !cards.includes(c));
    if (m.act === 0) this.me.secret = cards[0];
    else if (m.act === 1) this.me.discard.push(...cards);
    else if (m.act === 2) {
      // 赠予：小室挑一张
      this.showOffer([[cards[0]], [cards[1]], [cards[2]]]); this.setHelp('小室在挑……'); await wait(1200);
      const k = this.aiPickOffer([[cards[0].v], [cards[1].v], [cards[2].v]]);
      this.hideOffer();
      cards.forEach((c, i) => this.place(i === k ? this.her : this.me, c));
    } else {
      const groups = [[cards[0], cards[1]], [cards[2], cards[3]]];
      this.showOffer(groups); this.setHelp('小室在挑……'); await wait(1300);
      const k = this.aiPickOffer(groups.map(g => g.map(c => c.v)));
      this.hideOffer();
      groups.forEach((g, i) => g.forEach(c => this.place(i === k ? this.her : this.me, c)));
    }
    synthNoise(0.08, 0.05, 2500, 1);
    this.busy = false; this.next();
  }
  private place(side: Side, c: CardObj) { side.placed[c.v].push(c); }
  private showOffer(groups: CardObj[][]) {
    this.offerObjs = groups;
    const n = groups.length;
    groups.forEach((g, gi) => g.forEach((c, k) => { c.obj.userData.tp = V3((gi - (n - 1) / 2) * 0.2 + (k - (g.length - 1) / 2) * 0.08, 0.13, 0.05); c.obj.userData.tq = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.9, 0, 0)); c.obj.userData.ts = 1.3; }));
  }
  private hideOffer() { this.offerObjs = []; }

  // ---------------- 小室 ----------------
  /** 小室眼里一张牌放到她那边值多少：越能帮她拿下这样东西越值钱 */
  private valFor(side: Side, other: Side, v: number) {
    const mine = side.placed[v].length + (side.secret?.v === v ? 1 : 0), theirs = other.placed[v].length;
    const need = Math.ceil((ITEMS[v].val + 0.5) / 2);   // 过半就稳了
    const lead = mine - theirs;
    let w = ITEMS[v].val;
    if (mine >= need) w *= 0.3;                // 已经稳了
    else if (lead >= 0 && lead <= 1) w *= 1.4;  // 正在争
    if (this.markers[v] === (side === this.her ? -1 : 1)) w *= 0.8;
    return w;
  }
  private aiPickOffer(groups: number[][]) {
    let best = 0, bs = -1e9;
    groups.forEach((g, i) => { const s = g.reduce((t, v) => t + this.valFor(this.her, this.me, v), 0) - groups.filter((_, j) => j !== i).flat().reduce((t, v) => t + this.valFor(this.me, this.her, v) * 0.6, 0); if (s > bs) { bs = s; best = i; } });
    return best;
  }
  private async aiTurn() {
    const s = this.her, hand = s.hand.map(c => c.v);
    const val = (v: number) => this.valFor(this.her, this.me, v);
    const order = hand.map((v, i) => ({ v, i, w: val(v) })).sort((a, b) => b.w - a.w);
    const free = [0, 1, 2, 3].filter(a => !s.used[a] && hand.length >= ACTIONS[a].n);
    // 偏好：先用竞争 / 赠予（手牌多时），密约藏最好的，取舍扔最差的
    const act = free.includes(3) && hand.length >= 5 && Math.random() < 0.6 ? 3 : free.includes(2) && hand.length >= 4 && Math.random() < 0.6 ? 2 : free.includes(0) && Math.random() < 0.5 ? 0 : free.includes(1) ? 1 : free[0];
    s.used[act] = true;
    const take = (idxs: number[]) => { const cs = idxs.map(i => s.hand[i]); s.hand = s.hand.filter(c => !cs.includes(c)); return cs; };
    if (act === 0) { s.secret = take([order[0].i])[0]; this.flash('小室：密约（扣了一张）'); }
    else if (act === 1) { s.discard.push(...take(order.slice(-2).map(o => o.i))); this.flash('小室：取舍（扔了两张）'); }
    else if (act === 2) {
      // 赠予：拿出一张好牌两张差牌，你挑走一张
      const cs = take([order[0].i, ...order.slice(-2).map(o => o.i)]);
      this.flash('小室：赠予——挑 1 张给你，剩下的归她');
      const k = await this.askPick(cs.map(c => [c]));
      cs.forEach((c, i) => this.place(i === k ? this.me : this.her, c));
    } else {
      const cs = take([order[0].i, order[order.length - 1].i, order[1].i, order[order.length - 2].i]);
      const groups = [[cs[0], cs[1]], [cs[2], cs[3]]];
      this.flash('小室：竞争——挑 1 组给你，另一组归她');
      const k = await this.askPick(groups);
      groups.forEach((g, i) => g.forEach(c => this.place(i === k ? this.me : this.her, c)));
    }
    synthNoise(0.08, 0.05, 2500, 1);
    this.next();
  }
  private askPick(groups: CardObj[][]): Promise<number> {
    this.showOffer(groups); this.layoutKeepOffer();
    this.setHelp(groups[0].length === 1 ? '点一张你要的' : '点一组你要的');
    return new Promise(res => { this.resolveOffer = i => { this.hideOffer(); synthTone(880, 0.08, 'triangle', 0.04); res(i); }; });
  }
  private layoutKeepOffer() { /* showOffer 已经设好位置 */ }
  private flash(t: string) { this.setHelp(t); }

  // ---------------- 结算 ----------------
  private async endRound() {
    this.setHelp('亮出密约的牌，看看每样东西归谁');
    for (const s of [this.me, this.her]) if (s.secret) { this.place(s, s.secret); s.secret = null; }
    this.layout(); await wait(1200);
    for (let i = 0; i < 7; i++) {
      const a = this.me.placed[i].length, b = this.her.placed[i].length;
      if (a > b) this.markers[i] = 1; else if (b > a) this.markers[i] = -1;
    }
    this.layout(); synthTone(784, 0.2, 'triangle', 0.06);
    await wait(1400);
    const win = (side: 1 | -1) => this.score(side) >= 11 || this.markers.filter(m => m === side).length >= 4;
    const mw = win(1), hw = win(-1);
    if (mw || hw) { const meWins = mw && hw ? this.score(1) >= this.score(-1) : mw; this.finish(meWins); return; }
    this.setHelp('都还没到，再来一局（标记保留）'); await wait(1200);
    this.newRound();
  }

  // ---------------- 每帧 ----------------
  private update(dt: number, ray: THREE.Raycaster | null) {
    const a = Math.min(1, dt * 9);
    for (const o of this.g.children) {
      const tp = o.userData.tp as THREE.Vector3 | undefined; if (!tp) continue;
      const p = tp.clone(); if (o === this.hover?.parent && this.me.hand.some(c => c.obj === o)) p.y += 0.012;
      o.position.lerp(p, a);
      if (o.userData.tq) o.quaternion.slerp(o.userData.tq, a);
      if (o.userData.ts) o.scale.setScalar(o.scale.x + (o.userData.ts - o.scale.x) * a);
    }
    for (const o of this.actionObjs) { const used = o.userData.used; o.rotation.x += ((used ? Math.PI : 0) - o.rotation.x) * a; o.position.y = 0.006 + (this.mode?.act === this.actionObjs.indexOf(o) ? 0.015 : 0); }
    if (ray) {
      const hit = ray.intersectObjects(this.pickables(), false)[0]?.object ?? null;
      if (hit !== this.hover) {
        this.hover = hit;
        const v = (hit as any)?.v, it = (hit as any)?.item, act = (hit as any)?.act;
        if (v !== undefined || it !== undefined) { const i = v ?? it; this.tip.innerHTML = `<b>${ITEMS[i].name}</b>　值 ${ITEMS[i].val} 分，一共 ${ITEMS[i].val} 张。你这边 ${this.me.placed[i].length} 张，小室那边 ${this.her.placed[i].length} 张`; this.tip.style.display = ''; }
        else if (act !== undefined) { this.tip.innerHTML = `<b>${ACTIONS[act].name}</b>：${ACTIONS[act].text}${this.me.used[act] ? '（这局用过了）' : ''}`; this.tip.style.display = ''; }
        else this.tip.style.display = 'none';
        (this.table as any).h.dom.style.cursor = hit ? 'pointer' : '';
      }
    }
  }
  private showRules() {
    const ov = div(this.ui, 'position:absolute;inset:0;background:rgba(10,5,0,.7);display:grid;place-items:center;pointer-events:auto;z-index:10;animation:vfade .25s');
    const box = div(ov, 'background:#fbf7ef;color:#4a3b33;border-radius:18px;padding:18px 22px;max-width:min(92vw,560px);max-height:84vh;overflow:auto;font:14px/1.7 "Klee One",system-ui;animation:cpop .3s');
    box.innerHTML = `<div style="font:900 22px 'Klee One',system-ui;text-align:center;margin-bottom:6px">熊猫小路</div>
      桌子中间是 7 样东西：${ITEMS.map(i => `${i.name} ${i.val}`).join('、')}（数字 = 这样东西有几张牌，也是它值几分）。<br>
      每局每人 6 张牌。轮流摸 1 张，再用掉一个行动；每人 4 个行动，每局各用一次：<br>
      ${ACTIONS.map(a => `<b>${a.name}</b>：${a.text}`).join('<br>')}<br>
      两人都用完 4 个行动后，每样东西看谁那边牌多，标记就移过去（一样多不动，标记跨局保留）。<br>
      先拿到 <b>11 分</b> 或 <b>4 样东西</b> 的人赢。
      <div style="text-align:center;margin-top:10px"><span style="padding:6px 22px;border-radius:999px;background:#4a3b33;color:#fff;cursor:pointer" id="hrb">知道了</span></div>`;
    box.querySelector('#hrb')!.addEventListener('click', () => ov.remove());
  }
  private finish(won: boolean) {
    if (this.ended) return;
    this.ended = true;
    this.mood?.(1, won ? 'sad' : 'happy');
    (won ? [523, 659, 784, 1046] : [392, 349, 330]).forEach((f, i) => synthTone(f, 0.25, 'triangle', 0.07, undefined, i * 0.1));
    const res = div(this.ui, 'position:absolute;inset:0;display:grid;place-items:center;background:rgba(20,14,30,.5);pointer-events:auto;animation:vfade .4s;z-index:20');
    div(res, 'color:#fff4e0;font:900 38px "Klee One",system-ui;text-shadow:0 4px 0 #7a3a4a,0 8px 20px #000;animation:cpop .5s;text-align:center', (won ? '心意都归你了！' : '小室赢了') + `<div style="font:700 18px system-ui;margin-top:8px">${this.score(1)} : ${this.score(-1)}</div>`);
    setTimeout(() => this.close(won), 2400);
  }
  private close(won: boolean) { this.dispose(); this.onEnd(won, this.score(1), this.score(-1)); }
  dispose() { this.ended = true; this.table.ext = null; this.table.letterProps(true); this.table.plush.position.set(0.3, 0.062, -0.34); this.table.root.remove(this.g); this.ui.remove(); }
}
