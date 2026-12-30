// 咕咕街：诊所（和它的地下一层）、侦探事务所、火葬场，还有神社里的秋凛子。
import { EARN, PRICE, firstWin } from './eco';
import * as THREE from 'three';
import { V, D2R, type World } from './main';
import { DARK, GUGU as T, WORK, LUDIS_OUT, CLUES } from './texts';
import { outdoor, saveOutdoor } from '../outdoor/state';
import { atWork, dayKey } from '../outdoor/clock';
import { probeLit } from '../gfx/env';
import { openMenu, C, type Row } from './ui';
import { actorOf, headPos, meet, mood } from './actors';
import { LOST, ORGANS } from './bag';
import { initDark } from './dark';
import type { Guest } from '../people';
import { synthNoise, synthTone } from '../../../core/audio';

type Staff = keyof typeof WORK;
interface Post { a: string; spot: string; ry: number; clip: 'Sitting_Idle_Loop' | 'Idle_Loop'; seat?: boolean; r: number }
const AT: Record<Staff, Post> = {
  ludis: { a: 'office', spot: 'ludis', ry: -90, clip: 'Sitting_Idle_Loop', seat: true, r: 3.3 }, ling: { a: 'clinic', spot: 'ling', ry: 0, clip: 'Idle_Loop', r: 2.2 },
  nanting: { a: 'agency', spot: 'nanting', ry: 180, clip: 'Sitting_Idle_Loop', seat: true, r: 1.9 }, rinco: { a: 'town', spot: 'rinco', ry: 25, clip: 'Idle_Loop', r: 1.25 },
};
/** 露蒂丝有时不在院长办公室，跑到事务所去了 */
const LUDIS2: Post = { a: 'agency', spot: 'ludis', ry: 205, clip: 'Idle_Loop', r: 1.7 };
const chime = (f: number[], g = .05, gap = .09, type: OscillatorType = 'triangle') => f.forEach((x, i) => synthTone(x, .2, type, g, undefined, i * gap));

