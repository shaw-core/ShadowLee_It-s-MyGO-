// 桌游的「界面」：尽量都是桌上的实物。
//   名牌（立在每个人面前）、木牌按钮（自己面前，点它或按数字键）、小黑板（概率、比分）——都是 3D 的，跟着桌上的灯一起亮暗。
//   屏幕上只剩一行字幕、头边冒的话、规则那张纸和结算。
import * as THREE from 'three';
import type { Player } from './people';
import type { CardTable } from './cardTable';
import { synthTone, synthNoise } from '../../core/audio';

const FONT = '"Klee One","KaiTi",system-ui,sans-serif';
const CSS = `
.tu{position:absolute;inset:0;z-index:40;pointer-events:none;font-family:${FONT};user-select:none;color:#f6e7cf;animation:tuFade .6s}
.tu *{box-sizing:border-box}
.tu-help{position:absolute;left:50%;top:5.5%;transform:translateX(-50%);max-width:min(88vw,820px);padding:10px 60px 14px;font:900 clamp(16px,1.75vw,25px)/1.5 ${FONT};text-align:center;letter-spacing:.06em;color:#ffeccb;text-shadow:0 0 14px #000,0 2px 3px #000,0 0 3px #000;background:radial-gradient(ellipse at center,rgba(8,4,10,.72) 0,rgba(8,4,10,.4) 45%,transparent 72%)}
.tu-help.type{animation:tuType .5s steps(22) both}
.tu-help.tut{font-weight:700;font-size:clamp(14px,1.35vw,19px);text-align:left;letter-spacing:0;background:rgba(10,5,12,.78);padding:12px 26px;border-left:3px solid #d9a55a}
.tu-tip{position:absolute;left:3%;top:50%;transform:translateY(-50%);max-width:min(40vw,300px);display:none;padding:14px 18px;background:#e9d9b6 linear-gradient(100deg,rgba(120,80,30,.24),transparent 30% 70%,rgba(120,80,30,.26));color:#35241c;font:700 15px/1.55 ${FONT};box-shadow:0 10px 30px rgba(0,0,0,.6);rotate:-1.2deg}
.tu-ic{position:absolute;top:14px;width:40px;height:40px;display:grid;place-items:center;cursor:pointer;pointer-events:auto;font:900 24px ${FONT};color:#f6e7cf;opacity:.85;transition:opacity .15s,scale .15s;filter:drop-shadow(0 1px 3px #000)}.tu-ic:hover{opacity:1;scale:1.15}
.tu-bub{position:absolute;display:flex;align-items:center;gap:8px;font:900 clamp(18px,2vw,28px) ${FONT};color:#fff0d2;text-shadow:0 0 10px #000,0 2px 3px #000;z-index:8;animation:tuPop .26s both;transform:translate(-50%,-50%);padding:10px 26px;background:radial-gradient(ellipse at center,rgba(8,4,10,.8),transparent 72%)}
.tu-mask{position:absolute;inset:0;z-index:20;pointer-events:auto;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:26px;background:radial-gradient(ellipse at 50% 46%,rgba(6,3,9,.42),rgba(4,2,7,.94) 72%);animation:tuFade .5s}
.tu-mask h3{margin:0;font:900 clamp(34px,5.4vw,76px)/1.1 ${FONT};color:#ffe7b8;letter-spacing:.14em;text-shadow:0 0 34px rgba(255,150,60,.55),0 3px 6px #000;animation:tuRise .7s both}
.tu-box{background:#e9d9b6 radial-gradient(ellipse at center,transparent 45%,rgba(110,70,24,.38));color:#35241c;padding:26px 38px;max-width:min(94vw,680px);max-height:82vh;overflow:auto;font:700 15px/1.75 ${FONT};box-shadow:0 24px 70px #000;rotate:-.8deg;animation:tuPaper .35s both}
.tu-rank{display:flex;gap:34px;align-items:flex-end;flex-wrap:wrap;justify-content:center}
.tu-r{display:flex;flex-direction:column;align-items:center;gap:8px;font:900 18px ${FONT};animation:tuRise .6s both;color:#e9d3ab}.tu-r .pic{width:96px;height:118px;background:var(--c) center 12%/cover;box-shadow:0 0 0 4px #2b1a12,0 0 0 6px #b98a4a,0 12px 30px #000;filter:saturate(.85)}.tu-r.w .pic{width:128px;height:156px;filter:none;box-shadow:0 0 0 4px #2b1a12,0 0 0 7px #ffd27a,0 0 46px rgba(255,170,70,.55)}.tu-r .st{display:flex;gap:3px;align-items:center;min-height:24px}
@keyframes tuFade{0%{opacity:0}}@keyframes tuType{0%{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}@keyframes tuPop{0%{scale:.5;opacity:0}70%{scale:1.1}}@keyframes tuRise{0%{translate:0 26px;opacity:0}}@keyframes tuPaper{0%{translate:0 60vh;rotate:7deg}}
@media (max-width:760px),(max-height:460px){.tu-help{padding:6px 26px 9px}.tu-tip{font-size:12px;padding:9px 12px}.tu-rank{gap:14px}.tu-r .pic{width:58px;height:72px}.tu-r.w .pic{width:76px;height:94px}}
`;
export const mk = (p: HTMLElement, cls: string, html = '', style = '') => { const d = document.createElement('div'); if (cls) d.className = cls; if (html) d.innerHTML = html; if (style) d.style.cssText = style; p.appendChild(d); return d; };
export const HEART = (on: boolean, w = 19) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}"><path d="M12 21C3 15 2 9 6 6c3-2 5 0 6 2 1-2 3-4 6-2 4 3 3 9-6 15z" fill="${on ? '#ff4f6d' : 'rgba(150,140,170,.45)'}"/></svg>`;
export const CHIP = (w = 17) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}"><circle cx="12" cy="12" r="11" fill="#ffd21f"/><circle cx="12" cy="12" r="6.4" fill="none" stroke="#1c1530" stroke-width="2"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4" stroke="#1c1530" stroke-width="3"/></svg>`;

