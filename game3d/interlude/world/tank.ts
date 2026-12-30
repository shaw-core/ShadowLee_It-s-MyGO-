// 客厅的鱼缸：夏日祭捞到的金鱼放进来养。放的鱼越多越热闹；可以喂食、凑近了看。
import * as THREE from 'three';
import { V, type World } from './main';
import { C, openMenu, type Row } from './ui';
import { TANK } from './texts';
import { loadToys, toy } from './toys';
import { outdoor, saveOutdoor } from '../outdoor/state';
import { synthNoise, synthTone } from '../../../core/audio';

/** 水的范围（世界坐标，长边沿 z） */
const O = { x: 7.5, z: -1.8, hx: .155, hz: .8, y0: .82, y1: 1.27 }, MAX = 24;
interface Fish { g: THREE.Group; v: THREE.Vector3; to: THREE.Vector3; s: number; t: number; sp: number; yaw: number }
export function initTank(w: World) {
  const o = outdoor(), R = Math.random; let water: THREE.Group | null = null; let fish: Fish[] = [], food: { m: THREE.Mesh; t: number }[] = [], root: THREE.Object3D | null = null, feedT = 0, said = 0;
  const spot = (p = V(0, 0, 0)) => p.set(O.x + (R() * 2 - 1) * O.hx, O.y0 + R() * (O.y1 - O.y0), O.z + (R() * 2 - 1) * O.hz);
  const add = (k: number, from?: THREE.Vector3) => { const g = toy('fish' + (k % 5), () => w.A), s = .95 + R() * .5; g.scale.setScalar(s); g.position.copy(from ?? spot()); root!.add(g); fish.push({ g, v: V(0, from ? -.5 : 0, 0), to: spot(), s, t: R() * 9, sp: .05 + R() * .05, yaw: R() * 6.3 }); };
  const build = async () => { await loadToys(); if (w.area !== 'house') return; if (root === w.A!.root && fish.length === (o.tank?.length ?? 0)) return; for (const f of fish) f.g.removeFromParent(); fish = []; root = w.A!.root; for (const k of o.tank ?? []) add(k); if (!water) { const m = (o: number, c: number) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide }); water = new THREE.Group(); const a = new THREE.Mesh(new THREE.PlaneGeometry(1.74, .54), m(.34, 0x2f9ad0)), b = new THREE.Mesh(new THREE.PlaneGeometry(1.74, .54), m(.1, 0x9fe4ff)), c = new THREE.Mesh(new THREE.PlaneGeometry(.38, 1.74), m(.3, 0xaeeaff)); a.position.set(O.x - .19, 1.04, O.z); b.position.set(O.x + .185, 1.04, O.z); a.rotation.y = b.rotation.y = Math.PI / 2; c.rotation.x = -Math.PI / 2; c.position.set(O.x, 1.3, O.z); water.add(a, b, c); } root.add(water); };
  w.onEnter(id => { if (id === 'house') void build(); }); if (w.area === 'house') void build();
  const pellet = new THREE.SphereGeometry(.0045, 7, 5), pm = new THREE.MeshLambertMaterial({ color: 0xd89a4a, emissive: 0x4a2a10 }), d = V(0, 0, 0);
  w.tick('house', dt => step(dt));
  function step(dt: number) {
    if (!fish.length && !food.length) return; feedT -= dt;
    for (const f of food) { f.t += dt; if (f.m.position.y > O.y0 - .02) f.m.position.y -= dt * (f.t < .35 ? .5 : .035); f.m.position.x += Math.sin(f.t * 3 + f.m.position.z * 40) * dt * .006; }
    for (const f of fish) { f.t += dt; const eat = food.length ? food.reduce((a, b) => a.m.position.distanceToSquared(f.g.position) < b.m.position.distanceToSquared(f.g.position) ? a : b) : null; if (eat) { f.to.copy(eat.m.position); if (eat.m.position.distanceTo(f.g.position) < .035) { eat.m.removeFromParent(); food.splice(food.indexOf(eat), 1); f.to = spot(); if (R() < .4) synthTone(900 + R() * 500, .04, 'sine', .018); } } else if (f.g.position.distanceTo(f.to) < .06 || R() < dt * .12) spot(f.to);
      const p = f.g.position, burst = eat ? 4.2 : 1 + Math.max(0, Math.sin(f.t * .7)) * .9; d.copy(f.to).sub(p); d.y *= .7; if (d.lengthSq() > 1e-6) d.normalize().multiplyScalar(f.sp * burst);
      for (const q of fish) { if (q === f) continue; const a = p.x - q.g.position.x, b = p.y - q.g.position.y, c = p.z - q.g.position.z, l = a * a + b * b + c * c; if (l < .0064 && l > 1e-8) { const k = (.08 - Math.sqrt(l)) * 1.1 / Math.sqrt(l); d.x += a * k; d.y += b * k; d.z += c * k; } }
      f.v.lerp(d, 1 - Math.exp(-dt * (eat ? 5 : 1.6))); p.addScaledVector(f.v, dt); const yTop = O.y1 + (p.y > O.y1 ? .3 : 0); p.x = Math.max(O.x - O.hx, Math.min(O.x + O.hx, p.x)); p.z = Math.max(O.z - O.hz, Math.min(O.z + O.hz, p.z)); p.y = Math.max(O.y0 - .01, Math.min(yTop, p.y));
      const sp = Math.hypot(f.v.x, f.v.z), want = Math.atan2(-f.v.z, f.v.x); if (sp > .008) f.yaw += Math.atan2(Math.sin(want - f.yaw), Math.cos(want - f.yaw)) * Math.min(1, dt * 5); f.g.rotation.set(0, f.yaw + Math.sin(f.t * (5 + sp * 60)) * .13, Math.max(-.5, Math.min(.5, f.v.y / Math.max(.03, sp) * .5)), 'YXZ'); }
  }
  const put = () => { const b = (o.bag ??= {}), T = (o.tank ??= []), n = Math.min(b.fish ?? 0, MAX - T.length); if (n <= 0) return; const kinds = (o.fishK ??= []); w.reach(); for (let i = 0; i < n; i++) { const k = kinds.shift() ?? Math.floor(R() * 5); T.push(k); w.later(.35 + i * .16, () => { if (!root || w.area !== 'house') return; add(k, V(O.x, 1.42, O.z + (R() - .5) * .5)); synthNoise(.16, .05, 1300, 1.2); synthTone(620 + R() * 260, .09, 'sine', .04, 320); }); } b.fish -= n; if (!b.fish) delete b.fish; saveOutdoor(); void import('./bag').then(async m => { await m.bagReady; m.drawShelf(w); }); /* 架子上摆着的要是也放进来了，就从架子上拿走 */ w.card(TANK.put(n, T.length) + (b.fish ? TANK.full : '')); };
  const feed = () => { if (food.length) return; feedT = 6; w.reach(); synthNoise(.1, .03, 5200, 2); for (let i = 0; i < Math.min(26, 6 + fish.length * 2); i++) { const m = new THREE.Mesh(pellet, pm); m.position.set(O.x + (R() - .5) * .18, 1.4 + R() * .08, O.z + (R() - .5) * .8); root!.add(m); food.push({ m, t: -R() * .3 }); } w.later(.7, () => w.card(TANK.feed[Math.min(said++, 99) % TANK.feed.length])); w.later(26, () => { for (const f of food) f.m.removeFromParent(); food = []; }); };
  const watch = () => { const at = w.me.clone(), h = w.player.heading, y = w.player.yaw; let t = 0; w.dousha.object.visible = false; w.ui.pill('F 喂食', 120, 3600); w.setModal({ hud: false, solo: true, music: undefined, update: dt => { t += dt; w.camTo(V(8.62, 1.16 + Math.sin(t * .23) * .05, O.z + Math.sin(t * .11) * .42), V(7.5, 1.03, O.z + Math.sin(t * .11) * .26), 36, 2.4); }, press: () => { if (t > .5) w.endModal(); }, esc: () => w.endModal(), key: (c, dn) => { if (dn && c === 'KeyF') { feed(); return true; } return false; }, end: () => { w.dousha.object.visible = true; w.camFree(); w.player.place(at, h, y); } }); };
  w.inter('house', 'fishtank', 1.1, 'fish', () => { w.face(V(O.x, 1, O.z)); const n = o.bag?.fish ?? 0, T = o.tank?.length ?? 0; if (!T && !n) { w.reach(); w.card(TANK.empty); return; }
    w.cover(close => { const rows: Row[] = [], go = (f: () => void) => () => { close(); f(); }; if (n && T < MAX) rows.push({ g: 'fish', label: `放鱼 ×${Math.min(n, MAX - T)}`, c: C.LEMON, act: go(put) }); if (T) rows.push({ g: 'hand', label: '喂食', c: C.MINT, act: go(feed) }, { g: 'eye', label: '凑近看', c: '#8ad8ff', act: go(watch) }); openMenu(w.host, rows, close, null); }); });
  if (import.meta.env.DEV) (window as any).__tank = { get fish() { return fish; }, get food() { return food; }, put, feed, watch };
}
