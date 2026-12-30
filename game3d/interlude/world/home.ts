// 家（一楼到阁楼、卧室、晾衣台、地下影院、暗室）里能做的事：开播、桌游、合照、冰箱橘子、看电视、摆架子、弹琴……
// 剧情气泡和物品说明都来自 story/interlude_barks.ts，一个字没改；新东西的短句在 texts.ts。
import * as THREE from 'three';
import { initTank } from './tank';
import { initGoods } from './goods';
import { initStay, HOME, type Spot } from './stay';
import { EARN, PRICE, firstWin } from './eco';
import { V, D2R, isNight, pick, type World } from './main';
import { NEW, KAORU, GUEST, BILI, SLEEP, STAY } from './texts';
import { actorOf, cast, headPos, mood, player, portrait, type Mood, type Who } from './actors';
import { EVERYONE, NAME, type Guest } from '../people';
import { SEAT_ANGS } from '../cardTable';
import { openPick, type Picked } from './pick';
import type { Actor, Clip } from '../cast';
import { outdoor, saveOutdoor } from '../outdoor/state';
import { at, atWork, bedtime, between, clock, dark } from '../outdoor/clock';
import { openMenu, C as COL } from './ui';
import { INTERLUDE_SHITSU_BARKS as SB, INTERLUDE_EXAMINE as EX } from '../../../story/interlude_barks';
import { studioLight } from '../gfx/toon';
import { U, probeLit } from '../gfx/env';
import { ensureStyles } from '../stream';
import { loadMeta, saveMeta, type Meta } from '../streamMeta';
import { synthNoise, synthTone, sfx } from '../../../core/audio';
import type { RunResult, ReactKind, StreamRun } from '../danmaku';
import { SHOOT } from './texts';
import { review } from './camera';

/** 小室会待的地方 */
const SH: Spot[] = [
  { a: 'house', p: [6.45, .44, -1.35], ry: -90, clip: 'Sitting_Idle_Loop', seat: true }, { a: 'house', p: [11.7, .46, -3.17], ry: 0, clip: 'Sitting_Idle_Loop', seat: true },
  { a: 'house', p: [10.4, 0, -7.75], ry: 180, clip: 'Idle_Loop' }, { a: 'house', p: [8.9, 2.9, -6.4], ry: 30, clip: 'Idle_FoldArms_Loop' }, { a: 'house', p: [9.3, 0, -.75], ry: 0, clip: 'Idle_Loop' },
  { a: 'base', p: [6.85, 1.24, -3.45], ry: 90, clip: 'Sitting_Idle_Loop', seat: true }, { a: 'up', p: [3.4, 0, -4.9], ry: 40, clip: 'Idle_Loop' }, { a: 'roof', p: [.35, 0, .35], ry: 25, clip: 'Idle_Loop' },
];
/** 夜里：大床靠里那半边 */ const SH_BED: Spot = { a: 'up', p: [1.12, .57, -3.9], ry: 90, clip: 'Lie_Loop', seat: true };
/** 海月薰和来做客的人会待的地方（和别人错开；二楼卧室是豆沙和小室的，不安排客人） */
const KA: Spot[] = [
  { a: 'house', p: [10.4, 5.8, -3.0], ry: 200, clip: 'Idle_Loop' }, { a: 'house', p: [11.35, 0, -4.5], ry: 15, clip: 'Idle_Talking_Loop' }, { a: 'house', p: [11.2, 2.9, -3.3], ry: 60, clip: 'Idle_Loop' }, { a: 'house', p: [6.45, .44, -2.2], ry: -90, clip: 'Sitting_Idle_Loop', seat: true },
  { a: 'base', p: [2.6, 1.2, -5.6], ry: 150, clip: 'Idle_Loop' }, { a: 'roof', p: [-2.6, 0, -.2], ry: 60, clip: 'Idle_Loop' }, { a: 'house', p: [5.4, 0, -4.4], ry: 140, clip: 'Idle_Loop' }, { a: 'house', p: [13.6, 0, -4.2], ry: -60, clip: 'Idle_Loop' }, { a: 'base', p: [1.5, 1.2, -6.2], ry: 130, clip: 'Idle_Loop' },
];
/** 每个桌游一首（core/bgmfiles.ts） */ const CARD_BGM: Record<string, string> = { letter: 'pt_letter', carve: 'pt_carve', hanami: 'pt_hanami', tenhalf: 'pt_cards' };
export interface HomeCtl { ready: Promise<void>; hidden: boolean; kaoruFree: boolean; bubbleAt(): { x: number; y: number } | null; pushers(): { x: number; y: number; z: number; r: number }[]; dispose(): void; sayBy(who: Who, l: readonly string[], sec?: number): void; cards(): void; throne(): void; run: StreamRun | null; ship: any; phase: string; cardGame: any; releaseKaoru(): Promise<void>; /** 请客人来家里玩（换一天就回去） */ invite(who: Guest): Promise<void>; guest(who: Who): Promise<Actor | null>; put(who: Who, s: Spot | null): void; /** 正在开派对（菜单里可以结束） */ readonly party: boolean; endParty(): void }

