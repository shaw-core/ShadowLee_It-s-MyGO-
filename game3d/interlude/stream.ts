// ============================================================
// 厕所女王的直播间 —— 坐在王座上时出现的节奏轨道（不用字）。
// 礼物从右边滑过来，到圈里时按 E / 空格 / 点一下。
// 只管「打得准不准」：命中 / 失误通过回调交给 Villa 去算热度和观众。
// 站起来就 hide()，轨道暂停；坐回去 show()，接着来。
// ============================================================
import { synthNoise, synthTone } from '../../core/audio';

const BPM = 112, BEAT = 60 / BPM, TRAVEL = 1.7;
type Kind = 'heart' | 'gift' | 'star' | 'orange';
interface Note { t: number; kind: Kind; el: HTMLDivElement; state: 'live' | 'hit' | 'miss'; }

export const ICON: Record<Kind, string> = {
  heart: '<svg viewBox="0 0 40 40"><path d="M20 34C6 24 4 14 11 9c4-3 8-1 9 3 1-4 5-6 9-3 7 5 5 15-9 25z" fill="#ff6b8b" stroke="#fff" stroke-width="2.5"/></svg>',
  gift: '<svg viewBox="0 0 40 40"><rect x="7" y="15" width="26" height="19" rx="3" fill="#6fa6ee" stroke="#fff" stroke-width="2.5"/><rect x="5" y="11" width="30" height="7" rx="2" fill="#8fbcf6" stroke="#fff" stroke-width="2.5"/><rect x="18" y="11" width="4" height="23" fill="#ffd25a"/><path d="M20 11c-4-7-11-5-8 0m8 0c4-7 11-5 8 0" fill="none" stroke="#ffd25a" stroke-width="3"/></svg>',
  star: '<svg viewBox="0 0 40 40"><path d="M20 4l4.7 10 11 1.3-8.1 7.5 2.2 10.9L20 28.3 10.2 33.7l2.2-10.9L4.3 15.3l11-1.3z" fill="#ffd25a" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/></svg>',
  orange: '<svg viewBox="0 0 40 40"><circle cx="20" cy="22" r="13" fill="#f08a24" stroke="#fff" stroke-width="2.5"/><path d="M20 9c2-4 7-5 9-3-2 3-6 4-9 3z" fill="#4f9a4a"/></svg>',
};
export const CROWN_SVG = '<svg viewBox="0 0 48 40"><path d="M5 32L3 10l11 9 10-15 10 15 11-9-2 22z" fill="#f2c14e" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/><circle cx="24" cy="24" r="3.5" fill="#d94a6a"/><circle cx="13" cy="26" r="2.5" fill="#6fa6ee"/><circle cx="35" cy="26" r="2.5" fill="#6fa6ee"/><rect x="5" y="31" width="38" height="5" rx="2" fill="#e2a93a" stroke="#fff" stroke-width="2"/></svg>';

const ROOTS = [130.8, 110, 87.3, 98];             // C - Am - F - G
const CHORD = [[523, 659, 784], [440, 523, 659], [349, 440, 523], [392, 494, 587]];
// 每小节的节奏型（拍内位置），循环使用，越往后越密
const BARS = [[0, 1, 2, 3], [0, 1, 2, 2.5, 3], [0, 0.5, 1, 2, 3, 3.5], [0, 1, 1.5, 2, 2.5, 3], [0, 0.5, 1, 1.5, 2, 3, 3.5], [0, 0.75, 1.5, 2, 2.5, 3, 3.25, 3.5]];
const KINDS: Kind[] = ['heart', 'gift', 'star', 'orange'];

function div(parent: HTMLElement, style: string, html = '') { const d = document.createElement('div'); d.style.cssText = style; d.innerHTML = html; parent.appendChild(d); return d; }

export function ensureStyles() {
  if (document.getElementById('vstyle')) return;
  const st = document.createElement('style'); st.id = 'vstyle';
  st.textContent = '@keyframes vpulse{50%{opacity:.35}}@keyframes vfade{from{opacity:0}}@keyframes vpop{0%{transform:translate(-50%,-50%) scale(.3)}60%{transform:translate(-50%,-50%) scale(1.15)}100%{transform:translate(-50%,-50%) scale(1)}}@keyframes vrise{to{transform:translateY(-220px) scale(.6);opacity:0}}@keyframes vburst{to{transform:translate(-50%,-50%) scale(2.2);opacity:0}}@keyframes vshake{25%{transform:rotate(-8deg)}75%{transform:rotate(8deg)}}@keyframes vbob{50%{transform:translate(-50%,calc(-100% - 4px))}}@keyframes vin{from{transform:scale(.3);opacity:0}}@keyframes cin{from{transform:translateY(40px) scale(.8);opacity:0}}@keyframes cpop{0%{transform:scale(.3);opacity:0}60%{transform:scale(1.2)}100%{transform:scale(1);opacity:1}}';
  document.head.appendChild(st);
}

