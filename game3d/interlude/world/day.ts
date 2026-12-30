// 跟着时间来的小事：清早公园里的晨练、下雨天的伞、雨停后的彩虹、半夜的拉面车、流星。
import * as THREE from 'three';
import { V, D2R, pick, type World } from './main';
import { C, el } from './ui';
import { DAY } from './texts';
import { EARN, PRICE, chore } from './eco';
import { outdoor, saveOutdoor } from '../outdoor/state';
import { between, bowK, clock, dark, rainK } from '../outdoor/clock';
import { hasToy, loadToys, toy } from './toys';
import { share } from '../gfx/free';
import { NAME } from '../people';
import { synthNoise, synthTone } from '../../../core/audio';

/** 一团软乎乎的热气 */
let puffT: THREE.CanvasTexture | null = null; share(() => [puffT]);
export function puffTex() { if (puffT) return puffT; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!, r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(.5, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return puffT = new THREE.CanvasTexture(c); }
export function initDay(w: World) {
  const o = outdoor(), T = 'town'; void NAME;
  const rec = (k: string) => (o.rec ??= {})[k] ?? 0, setRec = (k: string, n: number) => { (o.rec ??= {})[k] = n; saveOutdoor(); };

  // ======================================================== 下雨天：街上的团子撑伞，豆沙自己也撑一把
  const wet = () => !!w.A?.json.outdoor && rainK(clock()) > .35, brolly = new Map<THREE.Object3D, THREE.Group>(); let mine: THREE.Group | null = null, up = 0, armed = false, checkT = 0; const H0 = V(-.235, 1.0, .19);
  function umbrellas() {
    const on = wet(); if (on && !hasToy('brolly0')) { void loadToys(); return; }
    if (on) w.npcs.list.forEach((n, i) => { if (brolly.has(n.g) || w.npcs.held.has(n.g.name) || !/^(npc|pfisher|sq)/.test(n.g.name)) return; const g = toy('brolly' + i % 5, () => w.A); g.position.set(.3, .42, .02); g.scale.setScalar(1.15); g.rotation.z = -.12; w.prop(g, n.g); brolly.set(n.g, g); });
    for (const [n, g] of brolly) { if (!n.parent) brolly.delete(n); else g.visible = on; }
    if (on && !mine) { mine = toy('brolly0', () => w.A); mine.visible = false; w.dousha.object.add(mine); }
  }
  w.onEnter(() => { brolly.clear(); checkT = 0; });
  w.tick('*', dt => {
    if ((checkT -= dt) < 0) { checkT = 1.2; umbrellas(); } const m = w.dousha.motion, want = wet() && !!mine && !w.modal && !w.carry && w.busy <= 0 && !w.going2; up += ((want ? 1 : 0) - up) * Math.min(1, dt * 7);
    if (mine) { const show = up > .08; if (show !== mine.visible) { mine.visible = show; if (show && want) synthNoise(.12, .05, 900, .8); } if (show) { const k = up; mine.position.set(H0.x, H0.y + .02, H0.z); mine.rotation.set(.1 - (1 - k) * .5, 0, .1); mine.scale.set(.25 + k * .72, .7 + k * .42, .25 + k * .72); } }
    if (want && (!m.goal || armed)) { armed = true; m.goal = [{ p: V(0, 0, 0), h: V(0, -1, 0), e: V(1, -1, 0), c: .4, t: 0, k: 0 }, { p: H0, h: V(-.1, .2, 1), e: V(-.7, -1, -.3), c: 1.4, t: 0, k: up }]; } else if (armed && !want && (up < .1 || w.modal)) { armed = false; if (m.goal?.[0]?.k === 0) m.goal = null; } else if (armed && m.goal) m.goal[1].k = up;
  });
  // 雨停了，天上挂着彩虹
  let bowDay = -1; w.tick('*', () => { const c = clock(); if (bowDay === c.d || bowK(c) < .4 || !w.A?.json.outdoor || w.modal) return; bowDay = c.d; w.card(DAY.bow); [784, 988, 1175, 1568].forEach((f, i) => synthTone(f, .3, 'sine', .03, undefined, i * .09)); });

  // ======================================================== 流星：晴天的深夜，在室外抬头能碰上
  let metT = 9, met = 0, wishT = 0; const a0 = V(0, 0, 0), dir = V(0, 0, 0);
  const starry = () => !!w.A?.json.outdoor && w.area !== 'terminus' && dark() && between(20, 5) && rainK(clock()) < .1 && clock().w !== 'fest';
  w.tick('*', dt => {
    const u = w.stage.sky.u, A = u.uMetA.value as THREE.Vector4, B = u.uMetB.value as THREE.Vector4; /* 换画质会换一片新的天 */ wishT -= dt; if (met > 0) { met -= dt / .95; const k = 1 - Math.max(0, met), h = a0.clone().addScaledVector(dir, k * .62).normalize(), t = a0.clone().addScaledVector(dir, Math.max(0, k - .3) * .62).normalize(); A.set(h.x, h.y, h.z, Math.sin(Math.min(1, k * 1.05) * Math.PI) * 1.5); B.set(t.x, t.y, t.z, 0); if (met <= 0) A.w = 0; return; }
    if (!starry()) { metT = Math.max(metT, 6); return; } if ((metT -= dt * (between(23, 5) ? 1.6 : 1)) > 0) return; metT = 16 + Math.random() * 22; met = 1;
    // 从画面朝着的那半边天划过去
    const f = w.stage.camera.getWorldDirection(V(0, 0, 0)), y = Math.atan2(f.x, f.z) + (Math.random() - .5) * .9, e = .34 + Math.random() * .3, s = Math.random() < .5 ? 1 : -1; a0.set(Math.sin(y) * Math.cos(e), Math.sin(e), Math.cos(y) * Math.cos(e)); dir.set(Math.cos(y) * s, -.42, -Math.sin(y) * s).normalize(); wishT = 3.2; synthTone(1760, .5, 'sine', .018, 1175); if (!w.modal || w.modal.hud) w.ui.pill(DAY.star, 90, 1600);
  });
  w.inter('*', () => wishT > 0 && starry() ? w.me : null, 1, 'star', () => { wishT = 0; w.player.v = 0; w.dousha.current = ''; w.oneShot('Yes', 1.2); const n = rec('wish') + 1; setRec('wish', n); w.card(pick(DAY.wish)); [1319, 1568, 2093].forEach((f, i) => synthTone(f, .4, 'sine', .03, undefined, i * .12)); if (n % 3 === 1) w.later(2.4, () => { w.gain('candy'); if (!w.modal) w.card(DAY.wishBonus); }); }, () => true, 1.9, '许愿');

  // ======================================================== 晨练：早上六点到八点半，公园里
  const LEAD = V(13.4, 0, 9.4), MINE = V(13.4, 0, 5.0), ROWS: [number, number][] = [[11.9, 7.5], [13.4, 7.7], [14.9, 7.5], [12.1, 6.2], [14.7, 6.2]]; const taiso = () => between(6, 8.5) && rainK(clock()) < .3; let team: THREE.Object3D[] = [], kit: THREE.Group | null = null, wasOn = false;
  const near = (p: THREE.Vector3, r: number) => Math.hypot(p.x - w.me.x, p.z - w.me.z) < r;
  function gather(on: boolean) {
    wasOn = on; if (!on) { for (const g of team) { w.npcs.held.delete(g.name); const n = w.npcs.list.find(x => x.g === g); if (n) { g.position.set(n.x, n.y, n.z); g.rotation.set(0, n.turn, 0); g.scale.setScalar(1); } } team = []; kit?.removeFromParent(); kit = null; return; }
    const L = w.npcs.list.filter(n => /^npc\d+$/.test(n.g.name) && !n.walk).slice(0, 6); team = L.map(n => n.g); team.forEach((g, i) => { w.npcs.held.add(g.name); g.visible = true; g.scale.setScalar(1); const p = i ? ROWS[i - 1] : [LEAD.x, LEAD.z]; g.position.set(p[0], 0, p[1]); g.rotation.set(0, i ? 0 : Math.PI, 0); });
    void loadToys().then(() => { if (!wasOn || w.area !== T || kit) return; kit = toy('radio', () => w.A); kit.position.set(LEAD.x + .8, 0, LEAD.z - .1); kit.rotation.y = Math.PI + .3; kit.scale.setScalar(1.5); w.prop(kit); });
  }
  w.onEnter(id => { team = []; kit = null; wasOn = false; if (id === T && taiso()) gather(true); });
  const seen = (p: THREE.Vector3) => { const q = w.project(V(p.x, p.y + .6, p.z)); return !!q && q.x > -.05 && q.x < 1.05 && q.y > -.05 && q.y < 1.05; };
  w.time.on(t => { if (t.hidden) w.npcs.hours(true); if (!t.hidden || w.area !== T) return; if (taiso() !== wasOn) gather(taiso()); if (cartOn() !== !!cart) void setCart(cartOn()); });
  let beat = 0, lean = V(0, 0, 0), leanTo = V(0, 0, 0); w.tick(T, dt => {
    const on = taiso(); if (on !== wasOn && !w.modal && (on ? !near(MINE, 14) : !near(MINE, 7) || !seen(LEAD))) gather(on); if (!team.length) return; beat += dt * 1.55; lean.lerp(leanTo, Math.min(1, dt * 9)); const playing = w.modal && (w.modal as any).taiso, f = Math.abs(Math.sin(beat * Math.PI));
    team.forEach((g, i) => { const s = i ? 1 : -1, x = playing ? lean.x : Math.sin(beat * Math.PI / 2) * .3, y = playing ? lean.y : 0; g.rotation.z = -x * .7 * s; g.position.y = (y > 0 ? y * .34 : 0) + (playing ? 0 : f * .05); const q = y < 0 ? .3 * -y : -f * .03; g.scale.set(1 + q * .5, 1 - q, 1 + q * .5); w.player.pushers.push({ x: g.position.x, y: 0, z: g.position.z, r: .3 }); });
    if (!playing && near(LEAD, 15) && Math.floor(beat) !== Math.floor(beat - dt * 1.55)) { const n = Math.floor(beat) % 8, d = Math.max(.15, 1 - w.me.distanceTo(LEAD) / 15); synthTone([523, 659, 784, 659, 587, 698, 784, 523][n], .16, 'triangle', .02 * d); }
  });
  w.inter(T, () => team.length ? MINE : null, 1.6, 'play', exercise, () => taiso(), 1.9, DAY.taisoAsk);
  function exercise() {
    const D: [string, string, THREE.Vector3][] = [['↑', '举高', V(0, 1, 0)], ['↓', '蹲下', V(0, -1, 0)], ['←', '左弯', V(-1, 0, 0)], ['→', '右弯', V(1, 0, 0)]]; let t = -1.6, k = -1, good = 0, hit = false, cur = 0, over = 0; const N = 12, BT = 1.12, seq = Array.from({ length: N }, () => Math.floor(Math.random() * 4)); for (let i = 1; i < N; i++) if (seq[i] === seq[i - 1]) seq[i] = (seq[i] + 1) % 4;
    w.player.place(MINE, 0); w.camTo(V(MINE.x + 2.5, 2.35, MINE.z - 3.3), V(MINE.x - .1, .85, MINE.z + 2.0), 46, 4); const m = w.dousha.motion, me = V(0, 0, 0), mt = V(0, 0, 0); m.extra = p => { const u2 = Math.max(0, me.y), d = Math.max(0, -me.y), x = me.x; p.sp.z -= x * .5; p.hd.z -= x * .2; p.sp.x += d * .35; for (const [i, a] of p.arm.entries()) { const s = i ? -1 : 1, sd = Math.abs(x); a.p.lerp(V(.16, .98, .12), Math.max(u2, sd * (x * s < 0 ? 1 : .15))); a.e.lerp(V(1, .3, -.2), Math.max(u2, sd * .7)); a.h.lerp(V(0, 1, 0), Math.max(u2, sd * .7)); if (d) a.p.lerp(V(.25, -.2, .85), d); } };
    const hud = el('iw-own', '', 'div', `position:absolute;left:50%;top:15%;width:128px;height:128px;margin-left:-64px;display:grid;place-items:center;background:${C.INK};color:${C.LEMON};font:900 78px system-ui;transform:skewX(-9deg) rotate(-3deg);z-index:23;pointer-events:none;box-shadow:9px 9px 0 rgba(0,0,0,.3)`), bar = el('iw-own', '', 'div', `position:absolute;left:50%;top:calc(15% + 144px);width:240px;margin-left:-120px;display:flex;gap:4px;z-index:23;pointer-events:none`); w.host.append(hud, bar); const dots = seq.map(() => { const d = el('', '', 'div', `flex:1;height:12px;background:rgba(28,21,48,.45);transform:skewX(-9deg)`); bar.appendChild(d); return d; });
    const press = (d: number) => { mt.copy(D[d][2]); cur = .62; if (k < 0 || k >= N || hit) return; hit = true; const ok = d === seq[k]; dots[k].style.background = ok ? C.LEMON : C.CORAL; if (ok) { good++; synthTone(784 + good * 26, .09, 'triangle', .06); synthTone(1175 + good * 30, .1, 'triangle', .04, undefined, .05); } else synthTone(180, .12, 'square', .04); };
    const dn = (e: PointerEvent) => { if ((e.target as Element).closest('button')) return; const r = w.host.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .55; press(Math.abs(x) > Math.abs(y) ? x < 0 ? 2 : 3 : y < 0 ? 0 : 1); }; w.host.addEventListener('pointerdown', dn); w.ui.pill(DAY.taisoHint, 170, 3000); beat = 0;
    w.setModal({ hud: false, keys: false, music: null, taiso: true, press: () => {}, esc: () => w.endModal(), key: (c, d) => { const i = /ArrowUp|KeyW/.test(c) ? 0 : /ArrowDown|KeyS/.test(c) ? 1 : /ArrowLeft|KeyA/.test(c) ? 2 : /ArrowRight|KeyD/.test(c) ? 3 : -1; if (i < 0) return false; if (d) press(i); return true; },
      update: dt => { t += dt; const n = Math.floor(t / BT); if (n !== k && n >= 0) { if (k >= 0 && k < N && !hit) dots[k].style.background = C.CORAL; k = n; hit = false; if (k < N) { leanTo.copy(D[seq[k]][2]); hud.textContent = D[seq[k]][0]; hud.animate([{ scale: 1.3 }, { scale: 1 }], 180); const b = [523, 587, 659, 784][k % 4]; for (const [f, d] of [[b, 0], [b * 1.25, .28], [b * 1.5, .56], [b * 1.25, .84]]) synthTone(f, .2, 'triangle', .045, undefined, d); synthNoise(.04, .05, 2400, 1); synthTone(110, .12, 'sine', .09, 70); } } const q = t / BT - k; if (k < N && q > .6) leanTo.set(0, 0, 0); cur -= dt; if (cur < 0) mt.set(0, 0, 0); me.lerp(mt, Math.min(1, dt * 11)); if (k >= N && (over += dt) > .5) { w.endModal(); done(); } },
      end: () => { m.extra = null; leanTo.set(0, 0, 0); w.host.removeEventListener('pointerdown', dn); hud.remove(); bar.remove(); w.camFree(); w.dousha.play('Idle_Loop', { fade: .2 }); } } as any);
    function done() { const d = clock().d, first = rec('taisoDay') !== d, n = first ? rec('taiso') + 1 : rec('taiso'), five = first && n % 5 === 0 ? 15 : 0; if (first) { setRec('taiso', n); setRec('taisoDay', d); } w.oneShot('Cheer', 1.3); team.forEach(g => w.tween(.5, q => { g.position.y = Math.sin(q * Math.PI) * .3; })); w.coin((first ? 3 : 1) + Math.floor(good / 4) + five); w.card(!first ? DAY.taisoDone : DAY.taisoStamp(n, five)); w.later(2.8, () => { if (!w.modal) w.card(good < 4 ? DAY.taisoMiss : pick(DAY.taisoEnd)); }); }
  }

  // ======================================================== 半夜的拉面车：晚上九点到两点，停在便利店斜对面（祭典那天让给摊子）
  const CART = V(8.2, 0, -4.9), cartOn = () => between(21, 2) && clock().w === 'sun'; let cart: THREE.Group | null = null, steam: { m: THREE.Sprite; t: number }[] = [], sum = 0, ate = 0;
  async function setCart(on: boolean) {
    if (!on) { cart?.removeFromParent(); cart = null; steam = []; return; } await loadToys(); if (cart || w.area !== T || !cartOn()) return; cart = toy('yatai', () => w.A); cart.name = 'yatai'; cart.position.copy(CART); const k = toy('cook', () => w.A); k.name = 'cook'; k.position.set(-.4, .42, .84); k.rotation.y = Math.PI; cart.add(k);
    for (let i = 0; i < 9; i++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex(), color: 0xffe8d0, transparent: true, opacity: 0, depthWrite: false })); cart.add(m); steam.push({ m, t: i / 9 }); } w.prop(cart);
  }
  w.onEnter(id => { cart = null; steam = []; if (id === T) void setCart(cartOn()); });
  w.tick(T, dt => {
    const on = cartOn(), far = !near(CART, 9) || !seen(CART); if (on !== !!cart && far && !w.modal && (sum -= dt) < 0) { sum = 1; void setCart(on); } if (!cart) return;
    for (const s of steam) { s.t = (s.t + dt * .33) % 1; const x = steam.indexOf(s) % 2 ? -.62 : -.18; s.m.position.set(x + Math.sin(s.t * 5 + x * 9) * .07, 1.26 + s.t * .75, .16); s.m.scale.setScalar(.22 + s.t * .5); s.m.material.opacity = Math.sin(s.t * Math.PI) * .3; } const k = cart.getObjectByName('cook'); if (k) { k.rotation.z = Math.sin(w.t * 1.6) * .06; k.position.y = .42 + Math.abs(Math.sin(w.t * 2.3)) * .03; }
    for (const [x, z, r] of [[-.75, 0, .62], [0, 0, .62], [.75, 0, .62], [-.4, .82, .3]] as const) w.player.pushers.push({ x: CART.x + x, y: 0, z: CART.z + z, r });
  });
  w.inter(T, () => cart ? V(CART.x + .1, 0, CART.z - 1.25) : null, 1.3, 'hand', () => {
    if (!w.pay(PRICE.ramen)) return; const g = toy('bowl', () => w.A); g.position.set(.1, .97, -.36); g.scale.setScalar(1.12); let t = 0, st = 0; const kind = pick(DAY.ramenKind);
    w.sit(V(CART.x + .1, .47, CART.z - .95), 0, V(CART.x + .1, 0, CART.z - 1.5), { cam: { pos: V(CART.x + 2.15, 1.75, CART.z - 2.35), look: V(CART.x - .15, 1.12, CART.z - .35), fov: 42 }, high: .47, update: dt => { t += dt; if (st === 0 && t > .5) { st = 1; w.card(DAY.ramenLate[ate % DAY.ramenLate.length]); } if (st === 1 && t > 2.6) { st = 2; cart?.add(g); synthNoise(.3, .05, 1200, 1); w.card(`${kind}，来啦——`); } if (st === 2 && t > 4.4) { st = 3; w.dousha.current = ''; w.dousha.play('Consume', { loop: false }); for (let i = 0; i < 6; i++) synthNoise(.14, .03, 1900 + i * 90, 1.6, i * .22); } if (st === 3 && t > 6.8) { st = 4; ate++; w.dousha.current = ''; w.dousha.play('Sitting_Talking_Loop'); setRec('ramen', rec('ramen') + 1); w.card(DAY.ramenAte[(rec('ramen') - 1) % DAY.ramenAte.length]); } }, end: () => { g.removeFromParent(); } });
  }, () => !w.carry, 1.9, () => `${DAY.ramen}　${PRICE.ramen} 枚`);

  // ======================================================== 夏日祭的烟花：到点了提醒一声
  let fw = -1; w.tick('*', () => { const c = clock(); if (fw === c.d || c.w !== 'fest' || !between(19.4, 22.4) || !w.A?.json.outdoor || w.modal) return; fw = c.d; w.card(DAY.fire); });
  void D2R; void EARN; void chore; if (import.meta.env.DEV) (window as any).__day = { gather, setCart, star: () => { metT = 0; }, get met() { return met; } };
}
