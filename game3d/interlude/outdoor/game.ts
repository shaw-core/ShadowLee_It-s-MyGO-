// ============================================================
// 室外玩法总管：入口和传送、地铁和公交、天色模式、街上的彩蛋、各场景的小游戏
// 通过 villa（home.ts 的 Villa 实例）提供的方法注册互动点、显示查看文案、切场景
// 屏幕上只出现查看文案风格的短句和极少的图标 UI，不出现系统术语
// ============================================================
import * as THREE from 'three';
import { outdoor, saveOutdoor, SkyMode } from './state';
import { PLACE_ORIGIN, PlaceId, AreaId, UP_ORIGIN, FLOOR as F } from '../homeScene';
import { DOORS } from './placesFar';
import { synthTone, synthNoise } from '../../../core/audio';
import { score } from '../../../core/score';
import { LETTER_CARDS } from '../carve';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];

const CANS = [
  { id: 'peach', name: '白桃汽水', col: 0xffc8d6 }, { id: 'tea', name: '冰绿茶', col: 0x9ad08a }, { id: 'cola', name: '可乐', col: 0xd9432f },
  { id: 'coffee', name: '罐装咖啡', col: 0x8a5a3a }, { id: 'lemon', name: '柠檬苏打', col: 0xffe066 }, { id: 'calpis', name: '乳酸饮料', col: 0xf4f6ff },
] as const;
const RARE_CAN = { id: 'bluewhite', name: '蓝白包装的汽水', col: 0x5a9ae6 };
const SHOP_ITEMS = [
  { id: 'pudding', name: '布丁', spot: 'snack' }, { id: 'milk', name: '牛奶', spot: 'drink' }, { id: 'ice', name: '冰淇淋', spot: 'icecream' },
  { id: 'bread', name: '菠萝包', spot: 'bread' }, { id: 'chips', name: '薯片', spot: 'snack' }, { id: 'tea', name: '乌龙茶', spot: 'drink' },
] as const;
const CAPSULES = ['迷你熊猫', '小企鹅钥匙扣', '橘子挂件', '迷你马桶', '猫耳发箍', '小星星徽章', '电视头小豆', '迷你麦克风'];
const PRIZES = ['熊猫玩偶', '企鹅玩偶', '猫猫玩偶', '橘子抱枕'];
const SHELLS = ['樱花贝', '扇贝', '海螺', '宝贝螺', '玉黍螺'];
const OMIKUJI = [['大吉', '下一局十点半，豆沙多一个筹码。'], ['中吉', '今天适合出门走走。'], ['小吉', '吃到的布丁会比平时甜一点。'], ['吉', '平平安安，挺好。'], ['末吉', '晚点会有好事。'], ['凶', '……再抽一次就当没看见。']] as const;
const MODE_NAME: Record<SkyMode, string> = { dusk: '傍晚', night: '夜晚', rain: '雨天', festival: '夏日祭' };
const OUTDOOR_AREAS: AreaId[] = ['street', 'park', 'river', 'shrine', 'roof', 'beach', 'shotengai'];

type TrainState = 'away' | 'arriving' | 'open' | 'leaving';

export class OutdoorGame {
  /** 小游戏进行中：home.ts 会停掉移动 */
  lock = false;
  private ui: HTMLDivElement;
  private t = 0;
  // 列车 / 公交
  private train = { st: 'away' as TrainState, t: 6 };
  private bus = { st: 'away' as 'away' | 'coming' | 'wait' | 'going', t: 25, warned: false };
  private ticket = false;
  // 猫
  private cat = { idx: 0, hidden: 0 };
  // 闪灯摩斯
  private morse = { seq: [] as [boolean, number][], period: 0, hits: 0, lastPulse: -1 };
  // 快递冲刺
  private dash: { t: number; carrying: boolean } | null = null;
  private dashCool = 0;
  // 易拉罐
  private canVel: THREE.Vector3 | null = null; private canBounces = 0; private canFrom = new THREE.Vector3();
  // 便利店购物
  private shop: { list: string[]; got: string[]; iceT: number } | null = null;
  // 河边打水漂
  private skip: { phase: number; t: number } | null = null;
  // 秋千
  private swing: { amp: number; phase: number; dir: number; seat: THREE.Object3D } | null = null;
  // 海边
  private tide = 0; private shellT = 0;
  // 夏日祭烟花 / 雨
  private fireworks: THREE.Points[] = []; private fwT = 2;
  private rain: THREE.LineSegments | null = null;
  private stars: THREE.Points | null = null;
  // 音游
  private rhythm: { notes: number[]; t: number; score: number; combo: number; el: HTMLDivElement; lane: HTMLDivElement; bpm: number; hitAt: number } | null = null;
  // 抓娃娃
  private claw: { x: number; dir: number; target: number; el: HTMLDivElement; done: boolean } | null = null;
  private bgmOverride: string | null = null;
  private stageShow = 0;

  constructor(private v: any) {
    this.ui = document.createElement('div');
    this.ui.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:30;font-family:inherit';
    v.host.appendChild(this.ui);
    const st = document.createElement('style');
    st.textContent = `@keyframes odPop{from{transform:translate(-50%,-50%) scale(.85);opacity:0}to{transform:translate(-50%,-50%) scale(1);opacity:1}}
.od-pill{position:absolute;left:50%;transform:translateX(-50%);background:rgba(255,250,240,.94);color:#4a3b33;border:3px solid #4a3b33;border-radius:14px;padding:6px 14px;font-weight:800;font-size:15px;box-shadow:0 4px 0 #4a3b33}
.od-meter{position:absolute;left:50%;bottom:120px;transform:translateX(-50%);width:300px;height:22px;border:3px solid #4a3b33;border-radius:12px;background:#fffaf0;overflow:hidden;box-shadow:0 4px 0 #4a3b33}
.od-meter i{position:absolute;top:0;bottom:0;background:#ffd25a}
.od-meter b{position:absolute;top:-4px;bottom:-4px;width:6px;background:#e85d4a;border-radius:3px}`;
    this.ui.appendChild(st);
    this.buildMorse();
  }

  get musicHold() { return !!this.rhythm; }
  get busWaiting() { return this.bus.st === 'wait' && this.area === 'street'; }
  hint(t: string) { this.pill(t, 120, 2400); }
  private get area(): AreaId { return this.v.area; }
  private get me(): THREE.Vector3 { return this.v.dousha.object.position; }
  private card(s: string) { this.v.showCard(s); }
  private act() { this.v.oneShot('Interact', 0.7); }
  private near(p: THREE.Vector3, r: number) { return Math.hypot(this.me.x - p.x, this.me.z - p.z) < r && Math.abs(this.me.y - p.y) < 1.2; }
  private go(id: AreaId) {
    const pl = this.v.areas?.[id]?.place;
    if (pl) { this.v.goArea(id, pl.spawn.clone(), pl.yaw); return; }
    // 还没加载过：先按约定的落脚点去（每个场景 spawn 都在 ORIGIN 附近的同一相对位置）
    const sp = SPAWN[id as PlaceId]; if (sp) this.v.goArea(id, PLACE_ORIGIN[id as PlaceId].clone().add(sp[0]), sp[1]);
  }
  private pill(text: string, top = 90, ms = 2200) {
    const d = document.createElement('div'); d.className = 'od-pill'; d.style.top = top + 'px'; d.textContent = text; this.ui.appendChild(d);
    setTimeout(() => d.remove(), ms); return d;
  }
  private coin(n: number) { const o = outdoor(); o.wallet = Math.max(0, o.wallet + n); saveOutdoor(); }
  private pay(n: number): boolean {
    const o = outdoor(); if (o.wallet < n) { this.card(`熊猫币不够了（还剩 ${o.wallet} 枚）。和小室打几局十点半赢点回来吧。`); return false; }
    o.wallet -= n; saveOutdoor(); synthTone(1320, 0.06, 'square', 0.05); return true;
  }