/** 名牌上写什么 */
export interface PlateState { big?: string; note?: string; col?: string; icon?: 'chip' | null; pips?: [number, number, string] | null; on?: boolean; out?: boolean; prot?: boolean; tag?: string }
type Draw = (x: CanvasRenderingContext2D, w: number, h: number) => void;
/** 一块能随时重画的牌子 */
class Sign {
  readonly g = new THREE.Group(); private c = document.createElement('canvas'); private t: THREE.CanvasTexture; readonly face: THREE.MeshBasicMaterial; private rim: THREE.MeshLambertMaterial; private last = '';
  constructor(public w: number, public h: number, px: number, rim: number, d = .012) {
    this.c.width = px; this.c.height = Math.round(px * h / w); this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 8; this.face = new THREE.MeshBasicMaterial({ map: this.t, color: 0xcdb99a }); this.rim = new THREE.MeshLambertMaterial({ color: rim });
    const f = new THREE.Mesh(new THREE.PlaneGeometry(w, h), this.face), s = new THREE.Shape(), b = .004, r = .008, W = w / 2 + b, H = h / 2 + b; s.moveTo(-W + r, -H); s.lineTo(W - r, -H); s.quadraticCurveTo(W, -H, W, -H + r); s.lineTo(W, H - r); s.quadraticCurveTo(W, H, W - r, H); s.lineTo(-W + r, H); s.quadraticCurveTo(-W, H, -W, H - r); s.lineTo(-W, -H + r); s.quadraticCurveTo(-W, -H, -W + r, -H);
    const body = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .0022, bevelThickness: .0022, bevelSegments: 2 }), this.rim); body.position.z = -d - .0028; this.g.add(body, f); body.name = 'body';
  }
  draw(key: string, f: Draw) { if (key === this.last) return; this.last = key; const x = this.c.getContext('2d')!; x.clearRect(0, 0, this.c.width, this.c.height); x.save(); f(x, this.c.width, this.c.height); x.restore(); this.t.needsUpdate = true; }
  tint(face: number, rim: number, glow = 0) { this.face.color.set(face); this.rim.color.set(rim); this.rim.emissive.set(rim).multiplyScalar(glow); }
  dispose() { this.t.dispose(); this.g.removeFromParent(); }
}
let grain: HTMLCanvasElement | null = null;
/** 木纹底 */
function wood(x: CanvasRenderingContext2D, w: number, h: number, base: string, dark: string) {
  if (!grain) { grain = document.createElement('canvas'); grain.width = 512; grain.height = 160; const q = grain.getContext('2d')!; for (let i = 0; i < 90; i++) { q.strokeStyle = `rgba(0,0,0,${.05 + Math.random() * .16})`; q.lineWidth = .6 + Math.random() * 2.2; q.beginPath(); let y = Math.random() * 160; q.moveTo(0, y); for (let a = 0; a <= 512; a += 32) { y += (Math.random() - .5) * 5; q.lineTo(a, y); } q.stroke(); } }
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, base); g.addColorStop(1, dark); x.fillStyle = g; x.fillRect(0, 0, w, h); x.drawImage(grain, 0, 0, w, h);
}
const heart = (x: CanvasRenderingContext2D, cx: number, cy: number, r: number) => { x.beginPath(); x.moveTo(cx, cy + r); x.bezierCurveTo(cx - r * 1.7, cy - r * .2, cx - r * .8, cy - r * 1.4, cx, cy - r * .45); x.bezierCurveTo(cx + r * .8, cy - r * 1.4, cx + r * 1.7, cy - r * .2, cx, cy + r); x.fill(); };

