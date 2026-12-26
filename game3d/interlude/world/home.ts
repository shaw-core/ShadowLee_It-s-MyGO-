// 家（一楼到阁楼、卧室、晾衣台、地下影院、暗室）里能做的事：开播、桌游、合照、冰箱橘子、看电视、摆架子、弹琴……
// 剧情气泡和物品说明都来自 story/interlude_barks.ts，一个字没改；新东西的短句在 texts.ts。
import * as THREE from 'three';
import { V, D2R, isNight, pick, type World } from './main';
import { NEW, KAORU } from './texts';
import { actorOf, cast, headPos, mood, portrait, type Mood, type Who } from './actors';
import { openPick, type Picked } from './pick';
import type { Actor, Clip } from '../cast';
import { outdoor, saveOutdoor, type SkyMode } from '../outdoor/state';
import { INTERLUDE_SHITSU_BARKS as SB, INTERLUDE_EXAMINE as EX } from '../../../story/interlude_barks';
import { studioLight } from '../gfx/toon';
import { probeLit } from '../gfx/env';
import { ensureStyles } from '../stream';
import { loadMeta, saveMeta, type Meta } from '../streamMeta';
import { synthNoise, synthTone, sfx } from '../../../core/audio';
import type { RunResult, ReactKind, StreamRun } from '../danmaku';

interface Spot { a: string; p: [number, number, number]; ry: number; clip: Clip; seat?: boolean; ok?: () => boolean; r?: number }
/** 小室会待的地方 */
const SH: Spot[] = [
  { a: 'house', p: [6.45, .44, -1.35], ry: -90, clip: 'Sitting_Idle_Loop', seat: true }, { a: 'house', p: [11.7, .46, -3.17], ry: 0, clip: 'Sitting_Idle_Loop', seat: true },
  { a: 'house', p: [12.75, 0, -6.6], ry: 180, clip: 'Idle_Loop' }, { a: 'house', p: [8.9, 2.9, -6.4], ry: 30, clip: 'Idle_FoldArms_Loop' }, { a: 'house', p: [9.3, 0, -.75], ry: 0, clip: 'Idle_Loop' },
  { a: 'base', p: [6.85, 1.24, -3.45], ry: 90, clip: 'Sitting_Idle_Loop', seat: true }, { a: 'up', p: [4.35, 0, -3.1], ry: 180, clip: 'Idle_Loop' }, { a: 'roof', p: [.35, 0, .35], ry: 25, clip: 'Idle_Loop' },
];
/** 海月薰住下来以后会待的地方（和小室错开） */
const KA: Spot[] = [
  { a: 'house', p: [10.4, 5.8, -3.0], ry: 200, clip: 'Idle_Loop' }, { a: 'house', p: [10.2, 0, -4.9], ry: 170, clip: 'Idle_Talking_Loop' }, { a: 'house', p: [11.2, 2.9, -3.3], ry: 60, clip: 'Idle_Loop' }, { a: 'house', p: [6.45, .44, -2.2], ry: -90, clip: 'Sitting_Idle_Loop', seat: true },
  { a: 'base', p: [2.6, 1.2, -5.6], ry: 150, clip: 'Idle_Loop' }, { a: 'roof', p: [-2.6, 0, -.2], ry: 60, clip: 'Idle_Loop' }, { a: 'up', p: [1.4, 0, -.95], ry: 20, clip: 'Idle_Loop' },
];
export interface HomeCtl { ready: Promise<void>; hidden: boolean; kaoruFree: boolean; bubbleAt(): { x: number; y: number } | null; pushers(): { x: number; y: number; z: number; r: number }[]; dispose(): void; sayBy(who: Who, l: readonly string[], sec?: number): void; cards(): void; throne(): void; run: StreamRun | null; ship: any; phase: string; cardGame: any; releaseKaoru(): Promise<void> }

