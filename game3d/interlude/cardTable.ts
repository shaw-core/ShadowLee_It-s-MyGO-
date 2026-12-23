// ============================================================
// 打牌的 3D 桌面（类似《邪恶铭刻》的视角）：
// 豆沙坐在餐桌南边，第一人称低头看桌面；小室坐在对面，抬头（鼠标移到画面顶上或按 W）就能看见她的脸。
// 桌上一根蜡烛，牌是真的 3D 卡片：从牌堆飞出来、打出时停在桌子中间亮给对面看、再滑进弃牌行。
// 规则和小室的 AI 都在 cards.ts，这里只管画和点。
// ============================================================
import * as THREE from 'three';
import { emoteUrl } from '../../core/fanAssets';
import { pandaDoll } from './doushaAcc';

export type V = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export interface TableSnap {
  meHand: V[]; opHand: V[]; opKnown: boolean; meDisc: V[]; opDisc: V[]; deck: number; faceUp: V[];
  meTok: number; opTok: number; goal: number; meProt: boolean; opProt: boolean; meOut: boolean; opOut: boolean; canPlay: boolean;
}
export interface TableHost {
  scene: THREE.Scene; dom: HTMLElement;
  /** 桌面中心（桌面高度上） */ center: THREE.Vector3;
  /** 小室的头 */ oppHead: THREE.Vector3;
  colors: Record<V, string>; emote: Record<V, string>; icons: Record<V, string>; counts: Record<V, number>;
  tip(v: V | null): void;
}

const CW = 0.085, CH = 0.123;               // 牌的大小（米）
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const wait = (ms: number) => new Promise<void>(r => setTimeout(r, ms));

interface Card { g: THREE.Group; v: V; face: boolean; tp: THREE.Vector3; tq: THREE.Quaternion; ts: number; seen: boolean; }

export class CardTable {
  readonly root = new THREE.Group();
  plush!: THREE.Group;
  /** 别的牌桌游戏（熊猫铭刻）接管点击和每帧更新 */
  ext: { click(ray: THREE.Raycaster, button: number): void; update(dt: number, ray: THREE.Raycaster | null): void } | null = null;
  private cards = new Map<string, Card>();
  private faceTex = new Map<V, THREE.Texture>(); private backTex!: THREE.Texture; private edgeMat = new THREE.MeshBasicMaterial({ color: 0xe8e2d6 });
  private geo = new THREE.BoxGeometry(CW, 0.0016, CH);
  private candle!: THREE.PointLight; private flame!: THREE.Mesh;
  private tokens: THREE.Mesh[][] = [[], []]; private shields: THREE.Mesh[] = [];
  private snap: TableSnap | null = null;
  private hold: { who: 0 | 1 } | null = null; private revealing = false;
  private picking: { keys: string[]; resolve: (v: V) => void } | null = null;
  private hover: string | null = null; private shakeKey: string | null = null; private shakeT = 0;
  private ray = new THREE.Raycaster(); private mouse = new THREE.Vector2(-9, -9); private lookM = new THREE.Vector2(); private mouseY01 = 0.7;
  private look = 0; private keysUp = false; private t = 0;
  onHand: ((i: number) => void) | null = null; onRules: (() => void) | null = null;
  private ruleCard!: THREE.Mesh;
  private unbind: () => void;

