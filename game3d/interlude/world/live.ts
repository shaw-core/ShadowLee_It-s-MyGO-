// Livehouse 的随机演出：每次来的动物乐队和歌都不一样，灯、大屏、荧光棒跟着这首歌的拍子走；可以在台下看，也可以上台顶替一位乐手。
import * as THREE from 'three';
import { V, D2R, pick, type World } from './main';
import { SongPlayer, songs, lv, audioCtx, type Song } from '../arcade/songs';
import { U, lightVersion, layerK } from '../gfx/env';
import type { Kind } from './instruments';

export type Slot = Kind | 'vocal';
interface Mem { slot: Slot; g: THREE.Object3D; at: THREE.Vector3; ry: number; ph: number }
const AT: Record<Slot, [number, number, number, number]> = { vocal: [-.6, 0, -5.72, 180], guitar: [1.75, 0, -5.05, 188], bass: [-3.35, 0, -5.05, 172], drums: [-.6, .28 + .46, -.98, 180], piano: [-7.24, .5, -4.16, 68], synth: [3.7, 0, -3.92, 0] };
export interface LiveCtl { on(): boolean; beat(): number | null; song(): Song | null; take(s: Slot): void; back(s: Slot): void; hush(v: boolean): void; screen(m: THREE.Object3D | null): void; tick(dt: number): void; enter(): void; leave(): void }