  // ============================================================ 注册互动
  setup() {
    const v = this.v, o = outdoor();
    const inArea = (a: AreaId) => () => this.area === a && !this.lock && !v.carry;
    const placeSpot = (id: PlaceId, k: string) => () => v.areas?.[id]?.place?.spots[k] as THREE.Vector3 | undefined;
    const reg = (a: AreaId, posF: () => THREE.Vector3 | undefined, r: number, icon: string, ok: () => boolean, fn: () => void) => {
      const pos = new THREE.Vector3(0, -999, 0);
      v.extraTick.push(() => { if (this.area === a) { const p = posF(); if (p) pos.copy(p); } });
      v.inter(pos, r, icon, () => inArea(a)() && ok(), fn);
    };
    const X = (a: AreaId) => (k: string) => () => (a === 'street' ? v.areas?.street?.extras?.spots[k] : v.areas?.[a]?.place?.spots[k]) as THREE.Vector3 | undefined;

    // ---------------- 街道：去各处的入口 ----------------
    const st = X('street');
    reg('street', st('subway'), 1.4, 'play', () => true, () => this.go('subway'));
    reg('street', st('konbini'), 1.3, 'hand', () => true, () => this.go('konbini'));
    reg('street', st('park'), 1.6, 'play', () => true, () => this.go('park'));
    reg('street', st('river'), 1.3, 'play', () => true, () => this.go('river'));
    reg('street', st('shrine'), 1.4, 'play', () => true, () => this.go('shrine'));
    // 熊猫摆件（爪印尽头）
    reg('street', st('pandaFigure'), 0.9, 'panda', () => !outdoor().pandaFigure, () => {
      patchSave({ pandaFigure: true }); const f = v.areas?.street?.extras?.objs.pandaFigure; if (f) f.visible = false;
      this.card('爪印的尽头，公交站背后藏着一只小熊猫摆件。带回家放书架上吧。'); this.act(); synthTone(988, 0.12, 'triangle', 0.06); synthTone(1319, 0.16, 'triangle', 0.05, undefined, 0.1);
    });
    // 拍照点
    reg('street', st('photo'), 0.9, 'camera', () => true, () => this.photoSpot());
    // 会闪的路灯
    reg('street', st('flicker'), 1.5, 'light', () => !outdoor().morsePhoto, () => this.morsePress());
    // 流浪猫
    reg('street', () => { const c = v.areas?.street?.extras?.objs.cat; return c?.visible ? c.position : undefined; }, 1.3, 'cat', () => !outdoor().catHome && this.cat.hidden <= 0, () => this.petCat());
    // 公交：车停着的时候可以上车（去商店街）
    reg('street', st('busStop'), 1.6, 'play', () => this.bus.st === 'wait', () => this.rideBus());
    // 快递冲刺：门口贴着快递员的取件单
    reg('street', st('courier'), 1.0, 'paper', () => !this.dash && this.dashCool <= 0, () => this.startDash());
    reg('street', st('parcelEnd'), 1.0, 'paw', () => !!this.dash && !this.dash.carrying, () => { this.dash!.carrying = true; const p = v.areas.street.extras.objs.parcel; p.visible = false; this.card('找到了！快递员把箱子放在街尾的电线杆下。抱回家门口！'); this.act(); });
    // 易拉罐：踢
    reg('street', () => { const c = v.areas?.street?.extras?.objs.can; return c?.visible && !this.canVel ? c.position : undefined; }, 0.8, 'bang', () => true, () => this.kickCan());
    // 夏日祭摊位
    reg('street', st('goldfish'), 1.2, 'hand', () => outdoor().mode === 'festival', () => this.goldfish());
    reg('street', st('shooting'), 1.2, 'star', () => outdoor().mode === 'festival', () => this.shooting());

    // ---------------- 便利店 ----------------
    const kb = X('konbini');
    reg('konbini', kb('exit'), 1.0, 'play', () => true, () => this.backToStreet('konbini'));
    reg('konbini', kb('register'), 1.0, 'note', () => true, () => this.shopRegister());
    for (const k of ['snack', 'drink', 'icecream', 'bread'] as const) reg('konbini', kb(k), 1.0, 'hand', () => true, () => this.shopPick(k));
    reg('konbini', kb('oden'), 0.9, 'eye', () => true, () => { this.card('关东煮的锅咕嘟咕嘟冒着热气。萝卜看起来已经入味了。'); this.act(); });
    reg('konbini', kb('magazine'), 1.0, 'eye', () => true, () => { this.card(pick(['杂志架上有一本游戏杂志，封面是最近很火的音游。', '漫画周刊的新一期到了。小室追的那部好像要完结了。'])); this.act(); });
    reg('konbini', kb('cat'), 1.0, 'cat', () => isNight(), () => { this.card('门口的流浪猫又来讨吃的了。分它一点鱼肉肠吧。'); this.act(); synthTone(880, 0.1, 'sine', 0.04); synthTone(660, 0.14, 'sine', 0.04, undefined, 0.12); });

    // ---------------- 公园 ----------------
    const pk = X('park');
    reg('park', pk('exit'), 1.2, 'play', () => true, () => this.backToStreet('park'));
    reg('park', pk('swing'), 1.0, 'seat', () => !this.swing, () => this.startSwing());
    reg('park', pk('slide'), 1.0, 'play', () => true, () => this.slideDown());
    reg('park', pk('sand'), 1.3, 'hand', () => true, () => this.buildSand());
    reg('park', pk('wc'), 1.2, 'eye', () => true, () => { this.card('公园的公共厕所。……不知道为什么，看到马桶就想开播。'); this.act(); });
    reg('park', pk('bench'), 1.0, 'seat', () => true, () => this.sitLines(['长椅晒了一下午，还是暖的。', '刚才荡秋千的小孩被妈妈叫回家吃饭了。', '……下次拉小室一起来荡秋千。']));

    // ---------------- 河堤 ----------------
    const rv = X('river');
    reg('river', rv('exit'), 1.2, 'play', () => true, () => this.backToStreet('river'));
    reg('river', rv('skip'), 1.3, 'bang', () => !this.skip, () => this.startSkip());
    reg('river', rv('bench'), 1.1, 'seat', () => true, () => this.sitLines(isNight() ? ['河面上有萤火虫一闪一闪的。', '……小时候以为萤火虫是掉下来的星星。', '回去跟小室说，她肯定说我幼稚。'] : ['夕阳把河面染成了橘子色。', '对岸的电车一节一节亮起灯。', '……这种时候，好像什么都不用想。']));

    // ---------------- 神社 ----------------
    const sh = X('shrine');
    reg('shrine', sh('exit'), 1.2, 'play', () => true, () => this.backToStreet('shrine'));
    reg('shrine', sh('temizu'), 1.1, 'hand', () => true, () => { this.card('先洗左手，再洗右手，再漱口——小室教的，一步都不能错。'); this.act(); synthNoise(0.5, 0.04, 2400, 1); });
    reg('shrine', sh('bell'), 1.4, 'bang', () => true, () => this.ringBell());
    reg('shrine', sh('omikuji'), 1.1, 'star', () => true, () => this.drawOmikuji());
    reg('shrine', sh('ema'), 1.2, 'heart', () => true, () => this.hangEma());
    reg('shrine', sh('tree'), 1.6, 'eye', () => true, () => { this.card('系着注连绳的老树。树洞里好像有只松鼠探了下头。'); this.act(); });

    // ---------------- 晾衣台 ----------------
    const rf = X('roof');
    reg('roof', rf('exit'), 0.9, 'window', () => true, () => this.v.goArea('up', UP_ORIGIN.clone().add(V(-0.4, 0, -4.6)), Math.PI));
    reg('roof', rf('cushion'), 0.9, 'seat', () => true, () => this.slideshow());
    reg('roof', rf('laundry'), 1.0, 'eye', () => true, () => { this.card('晾着的宝蓝外套和奶油毛衣，被风吹得一晃一晃。'); this.act(); });

    // ---------------- 地铁站 ----------------
    const sb = X('subway');
    reg('subway', sb('exit'), 1.2, 'play', () => true, () => this.backToStreet('subway'));
    reg('subway', sb('ticket'), 1.2, 'paper', () => !this.ticket, () => this.buyTicket());
    reg('subway', sb('board'), 1.2, 'eye', () => true, () => { this.card(this.train.st === 'open' ? '列车已经进站了，快上车！' : '时刻屏上一排橙色和绿色的小灯在跑。下一班快到了。'); this.act(); });
    for (let i = 0; i < DOORS.length; i++) reg('subway', sb('door' + i), 1.2, 'play', () => this.train.st === 'open', () => this.boardTrain());

    // ---------------- 商店街 ----------------
    const sg = X('shotengai');
    reg('shotengai', sg('exit'), 1.3, 'play', () => true, () => this.rideHome());
    reg('shotengai', sg('claw1'), 1.0, 'hand', () => !this.claw, () => this.startClaw());
    reg('shotengai', sg('claw2'), 1.0, 'hand', () => !this.claw, () => this.startClaw());
    reg('shotengai', sg('taiyaki'), 1.2, 'hand', () => true, () => { if (!this.pay(1)) return; this.v.oneShot('Consume', 1.6); this.card(pick(['刚出炉的鲷鱼烧，红豆馅烫得要命。', '这次买的是奶油馅的。……下次给小室也带一个。'])); });
    reg('shotengai', sg('gacha'), 1.2, 'star', () => true, () => this.capsule());
    reg('shotengai', sg('records'), 1.2, 'note', () => true, () => this.records());
    reg('shotengai', sg('cafe'), 1.2, 'eye', () => true, () => { this.card('咖啡店橱窗里摆着熊猫拉花的样品照。'); this.act(); });
    reg('shotengai', sg('panda'), 1.2, 'eye', () => true, () => { this.card('熊猫周边专卖店……墨镜熊猫款居然卖光了。'); this.act(); });

    // ---------------- 海边 ----------------
    const bc = X('beach');
    reg('beach', bc('exit'), 1.3, 'play', () => true, () => this.rideHome());
    reg('beach', bc('vending'), 1.2, 'hand', () => true, () => this.gacha(false));
    reg('beach', bc('tower'), 1.4, 'eye', () => true, () => { this.card('救生瞭望台。今天的救生员已经下班了。'); this.act(); });
    reg('beach', bc('reef'), 2.0, 'eye', () => true, () => { this.card('退潮的时候才走得到的小礁石。石头缝里有只小螃蟹横着跑了。'); this.act(); });
    for (let i = 0; i < 6; i++) reg('beach', () => { const s = v.areas?.beach?.place?.objs['shell' + i]; return s?.visible ? s.getWorldPosition(new THREE.Vector3()) : undefined; }, 0.8, 'hand', () => true, () => this.takeShell(i));

    // ---------------- 电玩城 ----------------
    const ac = X('arcade');
    reg('arcade', ac('exit'), 1.2, 'play', () => true, () => this.rideHome());
    reg('arcade', ac('taiko'), 1.2, 'note', () => !this.rhythm, () => this.startRhythm('taiko'));
    reg('arcade', ac('rhythm'), 1.2, 'note', () => !this.rhythm, () => this.startRhythm('rhythm'));
    reg('arcade', ac('pusher'), 1.3, 'star', () => true, () => this.pusher());
    reg('arcade', ac('claw'), 1.4, 'hand', () => !this.claw, () => this.startClaw());
    reg('arcade', ac('puri'), 1.3, 'camera', () => true, () => this.snapPhoto('大头贴机里，豆沙对着镜头比了个耶。'));

    // ---------------- Livehouse 后台 ----------------
    const bs = X('backstage');
    reg('backstage', bs('exit'), 1.2, 'play', () => true, () => this.rideHome());
    reg('backstage', bs('mirror'), 1.2, 'eye', () => true, () => { this.card('化妆镜一圈灯泡亮得晃眼。镜子里的人看起来有点紧张。'); this.act(); });
    reg('backstage', bs('sofa'), 1.2, 'seat', () => true, () => this.sitLines(['休息室的沙发塌下去一块。', '桌上留着上一组乐队喝剩的水。', '……深呼吸。没事的。']));
    reg('backstage', bs('desk'), 1.0, 'eye', () => true, () => { this.card('调音台上一排推子，旁边贴着手写的歌单。'); this.act(); });
    reg('backstage', bs('rack'), 1.0, 'eye', () => true, () => { this.card('衣架上挂着演出服，宝蓝色那件是豆沙的尺码。'); this.act(); });
    reg('backstage', bs('stageDoor'), 1.2, 'mic', () => this.stageShow <= 0, () => this.goOnStage());

    // ---------------- 终点站 ----------------
    const tm = X('terminus');
    reg('terminus', tm('door'), 1.2, 'play', () => true, () => this.leaveTerminus());
    reg('terminus', tm('door2'), 1.2, 'play', () => true, () => this.leaveTerminus());
    reg('terminus', tm('board'), 1.2, 'eye', () => true, () => { this.card('时刻屏上的字一跳一跳的，怎么看都看不清是哪一站。'); this.act(); });

    // ---------------- 卧室：日历切换天色 + 窗户爬出去 ----------------
    v.inter(UP_ORIGIN.clone().add(V(-2.0, 0, -7.1)), 0.9, 'note', () => this.area === 'up', () => this.cycleMode());
    v.inter(UP_ORIGIN.clone().add(V(0.1, 0, -4.3)), 0.7, 'window', () => this.area === 'up' && !v.carry, () => { this.card('推开窗户，从这里可以爬到屋顶的晾衣台。'); setTimeout(() => this.go('roof'), 700); });
    // 床头柜上的随身听：按 E 打开随身听面板（和游戏里按 M 一样）
    v.inter(UP_ORIGIN.clone().add(V(1.55, 0, -4.15)), 0.8, 'phones', () => this.area === 'up' && !v.carry, () => { this.act(); window.dispatchEvent(new Event('walkman:open')); this.card('拿起床头的随身听，戴上耳机。（也可以随时按 M）'); });
    void o;
  }

