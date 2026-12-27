// 拍照：停在取景画面，按几次拍几张；刚拍的那张缩在左下角，点开能看，想走的时候自己退出
import * as THREE from 'three';
import { V, type World } from './main';
import { C, el, isTouch } from './ui';
import { SHOOT as T } from './texts';
import { outdoor, saveOutdoor } from '../outdoor/state';
import type { Clip } from '../cast';
import { mood } from './actors';
import { synthNoise, synthTone } from '../../../core/audio';

const CSS = `.cm-on .iw-card{bottom:132px}.cm{position:absolute;inset:0;z-index:24;pointer-events:none;font-family:'Klee One',system-ui;transition:opacity .15s}
.cm>i{position:absolute;width:46px;height:46px;border:0 solid #fffaf0;filter:drop-shadow(0 0 3px rgba(0,0,0,.5))}
.cm b{font-weight:900}.cm button{pointer-events:auto;border:0;cursor:pointer;font:900 17px 'Klee One',system-ui;color:${C.INK};background:#fffaf0;padding:9px 18px;transform:skewX(-9deg);box-shadow:5px 5px 0 rgba(0,0,0,.4);touch-action:manipulation}
.cm button:hover{filter:brightness(1.06);translate:0 -2px}
.cm-go{position:absolute;left:50%;bottom:34px;margin-left:-36px;width:72px;height:72px;border-radius:50%;padding:0!important;transform:none!important;border:5px solid ${C.INK}!important;outline:5px solid #fffaf0;background:${C.CORAL}!important;box-shadow:0 8px 18px rgba(0,0,0,.35)!important;color:#fffaf0!important;font-size:24px!important}
.cm-r{position:absolute;right:26px;bottom:34px;display:flex;flex-direction:column;gap:12px;align-items:flex-end}
.cm-l{position:absolute;left:30px;bottom:30px;width:min(19vw,210px);background:#fffdf8;padding:8px 8px 26px;transform:rotate(-4deg);box-shadow:0 10px 26px rgba(0,0,0,.45);cursor:pointer;pointer-events:auto;transform-origin:0 100%;animation:cmIn .85s cubic-bezier(.2,.9,.25,1)}
.cm-l img{display:block;width:100%}.cm-l b{position:absolute;right:10px;bottom:4px;font-size:14px;color:${C.INK}}
@keyframes cmIn{0%,45%{transform:translate(calc(50vw - 50% - 30px),calc(-50vh + 50%)) rotate(-2deg) scale(2.3)}100%{transform:rotate(-4deg)}}
.cm-t{position:absolute;left:50%;top:20px;transform:translateX(-50%) skewX(-9deg);padding:7px 20px;background:${C.INK};color:#fffaf0;font-weight:900;font-size:17px;white-space:nowrap}
.cv{position:absolute;inset:0;z-index:46;display:grid;place-items:center;background:rgba(20,14,30,.62);pointer-events:auto;font-family:'Klee One',system-ui}
.cv figure{margin:0;background:#fffdf8;padding:14px 14px 58px;transform:rotate(-1.6deg);box-shadow:0 18px 50px rgba(0,0,0,.5);animation:pop .25s;position:relative}.cv figure img{display:block;max-width:min(70vw,860px);max-height:62vh}.cv figure b{position:absolute;right:18px;bottom:16px;color:${C.INK};font-size:18px}
.cv button{border:0;cursor:pointer;font:900 19px 'Klee One',system-ui;color:${C.INK};background:#fffaf0;padding:11px 24px;transform:skewX(-9deg);box-shadow:6px 6px 0 rgba(0,0,0,.4)}.cv button:hover{filter:brightness(1.06)}
.cv nav{position:absolute;left:0;right:0;bottom:4.5vh;display:flex;gap:18px;justify-content:center}`;
let styled = false; const css = () => { if (styled) return; styled = true; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); };
const click = () => { synthNoise(.05, .09, 5200, 1.4); synthNoise(.06, .07, 3600, 1.2, .07); };
export const MAX_PHOTO = 12;
export function keep(url: string) { const o = outdoor(); o.photos.push(url); while (o.photos.length > MAX_PHOTO) o.photos.shift(); saveOutdoor(); }