export function setupLive(w: World): LiveCtl {
  let sp: SongPlayer | null = null, mem: Mem[] = [], wait = 1.5, last = '', taken = new Set<Slot>(), quiet = false, gen = 0, k0 = .25, cv: HTMLCanvasElement | null = null, tex: THREE.CanvasTexture | null = null, drawT = 0, old: THREE.Material | null = null, energy = 0;
  const inHall = () => w.me.z < -.2;
  function hide() { for (let i = 0; i < 12; i++) { const b = w.dyn('band' + i) ?? null; if (b) b.visible = false; } mem = []; for (const n of ['guitar', 'bass']) { const g = w.dyn(n); if (g) { const u = g.userData; g.position.set(u.at[0], u.at[1], u.at[2]); g.rotation.set(0, u.ry * D2R, 0); g.visible = true; } } for (const i of [0, 1]) { const s = w.dyn('stick' + i); if (s) s.visible = false; } }
  function cast() { hide(); const stand = [0, 1, 2, 3, 4, 5].sort(() => Math.random() - .5), sit = [6, 7, 8, 9].sort(() => Math.random() - .5); const slots: Slot[] = ['vocal', 'drums', ...(['guitar', 'bass', 'piano', 'synth'] as Slot[]).sort(() => Math.random() - .5).slice(0, 2 + Math.floor(Math.random() * 3))]; for (const s of slots) { const id = s === 'drums' || s === 'piano' ? sit.pop() : stand.pop(); const g = id === undefined ? null : w.dyn('band' + id); if (!g) continue; const a = AT[s]; g.visible = true; g.position.set(a[0], a[1], a[2]); g.rotation.set(0, a[3] * D2R, 0); w.npcs.held.add(g.name); mem.push({ slot: s, g, at: V(a[0], a[1], a[2]), ry: a[3] * D2R, ph: Math.random() * 6 }); } }
  async function start() { const my = ++gen, list = songs().filter(s => s.id !== last && s.id !== 'uaua_kanashibari'); const s = pick(list); last = s.id; cast(); const p = new SongPlayer(s); sp = p; try { await p.load(); } catch { if (sp === p) { p.stop(0); sp = null; wait = 20; } return; } if (my !== gen || w.area !== 'backstage') { p.stop(0); if (sp === p) sp = null; return; } p.level(0, .01); p.play(0, .4); if (quiet) p.pause(); }
  function stop() { gen++; sp?.stop(.6); sp = null; w.stage.fx.beatOwn = true; }
  function canvas() { const m = w.dyn('screen'); let mesh: THREE.Mesh | null = null; m?.traverse(o => { if ((o as THREE.Mesh).isMesh) mesh = o as THREE.Mesh; }); if (!mesh) return; const q = mesh as THREE.Mesh; if (!cv) { cv = document.createElement('canvas'); cv.width = 640; cv.height = 360; } tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.flipY = false; old = q.material as THREE.Material; q.material = new THREE.MeshBasicMaterial({ map: tex }); q.onBeforeRender = () => {}; q.geometry.computeBoundingBox(); const b = q.geometry.boundingBox!, p = q.geometry.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) - b.min.x) / (b.max.x - b.min.x); uv[i * 2 + 1] = 1 - (p.getY(i) - b.min.y) / (b.max.y - b.min.y); } q.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); (q.material as THREE.MeshBasicMaterial).color.setScalar(.85); }
  /** 大屏幕上的画面：歌的颜色、跳动的柱子、一颗跟着拍子转的星 */
  function paint(b: number) {
    if (!cv || !tex) return; const g = cv.getContext('2d')!, s = sp?.song, A = s?.col ?? '#3a2a6a', B = s?.sub ?? '#8a7aff', c = sp?.chart, st = Math.floor(b * 4), f = b - Math.floor(b), hit = Math.pow(1 - f, 3); const l = g.createLinearGradient(0, 0, 640, 360); l.addColorStop(0, A); l.addColorStop(1, '#1c1530'); g.fillStyle = l; g.fillRect(0, 0, 640, 360);
    g.save(); g.translate(320, 180); g.rotate(-.16); const bar = Math.floor(b / 4); g.fillStyle = B; g.globalAlpha = .22; for (let i = -6; i < 7; i++) g.fillRect(-460 + ((i * 96 + b * 24) % 1248), -300, 40, 600); g.globalAlpha = 1; const kind = ((bar >> 1) % 3 + 3) % 3;
    if (c) for (let i = 0; i < 24; i++) { const q = st - Math.abs(i - 12), v = (lv(kind ? c.mi : c.hi, q) * .5 + lv(c.lo, q) * .5) / 9 * (q === st ? 1 : .8); g.fillStyle = i % 2 ? '#fffaf0' : B; const h = 18 + v * 150; if (kind === 1) { g.save(); g.rotate(i / 24 * 6.283 + b * .06); g.fillRect(64, -7, h * .7, 14); g.restore(); } else g.fillRect(-300 + i * 25, 120 - h, 18, h); }
    const R = 46 + hit * 22; g.rotate(b * .1); g.fillStyle = '#fffaf0'; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? R * .5 : R, a = i / 10 * 6.283; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); g.restore(); if (!sp?.playing) { g.fillStyle = 'rgba(20,14,34,.55)'; g.fillRect(0, 0, 640, 360); } tex.needsUpdate = true;
  }
  const hold = (n: string, m: Mem, side: number, wob: number) => { const g = w.dyn(n); if (!g) return; const e = new THREE.Euler(-.12, m.g.rotation.y, side * 1.08 + wob, 'YXZ'); g.rotation.copy(e); const f = V(Math.sin(m.g.rotation.y), 0, Math.cos(m.g.rotation.y)), r = V(f.z, 0, -f.x); g.position.copy(m.g.position).addScaledVector(f, .27).addScaledVector(r, side * .3).add(V(0, .3, 0)); };
  function tick(dt: number) {
    const F = w.stage.fx, want = sp?.playing ? 1 : .22; k0 += (want - k0) * Math.min(1, dt * 1.6); F.stageOn.value = k0; if (!sp && !quiet && (wait -= dt) <= 0) void start(); if (sp?.ended) { stop(); wait = 14; w.stage.fx.beatOwn = true; } drawT -= dt; const on = !!sp?.playing && !!sp.chart; const b = on ? sp!.beat : w.t * .8; const st = Math.floor(b * 4), c = sp?.chart; if (on) { sp!.level(inHall() ? .95 : .3, .5, inHall() ? 20000 : 700); F.beatOwn = false; F.beatPh.value = b * Math.PI; energy += ((c ? (lv(c.lo, st) + lv(c.mi, st) + lv(c.hi, st)) / 27 : 0) - energy) * Math.min(1, dt * 5); }
    const f = b - Math.floor(b), hit = on ? Math.pow(1 - f, 2.5) : 0; for (const m of mem) { if (taken.has(m.slot)) continue; const bob = on ? Math.abs(Math.sin(b * Math.PI)) * .045 : 0; m.g.position.set(m.at.x, m.at.y + (m.slot === 'drums' || m.slot === 'piano' ? bob * .35 : bob), m.at.z); m.g.rotation.set(on ? Math.sin(b * Math.PI * 2) * .05 : 0, m.ry + (on ? Math.sin(b * Math.PI / 2 + m.ph) * (m.slot === 'vocal' ? .35 : .12) : 0), on ? Math.sin(b * Math.PI + m.ph) * .07 : 0); if (m.slot === 'guitar') hold('guitar', m, -1, Math.sin(b * Math.PI) * .05); if (m.slot === 'bass') hold('bass', m, -1, Math.sin(b * Math.PI + 1) * .04); w.player.pushers.push({ x: m.at.x, y: 0, z: m.at.z, r: .3 }); }
    if (on && c && mem.some(m => m.slot === 'drums') && !taken.has('drums')) for (const i of [0, 1]) { const s = w.dyn('stick' + i); if (!s) continue; s.visible = true; const q = (b * (i ? 1 : 2)) % 1, up = Math.sin(Math.min(1, q * 1.3) * Math.PI); s.position.set(i ? -.36 : -.86, 1.03 + up * .1, -1.1); s.rotation.set(-.25 + up * .7, i ? -.2 : .25, 0); }
    for (let i = 0; i < 3; i++) { const q = w.dyn('cym' + i); if (q) { const v = on && c ? lv(c.hi, st) / 9 : 0; q.rotation.x = Math.sin(w.t * 21 + i) * .07 * v * hit; q.rotation.z = Math.cos(w.t * 18 + i) * .06 * v * hit; } }
    for (let i = 0; i < 6; i++) { const q = w.dyn('beam' + i); if (q) { const ph = Math.floor(b / 8) % 3; q.rotation.z = on ? Math.sin(b * Math.PI / (ph === 1 ? 2 : 4) + i * (ph === 2 ? 1.05 : .5)) * (.3 + energy * .35) : Math.sin(w.t * .3 + i) * .12; q.rotation.x = -.25 + (on ? Math.cos(b * Math.PI / 4 + i * .7) * .25 : 0); q.visible = !on || ph !== 0 || (Math.floor(b * 2) + i) % 3 !== 2; } }
    const L = on ? .72 + hit * .38 + energy * .2 : .85; if (Math.abs(layerK.lamp - L * lamp0) > .02) { layerK.lamp = L * lamp0; U.uLampK.value = L * lamp0; lightVersion.v++; } if (!swapped && drawT <= 0) { drawT = 1 / 24; paint(b); }
  }
  let lamp0 = 1, swapped = false;
  return {
    on: () => !!sp?.playing, beat: () => sp?.playing ? sp.beat : null, song: () => sp?.song ?? null,
    take: s => { taken.add(s); const m = mem.find(q => q.slot === s); if (m) { m.g.position.set(m.at.x + (s === 'piano' ? 1.4 : s === 'synth' ? 1.5 : s === 'drums' ? 2.0 : (m.at.x > 0 ? 1.3 : -1.3)), 0, s === 'drums' ? -3.0 : m.at.z - .3); m.g.rotation.set(0, Math.PI, 0); } },
    back: s => { taken.delete(s); if (!mem.some(m => m.slot === s)) for (const n of ['guitar', 'bass']) if (n === s) { const g = w.dyn(n); if (g) { const u = g.userData; g.position.set(u.at[0], u.at[1], u.at[2]); g.rotation.set(0, u.ry * D2R, 0); } } },
    hush: v => { quiet = v; if (v) sp?.pause(); else sp?.resume(.2); }, screen: m => { swapped = !!m; }, tick,
    enter: () => { taken = new Set(); wait = 1.2; lamp0 = layerK.lamp || 1; canvas(); hide(); for (let i = 0; i < 10; i++) w.npcs.held.add('band' + i); void audioCtx; void old; },
    leave: () => { stop(); hideSafe(); w.stage.fx.beatOwn = true; w.stage.fx.stageOn.value = .25; },
  };
  function hideSafe() { mem = []; taken.clear(); }
}
