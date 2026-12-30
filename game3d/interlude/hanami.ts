// ============================================================
// 熊猫小路 —— 两个人抢 7 样东西的「好感」（花见小路那种两人卡牌）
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
import { PAPER, type CardTable } from './cardTable';
import { TableUi, mk } from './tableui';
import type { Player, TableMood } from './people';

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
  { name: '赠予', n: 3, text: '亮 3 张，对方挑 1 张，剩下 2 张归你' },
  { name: '竞争', n: 4, text: '亮 4 张分两组，对方挑 1 组，另一组归你' },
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
  private tu: TableUi; private ui: HTMLDivElement; private tip: HTMLDivElement;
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

  constructor(private host: HTMLElement, private table: CardTable, private onEnd: (won: boolean, me: number, her: number, quit?: boolean) => void, private ps: Player[], private mood: (k: number, m: TableMood) => void = () => {}) {
    table.setView('hanami'); table.letterProps(false); table.plush.position.set(-0.36, 0.062, -0.4);
    table.root.add(this.g); this.g.position.z = -.1;
    this.backMat = new THREE.MeshBasicMaterial({ map: this.backTex(), color: 0xa8957c });
    this.tu = new TableUi(host, ps, table, { exit: () => this.finish(false, true), rules: () => this.rules() }); this.ui = this.tu.root;
    this.tip = this.tu.tip;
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
  /** hand = 拿在手里的：牌叠着牌，名字靠左写才露得全 */
  private cardTex(v: number, hand = false) {
    const key = hand ? v + 100 : v; if (this.tex.has(key)) return this.tex.get(key)!;
    const it = ITEMS[v];
    const c = document.createElement('canvas'); c.width = 128; c.height = 188; const x = c.getContext('2d')!;
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const paint = (img?: HTMLImageElement) => {
      x.fillStyle = it.color; x.fillRect(0, 0, 128, 188); x.fillStyle = '#fffaf0'; x.beginPath(); x.roundRect(8, 8, 112, 172, 10); x.fill();
      if (img) x.drawImage(img, 22, 34, 84, 84);
      x.fillStyle = it.color; x.font = `900 ${hand && it.name.length > 2 ? 22 : 26}px "Klee One",system-ui`; x.textAlign = hand ? 'left' : 'center'; x.fillText(it.name, hand ? 14 : 64, 150); x.textAlign = 'center';
      x.beginPath(); x.arc(24, 24, 15, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = '900 20px system-ui'; x.textBaseline = 'middle'; x.fillText(String(it.val), 24, 25); x.textBaseline = 'alphabetic';
      t.needsUpdate = true;
    };
    paint(); const img = new Image(); img.onload = () => paint(img); img.src = iconURL(it.icon, 'none');
    this.tex.set(key, t); return t;
  }
  private makeCard(v: number): THREE.Group {
    const g = new THREE.Group();
    const front = new THREE.MeshBasicMaterial({ map: this.cardTex(v, true), color: PAPER }), edge = new THREE.MeshBasicMaterial({ color: 0xa8957c });
    const m = new THREE.Mesh(this.geo, [edge, edge, front, this.backMat, edge, edge]); m.name = 'card'; (m as any).v = v;
    g.add(m); g.position.set(-0.42, 0.03, 0); this.g.add(g); this.table.shade(g, CW, CH); return g;
  }
  private buildBoard() {
    for (let i = 0; i < 7; i++) {
      // 东西本身：立着的小牌 + 好感标记
      const it = ITEMS[i];
      const stand = new THREE.Mesh(new THREE.PlaneGeometry(0.085, 0.085), new THREE.MeshBasicMaterial({ map: this.cardTex(i), transparent: true, color: PAPER, side: THREE.DoubleSide }));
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
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.01, 28), [new THREE.MeshLambertMaterial({ color: 0x7a3a4a }), new THREE.MeshBasicMaterial({ map: tx, color: PAPER }), new THREE.MeshLambertMaterial({ color: 0x555555 })]);
      disc.name = 'act'; (disc as any).act = a; grp.add(disc);
      disc.rotation.y = Math.PI / 2; grp.position.fromArray([[-.557, .006, .045], [-.475, .006, .045], [-.557, .006, .127], [-.393, .006, .045]][a]); this.g.add(grp); this.actionObjs.push(grp);
    }
  }
  private blank(): Side { return { hand: [], placed: [[], [], [], [], [], [], []], secret: null, discard: [], used: [false, false, false, false] }; }

  // ---------------- 布局 ----------------
  private layout() {
    if (this.ended) return;
    const set = (c: CardObj, p: THREE.Vector3, rx: number, faceDown = false, s = 1) => { c.obj.userData.tp = p; c.obj.userData.tq = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, faceDown ? Math.PI : 0)); c.obj.userData.ts = s; };
    const n = this.me.hand.length;
    const T = this.table, lp = (r: { p: THREE.Vector3; q: THREE.Quaternion; s?: number }, c: CardObj, s = 1) => { c.obj.userData.tp = r.p.sub(this.g.position); c.obj.userData.tq = r.q; c.obj.userData.ts = (r.s ?? 1) * s; };
    this.me.hand.forEach((c, i) => lp(T.inHand(i, n, { up: -.012 + (this.mode?.picked.includes(c) ? .042 : 0), size: 1.08 }), c, 1.1));
    this.her.hand.forEach((c, i) => lp(T.theirHand(1, i, this.her.hand.length), c, .86)); T.holding(1, this.her.hand.length); T.holding(0, n);
    for (const [side, sz] of [[this.me, 1], [this.her, -1]] as const) {
      side.placed.forEach((stack, i) => stack.forEach((c, k) => set(c, V3(itemX(i), 0.002 + k * 0.002, sz * (0.11 + k * 0.022)), 0, false, 0.9)));
      if (side.secret) set(side.secret, V3(sz > 0 ? 0.4 : -0.44, 0.003, sz > 0 ? .17 : -.2), 0, true, 0.9);
      side.discard.forEach((c, k) => set(c, V3(sz > 0 ? 0.31 + k * 0.02 : -0.35 + k * 0.02, 0.003 + k * 0.002, sz > 0 ? .2 : -.26), 0, true, 0.9));
    }
    this.deckLayout();
    this.markers.forEach((m, i) => { this.markerObjs[i].userData.tp = V3(itemX(i), 0.004, m * 0.055); });
    this.actionObjs.forEach((o, a) => { o.userData.used = this.me.used[a]; });
    for (const [k, sd] of [[0, 1], [1, -1]] as const) this.tu.state(k, { big: String(this.score(sd)), on: this.turn === k });
    const R = [this.round, this.score(1), this.score(-1), this.markers.join()]; this.tu.board(R.join('|'), (x, W, H) => { const F = '"Klee One","KaiTi",system-ui'; x.textBaseline = 'middle'; x.fillStyle = '#f2efe2'; x.font = `900 38px ${F}`; x.fillText(`第 ${this.round} 局`, 24, H * .16); x.font = `700 25px ${F}`; x.globalAlpha = .8; x.fillText('11 分或 4 样就赢', 24, H * .88); x.globalAlpha = 1; [1, -1].forEach((sd, r) => { x.fillStyle = '#f2efe2'; x.font = `900 32px ${F}`; x.fillText(r ? '对面' : '你', 24, H * (.42 + r * .24)); let q = 0; ITEMS.forEach((it, i) => { if (this.markers[i] !== sd) return; x.fillStyle = it.color; x.beginPath(); x.arc(124 + q++ * 34, H * (.42 + r * .24), 14, 0, 7); x.fill(); }); }); });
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
    if (this.turn === 0) { this.mood(1, 'idle'); this.setHelp('轮到你：点左手边一个还没用过的行动'); }
    else { this.table.act(1, 'draw', V3(.44, 0, -.08)); this.mood(1, 'think'); this.setHelp(`${this.ps[1].name}在想……`); await wait(1100); if (this.ended) return; await this.aiTurn(); }
  }
  private setHelp(t: string) { this.tu.say(t); }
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
      if (this.mode?.act === a) { this.cancel(); return; } if (this.me.used[a]) { synthTone(200, 0.1, 'square', 0.04); return; }
      if (this.me.hand.length < ACTIONS[a].n) { this.setHelp('手牌不够用这个行动'); return; }
      this.mode = { act: a, picked: [] }; synthTone(660, 0.06, 'triangle', 0.04);
      this.setHelp(`${ACTIONS[a].name}：选 ${ACTIONS[a].n} 张牌（${ACTIONS[a].text}）${a === 3 ? '；先选的两张是第一组' : ''}，再点一下行动就取消`);
      this.layout(); return;
    }
    const c = this.me.hand.find(x => x.obj.getObjectByName('card') === hit);
    if (c && this.mode) {
      const i = this.mode.picked.indexOf(c);
      if (i >= 0) this.mode.picked.splice(i, 1); else if (this.mode.picked.length < ACTIONS[this.mode.act].n) this.mode.picked.push(c);
      this.ready(this.mode.picked.length === ACTIONS[this.mode.act].n);
      synthTone(990, 0.04, 'triangle', 0.03); this.layout();
    }
  }
  private okOn = false; /** 牌选够了：桌上多一块「确定」 */ private ready(on: boolean) { if (on === this.okOn) return; this.okOn = on; this.tu.buttons(on ? [['确定', () => void this.confirm()]] : []); }
  private cancel() { this.mode = null; this.ready(false); if (this.turn === 0 && !this.resolveOffer) this.setHelp('轮到你：点左手边一个还没用过的行动'); this.layout(); }
  private async confirm() {
    const m = this.mode; if (!m || m.picked.length !== ACTIONS[m.act].n) return;
    this.mode = null; this.ready(false); this.busy = true;
    const cards = m.picked; this.me.used[m.act] = true; this.table.act(0, 'play', V3(0, 0, 0));
    this.me.hand = this.me.hand.filter(c => !cards.includes(c));
    if (m.act === 0) this.me.secret = cards[0];
    else if (m.act === 1) this.me.discard.push(...cards);
    else if (m.act === 2) {
      // 赠予：小室挑一张
      this.showOffer([[cards[0]], [cards[1]], [cards[2]]]); this.setHelp(`${this.ps[1].name}在挑……`); await wait(1200); if (this.ended) return;
      const k = this.aiPickOffer([[cards[0].v], [cards[1].v], [cards[2].v]]);
      this.hideOffer();
      cards.forEach((c, i) => this.place(i === k ? this.her : this.me, c));
    } else {
      const groups = [[cards[0], cards[1]], [cards[2], cards[3]]];
      this.showOffer(groups); this.setHelp(`${this.ps[1].name}在挑……`); await wait(1300); if (this.ended) return;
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
    groups.forEach((g, gi) => g.forEach((c, k) => { const r = this.table.inFront(0, 1, { y: .035, d: .66, size: 1.2 }); r.p.x += (gi - (n - 1) / 2) * (g.length > 1 ? .24 : .13) + (k - (g.length - 1) / 2) * .092; c.obj.userData.tp = r.p.sub(this.g.position); c.obj.userData.tq = r.q; c.obj.userData.ts = r.s; }));
  }
  private hideOffer() { this.offerObjs = []; }

  // ---------------- 小室 ----------------
  /** 小室眼里一张牌放到她那边值多少：越能帮她拿下这样东西越值钱。她只知道自己扣着的密约，看不到你的 */
  private valFor(side: Side, other: Side, v: number) {
    const mine = side.placed[v].length + (side === this.her && side.secret?.v === v ? 1 : 0), theirs = other.placed[v].length;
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
    if (act === 0) { s.secret = take([order[0].i])[0]; this.flash(`${this.ps[1].name}：密约（扣了一张）`); }
    else if (act === 1) { s.discard.push(...take(order.slice(-2).map(o => o.i))); this.flash(`${this.ps[1].name}：取舍（扔了两张）`); }
    else if (act === 2) {
      // 赠予：拿出一张好牌两张差牌，你挑走一张
      const cs = take([order[0].i, ...order.slice(-2).map(o => o.i)]);
      this.flash(`${this.ps[1].name}：赠予——挑 1 张给你，剩下的归她`);
      const k = await this.askPick(cs.map(c => [c]));
      cs.forEach((c, i) => this.place(i === k ? this.me : this.her, c));
    } else {
      const cs = take([order[0].i, order[order.length - 1].i, order[1].i, order[order.length - 2].i]);
      const groups = [[cs[0], cs[1]], [cs[2], cs[3]]];
      this.flash(`${this.ps[1].name}：竞争——挑 1 组给你，另一组归她`);
      const k = await this.askPick(groups);
      groups.forEach((g, i) => g.forEach(c => this.place(i === k ? this.me : this.her, c)));
    }
    synthNoise(0.08, 0.05, 2500, 1); this.table.act(1, 'play', V3(0, 0, -.22));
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
    this.layout(); await wait(1200); if (this.ended) return;
    for (let i = 0; i < 7; i++) {
      const a = this.me.placed[i].length, b = this.her.placed[i].length;
      if (a > b) this.markers[i] = 1; else if (b > a) this.markers[i] = -1;
    }
    this.layout(); synthTone(784, 0.2, 'triangle', 0.06);
    await wait(1400);
    const win = (side: 1 | -1) => this.score(side) >= 11 || this.markers.filter(m => m === side).length >= 4;
    const mw = win(1), hw = win(-1);
    if (mw || hw) { const meWins = mw && hw ? this.score(1) >= this.score(-1) : mw; this.finish(meWins); return; }
    this.setHelp('都还没到，再来一局（标记保留）'); await wait(1200); if (this.ended) return;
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
        if (v !== undefined || it !== undefined) { const i = v ?? it; this.tip.innerHTML = `<b>${ITEMS[i].name}</b>　值 ${ITEMS[i].val} 分，一共 ${ITEMS[i].val} 张。你这边 ${this.me.placed[i].length} 张，${this.ps[1].name}那边 ${this.her.placed[i].length} 张`; this.tip.style.display = ''; }
        else if (act !== undefined) { this.tip.innerHTML = `<b>${ACTIONS[act].name}</b>：${ACTIONS[act].text}${this.me.used[act] ? '（这局用过了）' : ''}`; this.tip.style.display = ''; }
        else this.tip.style.display = 'none';
        (this.table as any).h.dom.style.cursor = hit ? 'pointer' : '';
      }
    }
  }
  private rules() { return `<div style="font:900 22px 'Klee One',system-ui;text-align:center;margin-bottom:6px">熊猫小路</div>
      桌子中间是 7 样东西：${ITEMS.map(i => `${i.name} ${i.val}`).join('、')}（数字 = 这样东西有几张牌，也是它值几分）。<br>
      每局每人 6 张牌。轮流摸 1 张，再用掉一个行动；每人 4 个行动，每局各用一次：<br>
      ${ACTIONS.map(a => `<b>${a.name}</b>：${a.text}`).join('<br>')}<br>
      两人都用完 4 个行动后，每样东西看谁那边牌多，标记就移过去（一样多不动，标记跨局保留）。<br>
      先拿到 <b>11 分</b> 或 <b>4 样东西</b> 的人赢。`; }
  private finish(won: boolean, quit = false) {
    if (this.ended) return;
    this.ended = true;
    this.mood(1, won ? 'sad' : 'happy');
    (won ? [523, 659, 784, 1046] : [392, 349, 330]).forEach((f, i) => synthTone(f, 0.25, 'triangle', 0.07, undefined, i * 0.1));
    this.tu.result(won ? '心意都归你了！' : `${this.ps[1].name}赢了`, k => `<b style="font-size:22px">${this.score(k ? -1 : 1)}</b>`, won ? [0, 1] : [1, 0]);
    setTimeout(() => this.close(won, quit), 2400);
  }
  private close(won: boolean, quit: boolean) { this.dispose(); this.onEnd(won, this.score(1), this.score(-1), quit); }
  dispose() { this.ended = true; this.table.ext = null; this.table.letterProps(true); this.table.plushHome(); this.table.root.remove(this.g); this.tu.dispose(); }
}
