// 栈桥：钓鱼、小卖部、礁石堆的小企鹅、栏杆上的海鸥、远处晃着的小帆船。河滩上也能钓。
import * as THREE from 'three';
import { V, pick, type World } from './main';
import { C, openMenu, type Row } from './ui';
import { FISHING as T } from './texts';
import { PRICE } from './eco';
import { FISH } from './fishes';
import { outdoor, saveOutdoor } from '../outdoor/state';
import { between, clock, late, rainK } from '../outdoor/clock';
import { mood } from './actors';
import { synthNoise, synthTone } from '../../../core/audio';
import { openCamera } from './camera';

export function setupBeach(w: World) {
  const B = 'beach', o = outdoor(), rec = (o.rec ??= {}), save = saveOutdoor, near = (p: THREE.Vector3, r: number) => Math.hypot(p.x - w.me.x, p.z - w.me.z) < r; let said = 0;
  const pop = (n: string) => { const g = w.dyn(n); if (!g) return; synthTone(740, .07, 'triangle', .05, 990); w.tween(.45, k => { const q = Math.sin(k * Math.PI * 2) * (1 - k) * .16; g.scale.set(1 + q, 1 - q, 1 + q); }, () => g.scale.setScalar(1)); };
  // ======================================================== 钓鱼：栈桥尽头、河滩
  const cast = (where: 'sea' | 'river', at: () => THREE.Vector3, ry: number, y: number) => () => { void import('./fishing').then(m => m.openFishing(w, where, at(), ry, y)); };
  w.inter(B, 'fish', 1.5, 'fish', cast('sea', () => w.S.fish.clone(), Math.PI, -.95), () => !w.carry, 1.7, T.cast);
  const BANK = V(4.2, -2, -7.9); w.inter('river', () => BANK, 1.5, 'fish', cast('river', () => BANK.clone(), Math.PI, -2.34), () => !w.carry, 1.7, T.cast);
  w.examine(B, 'pier', 1.5, T.sign);
  w.inter(B, 'pseatIn', 1, 'seat', () => w.sit(w.S.pseat, Math.PI / 2, w.S.pseatIn, { lines: [T.bench[said++ % T.bench.length]], cam: { pos: V(-15.4, 1.75, -26.9), look: V(-18.1, .95, -29.8), fov: 46 } }), () => !w.carry);
  w.inter(B, () => w.dyn('pfisher')?.position, 1.3, 'heart', () => { w.face(w.dyn('pfisher')!.position); w.card(T.pal[said++ % T.pal.length]); pop('pfisher'); }, undefined, 1.7, '龙秘宝');

  // ======================================================== 小卖部
  const catchOf = () => Object.entries(o.bag ?? {}).filter(([k, n]) => k.startsWith('fish:') && n > 0) as [string, number][]; const worth = () => catchOf().reduce((s, [k, n]) => s + n * (FISH.find(f => 'fish:' + f.k === k)?.p ?? 1), 0);
  const snack = (price: number, line: string) => { if (!w.pay(price)) return; w.oneShot('Consume', 1.6); for (let i = 0; i < 4; i++) synthNoise(.07, .04, 1700 + i * 200, 1.4, .5 + i * .2); w.card(line); mood(w, 'dousha', 'happy'); w.later(3, () => mood(w, 'dousha', 'idle')); };
  w.inter(B, 'kiosk', 1.4, 'hand', () => { w.face(w.S.kiosk.clone().add(V(0, 0, -1))); w.cover(close => { const n = catchOf().reduce((s, x) => s + x[1], 0), c = worth(), rows: Row[] = [{ g: 'fish', label: n ? T.sell(n, c) : T.cast, c: C.MINT, act: () => { close(); if (!n) return void w.card(T.none); for (const [k] of catchOf()) o.bag![k] = 0; save(); w.coin(c); w.card(T.sold(c)); pop('pkeeper'); } }, { g: 'shop', label: `${T.fries}　${PRICE.fries} 枚`, c: C.LEMON, buy: true, act: () => { close(); snack(PRICE.fries, T.friesAte); } }, { g: 'shop', label: `${T.cone}　${PRICE.cone} 枚`, c: '#ff9ac8', buy: true, act: () => { close(); snack(PRICE.cone, T.coneAte); } }, { g: 'album', label: T.dex, c: '#8ab0ff', act: () => { close(); dex(); } }, { g: 'eye', label: T.chat, c: '#c8b0ff', act: () => { close(); pop('pkeeper'); w.card(T.keeper[said++ % T.keeper.length]); } }]; openMenu(w.host, rows, close, 'fish'); }); }, () => !w.carry, 1.8, T.shop);
  function dex() { const L = FISH.filter(f => rec['fish:' + f.k]); w.card(L.length ? T.dexLine(L.length, FISH.length, L.sort((a, b) => rec['fish:' + b.k] - rec['fish:' + a.k]).slice(0, 4).map(f => `${f.n} ${rec['fish:' + f.k]} 厘米`).join('、')) : T.dexNone); }

  // ======================================================== 海鸥：走近就飞起来绕一圈再回来；小帆船跟着浪晃
  const G = [0, 1, 2, 3].map(() => ({ s: 0, t: 0, a: V(0, 0, 0) })); let cry = 6;
  w.tick(B, dt => {
    const day = between(5.5, 19.5) && rainK(clock()) < .4; for (let i = 0; i < 4; i++) { const g = w.dyn('gull' + i), q = G[i]; if (!g) continue; const at = g.userData.at as number[], ry = (g.userData.ry0 ??= g.rotation.y) as number; if (q.s === 0) { g.visible = day; if (!day) continue; g.position.set(at[0], at[1], at[2]); g.rotation.set(Math.max(0, Math.sin(w.t * .7 + i * 2.1) - .8) * 1.6, ry + Math.sin(w.t * .31 + i) * .5, 0); if (near(g.position, 2.1) && !w.modal) { q.s = 1; q.t = 0; synthTone(1350, .16, 'triangle', .05, 950); synthTone(1300, .2, 'triangle', .045, 880, .2); if (!said++) w.card(T.gull); } continue; }
      q.t += dt / 11; if (q.t >= 1) { q.s = 0; continue; } const e = Math.sin(Math.min(1, q.t * 5) * Math.PI / 2) * Math.sin(Math.min(1, (1 - q.t) * 5) * Math.PI / 2), th = q.t * Math.PI * 4 + i, R = 5.5 * e, nx = at[0] + (Math.cos(th) - Math.cos(i)) * R, nz = at[2] + (Math.sin(th) - Math.sin(i)) * R, y = at[1] + e * (3.2 + i * .4) + Math.sin(q.t * 40) * .06 * e; const vx = nx - g.position.x, vz = nz - g.position.z; g.position.set(nx, y, nz); if (Math.hypot(vx, vz) > .001) g.rotation.set(0, Math.atan2(vx, vz), Math.sin(w.t * 13) * .22 * e + .25 * e); }
    if ((cry -= dt) < 0) { cry = 7 + Math.random() * 12; if (day) { synthTone(1420, .14, 'triangle', .016, 1000); synthTone(1380, .16, 'triangle', .014, 940, .18); } }
    for (let i = 0; i < 3; i++) { const b = w.dyn('boat' + i); if (!b) continue; const at = b.userData.at as number[]; b.position.set(at[0] + Math.sin(w.t * .05 + i * 2) * 5, at[1] + Math.sin(w.t * 1.1 + i) * .07, at[2]); b.rotation.x = Math.sin(w.t * .9 + i * 1.3) * .05; b.rotation.z = Math.sin(w.t * .7 + i) * .035; }
    const pr = w.dyn('prod'); if (pr) pr.rotation.x = .12 + Math.sin(w.t * .8) * .03;
  });

  // ======================================================== 小企鹅：天黑以后才有机会，越晚越容易；没等到的次数会攒运气；跑近了会吓跑
  let st: 'none' | 'wait' | 'walk' | 'stay' | 'scare' | 'home' = 'none', rolled = '', pt = 0, shot = false, snapOn = false; const P = [0, 1, 2].map(i => ({ k: 0, d: i * .9 })); const night = () => between(18.75, 5), key = () => clock().d + (late() ? 'late' : 'eve');
  const chance = () => Math.min(1, (late() ? .75 : clock().t > 21 * 60 ? .5 : .35) + (rec.pengMiss ?? 0) * .25);
  function roll() { rolled = key(); st = Math.random() < chance() ? 'wait' : 'none'; pt = 0; shot = false; P.forEach((p, i) => { p.k = 0; p.d = i * .9; }); rec.pengMiss = st === 'none' ? (rec.pengMiss ?? 0) + 1 : 0; save(); }
  w.onEnter(id => { if (id === B) { st = 'none'; rolled = ''; } }); const mid = V(1.4, 0, -32.4), a = V(0, 0, 0), _w = V(0, 0, 0), _a = V(0, 0, 0), _m = V(0, 0, 0), OFF = [V(-.24, -.03, .16), V(.24, -.03, -.1), V(.78, -.3, -.1)];
  w.tick(B, dt => {
    if (night()) { if (rolled !== key() && (st === 'none' || st === 'home') && !near(mid, 9)) roll(); } else { if (st !== 'none' && !near(mid, 9)) st = 'none'; rolled = ''; } pt += dt;
    if (st === 'wait' && (near(mid, 15) || pt > 40)) { st = 'walk'; pt = 0; if (near(mid, 16) && !w.modal) w.card(T.pengCome); [880, 1100, 990].forEach((f, i) => synthTone(f, .1, 'triangle', .03, f * .8, i * .16)); }
    if ((st === 'stay' || st === 'walk') && w.player.v > 2.4 && near(mid, 5.4)) { st = 'scare'; pt = 0; w.card(T.pengScare); synthTone(1200, .2, 'square', .04, 500); } if (st === 'stay' && pt > 95 && !w.modal) { st = 'home'; pt = 0; if (near(mid, 12)) w.card(T.pengNight); }
    if (st === 'scare' && pt > 26 && !near(mid, 3.2)) { st = 'wait'; pt = 20; }
    let all = true; for (let i = 0; i < 3; i++) {
      const g = w.dyn('peng' + i), p = P[i], S = w.S; if (!g || !S['pg0w']) continue; const O = OFF[i], W = _w.copy(S.pg2w).add(O), A = _a.copy(S.pg2a).add(O), M = _m.copy(S.pg2b).add(O), N = S.pg2n; g.visible = st !== 'none' && !(st === 'home' && p.k >= 4); if (st === 'none') continue; const to = st === 'wait' || st === 'scare' ? 0 : st === 'home' ? 4 : 3;
      if (st === 'walk' && pt < p.d) { /* 排着队，一只一只来 */ } else if (p.k < to) p.k = Math.min(to, p.k + dt * (p.k < 1 ? .55 : .42)); else if (p.k > to) p.k = Math.max(to, p.k - dt * (st === 'scare' ? 1.5 : .4)); if (p.k < 3) all = false;
      const k = p.k, q = k < 1 ? a.lerpVectors(W, A, k) : k < 3 ? a.lerpVectors(A, M, (k - 1) / 2) : a.lerpVectors(M, N, k - 3); const go = p.k !== to, hop = go && k >= 1 ? Math.abs(Math.sin(w.t * 7 + i)) : 0; g.position.set(q.x, q.y + (k < 1 ? Math.sin(w.t * 1.7 + i) * .05 * (1 - k) + (k < .8 ? -.04 : 0) : 0) + hop * .07, q.z);
      const F = k < 1 ? A : k < 3 ? M : N, D = st === 'scare' ? V(q.x * 2 - F.x, 0, q.z * 2 - F.z) : F, look = !go && near(g.position, 5.5) ? snapOn && Math.sin(w.t * .55 + i * 2) > -.75 ? w.stage.camera.position : w.me : null; const ry = look ? Math.atan2(look.x - q.x, look.z - q.z) : go ? Math.atan2(D.x - q.x, D.z - q.z) : Math.sin(w.t * .4 + i * 2) * .8; const df = Math.atan2(Math.sin(ry - g.rotation.y), Math.cos(ry - g.rotation.y)); g.rotation.y += df * Math.min(1, dt * 5); g.rotation.z = go && k >= 1 ? Math.sin(w.t * 7 + i) * .16 : Math.sin(w.t * 1.3 + i) * .03; g.rotation.x = k < .9 ? .9 : !go && Math.sin(w.t * .5 + i * 2.4) > .92 ? -.22 : 0;
    }
    if (st === 'walk' && all) { st = 'stay'; pt = 0; }
  });
  w.inter(B, 'peng', 1.7, () => st === 'stay' ? 'camera' : 'eye', () => {
    if (st !== 'stay') { w.face(V(w.S.peng.x, 0, w.S.peng.z - 2)); w.card(st === 'none' ? T.pengNo[night() ? 0 : 1] : T.pengWait); return; }
    w.player.place(w.S.peng.clone().add(V(.35, 0, -.05)), Math.PI - .25); snapOn = true; w.dousha.current = ''; w.dousha.play('Crouch_Idle_Loop', { fade: .25 }); mood(w, 'dousha', 'happy'); let t = 0;
    openCamera(w, { at: { pos: V(3.0, .42, -35.6), look: V(1.55, -.4, -32.0), fov: 42 }, update: dt => { t += dt; pt = Math.min(pt, 80); if (Math.floor(t * .4) !== Math.floor((t - dt) * .4)) synthTone(900 + Math.random() * 300, .09, 'triangle', .03, 700); }, shot: () => { rec.peng = (rec.peng ?? 0) + 1; if (!shot) { shot = true; w.coin(3); } return pick(T.pengShot); }, end: () => { snapOn = false; w.camFree(); mood(w, 'dousha', 'idle'); w.dousha.current = ''; w.dousha.play('Idle_Loop', { fade: .25 }); } });
  }, () => !w.carry, 1.7, () => st === 'stay' ? T.pengSit : T.pengName);
  if (import.meta.env.DEV) (window as any).__beach = { set(s: typeof st) { st = s; pt = 0; rolled = key(); }, get st() { return st; }, P, chance };
}