/** 一张大照片 + 下面几个按钮。返回按了第几个；Esc 等于最后一个 */
export function review(w: World, url: string, labels: string[], colors: string[] = []) {
  css(); return new Promise<number>(done => w.cover(close => {
    const d = el('cv iw-modal', `<figure><img src="${url}"></figure><nav></nav>`), nav = d.lastElementChild!; let live = false; setTimeout(() => { live = true; }, 300); const end = (i: number) => { if (!live) return; live = false; removeEventListener('keydown', k, true); d.remove(); close(); done(i); };
    labels.forEach((s, i) => { const b = el('', `<b style="display:inline-block;margin-right:10px;padding:0 8px;background:${C.INK};color:#fffaf0">${i === labels.length - 1 ? 'E' : ['Q', 'R', 'F'][i]}</b>${s}`, 'button', `background:${colors[i] ?? (i === labels.length - 1 ? C.LEMON : '#fffaf0')}`); b.onclick = () => end(i); nav.appendChild(b); });
    const k = (e: KeyboardEvent) => { const i = /^(KeyE|Space|Enter|Escape)$/.test(e.code) ? labels.length - 1 : ['KeyQ', 'KeyR', 'KeyF'].indexOf(e.code); if (i < 0 || i >= labels.length) return; e.stopPropagation(); e.preventDefault(); if (!e.repeat) end(i); }; addEventListener('keydown', k, true); w.host.appendChild(d);
  }));
}
/** 翻相册：左右翻页，随时能关 */
export function album(w: World, L: string[], at = L.length - 1) {
  css(); return new Promise<void>(done => { if (!L.length) return done(); w.cover(close => {
    let i = at; const d = el('cv iw-modal', `<figure><img><b></b></figure><nav></nav>`), f = d.firstElementChild as HTMLElement, im = f.querySelector('img')!, no = f.querySelector('b')!, nav = d.lastElementChild!; const show = () => { im.src = L[i]; no.textContent = `${i + 1} / ${L.length}`; f.style.animation = 'none'; void f.offsetWidth; f.style.animation = ''; f.style.transform = `rotate(${i % 2 ? 1.4 : -1.6}deg)`; }; const go = (n: number) => { i = (i + n + L.length) % L.length; synthNoise(.07, .05, 2200, 1); show(); };
    const end = () => { removeEventListener('keydown', k, true); d.remove(); close(); done(); }; const add = (s: string, f: () => void, c = '#fffaf0') => { const b = el('', s, 'button', `background:${c}`); b.onclick = f; nav.appendChild(b); }; if (L.length > 1) add('◀', () => go(-1)); add(T.close, end, C.LEMON); if (L.length > 1) add('▶', () => go(1));
    const k = (e: KeyboardEvent) => { const c = e.code; if (/^(ArrowLeft|KeyA)$/.test(c)) go(-1); else if (/^(ArrowRight|KeyD)$/.test(c)) go(1); else if (/^(KeyE|Space|Enter|Escape)$/.test(c)) { if (!e.repeat) end(); } else return; e.stopImmediatePropagation(); e.preventDefault(); }; addEventListener('keydown', k, true); show(); w.host.appendChild(d);
  }); });
}

