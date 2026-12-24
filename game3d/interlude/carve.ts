// ============================================================
// 熊猫铭刻 —— 和小室在餐桌上玩的「摆牌 + 献祭 + 天平」卡牌对战（《邪恶铭刻》那种玩法）
//
// 桌上 4 条路。豆沙这边一排、小室那边一排，小室后面还有一排「排队区」（下回合要上场的牌，先亮出来）。
//   · 回合开始摸一张：点「牌堆」摸主牌，或点「熊猫崽堆」摸一只熊猫崽（0 费 0/1，专门拿来献祭）
//   · 打牌要付费：血 = 献祭自己场上的牌（点它们）；竹子 = 自己的牌死掉时攒下来的
//   · 摇铃结束回合：每张牌打对面同一条路，对面没有牌就打在天平上；然后小室的牌反击，排队区的牌往前补
//   · 天平压到一边 5 格就分出胜负
// 印记：飞行（越过挡路的牌直接打天平）、高跳（能挡住飞行）、尖刺（被打时反伤 1）、
//       分叉（打左右两条路）、领头（左右邻居攻击 +1）、多命（被献祭不会死）、剧毒（打中就消灭）
// 开局前三选一一张稀有牌带上。全程鼠标操作，右键取消。
// ============================================================
import { outdoor } from './outdoor/state';
import * as THREE from 'three';
import { emoteUrl } from '../../core/fanAssets';
import { synthTone, synthNoise } from '../../core/audio';
import { iconURL, IconKind } from './icons';
import { ensureStyles } from './stream';
import type { CardTable } from './cardTable';

type Sigil = 'fly' | 'leap' | 'quill' | 'fork' | 'lead' | 'lives' | 'toxic';
interface Def { id: string; name: string; atk: number; hp: number; blood: number; bamboo: number; sigils: Sigil[]; art: { emote?: string; icon?: IconKind; bg: string }; text?: string; }
const SIGIL: Record<Sigil, { name: string; text: string; icon: IconKind }> = {
  fly: { name: '飞行', text: '越过对面的牌，直接打天平。', icon: 'paw' },
  leap: { name: '高跳', text: '能挡住飞过来的牌。', icon: 'spread' },
  quill: { name: '尖刺', text: '被打的时候，攻击它的牌掉 1 血。', icon: 'bolt' },
  fork: { name: '分叉', text: '同时打左右两条路。', icon: 'double' },
  lead: { name: '领头', text: '左右两边的同伴攻击 +1。', icon: 'crown' },
  lives: { name: '多命', text: '被献祭时不会死。', icon: 'heart' },
  toxic: { name: '剧毒', text: '打中的牌直接消灭。', icon: 'eye' },
};
const D = (id: string, name: string, atk: number, hp: number, cost: { blood?: number; bamboo?: number }, sigils: Sigil[], art: Def['art']): Def =>
  ({ id, name, atk, hp, blood: cost.blood ?? 0, bamboo: cost.bamboo ?? 0, sigils, art });
// 豆沙的牌（沙按钮表情包当卡面）
const CUB = D('cub', '熊猫崽', 0, 1, {}, [], { emote: 'e071', bg: '#e9f0ff' });
const MINE: Def[] = [
  D('redpanda', '小熊猫', 1, 2, { blood: 1 }, [], { emote: 'e012', bg: '#ffe2cc' }),
  D('mic', '麦克风', 1, 1, { blood: 1 }, ['fork'], { emote: 'e030', bg: '#e8e0ff' }),
  D('shades', '墨镜熊猫', 3, 3, { blood: 2 }, [], { emote: 'e087', bg: '#dfe6f0' }),
  D('roll', '卷纸', 1, 1, { bamboo: 2 }, ['fly'], { emote: 'e033', bg: '#ffffff' }),
  D('pillow', '熊猫抱枕', 0, 4, { bamboo: 3 }, ['leap'], { emote: 'e075', bg: '#f0f0f0' }),
  D('alarm', '熊猫闹钟', 1, 1, { blood: 1 }, ['quill'], { emote: 'e014', bg: '#fff3c8' }),
  D('crown', '马桶王冠', 1, 2, { blood: 2 }, ['lead'], { emote: 'e120', bg: '#fff0b0' }),
  D('bamboo', '竹子', 0, 2, { bamboo: 1 }, ['quill'], { emote: 'e079', bg: '#d8f0c8' }),
];
const RARE: Def[] = [
  D('tvhead', '电视头小豆', 3, 4, { blood: 3 }, ['toxic'], { emote: 'e094', bg: '#cfe6ff' }),
  D('magic', '魔法熊猫', 2, 2, { blood: 2 }, ['fly', 'fork'], { emote: 'e113', bg: '#d6ccff' }),
  D('kimo', 'Kimo熊', 2, 6, { bamboo: 5 }, ['lives', 'leap'], { emote: 'e147', bg: '#ffffff' }),
  D('crowned', '厕所女王', 4, 2, { blood: 2 }, ['lead'], { emote: 'e069', bg: '#ffe0f0' }),
];
// 邮筒里粉丝来信解锁的牌（室外玩法：晚上翻邮筒，一封信解锁一张）
export const LETTER_CARDS: Def[] = [
  D('glowstick', '应援棒', 1, 1, { bamboo: 1 }, ['fly'], { icon: 'star', bg: '#ffe0f4' }),
  D('postcard', '明信片', 0, 3, { bamboo: 2 }, ['leap'], { icon: 'paper', bg: '#fff6e0' }),
  D('badge', '熊猫徽章', 2, 1, { blood: 1 }, ['quill'], { icon: 'panda', bg: '#eef2ff' }),
  D('fanletter', '手写长信', 2, 3, { blood: 2 }, ['lives'], { icon: 'heart', bg: '#ffe6e6' }),
];
// 小室的牌（猫和橘子）
const HERS: Def[] = [
  D('orange', '橘子', 0, 2, {}, [], { icon: 'orange', bg: '#fff1dc' }),
  D('paw', '猫爪', 2, 1, {}, [], { icon: 'cat', bg: '#ffe6d6' }),
  D('yarn', '毛线球', 1, 2, {}, [], { icon: 'heart', bg: '#ffe0ea' }),
  D('plane', '纸飞机', 1, 1, {}, ['fly'], { icon: 'play', bg: '#e6f2ff' }),
  D('fish', '小鱼干', 1, 1, {}, ['fork'], { icon: 'spread', bg: '#e6f8ff' }),
  D('band', '猫耳发箍', 1, 2, {}, ['lead'], { icon: 'cat', bg: '#fff2c4' }),
  D('box', '纸箱', 0, 3, {}, ['leap'], { icon: 'paw', bg: '#f2e2c8' }),
  D('bigcat', '大橘猫', 3, 4, {}, [], { icon: 'cat', bg: '#ffd8a8' }),
];
const herDef = (id: string) => HERS.find(d => d.id === id)!;
/** 小室每回合往排队区放什么：和《邪恶铭刻》的对手一样是一份写好的有限剧本——大多一回合一张、中间有空回合，
 *  剧本放完就不再出牌（以前最后一回合的「领头 + 大橘猫」会无限重复，豆沙牌摸完后必输） */