export class RhythmLane {
  readonly root: HTMLDivElement;
  private lane: HTMLDivElement; private ring: HTMLDivElement; private comboEl: HTMLDivElement; private dm: HTMLDivElement;
  private notes: Note[] = [];
  private t = 0; private lastBeat = -99; private last8 = -99; private nextBar = 0; private barIdx = 0;
  private combo = 0; private dmTimer = 0; private shown = false;
  private bars: { el: HTMLDivElement; x: number; v: number }[] = [];
  /** 网线掉了的时候：礼物一卡一卡 */
  lag = false; private lagT = 0;
  /** 越热闹弹幕越多（0–1） */
  heat = 0.3;

  constructor(host: HTMLElement, private cb: { hit: (perfect: boolean, combo: number) => void; miss: () => void }) {
    ensureStyles();
    this.root = div(host, 'position:absolute;inset:0;z-index:20;pointer-events:none;display:none');
    div(this.root, 'position:absolute;inset:3%;border:3px solid rgba(255,255,255,.85);border-radius:18px;box-shadow:0 0 0 999px rgba(20,14,30,.22)');
    this.dm = div(this.root, 'position:absolute;left:3%;right:3%;top:9%;height:17%;overflow:hidden;opacity:.8');
    this.lane = div(this.root, 'position:absolute;left:6%;right:6%;bottom:9%;height:92px;border-radius:46px;background:rgba(20,16,34,.55);border:2px solid rgba(255,255,255,.35)');
    this.ring = div(this.lane, 'position:absolute;left:8%;top:50%;width:76px;height:76px;margin:-38px 0 0 -38px;border-radius:50%;border:5px solid #fff;box-shadow:0 0 18px rgba(255,255,255,.7), inset 0 0 12px rgba(255,255,255,.5);transition:transform .08s');
    this.comboEl = div(this.root, 'position:absolute;left:8%;bottom:calc(9% + 104px);color:#fff;font:900 34px system-ui,sans-serif;text-shadow:0 2px 8px rgba(0,0,0,.5);opacity:0;transition:opacity .2s');
    this.root.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.hit(); });
  }

  show() {
    if (this.shown) return;
    this.shown = true; this.root.style.display = ''; this.root.style.pointerEvents = 'auto';
    // 坐回去时，轨道上已经跑过的礼物清掉，从下一小节重新开始，给一点准备时间
    for (const n of this.notes) n.el.remove();
    this.notes = []; this.nextBar = Math.ceil((this.t + 1.2) / (4 * BEAT)) * 4 * BEAT;
  }
  hide() { this.shown = false; this.root.style.display = 'none'; this.root.style.pointerEvents = 'none'; this.combo = 0; this.updateCombo(); }
  get visible() { return this.shown; }

  hit() {
    if (!this.shown) return;
    let best: Note | null = null, bd = 1;
    for (const n of this.notes) if (n.state === 'live') { const d = Math.abs(n.t - this.t); if (d < bd) { bd = d; best = n; } }
    if (!best || bd > 0.2) { this.flash('rgba(255,120,140,.9)'); this.combo = 0; this.updateCombo(); this.cb.miss(); return; }
    best.state = 'hit';
    const perfect = bd < 0.09;
    this.combo++; this.updateCombo();
    const chord = CHORD[Math.floor(this.t / BEAT / 4) % 4];
    synthTone(chord[this.combo % 3] * (perfect ? 2 : 1), 0.18, 'triangle', 0.07);
    if (perfect) synthTone(chord[(this.combo + 1) % 3] * 2, 0.22, 'sine', 0.04, undefined, 0.04);
    this.flash(perfect ? '#ffd25a' : '#fff');
    const burst = div(this.ring, 'position:absolute;left:50%;top:50%;width:58px;height:58px;transform:translate(-50%,-50%);animation:vburst .35s forwards', ICON[best.kind]);
    setTimeout(() => burst.remove(), 400);
    best.el.remove();
    for (let i = 0; i < (perfect ? 3 : 1); i++) {
      const h = div(this.root, `position:absolute;right:${7 + Math.random() * 6}%;bottom:${22 + Math.random() * 6}%;width:34px;height:34px;animation:vrise ${1 + Math.random() * 0.6}s ease-out forwards`, ICON[KINDS[Math.floor(Math.random() * 4)]]);
      setTimeout(() => h.remove(), 1700);
    }
    this.cb.hit(perfect, this.combo);
  }
  private flash(color: string) {
    this.ring.style.borderColor = color; this.ring.style.transform = 'scale(1.12)';
    setTimeout(() => { this.ring.style.borderColor = '#fff'; this.ring.style.transform = ''; }, 110);
  }
  private updateCombo() {
    this.comboEl.textContent = this.combo >= 3 ? `×${this.combo}` : '';
    this.comboEl.style.opacity = this.combo >= 3 ? '1' : '0';
  }
  private spawnBar() {
    const colors = ['#ffffff', '#ffe08a', '#a8d2ff', '#ffb3c4', '#c8f0b0'];
    const el = div(this.dm, `position:absolute;top:${Math.floor(Math.random() * 6) * 16.6}%;display:flex;align-items:center;gap:6px;white-space:nowrap`);
    if (Math.random() < 0.45) el.insertAdjacentHTML('beforeend', `<span style="width:22px;height:22px;display:inline-block">${ICON[KINDS[Math.floor(Math.random() * 4)]]}</span>`);
    const n = 1 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) div(el, `height:12px;width:${30 + Math.random() * 90}px;border-radius:6px;background:${colors[Math.floor(Math.random() * colors.length)]};opacity:.85;box-shadow:0 1px 3px rgba(0,0,0,.35)`);
    this.bars.push({ el, x: this.dm.clientWidth || 800, v: 140 + Math.random() * 120 + this.combo * 6 });
  }

  update(dt: number) {
    if (!this.shown) return;
    this.t += dt;
    // 谱面：提前一小节生成
    while (this.nextBar < this.t + TRAVEL + 4 * BEAT) {
      const level = Math.min(BARS.length - 1, Math.floor(this.barIdx / 3));
      const pat = BARS[(level + (this.barIdx % 2 ? 0 : -1) + BARS.length) % BARS.length];
      for (const o of pat) {
        const kind = KINDS[Math.floor(Math.random() * 4)];
        const el = div(this.lane, 'position:absolute;top:50%;width:58px;height:58px;margin:-29px 0 0 -29px;left:110%;filter:drop-shadow(0 2px 4px rgba(0,0,0,.35))', ICON[kind]);
        this.notes.push({ t: this.nextBar + o * BEAT, kind, el, state: 'live' });
      }
      this.nextBar += 4 * BEAT; this.barIdx++;
    }
    const beat = Math.floor(this.t / BEAT), e8 = Math.floor(this.t / (BEAT / 2));
    if (beat !== this.lastBeat) { this.lastBeat = beat; synthTone(120, 0.18, 'sine', 0.14, 45); synthTone(ROOTS[Math.floor(beat / 4) % 4], BEAT * 0.9, 'triangle', 0.045); }
    if (e8 !== this.last8) { this.last8 = e8; synthNoise(0.04, 0.04, 7000, 1, 0, 'highpass'); }
    // 卡顿：每 0.4 秒才刷新一次位置
    this.lagT += dt;
    const draw = !this.lag || this.lagT > 0.4; if (draw) this.lagT = 0;
    for (const n of [...this.notes]) {
      const k = (n.t - this.t) / TRAVEL;
      if (draw) n.el.style.left = `${8 + k * 92}%`;
      if (n.state === 'live' && this.t - n.t > 0.2) { n.state = 'miss'; n.el.style.opacity = '0.25'; n.el.style.filter = 'grayscale(1)'; this.combo = 0; this.updateCombo(); this.cb.miss(); }
      if (k < -0.2) { n.el.remove(); this.notes.splice(this.notes.indexOf(n), 1); }
    }
    this.dmTimer -= dt;
    if (this.dmTimer <= 0) { this.spawnBar(); this.dmTimer = Math.max(0.25, 1.2 - this.heat * 0.8 - this.combo * 0.02); }
    for (const b of [...this.bars]) {
      b.x -= b.v * dt; b.el.style.transform = `translateX(${b.x}px)`;
      if (b.x < -300) { b.el.remove(); this.bars.splice(this.bars.indexOf(b), 1); }
    }
  }
  dispose() { this.root.remove(); }
}