export function setupGugu(w: World) {
  const o = outdoor(), dark = initDark(w); const stays = (k: string) => !!o.stay?.includes(k), away = (k: string) => !!o.visit?.includes(k) && !stays(k); const best = (k: string, v: number) => { const g = (o.gugu ??= {}); if (v > (g[k] ?? 0)) { g[k] = v; saveOutdoor(); } };

  // ======================================================== 谁在上班
  if (import.meta.env.DEV) (window as any).__dark = dark;
  let post = AT.ludis; const at = (who: Staff) => who === 'ludis' ? post : AT[who];
  async function staff(who: Staff) { const s = at(who); if (away(who) || stays(who) && !atWork() && !(who === 'ludis' && dark.waiting())) return; /* 委托最后一步：院长留宿也回办公室等着 */ await w.home.guest(who); if (w.area !== s.a || away(who) || !w.S[s.spot]) return; const p = w.S[s.spot]; w.home.put(who, { a: s.a, p: [p.x, p.y, p.z], ry: s.ry, clip: s.clip, seat: s.seat }); mood(w, who, 'idle'); }
  let rinco = false; w.onEnter(id => { rinco = false; for (const who of Object.keys(AT) as Staff[]) if (at(who).a !== id && !away(who) && !(stays(who) && ['house', 'base', 'up', 'roof', 'guest'].includes(id))) w.home.put(who, null);
    if (!['gugu', 'clinic', 'office', 'lab', 'agency', 'crema'].includes(id)) post = !dark.waiting() && o.met?.includes('ludis') && Math.random() < .4 ? LUDIS2 : AT.ludis;   // 离开这条街再回来，才换地方；第一次见面一定在诊所
    if (dark.waiting() && id !== 'agency') { post = AT.ludis; if (id === 'office' && away('ludis')) { o.visit = o.visit!.filter(x => x !== 'ludis'); saveOutdoor(); } } if (id === 'clinic') void staff('ling'); if (id === 'agency') void staff('nanting'); if (id === post.a) void staff('ludis'); });
  w.tick('town', () => { if (!rinco && w.me.y > .9 && w.me.z < -11) { rinco = true; void staff('rinco'); } });   // 爬上石阶才去加载
  for (const [who, s] of [...Object.entries(AT), ['ludis', LUDIS2]] as [Staff, Post][]) {
    const say = (l: readonly string[], sec = 3) => { w.home.sayBy(who, l, sec); mood(w, who, 'happy'); w.later(2.4, () => mood(w, who, 'idle')); }; let hi = false, going = false;
    w.inter(s.a, () => { const a = actorOf(w, who); return a?.object.visible && !away(who) && at(who) === s && w.S[s.spot] ? V(w.S[s.spot].x, w.me.y, w.S[s.spot].z) : null; }, s.r, 'heart', () => {
      const a = actorOf(w, who)!; w.face(a.object.position); const h = headPos(a), out = s === LUDIS2, d = out ? w.me.clone().sub(a.object.position).setY(0).normalize() : V(Math.sin(s.ry * D2R), 0, Math.cos(s.ry * D2R)), k = out ? -.95 : .55; w.camTo(h.clone().addScaledVector(d, out ? 1.5 : 1.7).add(V(d.z * k, .1, -d.x * k)), h.clone().add(V(out ? -d.z * .22 : 0, -.12, out ? d.x * .22 : 0)), 36, 4);
      if (meet(who) || !hi) { hi = true; saveOutdoor(); w.reach(); say(WORK[who].first); const p0 = w.me.clone(), hold = (t: number) => w.later(.2, () => { if (w.modal || w.covered) return; if (t <= 0 || w.me.distanceTo(p0) > .3) w.camFree(); else hold(t - .2); }); hold(3 * WORK[who].first.length); return; }
      const rows: Row[] = [{ g: 'panda', label: '聊聊天', c: C.LEMON, act: () => { end(); { const x = dark.line(who); say(x ? [x] : s === LUDIS2 ? LUDIS_OUT : WORK[who].talk, x ? 4 : 3); } } }]; if (who === 'ludis' && s.a === 'office' && dark.waiting()) rows.push({ g: 'eye', label: DARK.who, c: '#e8e0f0', act: () => { close(); dark.confront(); } }); if (who === 'nanting') rows.push({ g: 'lens', label: '接委托', c: C.MINT, act: () => { end(); quest(say); } }); if (!w.modal && !w.carry && !stays(who)) rows.push({ g: 'house', label: '来我家玩', c: C.CORAL, act: () => { end(); going = true; say(WORK[who].come, 2.8); w.later(3, () => { going = false; leave(who); }); } }, { g: 'close', label: '再见', c: '#c8c0d8', act: () => end() });
      let close = () => {}; const end = () => { close(); w.later(1.6, () => { if (!w.modal) w.camFree(); }); }; w.cover(c => { close = c; openMenu(w.host, rows, end, s.a === 'clinic' || s.a === 'office' ? 'clinic' : s.a === 'agency' ? 'lens' : 'shrine'); });
    }, () => !w.carry && !going && !(s.a === 'agency' && w.me.z > .3), 1.75);   // 事务所：隔着走廊的墙不能搭话
  }
  /** 答应来家里：收拾一下就出门（换一天自己回来） */
  function leave(who: Guest) { const a = actorOf(w, who); if (!a) return; if (a.object.visible) { w.puff(a.object.position.clone().add(V(0, .9, 0))); synthNoise(.25, .05, 1200, 1); } w.home.put(who, null); a.object.visible = false; w.casters(); void w.home.invite(who); w.ui.bubble('heart', .1); }

  // ======================================================== 街上
  w.inter('town', 'gugu', 1.3, 'play', () => w.go('gugu', 'spawn', { ry: -90, g: 'dove', door: false })); w.inter('gugu', 'exit', 1.3, 'play', () => w.go('town', 'guguOut', { ry: 90, g: o.mode, door: false }));
  w.inter('gugu', 'clinic', 1.2, 'hand', () => w.go('clinic', 'spawn', { ry: 180 })); w.inter('clinic', 'exit', 1, 'hand', () => w.go('gugu', 'clinicOut', { ry: 0, g: 'dove' }));
  w.inter('gugu', 'agency', 1.1, 'hand', () => w.go('agency', 'spawn', { ry: 0 })); w.inter('agency', 'exit', .9, 'hand', () => w.go('gugu', 'agencyOut', { ry: 180, g: 'dove' }));
  w.inter('gugu', 'crema', 1.2, 'hand', () => w.go('crema', 'spawn', { ry: -90 })); w.inter('crema', 'exit', 1, 'hand', () => w.go('gugu', 'cremaOut', { ry: 90, g: 'dove' }));
  w.examine('gugu', 'van', 1.6, T.van); w.examine('gugu', 'dove', 1.5, T.dove, () => chime([392, 330], .04, .16, 'sine')); w.examine('gugu', 'flag', 1.1, T.flag); w.inter('gugu', 'vending', 1.0, 'hand', () => w.town.gacha(false));
  w.tick('gugu', () => { const m = w.A!.json.meta.smoke as [number, number, number]; for (let i = 0; i < 6; i++) { const h = w.dyn('heart' + i); if (!h) continue; const k = (w.t / 9 + i / 6) % 1; h.visible = true; h.position.set(m[0] + Math.sin(k * 5 + i) * .7 + k * 1.6, m[1] + k * 6.5, m[2] + Math.cos(k * 4 + i * 2) * .3); const s = Math.sin(Math.min(1, k * 1.15) * Math.PI) ** .6 * (.5 + k * 1.1); h.scale.setScalar(Math.max(.001, s)); h.rotation.set(0, .5 + Math.sin(k * 6 + i) * .5, Math.sin(k * 7 + i) * .2); } });

  // ======================================================== 诊所大厅
  const cyc = (a: string, spot: string, r: number, l: readonly string[], icon: 'eye' | 'paper' = 'eye', fx?: () => void) => { let i = 0; w.inter(a, spot, r, icon, () => { w.face(w.S[spot]); w.reach(); w.card(l[i++ % l.length]); fx?.(); }); };
  cyc('clinic', 'flags', 1.2, T.flags); w.examine('clinic', 'bones', .9, T.bones); w.examine('clinic', 'tank', 1.1, T.tank); w.examine('clinic', 'drip', 1.1, T.drip); cyc('clinic', 'price', .9, T.price); w.examine('clinic', 'dir', .8, T.dir); cyc('clinic', 'number', .9, T.number, 'paper', () => chime([1319, 1047], .04, .18, 'sine'));
  // ======================================================== 顶层：院长办公室（电梯或者走楼梯上去）
  const ding = () => chime([988, 784], .045, .22, 'sine');
  w.inter('clinic', 'lift', 1.05, 'play', () => { w.face(w.S.lift.clone().add(V(-1, 0, 0))); w.reach(); ding(); void w.go('office', 'spawn', { ry: 90, g: 'clinic', door: false }); }); w.inter('office', 'exit', 1.0, 'play', () => { w.face(w.S.exit.clone().add(V(-1, 0, 0))); w.reach(); ding(); void w.go('clinic', 'liftOut', { ry: 90, g: 'clinic', door: false }); });
  w.inter('office', 'stairs', .9, 'hand', () => w.go('clinic', 'stairOut', { ry: 90, g: 'clinic' })); w.tick('clinic', () => { if (w.me.y > 1.45 && w.me.x < -8.4 && w.me.z < -3 && !w.going2 && !w.modal) void w.go('office', 'stairOut', { ry: 0, g: 'clinic', door: false }); });
  w.examine('office', 'trophy', 1.4, T.trophy); w.examine('office', 'folder', 1.0, T.folder); w.examine('office', 'curve', 1.0, T.curve); w.examine('office', 'model', 1.0, T.model); w.examine('office', 'globe', .9, T.globe); cyc('office', 'view', 1.4, T.view);
  w.inter('office', 'seatIn', .8, 'seat', () => w.sit(w.S.seat.clone(), -Math.PI / 2, w.S.seatIn, {}));
  let bill = 0; w.inter('clinic', 'pay', 1.1, 'paper', () => { w.face(w.S.pay.clone().add(V(1, 0, 0))); if (!w.pay(1)) return; w.reach(); w.card(T.pay[bill % 3]); synthNoise(.5, .04, 4200, 1, .1); if (bill++ % 3 === 0) w.later(1.6, () => w.coin(1)); });
  const MED = Object.entries(PRICE.med); 
  const shopMenu = async (list: readonly (readonly [string, number])[], g: 'clinic' | 'flame' | 'lab', done?: (id: string) => void) => { const bag = await import('./bag'); await bag.bagReady; const pics = await Promise.all(list.map(([id]) => bag.itemPic(id))); w.cover(close => openMenu(w.host, [...list.map(([id, n], i) => ({ icon: pics[i], label: `${bag.itemDef(id).n}　${n} 枚`, c: [C.LEMON, C.MINT, '#ff9ac8', '#8ad8ff', '#ffb04a', '#c8a0ff'][i % 6], buy: true, act: () => { close(); if (!w.pay(n)) return; const first = w.gain(id); chime([880, 1175, first ? 1568 : 1319], .045); void import('./bag').then(m => w.ui.pill(`${m.itemDef(id).n} ×1`, 120, 2000)); done?.(id); } })), { g: 'close' as const, label: '算了', c: C.CORAL, act: close }], close, g)); };
  w.inter('clinic', 'drug', 1.15, 'hand', () => { w.face(w.S.drug.clone().add(V(1, 0, 0))); void shopMenu(MED.map(([k, n]) => ['med:' + k, n] as const), 'clinic'); });
  w.inter('clinic', 'seatIn', .8, 'seat', () => { const p = w.S.seat; w.sit(p.clone(), (w.A!.json.meta.seatRy ?? -90) * D2R, w.S.seatIn, {}); });
  let knew = false; w.inter('clinic', 'staff', .95, 'hand', () => { if (!knew) { knew = true; w.card(T.staff); w.reach(); return; } void w.go('lab', 'spawn', { ry: -90 }); }); w.inter('lab', 'exit', 1, 'hand', () => w.go('clinic', 'staff', { ry: 180 }));

  // ======================================================== 地下一层
  const open = [0, 0, 0, 0]; for (let i = 0; i < 4; i++) w.inter('lab', 'dr' + i, .62, 'hand', () => { const d = w.dyn('dr' + i)!, z = d.userData.at[2]; const to = open[i] ? 0 : 1; open[i] = to; w.face(w.S['dr' + i].clone().add(V(0, 0, -1))); w.reach(); synthNoise(.5, .06, 320, .8); synthTone(130, .4, 'sawtooth', .02, 90); w.tween(.6, k => { d.position.z = z + 1.15 * (to ? 1 - (1 - k) ** 3 : (1 - k) ** 2); }); if (to) { w.card(T.drawer[i]); w.me.z = Math.max(w.me.z, z + 2.05); const dx = w.S['dr' + i].x, side = i < 2 ? 1 : -1; w.camTo(V(dx + side * 1.05, 1.75, z + 1.9), V(dx, .42, z + .75), 44, 5); w.later(3, () => { if (!w.modal) w.camFree(); }); if (i === 0) w.later(.8, () => chime([196, 175], .03, .5, 'sine')); if (i === 1 && !(o.eggs ??= []).includes('ice')) { o.eggs.push('ice'); w.later(1.2, () => { w.gain('food:ice'); w.ui.pill('冰淇淋 ×1', 120, 1800); }); } } });
  w.onEnter(id => { if (id !== 'lab') return; open.fill(0); for (let i = 0; i < 6; i++) lampMat(i); });
  w.examine('lab', 'heart', 1.1, T.heart); w.inter('lab', 'jars', 1.3, 'hand', () => void shopMenu(ORGANS.map((_, i) => ['org:' + i, PRICE.organ] as const), 'lab')); w.examine('lab', 'tanks', 1.3, T.tanks); w.examine('lab', 'bench', 1.1, T.bench); w.examine('lab', 'rack', 1, T.rack, () => synthNoise(.12, .1, 260, 2)); w.examine('lab', 'vault', 1.1, T.vault); w.examine('lab', 'icebox', .9, T.icebox);
  w.examine('lab', 'scp0', 1.1, T.scp[0]); w.examine('lab', 'scp1', 1.1, T.scp[1]); let squash = 0; w.examine('lab', 'scp2', 1.1, T.scp[2], () => { squash = 1; synthTone(620, .16, 'square', .06, 980); synthTone(980, .22, 'square', .05, 520, .18); });
  const boxAt = V(0, 0, 0); let quiet = 0;
  w.tick('lab', dt => {
    const h = w.dyn('heart'); if (h) { const k = (w.t * 1.15) % 1, b = Math.exp(-k * 9) + .7 * Math.exp(-Math.abs(k - .24) * 16); h.scale.set(1 + b * .09, 1 + b * .13, 1 + b * .09); h.rotation.y = Math.sin(w.t * .6) * .35; }
    const p = w.dyn('patient'); if (p) p.scale.y = 1 + Math.sin(w.t * 1.7) * .018;
    const d = w.dyn('scpDuck'); if (d) { squash = Math.max(0, squash - dt * 1.9); const q = Math.sin(squash * 9) * squash; d.scale.set(1 + q * .14, 1 - q * .2, 1 + q * .14); }
    const g = w.dyn('scpOrange'); if (g) { g.position.y = 1.25 + Math.sin(w.t * 1.1) * .06; g.rotation.y += dt * .5; g.rotation.z = Math.sin(w.t * .7) * .12; }
    // 纸箱：只要没人看它，就换一个地方
    const b = w.dyn('scpBox'); if (b) { const q = w.project(b.getWorldPosition(boxAt)), seen = !!q && q.x > -.1 && q.x < 1.1 && q.y > -.1 && q.y < 1.15 && Math.abs(w.me.z - 3) < 3.4; quiet = seen ? 0 : quiet + dt; if (quiet > 1.1) { quiet = -2; const e = b.userData.at; b.position.x = e[0] + (Math.random() - .5) * 1.4; b.position.z = e[2] + (Math.random() - .8) * 1.1; b.rotation.y = (Math.random() - .5) * 2.4; if (w.me.x < -4 && w.me.z > -1) synthNoise(.18, .03, 500, 1); } }
  });
  const lampMat = (i: number) => { const m = w.dyn('mem' + i); m?.traverse(x => { const q = x as THREE.Mesh; if (q.isMesh && !(q.userData.mb)) { q.userData.mb = true; const base = new THREE.Color(['#ff5a7a', '#ffb82a', '#4ae08a', '#4ab8ff', '#a87aff', '#ff8a3a'][i]); q.material = new THREE.MeshBasicMaterial({ color: base.clone().multiplyScalar(.34) }); q.onBeforeRender = () => {}; m.userData.lamp = (k: number) => (q.material as THREE.MeshBasicMaterial).color.copy(base).multiplyScalar(.34 + k * 2.0); } }); };
  const game = (f: (m: typeof import('./gugugames')) => void) => void import('./gugugames').then(m => { if (!w.modal && !w.going2) f(m); });
  w.inter('lab', 'squad', 1.5, 'bang', () => game(m => m.reviews(w, best))); w.inter('lab', 'mem', 1.15, 'seat', () => game(m => m.memory(w, best)));
  w.inter('lab', 'op', 1.3, 'hand', () => { w.cover(close => { const go = (k: 'heart' | 'graft' | 'limb') => () => { close(); game(m => m.surgery(w, k, best)); }; openMenu(w.host, [{ g: 'clinic', label: '心脏摘除', c: '#ff8aa0', act: go('heart') }, { g: 'panda', label: '器官移植', c: C.MINT, act: go('graft') }, { g: 'gear', label: '截肢手术', c: C.LEMON, act: go('limb') }, { g: 'close', label: '算了', c: C.CORAL, act: close }], close, 'clinic'); }); });

  // ======================================================== 事务所：委托
  w.examine('agency', 'board', 1.1, T.board); w.examine('agency', 'files', .8, T.files, () => synthNoise(.2, .05, 400, 1)); w.examine('agency', 'coop', 1.1, T.coop, () => chime([330, 294, 330], .035, .2, 'sine'));
  w.inter('agency', 'seatIn', .8, 'seat', () => w.sit(w.S.seat.clone(), Math.PI / 2, w.S.seatIn, { cam: { pos: V(-5.1, 1.5, -2.0), look: V(-7.6, .95, -3.6), fov: 44 } }));
  w.inter('agency', 'parlor', .8, 'seat', () => w.sit(w.S.parlorIn.clone(), -Math.PI / 2, w.S.parlor, { lines: T.parlor })); w.examine('agency', 'dark', 1.1, T.dark, () => synthNoise(.12, .03, 900, 1)); w.examine('agency', 'fire', .9, T.fire, () => synthNoise(.5, .03, 500, .6));
  const today = dayKey;
  function quest(say: (l: readonly string[], s?: number) => void) {
    const c = o.cas; if (c?.got) { say(T.caseDone, 3); const extra = firstWin('case'); w.later(.6, () => w.coin(EARN.case + extra)); if (((o.solved = (o.solved ?? 0) + 1)) === 1) { w.gain('badge'); w.later(2, () => w.ui.pill('侦探徽章 ×1', 120, 2200)); } c.got = false; c.i = -1; saveOutdoor(); chime([523, 659, 784, 1047]); w.later(4.2, () => { if (w.area === 'agency' && !w.modal) dark.begin('letter'); }); return; }
    if (c && c.i >= 0) { w.card(T.caseNew(LOST[c.i][0], CLUES[c.c][4])); return; } if (c && c.day === today()) { say(T.caseWait); return; }
    let k = Math.floor(Math.random() * CLUES.length); if (c && k === c.c) k = (k + 1) % CLUES.length; o.cas = { i: Math.floor(Math.random() * LOST.length), c: k, got: false, day: today() }; saveOutdoor(); w.reach(); w.card(T.caseNew(LOST[o.cas.i][0], CLUES[k][4])); synthNoise(.2, .04, 3600, 1);
  }
  let lost: THREE.Group | null = null; const lostAt = V(0, 0, 0); const place = () => {
    lost?.removeFromParent(); lost = null; const c = o.cas; if (!c || c.i < 0 || c.got || !CLUES[c.c] || CLUES[c.c][0] !== w.area) return; const [, s, dx, dz] = CLUES[c.c], p = w.S[s]; if (!p) return; const g = new THREE.Group(), m = LOST[c.i][1](); m.scale.setScalar(1.35); m.traverse(x => { if ((x as THREE.Mesh).isMesh) probeLit(x as THREE.Mesh, () => w.A); }); g.add(m);
    const st = new THREE.Mesh(new THREE.OctahedronGeometry(.035), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffe27a').multiplyScalar(1.7) })); st.scale.y = 1.7; g.add(st); lostAt.set(p.x + dx, p.y, p.z + dz); const y = w.player.surface(lostAt.x, lostAt.z, p.y + .7); if (Math.abs(y - p.y) < .7) lostAt.y = y; g.position.copy(lostAt); g.userData.st = st; w.A!.root.add(g); lost = g;
  };
  w.onEnter(place); w.tick('*', () => { if (!lost) return; const st = lost.userData.st as THREE.Mesh; st.position.y = .42 + Math.sin(w.t * 3) * .04; st.rotation.y = w.t * 2; });
  for (const a of new Set(CLUES.map(c => c[0]))) w.inter(a, () => lost ? lostAt : null, 1.0, 'hand', () => { const c = o.cas!; c.got = true; saveOutdoor(); w.face(lostAt); w.oneShot('PickUp_Table', .9); const n = LOST[c.i][0]; w.later(.4, () => { lost?.removeFromParent(); lost = null; w.card(T.caseFound(n)); chime([988, 1319], .05); }); }, () => !!lost, .4);

  // ======================================================== 火葬场
  cyc('crema', 'keeper', 1.2, T.keeper); w.examine('crema', 'oven', 1.1, T.oven, () => synthNoise(.7, .05, 380, .7)); w.examine('crema', 'jars', 1, T.jars, () => { if ((o.eggs ??= []).includes('cookie')) return; o.eggs.push('cookie'); w.gain('food:cookie', 3); w.later(1.4, () => w.ui.pill('骨头饼干 ×3', 120, 1800)); });
  w.inter('crema', 'yam', 1, 'hand', () => void shopMenu([['food:yam', PRICE.yam], ['food:cookie', PRICE.cookie]], 'flame', id => { if (id === 'food:yam') { const y = w.dyn('yam'); if (y) { y.visible = true; const at = y.position.clone(); w.tween(.9, k => { y.position.set(at.x + (w.me.x - at.x) * k, at.y + Math.sin(k * Math.PI) * .4, at.z + (w.me.z - at.z) * k); }, () => { y.visible = false; y.position.copy(at); w.dousha.current = ''; w.oneShot('Consume', 1.4); }); } } }));
  let pink = 0; w.inter('crema', 'bad', 1, 'paper', () => { w.face(w.S.bad.clone().add(V(-1, 0, 0))); w.reach(); if (!pink) w.card(T.bad); const g = new THREE.Mesh(new THREE.PlaneGeometry(.34, .19), new THREE.MeshBasicMaterial({ color: 0xfff6e6, side: THREE.DoubleSide })), a = V(-2.75, .6, -2.15), b = w.dyn('fire')!.position.clone().add(V(0, .3, 0)); w.stage.scene.add(g); w.tween(.8, k => { g.position.lerpVectors(a, b, k); g.position.y += Math.sin(k * Math.PI) * .7; g.rotation.set(k * 7, k * 5, k * 3); }, () => { g.removeFromParent(); g.geometry.dispose(); (g.material as THREE.Material).dispose(); flare = 1; synthNoise(.6, .08, 500, .7); chime([784, 988], .03); if (pink++ === 0) w.later(.8, () => w.card(T.burn)); }); }); let flare = 0;
  w.tick('crema', dt => { const f = w.dyn('fire'); if (!f) return; flare = Math.max(0, flare - dt * .8); const n = Math.sin(w.t * 13) * .05 + Math.sin(w.t * 21 + 1) * .04; f.scale.set(1 + n * .6 + flare * .3, 1 + Math.sin(w.t * 9) * .07 + n + flare * .55, 1); f.rotation.z = Math.sin(w.t * 5) * .04; });
}