const PLAN: string[][] = [['paw'], ['orange'], [], ['yarn'], ['plane'], ['box'], [], ['fish', 'paw'], ['band'], [], ['bigcat']];

interface Unit { def: Def; hp: number; atk: number; obj: THREE.Group; mine: boolean; }
const LANES = 4;
const CW = 0.1, CH = 0.145;
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const wait = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
const div = (p: HTMLElement, s: string, h = '') => { const d = document.createElement('div'); d.style.cssText = s; d.innerHTML = h; p.appendChild(d); return d; };
const laneX = (i: number) => (i - 1.5) * 0.15;
const ROW_Z = { me: 0.1, her: -0.075, queue: -0.25 };

export class CarveGame {
  private g = new THREE.Group();
  private ui: HTMLDivElement; private tip: HTMLDivElement; private help: HTMLDivElement;
  private texCache = new Map<string, THREE.Texture>();
  private geo = new THREE.BoxGeometry(CW, 0.002, CH);
  private backMat: THREE.Material;
  // 状态
  private me: (Unit | null)[] = [null, null, null, null];
  private her: (Unit | null)[] = [null, null, null, null];
  private queue: (Unit | null)[] = [null, null, null, null];
  private hand: { def: Def; obj: THREE.Group }[] = [];
  private deck: Def[] = []; private cubs = 10;
  private bamboo = 0; private scale = 0; private turn = 0;
  private phase: 'pick' | 'draw' | 'play' | 'fight' | 'over' = 'pick';
  private selected = -1; private sacrifices: number[] = [];
  private hover: THREE.Object3D | null = null;
  private slots: THREE.Mesh[] = []; private deckObj!: THREE.Group; private cubObj!: THREE.Group; private bell!: THREE.Group; private beam!: THREE.Group; private weights: THREE.Mesh[] = [];
  private bambooObj!: THREE.Group;
  private ended = false;

  constructor(private host: HTMLElement, private table: CardTable, private onEnd: (won: boolean, me: number, her: number) => void, private mood?: (who: 0 | 1, m: 'idle' | 'happy' | 'sad' | 'think') => void) {
    ensureStyles();
    table.letterProps(false); table.plush.position.set(0.47, 0.062, -0.36);
    table.root.add(this.g);
    this.backMat = new THREE.MeshBasicMaterial({ map: this.backTex(), color: 0xcfcfcf });
    this.ui = div(host, 'position:absolute;inset:0;z-index:40;pointer-events:none;font-family:system-ui,sans-serif;user-select:none');
    this.tip = div(this.ui, 'position:absolute;left:50%;bottom:6%;transform:translateX(-50%);background:#fbf7ef;color:#4a3b33;padding:8px 16px;border-radius:12px;font:14px/1.5 "Klee One","KaiTi",serif;box-shadow:0 6px 20px rgba(0,0,0,.35);display:none;max-width:70vw;z-index:6');
    this.help = div(this.ui, 'position:absolute;left:50%;top:14px;transform:translateX(-50%);background:rgba(251,247,239,.93);color:#4a3b33;padding:7px 16px;border-radius:12px;font:15px/1.5 "Klee One","KaiTi",serif;box-shadow:0 4px 14px rgba(0,0,0,.35);white-space:nowrap');
    const ex = div(this.ui, 'position:absolute;right:16px;top:12px;width:36px;height:36px;border-radius:50%;background:rgba(0,0,0,.35);display:grid;place-items:center;cursor:pointer;pointer-events:auto',
      '<svg viewBox="0 0 20 20" width="16" height="16"><path d="M4 4l12 12M16 4L4 16" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/></svg>');
    ex.addEventListener('click', () => this.finish(false));
    const rules = div(this.ui, 'position:absolute;left:16px;top:12px;padding:6px 14px;border-radius:999px;background:rgba(0,0,0,.4);color:#fff;font:700 14px system-ui;cursor:pointer;pointer-events:auto', '规则');
    rules.addEventListener('click', () => this.showRules());
    this.buildTable();
    table.ext = { click: (ray, b) => this.click(ray, b), update: (dt, ray) => this.update(dt, ray) };
    this.start();
  }