  // ============================================================ 天色模式
  private cycleMode() {
    const order: SkyMode[] = ['dusk', 'night', 'rain', 'festival'];
    const o = outdoor(); o.mode = order[(order.indexOf(o.mode) + 1) % order.length]; saveOutdoor();
    this.card(({ dusk: '日历翻回今天：外面是傍晚。', night: '天黑了。路灯和窗户一盏盏亮起来。', rain: '外面下起了雨。出门记得……算了，淋一点也没事。', festival: '日历上圈着的夏日祭就是今晚！街上挂满了灯笼。' } as Record<SkyMode, string>)[o.mode]);
    this.act(); synthTone(784, 0.08, 'triangle', 0.05);
  }
  /** home.ts 的 applyAreaLights 之后调用：按场景类型和天色调整灯光、雾、天空 */
  private timers: ReturnType<typeof setTimeout>[] = [];
  private later(f: () => void, ms: number) { this.timers.push(setTimeout(f, ms)); }
  /** 换场景时把进行中的小游戏收掉 */
  private cleanup() {
    this.timers.forEach(clearTimeout); this.timers = [];
    if (this.stageShow > 0) { this.stageShow = 0; this.v.camOverride = null; }
    this.rhythm?.el.remove(); this.rhythm = null; this.claw?.el.remove(); this.claw = null;
    this.meter(false); this.skip = null; if (this.swing) { this.swing.seat.rotation.x = 0; this.swing = null; }
    this.lock = false;
  }
  applyArea(id: AreaId) {
    this.cleanup();
    const v = this.v, mode = outdoor().mode;
    const pl = v.areas?.[id]?.place;
    const outdoorArea = OUTDOOR_AREAS.includes(id);
    const skyMat = v.skyMat as THREE.MeshBasicMaterial | undefined;
    if (skyMat) skyMat.color.setRGB(1, 1, 1);
    if (pl?.profile === 'indoor') {
      v.hemi.intensity = 0.3; v.fill.intensity = 0.45; v.sun.intensity = 0;
    } else if (pl) {
      v.hemi.intensity = 0.5; v.fill.intensity = 0.55; v.sun.intensity = 1.4;
    }
    if (pl?.fog) v.scene.fog = new THREE.Fog(pl.fog[0], pl.fog[1], pl.fog[2]);
    // 天色
    if (outdoorArea && mode !== 'dusk') {
      const night = mode === 'night' || mode === 'festival';
      if (night) { v.hemi.intensity = 0.22; v.hemi.color.set(0x7080c0); v.sun.intensity = 0.35; v.sun.color.set(0x9ab0ff); v.fill.intensity = 0.5; v.scene.fog = new THREE.Fog(0x1c2036, 16, 70); skyMat?.color.setRGB(0.1, 0.12, 0.28); }
      else { v.hemi.intensity = 0.5; v.hemi.color.set(0xc0c8d8); v.sun.intensity = 0.45; v.sun.color.set(0xd0d8e8); v.fill.intensity = 0.55; v.scene.fog = new THREE.Fog(0x8e96a4, 10, 48); skyMat?.color.setRGB(0.55, 0.58, 0.64); }
    } else { v.hemi.color.set(0xd8e0ff); v.sun.color.set(0xffd8b4); }
    // 整体曝光：夜里压暗（路灯、窗户、灯笼这些 HDR 高光照样会发光）
    if (v.baseExposure === undefined) v.baseExposure = v.renderer.toneMappingExposure;
    v.renderer.toneMappingExposure = v.baseExposure * (outdoorArea ? ({ dusk: 1, night: 0.62, festival: 0.7, rain: 0.86 } as Record<SkyMode, number>)[mode] : 1);
    // 场景里跟天色有关的东西
    const night = isNight();
    const root: THREE.Object3D | undefined = v.areas?.[id]?.root;
    root?.traverse((o2: THREE.Object3D) => {
      const l = o2 as THREE.PointLight;
      if (l.isPointLight && outdoorArea) { if (l.userData.base === undefined) l.userData.base = l.intensity; l.intensity = l.userData.base * (night ? 2.2 : mode === 'rain' ? 1.4 : 1); }
      const m = (o2 as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined;
      if (m && m.userData?.night) m.color.setRGB(night ? 0.62 : mode === 'rain' ? 0.8 : 1, night ? 0.6 : mode === 'rain' ? 0.82 : 1, night ? 0.78 : mode === 'rain' ? 0.88 : 1);
    });
    const ex = v.areas?.street?.extras; if (ex) ex.festival.visible = mode === 'festival';
    const ff = v.areas?.river?.place?.objs.ff; if (ff) ff.visible = night;
    const stars = v.areas?.roof?.place?.objs.stars; if (stars) stars.visible = night && mode !== 'rain';
    const kcat = v.areas?.konbini?.place?.objs.cat; if (kcat) kcat.visible = night;
    // 捡回来的熊猫摆件放在卧室书架顶上
    if (id === 'up' && outdoor().pandaFigure && root && !root.userData.pandaFig) {
      const f = (v.areas.street?.extras?.objs.pandaFigure as THREE.Object3D | undefined)?.clone() ?? new THREE.Mesh(new THREE.SphereGeometry(0.1), new THREE.MeshToonMaterial({ color: 0xffffff }));
      f.visible = true; f.position.copy(UP_ORIGIN).add(V(1.4, 1.72, -8.42)); f.scale.setScalar(0.8); root.add(f); root.userData.pandaFig = true;
    }
    // 雨：跟着镜头的雨丝
    if (outdoorArea && mode === 'rain') this.ensureRain(); else if (this.rain) this.rain.visible = false;
    // 夜空的星星（跟着镜头）
    if (!this.stars) {
      const n = 700, p = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, e = 0.12 + Math.random() * 1.2, r = 120; p.set([Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r], i * 3); }
      this.stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(p, 3)), new THREE.PointsMaterial({ color: new THREE.Color(1.5, 1.5, 1.7), size: 1.1, sizeAttenuation: false, toneMapped: false, fog: false, transparent: true }));
      this.stars.frustumCulled = false; v.scene.add(this.stars);
    }
    this.stars.visible = outdoorArea && night;
  }
  private ensureRain() {
    if (!this.rain) {
      const n = 1400, p = new Float32Array(n * 6);
      for (let i = 0; i < n; i++) { const x = (Math.random() - 0.5) * 30, y = Math.random() * 14, z = (Math.random() - 0.5) * 30; p.set([x, y, z, x + 0.03, y - 0.45, z], i * 6); }
      this.rain = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(p, 3)), new THREE.LineBasicMaterial({ color: 0xcad6e6, transparent: true, opacity: 0.45 }));
      this.rain.frustumCulled = false; this.v.scene.add(this.rain);
    }
    this.rain.visible = true;
  }
  bgmFor(id: AreaId): string | null {
    if (this.bgmOverride && id === 'shotengai') return this.bgmOverride;
    const mode = outdoor().mode;
    if (id === 'terminus') return 'terminus';
    if (id === 'arcade') return 'arcade';
    if (id === 'backstage') return this.stageShow > 0 ? 'stream_title' : 'night_walk';
    if (id === 'shrine') return mode === 'festival' ? 'festival' : 'card_hanami';
    if (id === 'shotengai') return 'card_letter';
    if (id === 'konbini' || id === 'subway') return 'interlude';
    if (OUTDOOR_AREAS.includes(id)) return mode === 'festival' ? 'festival' : mode === 'dusk' ? 'outdoor' : 'night_walk';
    return null;
  }

  /** E 键：小游戏进行中由这里接住 */
  onPress(): boolean {
    if (this.rhythm) { this.rhythmHit(); return true; }
    if (this.claw && !this.claw.done) { this.clawDrop(); return true; }
    if (this.skip) { this.throwStone(); return true; }
    if (this.swing) { this.swingPress(); return true; }
    return false;
  }

  // ============================================================ 每帧
  tick(dt: number) {
    this.t += dt;
    const v = this.v, a = this.area;
    const pl = v.areas?.[a]?.place; pl?.anim?.(dt, this.t);
    if (this.stars?.visible) this.stars.position.copy(v.camera.position);
    if (this.rain?.visible) { this.rain.position.set(v.camera.position.x, 0, v.camera.position.z); const p = this.rain.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i += 2) { let y = p.getY(i) - dt * 14; if (y < 0) y += 14; p.setY(i, y); p.setY(i + 1, y - 0.45); } p.needsUpdate = true; }
    if (a === 'street') this.tickStreet(dt);
    if (a === 'subway') this.tickTrain(dt);
    if (a === 'beach') this.tickBeach(dt);
    if (a === 'park') this.tickSwing(dt);
    if (a === 'river') this.tickSkip(dt);
    if (a === 'terminus') this.tickTerminus(dt);
    if (a === 'backstage') this.tickStage(dt);
    if (this.rhythm) this.tickRhythm(dt);
    if (this.claw) this.tickClaw(dt);
    if (this.shop && this.shop.got.includes('ice')) { this.shop.iceT -= dt; if (this.shop.iceT <= 0) { this.shop.got = this.shop.got.filter(x => x !== 'ice'); this.card('……冰淇淋化掉了。重新拿一个，这次跑快点。'); this.shop.iceT = 9999; } }
    if (outdoor().mode === 'festival' && OUTDOOR_AREAS.includes(a)) this.tickFireworks(dt);
    else this.fireworks.forEach(f => f.visible = false);
    if (this.dashCool > 0) this.dashCool -= dt;
  }

  // ---------------- 街道 ----------------
  private tickStreet(dt: number) {
    const ex = this.v.areas?.street?.extras; if (!ex) return;
    const o = outdoor();
    // 猫：没跟回家就在街上的几处轮流待着；跑过去会吓跑
    const cat = ex.objs.cat as THREE.Group;
    if (o.catHome) cat.visible = false;
    else {
      if (this.cat.hidden > 0) { this.cat.hidden -= dt; cat.visible = false; if (this.cat.hidden <= 0) { this.cat.idx = (this.cat.idx + 1 + Math.floor(Math.random() * 3)) % ex.catSpots.length; } }
      else {
        const sp = ex.catSpots[this.cat.idx]; cat.visible = true; cat.position.copy(sp);
        cat.rotation.y = Math.atan2(this.me.x - sp.x, this.me.z - sp.z) * 0.3;
        (cat.userData.tail as THREE.Object3D).rotation.z = Math.sin(this.t * 2.2) * 0.4;
        (cat.userData.head as THREE.Object3D).rotation.y = Math.sin(this.t * 0.7) * 0.3;
        const running = this.v.keys.has('ShiftLeft') || this.v.keys.has('ShiftRight');
        const d = Math.hypot(this.me.x - sp.x, this.me.z - sp.z);
        if (running && d < 3.2) { this.cat.hidden = 18; synthTone(1100, 0.08, 'sawtooth', 0.03, 700); this.pill('猫被吓跑了……走慢一点过去', 120); }
      }
    }
    // 熊猫摆件
    const fig = ex.objs.pandaFigure; if (fig) fig.visible = !o.pandaFigure;
    // 闪灯
    this.tickMorse(dt, ex);
    // 公交
    this.tickBus(dt, ex);
    // 快递冲刺
    if (this.dash) this.tickDash(dt, ex);
    // 易拉罐
    if (this.canVel) this.tickCan(dt, ex);
    // 捞金鱼游动
    const fish = ex.objs.fish?.userData.list as THREE.Object3D[] | undefined;
    if (fish && ex.festival.visible) fish.forEach((f, i) => { f.position.set(-11.6 + Math.sin(this.t * 0.9 + i * 1.7) * 0.6, 1.17, -5.35 + Math.cos(this.t * 1.1 + i) * 0.22); f.rotation.y = this.t + i; });
  }

  // ---------------- 公交（最后一班车）----------------
  private tickBus(dt: number, ex: any) {
    const bus = ex.objs.bus as THREE.Group, door = ex.objs.busDoor as THREE.Object3D, light = ex.objs.busLight as THREE.PointLight;
    const b = this.bus; b.t -= dt;
    const STOP = -5.2 - 2.6;   // 车门对准站牌
    if (b.st === 'away') { bus.position.z = -40; light.intensity = 0; if (b.t <= 0) { b.st = 'coming'; b.t = 7; b.warned = false; } }
    if (b.st === 'coming') {
      const k = 1 - Math.max(0, b.t) / 7; bus.position.z = -40 + (STOP + 40) * (1 - Math.pow(1 - k, 2)); light.intensity = 2.2;
      if (!b.warned) { b.warned = true; this.pill('公交车来了！30 秒内跑到站牌上车', 90, 3000); synthTone(523, 0.1, 'square', 0.05); synthTone(659, 0.12, 'square', 0.05, undefined, 0.14); }
      if (b.t <= 0) { b.st = 'wait'; b.t = 23; door.position.z = 3.6; synthNoise(0.4, 0.05, 900, 1); }
    }
    if (b.st === 'wait') { if (b.t <= 0) { b.st = 'going'; b.t = 5; door.position.z = 2.6; if (this.near(new THREE.Vector3(-4.2, 0, -5.2), 25)) this.card('……没赶上。下一班要等好一会儿了。'); } }
    if (b.st === 'going') { const k = 1 - Math.max(0, b.t) / 5; bus.position.z = STOP + (60) * k * k; if (b.t <= 0) { b.st = 'away'; b.t = 60; } }
  }
  private rideBus() {
    this.bus.st = 'going'; this.bus.t = 5;
    this.card('赶上了！刷卡上车，坐到商店街。'); synthTone(880, 0.08, 'square', 0.05);
    setTimeout(() => this.go('shotengai'), 900);
  }

  // ---------------- 地铁 ----------------
  private tickTrain(dt: number) {
    const pl = this.v.areas?.subway?.place; if (!pl) return;
    const train = pl.objs.train as THREE.Group, head = pl.objs.head as THREE.PointLight;
    const s = this.train; s.t -= dt;
    const doorOpen = (k: number) => {
      for (const c of train.children) for (const d of (c.userData.doors ?? []) as THREE.Mesh[]) d.position.x = d.userData.x0 + d.userData.s * 0.55 * k;
      for (let i = 0; i < 12; i++) { const d = pl.objs['psd' + i] as THREE.Mesh | undefined; if (d) d.position.x = d.userData.x0 + d.userData.s * 0.75 * k; }
    };
    if (s.st === 'away') { train.position.x = -60; head.intensity = 0; doorOpen(0); if (s.t <= 0) { s.st = 'arriving'; s.t = 5; synthNoise(2.5, 0.05, 300, 1); } }
    if (s.st === 'arriving') { const k = 1 - Math.max(0, s.t) / 5; train.position.x = -60 * Math.pow(1 - k, 2.2); head.intensity = 3; if (s.t <= 0) { s.st = 'open'; s.t = 12; synthTone(988, 0.15, 'sine', 0.05); synthTone(784, 0.2, 'sine', 0.05, undefined, 0.18); } }
    if (s.st === 'open') { doorOpen(Math.min(1, (12 - s.t) * 2, s.t * 2)); if (s.t <= 0) { s.st = 'leaving'; s.t = 4; doorOpen(0); synthNoise(2, 0.05, 260, 1); } }
    if (s.st === 'leaving') { const k = 1 - Math.max(0, s.t) / 4; train.position.x = 60 * k * k; if (s.t <= 0) { s.st = 'away'; s.t = 9; } }
  }
  private buyTicket() {
    const o = outdoor();
    if (o.icCard) { this.ticket = true; this.card('刷熊猫交通卡，叮——不用买票了。'); synthTone(1568, 0.08, 'sine', 0.05); return; }
    if (!this.pay(1)) return;
    this.ticket = true; this.act(); this.card(`买了一张车票（1 枚熊猫币，还剩 ${o.wallet} 枚）。`);
  }
  private boardTrain() {
    if (!this.ticket && !outdoor().icCard) { this.card('没票……先去售票机买一张。'); return; }
    this.lock = true;
    const dests: [PlaceId, string, string][] = [['shotengai', '商店街', 'capsule'], ['beach', '海边', 'wave'], ['arcade', '电玩城', 'star'], ['backstage', 'Livehouse', 'note']];
    const box = document.createElement('div');
    box.style.cssText = 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:flex;gap:16px;pointer-events:auto;animation:odPop .25s';
    dests.forEach(([id, name], i) => {
      const b = document.createElement('button');
      b.style.cssText = `width:120px;height:120px;border-radius:18px;border:4px solid #4a3b33;background:${['#ffd25a', '#7ac8ff', '#ff9ac8', '#b388eb'][i]};color:#4a3b33;font-weight:900;font-size:17px;box-shadow:0 6px 0 #4a3b33;cursor:pointer`;
      b.textContent = name; b.onclick = () => { box.remove(); this.ride(id); };
      box.appendChild(b);
    });
    this.ui.appendChild(box);
    const esc = (e: KeyboardEvent) => { if (e.code === 'Escape') { box.remove(); this.lock = false; removeEventListener('keydown', esc); } };
    addEventListener('keydown', esc);
  }
  /** 坐车：一段黑屏 + 车厢声；有时候会坐过站 */
  private ride(to: PlaceId) {
    const o = outdoor();
    this.ticket = false; this.lock = false;
    o.rides++;
    const sleep = (!o.terminusSeen && o.rides >= 4) || Math.random() < 0.12;
    const dest: PlaceId = sleep ? 'terminus' : to;
    if (o.rides === 3 && !o.icCard) { o.icCard = true; setTimeout(() => this.card('坐满三站，站务员送了一张熊猫交通卡！以后坐车都不用买票了。'), 2600); }
    saveOutdoor();
    const f = this.v.flashEl as HTMLDivElement; f.style.background = '#14121a'; f.style.display = ''; f.style.opacity = '1'; f.style.transition = 'opacity .5s';
    for (let i = 0; i < 6; i++) synthNoise(0.5, 0.035, 220 + (i % 2) * 60, 1, i * 0.45);
    if (sleep) setTimeout(() => this.pill('……车厢晃啊晃，眼皮越来越重……', 200, 2200), 600);
    setTimeout(() => { this.go(dest); }, sleep ? 2600 : 1600);
  }
  /** 从远处回家：坐车回到家门口那站 */
  private rideHome() {
    const f = this.v.flashEl as HTMLDivElement; f.style.background = '#14121a'; f.style.display = ''; f.style.opacity = '1';
    for (let i = 0; i < 4; i++) synthNoise(0.5, 0.035, 240, 1, i * 0.45);
    this.train.st = 'open'; this.train.t = 10;
    setTimeout(() => { const pl = this.v.areas?.subway?.place; const p = pl ? pl.spots.arrive.clone() : PLACE_ORIGIN.subway.clone().add(V(2.25, -2, -1)); this.v.goArea('subway', p, Math.PI); }, 1300);
  }
  private backToStreet(from: PlaceId) {
    const exits: Partial<Record<PlaceId, [THREE.Vector3, number]>> = {
      subway: [V(15.2, 0, -17.2), -Math.PI / 2], konbini: [V(-14.6, 0, -8.6), Math.PI / 2], park: [V(-0.3, 0, 11.8), Math.PI], river: [V(9.4, 0, -20.6), Math.PI], shrine: [V(-19.6, 0, -17.3), Math.PI / 2],
    };
    const e = exits[from]; if (e) this.v.goArea('street', e[0].clone(), e[1]);
  }

  // ---------------- 终点站 ----------------
  private tickTerminus(dt: number) {
    const pl = this.v.areas?.terminus?.place; if (!pl) return;
    const o = outdoor();
    // 灯一盏一盏地闪
    for (let i = 0; i < 12; i++) { const l = pl.objs['light' + i] as THREE.Mesh | undefined; if (l) l.visible = Math.sin(this.t * 7 + i * 13.1) > -0.9 || Math.random() > 0.2; }
    const tv = pl.objs.tv as THREE.Group;
    if (tv.visible) {
      const d = Math.hypot(this.me.x - tv.getWorldPosition(new THREE.Vector3()).x, this.me.z - tv.getWorldPosition(new THREE.Vector3()).z);
      if (d < 6) { tv.visible = false; synthNoise(0.6, 0.08, 4000, 1); this.flashScreen(); if (!o.terminusSeen) { o.terminusSeen = true; saveOutdoor(); } setTimeout(() => this.card('……刚才站台那头，是不是站着谁？'), 600); }
    }
    void dt;
  }
  private leaveTerminus() { this.card('坐反方向的车回去吧。'); setTimeout(() => this.rideHome(), 700); const pl = this.v.areas?.terminus?.place; if (pl) (pl.objs.tv as THREE.Object3D).visible = true; }
  private flashScreen() { const f = this.v.flashEl as HTMLDivElement; f.style.background = '#fff'; f.style.display = ''; f.style.opacity = '0.8'; setTimeout(() => { f.style.opacity = '0'; }, 80); setTimeout(() => { f.style.display = 'none'; }, 600); }

  // ---------------- 贩卖机扭蛋 + 踢罐 ----------------
  /** home.ts 的街边贩卖机也调这个 */
  gacha(street = true) {
    if (!this.pay(1)) return;
    const o = outdoor();
    const rare = Math.random() < 1 / 20;
    const c = rare ? RARE_CAN : pick(CANS);
    const isNew = !o.cans.includes(c.id); if (isNew) o.cans.push(c.id); saveOutdoor();
    synthTone(1320, 0.07, 'sine', 0.06); synthTone(240, 0.14, 'triangle', 0.08, 120, 0.34);
    const all = CANS.every(x => o.cans.includes(x.id));
    this.card(`咚——掉出来一罐${c.name}${rare ? '！是稀有的那款！' : '。'}${isNew ? `（收集 ${o.cans.filter(x => x !== 'bluewhite').length}/6${o.cans.includes('bluewhite') ? ' + 稀有' : ''}）` : ''}${all && isNew ? ' 全部口味集齐了！回家跟小室炫耀一下。' : ''}`);
    this.act();
    if (street) {
      const can = this.v.areas?.street?.extras?.objs.can as THREE.Mesh | undefined;
      if (can) { (can.material as THREE.MeshToonMaterial).color.set(c.col); can.position.set(2.0, 0.06, -9.7); can.rotation.set(Math.PI / 2, 0, 0); can.visible = true; this.pill('喝完的空罐可以踢进回收桶', 120); }
    }
  }
  /** 小室在家里会说：集齐了吗 */
  canBark(): string | null {
    const o = outdoor();
    if (!o.canToldShitsu && CANS.every(x => o.cans.includes(x.id))) { o.canToldShitsu = true; saveOutdoor(); return o.cans.includes('bluewhite') ? '六种口味加那罐稀有的都集齐了？……你是贩卖机的股东吗。' : '贩卖机六种口味都喝遍了？糖分超标了吧。'; }
    return null;
  }
  private kickCan() {
    const can = this.v.areas.street.extras.objs.can as THREE.Mesh;
    const yaw = this.v.dousha.object.rotation.y;
    const power = 5 + Math.random() * 2;
    this.canVel = new THREE.Vector3(Math.sin(yaw) * power, 3.2, Math.cos(yaw) * power); this.canBounces = 0; this.canFrom.copy(can.position);
    this.act(); synthTone(330, 0.06, 'triangle', 0.08, 200);
  }
  private tickCan(dt: number, ex: any) {
    const can = ex.objs.can as THREE.Mesh, vel = this.canVel!;
    vel.y -= 9.8 * dt; can.position.addScaledVector(vel, dt); can.rotation.x += dt * 12; can.rotation.z += dt * 7;
    const bin = ex.spots.bin as THREE.Vector3;
    if (Math.hypot(can.position.x - bin.x, can.position.z - bin.z) < 0.3 && can.position.y < 0.9 && vel.y < 0) {
      const dist = Math.hypot(this.canFrom.x - bin.x, this.canFrom.z - bin.z);
      const pts = Math.round(dist * 10 + this.canBounces * 15);
      const o = outdoor(); const best = pts > o.canBest; if (best) { o.canBest = pts; saveOutdoor(); }
      this.card(`哐当！进了！${pts} 分${best ? '（新纪录）' : `（最好 ${o.canBest} 分）`}`); synthTone(1046, 0.1, 'square', 0.05); synthTone(1568, 0.14, 'square', 0.05, undefined, 0.1);
      can.visible = false; this.canVel = null; return;
    }
    if (can.position.y < 0.04) {
      can.position.y = 0.04;
      if (Math.abs(vel.y) > 1.2) { vel.y = -vel.y * 0.45; vel.x *= 0.7; vel.z *= 0.7; this.canBounces++; synthTone(700 + Math.random() * 300, 0.04, 'triangle', 0.04); }
      else { vel.set(0, 0, 0); this.canVel = null; this.pill('没进……再踢一次', 120); can.rotation.set(Math.PI / 2, 0, Math.random() * 6); }
    }
  }

  /** 邮筒：晚上能翻到粉丝来信，一封解锁一张熊猫铭刻的牌 */
  postbox(): boolean {
    const o = outdoor();
    if (!isNight()) return false;
    const next = LETTER_CARDS.find(c => !o.carveUnlocks.includes(c.id));
    if (!next) { this.card('邮筒里空空的。粉丝的信都已经拿回家了。'); return true; }
    o.carveUnlocks.push(next.id); o.letters++; saveOutdoor();
    this.card(`邮筒里塞着一封给豆沙的信！信封里夹着一张「${next.name}」卡——熊猫铭刻里能用了。（${o.carveUnlocks.length}/${LETTER_CARDS.length}）`);
    this.act(); synthTone(784, 0.1, 'triangle', 0.05); synthTone(1175, 0.16, 'triangle', 0.05, undefined, 0.12);
    return true;
  }

  // ---------------- 流浪猫 ----------------
  private petCat() {
    const o = outdoor(); o.catPets++;
    this.v.oneShot('Crouch_Idle_Loop' as any, 1.4);
    synthTone(220, 0.5, 'sine', 0.03, 200); synthTone(230, 0.5, 'sine', 0.03, 210, 0.5);
    if (o.catPets >= 3) { o.catHome = true; this.card('猫蹭了蹭豆沙的手，然后跟着往家里走……好像决定住下了。'); }
    else this.card(o.catPets === 1 ? '猫眯起眼睛，让豆沙摸了一下。' : '猫翻出肚皮了！……它好像认得豆沙了。');
    saveOutdoor();
    this.cat.hidden = o.catHome ? 999 : 6;
  }

  // ---------------- 闪灯摩斯（「豆沙」的拼音首字母 D S 和 「小室」 X S：-.. ... -..- ...）----------------
  private buildMorse() {
    const code = ['-..', '...', '-..-', '...'];
    const seq: [boolean, number][] = []; const U = 0.28;
    code.forEach((l, li) => { [...l].forEach((ch, ci) => { seq.push([true, ch === '.' ? U : U * 3]); if (ci < l.length - 1) seq.push([false, U]); }); seq.push([false, li === 1 ? U * 7 : U * 3]); });
    seq.push([false, U * 6]);
    this.morse.seq = seq; this.morse.period = seq.reduce((s, x) => s + x[1], 0);
  }
  private morseState(): { on: boolean; pulse: number } {
    let t = this.t % this.morse.period, pulse = 0;
    for (const [on, d] of this.morse.seq) { if (t < d) return { on, pulse }; t -= d; if (on) pulse++; }
    return { on: false, pulse };
  }
  private tickMorse(_dt: number, ex: any) {
    const bulb = ex.objs.flickerBulb as THREE.Mesh | undefined, light = ex.objs.flickerLight as THREE.PointLight | undefined;
    if (!bulb || !light) return;
    const { on } = this.morseState();
    bulb.visible = on || outdoor().morsePhoto; if (light.userData.base === undefined) light.userData.base = light.intensity; light.intensity = (on || outdoor().morsePhoto) ? light.userData.base : 0;
  }
  private morsePress() {
    const { on, pulse } = this.morseState();
    const total = this.morse.seq.filter(x => x[0]).length;
    if (!on) { if (this.morse.hits > 0) this.pill('节奏乱了……从头再来', 120); this.morse.hits = 0; this.morse.lastPulse = -1; return; }
    if (pulse === this.morse.lastPulse) return;
    if (pulse !== (this.morse.lastPulse + 1) % total && this.morse.hits > 0) { this.morse.hits = 0; }
    this.morse.lastPulse = pulse; this.morse.hits++;
    synthTone(660 + this.morse.hits * 30, 0.05, 'square', 0.04);
    if (this.morse.hits === 1) this.pill('跟着路灯的节奏按 E', 120, 1600);
    if (this.morse.hits >= total) {
      patchSave({ morsePhoto: true }); this.morse.hits = 0;
      this.card('路灯不闪了。灯柱底下压着一张照片——是两个人的合影。'); this.hiddenPhoto();
    }
  }
  /** 隐藏合照：用高清立绘拼一张拍立得 */
  private hiddenPhoto() {
    const c = document.createElement('canvas'); c.width = 640; c.height = 480; const g = c.getContext('2d')!;
    const grd = g.createLinearGradient(0, 0, 0, 480); grd.addColorStop(0, '#6a6fb8'); grd.addColorStop(0.6, '#f2a7a0'); grd.addColorStop(1, '#ffd59a'); g.fillStyle = grd; g.fillRect(0, 0, 640, 480);
    const base = (import.meta as any).env.BASE_URL + 'portraits_hd/';
    const load = (n: string) => new Promise<HTMLImageElement | null>(r => { const im = new Image(); im.onload = () => r(im); im.onerror = () => r(null); im.src = base + n + '.webp'; });
    Promise.all([load('dousha_smile'), load('novus_smile')]).then(([a, b]) => {
      if (b) g.drawImage(b, 300, 40, 300 * b.width / b.height, 440);
      if (a) g.drawImage(a, 20, 40, 300 * a.width / a.height, 440);
      this.showPolaroid(c.toDataURL('image/jpeg', 0.85));
    });
  }
  private showPolaroid(src: string, then?: () => void) {
    this.lock = true;
    const d = document.createElement('div');
    d.style.cssText = 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) rotate(-2deg);background:#fffdf8;padding:14px 14px 56px;box-shadow:0 12px 30px rgba(0,0,0,.4);pointer-events:auto;animation:odPop .3s;cursor:pointer';
    const im = document.createElement('img'); im.src = src; im.style.cssText = 'display:block;width:min(56vw,520px)'; d.appendChild(im);
    this.ui.appendChild(d);
    const close = () => { d.remove(); this.lock = false; removeEventListener('keydown', key); then?.(); };
    const key = (e: KeyboardEvent) => { if (['KeyE', 'Space', 'Enter', 'Escape'].includes(e.code)) { e.stopPropagation(); close(); } };
    setTimeout(() => { d.onclick = close; addEventListener('keydown', key, { capture: true }); }, 400);
  }

  // ---------------- 夕阳拍照点 ----------------
  /** 傍晚模式下每 40 秒有 12 秒「最好看的光」（天空会更红一点） */
  private golden() { return outdoor().mode === 'dusk' && (this.t % 40) > 28; }
  private photoSpot() {
    const o = outdoor();
    if (o.mode !== 'dusk') { this.card('这个机位要傍晚拍才好看。'); return; }
    if (!this.golden()) { this.card('光线还差一点……等太阳再低一点。'); this.pill('等天空变红的那一刻再按', 120); return; }
    this.snapPhoto('咔嚓——斑马线、电线、晚霞，全都拍进去了。手账多了一页。');
  }
  private snapPhoto(text: string) {
    const v = this.v; synthNoise(0.12, 0.08, 5000, 1); this.flashScreen();
    v.composer?.render?.();
    const src = v.renderer.domElement as HTMLCanvasElement;
    const c = document.createElement('canvas'); c.width = 480; c.height = Math.round(480 * src.height / src.width); c.getContext('2d')!.drawImage(src, 0, 0, c.width, c.height);
    const url = c.toDataURL('image/jpeg', 0.72);
    const o = outdoor(); o.photos.push(url); if (o.photos.length > 6) o.photos.shift(); saveOutdoor();
    this.card(text); setTimeout(() => this.showPolaroid(url), 300);
  }
  /** 晾衣台的坐垫：翻看拍过的照片 */
  private slideshow() {
    const o = outdoor();
    const list = [...o.photos]; if (o.morsePhoto) list.unshift('__hidden');
    if (!list.length) { this.sitLines(isNight() ? ['天上的星星比街上看到的多好多。', '……那颗最亮的，是不是飞机。'] : ['坐在这里能看到整条街的屋顶。', '远处的电车一节一节亮起灯。']); return; }
    let i = 0;
    const next = () => { if (i >= list.length) { this.card('……原来已经拍了这么多了。'); return; } const s = list[i++]; if (s === '__hidden') this.hiddenPhotoThen(next); else this.showPolaroid(s, next); };
    this.card('坐下来，翻翻手机里的照片。'); setTimeout(next, 500);
  }
  private hiddenPhotoThen(then: () => void) { const keep = this.showPolaroid.bind(this); this.showPolaroid = (src: string) => { this.showPolaroid = keep; keep(src, then); }; this.hiddenPhoto(); }

  // ---------------- 快递冲刺 ----------------
  private startDash() {
    const ex = this.v.areas.street.extras;
    this.dash = { t: 45, carrying: false };
    const p = ex.objs.parcel; p.position.copy(ex.spots.parcelEnd); p.visible = true;
    for (let i = 0; i < 2; i++) { const b = ex.objs['bike' + i]; b.visible = true; b.position.set(i ? 18 : -20, 0, i ? -18.6 : -15.6); b.rotation.y = i ? -Math.PI / 2 : Math.PI / 2; }
    this.card('门上贴着快递员的取件单：「箱子放在街尾电线杆下」……又来！45 秒内拿回来。'); this.act();
  }
  private tickDash(dt: number, ex: any) {
    const d = this.dash!; d.t -= dt;
    if (!this.dashEl) { this.dashEl = this.pill('', 56, 999999); }
    this.dashEl.textContent = `快递 ${Math.ceil(d.t)} 秒${d.carrying ? ' · 抱回门口' : ''}`;
    for (let i = 0; i < 2; i++) {
      const b = ex.objs['bike' + i] as THREE.Object3D; const dir = i ? -1 : 1; b.position.x += dir * 6.5 * dt; if (b.position.x > 20) b.position.x = -20; if (b.position.x < -20) b.position.x = 20;
      if (Math.hypot(this.me.x - b.position.x, this.me.z - b.position.z) < 0.8) { this.me.z += (this.me.z > b.position.z ? 1 : -1) * 1.0; d.t -= 3; synthTone(1500, 0.05, 'square', 0.05); synthTone(1500, 0.05, 'square', 0.05, undefined, 0.1); this.pill('叮叮！被自行车别了一下（-3 秒）', 120); }
    }
    if (d.carrying && this.near(ex.spots.courier, 1.4)) { this.endDash(true); return; }
    if (d.t <= 0) this.endDash(false);
  }
  private dashEl: HTMLDivElement | null = null;
  private endDash(ok: boolean) {
    const ex = this.v.areas.street.extras; this.dash = null; this.dashCool = 90;
    this.dashEl?.remove(); this.dashEl = null; ex.objs.parcel.visible = false; for (let i = 0; i < 2; i++) ex.objs['bike' + i].visible = false;
    if (ok) { this.coin(1); this.card('赶上了！箱子里是小室网购的猫粮……顺便拿到 1 枚熊猫币。'); synthTone(1046, 0.1, 'square', 0.05); synthTone(1318, 0.14, 'square', 0.05, undefined, 0.1); }
    else this.card('……超时了。快递员把箱子又带回营业所了。');
  }

  // ---------------- 夏日祭 ----------------
  private goldfish() {
    if (!this.pay(1)) return;
    const n = Math.random() < 0.55 ? 1 + Math.floor(Math.random() * 2) : 0;
    this.card(n ? `纸网撑住了！捞到 ${n} 条金鱼。` : '纸网破了……一条都没捞到。'); this.act(); synthNoise(0.3, 0.04, 2000, 1);
  }
  private shooting() {
    if (!this.pay(1)) return;
    const ex = this.v.areas.street.extras; const ts = ex.objs.targets.userData.list as THREE.Object3D[];
    const hit = Math.floor(Math.random() * 4);
    ts.forEach((t, i) => { if (i < hit) { t.rotation.x = 0; setTimeout(() => { t.rotation.x = Math.PI / 2; }, 3000); } });
    this.card(hit >= 3 ? `打中 ${hit} 个！奖品是一个熊猫面具。` : hit ? `打中 ${hit} 个，奖品是一颗糖。` : '一个都没打中……软木塞飞到隔壁摊去了。');
    this.act(); for (let i = 0; i < 3; i++) synthTone(200, 0.04, 'square', 0.05, 120, i * 0.25);
  }
  private tickFireworks(dt: number) {
    this.fwT -= dt;
    if (this.fwT <= 0) {
      this.fwT = 1.6 + Math.random() * 2.4;
      const n = 160, p = new Float32Array(n * 3), vel: THREE.Vector3[] = [];
      for (let i = 0; i < n; i++) { const d = new THREE.Vector3().randomDirection().multiplyScalar(5 + Math.random() * 2); vel.push(d); }
      const col = new THREE.Color().setHSL(Math.random(), 0.9, 0.6).multiplyScalar(2.2);
      const pts = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(p, 3)), new THREE.PointsMaterial({ color: col, size: 0.35, toneMapped: false, transparent: true, depthWrite: false, fog: false }));
      const cam = this.v.camera.position;
      pts.position.set(cam.x + (Math.random() - 0.5) * 40, 22 + Math.random() * 8, cam.z - 30 - Math.random() * 15);
      pts.userData = { vel, age: 0 }; pts.frustumCulled = false; this.v.scene.add(pts); this.fireworks.push(pts);
      synthNoise(0.9, 0.05, 160, 1, 0.5);
    }
    for (const f of [...this.fireworks]) {
      f.visible = true; f.userData.age += dt; const age = f.userData.age;
      const p = f.geometry.attributes.position as THREE.BufferAttribute;
      (f.userData.vel as THREE.Vector3[]).forEach((v, i) => { p.setXYZ(i, v.x * age, v.y * age - 2 * age * age, v.z * age); });
      p.needsUpdate = true; (f.material as THREE.PointsMaterial).opacity = Math.max(0, 1 - age / 2.2);
      if (age > 2.2) { this.v.scene.remove(f); f.geometry.dispose(); this.fireworks.splice(this.fireworks.indexOf(f), 1); }
    }
  }

  // ---------------- 便利店购物 ----------------
  private shopRegister() {
    if (!this.shop) {
      const items = [...SHOP_ITEMS].sort(() => Math.random() - 0.5).slice(0, 3);
      if (!items.some(i => i.id === 'ice') && Math.random() < 0.6) items[0] = SHOP_ITEMS[2];
      this.shop = { list: items.map(i => i.id), got: [], iceT: 9999 };
      this.card(`手机响了，是小室：「顺便买：${items.map(i => i.name).join('、')}」${items.some(i => i.id === 'ice') ? '——冰淇淋要最后拿，不然会化。' : ''}`);
      this.act(); return;
    }
    const miss = this.shop.list.filter(x => !this.shop!.got.includes(x));
    if (miss.length) { this.card(`还差：${miss.map(id => SHOP_ITEMS.find(s => s.id === id)!.name).join('、')}。`); return; }
    this.shop = null; this.coin(1); synthTone(1568, 0.07, 'square', 0.05); synthTone(2093, 0.1, 'square', 0.05, undefined, 0.08);
    this.card('「谢谢光临～」买齐了！店员还送了一张抽奖券，换成 1 枚熊猫币。'); this.act();
  }
  private shopPick(spot: string) {
    if (!this.shop) { this.card(({ snack: '零食货架，薯片和布丁挤在一起。', drink: '冷柜里一排排饮料，冷气扑在脸上。', icecream: '冰柜里有好多冰淇淋。现在拿会化的。', bread: '面包架上还剩几个菠萝包。' } as Record<string, string>)[spot]); this.act(); return; }
    const want = this.shop.list.filter(id => !this.shop!.got.includes(id) && SHOP_ITEMS.find(s => s.id === id)!.spot === spot);
    if (!want.length) { this.card('这里没有清单上的东西。'); return; }
    const id = want[0]; this.shop.got.push(id); if (id === 'ice') this.shop.iceT = 25;
    this.act(); synthTone(880, 0.05, 'triangle', 0.05);
    this.card(`拿了${SHOP_ITEMS.find(s => s.id === id)!.name}。${id === 'ice' ? '25 秒内去结账！' : ''}`);
  }

  // ---------------- 公园 ----------------
  private startSwing() {
    const pl = this.v.areas.park.place; const seat = pl.objs.seatL as THREE.Object3D;
    this.swing = { amp: 0.15, phase: 0, dir: 1, seat }; this.lock = true;
    const p = seat.getWorldPosition(new THREE.Vector3()); this.me.set(p.x, pl.root.position.y + 0.0, p.z - 0.0);
    this.v.dousha.play('Sitting_Idle_Loop'); this.v.dousha.object.rotation.y = 0;
    this.card('荡秋千：在秋千荡到最高的时候按 E 用力，荡得够高再按一次就跳出去！');
  }
  private tickSwing(dt: number) {
    const s = this.swing; const pl = this.v.areas?.park?.place;
    if (pl) for (const k of ['seatL', 'seatR'] as const) { const seat = pl.objs[k] as THREE.Object3D; if (!s || seat !== s.seat) seat.rotation.x = Math.sin(this.t * 0.8 + (k === 'seatR' ? 1 : 0)) * 0.04; }
    if (!s) return;
    s.phase += dt * 2.2; s.amp = Math.max(0.1, s.amp - dt * 0.03);
    const ang = Math.sin(s.phase) * s.amp; s.seat.rotation.x = ang;
    const sp = s.seat.getWorldPosition(new THREE.Vector3());
    const pos = new THREE.Vector3(0, -1.9, 0).applyEuler(new THREE.Euler(ang, 0, 0)).add(sp);
    this.me.set(pos.x, pos.y - 0.42, pos.z); this.v.dousha.object.rotation.set(0, 0, 0);
  }
  private swingPress() {
    const s = this.swing!; const top = Math.abs(Math.cos(s.phase)) < 0.35;
    if (s.amp > 0.85 && top && Math.sin(s.phase) > 0) {
      // 跳出去：按振幅算距离
      const dist = +(2 + s.amp * 4.2 + Math.random() * 0.3).toFixed(1);
      const o = outdoor(); const best = dist > o.swingBest; if (best) { o.swingBest = dist; saveOutdoor(); }
      s.seat.rotation.x = 0; this.swing = null;
      const start = this.me.clone(); const end = start.clone().add(new THREE.Vector3(0, 0, dist)); end.y = this.v.areas.park.place.root.position.y;
      let k = 0; const fly = () => { k += 1 / 40; const p = start.clone().lerp(end, k); p.y += Math.sin(k * Math.PI) * 1.4 - (start.y - end.y) * k * 0; this.me.copy(p); if (k < 1) requestAnimationFrame(fly); else { this.me.copy(end); this.lock = false; this.v.dousha.play('Idle_Loop'); this.card(`着地！跳了 ${dist} 米${best ? '（新纪录）' : `（最远 ${o.swingBest} 米）`}`); synthTone(523, 0.08, 'square', 0.05); synthTone(784, 0.12, 'square', 0.05, undefined, 0.1); } };
      fly(); return;
    }
    if (top) { s.amp = Math.min(1.1, s.amp + 0.18); synthTone(440 + s.amp * 300, 0.05, 'triangle', 0.04); }
    else { s.amp = Math.max(0.1, s.amp - 0.08); this.pill('时机不对，要在最高点按', 120, 1000); }
  }
  private slideDown() {
    const pl = this.v.areas.park.place; const base = pl.root.position;
    this.lock = true; const p0 = V(base.x + 8.5, base.y + 1.6, base.z - 2), p1 = V(base.x + 8.5, base.y, base.z + 0.6);
    this.me.copy(p0); this.v.dousha.object.rotation.y = 0; this.v.dousha.play('Sitting_Idle_Loop');
    let k = 0; const step = () => { k += 1 / 50; this.me.copy(p0.clone().lerp(p1, k * k)); if (k < 1) requestAnimationFrame(step); else { this.lock = false; this.v.dousha.play('Idle_Loop'); this.card(pick(['呜哇——滑梯比看起来快！', '再来一次！……不对，屁股好烫。'])); } };
    synthNoise(1.0, 0.04, 1200, 1); step();
  }
  private buildSand() {
    const pl = this.v.areas.park.place; const st = [pl.objs.sp1, pl.objs.sp2, pl.objs.sp3] as THREE.Object3D[];
    const n = st.filter(o => o.visible).length;
    if (n >= 3) { st.forEach(o => o.visible = false); this.card('一不小心踩塌了……重新堆吧。'); return; }
    st[n].visible = true; this.v.oneShot('Fixing_Kneeling' as any, 1.4);
    this.card(['堆了个大沙团当身子。', '再堆一个小的当脑袋。', '最后捏两个耳朵、按两个眼圈——沙子熊猫完成！'][n]);
  }
  private sitLines(lines: string[]) {
    this.v.dousha.play('Sitting_Idle_Loop'); this.lock = true; let i = 0;
    const next = () => { if (i >= lines.length) { this.lock = false; this.v.dousha.play('Idle_Loop'); return; } this.card(lines[i++]); this.later(next, 2600); };
    next();
  }

  // ---------------- 河堤打水漂 ----------------
  private startSkip() { this.skip = { phase: 0, t: 0 }; this.lock = true; this.meter(true); this.card('打水漂：力度条走到正中间（红线）的时候按 E 扔出去。'); }
  private meterEl: HTMLDivElement | null = null;
  private meter(show: boolean) {
    if (show && !this.meterEl) { this.meterEl = document.createElement('div'); this.meterEl.className = 'od-meter'; this.meterEl.innerHTML = '<i style="left:44%;width:12%;background:#ffb4a0"></i><b></b>'; this.ui.appendChild(this.meterEl); }
    if (!show) { this.meterEl?.remove(); this.meterEl = null; }
  }
  private tickSkip(dt: number) {
    const s = this.skip; if (!s) return;
    s.phase += dt * 1.6; const k = (Math.sin(s.phase * Math.PI) + 1) / 2;
    if (this.meterEl) (this.meterEl.querySelector('b') as HTMLElement).style.left = `calc(${k * 100}% - 3px)`;
  }
  private throwStone() {
    const s = this.skip!; const k = (Math.sin(s.phase * Math.PI) + 1) / 2; this.meter(false); this.skip = null;
    const acc = 1 - Math.min(1, Math.abs(k - 0.5) * 2);
    const skips = Math.max(0, Math.round(acc * acc * 9 + Math.random()));
    const pl = this.v.areas.river.place; const rings = pl.objs.rings.userData.list as THREE.Mesh[]; const base = pl.root.position;
    this.v.oneShot('Interact', 0.6);
    rings.forEach((r, i) => { const x = base.x - 1 + 0, z = base.z + 3 + i * 1.6; r.position.set(x - base.x, -0.32, z - base.z); (r.material as THREE.MeshBasicMaterial).opacity = 0; if (i < skips) setTimeout(() => { (r.material as THREE.MeshBasicMaterial).opacity = 0.7; r.scale.setScalar(1); synthTone(900 - i * 40, 0.05, 'sine', 0.05); let a = 0; const grow = () => { a += 0.03; r.scale.setScalar(1 + a * 6); (r.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.7 - a); if (a < 0.7) requestAnimationFrame(grow); }; grow(); }, 300 + i * 260); });
    setTimeout(() => {
      this.lock = false; const o = outdoor(); const best = skips > o.skipBest; if (best) { o.skipBest = skips; saveOutdoor(); }
      this.card(skips ? `${skips} 跳！${best ? '新纪录！' : `（最多 ${o.skipBest} 跳）`}` : '扑通。……石头直接沉下去了。');
    }, 400 + skips * 260);
  }

  // ---------------- 神社 ----------------
  private ringBell() {
    const pl = this.v.areas.shrine.place; const rope = pl.objs.rope as THREE.Object3D;
    let k = 0; const sw = () => { k += 0.05; rope.rotation.x = Math.sin(k * 8) * 0.25 * (1 - k); if (k < 1) requestAnimationFrame(sw); else rope.rotation.x = 0; }; sw();
    for (let i = 0; i < 3; i++) synthTone(1760 + i * 30, 0.4, 'sine', 0.04, undefined, i * 0.12);
    this.act(); this.card('摇了摇铃，拍两下手——许了个愿。……不告诉你许的什么。');
  }
  private drawOmikuji() {
    if (!this.pay(1)) return;
    const r = pick(OMIKUJI); if (r[0] === '大吉') patchSave({ omikujiBonus: true });
    this.act(); synthNoise(0.4, 0.04, 3000, 1);
    this.card(`抽到了「${r[0]}」！${r[1]}`);
  }
  private hangEma() {
    const o = outdoor(); if (o.ema >= 24) { this.card('绘马架已经挂满了，大家的愿望好多。'); return; }
    o.ema++; saveOutdoor(); this.showEma(); this.act();
    this.card(pick(['在绘马上画了一只熊猫，挂上去了。', '写了「希望小室别再偷吃我的布丁」。', '写了「下次直播不翻车」。', '画了两个牵手的小人，挂在最高的那根上。']));
  }
  showEma() { const pl = this.v.areas?.shrine?.place; if (!pl) return; const n = outdoor().ema + 5; for (let i = 0; i < 24; i++) { const e = pl.objs['ema' + i]; if (e) e.visible = i < n; } }

  // ---------------- 海边 ----------------
  private tickBeach(dt: number) {
    const pl = this.v.areas?.beach?.place; if (!pl) return;
    this.tide += dt; const k = (Math.sin(this.tide * Math.PI * 2 / 60) + 1) / 2;   // 0 退潮 … 1 涨潮
    const water = pl.objs.water as THREE.Object3D, foam = pl.objs.foam as THREE.Object3D;
    water.position.z = 56 - 6 * (1 - k); water.position.y = -0.16 + k * 0.3; foam.position.z = 11 + 6 * (1 - k) - 6; foam.position.z = 5 + (1 - k) * 0 + (k) * 6;
    foam.position.z = 11 - (1 - k) * 0; (foam as THREE.Mesh).position.z = 10.5 + k * 1.0;
    const onBar = this.me.x > pl.root.position.x + 4.8 && this.me.x < pl.root.position.x + 7.2 && this.me.z > pl.root.position.z + 11.5;
    if (k > 0.7 && onBar) { this.me.set(pl.root.position.x + 6, 0, pl.root.position.z + 10.2); this.card('涨潮了！浪一下子漫上来，赶紧退回岸上。'); synthNoise(0.8, 0.06, 900, 1); }
    // 贝壳：没被捡的地方随机出现
    this.shellT -= dt;
    if (this.shellT <= 0) { this.shellT = 8; for (let i = 0; i < 6; i++) { const s = pl.objs['shell' + i] as THREE.Mesh; if (!s.visible) { s.position.set(-20 + Math.random() * 40, 0.01, 4 + Math.random() * 6); s.rotation.y = Math.random() * 6; s.visible = true; break; } } }
  }
  private takeShell(i: number) {
    const pl = this.v.areas.beach.place; const s = pl.objs['shell' + i] as THREE.Mesh; s.visible = false;
    const name = SHELLS[i % SHELLS.length]; const o = outdoor(); const isNew = !o.shells.includes(name); if (isNew) { o.shells.push(name); saveOutdoor(); }
    this.v.oneShot('PickUp_Table' as any, 0.9); synthTone(1318, 0.08, 'triangle', 0.05);
    this.card(`捡到一个${name}${isNew ? `！（${o.shells.length}/${SHELLS.length}）` : '。'}${isNew && o.shells.length === SHELLS.length ? ' 五种贝壳都收集到了，回去串成风铃。' : ''}`);
  }

  // ---------------- 商店街 ----------------
  private capsule() {
    if (!this.pay(1)) return;
    const o = outdoor(); const it = pick(CAPSULES); const isNew = !o.capsules.includes(it); if (isNew) { o.capsules.push(it); saveOutdoor(); }
    this.act(); synthTone(700, 0.05, 'square', 0.04); synthTone(500, 0.08, 'triangle', 0.05, undefined, 0.2);
    this.card(`咔哒咔哒——扭出来一个「${it}」${isNew ? `（${o.capsules.length}/${CAPSULES.length}）` : '，重复了……'}`);
  }
  private records() {
    const list = ['card_letter', 'outdoor', 'night_walk', 'festival', 'arcade', 'card_hanami', 'card_tenhalf', 'interlude'];
    const cur = this.bgmOverride ?? 'card_letter'; this.bgmOverride = list[(list.indexOf(cur) + 1) % list.length];
    this.act(); this.card('从唱片箱里抽了一张，店长帮忙放上了唱机。');
  }
  private startClaw() {
    if (!this.pay(1)) return;
    this.lock = true;
    const el = document.createElement('div'); el.className = 'od-meter'; el.style.bottom = '140px';
    const target = 0.15 + Math.random() * 0.7;
    el.innerHTML = `<i style="left:${(target - 0.06) * 100}%;width:12%;background:#ffd0e0"></i><b></b>`; this.ui.appendChild(el);
    this.claw = { x: 0, dir: 1, target, el, done: false };
    this.card('抓娃娃：爪子移到粉色那格（娃娃正上方）的时候按 E 放下去。');
  }
  private tickClaw(dt: number) { const c = this.claw!; if (c.done) return; c.x += c.dir * dt * 0.55; if (c.x > 1) { c.x = 1; c.dir = -1; } if (c.x < 0) { c.x = 0; c.dir = 1; } (c.el.querySelector('b') as HTMLElement).style.left = `calc(${c.x * 100}% - 3px)`; }
  private clawDrop() {
    const c = this.claw!; c.done = true; synthTone(330, 0.3, 'sawtooth', 0.03, 200);
    const off = Math.abs(c.x - c.target); const ok = off < 0.06 ? Math.random() < 0.85 : off < 0.1 ? Math.random() < 0.35 : false;
    setTimeout(() => {
      c.el.remove(); this.claw = null; this.lock = false;
      if (ok) { const o = outdoor(); const p = pick(PRIZES); if (!o.prizes.includes(p)) o.prizes.push(p); saveOutdoor(); this.card(`抓到了！是${p}！`); synthTone(1046, 0.1, 'square', 0.05); synthTone(1568, 0.16, 'square', 0.05, undefined, 0.12); }
      else this.card(off < 0.1 ? '抓住了……又从爪子里滑下去了！' : '爪子扑了个空。');
    }, 900);
  }

  // ---------------- 电玩城 ----------------
  private pusher() {
    if (!this.pay(1)) return;
    const pl = this.v.areas.arcade.place; const plate = pl.objs.plate as THREE.Object3D;
    let k = 0; const push = () => { k += 0.04; plate.position.z = -0.5 + Math.sin(k * Math.PI) * 0.35; if (k < 1) requestAnimationFrame(push); }; push();
    const win = Math.random() < 0.15 ? 3 : Math.random() < 0.4 ? 2 : Math.random() < 0.5 ? 1 : 0;
    setTimeout(() => { if (win) { this.coin(win); for (let i = 0; i < win; i++) synthTone(1500 + i * 120, 0.05, 'square', 0.04, undefined, i * 0.08); } this.card(win ? `哗啦——掉下来 ${win} 枚！（熊猫币 ${outdoor().wallet} 枚）` : '硬币卡在边上，就差一点……'); }, 900);
    this.act();
  }
  private startRhythm(kind: 'taiko' | 'rhythm') {
    if (!this.pay(1)) return;
    this.lock = true;
    const bpm = kind === 'taiko' ? 120 : 140; const beat = 60 / bpm;
    const notes: number[] = []; let t = 2;
    for (let i = 0; i < 32; i++) { if (Math.random() < 0.78) notes.push(t); t += beat * (Math.random() < 0.25 ? 0.5 : 1); }
    const el = document.createElement('div');
    el.style.cssText = 'position:absolute;left:50%;bottom:110px;transform:translateX(-50%);width:min(80vw,640px);height:70px;border:4px solid #4a3b33;border-radius:16px;background:rgba(30,20,48,.85);overflow:hidden;box-shadow:0 5px 0 #4a3b33';
    el.innerHTML = '<div style="position:absolute;left:60px;top:8px;width:50px;height:50px;border-radius:50%;border:4px solid #fff;box-sizing:border-box"></div><div class="lane" style="position:absolute;inset:0"></div><div class="sc" style="position:absolute;right:12px;top:8px;color:#fff;font-weight:900;font-size:16px"></div>';
    this.ui.appendChild(el);
    this.rhythm = { notes, t: 0, score: 0, combo: 0, el, lane: el.querySelector('.lane') as HTMLDivElement, bpm, hitAt: -1 };
    score.scene(kind === 'taiko' ? 'card_hanami' : 'arcade');
    this.card(kind === 'taiko' ? '太鼓：鼓点滚到白圈里的时候按 E 敲下去！' : '音游：音符到圈里的时候按 E！');
  }
  private tickRhythm(dt: number) {
    const r = this.rhythm!; r.t += dt; const W = r.el.clientWidth, SPEED = 260, HIT_X = 85;
    let html = '';
    for (const n of r.notes) { const x = HIT_X + (n - r.t) * SPEED; if (x < -30 || x > W + 30) continue; html += `<div style="position:absolute;left:${x - 22}px;top:13px;width:44px;height:44px;border-radius:50%;background:#e85d4a;border:4px solid #fff;box-sizing:border-box"></div>`; }
    r.lane.innerHTML = html;
    (r.el.querySelector('.sc') as HTMLElement).textContent = `${r.score}  ×${r.combo}`;
    // 漏掉的音符
    while (r.notes.length && r.notes[0] < r.t - 0.2) { r.notes.shift(); r.combo = 0; }
    if (!r.notes.length && r.t > 1) this.endRhythm();
  }
  private rhythmHit() {
    const r = this.rhythm!; if (!r.notes.length) return;
    const d = Math.abs(r.notes[0] - r.t);
    if (d < 0.09) { r.score += 100 + r.combo * 5; r.combo++; r.notes.shift(); synthTone(196, 0.08, 'sine', 0.08, 120); }
    else if (d < 0.18) { r.score += 50; r.combo++; r.notes.shift(); synthTone(196, 0.06, 'sine', 0.06, 140); }
    else { r.combo = 0; synthTone(120, 0.05, 'square', 0.03); }
  }
  private endRhythm() {
    const r = this.rhythm!; r.el.remove(); this.rhythm = null; this.lock = false;
    const o = outdoor(); const best = r.score > o.taikoBest; if (best) { o.taikoBest = r.score; saveOutdoor(); }
    this.card(`${r.score} 分${best ? '，新纪录！' : `（最高 ${o.taikoBest} 分）`}${r.score > 2600 ? ' 旁边的初中生都看呆了。' : ''}`);
  }

  // ---------------- Livehouse ----------------
  private goOnStage() {
    const pl = this.v.areas.backstage.place;
    this.stageShow = 14; this.lock = true;
    const p = pl.spots.stage.clone(); this.me.copy(p); this.v.dousha.object.rotation.y = Math.PI;
    const o0 = pl.root.position; this.v.camOverride = { pos: V(o0.x + 1.6, 2.1, o0.z - 3.4), look: V(o0.x - 0.3, 1.0, o0.z - 11) };
    this.v.dousha.play('Dance_Loop' as any);
    for (let i = 0; i < 8; i++) synthNoise(0.6, 0.03 + i * 0.005, 1200, 1, i * 0.3);
    const lines = ['推开侧门——舞台的灯一下子全亮了。', '台下的荧光棒晃成一片海。', '……原来站在这里是这种感觉。', '下次，要带着小室一起站上来。'];
    lines.forEach((l, i) => this.later(() => this.card(l), 600 + i * 3000));
  }
  private tickStage(dt: number) {
    const pl = this.v.areas?.backstage?.place; if (!pl) return;
    const on = this.stageShow > 0; if (on) { this.stageShow -= dt; if (this.stageShow <= 0) { this.lock = false; this.v.camOverride = null; this.v.dousha.play('Idle_Loop'); } }
    const crowd = pl.objs.crowd as THREE.Points; (crowd.material as THREE.PointsMaterial).opacity += ((on ? 1 : 0.25) - (crowd.material as THREE.PointsMaterial).opacity) * dt * 2;
    for (let i = 0; i < 6; i++) { const b = pl.objs['beam' + i] as THREE.Mesh; (b.material as THREE.MeshBasicMaterial).opacity = on ? 0.32 + Math.sin(this.t * 3 + i) * 0.1 : 0; b.rotation.z = Math.sin(this.t * 1.3 + i) * 0.35; }
    pl.root.traverse((o: THREE.Object3D) => { if (o.name === 'stageSpot') (o as THREE.SpotLight).intensity = on ? 9 : 0; });
    (pl.objs.stageLight as THREE.PointLight).intensity = on ? 3 + Math.sin(this.t * 6) : 0.4;
  }
}

const SPAWN: Partial<Record<PlaceId, [THREE.Vector3, number]>> = {
  konbini: [V(-2.9, 0, 2.6), Math.PI], park: [V(0, 0, 15.8), Math.PI], river: [V(-6, 2.4, -12), 0], shrine: [V(0, 0, 10.2), Math.PI], roof: [V(0, 0, 1.1), Math.PI],
  subway: [V(-6, 0, -10.0), 0], shotengai: [V(0, 0, 19.8), Math.PI], beach: [V(0, 0, -10.6), 0], arcade: [V(6, 0, -3.6), Math.PI], backstage: [V(0, 0, 11.8), Math.PI], terminus: [V(-6, 0, -1.4), Math.PI],
};
const isNight = () => outdoor().mode === 'night' || outdoor().mode === 'festival';
function patchSave(p: Partial<ReturnType<typeof outdoor>>) { Object.assign(outdoor(), p); saveOutdoor(); }
export { MODE_NAME, F };