export class TableUi {
  readonly root: HTMLDivElement; private help: HTMLDivElement; readonly tip: HTMLDivElement; private off: (() => void)[] = []; private g = new THREE.Group(); private plates: Sign[] = []; private st: PlateState[] = []; private tiles: { s: Sign; off(): void; f(): void }[] = []; private slate: Sign | null = null; private hot = 0; private zoom: number; /** 木牌按钮放大多少：太大会挡住名牌和筹码 */ private tile = 1;
  constructor(host: HTMLElement, readonly ps: Player[], readonly table: CardTable, o: { exit(): void; rules?: () => string }) {
    if (!document.getElementById('tu-css')) { const s = document.createElement('style'); s.id = 'tu-css'; s.textContent = CSS; document.head.appendChild(s); }
    this.root = mk(host, 'tu'); table.root.add(this.g); this.zoom = Math.max(1, Math.min(1.45, 660 / (host.clientHeight || innerHeight)));
    table.big = (this.zoom - 1) / .45; const Z = this.zoom, zk = Math.min(Z, ps.length > 4 ? 1.28 : ps.length > 3 ? 1.38 : 1.45); this.tile = Math.min(Z, 1.22);
    ps.forEach((_, k) => { const s = new Sign(.2, .05, 604, 0x6a4526); s.g.scale.setScalar(k ? 1.2 * zk : .9 * Z * (ps.length > 2 ? 1 - table.big * .2 : 1)); table.standAt(s.g, k); this.g.add(s.g); this.plates[k] = s; this.st[k] = {}; this.paint(k); });
    this.help = mk(this.root, 'tu-help'); this.help.style.display = 'none'; this.tip = mk(this.root, 'tu-tip');
    // 退出：右上角那个大的「退出」（world/ui.ts），按了等于按 Esc
    const esc = (e: KeyboardEvent) => { if (e.code !== 'Escape' || e.repeat) return; e.preventDefault(); if (this.sheetEl) this.sheet(''); else o.exit(); }; addEventListener('keydown', esc); this.off.push(() => removeEventListener('keydown', esc));
    if (o.rules) { const r = mk(this.root, 'tu-ic', '?', 'left:16px'), rules = o.rules; r.onclick = () => this.sheet(rules()); const kd = (e: KeyboardEvent) => { if (e.code === 'KeyR') this.sheet(rules()); }; addEventListener('keydown', kd); this.off.push(() => removeEventListener('keydown', kd)); }
    const kd = (e: KeyboardEvent) => { if (!this.tiles.length || this.sheetEl || (e.repeat && !e.code.startsWith('Arrow'))) return; const d = /^(?:Digit|Numpad)(\d)$/.exec(e.code); if (d) this.press(+d[1] - 1); else if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); this.press(this.hot); } else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') { this.hot = (this.hot + (e.code === 'ArrowLeft' ? -1 : 1) + this.tiles.length) % this.tiles.length; this.lit(); } }; addEventListener('keydown', kd); this.off.push(() => removeEventListener('keydown', kd));
  }
  // ---------------- 名牌 ----------------
  private paint(k: number) {
    const o = this.st[k], q = this.ps[k], s = this.plates[k]; s.draw(JSON.stringify(o), (x, w, h) => {
      if (o.on) { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffe3a0'); g.addColorStop(1, '#e8a94a'); x.fillStyle = g; x.fillRect(0, 0, w, h); } else wood(x, w, h, '#5a3a22', '#3a2214');
      x.fillStyle = q.color; x.fillRect(0, 0, 14, h); const ink = o.on ? '#2a160c' : '#f3dfb8'; x.fillStyle = ink; x.textBaseline = 'middle'; x.textAlign = 'left'; x.font = `900 ${q.name.length > 3 ? 56 : 66}px ${FONT}`; x.fillText(q.name, 34, h * .53); let r = w - 22;
      if (o.pips) { const [n, m, c] = o.pips; for (let i = m - 1; i >= 0; i--) { x.fillStyle = i < n ? c : o.on ? 'rgba(60,30,10,.28)' : 'rgba(255,230,190,.2)'; heart(x, r - 22, h * .5, 20); r -= 54; } }
      if (o.big) { x.textAlign = 'right'; x.fillStyle = ink; x.font = `900 78px ${FONT}`; x.fillText(o.big, r, h * .54); r -= x.measureText(o.big).width + 12; if (o.icon === 'chip') { x.fillStyle = o.on ? '#a05a10' : '#ffce4a'; x.beginPath(); x.arc(r - 24, h * .5, 24, 0, 7); x.fill(); x.strokeStyle = o.on ? '#ffe3a0' : '#4a2c18'; x.lineWidth = 6; x.beginPath(); x.arc(r - 24, h * .5, 13, 0, 7); x.stroke(); r -= 62; } }
      if (o.note) { x.textAlign = 'right'; x.fillStyle = o.col ?? ink; x.font = `900 46px ${FONT}`; x.fillText(o.note, r, h * .55); }
      if (o.tag) { x.fillStyle = '#c23a34'; x.beginPath(); x.arc(34 + x.measureText('').width + (q.name.length > 3 ? 56 : 66) * q.name.length + 46, h * .5, 36, 0, 7); x.fill(); x.fillStyle = '#ffe9c8'; x.textAlign = 'center'; x.font = `900 46px ${FONT}`; x.fillText(o.tag, 34 + (q.name.length > 3 ? 56 : 66) * q.name.length + 46, h * .53); }
      if (o.prot) { x.strokeStyle = '#b7a6ff'; x.lineWidth = 14; x.strokeRect(7, 7, w - 14, h - 14); }
    }); s.tint(o.out ? 0x3c3430 : o.on ? 0xffffff : 0xb9a286, o.on ? 0xe8b050 : 0x6a4526, o.on ? .35 : 0);
  }
  private gone = false;
  state(k: number, o: PlateState) { if (this.gone || !this.plates[k]) return; Object.assign(this.st[k], o); this.paint(k); if (o.out !== undefined) this.table.out(k, o.out); if (o.on) this.table.turnTo(k); }
  // ---------------- 小黑板 ----------------
  /** 桌上支着的一块小黑板；传 null 收起来 */
  board(key: string | null, f?: Draw, w = .15, h = .125) { if (key === null) { if (this.slate) this.slate.g.visible = false; return; } if (!this.slate) { this.slate = new Sign(w, h, 384, 0x7a5030); this.slate.g.scale.setScalar(this.zoom); this.table.standBoard(this.slate.g, h * this.zoom); this.g.add(this.slate.g); } this.slate.g.visible = true; this.slate.tint(0xf0e6d6, 0x7a5030); this.slate.draw(key, (x, W, H) => { x.fillStyle = '#1d2a26'; x.fillRect(0, 0, W, H); x.globalAlpha = .07; x.fillStyle = '#fff'; for (let i = 0; i < 9; i++) { x.save(); x.translate(((i * 97) % 384), ((i * 61) % 300)); x.rotate(.5); x.fillRect(-90, -9, 180, 18); x.restore(); } x.globalAlpha = 1; f!(x, W, H); }); }
  // ---------------- 字幕 ----------------
  say(html: string | null, tut = false) { const h = this.help; if (html && h.innerHTML === html && h.style.display !== 'none') return; h.style.display = html ? '' : 'none'; if (html) h.innerHTML = html; h.classList.toggle('tut', tut); h.classList.remove('type'); if (html && !tut && !html.includes('<')) { void h.offsetWidth; h.classList.add('type'); } }
  private sheetEl: HTMLDivElement | null = null;
  /** 规则：抽出一张纸；再点一次收起来 */
  sheet(html: string) { if (this.sheetEl) { this.sheetEl.remove(); this.sheetEl = null; return; } const m = this.sheetEl = mk(this.root, 'tu-mask'); mk(m, 'tu-box', html); m.onclick = () => this.sheet(''); synthNoise(.18, .05, 2600, .8); }
  // ---------------- 木牌按钮 ----------------
  buttons(list: [string, () => void][], hot = 0) {
    for (const t of this.tiles) { t.off(); t.s.dispose(); } this.tiles = []; this.hot = Math.min(hot, Math.max(0, list.length - 1)); const n = list.length; if (!n) return; synthNoise(.05, .035, 900, 1);
    list.forEach(([l, f], i) => { const w = Math.max(.1, .036 + l.length * .03), s = new Sign(w, .05, Math.round(w * 2600), 0x7a4c28, .014); s.draw(l, (x, W, H) => { wood(x, W, H, '#d8a868', '#b07a40'); x.fillStyle = '#2c160a'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 ${H * .6}px ${FONT}`; x.fillText(l, W / 2, H * .54); }); s.g.scale.setScalar(this.tile); this.table.tileAt(s.g, i, n, w * this.tile); this.g.add(s.g);
      const y = s.g.position.y; this.tiles.push({ s, f, off: this.table.addHot(s.g, { over: () => { this.hot = i; this.lit(); synthTone(1200, .03, 'triangle', .02); }, tick: (dt, on) => { s.g.position.y += (y + (on || this.hot === i ? .012 : 0) - s.g.position.y) * Math.min(1, dt * 14); }, click: () => this.press(i) }) }); }); this.lit();
  }
  private lit() { this.tiles.forEach((t, i) => t.s.tint(i === this.hot ? 0xfff0cc : 0xc4ab88, i === this.hot ? 0xe0a040 : 0x6a4020, i === this.hot ? .3 : 0)); }
  /** 按第 i 块木牌（自动测试也走这里） */
  press(i: number) { const t = this.tiles[i]; if (!t) return; synthNoise(.05, .07, 1400, 1.2); synthTone(180, .07, 'triangle', .06, 110); this.table.act(0, 'tap', t.s.g.position); t.f(); }
  get labels() { return this.tiles.length; }
  // ---------------- 选人、说话、结算 ----------------
  /** 点一个人（或者她的名牌） */
  choose(ks: number[]): Promise<number> { return new Promise(res => { const off = ks.map(k => this.table.pickSeat(k, this.plates[k].g, () => { for (const f of off) f(); synthTone(988, .08, 'triangle', .05); res(k); })); }); }
  /** 头边冒一句话 */
  bubble(k: number, html: string, ms = 1100): Promise<void> { const p = this.table.headScreen(k), b = mk(this.root, 'tu-bub', html, `left:${p.x}px;top:${p.y}px`); return new Promise(res => setTimeout(() => { b.remove(); res(); }, ms)); }
  /** 等一下点击（继续下一局） */
  next(): Promise<void> { return new Promise(r => this.buttons([['下一局', () => { this.buttons([]); r(); }]])); }
  result(title: string, line: (k: number) => string, rank: number[]) { this.buttons([]); this.say(null); const m = mk(this.root, 'tu-mask', `<h3>${title}</h3>`), row = mk(m, 'tu-rank'); rank.forEach((k, i) => { const p = this.ps[k], d = mk(row, 'tu-r' + (i ? '' : ' w'), `<div class="pic" style="background-image:url('${p.pic}')"></div><span>${p.name}</span><div class="st">${line(k)}</div>`, `animation-delay:${.25 + i * .12}s`); d.style.setProperty('--c', p.color); }); }
  dispose() { this.gone = true; for (const f of this.off) f(); for (const t of this.tiles) { t.off(); t.s.dispose(); } this.tiles = []; for (const p of this.plates) p.dispose(); this.slate?.dispose(); this.g.removeFromParent(); this.root.remove(); this.table.tidy(); }
}