  // ---------------- 卡面 ----------------
  private backTex() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 372; const x = c.getContext('2d')!;
    x.fillStyle = '#3a2a22'; x.fillRect(0, 0, 256, 372); x.strokeStyle = '#c9a77a'; x.lineWidth = 10; x.strokeRect(12, 12, 232, 348);
    x.fillStyle = '#c9a77a'; x.beginPath(); x.arc(128, 186, 50, 0, 7); x.fill(); x.fillStyle = '#3a2a22'; x.beginPath(); x.arc(100, 160, 16, 0, 7); x.arc(156, 160, 16, 0, 7); x.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  private cardTex(def: Def, atk = def.atk, hp = def.hp): THREE.Texture {
    const key = `${def.id}|${atk}|${hp}`;
    if (this.texCache.has(key)) return this.texCache.get(key)!;
    const c = document.createElement('canvas'); c.width = 256; c.height = 372; const x = c.getContext('2d')!;
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const paint = (img?: HTMLImageElement) => {
      x.fillStyle = '#f3e7cf'; x.fillRect(0, 0, 256, 372);
      x.strokeStyle = '#6a4a32'; x.lineWidth = 8; x.strokeRect(6, 6, 244, 360);
      x.fillStyle = '#4a3b33'; x.font = '900 30px "Klee One",system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(def.name, 128, 36, 220);
      // 费用（右上）：血滴 / 竹节
      for (let i = 0; i < def.blood; i++) { x.fillStyle = '#c8303c'; x.beginPath(); const cx = 222 - i * 24, cy = 72; x.moveTo(cx, cy - 12); x.quadraticCurveTo(cx + 10, cy + 2, cx, cy + 10); x.quadraticCurveTo(cx - 10, cy + 2, cx, cy - 12); x.fill(); }
      for (let i = 0; i < def.bamboo; i++) { x.fillStyle = '#5a9a4a'; x.fillRect(214 - i * 18, 60, 12, 26); x.fillStyle = '#3a7a2a'; x.fillRect(214 - i * 18, 70, 12, 3); }
      // 画
      x.fillStyle = def.art.bg; x.fillRect(22, 58, 212, 196);
      if (img) { const s = Math.min(200 / img.width, 190 / img.height); x.drawImage(img, 128 - img.width * s / 2, 156 - img.height * s / 2, img.width * s, img.height * s); }
      x.strokeStyle = '#6a4a32'; x.lineWidth = 4; x.strokeRect(22, 58, 212, 196);
      // 印记
      def.sigils.forEach((sg, i) => { x.fillStyle = '#4a3b33'; x.font = '800 22px "Klee One",system-ui'; x.fillText(SIGIL[sg].name, 128 + (i - (def.sigils.length - 1) / 2) * 80, 280); });
      // 攻击 / 血量
      x.font = '900 46px system-ui'; x.fillStyle = '#4a3b33'; x.textAlign = 'left'; x.fillText(String(atk), 26, 334);
      x.textAlign = 'right'; x.fillStyle = hp < def.hp ? '#c8303c' : '#4a3b33'; x.fillText(String(hp), 230, 334);
      x.font = '700 16px system-ui'; x.fillStyle = '#8a6a50'; x.textAlign = 'left'; x.fillText('攻', 28, 300); x.textAlign = 'right'; x.fillText('血', 228, 300);
      t.needsUpdate = true;
    };
    paint();
    const img = new Image(); img.crossOrigin = 'anonymous';
    img.onload = () => paint(img);
    img.src = def.art.emote ? emoteUrl(def.art.emote, false) : iconURL(def.art.icon!, 'none');
    this.texCache.set(key, t); return t;
  }
  private makeCard(def: Def): THREE.Group {
    const g = new THREE.Group();
    const front = new THREE.MeshBasicMaterial({ map: this.cardTex(def), color: 0xdedede });
    const edge = new THREE.MeshBasicMaterial({ color: 0xd8ccb4 });
    const m = new THREE.Mesh(this.geo, [edge, edge, front, this.backMat, edge, edge]); m.name = 'card'; (m as any).def = def;
    g.add(m); this.g.add(g); return g;
  }
  private refresh(u: Unit) { const m = u.obj.getObjectByName('card') as THREE.Mesh; ((m.material as THREE.Material[])[2] as THREE.MeshBasicMaterial).map = this.cardTex(u.def, u.atk, u.hp); }