  constructor(private h: TableHost) {
    this.root.position.copy(h.center); h.scene.add(this.root);
    this.backTex = this.makeBack();
    // 蜡烛（放在桌子右边靠里）
    const candle = new THREE.Group();
    candle.add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.015, 24), new THREE.MeshLambertMaterial({ color: 0xb89a6a })));
    const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.12, 16), new THREE.MeshLambertMaterial({ color: 0xfff4e0, emissive: 0x3a2a10 })); wax.position.y = 0.07; candle.add(wax);
    this.flame = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffc860, toneMapped: false })); this.flame.scale.y = 2; this.flame.position.y = 0.15; candle.add(this.flame);
    this.candle = new THREE.PointLight(0xffb060, 1.6, 4, 1.2); this.candle.position.y = 0.2; candle.add(this.candle);
    candle.position.set(-0.47, 0, -0.16); this.root.add(candle);
    // Kimo熊：小室的熊猫玩偶，坐在桌上她的左手边（右脸一颗蓝星星）
    const kimo = pandaDoll(0.1);
    const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 0.0042 : 0.0095; i ? st.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : st.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    const star = new THREE.Mesh(new THREE.ShapeGeometry(st), new THREE.MeshBasicMaterial({ color: 0x4a8bff, side: THREE.DoubleSide }));
    star.position.set(0.023, 0.06, 0.045); star.rotation.y = 0.45; kimo.add(star);
    kimo.position.set(0.3, 0.062, -0.34); kimo.rotation.y = -0.35; this.root.add(kimo); this.plush = kimo;
    // 规则参考卡：放在豆沙左手边，点一下翻开规则
    this.ruleCard = new THREE.Mesh(new THREE.PlaneGeometry(CW * 1.1, CH * 1.1), new THREE.MeshBasicMaterial({ color: 0xd6d6d6, map: (() => {
      const c = document.createElement('canvas'); c.width = 256; c.height = 372; const x = c.getContext('2d')!;
      x.fillStyle = '#fffaf0'; x.fillRect(0, 0, 256, 372); x.strokeStyle = '#c9a77a'; x.lineWidth = 10; x.strokeRect(5, 5, 246, 362);
      const cols = ['#ff8fa8', '#e8d9b0', '#f29bb5', '#f7c96b', '#b7a6e8', '#f2a07a', '#9fd6c0', '#8fb8e8'];
      for (let i = 0; i < 8; i++) { x.fillStyle = cols[i]; x.beginPath(); x.arc(46, 40 + i * 41, 15, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = '900 18px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(8 - i), 46, 41 + i * 41); x.fillStyle = '#c9b8a6'; x.fillRect(76, 36 + i * 41, 140 - (i * 37) % 50, 8); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    })() }));
    this.ruleCard.rotation.set(-Math.PI / 2, 0, 0.12); this.ruleCard.position.set(-0.36, 0.002, 0.3); this.root.add(this.ruleCard);
    // 心形筹码（各自右手边），护盾（躲）光圈
    const hs = new THREE.Shape(); hs.moveTo(0, -0.5); hs.bezierCurveTo(-0.9, 0.1, -0.4, 0.8, 0, 0.3); hs.bezierCurveTo(0.4, 0.8, 0.9, 0.1, 0, -0.5);
    const hg = new THREE.ExtrudeGeometry(hs, { depth: 0.18, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2 }); hg.rotateX(-Math.PI / 2); hg.scale(0.035, 0.035, 0.035);
    for (const who of [0, 1] as const) for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(hg, new THREE.MeshLambertMaterial({ color: 0x5a4a44 }));
      m.position.set(who ? -0.24 + i * 0.06 : 0.24 + i * 0.06, 0.006, who ? -0.36 : 0.3); if (who) m.rotation.y = Math.PI;
      this.root.add(m); this.tokens[who].push(m);
    }
    for (const who of [0, 1] as const) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.17, 0.19, 48), new THREE.MeshBasicMaterial({ color: 0xb7a6e8, transparent: true, opacity: 0.8, toneMapped: false, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2; ring.position.set(0, 0.003, who ? -0.27 : 0.36); ring.visible = false; this.root.add(ring); this.shields.push(ring);
    }
    // 输入
    const mm = (e: PointerEvent) => { const r = h.dom.getBoundingClientRect(); this.mouse.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); this.lookM.copy(this.mouse); this.mouseY01 = (e.clientY - r.top) / r.height; };
    const md = (e: PointerEvent) => { if (this.ext) { if (this.cam) { this.ray.setFromCamera(this.mouse, this.cam); this.ext.click(this.ray, e.button); } return; } if (e.button !== 0) return; this.click(); };
    const kd = (e: KeyboardEvent) => { if (e.code === 'KeyW' || e.code === 'ArrowUp') this.keysUp = true; if (e.code === 'KeyS' || e.code === 'ArrowDown') this.keysUp = false; };
    window.addEventListener('pointermove', mm); window.addEventListener('pointerdown', md); window.addEventListener('keydown', kd);
    this.unbind = () => { window.removeEventListener('pointermove', mm); window.removeEventListener('pointerdown', md); window.removeEventListener('keydown', kd); };
  }

  // ---------------- 牌面贴图 ----------------
  private makeBack() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 372; const x = c.getContext('2d')!;
    x.fillStyle = '#fffaf0'; x.fillRect(0, 0, 256, 372);
    x.save(); x.beginPath(); x.roundRect(10, 10, 236, 352, 16); x.clip();
    for (let i = -400; i < 400; i += 22) { x.fillStyle = (i / 22) % 2 ? '#2b3d7a' : '#33478a'; x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 22, 0); x.lineTo(i + 22 + 372, 372); x.lineTo(i + 372, 372); x.fill(); }
    x.restore();
    x.fillStyle = '#fffaf0'; x.beginPath(); x.roundRect(68, 140, 120, 90, 10); x.fill();
    x.strokeStyle = '#d9c9b4'; x.lineWidth = 6; x.beginPath(); x.moveTo(70, 146); x.lineTo(128, 190); x.lineTo(186, 146); x.stroke();
    x.fillStyle = '#ff5a7a'; x.beginPath(); x.moveTo(128, 220); x.bezierCurveTo(100, 200, 100, 180, 116, 176); x.bezierCurveTo(124, 174, 128, 180, 128, 184); x.bezierCurveTo(128, 180, 132, 174, 140, 176); x.bezierCurveTo(156, 180, 156, 200, 128, 220); x.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  private face(v: V) {
    if (this.faceTex.has(v)) return this.faceTex.get(v)!;
    const c = document.createElement('canvas'); c.width = 256; c.height = 372; const x = c.getContext('2d')!;
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const col = this.h.colors[v];
    const paint = (img?: HTMLImageElement, icon?: HTMLImageElement) => {
      x.fillStyle = col; x.fillRect(0, 0, 256, 372);
      x.fillStyle = '#fffaf0'; x.beginPath(); x.roundRect(8, 8, 240, 356, 14); x.fill();
      if (img) { x.save(); x.beginPath(); x.roundRect(8, 8, 240, 262, [14, 14, 0, 0]); x.clip(); const s = Math.max(240 / img.width, 262 / img.height); x.drawImage(img, 128 - img.width * s / 2, 139 - img.height * s / 2, img.width * s, img.height * s); x.restore(); }
      x.fillStyle = col + '44'; x.fillRect(8, 270, 240, 94);
      x.fillStyle = col; x.beginPath(); x.arc(44, 44, 30, 0, 7); x.fill(); x.lineWidth = 6; x.strokeStyle = '#fff'; x.stroke();
      x.fillStyle = '#fff'; x.font = '900 40px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(v), 44, 46);
      if (icon) x.drawImage(icon, 60, 290, 56, 56);
      x.fillStyle = '#4a3b33'; x.globalAlpha = 0.55; for (let i = 0; i < this.h.counts[v]; i++) { x.beginPath(); x.arc(140 + i * 18, 318, 6, 0, 7); x.fill(); } x.globalAlpha = 1;
      t.needsUpdate = true;
    };
    paint();
    const img = new Image(); img.crossOrigin = 'anonymous'; img.src = emoteUrl(this.h.emote[v], false);
    let svg = this.h.icons[v]; if (!svg.includes('xmlns')) svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    const icon = new Image(); icon.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
    let n = 0; const done = () => { if (++n === 2) paint(img, icon); };
    img.onload = done; icon.onload = done; img.onerror = done; icon.onerror = done;
    this.faceTex.set(v, t); return t;
  }
  private makeCard(v: V): THREE.Group {
    const g = new THREE.Group();
    // 牌面不吃灯光：屋里再暗，牌也看得清
    const front = new THREE.MeshBasicMaterial({ map: this.face(v), color: 0xd6d6d6 }), back = new THREE.MeshBasicMaterial({ map: this.backTex, color: 0xbdbdbd });
    const m = new THREE.Mesh(this.geo, [this.edgeMat, this.edgeMat, front, back, this.edgeMat, this.edgeMat]); m.name = 'card';
    g.add(m); this.root.add(g); return g;
  }

  // ---------------- 布局 ----------------
  /** 平放：正面朝上 / 朝下；toward：0 = 对着豆沙读，1 = 对着小室读 */
  private flat(faceUp: boolean, toward: 0 | 1, yaw = 0) {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (toward ? Math.PI : 0) + yaw, faceUp ? 0 : Math.PI));
    return q;
  }
  /** 立起来对着镜头 */
  private upright(tilt: number, roll = 0) { return new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, 0, roll, 'XYZ')); }

  sync(s: TableSnap) {
    this.snap = s;
    const want = new Map<string, { v: V; face: boolean; p: THREE.Vector3; q: THREE.Quaternion; s?: number; from?: THREE.Vector3 }>();
    const deckPos = (i: number) => V3(-0.3, 0.001 + i * 0.0018, -0.02);
    const center = V3(0, 0.002, 0.04);
    const count = (arr: V[]) => { const n: Record<number, number> = {}; return arr.map(v => `${v}.${n[v] = (n[v] ?? 0) + 1}`); };
    // 牌堆
    for (let i = 0; i < Math.min(s.deck, 14); i++) want.set('deck' + i, { v: 1, face: false, p: deckPos(i), q: this.flat(false, 0, (i % 3 - 1) * 0.02) });
    const fromDeck = deckPos(Math.min(s.deck, 14)).add(V3(0, 0.01, 0));
    // 明置的三张
    s.faceUp.forEach((v, i) => want.set('fu' + i, { v, face: true, p: V3(0.1 + i * 0.095, 0.001, -0.02), q: this.flat(true, 0), s: 1, from: fromDeck }));
    // 我的手牌：立在面前，扇形
    const mk = count(s.meHand), nM = s.meHand.length;
    s.meHand.forEach((v, i) => {
      const off = i - (nM - 1) / 2;
      const reveal = this.revealing && nM === 1;
      const p = reveal ? V3(-0.09, 0.09, 0.08) : V3(off * 0.13, 0.12 + Math.abs(off) * -0.01, 0.34);
      const q = reveal ? this.upright(0.6) : this.upright(0.95, -off * 0.12);
      want.set('m' + mk[i], { v, face: true, p, q, s: 1.35, from: fromDeck });
    });
    // 小室的手牌：平放在她面前，背面朝上（偷看到 / 亮牌时翻开）
    const ok = count(s.opHand), nO = s.opHand.length;
    s.opHand.forEach((v, i) => {
      const off = i - (nO - 1) / 2;
      if (this.revealing && nO === 1) { want.set('o' + ok[i], { v, face: true, p: V3(0.09, 0.09, -0.02), q: this.upright(0.6), from: fromDeck }); return; }
      const shown = s.opKnown && nO === 1;
      want.set('o' + ok[i], { v, face: shown, p: V3(off * 0.1, shown ? 0.05 : 0.002, shown ? -0.24 : -0.27), q: shown ? this.upright(1.1) : this.flat(false, 1, off * 0.1), from: fromDeck });
    });
    // 弃牌：一排压一点，打出的那张先停在桌子中间亮出来
    for (const who of [0, 1] as const) {
      const d = who ? s.opDisc : s.meDisc;
      d.forEach((v, i) => {
        const last = i === d.length - 1 && this.hold?.who === who;
        const p = last ? V3(0, 0.14, who ? -0.06 : 0.12) : who ? V3(0.2 - i * 0.05, 0.001 + i * 0.0005, -0.14) : V3(-0.24 + i * 0.05, 0.001 + i * 0.0005, 0.2);
        const q = last ? this.upright(0.7) : this.flat(true, 0, who ? 0.05 : -0.05);
        want.set(`d${who}.${i}`, { v, face: true, p, q, s: last ? 1.6 : 0.9, from: who ? V3(0, 0.05, -0.27) : V3(0, 0.12, 0.34) });
      });
    }
    // 对齐：新的从 from 飞出来，没了的直接收走
    for (const [k, c] of this.cards) if (!want.has(k) && !(this.picking?.keys.includes(k))) { this.root.remove(c.g); this.cards.delete(k); }
    for (const [k, w] of want) {
      let c = this.cards.get(k);
      if (!c || c.v !== w.v) {
        if (c) this.root.remove(c.g);
        const g = this.makeCard(w.v); const f = w.from ?? w.p; g.position.copy(f); g.quaternion.copy(w.from ? this.flat(false, 0) : w.q);
        c = { g, v: w.v, face: w.face, tp: w.p, tq: w.q, ts: w.s ?? 1, seen: false }; this.cards.set(k, c);
      }
      c.tp = w.p; c.tq = w.q; c.ts = w.s ?? 1; c.face = w.face;
      void center;
    }
    // 筹码、护盾
    for (const who of [0, 1] as const) {
      const n = who ? s.opTok : s.meTok;
      this.tokens[who].forEach((m, i) => { (m.material as THREE.MeshLambertMaterial).color.set(i < n ? 0xff4d6d : 0x5a4a44); (m.material as THREE.MeshLambertMaterial).emissive.set(i < n ? 0x401020 : 0x000000); });
      this.shields[who].visible = who ? s.opProt : s.meProt;
    }
  }

  // ---------------- 动画 ----------------
  async showPlay(who: 0 | 1) { this.hold = { who }; if (this.snap) this.sync(this.snap); await wait(1250); this.hold = null; if (this.snap) this.sync(this.snap); }
  async reveal() { this.revealing = true; if (this.snap) this.sync(this.snap); await wait(1800); this.revealing = false; if (this.snap) this.sync(this.snap); }
  shake(i: number) { const s = this.snap; if (!s) return; const k = [...this.cards.keys()].filter(k => k.startsWith('m'))[i]; this.shakeKey = k ?? null; this.shakeT = 0.4; }
  /** 猜牌：七张牌浮在面前，点一张 */
  chooseCard(vals: V[]): Promise<V> {
    return new Promise(res => {
      const keys: string[] = [];
      vals.forEach((v, i) => {
        const k = 'pick' + i, off = i - (vals.length - 1) / 2;
        const g = this.makeCard(v); g.position.set(0, 0.02, 0.05); g.quaternion.copy(this.flat(false, 0));
        this.cards.set(k, { g, v, face: true, tp: V3(off * 0.075, 0.2 - Math.abs(off) * 0.01, 0.2), tq: this.upright(0.75, -off * 0.05), ts: 0.85, seen: false });
        keys.push(k);
      });
      this.picking = { keys, resolve: v => { for (const k of keys) { const c = this.cards.get(k); if (c) this.root.remove(c.g); this.cards.delete(k); } this.picking = null; res(v); } };
    });
  }

  private hit(): string | null {
    this.ray.setFromCamera(this.mouse, this.cam!);
    const keys = [...this.cards.keys()];
    const objs = keys.map(k => this.cards.get(k)!.g.getObjectByName('card')!);
    const hits = this.ray.intersectObjects(objs, false);
    if (!hits.length) return null;
    const i = objs.indexOf(hits[0].object); return keys[i];
  }
  private click() {
    if (this.cam && !this.picking) { this.ray.setFromCamera(this.mouse, this.cam); if (this.ray.intersectObject(this.ruleCard).length) { this.onRules?.(); return; } }
    const k = this.hover; if (!k) return;
    if (this.picking) { if (this.picking.keys.includes(k)) this.picking.resolve(this.cards.get(k)!.v); return; }
    if (k.startsWith('m') && this.snap?.canPlay) {
      const i = [...this.cards.keys()].filter(x => x.startsWith('m')).indexOf(k);
      // 手牌的顺序：按 snap.meHand 的顺序找
      const c = this.cards.get(k)!; const idx = this.snap.meHand.indexOf(c.v);
      this.onHand?.(idx >= 0 ? idx : i);
    }
  }

  private cam: THREE.PerspectiveCamera | null = null;
  /** 镜头：坐在桌子南边，低头看牌；抬头看小室 */
  applyCamera(cam: THREE.PerspectiveCamera, dt: number) {
    this.cam = cam;
    const up = this.picking ? 0 : (this.keysUp || this.mouseY01 < 0.1 ? 1 : 0);
    this.look += (up - this.look) * Math.min(1, dt * 4);
    const eye = this.root.localToWorld(V3(0, 0.5, 0.74));
    const down = this.root.localToWorld(V3(this.lookM.x * 0.05, 0, -0.04 - this.lookM.y * 0.04));
    const target = down.lerp(this.h.oppHead, this.look);
    cam.position.copy(eye).add(V3(Math.sin(this.t * 0.7) * 0.004, Math.sin(this.t * 0.9) * 0.003, 0));
    cam.lookAt(target);
    if (Math.abs(cam.fov - 58) > 0.01) { cam.fov = 58; cam.updateProjectionMatrix(); }
  }

  update(dt: number) {
    this.t += dt;
    this.candle.intensity = 1.5 + Math.sin(this.t * 13) * 0.15 + Math.sin(this.t * 7.3) * 0.2 + (Math.random() - 0.5) * 0.15;
    this.flame.scale.set(1 + Math.sin(this.t * 17) * 0.1, 2 + Math.sin(this.t * 11) * 0.3, 1);
    if (this.ext) { if (this.cam) this.ray.setFromCamera(this.mouse, this.cam); this.ext.update(dt, this.cam ? this.ray : null); return; }
    if (this.cam) {
      const k = this.hit();
      const hk = k && (k.startsWith('m') || k.startsWith('pick') || this.cards.get(k)!.face) ? k : null;
      if (hk !== this.hover) { this.hover = hk; this.h.tip(hk ? this.cards.get(hk)!.v : null); this.h.dom.style.cursor = hk && (hk.startsWith('pick') || (hk.startsWith('m') && this.snap?.canPlay)) ? 'pointer' : ''; }
    }
    this.shakeT = Math.max(0, this.shakeT - dt);
    const lift = V3();
    for (const [k, c] of this.cards) {
      lift.set(0, 0, 0);
      const active = k === this.hover && (k.startsWith('pick') || (k.startsWith('m') && this.snap?.canPlay));
      if (active) lift.set(0, 0.035, -0.01);
      if (k === this.shakeKey && this.shakeT > 0) lift.x = Math.sin(this.shakeT * 60) * 0.01;
      const a = Math.min(1, dt * 9);
      c.g.position.lerp(lift.add(c.tp), a);
      c.g.quaternion.slerp(c.tq, a);
      const sc = c.ts * (active ? 1.12 : 1); c.g.scale.setScalar(c.g.scale.x + (sc - c.g.scale.x) * a);
    }
  }
  /** 屏幕上的位置（给小气泡用） */
  screenOf(who: 0 | 1, cam: THREE.Camera, w: number, h: number) {
    if (who === 0) return { x: w * 0.18, y: h * 0.62 };
    const p = this.h.oppHead.clone().add(V3(0.25, 0.05, 0)).project(cam);
    if (p.z > 1 || p.y < -1.2 || p.y > 1.2) return { x: w * 0.72, y: h * 0.12 };
    return { x: (p.x + 1) / 2 * w, y: (1 - p.y) / 2 * h };
  }
  /** 情书对决专用的桌面道具（筹码、护盾圈、规则卡）显示 / 隐藏 */
  letterProps(on: boolean) { for (const t of this.tokens) for (const m of t) m.visible = on; this.ruleCard.visible = on; if (!on) for (const s of this.shields) s.visible = false; }
  /** 一局打完：桌上的牌全收走 */
  reset() { for (const c of this.cards.values()) this.root.remove(c.g); this.cards.clear(); this.snap = null; this.picking = null; this.hold = null; this.revealing = false; this.h.tip(null); for (const s of this.shields) s.visible = false; for (const t of this.tokens) for (const m of t) (m.material as THREE.MeshLambertMaterial).color.set(0x5a4a44); }
  dispose() { this.unbind(); this.h.scene.remove(this.root); this.h.tip(null); this.h.dom.style.cursor = ''; }
}