const POSE: [string, Clip, boolean][] = [['背影', 'Idle_Loop', false], ['站好', 'Idle_Loop', true], ['剪刀手', 'Pose_Peace' as Clip, true], ['双剪刀', 'Pose_Peace2' as Clip, true], ['熊猫爪', 'Pose_Paws' as Clip, true], ['捧脸', 'Pose_Cheek' as Clip, true], ['比心', 'Pose_Heart' as Clip, true], ['蹲下', 'Crouch_Idle_Loop', true]];
export interface Shoot {
  /** 固定机位：看着哪里（能小幅转动、拉近）。不给就是围着豆沙转 */ at?: { pos: THREE.Vector3; look: THREE.Vector3; fov: number };
  pose?: number; /** 每按一次快门叫一次，返回要说的话 */ shot?(n: number): string | void; end?(): void; update?(dt: number): void;
}
export function openCamera(w: World, S: Shoot = {}) {
  css(); const home = w.me.clone(), ry0 = w.player.heading, d = w.dousha; let yaw = S.pose ? ry0 : w.player.yaw, pitch = .1, dist = 2.5, fov = S.at?.fov ?? 46, wide = false, ps = S.pose ?? 1, n = 0, cool = .5, last = ''; const mine: string[] = [];
  const at = S.at, base = at ? { y: Math.atan2(at.look.x - at.pos.x, at.look.z - at.pos.z), p: Math.atan2(at.look.y - at.pos.y, Math.hypot(at.look.x - at.pos.x, at.look.z - at.pos.z)) } : null; let py = 0, pp = 0;
  const c = (s: string) => `<i style="${s}"></i>`, root = el('cm iw-own', c('left:7%;top:9%;border-width:4px 0 0 4px') + c('right:7%;top:9%;border-width:4px 4px 0 0') + c('left:7%;bottom:9%;border-width:0 0 4px 4px') + c('right:7%;bottom:9%;border-width:0 4px 4px 0') + `<div class="cm-t">${isTouch() ? T.tipTouch : at ? T.tipFix : T.tip}</div>`); w.host.appendChild(root);
  const go = el('cm-go', 'E', 'button'), right = el('cm-r'); go.setAttribute('aria-label', T.name); root.append(go, right); const btn = (s: string, f: () => void, bg = '#fffaf0') => { const b = el('', s, 'button', `background:${bg}`); b.onclick = e => { e.stopPropagation(); b.blur(); f(); }; right.appendChild(b); return b; }; go.onclick = () => { go.blur(); shoot(); };
  const mark = (k: string) => `<b style="display:inline-block;margin-right:9px;padding:0 7px;background:${C.INK};color:#fffaf0">${k}</b>`; const posing = !at || S.pose != null && !at; const pb = posing ? btn('', () => setPose(ps + 1)) : null, vb = !at ? btn('', () => flip()) : null; btn(mark('Esc') + T.quit, () => w.endModal(), C.LEMON);
  const wasOver = w.player.over; const setPose = (i: number) => { ps = (i + POSE.length) % POSE.length; const [nm, clip] = POSE[ps]; if (pb) pb.innerHTML = mark('Q') + nm; d.current = '' as Clip; d.play(clip, { fade: .2 }); mood(w, 'dousha', ps > 1 ? 'happy' : 'idle'); synthTone(880, .04, 'square', .03); }; const flip = () => { wide = !wide; if (vb) vb.innerHTML = mark('R') + (wide ? T.scene : T.me); pitch = wide ? 0 : .1; fov = 46; cut = 2; }; let cut = 1;
  const shoot = () => { if (cool > 0) return; cool = .55; click(); root.style.opacity = '0'; const url = w.photo(640, 360); root.style.opacity = '1'; w.flash(); keep(url); mine.push(url); last = url; n++; const s = S.shot?.(n); if (s) w.card(s); root.querySelector('.cm-l')?.remove(); const l = el('cm-l', `<img src="${url}"><b>${n}</b>`); l.title = T.look; l.onclick = e => { e.stopPropagation(); void album(w, mine); }; root.appendChild(l); };
  let drag: { x: number; y: number } | null = null; const dn = (e: PointerEvent) => { if ((e.target as Element).closest('button,.cm-l,.cv')) return; drag = { x: e.clientX, y: e.clientY }; }, mv = (e: PointerEvent) => { if (!drag) return; turn((e.clientX - drag.x) * .0052, (e.clientY - drag.y) * .004); drag = { x: e.clientX, y: e.clientY }; }, up = () => { drag = null; }, wh = (e: WheelEvent) => zoom(e.deltaY);
  const zoom = (k: number) => { if (at || wide) fov = THREE.MathUtils.clamp(fov + k * .02, 18, at ? at.fov + 10 : 64); else dist = THREE.MathUtils.clamp(dist + k * .0022, 1.05, 5.5); }; const turn = (x: number, y: number) => { if (at) { const q = fov / 46; py = THREE.MathUtils.clamp(py + x * .5 * q, -.5, .5); pp = THREE.MathUtils.clamp(pp + y * .5 * q, -.3, .3); } else { yaw -= x; pitch = THREE.MathUtils.clamp(pitch + y, wide ? -1.2 : -.32, 1.15); } };
  w.host.addEventListener('pointerdown', dn); addEventListener('pointermove', mv); addEventListener('pointerup', up); w.host.addEventListener('wheel', wh, { passive: true });
  const pos = V(0, 0, 0), look = V(0, 0, 0), ray = new THREE.Ray();
  w.host.classList.add('cm-on'); w.setModal({ hud: false, keys: false, get solo() { return wide; }, music: undefined, press: shoot, esc: () => w.endModal(),
    key: (k, down) => { if (/^(Key[WASD]|Arrow(Up|Down|Left|Right))$/.test(k)) { down ? w.keys.add(k) : w.keys.delete(k); return true; } if (!down) return false; if (k === 'KeyQ' && pb) { setPose(ps + 1); return true; } if (k === 'KeyR' && vb) { flip(); return true; } if (k === 'KeyX' || k === 'KeyP') { w.endModal(); return true; } return false; },
    update: dt => {
      cool -= dt; S.update?.(dt); const K = w.keys, sx = (K.has('KeyD') || K.has('ArrowRight') ? 1 : 0) - (K.has('KeyA') || K.has('ArrowLeft') ? 1 : 0), sy = (K.has('KeyW') || K.has('ArrowUp') ? 1 : 0) - (K.has('KeyS') || K.has('ArrowDown') ? 1 : 0); if (sx || sy) turn(-sx * dt * 1.5, sy * dt * .9);
      if (at && base) { const y = base.y + py, p = base.p + pp; pos.copy(at.pos); look.set(pos.x + Math.sin(y) * Math.cos(p) * 4, pos.y + Math.sin(p) * 4, pos.z + Math.cos(y) * Math.cos(p) * 4); }
      else if (wide) { pos.set(home.x, home.y + 1.38, home.z); look.set(pos.x - Math.sin(yaw) * Math.cos(pitch) * 4, pos.y + Math.sin(-pitch) * 4, pos.z - Math.cos(yaw) * Math.cos(pitch) * 4); }
      else { const h = ps === 7 ? .66 : 1.02; look.set(home.x, home.y + h, home.z); const D = V(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)); ray.set(look, D); const hit = w.A!.bvh?.raycastFirst(ray, THREE.DoubleSide); const r = Math.max(.55, Math.min(dist, (hit?.distance ?? 99) - .22)); pos.copy(look).addScaledVector(D, r); const g = w.player.surface(pos.x, pos.z, pos.y + .5); if (g > -50 && pos.y < g + .12 && g < look.y) pos.y = g + .12; const [, , face] = POSE[ps]; const ry = face ? yaw : yaw + Math.PI; const o = d.object; o.rotation.y += Math.atan2(Math.sin(ry - o.rotation.y), Math.cos(ry - o.rotation.y)) * Math.min(1, dt * 9); w.player.heading = o.rotation.y; }
      w.camTo(pos.clone(), look.clone(), at ? fov : wide ? fov : 42, 14, cut > 0); if (cut > 0) cut--;
    },
    end: () => { root.remove(); w.host.classList.remove('cm-on'); w.host.removeEventListener('pointerdown', dn); removeEventListener('pointermove', mv); removeEventListener('pointerup', up); w.host.removeEventListener('wheel', wh); if (wasOver) w.player.over = wasOver; else w.camFree(); if (!at) { d.current = '' as Clip; d.play('Idle_Loop', { fade: .25 }); mood(w, 'dousha', 'idle'); w.player.place(home, w.player.heading, w.player.yaw); } S.end?.(); void last; } });
  if (!at) setPose(ps); if (vb) vb.innerHTML = mark('R') + T.me; if (import.meta.env.DEV) (window as any).__cam = { shoot, turn, zoom, flip, setPose, get n() { return n; } };
}