  // ---------------- 桌面 ----------------
  private buildTable() {
    // 12 个格子：豆沙一排、小室一排、排队区一排
    const slotTex = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 186; const x = c.getContext('2d')!; x.strokeStyle = 'rgba(255,235,200,.55)'; x.lineWidth = 6; x.setLineDash([14, 10]); x.strokeRect(6, 6, 116, 174); const t = new THREE.CanvasTexture(c); return t; })();
    for (const [row, z] of [['me', ROW_Z.me], ['her', ROW_Z.her], ['queue', ROW_Z.queue]] as const) for (let i = 0; i < LANES; i++) {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(CW * 1.06, CH * 1.06), new THREE.MeshBasicMaterial({ map: slotTex, transparent: true, color: row === 'queue' ? 0x8899aa : 0xffffff, depthWrite: false }));
      s.rotation.x = -Math.PI / 2; s.position.set(laneX(i), 0.0015, z); s.userData = { row, lane: i }; this.g.add(s); if (row === 'me') this.slots.push(s);
    }
    // 牌堆和熊猫崽堆（左手边）
    this.deckObj = new THREE.Group(); this.cubObj = new THREE.Group();
    for (const [grp, z] of [[this.deckObj, 0.24], [this.cubObj, 0.06]] as const) {
      for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(this.geo, this.backMat); m.position.y = i * 0.003; grp.add(m); }
      grp.position.set(-0.42, 0.002, z); grp.rotation.y = 0.08; this.g.add(grp);
    }
    const cubTop = new THREE.Mesh(new THREE.PlaneGeometry(CW * 0.9, CH * 0.9), new THREE.MeshBasicMaterial({ map: this.cardTex(CUB), color: 0xdedede })); cubTop.rotation.x = -Math.PI / 2; cubTop.position.y = 0.016; this.cubObj.add(cubTop);
    // 铃（右手边）：点了结束回合
    this.bell = new THREE.Group();
    const gold = new THREE.MeshLambertMaterial({ color: 0xd8a840, emissive: 0x302008 });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.04, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), gold); dome.position.y = 0.02; this.bell.add(dome);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.02, 24), new THREE.MeshLambertMaterial({ color: 0x4a3328 })); base.position.y = 0.01; this.bell.add(base);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.008, 10, 8), gold); knob.position.y = 0.064; this.bell.add(knob);
    this.bell.position.set(0.42, 0, 0.24); this.g.add(this.bell);
    // 天平（右边靠里）：横梁往哪边歪就是谁占优
    const scale = new THREE.Group(); scale.position.set(0.42, 0, 0.0); this.g.add(scale);
    const wood = new THREE.MeshLambertMaterial({ color: 0x6a4630 });
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.16, 10), wood); post.position.y = 0.08; scale.add(post);
    this.beam = new THREE.Group(); this.beam.position.y = 0.16; scale.add(this.beam);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.008, 0.22), wood); this.beam.add(bar);
    for (const z of [-0.105, 0.105]) { const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.03, 0.01, 18), gold); pan.position.set(0, -0.05, z); this.beam.add(pan); const str = new THREE.Mesh(new THREE.CylinderGeometry(0.001, 0.001, 0.05, 4), wood); str.position.set(0, -0.025, z); this.beam.add(str); }
    for (let i = 0; i < 10; i++) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.012), new THREE.MeshLambertMaterial({ color: 0xc8303c })); w.visible = false; this.beam.add(w); this.weights.push(w); }
    // 竹子（攒下来的）
    this.bambooObj = new THREE.Group(); this.bambooObj.position.set(-0.42, 0, -0.12); this.g.add(this.bambooObj);
  }
  private layout() {
    const t = this.table;
    const place = (u: Unit | null, x: number, z: number) => { if (!u) return; u.obj.userData.tp = V3(x, 0.002, z); u.obj.userData.tq = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0)); };
    this.me.forEach((u, i) => place(u, laneX(i), ROW_Z.me));
    this.her.forEach((u, i) => place(u, laneX(i), ROW_Z.her));
    this.queue.forEach((u, i) => place(u, laneX(i), ROW_Z.queue));
    const n = this.hand.length;
    this.hand.forEach((h, i) => {
      const off = i - (n - 1) / 2, sel = i === this.selected;
      h.obj.userData.tp = V3(off * Math.min(0.1, 0.6 / Math.max(1, n)), 0.1 + (sel ? 0.035 : 0) - Math.abs(off) * 0.005, 0.44);
      h.obj.userData.tq = new THREE.Quaternion().setFromEuler(new THREE.Euler(1.0, 0, -off * 0.08));
    });
    // 天平
    // 砝码放在被压的一边（豆沙领先 → 小室那头，-z），那头要往下沉：绕 x 轴转负角
    this.beam.userData.tilt = -THREE.MathUtils.clamp(this.scale, -5, 5) * 0.09;
    const n2 = Math.min(10, Math.abs(this.scale));
    this.weights.forEach((w, i) => { w.visible = i < n2; w.position.set(0, -0.038 + Math.floor(i / 3) * 0.013, (this.scale > 0 ? -0.105 : 0.105) + (i % 3 - 1) * 0.014); });
    // 竹子
    while (this.bambooObj.children.length < this.bamboo) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.07, 8), new THREE.MeshLambertMaterial({ color: 0x5a9a4a })); b.rotation.z = Math.PI / 2; b.position.set(0, 0.006 + Math.floor(this.bambooObj.children.length / 3) * 0.013, (this.bambooObj.children.length % 3) * 0.016); this.bambooObj.add(b); }
    while (this.bambooObj.children.length > this.bamboo) this.bambooObj.remove(this.bambooObj.children[this.bambooObj.children.length - 1]);
    this.deckObj.visible = this.deck.length > 0; this.cubObj.visible = this.cubs > 0;
    void t;
  }

  // ---------------- 流程 ----------------
  private async start() {
    this.deck = shuffle([...MINE, ...LETTER_CARDS.filter(c => outdoor().carveUnlocks.includes(c.id))]);
    this.phase = 'pick';
    this.setHelp('开局前挑一张稀有牌带上');
    const rare = await this.pickRare();
    this.deck.push(rare); this.deck = shuffle(this.deck);
    for (let i = 0; i < 3; i++) this.drawMain();
    this.drawCub();
    this.herPlan();          // 小室先在排队区亮出第一张牌
    this.layout();
    this.beginMyTurn(true);
  }
  private pickRare(): Promise<Def> {
    return new Promise(res => {
      const ov = div(this.ui, 'position:absolute;inset:0;background:rgba(10,5,0,.6);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;pointer-events:auto;animation:vfade .3s');
      div(ov, 'color:#fff4e0;font:900 26px "Klee One",system-ui;text-shadow:0 2px 8px #000', '挑一张稀有牌加进牌组');
      const row = div(ov, 'display:flex;gap:18px');
      const opts = shuffle([...RARE]).slice(0, 3);
      for (const d of opts) {
        const c = div(row, 'width:170px;padding:12px;border-radius:14px;background:#f3e7cf;border:4px solid #6a4a32;color:#4a3b33;display:flex;flex-direction:column;align-items:center;gap:6px;cursor:pointer;transition:transform .12s;animation:cin .3s',
          this.cardHtml(d));
        c.addEventListener('mouseenter', () => { c.style.transform = 'translateY(-6px)'; });
        c.addEventListener('mouseleave', () => { c.style.transform = ''; });
        c.addEventListener('click', () => { ov.remove(); synthTone(880, 0.1, 'triangle', 0.05); res(d); });
      }
    });
  }
  private cardHtml(d: Def) {
    const cost = d.blood ? `<span style="color:#c8303c">${'●'.repeat(d.blood)} 血</span>` : d.bamboo ? `<span style="color:#3a7a2a">${'▮'.repeat(d.bamboo)} 竹子</span>` : '免费';
    const art = d.art.emote ? emoteUrl(d.art.emote, true) : iconURL(d.art.icon!, 'none');
    return `<div style="font:900 18px 'Klee One',system-ui">${d.name}</div><div style="width:110px;height:100px;background:${d.art.bg};border:3px solid #6a4a32;display:grid;place-items:center"><img src="${art}" style="max-width:100px;max-height:94px"/></div>
      <div style="font:700 13px system-ui">${cost}</div><div style="display:flex;gap:16px;font:900 20px system-ui"><span>攻 ${d.atk}</span><span>血 ${d.hp}</span></div>
      ${d.sigils.map(s => `<div style="font:12px/1.4 'Klee One',system-ui;text-align:center"><b>${SIGIL[s].name}</b>：${SIGIL[s].text}</div>`).join('')}`;
  }
  private drawMain() { const d = this.deck.pop(); if (!d) return false; this.addToHand(d, this.deckObj.position); return true; }
  private drawCub() { if (this.cubs <= 0) return false; this.cubs--; this.addToHand(CUB, this.cubObj.position); return true; }
  private addToHand(def: Def, from: THREE.Vector3) {
    const obj = this.makeCard(def); obj.position.copy(from).add(V3(0, 0.02, 0)); obj.quaternion.setFromEuler(new THREE.Euler(0, 0, Math.PI));
    this.hand.push({ def, obj }); synthTone(880, 0.05, 'square', 0.03);
    this.layout();
  }
  private beginMyTurn(first = false) {
    if (this.ended) return;
    this.turn++; this.selected = -1; this.sacrifices = [];
    this.mood?.(1, 'idle');
    if (first) { this.phase = 'play'; this.setHelp('点手牌打出去；打完摇右边的铃结束回合'); return; }
    if (!this.deck.length && this.cubs <= 0) { this.phase = 'play'; this.setHelp('牌都摸完了。打牌，或者摇铃'); return; }
    this.phase = 'draw';
    this.setHelp('摸一张：点左边的牌堆（主牌）或熊猫崽堆');
  }
  private setHelp(t: string) { this.help.textContent = t; }

  // ---------------- 点击 ----------------
  private pickables() {
    const list: THREE.Object3D[] = [];
    for (const h of this.hand) list.push(h.obj.getObjectByName('card')!);
    for (const u of [...this.me, ...this.her, ...this.queue]) if (u) list.push(u.obj.getObjectByName('card')!);
    list.push(...this.slots, ...this.deckObj.children, ...this.cubObj.children, ...this.bell.children, ...this.beam.children);
    return list;
  }
  private click(ray: THREE.Raycaster, button: number) {
    if (this.ended) return;
    if (button === 2) { this.cancel(); return; }
    if (button !== 0) return;
    const hit = ray.intersectObjects(this.pickables(), false)[0]?.object;
    if (!hit) return;
    // 摸牌
    if (this.phase === 'draw') {
      if (this.deckObj.children.includes(hit) && this.drawMain()) { this.phase = 'play'; this.setHelp('点手牌打出去；打完摇右边的铃结束回合'); }
      else if (this.cubObj.children.includes(hit) && this.drawCub()) { this.phase = 'play'; this.setHelp('点手牌打出去；打完摇右边的铃结束回合'); }
      return;
    }
    if (this.phase !== 'play') return;
    if (this.bell.children.includes(hit)) { this.ringBell(); return; }
    const hi = this.hand.findIndex(h => h.obj.getObjectByName('card') === hit);
    if (hi >= 0) { this.selectHand(hi); return; }
    if (this.selected < 0) return;
    const def = this.hand[this.selected].def;
    // 献祭：点自己场上的牌
    const mi = this.me.findIndex(u => u && u.obj.getObjectByName('card') === hit);
    if (mi >= 0 && def.blood > 0 && this.sacrifices.length < def.blood) {
      if (!this.sacrifices.includes(mi)) { this.sacrifices.push(mi); this.me[mi]!.obj.userData.marked = true; synthTone(330, 0.1, 'sine', 0.05); }
      if (this.sacrifices.length >= def.blood) this.setHelp('献祭够了：点一个空格（或刚献祭的位置）放下');
      return;
    }
    // 放下
    const slot = this.slots.indexOf(hit as THREE.Mesh);
    const lane = slot >= 0 ? slot : mi;
    if (lane >= 0) this.tryPlace(lane);
  }
  private selectHand(i: number) {
    const def = this.hand[i].def;
    this.clearMarks();
    if (this.selected === i) { this.selected = -1; this.layout(); this.setHelp('点手牌打出去；打完摇右边的铃结束回合'); return; }
    const myCount = this.me.filter(u => u).length;
    if (def.blood > myCount) { this.flashHelp(`要献祭 ${def.blood} 张牌，场上不够`); return; }
    if (def.bamboo > this.bamboo) { this.flashHelp(`要 ${def.bamboo} 根竹子，现在只有 ${this.bamboo} 根`); return; }
    this.selected = i; this.sacrifices = [];
    this.setHelp(def.blood ? `点场上 ${def.blood} 张自己的牌献祭（右键取消）` : '点一个空格放下（右键取消）');
    synthTone(660, 0.06, 'triangle', 0.04);
    this.layout();
  }
  private flashHelp(t: string) { const old = this.help.textContent; this.setHelp(t); synthTone(200, 0.12, 'square', 0.04); setTimeout(() => { if (this.help.textContent === t) this.setHelp(old ?? ''); }, 1600); }
  private cancel() { this.clearMarks(); this.selected = -1; this.sacrifices = []; this.layout(); if (this.phase === 'play') this.setHelp('点手牌打出去；打完摇右边的铃结束回合'); }
  private clearMarks() { for (const u of this.me) if (u) u.obj.userData.marked = false; }
  private async tryPlace(lane: number) {
    const h = this.hand[this.selected]; const def = h.def;
    if (this.sacrifices.length < def.blood) { this.flashHelp('先献祭够数'); return; }
    if (this.me[lane] && !this.sacrifices.includes(lane)) { this.flashHelp('这格有牌了'); return; }
    // 付费
    for (const i of this.sacrifices) {
      const u = this.me[i]!;
      if (u.def.sigils.includes('lives')) { u.obj.userData.marked = false; continue; }
      this.killUnit(u, true); this.me[i] = null;
    }
    if (this.me[lane]) { this.flashHelp('这格有牌了'); return; }
    this.bamboo -= def.bamboo;
    this.hand.splice(this.selected, 1); this.selected = -1; this.sacrifices = [];
    const u: Unit = { def, hp: def.hp, atk: def.atk, obj: h.obj, mine: true };
    this.me[lane] = u;
    synthNoise(0.08, 0.05, 2500, 1); synthTone(523, 0.1, 'triangle', 0.05);
    this.layout(); this.setHelp('点手牌打出去；打完摇右边的铃结束回合');
  }
  private killUnit(u: Unit, sacrificed = false) {
    const o = u.obj; o.userData.dying = 0.001;
    if (u.mine) { this.bamboo++; }
    setTimeout(() => this.g.remove(o), 500);
    if (!sacrificed) synthNoise(0.15, 0.06, 800, 1);
    else synthTone(220, 0.2, 'sine', 0.05, 110);
  }

  // ---------------- 战斗 ----------------
  private attackOf(row: (Unit | null)[], i: number) { const u = row[i]!; let a = u.atk; for (const j of [i - 1, i + 1]) if (row[j]?.def.sigils.includes('lead')) a++; return a; }
  private async strike(attRow: (Unit | null)[], defRow: (Unit | null)[], i: number, sign: 1 | -1) {
    const u = attRow[i]; if (!u) return;
    const atk = this.attackOf(attRow, i); if (atk <= 0) return;
    const targets = u.def.sigils.includes('fork') ? [i - 1, i + 1].filter(j => j >= 0 && j < LANES) : [i];
    for (const tl of targets) {
      if (!attRow[i]) return;
      // 冲过去
      u.obj.userData.lunge = { t: 0, dz: sign === 1 ? -0.06 : 0.06, dx: (tl - i) * 0.05 };
      await wait(180);
      const t = defRow[tl];
      const flies = u.def.sigils.includes('fly') && !(t && t.def.sigils.includes('leap'));
      if (!t || flies) {
        this.scale += sign * atk; synthTone(sign > 0 ? 660 : 330, 0.15, 'triangle', 0.06); this.layout();
        this.floatText(sign > 0 ? `+${atk}` : `-${atk}`, sign > 0 ? '#ffd25a' : '#ff6b6b', this.beam.getWorldPosition(V3()));
      } else {
        t.hp -= u.def.sigils.includes('toxic') ? 999 : atk; this.refresh(t); t.obj.userData.shake = 0.3;
        synthNoise(0.1, 0.06, 1500, 1);
        if (t.def.sigils.includes('quill')) { u.hp -= 1; this.refresh(u); u.obj.userData.shake = 0.3; }
        if (t.hp <= 0) { defRow[tl] = null; this.killUnit(t); }
        if (u.hp <= 0) { attRow[i] = null; this.killUnit(u); }
      }
      await wait(260);
      if (Math.abs(this.scale) >= 5) return;
    }
  }
  private async ringBell() {
    if (this.phase !== 'play') return;
    this.cancel(); this.phase = 'fight'; this.setHelp('……');
    this.bell.userData.ring = 0.5; synthTone(1568, 0.5, 'sine', 0.06); synthTone(2093, 0.4, 'sine', 0.03, undefined, 0.02);
    await wait(400);
    for (let i = 0; i < LANES; i++) { await this.strike(this.me, this.her, i, 1); if (this.checkEnd()) return; }
    this.mood?.(1, 'think');
    await wait(400);
    // 小室：排队区往前补，然后她的牌反击
    this.advanceQueue(); this.layout(); await wait(450);
    for (let i = 0; i < LANES; i++) { await this.strike(this.her, this.me, i, -1); if (this.checkEnd()) return; }
    this.herPlan(); this.layout();
    await wait(400);
    this.beginMyTurn();
  }
  private advanceQueue() {
    for (let i = 0; i < LANES; i++) if (!this.her[i] && this.queue[i]) { this.her[i] = this.queue[i]; this.queue[i] = null; }
  }
  /** 小室往排队区放下回合的牌：按计划，放在豆沙最强的那条路对面，或者空的地方 */
  private herPlan() {
    const ids = PLAN[this.turn] ?? [];
    for (const id of ids) {
      const free = [0, 1, 2, 3].filter(i => !this.queue[i]);
      if (!free.length) break;
      // 优先挡住豆沙攻击力最高、且对面没人的路
      free.sort((a, b) => ((this.me[b]?.atk ?? 0) - (this.her[b] ? 9 : 0)) - ((this.me[a]?.atk ?? 0) - (this.her[a] ? 9 : 0)) + (Math.random() - 0.5) * 0.5);
      const def = herDef(id);
      const obj = this.makeCard(def); obj.position.set(0.3, 0.12, -0.45); obj.quaternion.setFromEuler(new THREE.Euler(0, 0, 0));
      this.queue[free[0]] = { def, hp: def.hp, atk: def.atk, obj, mine: false };
    }
  }
  private checkEnd() {
    if (this.scale >= 5) { this.finish(true); return true; }
    if (this.scale <= -5) { this.finish(false); return true; }
    return false;
  }
  private floatText(t: string, color: string, world: THREE.Vector3) {
    const cam = (this.table as any).cam as THREE.Camera | null; if (!cam) return;
    const p = world.clone().project(cam); const r = this.host.getBoundingClientRect();
    const el = div(this.ui, `position:absolute;left:${(p.x + 1) / 2 * r.width}px;top:${(1 - p.y) / 2 * r.height}px;transform:translate(-50%,-50%);color:${color};font:900 30px system-ui;text-shadow:0 2px 6px #000;animation:vrise 1s forwards`, t);
    setTimeout(() => el.remove(), 1000);
  }

  // ---------------- 每帧 ----------------
  private update(dt: number, ray: THREE.Raycaster | null) {
    const a = Math.min(1, dt * 9);
    const all: Unit[] = [...this.me, ...this.her, ...this.queue].filter((u): u is Unit => !!u);
    const anim = (o: THREE.Group, sel = false) => {
      const tp = o.userData.tp as THREE.Vector3 | undefined, tq = o.userData.tq as THREE.Quaternion | undefined;
      if (!tp || !tq) return;
      const p = tp.clone();
      if (o.userData.marked) p.y += 0.02;
      const l = o.userData.lunge; if (l) { l.t += dt; const k = Math.sin(Math.min(1, l.t / 0.35) * Math.PI); p.z += l.dz * k; p.x += l.dx * k; p.y += 0.02 * k; if (l.t > 0.35) o.userData.lunge = null; }
      if (o.userData.shake > 0) { o.userData.shake -= dt; p.x += Math.sin(o.userData.shake * 80) * 0.006; }
      if (o === this.hover?.parent && !sel) p.y += 0.012;
      o.position.lerp(p, a); o.quaternion.slerp(tq, a);
    };
    for (const u of all) anim(u.obj);
    for (const [i, h] of this.hand.entries()) anim(h.obj, i === this.selected);
    for (const o of this.g.children) if (o.userData.dying) { o.userData.dying += dt; o.position.y -= dt * 0.1; o.scale.setScalar(Math.max(0.01, 1 - o.userData.dying * 2)); }
    // 铃、天平
    if (this.bell.userData.ring > 0) { this.bell.userData.ring -= dt; this.bell.rotation.z = Math.sin(this.bell.userData.ring * 60) * 0.12 * this.bell.userData.ring; }
    this.beam.rotation.x += ((this.beam.userData.tilt ?? 0) - this.beam.rotation.x) * Math.min(1, dt * 4);
    // 可以放的格子亮起来
    const def = this.selected >= 0 ? this.hand[this.selected]?.def : null;
    const ready = def && this.sacrifices.length >= def.blood;
    this.slots.forEach((s, i) => { const m = s.material as THREE.MeshBasicMaterial; m.color.set(ready && (!this.me[i] || this.sacrifices.includes(i)) ? 0xffd25a : 0xffffff); });
    // 悬停说明
    if (ray) {
      const hit = ray.intersectObjects(this.pickables(), false)[0]?.object ?? null;
      if (hit !== this.hover) {
        this.hover = hit;
        const d: Def | undefined = (hit as any)?.def;
        if (d) {
          const u = all.find(x => x.obj.getObjectByName('card') === hit);
          const cost = d.blood ? `献祭 ${d.blood}` : d.bamboo ? `竹子 ${d.bamboo}` : '免费';
          this.tip.innerHTML = `<b>${d.name}</b>　攻 ${u ? this.attackOf(u.mine ? this.me : this.her, (u.mine ? this.me : this.her).indexOf(u)) : d.atk} · 血 ${u ? u.hp : d.hp} · ${cost}${d.sigils.length ? '<br>' + d.sigils.map(s => `<b>${SIGIL[s].name}</b>：${SIGIL[s].text}`).join('<br>') : ''}${this.queue.includes(u ?? null) && u ? '<br><span style="opacity:.7">排队中：下回合上场</span>' : ''}`;
          this.tip.style.display = '';
        } else if (hit && this.bell.children.includes(hit)) { this.tip.innerHTML = '摇铃：结束回合，开打'; this.tip.style.display = ''; }
        else if (hit && this.deckObj.children.includes(hit)) { this.tip.innerHTML = `主牌堆：还剩 ${this.deck.length} 张`; this.tip.style.display = ''; }
        else if (hit && this.cubObj.children.includes(hit)) { this.tip.innerHTML = `熊猫崽堆：还剩 ${this.cubs} 只（0 费 0/1，拿来献祭）`; this.tip.style.display = ''; }
        else if (hit && this.beam.children.includes(hit)) { this.tip.innerHTML = `天平：${this.scale > 0 ? '豆沙' : this.scale < 0 ? '小室' : '谁都'}领先 ${Math.abs(this.scale)} 格（压到 5 格就赢）`; this.tip.style.display = ''; }
        else this.tip.style.display = 'none';
        (this.table as any).h.dom.style.cursor = hit ? 'pointer' : '';
      }
    }
  }

  private showRules() {
    const ov = div(this.ui, 'position:absolute;inset:0;background:rgba(10,5,0,.7);display:grid;place-items:center;pointer-events:auto;z-index:10;animation:vfade .25s');
    const box = div(ov, 'background:#fbf7ef;color:#4a3b33;border-radius:18px;padding:18px 22px;max-width:min(92vw,560px);max-height:84vh;overflow:auto;font:14px/1.6 "Klee One",system-ui;animation:cpop .3s');
    box.innerHTML = `<div style="font:900 22px 'Klee One',system-ui;text-align:center;margin-bottom:6px">熊猫铭刻</div>
      桌上 4 条路：下面一排是你的，上面一排是小室的，最上面一排是她<b>排队</b>的牌（下回合上场）。<br>
      ① 每回合先摸一张：主牌堆，或者熊猫崽堆（熊猫崽 0 费 0/1，用来献祭）。<br>
      ② 打牌要付费：<b style="color:#c8303c">血</b> = 献祭自己场上的牌；<b style="color:#3a7a2a">竹子</b> = 你的牌每死一张攒一根。<br>
      ③ 摇右边的铃结束回合：你的牌打对面同一条路，对面空着就打在天平上；然后小室的排队牌往前补，她的牌打你。<br>
      ④ 天平压到一边 <b>5 格</b>，谁就赢。<br><br>
      ${Object.values(SIGIL).map(s => `<b>${s.name}</b>：${s.text}`).join('<br>')}
      <div style="text-align:center;margin-top:10px"><span style="padding:6px 22px;border-radius:999px;background:#4a3b33;color:#fff;cursor:pointer" id="crb">知道了</span></div>`;
    box.querySelector('#crb')!.addEventListener('click', () => ov.remove());
  }

  private finish(won: boolean) {
    if (this.ended) return;
    this.ended = true; this.phase = 'over';
    this.mood?.(1, won ? 'sad' : 'happy');
    (won ? [523, 659, 784, 1046] : [392, 349, 330]).forEach((f, i) => synthTone(f, 0.25, 'triangle', 0.07, undefined, i * 0.1));
    const res = div(this.ui, 'position:absolute;inset:0;display:grid;place-items:center;background:rgba(20,14,30,.5);pointer-events:auto;animation:vfade .4s;z-index:20');
    div(res, 'color:#fff4e0;font:900 40px "Klee One",system-ui;text-shadow:0 4px 0 #8a4a2a,0 8px 20px #000;animation:cpop .5s', won ? '天平压向小室——你赢了！' : '天平压向你——小室赢了');
    setTimeout(() => this.close(won), 2400);
  }
  private close(won: boolean) {
    this.table.ext = null; this.table.letterProps(true); this.table.plush.position.set(0.3, 0.062, -0.34); this.table.root.remove(this.g);
    this.ui.remove();
    this.onEnd(won, won ? 1 : 0, won ? 0 : 1);
  }
  dispose() { this.ended = true; this.table.ext = null; this.table.letterProps(true); this.table.plush.position.set(0.3, 0.062, -0.34); this.table.root.remove(this.g); this.ui.remove(); }
}
function shuffle<T>(a: T[]) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
