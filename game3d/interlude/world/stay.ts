// 客房、留宿和开派对。
//  - 请来的客人可以留下来住：白天回自己的地方上班，回到家又能在客房、客厅碰到；晚上会在自己的床上睡觉。
//  - 开派对：把认识的人全请来，挂彩旗气球、摆蛋糕，聊天、跳舞、拍合照。
import * as THREE from 'three';
import { V, D2R, type World } from './main';
import { C, openMenu, type Row } from './ui';
import { PARTY, STAY } from './texts';
import { PRICE } from './eco';
import { Dots } from './goods';
import { loadToys, toy } from './toys';
import { actorOf, cast, mood } from './actors';
import { outdoor, saveOutdoor } from '../outdoor/state';
import { atWork, bedtime, between, clock, dark, dayRand } from '../outdoor/clock';
import type { Guest, Who } from '../people';
import type { Clip } from '../cast';
import { synthNoise, synthTone } from '../../../core/audio';
import { SHOOT } from './texts';
import { keep, review } from './camera';

export interface Spot { a: string; p: [number, number, number]; ry: number; clip: Clip; seat?: boolean; ok?: () => boolean; r?: number }
export const HOME = ['house', 'base', 'up', 'roof', 'guest'];
const at = (x: number, y: number, z: number, ry: number, clip: Clip, seat = false, a = 'guest'): Spot => ({ a, p: [x, y, z], ry, clip, seat });
/** 每个人自己的房间：第一个是睡觉的地方，后面是醒着时待的 */
export const ROOM: Partial<Record<Who, Spot[]>> = {
  kaoru: [at(1.06, .56, -5.55, 90, 'Lie_Loop', true), at(1.35, .55, -4.66, 0, 'Sitting_Idle_Loop', true), at(3.9, 0, -3.9, 110, 'Idle_Loop')],
  ludis: [at(1.06, .56, 5.5, 90, 'Lie_Loop', true), at(1.4, .55, 4.62, 180, 'Sitting_Idle_Loop', true), at(3.7, 0, 3.3, 200, 'Idle_FoldArms_Loop')],
  nanting: [at(6.55, .56, -4.95, 0, 'Lie_Loop', true), at(7.0, .55, -4.4, 90, 'Sitting_Idle_Loop', true), at(7.2, 0, -2.0, 20, 'Idle_FoldArms_Loop')],
  ling: [at(10.9, .56, -4.95, 0, 'Lie_Loop', true), at(10.45, .55, -4.4, -90, 'Sitting_Idle_Loop', true), at(10.2, 0, -2.2, -30, 'Idle_Loop')],
  rinco: [at(10.5, .13, 4.65, 180, 'Lie_Loop', true), at(9.45, .06, 2.65, -90, 'Seiza_Loop', true), at(7.1, 0, 2.1, 40, 'Idle_Loop')],
};
/** 客房不够浪漫的时候：客厅沙发、阁楼地铺也能睡 */
const SOFA = at(6.5, .5, -1.8, 0, 'Lie_Loop', true, 'house'), ATTIC = at(4.72, 6.0, -1.95, 90, 'Lie_Loop', true, 'house');
interface Api { living(): Who[]; put(who: Who, s: Spot | null): void; roam(who: Who): void; guest(who: Who): Promise<unknown>; sayBy(who: Who, l: readonly string[], sec?: number): void; pos: Record<Who, Spot | null> }