export function setupHome(w: World): HomeCtl {
  const o = outdoor(); let speaker: Who = 'shitsu'; const pos: Record<Who, Spot | null> = { dousha: null, shitsu: null, kaoru: null }; let meta: Meta = loadMeta(); let phase: 'play' | 'after' | 'done' = 'play', first = true;
  const ctl: HomeCtl = { ready: Promise.resolve(), hidden: false, get kaoruFree() { return !!outdoor().kaoru; }, bubbleAt, pushers, dispose, sayBy, cards: () => cards(), throne: () => throne(), run: null, ship: null, get phase() { return phase; }, cardGame: null, releaseKaoru } as HomeCtl;
  ensureStyles();
  ctl.ready = (async () => { if (o.kaoru) await getKaoru(); })();

  // ======================================================== 小室和海月薰在哪
  async function getKaoru() { if (w.kaoru) return w.kaoru; const { loadGuest } = await import('./guests'); const k = await loadGuest('kaoru'); w.kaoru = k; w.stage.scene.add(k.object); k.object.visible = false; return k; }
  function put(who: Who, s: Spot | null) { const a = actorOf(w, who); if (!a) return; pos[who] = s; const here = !!s && s.a === w.area; a.object.visible = here; if (!s || !here) { w.casters(); return; } if (a.object.parent !== w.stage.scene) w.stage.scene.add(a.object); const p = V(...s.p); if (s.seat) w.sitAt(a, p, s.ry * D2R, s.clip); else { const g = w.player.surface(p.x, p.z, p.y + .5); a.object.position.set(p.x, g > p.y - .5 ? g : p.y, p.z); a.object.rotation.set(0, s.ry * D2R, 0); a.play(s.clip, { fade: 0 }); a.settle(); } w.casters(); }
  const same = (a: Spot | null, b: Spot) => !!a && a.a === b.a && Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2]) < 1.1;
  function roam(who: Who, prefer?: string) { const list = who === 'shitsu' ? SH : KA, other = who === 'shitsu' ? pos.kaoru : pos.shitsu; let c = list.filter(s => !same(other, s) && s !== pos[who] && !(s.a === 'roof' && outdoor().mode === 'rain')); if (prefer && Math.random() < .6) { const q = c.filter(s => s.a === prefer); if (q.length) c = q; } put(who, pick(c)); }
  const HOME = ['house', 'base', 'up', 'roof']; let roamT = 60;
  w.onEnter(id => {
    if (!HOME.includes(id)) { if (id !== 'cell') { put('shitsu', pos.shitsu); if (o.kaoru) put('kaoru', pos.kaoru); } return; }
    if (first) { first = false; put('shitsu', SH[1]); if (o.kaoru) put('kaoru', KA[1]); return; }
    // 换楼层回来的时候，她们可能已经挪地方了；下播等合照时小室一直在沙发上
    if (phase === 'after') put('shitsu', SH[0]); else if (Math.random() < .55) roam('shitsu', id); else put('shitsu', pos.shitsu); if (o.kaoru) { if (Math.random() < .55 || !pos.kaoru) roam('kaoru', id); else put('kaoru', pos.kaoru); }
    if (id === 'house' && o.catHome) cat(); else if (kitty) kitty.visible = false;
  });
  w.tick('*', dt => { if (w.modal || w.going2) return; if ((roamT -= dt) > 0) return; roamT = 50 + Math.random() * 40; if (!HOME.includes(w.area)) return; for (const who of ['shitsu', 'kaoru'] as Who[]) { const a = actorOf(w, who); if (!a || (who === 'kaoru' && !o.kaoru) || (who === 'shitsu' && (phase === 'after' || want))) continue; const p = pos[who]; if (p && p.a === w.area && a.object.visible) { const q = w.project(a.object.position.clone().setY(a.object.position.y + 1)); if (q && q.x > -.1 && q.x < 1.1 && q.y > -.1 && q.y < 1.1) continue; } roam(who); } });
  function pushers() { const r: { x: number; y: number; z: number; r: number }[] = []; for (const who of ['shitsu', 'kaoru'] as Who[]) { const a = actorOf(w, who), s = pos[who]; if (a?.object.visible && s && !s.seat && a.object.parent === w.stage.scene) { const p = a.object.position; r.push({ x: p.x, y: p.y, z: p.z, r: .24 }); } } return r; }
  function bubbleAt() { const a = actorOf(w, speaker); if (!a || !a.object.visible || a.object.parent !== w.stage.scene) return null; const h = headPos(a); h.y += .34; return w.project(h); }
  function sayBy(who: Who, l: readonly string[], sec?: number) { speaker = who; w.say(l, sec); }
  // 有人走近：转头看一眼（站着的转身体，坐着的不动）
  for (const who of ['shitsu', 'kaoru'] as Who[]) w.tick('*', dt => { const a = actorOf(w, who), s = pos[who]; if (!a?.object.visible || !s || s.seat || w.modal || s.a !== w.area) return; const p = a.object.position, d = Math.hypot(w.me.x - p.x, w.me.z - p.z), to = d < 1.7 ? Math.atan2(w.me.x - p.x, w.me.z - p.z) : s.ry * D2R; a.object.rotation.y += Math.atan2(Math.sin(to - a.object.rotation.y), Math.cos(to - a.object.rotation.y)) * Math.min(1, dt * 4); });

  // ======================================================== 门和楼梯
  w.inter('house', 'doorIn', .85, 'hand', () => w.go('town', 'doorOut', { ry: 90, g: outdoor().mode }), () => w.carry?.kind !== 'parcel');
  w.inter('house', 'upDoor', .8, 'hand', () => w.go('up', 'stairs', { ry: 0 })); w.inter('up', 'stairs', .75, 'hand', () => w.go('house', 'upDoor', { ry: 0 }));
  w.inter('house', 'baseDoor', .9, 'hand', () => w.go('base', 'spawn', { ry: 90 })); w.inter('base', 'exit', .9, 'hand', () => w.go('house', 'baseIn', { ry: 0 }));
  w.inter('up', 'roofDoor', .8, 'window', () => { w.card('推开窗户，从这里可以爬到屋顶的晾衣台。'); w.later(.7, () => void w.go('roof', 'spawn')); }); w.inter('roof', 'exit', .8, 'window', () => w.go('up', 'roofDoor', { ry: 180 }));

  // ======================================================== 查看
  w.examine('house', 'clock', .9, EX.clock); w.examine('house', 'boxes', .9, EX.boxes); w.examine('house', 'bath', .9, EX.bath); w.examine('house', 'toilet', .7, EX.throne);
  w.examine('up', 'desk', .9, EX.upDesk); w.examine('up', 'books', .85, EX.upBooks); w.examine('up', 'wardrobe', .85, EX.upWardrobe); w.examine('up', 'window', .8, EX.upWindow);
  w.examine('house', 'pool', .9, NEW.pool); w.examine('house', 'scope', .9, NEW.scope, () => isNight() && w.camTo(V(13.2, 7.2, -5.2), V(12.6, 9.2, -8), 40, 2) as any || w.later(2.6, () => w.camFree())); w.examine('house', 'easel', .9, NEW.easel); w.examine('roof', 'laundry', 1, '晾着的宝蓝外套和奶油毛衣，被风吹得一晃一晃。');
  // 床：坐下弹两下
  const bounce = (seat: THREE.Vector3, ry: number, back: THREE.Vector3) => { let n = 0; w.sit(seat, ry, back, { update: dt => { n += dt; const y = Math.abs(Math.sin(n * 5.2)) * Math.max(0, .22 - n * .07); w.dousha.object.position.y = base + y; }, end: () => {} }); const base = w.dousha.object.position.y; for (let i = 0; i < 4; i++) synthTone(120, .12, 'sine', .07, 60, .15 + i * .6); };
  w.inter('up', 'bed', 1, 'bed', () => { w.card(EX.upBed); bounce(V(2.0, .52, -2.4), -90, w.S.bed); }); w.inter('house', 'sofaIn', .7, 'bed', () => { bounce(V(6.45, .44, pos.shitsu && same(pos.shitsu, SH[0]) ? -2.2 : -1.35), -Math.PI / 2, w.S.sofaIn); if (pos.shitsu?.a === 'house') sayBy('shitsu', SB.sofaBounce); }, () => phase !== 'after' && !w.carry);
  w.inter('house', 'hammock', .9, 'seat', () => w.sit(V(6.4, 6.42, -6.35), 90 * D2R, w.S.hammock, { update: () => { w.dousha.object.rotation.z = Math.sin(w.t * 1.3) * .05; } })); w.inter('house', 'mattress', .9, 'seat', () => w.sit(V(5, 6.12, -3.3), 0, w.S.mattress));
  // 日历：换天色；床头随身听；书架上的小熊猫
  const TXT: Record<SkyMode, string> = { dusk: '日历翻回今天：外面是傍晚。', night: '天黑了。路灯和窗户一盏盏亮起来。', rain: '外面下起了雨。出门记得……算了，淋一点也没事。', festival: '日历上圈着的夏日祭就是今晚！街上挂满了灯笼。' };
  w.inter('up', 'calendar', .9, 'note', () => { const ord: SkyMode[] = ['dusk', 'night', 'rain', 'festival'], to = ord[(ord.indexOf(outdoor().mode) + 1) % 4]; w.face(w.S.calendar); void w.setMode(to).then(() => w.card(TXT[to])); });
  w.inter('up', 'walkman', .8, 'phones', () => { w.reach(); window.dispatchEvent(new Event('walkman:open')); w.card('拿起床头的随身听，戴上耳机。（也可以随时按 M）'); });
  let fig: THREE.Object3D | null = null; w.onEnter(id => { if (id === 'up' && o.pandaFigure && !fig) void import('../doushaAcc').then(m => { fig = m.pandaDoll(.11); fig.traverse(x => { const h = x as THREE.Mesh; if (h.isMesh) probeLit(h, () => w.A); }); if (w.area === 'up') { fig.position.copy(w.S.figure); fig.position.y += .07; w.A!.root.add(fig); } }); });
  // 晾衣台：坐垫上翻照片
  w.inter('roof', 'cushion', .9, 'seat', () => { const list = [...o.photos]; if (o.morsePhoto) list.unshift('hidden'); const cam = { pos: V(-3.6, 1.5, 3.2), look: V(-1.4, .7, .2), fov: 46 }; w.sit(V(-1.8, .1, .85), 20 * D2R, w.S.cushion, { cam, lines: list.length ? ['坐下来，翻翻手机里的照片。'] : isNight() ? ['天上的星星比街上看到的多好多。', '……那颗最亮的，是不是飞机。'] : ['坐在这里能看到整条街的屋顶。', '远处的电车一节一节亮起灯。'] }); if (list.length) w.later(.9, () => void w.town.album(list)); });
  // 猫跟回家以后睡在沙发边
  let kitty: THREE.Object3D | null = null; function cat() { if (kitty) { kitty.visible = true; if (kitty.parent !== w.A!.root) w.A!.root.add(kitty); return; } void import('../doushaAcc').then(m => { if (kitty || w.area !== 'house') return; kitty = m.sleepyCat(); kitty.traverse(x => { const h = x as THREE.Mesh; if (h.isMesh) probeLit(h, () => w.A); }); kitty.position.set(5.6, .02, -.55); w.A!.root.add(kitty); }); }
  w.tick('house', () => { if (kitty?.visible) kitty.scale.y = 1 + Math.sin(w.t * 1.6) * .025; }); w.inter('house', () => kitty?.visible ? kitty.position : null, .9, 'cat', () => { w.card(NEW.cat); w.oneShot('Crouch_Idle_Loop', 1.2); synthTone(220, .5, 'sine', .03, 200); synthTone(230, .5, 'sine', .03, 210, .5); });

  // ======================================================== 橘子
  let want = false, wantT = 45; const near = (who: Who) => () => { const a = actorOf(w, who); return a?.object.visible && pos[who]?.a === w.area && a.object.parent === w.stage.scene ? a.object.position : null; };
  w.inter('house', 'fridge', .85, 'fridge', () => { w.face(w.S.fridge.clone().add(V(0, 0, -1))); w.oneShot('Chest_Open', .9, () => { void import('../props').then(m => { const g = m.makeOrangeFruit(); w.pickUp('orange', g); }); }); });
  w.tick('*', dt => { if (!HOME.includes(w.area) || w.modal || want || phase === 'after' || (wantT -= dt) > 0) return; if (pos.shitsu?.a !== w.area) { wantT = 15; return; } want = true; speaker = 'shitsu'; w.ui.bubble('orange', 6); });
  const give = (who: Who) => { const a = actorOf(w, who)!; w.face(a.object.position); w.oneShot('Interact', .8, () => { w.dropCarry(true); speaker = who; if (who === 'shitsu' && want) { want = false; wantT = 180; sayBy('shitsu', SB.gotOrange); } else if (who === 'kaoru') sayBy('kaoru', KAORU.orange); else w.ui.bubble('heart', 2); mood(w, who, 'happy'); w.later(3, () => mood(w, who, 'idle')); if (!pos[who]?.seat) { a.play('Yes', { loop: false, done: () => a.play(pos[who]?.clip ?? 'Idle_Loop') }); } }); };
  for (const who of ['shitsu', 'kaoru'] as Who[]) {
    w.inter('*', near(who), 1.15, 'orange', () => give(who), () => w.carry?.kind === 'orange', 1.75);
    // 空着手走过去：打个招呼。小室只冒小图标，海月薰会说两句
    w.inter('*', near(who), 1.05, 'heart', () => { const a = actorOf(w, who)!; w.face(a.object.position); w.reach(); speaker = who; if (who === 'kaoru') sayBy('kaoru', KAORU.home); else if (want) w.ui.bubble('orange', 3); else { const t = w.town.canBark(); if (t) sayBy('shitsu', [t]); else w.ui.bubble(pick(['heart', 'cards', 'note', 'orange', 'panda'] as const), 2.2); } mood(w, who, 'happy'); w.later(2.2, () => mood(w, who, 'idle')); }, () => !w.carry && phase !== 'after' && (who !== 'kaoru' || !!o.kaoru), 1.75);
  }

  // ======================================================== 厕所大战
  const ROT = Math.PI; let driver: Who = (o.driver as Who) || 'dousha', rival: Who | null = (o.rival as Who) || null, seatWho: Who = 'dousha', faceT = 0, talkT = 0, grazeCd = 0, layer = 0, viewers = 7, lastRun: RunResult | null = null, inShip = false, titleOn = false, titleOff: (() => void) | null = null;
  w.inter('house', 'throne', .8, 'crown', () => throne(), () => !w.carry);
  async function throne() {
    w.face(w.S.toilet); if (pos.shitsu?.a === 'house') sayBy('shitsu', SB.sitThrone); w.player.goal = null; const [{ DoushaShip }, dk] = await Promise.all([import('../cockpit'), import('../danmaku')]); if (w.modal || w.going2) return;
    w.phones.visible = true; ctl.ship ??= new DoushaShip(w.stage.post.tier === 'low'); const ship = ctl.ship; ship.init(w.stage.renderer); const fit = () => { const c = w.host; ship.resize(c.clientWidth || innerWidth, c.clientHeight || innerHeight); }; fit(); addEventListener('resize', fit); const back = w.S.throne.clone(); inShip = true;
    const seat = () => { const a = actorOf(w, driver) ?? w.dousha; seatWho = actorOf(w, driver) ? driver : 'dousha'; for (const k of cast(w)) { const b = actorOf(w, k)!; if (b.object.parent !== w.stage.scene) { w.stage.scene.add(b.object); b.object.visible = false; } } a.object.visible = true; ship.seatActor(a.object); a.current = ''; a.play('Sitting_Idle_Loop', { fade: 0 }); a.settle(); studioLight(a.light, 0xa49cd0, 0xfff0e0); ship.setRival(rival && actorOf(w, rival) && rival !== seatWho ? actorOf(w, rival) : null, rival); w.crown.visible = meta.wins > 0; w.phones.visible = seatWho === 'dousha'; };
    w.flash(); synthTone(220, .6, 'sawtooth', .04, 880); synthNoise(.5, .05, 2000, .3); w.stage.grade({ exp: 1.0, bloom: .55, vig: .3 }); 
    const M = w.stage.post.final.mat.uniforms;
    w.setModal({ hud: false, view: () => ({ scene: ship.scene, cam: ship.camera }), get music() { const r = ctl.run as any; return r ? (r.boss && !r.boss.def.elite ? 'stream_boss' : 'stream_battle') : 'stream_title'; },
      update: dt => { const a = actorOf(w, seatWho)!; if (ctl.run) (ctl.run as any).fpHit = ship.fp; ship.update(dt, ctl.run); if (seatWho !== 'dousha') a.update(dt); const r = ship.rivalActor as Actor | null; if (r && r !== a) r.update(dt); M.uManga.value += (layer - M.uManga.value) * Math.min(1, dt * 10); const s = ship.shock; M.uShock.value.set(s.x, s.y, s.t, s.t < 1 ? s.k : 0); faceT -= dt; if (faceT <= 0 && faceT > -9) { faceT = -10; mood(w, seatWho, 'idle'); } if (talkT > 0 && (talkT -= dt) <= 0) a.play('Sitting_Idle_Loop', { fade: .3 }); grazeCd -= dt; },
      end: () => { removeEventListener('resize', fit); titleOff?.(); titleOff = null; ctl.run?.dispose(); ctl.run = null; inShip = false; layer = 0; M.uManga.value = 0; M.uShock.value.set(0, 0, 1, 0); ship.setRival(null, null); for (const k of cast(w)) { const b = actorOf(w, k)!; w.stage.scene.add(b.object); mood(w, k, 'idle'); b.object.visible = true; } w.phones.visible = false; w.stage.light(outdoor().mode); w.player.place(back, 0, Math.PI * .1); w.dousha.current = ''; w.dousha.play('Idle_Loop', { fade: 0 }); put('shitsu', pos.shitsu); if (o.kaoru) put('kaoru', pos.kaoru); w.casters(); } });
    seat(); title();
    function title() { titleOn = true; const root = dk.openTitle(w.host, meta, { start: () => { titleOff = null; titleOn = false; go(); }, exit: () => { titleOff = null; titleOn = false; leave(); }, who: () => openPick(w, { me: driver, opp: rival ? [rival] : [] }, 1, 0, p => { if (p) { driver = p.me; rival = p.opp[0] ?? null; o.driver = driver; o.rival = rival ?? undefined; saveOutdoor(); } w.stage.grade({ exp: 1, bloom: .55, vig: .3 }); seat(); }) }); titleOff = root; }
    function go() { viewers = 7; ctl.run = new dk.StreamRun(w.host, meta, r => { ctl.run = null; mood(w, seatWho, 'idle'); faceT = 0; lastRun = r; layer = 0; ship.fp = false; const pay = Math.min(30, Math.floor(r.gifts / 6) + (r.won ? 10 : 0)); if (pay) w.coin(pay); w.crown.visible = meta.wins > 0; title(); }, { react: k => { react(k); if (k === 'hit') ship.bump(.6); if (k === 'bomb' || k === 'phase') ship.bump(.35); }, layer: l => { layer = l; ship.setLayer(l); }, heat: v => { viewers = v; void viewers; }, view: () => ship.toggleView(), rival: () => rival && rival !== seatWho && actorOf(w, rival) ? rival : null, face: k => portrait(w, k as Who) }); }
    function leave() { const r = lastRun; w.flash(); w.endModal(); if (!r) return; lastRun = null; saveMeta(meta); if (pos.shitsu?.a !== 'house') put('shitsu', SH[0]); sayBy('shitsu', r.won ? SB.streamWin : SB.streamLose); if (phase === 'play') { phase = 'after'; w.puff(w.shitsu.object.position.clone().add(V(0, .8, 0))); put('shitsu', SH[0]); trail(); w.later(3.4, () => phase === 'after' && w.area === 'house' && !w.modal && sayBy('shitsu', SB.waitPhoto, 3.2)); } }
  }
  function react(k: ReactKind) {
    const f = (m: Mood, t: number) => { mood(w, seatWho, m); faceT = t; }, talk = (t: number) => { talkT = t; const a = actorOf(w, seatWho)!; if (a.current === 'Sitting_Idle_Loop') a.play('Sitting_Talking_Loop', { fade: .2 }); };
    switch (k) { case 'hit': f('sad', .9); break; case 'bomb': f('happy', 1.8); talk(1.8); break; case 'dodge': f('wow', .7); break; case 'kill': if (faceT <= 0) f('happy', .35); break; case 'graze': if (grazeCd <= 0 && faceT <= 0) { f('wow', .25); grazeCd = .6; } break; case 'boss': f('angry', 2); talk(1.5); break; case 'phase': f('happy', 1.2); talk(1); break; case 'heal': case 'gift': f('happy', 1.2); talk(1.2); break; case 'skill': f('angry', .6); break; case 'event': f('wow', .8); break; case 'win': f('happy', 99); break; case 'lose': f('sad', 99); break; }
  }
  // ======================================================== 下播：地上一串小光点，沙发合照
  const dots: THREE.Mesh[] = []; const dotG = new THREE.CircleGeometry(.055, 14);
  function trail() { const a = w.S.throne, b = V(5.6, 0, -1.8), path = [a, V(3.9, 0, -5.2), V(5.0, 0, -4.2), b]; const c = new THREE.CatmullRomCurve3(path); for (let i = 0; i < 16; i++) { const p = c.getPoint(i / 15), g = w.player.surface(p.x, p.z, 1); const m = new THREE.Mesh(dotG, new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.6, .7), transparent: true, opacity: 0, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(p.x, (g > -1 ? g : 0) + .015, p.z); w.A!.root.add(m); dots.push(m); } }
  w.tick('house', () => dots.forEach((d, i) => { (d.material as THREE.MeshBasicMaterial).opacity = .35 + .35 * Math.sin(w.t * 3.3 - i * .6); }));
  w.inter('house', 'sofaIn', 1, 'camera', () => photo(), () => phase === 'after' && !w.carry);
  function photo() {
    put('shitsu', SH[0]); w.sitAt(w.dousha, V(6.45, .44, -2.02), -Math.PI / 2); let ready = 0; const fin = document.createElement('div'); fin.className = 'iw-own'; fin.style.cssText = 'position:absolute;inset:0;z-index:24;pointer-events:none;opacity:0;transition:opacity .5s'; const c = (s: string) => `<i style="position:absolute;width:54px;height:54px;border:0 solid #fffaf0;${s}"></i>`; fin.innerHTML = c('left:12%;top:12%;border-width:5px 0 0 5px') + c('right:12%;top:12%;border-width:5px 5px 0 0') + c('left:12%;bottom:12%;border-width:0 0 5px 5px') + c('right:12%;bottom:12%;border-width:0 5px 5px 0'); w.host.appendChild(fin);
    w.camTo(V(4.35, 1.12, -1.7), V(6.4, .92, -1.7), 40, 2.6); mood(w, 'dousha', 'happy'); mood(w, 'shitsu', 'happy');
    const shot = () => { if (ready < 1.6) return; fin.remove(); synthNoise(.12, .08, 5000, 1); w.flash(); const url = w.photo(1280, 720); phase = 'done'; dots.splice(0).forEach(d => d.removeFromParent()); w.modal!.esc = w.modal!.press = undefined; w.later(1, () => { w.hooks.photo(url); w.endModal(); }); };
    w.setModal({ hud: false, update: dt => { ready += dt; if (ready > 1.6) { fin.style.opacity = '1'; w.ui.hud(true); w.ui.showPrompt('camera', .5, .84); } }, press: shot, esc: shot, end: () => { fin.remove(); w.camFree(); w.player.place(w.S.sofaIn, -Math.PI / 2); mood(w, 'dousha', 'idle'); mood(w, 'shitsu', 'idle'); w.dousha.play('Idle_Loop', { fade: .2 }); } });
  }

  // ======================================================== 桌游：两个人或者三个人，谁操作谁随便选
  const SEATS = { me: V(11.7, .46, -1.43), n: V(11.7, .46, -3.17), e: V(12.95, .46, -2.3) }; let table: Picked = { me: (o.tableMe as Who) || 'dousha', opp: (o.tableOpp as Who[]) || ['shitsu'] };
  w.inter('house', 'tableIn', .9, 'cards', () => cards(), () => !w.carry && phase !== 'after');
  async function cards() {
    const [{ CardTable }, C, menu, { CarveGame }, { HanamiGame }, { TenHalfGame }] = await Promise.all([import('../cardTable'), import('../cards'), import('../cardMenu'), import('../carve'), import('../hanami'), import('../tenhalf')]); if (w.modal) return; w.face(w.S.table);
    if (cast(w).length > 2) await new Promise<void>(r => w.cover(close => openPick(w, table, 2, 1, p => { close(); if (p) table = p; r(); }))); else table = { me: 'dousha', opp: ['shitsu'] }; const opp = table.opp.filter(x => cast(w).includes(x)); if (!opp.length) opp.push('shitsu'); o.tableMe = table.me; o.tableOpp = opp; saveOutdoor(); const old = { ...pos };
    for (const k of cast(w)) if (!opp.includes(k) && k !== table.me && k !== 'dousha' && pos[k]?.a === 'house') roam(k, 'base');
    const sit = (k: Who, s: THREE.Vector3, ry: number) => { const a = actorOf(w, k)!; w.stage.scene.add(a.object); a.object.visible = true; if (k !== 'dousha') { w.puff(a.object.position.clone().add(V(0, .8, 0))); pos[k] = { a: 'house', p: [s.x, s.y, s.z], ry: ry / D2R, clip: 'Sitting_Idle_Loop', seat: true }; } w.sitAt(a, s, ry); }; sit(opp[0], SEATS.n, 0); if (opp[1]) sit(opp[1], SEATS.e, -Math.PI / 2); const meA = actorOf(w, table.me)!; if (!opp.includes(table.me)) meA.object.visible = false; if (table.me !== 'dousha' && !opp.includes('dousha')) w.dousha.object.visible = false; ctl.hidden = !opp.includes('dousha');
    const bowl = w.dyn('bowl'); if (bowl) bowl.visible = false; const heads = opp.map(k => headPos(actorOf(w, k)!)); let game: any = null, any = false, id: string | null = null, menuOff: (() => void) | null = null; w.stage.light(outdoor().mode, { lamp: .3 } as any); w.casters();
    const tb = new CardTable({ scene: w.stage.scene, dom: w.stage.renderer.domElement, center: V(11.7, w.S.table.y + .002, -2.3), oppHead: heads[0], head2: heads[1], colors: C.COLOR, emote: C.EMOTE, icons: C.ICON, counts: C.COUNTS, tip: (v: any) => game?.showTipPublic?.(v) } as any);
    const md = (who: 0 | 1 | 2, m: 'idle' | 'happy' | 'sad' | 'think') => { if (who === 0) return; const k = opp[who - 1]; if (!k) return; mood(w, k, m); const a = actorOf(w, k)!; a.play(m === 'happy' ? 'Sitting_Talking_Loop' : 'Sitting_Idle_Loop', { fade: .3 }); };
    const chat = (won: boolean) => { const k = opp[0]; if (k === 'shitsu') return sayBy('shitsu', won ? SB.cardLose : SB.cardWin); if (k === 'kaoru') sayBy('kaoru', won ? KAORU.cardLose : KAORU.cardWin); };
    w.setModal({ hud: false, get music() { return id ? 'card_' + id : 'interlude'; }, update: dt => { heads.forEach((h, i) => { headPos(actorOf(w, opp[i])!, h); h.y += .08; }); tb.update(dt); }, end: () => { menuOff?.(); game?.dispose?.(); game = ctl.cardGame = null; tb.dispose(); if (bowl) bowl.visible = true; ctl.hidden = false; w.stage.light(outdoor().mode); w.player.over = null; w.dousha.object.visible = true; w.player.place(w.S.tableIn, 90 * D2R); w.dousha.current = ''; w.dousha.play('Idle_Loop', { fade: 0 }); for (const k of ['shitsu', 'kaoru'] as Who[]) { if (k === 'kaoru' && !o.kaoru) continue; mood(w, k, 'idle'); if (opp.includes(k)) put(k, pos[k]); else put(k, old[k]); } w.casters(); } }); w.modalCam = (cam, dt) => tb.applyCamera(cam, dt);
    const W = () => w.host.clientWidth || innerWidth, H = () => w.host.clientHeight || innerHeight;
    const open = () => { id = null; game = ctl.cardGame = null; menuOff = menu.openCardMenu(w.host, { n: opp.length + 1, pick: (g: string) => { menuOff = null; id = g; const done = (won: boolean, me: number, her: number) => { any = any || won; menu.addRecord({ game: g, won, me, her, date: Date.now() }); w.coin(won ? 5 + 3 * (opp.length - 1) : 1); game = ctl.cardGame = null; open(); };
      const mk = g === 'carve' ? () => new CarveGame(w.host, tb, done, md as any) : g === 'hanami' ? () => new (HanamiGame as any)(w.host, tb, done, md, opp.length) : g === 'tenhalf' ? () => new (TenHalfGame as any)(w.host, tb, done, md, opp.length) : () => { const c = new (C.CardGame as any)(w.host, done, tb, md, opp.length); c.bubbleAt = (who: 0 | 1 | 2) => tb.screenOf(who as any, w.stage.camera, W(), H()); return c; }; game = ctl.cardGame = mk(); }, exit: () => { menuOff = null; w.endModal(); chat(any); } } as any) as any; }; open();
  }

  // ======================================================== 电视、影院大屏、架子、琴、街机
  let tvSeen = false; const tvAct = () => { w.face(V(2.9, 1, -1.75)); if (!tvSeen) { tvSeen = true; w.card(EX.tv); w.reach(); return; } void import('./bili').then(m => m.openScreen(w, 'tv')); };
  w.inter('house', 'tv', 1, 'play', tvAct); w.inter('base', 'screen', 1.6, 'play', () => void import('./bili').then(m => m.openScreen(w, 'cinema'))); w.inter('base', 'sofaIn', 1, 'seat', () => { const s = pos.shitsu && same(pos.shitsu, SH[5]) ? V(6.85, 1.24, -2.35) : V(6.85, 1.24, -3.45); w.sit(s, Math.PI / 2, w.S.sofaIn, { cam: { pos: V(6.1, 2.6, -4.5), look: V(13.9, 2.9, -4.5), fov: 52 }, ask: () => void import('./bili').then(m => m.openScreen(w, 'cinema')) }); });
  w.examine('base', 'bar', 1, NEW.bar); w.inter('base', 'pop', .9, 'hand', () => { if (!w.pay(1)) return; w.face(w.S.pop.clone().add(V(0, 0, -.6))); w.oneShot('Consume', 1.4); for (let i = 0; i < 7; i++) synthNoise(.03, .04, 2400, 1, i * .09); w.gain('popcorn'); }); w.inter('base', 'vending', .9, 'hand', () => w.town.gacha(false));
  w.inter('house', 'display', 1, 'star', () => { w.cover(close => void import('./bag').then(m => m.openShelf(w, close))); }); w.onEnter(id => { if (id === 'house') void import('./bag').then(m => m.drawShelf(w)); });
  const play = (k: string, s: string) => () => { w.face(w.S[s]); void import('./instruments').then(m => m.openInstrument(w, k as any, s)); }; w.inter('house', 'piano', .9, 'note', play('piano', 'piano')); w.inter('house', 'keys', .9, 'note', play('synth', 'keys')); w.inter('house', 'guitar', .9, 'note', play('guitar', 'guitar'));
  ([['cab0', 'taiko'], ['cab1', 'maimai'], ['cab2', 'race']] as const).forEach(([s, k]) => w.inter('house', s, .7, k === 'race' ? 'bolt' : 'note', () => { w.face(w.S[s].clone().add(V(0, 0, -1))); if (k === 'race') void import('../arcade/racer').then(m => m.openRacer(w, true)); else void import('../arcade/rhythm').then(m => m.openRhythm(w, k, true)); }));
  let disc = 0; const LP = ['interlude', 'outdoor', 'night_walk', 'card_letter', 'card_hanami']; w.inter('house', 'record', .9, 'note', () => { disc = (disc + 1) % LP.length; w.reach(); synthNoise(.3, .04, 3000, .6); w.houseMusic = LP[disc]; });

  // ======================================================== 地下影院的暗门和里面的人
  let knock = 6, opened = !!o.kaoru; w.onEnter(id => { if (id === 'base') { const d = w.dyn('poster'); if (d) d.rotation.y = opened ? -1.35 : 0; } if (id === 'cell') void cell(); });
  w.tick('base', dt => { if (o.kaoru || w.modal) return; if ((knock -= dt) < 0) { knock = 7 + Math.random() * 5; const p = w.S.hatch, d = p ? Math.hypot(w.me.x - p.x, w.me.z - p.z) : 9, k = Math.max(.08, 1 - d / 9); for (const t of [0, .22, .44]) synthTone(130, .07, 'sine', .11 * k, 70, t); const g = w.dyn('poster'); if (g) w.tween(.5, q => { g.position.x = (g.userData.at?.[0] ?? 0) + Math.sin(q * 40) * .006 * (1 - q); }); } });
  w.inter('base', 'hatch', 1, () => opened ? 'hand' : 'eye', () => { w.face(w.S.hatch.clone().add(V(-1, 0, 0))); if (!opened) { opened = true; w.card(NEW.hatch); w.reach(); const d = w.dyn('poster'); synthNoise(1.1, .05, 300, .5, .4); synthTone(90, .9, 'sawtooth', .03, 55, .4); if (d) w.later(.5, () => w.tween(1.1, k => { d.rotation.y = -1.35 * (1 - (1 - k) ** 3); })); return; } void w.go('cell', 'spawn', { g: 'panda' }); });
  w.inter('cell', 'exit', .9, 'hand', () => w.go('base', 'hatch', { ry: 90 }));
  async function cell() { const g = w.dyn('gate'), l = w.dyn('lock'); if (g) g.rotation.y = o.kaoru ? -1.5 : 0; if (l) l.visible = !o.kaoru; if (o.kaoru) return; const k = await getKaoru(); if (w.area !== 'cell' || o.kaoru) return; k.object.visible = true; const s = w.S.kaoru; w.sitAt(k, s, w.A!.json.meta.kaoruRy * D2R); mood(w, 'kaoru', 'think'); w.casters(); w.later(1.4, () => w.area === 'cell' && !o.kaoru && sayBy('kaoru', [KAORU.cell[0]])); }
  let ask = 0; w.inter('cell', 'lock', 1.15, 'bang', () => {
    w.face(w.S.kaoru); if (ask++ === 0) sayBy('kaoru', [KAORU.cell[2]], 2.4); w.cover(close => void import('./ui').then(({ openMenu, C }) => openMenu(w.host, [{ g: 'play', c: C.MINT, act: () => { close(); void releaseKaoru(); } }, { g: 'close', c: C.CORAL, act: () => { close(); sayBy('kaoru', [KAORU.cell[1]]); } }], close, 'panda'))); }, () => !o.kaoru, 1.5);
  async function releaseKaoru() { const k = await getKaoru(); o.kaoru = true; saveOutdoor(); if (w.area !== 'cell') return; const l = w.dyn('lock'), g = w.dyn('gate'); w.oneShot('Interact', 1); synthTone(1400, .05, 'square', .05); synthTone(1900, .07, 'square', .05, undefined, .12); synthNoise(.3, .06, 2000, 1, .2); if (l) { const y = l.position.y; w.tween(.6, q => { l.position.y = y * (1 - q * q); l.rotation.z = q * 2; }, () => { l.visible = false; synthTone(180, .1, 'square', .05, 80); }); } if (g) w.later(.7, () => w.tween(.9, q => { g.rotation.y = -1.5 * (1 - (1 - q) ** 3); }));
    w.later(1.8, () => { if (w.area !== 'cell') return; const s = w.S.free ?? w.S.kaoru; k.object.position.copy(s); k.object.rotation.set(0, Math.atan2(w.me.x - s.x, w.me.z - s.z), 0); k.current = ''; k.play('Dance_Loop', { fade: .2 }); k.settle(); mood(w, 'kaoru', 'happy'); sayBy('kaoru', [KAORU.free[0]], 2.6); for (let i = 0; i < 5; i++) synthTone([523, 659, 784, 1047, 1319][i], .2, 'triangle', .05, undefined, i * .09); });
    w.later(5, () => { if (w.area !== 'cell') return; sayBy('kaoru', [KAORU.free[1]], 2.6); k.play('Idle_Loop'); }); w.later(8, () => { mood(w, 'kaoru', 'idle'); if (w.area === 'cell') { w.puff(k.object.position.clone().add(V(0, .8, 0))); k.object.visible = false; w.casters(); } pos.kaoru = KA[1]; }); }
  w.tick('cell', () => { const b = w.dyn('bulb'); if (b) b.rotation.z = Math.sin(w.t * 1.5) * .16; });

  function dispose() { titleOff?.(); ctl.run?.dispose(); ctl.cardGame?.dispose?.(); }
  void sfx; void titleOn; void inShip; void ROT; return ctl;
}