export function setupHome(w: World): HomeCtl {
  const loading = new Map<Who, Promise<Actor | null>>();
  const o = outdoor(); let speaker: Who = 'shitsu'; const pos = Object.fromEntries(EVERYONE.map(k => [k, null])) as Record<Who, Spot | null>, OTHERS = EVERYONE.slice(1); let meta: Meta = loadMeta(); let phase: 'play' | 'after' | 'done' = 'play', first = true;
  if (import.meta.env.DEV) (window as any).__home = { photo: () => { phase = 'after'; put('shitsu', SH[0]); trail(); photo(); }, pos, put, roam, sleep, hours, vis: (k: Who) => !!actorOf(w, k)?.object.visible, o };
  const ctl: HomeCtl = { ready: Promise.resolve(), hidden: false, get kaoruFree() { return !!outdoor().kaoru; }, bubbleAt, pushers, dispose, sayBy, cards: () => cards(), throne: () => throne(), run: null, ship: null, get phase() { return phase; }, cardGame: null, releaseKaoru, invite, guest, put, get party() { return st.party.on; }, endParty: () => st.end() } as HomeCtl;
  ensureStyles();
  ctl.ready = Promise.all(living().map(guest)).then(() => {});

  // ======================================================== 小室和海月薰在哪
  /** 现在住在家里、或者来做客的人 */
  function living(): Who[] { return ['shitsu', ...OTHERS.slice(1).filter(k => k === 'kaoru' ? o.kaoru : o.visit?.includes(k) || o.stay?.includes(k) && !atWork())]; }
  function guest(who: Who): Promise<Actor | null> { const a = actorOf(w, who); if (a) return Promise.resolve(a); let p = loading.get(who); if (!p) { p = import('./guests').then(m => m.loadGuest(who as Guest)).then(k => { if (k) { k.object.visible = false; w.guests.set(who, k); w.stage.scene.add(k.object); } else loading.delete(who); /* 没下载成：下次再试 */ return k; }); loading.set(who, p); p.catch(() => loading.delete(who)); } return p; }
  const getKaoru = () => guest('kaoru');
  async function invite(who: Guest) { if (!(o.visit ??= []).includes(who)) o.visit.push(who); o.visitD = clock().d; saveOutdoor(); await guest(who); if (pos[who] && HOME.includes(pos[who]!.a)) return; pos[who] = null; roam(who); }
  function put(who: Who, s: Spot | null) { const a = actorOf(w, who); if (!a) return; pos[who] = s; const here = !!s && s.a === w.area; a.object.visible = here; if (!s || !here) { w.casters(); return; } if (a.object.parent !== w.stage.scene) w.stage.scene.add(a.object); const p = V(...s.p); if (s.seat) w.sitAt(a, p, s.ry * D2R, s.clip); else { const g = w.player.surface(p.x, p.z, p.y + .5); a.object.position.set(p.x, g > p.y - .5 ? g : p.y, p.z); a.object.rotation.set(0, s.ry * D2R, 0); a.play(s.clip, { fade: 0 }); a.settle(); } w.casters(); }
  const same = (a: Spot | null, b: Spot) => !!a && a.a === b.a && Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2]) < 1.1;
  let atTable = false; // 正在打牌：桌边的位子留给牌友
  /** 作息：夜里各回各的床；早上小室在厨房，客人在客厅等早饭 */
  function roam(who: Who, prefer?: string) { const night = bedtime(), early = between(7, 9.5); if (who === 'shitsu' && phase !== 'after' && !atTable && (between(23.5, 7) || early && Math.random() < .7)) { const s = early ? SH[2] : SH_BED; put(who, s); mood(w, who, early ? 'idle' : 'sleep'); return; } if (early) prefer = 'house'; const mine = who !== 'shitsu' && (night || !early && Math.random() < (prefer === 'guest' || dark() ? .6 : .3)) ? st.own(who) : null; if (mine) { put(who, mine); mood(w, who, /Lie/.test(mine.clip) ? 'sleep' : 'idle'); return; } mood(w, who, 'idle'); const list = who === 'shitsu' ? SH : KA, other = living().filter(k => k !== who).map(k => pos[k]); let c = list.filter(s => !other.some(q => same(q, s)) && s !== pos[who] && !(s.a === 'roof' && outdoor().mode === 'rain') && !(atTable && s.a === 'house' && Math.hypot(s.p[0] - 11.7, s.p[2] + 2.3) < 2.2)); if (prefer && Math.random() < .6) { const q = c.filter(s => s.a === prefer); if (q.length) c = q; } if (c.length) put(who, pick(c)); }
  let roamT = 60; const st = initStay(w, { living, put, roam, guest, sayBy, pos });
  // ---------------- 请来的人住一晚，第二天早上九点以后回去；答应长住的人白天去上班
  function depart(L: Who[], line: (k: Who) => string, told: string) {
    if (!L.length) return; const here = L.filter(k => pos[k]?.a === w.area && actorOf(w, k)?.object.visible); for (const k of L) if (!here.includes(k)) put(k, null);
    if (!here.length || w.time.hidden) { for (const k of here) put(k, null); if (HOME.includes(w.area)) w.later(w.time.hidden ? 4.6 : .3, () => { if (!w.modal) w.card(told); }); return; }
    here.forEach((k, i) => w.later(i * 2.6, () => { const a = actorOf(w, k); if (!a?.object.visible || pos[k]?.a !== w.area) return; mood(w, k, 'happy'); sayBy(k, [line(k)], 2.4); w.later(2.3, () => { w.puff(a.object.position.clone().add(V(0, .9, 0))); put(k, null); }); }));
  }
  /** 长住的人出门上班 */ const offWork = (L: Who[]) => depart(L, k => STAY.off[k] ?? '……', L.length ? SLEEP.work(L.map(k => NAME[k]).join('、')) : '');
  let seenWork = atWork(), checkT = 0;
  function hours() {
    const c = clock(); if (o.visit?.length && o.visitD === undefined) o.visitD = c.d; if (st.party.on) return;
    if (o.visit?.length && c.d > o.visitD! && c.t >= at(9)) { const L = o.visit.filter(k => !o.stay?.includes(k)) as Who[], S = o.visit.filter(k => o.stay?.includes(k)) as Who[]; o.visit = []; o.visitD = undefined; saveOutdoor(); depart(L, k => STAY.no[k] ?? '……', L.length > 1 ? SLEEP.gone : L.length ? SLEEP.one(NAME[L[0]]) : ''); if (atWork() && seenWork && HOME.includes(w.area)) offWork(S); /* 从上班时段直接翻到第二天的上班时段：下面看不出换过班 */ }
    const wk = atWork(); if (wk !== seenWork) { seenWork = wk; const L = (o.stay ?? []).filter(k => !o.visit?.includes(k)) as Who[]; if (wk && HOME.includes(w.area)) offWork(L); else if (!wk) for (const k of L) void guest(k).then(() => { if (!pos[k] || !HOME.includes(pos[k]!.a)) { pos[k] = null; if (HOME.includes(w.area)) roam(k); } }); }
  }
  w.tick('*', dt => { if ((checkT -= dt) < 0 && (!w.modal || w.modal.hud) && !w.going2) { checkT = 1; hours(); } });
  // 时段一换：盖着画面就全部重新安排；没盖着就等她们走出画面再挪
  w.time.on(t => { if (st.party.on && !t.day) return; if (t.hidden) { hours(); if (phase !== 'after') for (const k of living()) pos[k] = null; } else roamT = Math.min(roamT, 2); });
  w.onEnter(id => {
    const L = living(); if (!HOME.includes(id)) { for (const k of L) put(k, pos[k]); return; }
    if (first) { first = false; for (const k of L) put(k, k === 'shitsu' ? SH[1] : k === 'kaoru' ? KA[1] : null); for (const k of L.slice(1)) if (!pos[k]) roam(k); return; }
    // 换楼层回来的时候，她们可能已经挪地方了；下播等合照时小室一直在沙发上
    for (const k of L) if (k === 'shitsu' && phase === 'after') put(k, SH[0]); else if (st.party.on) put(k, pos[k]); else if (!pos[k] || !!pos[k] && /Lie/.test(pos[k]!.clip) !== bedtime() && Math.random() < .9 || !HOME.includes(pos[k]!.a) || Math.random() < .55) roam(k, id); else put(k, pos[k]);
    // 不在这一层的人一律藏好：她们的位置是按自己那层的坐标记的，不藏就会飘在窗外
    for (const k of OTHERS) { const x = actorOf(w, k); if (x && pos[k]?.a !== id && x.object.parent === w.stage.scene) x.object.visible = false; }
    if (id === 'house' && o.catHome) cat(); else if (kitty) kitty.visible = false;
  });
  w.tick('*', dt => { if (w.modal || w.going2) return; if ((roamT -= dt) > 0) return; roamT = 50 + Math.random() * 40; if (!HOME.includes(w.area) || st.party.on) return; for (const who of living()) { const a = actorOf(w, who); if (!a || (who === 'shitsu' && (phase === 'after' || want))) continue; const p = pos[who]; if (p && /Lie/.test(p.clip) && bedtime() && a.object.visible) continue; if (p && p.a === w.area && a.object.visible) { const q = w.project(a.object.position.clone().setY(a.object.position.y + 1)); if (q && q.x > -.1 && q.x < 1.1 && q.y > -.1 && q.y < 1.1) continue; } roam(who); } });
  function pushers() { const r: { x: number; y: number; z: number; r: number }[] = []; for (const who of OTHERS) { const a = actorOf(w, who), s = pos[who]; if (a?.object.visible && s && !s.seat && a.object.parent === w.stage.scene) { const p = a.object.position; r.push({ x: p.x, y: p.y, z: p.z, r: .24 }); } } return r; }
  function bubbleAt() { const a = actorOf(w, speaker); if (!a || !a.object.visible || a.object.parent !== w.stage.scene) return null; const h = headPos(a); h.y += .34; return w.project(h); }
  function sayBy(who: Who, l: readonly string[], sec?: number) { speaker = who; w.say(l, sec); }
  // 有人走近：转头看一眼（站着的转身体，坐着的不动）
  for (const who of OTHERS) w.tick('*', dt => { const a = actorOf(w, who), s = pos[who]; if (!a?.object.visible || !s || s.seat || w.modal || s.a !== w.area) return; const p = a.object.position, d = Math.hypot(w.me.x - p.x, w.me.z - p.z), to = d < 1.7 ? Math.atan2(w.me.x - p.x, w.me.z - p.z) : s.ry * D2R; a.object.rotation.y += Math.atan2(Math.sin(to - a.object.rotation.y), Math.cos(to - a.object.rotation.y)) * Math.min(1, dt * 4); });

  // ======================================================== 门和楼梯
  w.inter('house', 'doorIn', .85, 'hand', () => w.go('town', 'doorOut', { ry: 90, g: outdoor().mode }), () => w.carry?.kind !== 'parcel');
  w.inter('house', 'upDoor', .8, 'hand', () => w.go('up', 'stairs', { ry: 0 })); w.inter('up', 'stairs', .75, 'hand', () => w.go('house', 'upDoor', { ry: 0 }));
  w.inter('house', 'baseDoor', .9, 'hand', () => w.go('base', 'spawn', { ry: 90 })); w.inter('base', 'exit', .9, 'hand', () => w.go('house', 'baseIn', { ry: 0 }));
  w.inter('up', 'roofDoor', .8, 'window', () => { w.card('推开窗户，从这里可以爬到屋顶的晾衣台。'); w.later(.7, () => void w.go('roof', 'spawn')); }); w.inter('roof', 'exit', .8, 'window', () => w.go('up', 'roofDoor', { ry: 180 }));

  // ======================================================== 查看
  w.examine('house', 'clock', .9, EX.clock); w.examine('house', 'bath', .9, EX.bath); w.examine('house', 'toilet', .7, EX.throne);
  w.examine('up', 'desk', .9, EX.upDesk); w.examine('up', 'books', .85, EX.upBooks); w.examine('up', 'wardrobe', .85, EX.upWardrobe); w.examine('up', 'window', .8, () => o.mode === 'dusk' ? EX.upWindow : NEW.window[o.mode]);
  w.inter('house', 'scope', .9, 'eye', () => { w.face(w.S.scope.clone().add(V(0, 0, -1))); void import('./scope').then(m => m.openScope(w)); }); w.examine('roof', 'laundry', 1, '晾着的宝蓝外套和奶油毛衣，被风吹得一晃一晃。');
  // 床：坐下弹两下
  const bounce = (seat: THREE.Vector3, ry: number, back: THREE.Vector3, ask?: () => void) => { let n = 0; w.sit(seat, ry, back, { ask, hint: BILI.hint, update: dt => { n += dt; const y = Math.abs(Math.sin(n * 5.2)) * Math.max(0, .22 - n * .07); w.dousha.object.position.y = base + y; }, end: () => {} }); const base = w.dousha.object.position.y; for (let i = 0; i < 4; i++) synthTone(120, .12, 'sine', .07, 60, .15 + i * .6); };
  let bedSeen = false; w.inter('up', 'bed', 1, 'bed', () => {
    w.face(V(1.2, .6, -3)); const sit = () => { if (!bedSeen) { bedSeen = true; w.card(EX.upBed); } bounce(w.S.bedS.clone(), Math.PI / 2, w.S.bed); }, day = !dark() && clock().t < at(17);
    w.cover(close => { const go = (f: () => void) => () => { close(); f(); }; openMenu(w.host, [{ g: 'panda', label: SLEEP.sit, c: COL.LEMON, act: go(sit) }, { g: 'bed', label: SLEEP.night, c: '#b39cff', act: go(() => sleep(false)) }, ...(day ? [{ g: 'day' as const, label: SLEEP.nap, c: COL.MINT, act: go(() => sleep(true)) }] : [])], close, 'bed'); });
  }, () => !w.carry);
  /** 躺下、关灯，翻到第二天早上（或者只眯两个钟头） */
  function sleep(nap: boolean) {
    const me = w.dousha, rest = w.S.lieD; w.player.goal = null; w.player.heading = Math.PI / 2; w.sitAt(me, rest, Math.PI / 2, 'Lie_Loop'); mood(w, 'dousha', 'sleep'); if (!nap && phase !== 'after' && !st.party.on && !st.asleep('shitsu')) { put('shitsu', SH_BED); mood(w, 'shitsu', 'sleep'); }
    w.camTo(V(3.5, 2.05, -1.75), V(.75, .62, -3.35), 44, 2.2); let t = 0, dim = 1, gone = false; if (!nap) w.card(pick(SLEEP.zz)); synthTone(392, .5, 'sine', .03, 330, .3); synthTone(330, .7, 'sine', .03, 262, .9);
    w.setModal({ hud: false, music: null, update: dt => { t += dt; if (!nap && dim > .12) { dim = Math.max(.12, dim - dt * .5); w.stage.light(o.mode, { lamp: dim } as any); } if (t < (nap ? 1.6 : 2.9) || gone) return; gone = true; const c = clock(); void w.time.to(nap ? Math.min(at(18), c.t + 120) : at(7, 30), undefined, () => { w.endModal(); }).then(() => { const c2 = clock(), L = living().slice(1).filter(k => o.visit?.includes(k)); w.later(1.2, () => { w.card(nap ? pick(SLEEP.naps) : c2.w === 'rain' ? SLEEP.rain : c2.w === 'fest' ? SLEEP.fest : pick(SLEEP.morning)); if (!nap && L.length) w.later(3.2, () => { if (!w.modal) w.card(SLEEP.guests); }); }); }); }, end: () => { mood(w, 'dousha', 'idle'); w.camFree(true); w.player.place(w.S.bed, Math.PI / 2); me.current = ''; me.play('Idle_Loop', { fade: 0 }); } });
  } w.inter('house', 'sofaIn', .7, 'bed', () => { bounce(coseat('tv'), -Math.PI / 2, w.S.sofaIn, () => void watch('tv')); if (pos.shitsu?.a === 'house') sayBy('shitsu', SB.sofaBounce); }, () => phase !== 'after' && !w.carry);
  w.inter('house', 'mattress', .9, 'seat', () => w.sit(V(4.72, 6.14, -1.95), Math.PI / 2, w.S.mattress, { clip: 'Seiza_Loop' })); w.examine('up', 'vanity', .85, NEW.vanity); w.examine('up', 'bed2', .85, NEW.bed2, () => { if (st.asleep('shitsu')) sayBy('shitsu', STAY.sleep, 2.2); });
  initTank(w); initGoods(w); /** 每天第一次赢 */ const dayWin = (k: Parameters<typeof firstWin>[0]) => { const n = firstWin(k); if (n) w.later(1.6, () => { w.coin(n); w.ui.pill(`今天第一次赢　+${n}`, 120, 2400); }); };
  w.inter('house', 'gswing', .9, 'seat', () => w.sit(V(5.6, .3, 5.2), 24 * D2R, w.S.gswing));
  // 日历：拨时间；床头随身听；书架上的小熊猫
  w.inter('up', 'calendar', .9, 'note', () => { w.face(w.S.calendar); w.time.open(); });
  w.inter('up', 'walkman', .8, 'phones', () => { w.reach(); window.dispatchEvent(new Event('walkman:open')); w.card('拿起床头的随身听，戴上耳机。（也可以随时按 M）'); });
  let fig: THREE.Object3D | null = null; w.onEnter(id => { fig = null; if (id === 'up' && o.pandaFigure) void import('./toys').then(async m => { await m.loadToys(); if (w.area !== 'up' || fig) return; fig = m.toy('fig', () => w.A); fig.rotation.y = -.35; fig.position.copy(w.S.figure); w.prop(fig); }); });
  // 晾衣台：坐垫上翻照片
  w.inter('roof', 'cushion', .9, 'seat', () => { const list = [...o.photos]; if (o.morsePhoto) list.unshift('hidden'); const cam = { pos: V(-3.6, 1.5, 3.2), look: V(-1.4, .7, .2), fov: 46 }; w.sit(V(-1.8, .1, .85), 20 * D2R, w.S.cushion, { cam, clip: 'Seiza_Loop', lines: list.length ? ['坐下来，翻翻手机里的照片。'] : isNight() ? ['天上的星星比街上看到的多好多。', '……那颗最亮的，是不是飞机。'] : ['坐在这里能看到整条街的屋顶。', '远处的电车一节一节亮起灯。'] }); if (list.length) w.later(.9, () => void w.town.album(list)); });
  // 猫跟回家以后睡在沙发边
  let kitty: THREE.Object3D | null = null; function cat() { if (kitty) { kitty.visible = true; if (kitty.parent !== w.A!.root) w.A!.root.add(kitty); return; } void import('../doushaAcc').then(m => { if (kitty || w.area !== 'house') return; kitty = m.sleepyCat(); kitty.traverse(x => { const h = x as THREE.Mesh; if (h.isMesh) probeLit(h, () => w.A); }); kitty.position.set(5.6, .02, -.55); w.A!.root.add(kitty); }); }
  w.tick('house', () => { if (kitty?.visible) kitty.scale.y = 1 + Math.sin(w.t * 1.6) * .025; }); w.inter('house', () => kitty?.visible ? kitty.position : null, .9, 'cat', () => { w.card(NEW.cat); w.oneShot('Crouch_Idle_Loop', 1.2); synthTone(220, .5, 'sine', .03, 200); synthTone(230, .5, 'sine', .03, 210, .5); });

  // ======================================================== 橘子
  let want = false, wantT = 45; const near = (who: Who) => () => { const a = actorOf(w, who); return a?.object.visible && pos[who]?.a === w.area && a.object.parent === w.stage.scene ? a.object.position : null; };
  w.inter('house', 'fridge', .85, 'fridge', () => { w.face(w.S.fridge.clone().add(V(0, 0, -1))); w.oneShot('Chest_Open', .9, () => { void import('../props').then(m => { const g = m.makeOrangeFruit(); w.pickUp('orange', g); }); }); });
  w.tick('*', dt => { if (!HOME.includes(w.area) || w.modal || want || phase === 'after' || (wantT -= dt) > 0) return; if (pos.shitsu?.a !== w.area || st.asleep('shitsu') || st.party.on) { wantT = 15; return; } want = true; speaker = 'shitsu'; w.ui.bubble('orange', 6); });
  const give = (who: Who) => { const a = actorOf(w, who)!; w.face(a.object.position); w.oneShot('Interact', .8, () => { w.dropCarry(true); speaker = who; if (who === 'shitsu' && want) { want = false; wantT = 180; sayBy('shitsu', SB.gotOrange); } else if (who !== 'shitsu') sayBy(who, GUEST[who as Guest].orange); else w.ui.bubble('heart', 2); mood(w, who, 'happy'); w.later(3, () => mood(w, who, 'idle')); if (!pos[who]?.seat) { a.play('Yes', { loop: false, done: () => a.play(pos[who]?.clip ?? 'Idle_Loop') }); } }); };
  for (const who of OTHERS) {
    w.inter('*', near(who), 1.15, 'orange', () => give(who), () => w.carry?.kind === 'orange' && !st.asleep(who), 1.75);
    // 空着手走过去：打个招呼。小室只冒小图标，客人会说两句
    w.inter('*', near(who), 1.05, 'heart', () => { const a = actorOf(w, who)!; w.face(a.object.position); w.reach(); speaker = who; if (who === 'shitsu' && st.asleep(who)) { sayBy(who, STAY.sleep, 2.4); return; } if (who !== 'shitsu') { st.menu(who as Guest, () => { sayBy(who, GUEST[who as Guest].home); mood(w, who, 'happy'); w.later(2.2, () => mood(w, who, 'idle')); }); return; } else if (want) w.ui.bubble('orange', 3); else { const t = w.town.canBark(); if (t) sayBy('shitsu', [t]); else w.ui.bubble(pick(['heart', 'cards', 'note', 'orange', 'panda'] as const), 2.2); } mood(w, who, 'happy'); w.later(2.2, () => mood(w, who, 'idle')); }, () => !w.carry && (who === 'shitsu' || living().includes(who)) && HOME.includes(w.area), 1.75);
  }

  // ======================================================== 厕所大战
  const ROT = Math.PI; let driver: Who = (o.driver as Who) || 'dousha', rival: Who | null = (o.rival as Who) || null, seatWho: Who = 'dousha', faceT = 0, talkT = 0, grazeCd = 0, layer = 0, viewers = 7, lastRun: RunResult | null = null, inShip = false, titleOn = false, titleOff: (() => void) | null = null;
  w.inter('house', 'throne', .8, 'crown', () => throne(), () => !w.carry);
  async function throne() {
    const from = w.area, at = w.me.clone(); w.face(w.S.toilet); if (pos.shitsu?.a === 'house') sayBy('shitsu', SB.sitThrone); w.player.goal = null; const [{ DoushaShip }, dk] = await Promise.all([import('../cockpit'), import('../danmaku')]); if (w.modal || w.going2 || w.covered || w.area !== from || w.me.distanceTo(at) > .8) return;   // 下载的时候走开了：不硬拉回来
    w.phones.visible = true; ctl.ship ??= new DoushaShip(w.stage.post.tier === 'low'); const ship = ctl.ship; ship.init(w.stage.renderer); const fit = () => { const c = w.host; ship.resize(c.clientWidth || innerWidth, c.clientHeight || innerHeight); }; fit(); addEventListener('resize', fit); const back = w.S.throne.clone(); inShip = true;
    const seat = () => { const a = actorOf(w, driver) ?? w.dousha; seatWho = actorOf(w, driver) ? driver : 'dousha'; for (const k of EVERYONE) { const b = actorOf(w, k); if (b && b.object.parent !== w.stage.scene) { w.stage.scene.add(b.object); b.object.visible = false; } } a.object.visible = true; ship.seatActor(a.object); a.current = ''; a.play('Sitting_Idle_Loop', { fade: 0 }); a.settle(); studioLight(a.light, 0xa49cd0, 0xfff0e0); ship.setRival(rival && actorOf(w, rival) && rival !== seatWho ? actorOf(w, rival) : null, rival); w.crown.visible = meta.wins > 0; w.phones.visible = seatWho === 'dousha'; };
    w.flash(); synthTone(220, .6, 'sawtooth', .04, 880); synthNoise(.5, .05, 2000, .3); w.stage.grade({ exp: 1.0, bloom: .55, vig: .3 }); 
    const M = w.stage.post.final.mat.uniforms;
    w.setModal({ hud: false, view: () => ({ scene: ship.scene, cam: ship.camera }), get music() { const r = ctl.run as any; if (!r) return 'stream_title'; const n = r.act ?? 0, b = r.boss && !r.boss.def.elite; return b ? (n === 1 ? 'pt_boss2' : n === 2 && !/Kimo/.test(r.boss.def.name) ? 'pt_boss3' : 'stream_boss') : ['stream_battle', 'pt_battle2', 'pt_battle3'][n]; },
      update: dt => { const a = actorOf(w, seatWho)!; if (ctl.run) (ctl.run as any).fpHit = ship.fp; ship.update(dt, ctl.run); if (seatWho !== 'dousha') a.update(dt); const r = ship.rivalActor as Actor | null; if (r && r !== a) r.update(dt); M.uManga.value += (layer - M.uManga.value) * Math.min(1, dt * 10); const s = ship.shock; M.uShock.value.set(s.x, s.y, s.t, s.t < 1 ? s.k : 0); faceT -= dt; if (faceT <= 0 && faceT > -9) { faceT = -10; mood(w, seatWho, 'idle'); } if (talkT > 0 && (talkT -= dt) <= 0) a.play('Sitting_Idle_Loop', { fade: .3 }); grazeCd -= dt; },
      end: () => { removeEventListener('resize', fit); titleOff?.(); titleOff = null; ctl.run?.dispose(); ctl.run = null; inShip = false; layer = 0; M.uManga.value = 0; M.uShock.value.set(0, 0, 1, 0); ship.setRival(null, null); for (const k of EVERYONE) { const b = actorOf(w, k); if (!b) continue; w.stage.scene.add(b.object); mood(w, k, 'idle'); b.object.visible = k === 'dousha'; } w.phones.visible = false; w.stage.light(outdoor().mode); w.player.place(back, 0, Math.PI * .1); w.dousha.current = ''; w.dousha.play('Idle_Loop', { fade: 0 }); for (const k of OTHERS) put(k, living().includes(k) ? pos[k] : null); w.casters(); } });
    await Promise.all([guest(driver), rival ? guest(rival) : null]); if (!inShip) return; seat(); title();
    function title() { titleOn = true; const root = dk.openTitle(w.host, meta, { start: () => { titleOff = null; titleOn = false; go(); }, exit: () => { titleOff = null; titleOn = false; leave(); }, who: (shut, ready) => openPick(w, { me: driver, opp: rival ? [rival] : [] }, 1, 0, p => { shut(); if (p) { driver = p.me; rival = p.opp[0] ?? null; o.driver = driver; o.rival = rival ?? undefined; saveOutdoor(); } void Promise.all([guest(driver), rival ? guest(rival) : null]).then(() => { if (!inShip) return; w.stage.grade({ exp: 1, bloom: .55, vig: .3 }); seat(); }).finally(ready); }) }); titleOff = root; }
    function go() { viewers = 7; ctl.run = new dk.StreamRun(w.host, meta, r => { ctl.run = null; mood(w, seatWho, 'idle'); faceT = 0; lastRun = r; layer = 0; ship.fp = false; const pay = EARN.stream(r.gifts, r.won); if (pay) w.coin(pay); if (r.won) dayWin('stream'); w.crown.visible = meta.wins > 0; title(); }, { react: k => { react(k); if (k === 'hit') ship.bump(.6); if (k === 'bomb' || k === 'phase') ship.bump(.35); }, layer: l => { layer = l; ship.setLayer(l); }, heat: v => { viewers = v; void viewers; }, view: () => ship.toggleView(), rival: () => rival && rival !== seatWho && actorOf(w, rival) ? rival : null, face: k => portrait(w, k as Who), pilot: () => seatWho,
      // 连麦 / 小室开门：现请现到
      guests: () => ['ludis', 'rinco', 'nanting', 'ling', ...(ctl.kaoruFree ? ['kaoru'] : [])], invite: async k => { const a = await guest(k as Who); if (a && inShip && k !== seatWho) { a.object.visible = true; ship.setRival(a, k); } } }); }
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
    const shot = () => { if (ready < 1.6) return; fin.remove(); synthNoise(.12, .08, 5000, 1); w.flash(); const url = w.photo(1280, 720); const M = w.modal!; M.esc = M.press = undefined; w.later(.35, () => void review(w, url, [SHOOT.again, SHOOT.ok]).then(i => { if (!i) { w.host.appendChild(fin); ready = .9; M.press = M.esc = shot; return; } phase = 'done'; dots.splice(0).forEach(d => d.removeFromParent()); w.hooks.photo(url); w.endModal(); })); };
    w.setModal({ hud: false, update: dt => { ready += dt; if (ready > 1.6) { fin.style.opacity = '1'; w.ui.hud(true); w.ui.showPrompt('camera', .5, .84, '拍照'); } }, press: shot, esc: shot, end: () => { fin.remove(); w.camFree(); w.player.place(w.S.sofaIn, -Math.PI / 2); mood(w, 'dousha', 'idle'); mood(w, 'shitsu', 'idle'); w.dousha.play('Idle_Loop', { fade: .2 }); } });
  }

  // ======================================================== 桌游：先选玩什么，再请人（情书 2–4 人、十点半 2–5 人、另外两个 2 人），谁操作谁随便选
  const TB = V(11.7, 0, -2.3); let table: Picked = { me: (o.tableMe as Who) || 'dousha', opp: (o.tableOpp as Who[]) || ['shitsu'] };
  w.inter('house', 'tableIn', .9, 'cards', () => cards(), () => !w.carry);
  async function cards() {
    const [{ CardTable, LAMP_Y }, { TableCast }, C, menu, { CarveGame }, { HanamiGame }, { TenHalfGame }] = await Promise.all([import('../cardTable'), import('../tablecast'), import('../cards'), import('../cardMenu'), import('../carve'), import('../hanami'), import('../tenhalf')]); if (w.modal || w.going2) return; w.face(w.S.table);
    const old = { ...pos }, bowl = w.dyn('bowl'), chairs = [0, 1, 2, 3, 4].map(i => w.dyn('dc' + i)), home0 = chairs.map(c => c && { p: c.position.clone(), r: c.rotation.y, v: c.visible }); if (bowl) bowl.visible = false;
    let heads: THREE.Vector3[] = [], opp: Who[] = [], tb: InstanceType<typeof CardTable> | null = null, sit: InstanceType<typeof TableCast> | null = null, dimK = 0, dim = 0, game: any = null, any = false, id: string | null = null, off: (() => void) | null = null, alive = true, last: Who = 'shitsu';
    /** 开局：屋里的灯压下去，只剩桌子上面那盏；散场再亮回来 */
    const mood0 = (on: boolean) => { if (dim !== +on) { synthNoise(.03, .09, 1700, 2); synthTone(on ? 150 : 210, .05, 'square', .04, on ? 90 : 260); } dim = +on; w.stage.light(outdoor().mode, on ? { lamp: .3, shaft: 0 } as any : { lamp: .3 } as any); if (on) { w.stage.grade({ exp: 1, con: 1.12, sat: 1.06, bloom: .55, vig: .5, lift: [.004, .002, .012], gain: [1.03, 1, .97] }); w.stage.hemi.intensity = .5; w.stage.key.intensity = .5; } };
    /** 围着桌子坐好：n 个对手坐在对面的弧上，椅子跟着挪 */
    const seat = (p: Picked) => {
      sit?.dispose(); sit = null; const was = new Set([table.me, ...opp]); table = p; opp = p.opp; o.tableMe = p.me; o.tableOpp = opp; saveOutdoor(); const angs = SEAT_ANGS[opp.length], R0 = opp.length > 2 ? .93 : .88;
      chairs.forEach((c, i) => { if (!c) return; const a = i ? angs[i - 1] : 180; c.visible = i <= opp.length; if (a === undefined) return; const q = a * D2R; c.position.set(TB.x + Math.sin(q) * R0, 0, TB.z - Math.cos(q) * R0); c.rotation.y = -q; });
      for (const k of EVERYONE) { const a = actorOf(w, k); if (!a || opp.includes(k)) continue; if (k === p.me) { if (a.object.parent !== w.stage.scene) w.stage.scene.add(a.object); a.object.visible = true; w.sitAt(a, V(TB.x, .46, TB.z + R0 + .03), Math.PI); if (k !== 'dousha') pos[k] = { a: 'house', p: [TB.x, .46, TB.z + R0 + .03], ry: 180, clip: 'Sitting_Idle_Loop', seat: true }; } else if (k === 'dousha') a.object.visible = false; else if (was.has(k) || pos[k]?.a === 'house' && Math.hypot(a.object.position.x - TB.x, a.object.position.z - TB.z) < 1.9) { pos[k] = null; if (living().includes(k)) roam(k, 'base'); else a.object.visible = false; }  if (k !== p.me && k !== 'dousha') a.object.visible = false; /* 没上桌的人先不在镜头里站着，散场再回来 */ }
      opp.forEach((k, i) => { const a = actorOf(w, k)!, q = angs[i] * D2R, at = V(TB.x + Math.sin(q) * R0, .46, TB.z - Math.cos(q) * R0); if (a.object.parent !== w.stage.scene) w.stage.scene.add(a.object); a.object.visible = true; if (!was.has(k)) w.puff(at.clone().setY(.9)); w.sitAt(a, at, -q); if (k !== 'dousha') pos[k] = { a: 'house', p: [at.x, at.y, at.z], ry: -angs[i], clip: 'Sitting_Idle_Loop', seat: true }; mood(w, k, 'idle'); });
      ctl.hidden = p.me !== 'dousha' && !opp.includes('dousha'); heads = opp.map(k => headPos(actorOf(w, k)!)); tb?.dispose(); tb = new CardTable({ scene: w.stage.scene, dom: w.stage.renderer.domElement, center: V(TB.x, w.S.table.y + .002, TB.z), heads, angs, colors: C.COLOR, emote: C.EMOTE, icons: C.ICON, counts: C.COUNTS, tip: v => game?.showTipPublic?.(v), act: (k, kind, at) => sit?.act(k, kind, at), holding: (k, n) => sit?.holding(k, n), out: (k, on) => sit?.out(k, on), turn: k => sit?.turnTo(k) }); sit = new TableCast([p.me, ...opp].map(k => actorOf(w, k)), tb); U.uPool.value.set(TB.x, w.S.table.y + LAMP_Y, TB.z, 1); w.casters();
    };
    const legal = (p: Picked): Picked => { const c = cast(), me = c.includes(p.me) ? p.me : 'dousha', q = p.opp.filter(x => c.includes(x) && x !== me && actorOf(w, x)); return { me, opp: q.length ? q : [me === 'shitsu' ? 'dousha' : 'shitsu'] }; };
    const md = (k: number, m: 'idle' | 'happy' | 'sad' | 'think') => { const q = opp[k - 1]; if (!q || !k) return; mood(w, q, m); sit?.mood(k, m); };
    const chat = () => { if (last === 'shitsu') sayBy('shitsu', any ? SB.cardLose : SB.cardWin); else if (last !== 'dousha') { const g = GUEST[last as Guest]; sayBy(last, any ? g.cardLose : g.cardWin); } };
    w.setModal({ hud: false, out: () => { dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape' })); }, get music() { return id ? CARD_BGM[id] ?? 'pt_cards' : 'pt_cards'; }, update: dt => { heads.forEach((h, i) => { headPos(actorOf(w, opp[i])!, h); h.y += .08; }); tb?.update(dt); sit?.update(dt); dimK += (dim - dimK) * (1 - Math.exp(-dt * 3)); U.uPoolK.value = dimK; if (tb) { U.uPool.value.x = TB.x + tb.sway.x; U.uPool.value.z = TB.z + tb.sway.z; } }, end: () => { alive = atTable = false; sit?.dispose(); sit = null; U.uPoolK.value = 0; off?.(); game?.dispose?.(); game = ctl.cardGame = null; tb?.dispose(); tb = null; if (bowl) bowl.visible = true; chairs.forEach((c, i) => { const h = home0[i]; if (c && h) { c.position.copy(h.p); c.rotation.y = h.r; c.visible = h.v; } }); ctl.hidden = false; w.stage.light(outdoor().mode); w.player.over = null; w.dousha.object.visible = true; w.player.place(w.S.tableIn, 90 * D2R); w.dousha.current = ''; w.dousha.play('Idle_Loop', { fade: 0 }); const L = living(); for (const k of OTHERS) { mood(w, k, 'idle'); if (!L.includes(k)) put(k, null); else if (k === 'shitsu' && phase === 'after') put(k, SH[0]); else if (opp.length === 1 && opp[0] === k) put(k, { ...pos[k]!, p: [11.7, .46, -3.17], ry: 0 }); else put(k, old[k] && !same(old[k], SH[1]) ? old[k] : null); } for (const k of L) if (!pos[k]) roam(k); w.casters(); } });
    w.modalCam = (cam, dt) => tb?.applyCamera(cam, dt); atTable = true; mood0(true); seat(legal({ ...table, opp: table.opp.slice(0, 1) }));
    const open = () => { if (!alive) return; sit?.hideHead(true); id = null; game = ctl.cardGame = null; off = menu.openCardMenu(w.host, { exit: () => { off = null; last = opp[0]; w.endModal(); chat(); }, pick: g => { off = null; void start(g); } }); };
    const start = async (g: { id: string; min: number; max: number }) => {
      let p: Picked | null = legal(table); if (cast().length > 2 || g.max > 2) p = await new Promise<Picked | null>(r => { openPick(w, table, g.max - 1, g.min - 1, r); off = () => dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' })); }); off = null; if (!alive) return; if (!p) return open();
      await Promise.all([p.me, ...p.opp].map(guest)); if (!alive) return; const q = { me: actorOf(w, p.me) ? p.me : 'dousha' as Who, opp: p.opp.filter(x => actorOf(w, x)) }; if (!q.opp.length) return open(); if (q.me !== table.me || q.opp.join() !== opp.join()) { w.flash(); seat(q); }
      id = g.id; const ps = [q.me, ...opp].map(k => player(w, k)), end = (won: boolean, me: number, her: number, quit = false) => { any = any || won; menu.addRecord({ game: g.id, won, me, her, date: Date.now(), who: q.me, opp: [...opp] }); if (!quit) w.coin(EARN.table(won, opp.length)); /* 没打完就走：没有辛苦费 */ if (won) dayWin('table'); game = ctl.cardGame = null; open(); };
      mood0(true); sit?.hideHead(true); game = ctl.cardGame = g.id === 'carve' ? new CarveGame(w.host, tb!, end, ps, md) : g.id === 'hanami' ? new HanamiGame(w.host, tb!, end, ps, md) : g.id === 'tenhalf' ? new TenHalfGame(w.host, tb!, end, ps, md) : new C.CardGame(w.host, end, tb!, ps, md);
    }; open();
  }

  // ======================================================== 电视、影院大屏、架子、琴、街机
  /** 坐哪儿：小室已经坐着的话坐到她旁边 */
  /** 豆沙坐哪边：没人坐的那边；两边都有人就请客人让一让 */
  const coseat = (k: 'tv' | 'cinema') => {
    const at = k === 'tv' ? [V(6.45, .44, -1.35), V(6.45, .44, -2.2)] : [V(6.85, 1.24, -3.45), V(6.85, 1.24, -2.35)], a = k === 'tv' ? 'house' : 'base', on = (p: THREE.Vector3) => EVERYONE.filter(x => x !== 'dousha' && pos[x]?.a === a && Math.hypot(pos[x]!.p[0] - p.x, pos[x]!.p[2] - p.z) < .6);
    const free = at.find(p => !on(p).length); if (free) return free; const p = at.find(q => !on(q).includes('shitsu')) ?? at[1]; for (const x of on(p)) if (x !== 'shitsu') put(x, KA[1]); return p;
  };
  /** 去沙发上坐好看大屏幕。小室在家又没在忙的话，趁画面切过去的时候一起坐下 */
  async function watch(k: 'tv' | 'cinema') {
    const m = await import('./bili'); if (w.modal || w.going2) return;
    await w.fade('play', () => { const S = SH[k === 'tv' ? 0 : 5]; if (pos.shitsu && HOME.includes(pos.shitsu.a) && phase !== 'after' && !st.asleep('shitsu') && !st.party.on) put('shitsu', S); for (const x of ['kaoru', 'ludis', 'rinco', 'nanting', 'ling'] as const) { const q = pos[x]; if (q && q.a === S.a && q.seat && Math.hypot(q.p[0] - S.p[0], q.p[2] - S.p[2]) < 1.4) put(x, KA[1]); } m.openScreen(w, k, { seat: { at: coseat(k), ry: k === 'tv' ? -90 : 90, back: w.S.sofaIn } }); });
  }
  const tvAct = () => { w.face(V(2.9, 1, -1.75)); w.reach(); void watch('tv'); };
  w.inter('house', 'tv', 1, 'play', tvAct); w.inter('base', 'screen', 1.6, 'play', () => void watch('cinema')); w.inter('base', 'sofaIn', 1, 'seat', () => { w.sit(coseat('cinema'), Math.PI / 2, w.S.sofaIn, { cam: { pos: V(6.1, 2.6, -4.5), look: V(13.9, 2.9, -4.5), fov: 52 }, hint: BILI.movie, ask: () => void watch('cinema') }); });
  w.inter('base', 'pop', .9, 'hand', () => { if (!w.pay(PRICE.popcorn)) return; w.face(w.S.pop.clone().add(V(0, 0, -.6))); w.oneShot('Consume', 1.4); for (let i = 0; i < 7; i++) synthNoise(.03, .04, 2400, 1, i * .09); w.gain('popcorn'); }); w.inter('base', 'vending', .9, 'hand', () => w.town.gacha(false));
  w.inter('house', 'display', 1, 'star', () => { w.cover(close => void import('./bag').then(async m => { await m.bagReady; m.openShelf(w, close); }).catch(() => close())); }); w.onEnter(id => { if (id === 'house') void import('./bag').then(async m => { await m.bagReady; if (w.area === 'house') m.drawShelf(w); }); });
  const play = (k: string, s: string) => () => { w.face(w.S[s]); void import('./instruments').then(m => m.openInstrument(w, k as any, s)); }; w.inter('house', 'piano', .9, 'note', play('piano', 'piano')); w.inter('house', 'keys', .9, 'note', play('synth', 'keys')); w.inter('house', 'guitar', .9, 'note', play('guitar', 'guitar'));
  ([['cab0', 'taiko'], ['cab1', 'maimai'], ['cab2', 'race']] as const).forEach(([s, k]) => w.inter('house', s, .7, k === 'race' ? 'bolt' : 'note', () => { w.face(w.S[s].clone().add(V(0, 0, -1))); if (k === 'race') void import('../arcade/racer').then(m => m.openRacer(w, true)); else void import('../arcade/rhythm').then(m => m.openRhythm(w, k, true)); }));
  let disc = 0; const LP = ['', 'interlude', 'outdoor', 'night_walk', 'pt_cafe', 'pt_letter', 'pt_hanami']; w.inter('house', 'record', .9, 'note', () => { disc = (disc + 1) % LP.length; w.reach(); synthNoise(.3, .04, 3000, .6); w.houseMusic = LP[disc]; });

  // ======================================================== 地下影院的暗门和里面的人
  let knock = 6, opened = !!o.kaoru; w.onEnter(id => { if (id === 'base') { const d = w.dyn('poster'); if (d) d.rotation.y = opened ? -1.35 : 0; } if (id === 'cell') void cell(); });
  w.tick('base', dt => { if (o.kaoru || w.modal) return; if ((knock -= dt) < 0) { knock = 7 + Math.random() * 5; const p = w.S.hatch, d = p ? Math.hypot(w.me.x - p.x, w.me.z - p.z) : 9, k = Math.max(.08, 1 - d / 9); for (const t of [0, .22, .44]) synthTone(130, .07, 'sine', .11 * k, 70, t); const g = w.dyn('poster'); if (g) w.tween(.5, q => { g.position.x = (g.userData.at?.[0] ?? 0) + Math.sin(q * 40) * .006 * (1 - q); }); } });
  w.inter('base', 'hatch', 1, () => opened ? 'hand' : 'eye', () => { w.face(w.S.hatch.clone().add(V(-1, 0, 0))); if (!opened) { opened = true; w.card(NEW.hatch); w.reach(); const d = w.dyn('poster'); synthNoise(1.1, .05, 300, .5, .4); synthTone(90, .9, 'sawtooth', .03, 55, .4); if (d) w.later(.5, () => w.tween(1.1, k => { d.rotation.y = -1.35 * (1 - (1 - k) ** 3); })); return; } void w.go('cell', 'spawn', { g: 'panda' }); });
  w.inter('cell', 'exit', .9, 'hand', () => w.go('base', 'hatch', { ry: 90 }));
  async function cell() { const g = w.dyn('gate'), l = w.dyn('lock'); if (g) g.rotation.y = o.kaoru ? -1.5 : 0; if (l) l.visible = !o.kaoru; if (o.kaoru) return; const k = await getKaoru() ?? await getKaoru(); if (!k || w.area !== 'cell' || o.kaoru) return; k.object.visible = true; const s = w.S.kaoru; w.sitAt(k, s, w.A!.json.meta.kaoruRy * D2R); mood(w, 'kaoru', 'think'); w.casters(); w.later(1.4, () => w.area === 'cell' && !o.kaoru && sayBy('kaoru', [KAORU.cell[0]])); }
  let ask = 0; w.inter('cell', 'lock', 1.15, 'bang', () => {
    w.face(w.S.kaoru); if (ask++ === 0) sayBy('kaoru', [KAORU.cell[2]], 2.4); w.camTo(V(3.02, 1.3, -1.988), V(1.42, .95, -2.05), 50, 3, true); const done = (f: () => void) => { f(); w.camFree(); }; w.cover(close => void import('./ui').then(({ openMenu, C }) => openMenu(w.host, [{ g: 'play', label: '放人', c: C.MINT, act: () => { close(); /* 站到门扫不到的地方 */ w.player.place(V(4.0, 0, -2.3), -Math.PI / 2); w.camTo(V(5.35, 1.55, -1.2), V(3.05, .95, -2.95), 50, 3, true); void releaseKaoru(); w.later(8.5, () => w.camFree()); } }, { g: 'close', label: '再说吧', c: C.CORAL, act: () => done(() => { close(); sayBy('kaoru', [KAORU.cell[1]]); }) }], () => done(close), null))); }, () => !o.kaoru, 1.5);
  async function releaseKaoru() { const k = await getKaoru(); if (!k) return; o.kaoru = true; saveOutdoor(); if (w.area !== 'cell') return; const l = w.dyn('lock'), g = w.dyn('gate'); w.oneShot('Interact', 1); synthTone(1400, .05, 'square', .05); synthTone(1900, .07, 'square', .05, undefined, .12); synthNoise(.3, .06, 2000, 1, .2); if (l) { const y = l.position.y; w.tween(.6, q => { l.position.y = y * (1 - q * q); l.rotation.z = q * 2; }, () => { l.visible = false; synthTone(180, .1, 'square', .05, 80); }); } if (g) w.later(.7, () => w.tween(.9, q => { g.rotation.y = -1.5 * (1 - (1 - q) ** 3); }));
    w.later(1.8, () => { if (w.area !== 'cell') return; const s = w.S.free ?? w.S.kaoru; k.object.position.copy(s); k.object.rotation.set(0, Math.atan2(w.me.x - s.x, w.me.z - s.z), 0); k.current = ''; k.play('Dance_Loop', { fade: .2 }); k.settle(); mood(w, 'kaoru', 'happy'); sayBy('kaoru', [KAORU.free[0]], 2.6); for (let i = 0; i < 5; i++) synthTone([523, 659, 784, 1047, 1319][i], .2, 'triangle', .05, undefined, i * .09); });
    w.later(5, () => { if (w.area !== 'cell') return; sayBy('kaoru', [KAORU.free[1]], 2.6); k.play('Idle_Loop'); }); w.later(8, () => { mood(w, 'kaoru', 'idle'); if (w.area === 'cell') { w.puff(k.object.position.clone().add(V(0, .8, 0))); k.object.visible = false; w.casters(); } pos.kaoru = KA[1]; }); }
  w.tick('cell', () => { const b = w.dyn('bulb'); if (b) b.rotation.z = Math.sin(w.t * 1.5) * .16; });

  function dispose() { titleOff?.(); ctl.run?.dispose(); ctl.cardGame?.dispose?.(); }
  void sfx; void titleOn; void inShip; void ROT; return ctl;
}