export function initStay(w: World, api: Api) {
  const o = outdoor(), R = Math.random, pick = <T,>(a: readonly T[]) => a[Math.floor(R() * a.length)];
  // ---------------- 门
  w.inter('house', 'guestDoor', .8, 'hand', () => w.go('guest', 'spawn', { ry: 90 })); w.inter('guest', 'exit', .75, 'hand', () => w.go('house', 'guestIn', { ry: -90 }));
  const bed = (s: string, l: readonly string[] | string) => { let i = 0; w.inter('guest', s, .8, 'eye', () => { w.face(w.S[s]); w.reach(); w.card(typeof l === 'string' ? l : l[i++ % l.length]); }); };
  bed('bedN', STAY.bed); bed('bedL', STAY.bed); bed('kroom', STAY.kroom); bed('kbed', STAY.kbed); bed('tank', STAY.tank); bed('n_table', STAY.table); bed('futon', STAY.futon); bed('tatami', STAY.tatami); bed('lbed', STAY.bed); bed('lroom', STAY.lroom); bed('bench', STAY.bench);
  w.tick('guest', () => { for (let i = 0; i < 4; i++) { const f = w.dyn('gf' + i); if (!f) continue; const a = f.userData.at as number[], t = w.t * (.35 + i * .07) + i * 2.1; f.position.set(a[0] + Math.cos(t) * .05, a[1] + Math.sin(t * 1.7) * .03, a[2] + Math.sin(t) * .34); f.rotation.y = Math.atan2(Math.sin(t) * .05, Math.cos(t) * .34) - Math.PI / 2; } });

  // ---------------- 留宿
  const stays = (who: Who) => !!o.stay?.includes(who), asleep = (who: Who) => /Lie/.test(api.pos[who]?.clip ?? '') && api.pos[who]?.a === w.area;
  /** 客人在家时的菜单 */
  const menu = (who: Guest, chat: () => void) => { const a = actorOf(w, who)!; w.face(a.object.position); if (asleep(who)) { api.sayBy(who, STAY.sleep, 2.4); return; } if (who === 'kaoru' || party.on) { chat(); return; }
    w.cover(close => { const go = (f: () => void) => () => { close(); f(); }; openMenu(w.host, [{ g: 'panda', label: STAY.talk, c: C.LEMON, act: go(chat) }, stays(who) ? { g: 'door', label: STAY.bye, c: C.CORAL, act: go(() => { o.stay = o.stay!.filter(x => x !== who); o.visit = (o.visit ?? []).filter(x => x !== who); saveOutdoor(); api.sayBy(who, [STAY.no[who]], 3); w.later(3.1, () => { w.puff(a.object.position.clone().add(V(0, .9, 0))); api.put(who, null); }); }) } : { g: 'bed', label: STAY.ask, c: C.MINT, act: go(() => { (o.stay ??= []).push(who); saveOutdoor(); api.sayBy(who, STAY.yes[who], 3.6); mood(w, who, 'happy'); w.later(2.6, () => mood(w, who, 'idle')); }) }, { g: 'close', label: '再见', c: '#c8c0d8', act: go(() => {}) }] as Row[], close, 'bed'); }); };
  /** 自己房间里的位置；夜里都睡下了（偶尔有人睡沙发、睡阁楼的地铺，当天固定） */
  const own = (who: Who): Spot | null => { const L = ROOM[who]; if (!L || !(who === 'kaoru' || stays(who) || o.visit?.includes(who))) return null; if (bedtime()) { const r = dayRand('bed' + who); return who === 'nanting' && r < .45 ? SOFA : who === 'ling' && r < .45 ? ATTIC : L[0]; } return R() < (between(21, 23) || between(13, 14.5) ? .3 : .06) ? L[0] : L[1 + Math.floor(R() * (L.length - 1))]; };

  // ---------------- 派对
  const FLOOR: Spot[] = [at(9.0, 0, -2.35, 40, 'Dance_Loop', false, 'house'), at(10.05, 0, -3.75, -25, 'Dance_Loop', false, 'house'), at(11.7, .46, -3.17, 0, 'Sitting_Talking_Loop', true, 'house'), at(11.7, .46, -1.43, 180, 'Sitting_Talking_Loop', true, 'house'), at(9.1, 0, -5.3, 60, 'Idle_Talking_Loop', false, 'house'), at(13.15, 0, -4.3, -70, 'Idle_Talking_Loop', false, 'house')];
  /** 玩开了以后的去处：客厅、厨房、阳台、地下影院。二楼卧室是豆沙和小室自己的地方，不安排人 */
  const SPOTS: Record<'living' | 'kitchen' | 'roof' | 'cinema', Spot[]> = {
    living: [at(9.0, 0, -2.35, 40, 'Dance_Loop', false, 'house'), at(10.05, 0, -3.75, -25, 'Dance_Loop', false, 'house'), at(11.7, .46, -3.17, 0, 'Sitting_Talking_Loop', true, 'house'), at(11.7, .46, -1.43, 180, 'Sitting_Talking_Loop', true, 'house'), at(6.45, .44, -1.35, -90, 'Sitting_Talking_Loop', true, 'house'), at(5.4, 0, -4.4, 140, 'Idle_Talking_Loop', false, 'house')],
    kitchen: [at(9.1, 0, -5.3, 60, 'Idle_Talking_Loop', false, 'house'), at(10.4, 0, -7.75, 180, 'Idle_Loop', false, 'house'), at(13.15, 0, -4.3, -70, 'Idle_Talking_Loop', false, 'house')],
    roof: [at(.35, 0, .35, 25, 'Idle_Talking_Loop', false, 'roof'), at(-2.6, 0, -.2, 60, 'Idle_FoldArms_Loop', false, 'roof')],
    cinema: [at(6.85, 1.24, -3.45, 90, 'Sitting_Idle_Loop', true, 'base'), at(6.85, 1.24, -5.55, 90, 'Sitting_Idle_Loop', true, 'base'), at(6.85, 1.24, -6.65, 90, 'Sitting_Idle_Loop', true, 'base')],
  };
  const party = { on: false, who: [] as Who[], age: 0, want: new Map<Who, Spot>(), moveT: 38, told: false }; let deco: THREE.Group | null = null, dots: Dots | null = null, ball: THREE.Object3D | null = null, sway: { g: THREE.Object3D; x: number; z: number; k: number }[] = [], conf: { m: THREE.InstancedMesh; p: Float32Array; v: Float32Array; t: number } | null = null, talkT = 4, spin = 0, posing = false, wasMusic = '';
  const roof = (x: number, z: number) => { const h = new THREE.Raycaster(V(x, 2, z), V(0, 1, 0), 0, 6).intersectObjects(w.A!.statics, false)[0]; return h ? h.point.y : 4; };
  async function build() {
    await loadToys(); if (deco) deco.removeFromParent(); deco = new THREE.Group(); sway = []; const T = (n: string) => toy(n, () => w.A), add = (g: THREE.Object3D, x: number, y: number, z: number, ry = 0) => { g.position.set(x, y, z); g.rotation.y = ry; deco!.add(g); return g; };
    // 气球三只一束，绑在柱子、椅背和楼梯扶手旁边
    ([[8.55, -.5], [10.55, -5.15], [13.4, -1.2], [6.9, -3.35], [12.9, -5.1], [3.6, -3.4]] as const).forEach(([x, z], q) => { for (let i = 0; i < 3; i++) { const g = T('balloon' + (q + i * 2) % 5), a = i / 3 * 6.28 + q, y = w.player.surface(x, z, 1.4); add(g, x, (y > -1 ? y : 0) + .02, z); g.scale.setScalar(.92 + i * .1); sway.push({ g, x: Math.cos(a) * .16, z: Math.sin(a) * .16, k: q * 1.3 + i }); } });
    // 彩旗：横在餐桌和沙发上空
    ([[11.7, 2.55, -.35, 0], [9.2, 2.75, -4.3, 0], [5.0, 2.55, -.35, 0], [12.9, 2.6, -4.6, .5]] as const).forEach(([x, y, z, r]) => add(T('bunting'), x, y, z, r));
    const cy = w.player.surface(10.8, -6.45, 1.6); add(T('cake'), 10.8, cy > .4 ? cy : .92, -6.45, 0);
    if (!o.bag?.['home:disco']) { const y = Math.min(3.9, roof(9.3, -2.1) - 1.3); ball = add(T('disco'), 9.3, y, -2.1); const n = 90, dirs = Array.from({ length: n }, (_, i) => { const yy = 1 - 2 * (i + .5) / n, f = i * 2.39996, r = Math.sqrt(1 - yy * yy); return V(Math.sin(f) * r, yy, Math.cos(f) * r); }), c = [0xff6ab4, 0x6ad0ff, 0xffd45a, 0x9a7aff, 0x6af0b0].map(x => new THREE.Color(x)); dots = new Dots(w, V(9.3, y, -2.1), dirs, () => .075, i => c[i % 5].clone().multiplyScalar(1.1), new THREE.PlaneGeometry(1.2, .9)); deco.add(dots.im); }
    w.A!.root.add(deco);
  }
  /** 礼花：一把纸片从头顶落下来 */
  function pop() {
    synthNoise(.14, .16, 1800, 1); synthNoise(.7, .05, 5200, 1.4, .08); for (let i = 0; i < 4; i++) synthTone([784, 988, 1175, 1568][i], .16, 'triangle', .05, undefined, .05 + i * .06);
    if (!conf || !conf.m.parent) { const n = 220, m = new THREE.InstancedMesh(new THREE.PlaneGeometry(.045, .026), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), n), c = [0xff5a7a, 0xffd21f, 0x4ab8ff, 0x6ad08a, 0xb48aff, 0xfff4ea].map(x => new THREE.Color(x)); for (let i = 0; i < n; i++) m.setColorAt(i, c[i % 6]); m.frustumCulled = false; conf = { m, p: new Float32Array(n * 3), v: new Float32Array(n * 4), t: 99 }; w.A!.root.add(m); }
    const { p, v } = conf; conf.t = 0; for (let i = 0; i < p.length / 3; i++) { const a = R() * 6.28, r = R() * .4; p[i * 3] = w.me.x + Math.cos(a) * r; p[i * 3 + 1] = w.me.y + 1.7 + R() * .3; p[i * 3 + 2] = w.me.z + Math.sin(a) * r; const s = 1.1 + R() * 2.4; v[i * 4] = Math.cos(a) * s; v[i * 4 + 1] = 2.2 + R() * 2.6; v[i * 4 + 2] = Math.sin(a) * s; v[i * 4 + 3] = R() * 6.28; }
  }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = V(0, 0, 0), ONE = V(1, 1, 1);
  w.tick('house', dt => {
    if (conf && conf.t < 14 && conf.m.parent) { conf.t += dt; const { p, v, m } = conf, dr = Math.exp(-dt * 2.6); for (let i = 0; i < p.length / 3; i++) { const g = w.me.y + .02; if (p[i * 3 + 1] > g) { v[i * 4] *= dr; v[i * 4 + 2] *= dr; v[i * 4 + 1] = Math.max(-.75, v[i * 4 + 1] - dt * 6.5); p[i * 3] += (v[i * 4] + Math.sin(conf.t * 3 + i) * .25) * dt; p[i * 3 + 1] = Math.max(g, p[i * 3 + 1] + v[i * 4 + 1] * dt); p[i * 3 + 2] += (v[i * 4 + 2] + Math.cos(conf.t * 2.6 + i) * .25) * dt; E.set(conf.t * 5 + i, conf.t * 4 + v[i * 4 + 3], i); } else E.set(-Math.PI / 2, 0, i); M.compose(P.set(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]), Q.setFromEuler(E), ONE); if (conf.t > 12) M.scale(P.setScalar(Math.max(.001, (14 - conf.t) / 2))); m.setMatrixAt(i, M); } m.instanceMatrix.needsUpdate = true; if (conf.t >= 14) { m.removeFromParent(); } }
    if (!party.on || !deco) return; for (const b of sway) { b.g.rotation.set(b.z + Math.sin(w.t * .8 + b.k) * .05, b.k, -b.x + Math.cos(w.t * .7 + b.k * 2) * .05); }
    if (dots && ball) { spin += dt * .5; ball.rotation.y = spin; dots.mat.opacity += (.5 - dots.mat.opacity) * Math.min(1, dt * 2); dots.step(45, spin); }
    });
  /** 重新分一次人：两三个留在客厅，剩下的去厨房、看电影、上阳台 */
  function mingle() {
    const L = [...party.who].sort(() => R() - .5), n = L.length, plan: (keyof typeof SPOTS)[] = n < 2 ? ['living'] : n === 2 ? ['living', 'kitchen'] : n === 3 ? ['living', 'living', 'kitchen'] : n === 4 ? ['living', 'living', 'cinema', 'cinema'] : n === 5 ? ['living', 'living', 'kitchen', 'cinema', 'cinema'] : ['living', 'living', 'kitchen', 'cinema', 'cinema', 'roof'];
    if (n > 4 && R() < .4) plan[2] = 'roof'; const free = Object.fromEntries(Object.entries(SPOTS).map(([k, v]) => [k, [...v].sort(() => R() - .5)])) as typeof SPOTS; party.want.clear();
    L.forEach((k, i) => { let g = plan[i] ?? 'living'; if (g === 'roof' && o.mode === 'rain') g = 'kitchen'; const s = free[g].pop() ?? free.living.pop(); if (s) party.want.set(k, s); });
  }
  const seen = (p: THREE.Vector3) => { const q = w.project(p); return !!q && q.x > -.08 && q.x < 1.08 && q.y > -.08 && q.y < 1.08; };
  /** 换地方只在看不见的时候换：人在别的房间，或者起点和终点都不在画面里 */
  function settle(all = false) { for (const [k, s] of party.want) { const a = actorOf(w, k), now = api.pos[k]; if (!a) { party.want.delete(k); continue; } if (!all) { if (now?.a === w.area && a.object.visible && seen(a.object.position.clone().setY(a.object.position.y + 1))) continue; if (s.a === w.area && seen(V(s.p[0], s.p[1] + .9, s.p[2]))) continue; } party.want.delete(k); api.put(k, s); mood(w, k, 'happy'); } }
  w.tick('*', dt => {
    if (!party.on || posing) return; party.age += dt; if (!w.modal || w.modal.hud) { if ((party.moveT -= dt) <= 0) { party.moveT = 55 + R() * 30; mingle(); if (!party.told && party.who.length > 3) { party.told = true; w.later(6, () => { if (party.on && w.area === 'house' && !w.modal) w.card(PARTY.spread); }); } } if (party.want.size) settle(); }
    if ((w.modal && !w.modal.hud) || (talkT -= dt) > 0) return; talkT = 5 + R() * 4; const L = party.who.filter(k => api.pos[k]?.a === w.area && actorOf(w, k)?.object.visible); if (!L.length) return; const k = pick(L); api.sayBy(k, w.area === 'base' ? PARTY.film : w.area === 'roof' ? PARTY.roof.slice(0, dark() ? 3 : 2) : PARTY.say[k] ?? [], 3); const a = actorOf(w, k)!; if (!api.pos[k]?.seat && w.area === 'house' && R() < .5) a.play('Cheer', { loop: false, done: () => { a.current = ''; a.play(api.pos[k]?.clip ?? 'Idle_Loop'); } });
  });
  const place = () => party.who.forEach((k, i) => api.put(k, FLOOR[i % FLOOR.length]));
  async function start() {
    const L = cast().filter(k => k !== 'dousha').slice(0, FLOOR.length); if (!w.pay(PRICE.party)) return; w.reach();
    const ok = await w.fade('party', async () => { await Promise.all([loadToys(), ...L.map(k => api.guest(k))]); for (const k of L) if (k !== 'shitsu' && k !== 'kaoru' && !stays(k) && !(o.visit ??= []).includes(k)) o.visit!.push(k); o.visitD = clock().d; saveOutdoor(); party.on = true; party.age = 0; party.moveT = 38; party.told = false; party.want.clear(); party.who = L.filter(k => actorOf(w, k)); await build(); w.player.place(V(9.75, 0, -1.9), -Math.PI, 0); place(); wasMusic = w.houseMusic; w.houseMusic = 'pt_street'; w.stage.light(o.mode, { lamp: .75 } as any); });
    if (!ok) { w.coin(PRICE.party); return; }   // 布置的东西没下载成：没开起来，退钱
    w.later(.5, () => { pop(); w.oneShot('Cheer', 1.4); for (const k of party.who) { const a = actorOf(w, k)!; mood(w, k, 'happy'); if (!api.pos[k]?.seat) a.play('Cheer', { loop: false, done: () => { a.current = ''; a.play(api.pos[k]?.clip ?? 'Idle_Loop'); } }); } w.card(PARTY.start[0]); w.later(2.6, () => w.card(L.length < 2 ? PARTY.few : PARTY.start[1])); }); talkT = 7;
  }
  function stop(quiet = false) { if (!party.on) return; party.on = false; party.want.clear(); deco?.removeFromParent(); deco = null; dots = null; ball = null; conf?.m.removeFromParent(); conf = null; w.houseMusic = wasMusic; w.stage.light(o.mode); for (const k of party.who) { mood(w, k, 'idle'); api.pos[k] = null; if (w.area && HOME.includes(w.area) && api.living().includes(k)) api.roam(k); else api.put(k, null); } const n = party.who.length; party.who = []; if (!quiet) { w.card(PARTY.over); if (n > 1) w.later(3.4, () => { if (!w.modal) w.card(PARTY.night); }); } }
  /** 合照：前排跪坐、后排站着，谁的脸都不挡 */
  function shot() {
    if (w.modal) return; posing = true; const row = [...party.who], n = row.length, back = Math.max(0, n < 3 ? n : Math.min(4, n - 2)), pl: [Who, number, number][] = []; const X = 9.55; row.slice(0, back).forEach((k, i) => pl.push([k, X + (i - (back - 1) / 2) * .7, -3.0])); const fr: Who[] = [...row.slice(back)]; fr.splice(Math.floor(fr.length / 2), 0, 'dousha'); fr.forEach((k, i) => pl.push([k, X + (i - (fr.length - 1) / 2) * .84, -2.2])); const kimo = w.dyn('kimo') ?? null; void kimo; const old = w.me.clone();
    for (const [k, x, z] of pl) { if (k === 'dousha') { w.player.place(V(x, 0, z), 0); w.sitAt(w.dousha, V(x, .02, z), 0, 'Seiza_Loop'); } else { const low = z > -2.6; api.put(k, { a: 'house', p: [x, low ? .02 : 0, z], ry: 0, clip: low ? 'Seiza_Loop' : 'Idle_Loop', seat: low }); } mood(w, k, 'happy'); } let t = 0, last = 9, done = false; w.camTo(V(X, 1.42, -.2), V(X, .92, -2.8), 54, 5); w.casters();
    const num = document.createElement('div'); num.className = 'iw-own'; num.style.cssText = `position:absolute;right:8vw;top:12vh;z-index:26;font:900 italic 120px system-ui;color:${C.LEMON};text-shadow:6px 6px 0 ${C.INK};pointer-events:none`; w.host.appendChild(num);
    w.setModal({ hud: false, keys: false, update: dt => { t += dt; const left = Math.ceil(4.2 - t); if (left !== last && left > 0 && left < 4) { last = left; num.textContent = String(left); synthTone(880, .08, 'square', .05); } if (left === 1 && last === 1 && !done) { done = true; for (const [k, , z] of pl) if (z < -2.6) actorOf(w, k)!.play('Cheer', { loop: false }); } if (t > 4.2 + .28) { num.remove(); w.endModal(); } }, end: () => { num.remove(); synthNoise(.12, .08, 5000, 1); const url = w.photo(640, 360); w.flash(); keep(url); w.card(PARTY.snap); w.later(.4, () => void review(w, url, [SHOOT.again, SHOOT.ok]).then(i => { if (!i) shot(); })); w.camFree(true); posing = false; w.player.place(old, w.player.heading); w.dousha.current = ''; w.dousha.play('Idle_Loop', { fade: 0 }); place(); mingle(); party.moveT = 60; } });
  }
  const end = () => void w.fade('house', () => { stop(); });
  let eat = 0; w.inter('house', 'island', 1.15, 'party', () => { w.face(V(10.8, 1, -6.5)); if (!party.on) { w.cover(close => openMenu(w.host, [{ g: 'party', label: `${PARTY.ask}　${PRICE.party} 枚`, c: C.LEMON, act: () => { close(); void start(); } }, { g: 'close', label: '算了', c: '#c8c0d8', act: close }], close, 'party')); return; }
    w.cover(close => { const go = (f: () => void) => () => { close(); f(); }; openMenu(w.host, [{ g: 'album', label: PARTY.shot, c: C.LEMON, act: go(shot) }, { g: 'panda', label: PARTY.cake, c: '#ff9ac8', act: go(() => { w.oneShot('Consume', 1.6); w.card(PARTY.ate[eat++ % PARTY.ate.length]); }) }, { g: 'party', label: PARTY.pop, c: C.MINT, act: go(() => { w.oneShot('Cheer', 1.3); pop(); }) }, { g: 'door', label: PARTY.end, c: C.CORAL, act: go(end) }] as Row[], close, 'party'); }); }, () => !w.carry, 1.25, () => party.on ? '派对' : PARTY.ask);
  w.onEnter(id => { if (!party.on) return; if (!HOME.includes(id)) { stop(true); return; } if (party.age > 12 && !party.want.size) { party.moveT = 60; mingle(); } settle(true); if (id === 'house') { if (deco && deco.parent !== w.A!.root) void build(); w.stage.light(o.mode, { lamp: .75 } as any); } });
  w.time.on(t => { if (t.day && party.on) stop(true); });

  // ---------------- 吊床：躺进去，跟着晃
  w.inter('house', 'hammock', .95, 'bed', () => { const TY = 5.8, x = 8.2, seat = V(x, TY + .47, -3.35), h = w.dyn('hammock'); w.sit(seat, -Math.PI / 2, w.S.hammock, { clip: 'Hammock_Loop', high: .5, lines: STAY.hammock, cam: { pos: V(7.1, TY + 1.75, -1.5), look: V(8.2, TY + .72, -3.35), fov: 46 }, update: () => { const a = Math.sin(w.t * 1.25) * .055, o3 = w.dousha.object; o3.rotation.z = 0; o3.position.z = base.z + Math.sin(a) * 1.1; o3.position.y = base.y + (1 - Math.cos(a)) * 1.1; if (h) h.rotation.x = -a; }, end: () => { if (h) h.rotation.x = 0; } }); const base = w.dousha.object.position.clone(); });
  if (import.meta.env.DEV) (window as any).__stay = { party, start, stop, shot, pop, mingle, settle };
  void atWork; return { menu, own, party, stays, asleep, stop, end };
}
