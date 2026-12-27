// 大头贴机：钻进机器里拍。挑背景、挑姿势，拍四张，再自己盖贴纸、画两笔，最后吐出一张四格照。
import * as THREE from 'three';
import type { World } from './main';
import { C, el, isTouch } from './ui';
import { GOOD_PURI as T } from './texts';
import { actorOf, mood, type Mood } from './actors';
import { studioLight } from '../gfx/toon';
import type { Actor, Clip } from '../cast';
import type { Who } from '../people';
import { outdoor, saveOutdoor } from '../outdoor/state';
import { synthNoise, synthTone } from '../../../core/audio';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), AR = 1.25, SW = 320, SH = SW / AR;
/** 姿势：名字、豆沙的动作、旁边那位的动作、表情 */
const POSES: { n: string; a: Clip; b: Clip; m: Mood }[] = [
  { n: '剪刀手', a: 'Pose_Peace', b: 'Pose_Peace', m: 'happy' }, { n: '双剪刀', a: 'Pose_Peace2', b: 'Pose_Peace2', m: 'idle' }, { n: '熊猫爪', a: 'Pose_Paws', b: 'Pose_Paws', m: 'happy' },
  { n: '捧脸', a: 'Pose_Cheek', b: 'Pose_Cheek', m: 'idle' }, { n: '比心', a: 'Pose_Heart', b: 'Pose_Heart', m: 'happy' }, { n: '指镜头', a: 'Pose_Point', b: 'Idle_FoldArms_Loop', m: 'wow' },
];
// ---------------- 贴纸：都是画出来的，原点在中心，半径约 1
type X2 = CanvasRenderingContext2D; const circ = (x: X2, a: number, b: number, r: number, c: string) => { x.fillStyle = c; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); };
const starP = (x: X2, n: number, r: number, q: number) => { x.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI - Math.PI / 2, d = i % 2 ? q : r; x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d); } x.closePath(); };
const heartP = (x: X2) => { x.beginPath(); x.moveTo(0, .85); x.bezierCurveTo(-1.3, 0, -.95, -.95, -.35, -.8); x.quadraticCurveTo(-.08, -.72, 0, -.42); x.quadraticCurveTo(.08, -.72, .35, -.8); x.bezierCurveTo(.95, -.95, 1.3, 0, 0, .85); x.closePath(); };
const STICK: ((x: X2) => void)[] = [
  x => { circ(x, -.62, -.6, .33, '#2a2430'); circ(x, .62, -.6, .33, '#2a2430'); x.fillStyle = '#fffaf2'; x.beginPath(); x.ellipse(0, .05, .92, .8, 0, 0, 7); x.fill(); for (const s of [-1, 1]) { x.fillStyle = '#2a2430'; x.beginPath(); x.ellipse(s * .38, 0, .2, .27, s * .5, 0, 7); x.fill(); circ(x, s * .36, -.04, .075, '#fff'); x.fillStyle = 'rgba(255,130,150,.6)'; x.beginPath(); x.ellipse(s * .62, .32, .16, .09, 0, 0, 7); x.fill(); } circ(x, 0, .22, .08, '#2a2430'); x.strokeStyle = '#2a2430'; x.lineWidth = .06; x.beginPath(); x.arc(-.1, .3, .1, 0, 3); x.stroke(); x.beginPath(); x.arc(.1, .3, .1, 0, 3); x.stroke(); },
  x => { heartP(x); x.fillStyle = '#ff5a86'; x.fill(); x.fillStyle = 'rgba(255,255,255,.75)'; x.beginPath(); x.ellipse(-.48, -.38, .2, .11, -.7, 0, 7); x.fill(); },
  x => { starP(x, 5, 1, .5); x.fillStyle = '#ffd21f'; x.fill(); x.fillStyle = 'rgba(255,255,255,.7)'; x.beginPath(); x.ellipse(-.22, -.3, .16, .09, -.8, 0, 7); x.fill(); },
  x => { circ(x, 0, .08, .82, '#ff9a2a'); x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.ellipse(-.35, -.28, .22, .12, -.7, 0, 7); x.fill(); x.fillStyle = '#4aa04a'; x.beginPath(); x.ellipse(.22, -.82, .34, .16, -.4, 0, 7); x.fill(); circ(x, 0, -.72, .09, '#5a7a3a'); },
  x => { x.fillStyle = '#ff7ab0'; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(s * .55, -.8, s * 1.0, -.5); x.quadraticCurveTo(s * 1.08, .2, s * .92, .52); x.quadraticCurveTo(s * .5, .62, 0, 0); x.fill(); } circ(x, 0, 0, .25, '#ff4f8a'); },
  x => { x.fillStyle = '#fff'; starP(x, 4, 1, .26); x.fill(); },
  x => { x.fillStyle = '#ffcf3a'; x.beginPath(); x.moveTo(-.85, .55); x.lineTo(-.95, -.4); x.lineTo(-.42, .02); x.lineTo(0, -.72); x.lineTo(.42, .02); x.lineTo(.95, -.4); x.lineTo(.85, .55); x.closePath(); x.fill(); circ(x, 0, -.72, .13, '#ff5a7a'); circ(x, -.95, -.42, .1, '#4ab8ff'); circ(x, .95, -.42, .1, '#4ab8ff'); circ(x, 0, .28, .12, '#ff5a7a'); },
  x => { x.strokeStyle = '#7a5aff'; x.fillStyle = '#7a5aff'; x.lineWidth = .16; x.lineCap = 'round'; x.beginPath(); x.moveTo(-.3, .5); x.lineTo(-.3, -.7); x.lineTo(.6, -.86); x.lineTo(.6, .34); x.stroke(); for (const [a, b] of [[-.52, .55], [.38, .4]]) { x.beginPath(); x.ellipse(a, b, .28, .2, -.3, 0, 7); x.fill(); } },
  x => { x.fillStyle = '#ff6a8a'; for (const [a, b, r] of [[0, .3, .46], [-.62, -.12, .24], [-.24, -.55, .24], [.24, -.55, .24], [.62, -.12, .24]]) { x.beginPath(); x.ellipse(a, b, r, r * .86, 0, 0, 7); x.fill(); } },
  x => { x.fillStyle = '#fff'; x.beginPath(); x.ellipse(0, -.1, 1, .66, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(-.5, .35); x.lineTo(-.7, .9); x.lineTo(-.1, .5); x.fill(); x.fillStyle = '#ff4f6d'; x.font = '900 .8px "Klee One","KaiTi",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.save(); x.scale(.02, .02); x.font = '900 44px "Klee One","KaiTi",sans-serif'; x.fillText('耶！', 0, -4); x.restore(); },
];
const drawStick = (x: X2, k: number, px: number, py: number, r: number, rot: number) => { x.save(); x.translate(px, py); x.rotate(rot); x.scale(r, r); x.shadowColor = '#fff'; x.shadowBlur = 0; if (k !== 5 && k !== 9) { x.save(); x.shadowColor = 'rgba(255,255,255,1)'; x.shadowBlur = r * .16; for (let i = 0; i < 4; i++) STICK[k](x); x.restore(); } STICK[k](x); x.restore(); };
// ---------------- 背景布
const BACK: { c: [string, string]; f: (x: X2, w: number, h: number) => void }[] = [
  { c: ['#ffd0e4', '#ff9ac8'], f: (x, w, h) => { for (let j = 0; j < 9; j++) for (let i = 0; i < 15; i++) { x.globalAlpha = .55; x.save(); x.translate((i + (j % 2) * .5) * w / 14, (j + .3) * h / 8); x.scale(26, 26); heartP(x); x.fillStyle = '#fff'; x.fill(); x.restore(); } } },
  { c: ['#c8f0e0', '#7ad8c0'], f: (x, w, h) => { for (let j = 0; j < 6; j++) for (let i = 0; i < 11; i++) { x.globalAlpha = .9; x.save(); x.translate((i + (j % 2) * .5) * w / 10, (j + .4) * h / 5.4); x.rotate((i * 7 + j * 3) % 5 * .12 - .24); x.scale(40, 40); STICK[0](x); x.restore(); } } },
  { c: ['#3a3f9a', '#8a5ad0'], f: (x, w, h) => { let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 130; i++) { x.globalAlpha = .35 + r() * .6; x.save(); x.translate(r() * w, r() * h); x.rotate(r() * 2); const q = 5 + r() ** 3 * 34; x.scale(q, q); starP(x, i % 3 ? 4 : 5, 1, i % 3 ? .24 : .48); x.fillStyle = i % 4 ? '#fff6d8' : '#ffd21f'; x.fill(); x.restore(); } } },
  { c: ['#ffe27a', '#ffb52a'], f: (x, w, h) => { x.globalAlpha = .32; x.fillStyle = '#fff'; x.translate(w / 2, h * .55); for (let i = 0; i < 18; i++) { x.beginPath(); x.moveTo(0, 0); const a = i / 18 * Math.PI * 2; x.arc(0, 0, w, a, a + Math.PI / 18); x.fill(); } } },
  { c: ['#ffffff', '#e8ecf6'], f: (x, w, h) => { x.globalAlpha = .5; x.fillStyle = '#a8c8ff'; for (let i = 0; i < 30; i++) x.fillRect(i * w / 15, 0, w / 60, h); for (let i = 0; i < 20; i++) x.fillRect(0, i * w / 15, w, w / 60); } },
];
function backTex(k: number) { const c = document.createElement('canvas'); c.width = 1400; c.height = 800; const x = c.getContext('2d')!, g = x.createLinearGradient(0, 0, 0, 800); g.addColorStop(0, BACK[k].c[0]); g.addColorStop(1, BACK[k].c[1]); x.fillStyle = g; x.fillRect(0, 0, 1400, 800); x.save(); BACK[k].f(x, 1400, 800); x.restore(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
const FRAME = ['#ffffff', '#ff9ac8', '#7ad8c0', '#8ab0ff', '#ffd21f', '#2a2440'], PEN = ['#ffffff', '#ff4f8a', '#ffd21f', '#3f8cff'];

/** 拍完把照片交给 done；中途走了就给 null */
export async function openPuri(w: World, friend: Who | null, done: (url: string | null) => void) {
  const cast: [Who, Actor][] = [['dousha', w.dousha]]; if (friend) { const a = await w.home.guest(friend); if (a) cast.push([friend, a]); }
  const keep = cast.map(([, a]) => ({ a, par: a.object.parent!, p: a.object.position.clone(), r: a.object.rotation.clone(), vis: a.object.visible, clip: a.current }));
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, .1, 20), backM = new THREE.MeshBasicMaterial({ toneMapped: false, color: 0xf4f4f4 }), back = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 3.2), backM); back.position.set(0, 1.35, -1.25); sc.add(back);
  const two = cast.length > 1; cast.forEach(([, a], i) => { sc.add(a.object); a.object.position.set(two ? (i ? .235 : -.235) : 0, 0, i ? -.06 : 0); a.object.rotation.set(0, two ? (i ? -.16 : .16) : 0, 0); a.object.visible = true; studioLight(a.light, 0xb4acc6, 0xfff0e4, V(-.3, .5, .8)); a.current = ''; a.play('Idle_Loop', { fade: 0 }); a.settle(); });
  const heads = cast.map(([, a]) => { const h = a.headBone?.getWorldPosition(V(0, 0, 0)); return h ? h.y : 1.4; }), eye = Math.max(...heads);
  let bk = 0, ps = 0, count = -1, last = 9, snapT = 0, page: 'shoot' | 'deco' = 'shoot'; const shots: HTMLCanvasElement[] = [], tex: THREE.Texture[] = []; const setBack = (k: number) => { bk = (k + BACK.length) % BACK.length; backM.map = tex[bk] ??= backTex(bk); backM.needsUpdate = true; };
  const setPose = (k: number) => { ps = (k + POSES.length) % POSES.length; const P = POSES[ps]; cast.forEach(([who, a], i) => { mood(w, who, P.m); a.play(i ? P.b : P.a, { fade: .3 }); }); };

  // ---------------- 画面
  const root = el('iw-own', '', 'div', `position:absolute;inset:0;z-index:30;font-family:'Klee One','KaiTi',system-ui,sans-serif;color:${C.INK};pointer-events:none;overflow:hidden`), touch = isTouch(); w.host.appendChild(root);
  const btn = (html: string, css: string, f: () => void) => { const b = el('iw-btn', html, 'button', `pointer-events:auto;background:${C.CREAM};color:${C.INK};font:900 18px 'Klee One',system-ui;${css}`); b.onclick = () => { b.blur(); f(); }; return b; };
  const hole = el('', '', 'div', 'position:absolute;border-radius:18px;box-shadow:0 0 0 9999px #ff9ac8,inset 0 0 0 6px #fff'), num = el('', '', 'div', `position:absolute;font:900 italic 150px system-ui;color:#fff;text-shadow:0 0 0 #000,6px 6px 0 ${C.CORAL};transform:translate(-50%,-50%)`);
  const deco = el('', Array.from({ length: 26 }, (_, i) => `<i style="position:absolute;left:${(i * 37) % 100}%;top:${(i * 61) % 100}%;width:${14 + i % 4 * 9}px;height:${14 + i % 4 * 9}px;border-radius:50%;background:rgba(255,255,255,${.18 + i % 3 * .08})"></i>`).join(''), 'div', 'position:absolute;inset:0');
  const poses = el('', '', 'div', 'position:absolute;display:flex;gap:8px;'), backs = el('', '', 'div', 'position:absolute;display:flex;gap:10px;justify-content:center'), strip = el('', '', 'div', 'position:absolute;display:grid;gap:8px'), go = btn(`${T.shoot}${touch ? '' : ' <span style="font-size:15px;opacity:.6">E</span>'}`, `position:absolute;padding:12px 40px;font-size:26px;background:${C.LEMON};transform:translateX(-50%) rotate(-2deg);box-shadow:5px 5px 0 ${C.INK}`, () => fire());
  const quit = btn('离开', 'position:absolute;right:18px;top:16px;padding:8px 18px;box-shadow:3px 3px 0 ' + C.INK, () => w.endModal()); root.append(hole, deco, poses, backs, strip, num, go, quit);
  const pb = POSES.map((p, i) => { const b = btn(p.n, 'padding:9px 14px;white-space:nowrap;border-radius:3px;font-size:17px', () => { if (count < 0) { setPose(i); paint(); synthTone(660, .05, 'triangle', .05); } }); poses.appendChild(b); return b; }), bb = BACK.map((b, i) => { const q = btn('', `width:54px;height:40px;border-radius:8px;background:linear-gradient(${b.c[0]},${b.c[1]});border:4px solid #fff`, () => { if (count < 0) { setBack(i); paint(); synthTone(520, .05, 'triangle', .05); } }); q.setAttribute('aria-label', '背景 ' + (i + 1)); backs.appendChild(q); return q; });
  const slot = Array.from({ length: 4 }, () => { const s = el('', '', 'div', `background:rgba(255,255,255,.5);border:4px solid #fff;border-radius:8px;overflow:hidden`); strip.appendChild(s); return s; });
  const paint = () => { pb.forEach((b, i) => { b.style.background = i === ps ? C.LEMON : C.CREAM; b.style.transform = i === ps ? 'scale(1.1) rotate(-2deg)' : ''; b.style.boxShadow = i === ps ? `3px 3px 0 ${C.INK}` : 'none'; }); bb.forEach((b, i) => { b.style.borderColor = i === bk ? C.INK : '#fff'; b.style.transform = i === bk ? 'scale(1.14)' : ''; }); };
  let rect = { x: 0, y: 0, w: 1, h: 1 };
  /** 取景框在屏幕上的位置；镜头跟着偏过去，人总在框的正中 */
  const layout = () => {
    const W = w.host.clientWidth, H = w.host.clientHeight, tall = W < H * .9, rw = tall ? W * .92 : Math.min(W * .56, H * .62 * AR), rh = rw / AR, x = (W - rw) / 2, y = tall ? 64 : Math.max(20, H * .08); rect = { x, y, w: rw, h: rh }; Object.assign(hole.style, { left: x + 'px', top: y + 'px', width: rw + 'px', height: rh + 'px' }); Object.assign(num.style, { left: W / 2 + 'px', top: y + rh / 2 + 'px' });
    const side = () => Math.min(180, (W - rw) / 2 - 40, ((H - y - 72) / 4 - 8) * AR); const vf = 26; cam.aspect = W / H; cam.fov = 2 * Math.atan(Math.tan(vf / 2 * Math.PI / 180) * H / rh) * 180 / Math.PI; cam.setViewOffset(W, H, W / 2 - (x + rw / 2), H / 2 - (y + rh / 2), W, H); const cy = eye - .14, d = two ? 2.12 : 1.85; cam.position.set(0, cy + .1, d); cam.lookAt(0, cy, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    if (tall) { Object.assign(strip.style, { left: x + 'px', top: y + rh + 12 + 'px', gridTemplateColumns: `repeat(4,${(rw - 24) / 4}px)` }); Object.assign(poses.style, { left: x + 'px', width: rw + 'px', top: y + rh + (rw - 24) / 4 / AR + 30 + 'px', flexWrap: 'wrap', flexDirection: 'row', justifyContent: 'center' }); Object.assign(backs.style, { left: '0', right: '0', top: y + rh + (rw - 24) / 4 / AR + 140 + 'px' }); Object.assign(go.style, { left: '50%', bottom: '26px' }); }
    else { const sw = side(); Object.assign(strip.style, { left: x + rw + 20 + 'px', top: y + 52 + 'px', gridTemplateColumns: sw + 'px' }); Object.assign(poses.style, { right: W - x + 18 + 'px', left: '', width: '', top: y + 'px', flexDirection: 'column', alignItems: 'flex-end', flexWrap: '' }); Object.assign(backs.style, { left: '0', right: '0', top: y + rh + 16 + 'px' }); Object.assign(go.style, { left: '50%', bottom: H * .035 + 'px' }); }
    const sw = tall ? (rw - 24) / 4 : side(); slot.forEach(s => { s.style.width = sw + 'px'; s.style.height = sw / AR + 'px'; s.style.boxSizing = 'border-box'; });
  };
  const fire = () => { if (count >= 0 || shots.length >= 4 || page !== 'shoot') return; count = 3.2; last = 9; go.style.visibility = 'hidden'; };
  function grab() {
    w.stage.render(0, w.me, 3, sc, cam); const s = w.stage.renderer.domElement, W = w.host.clientWidth, k = s.width / W, c = document.createElement('canvas'); c.width = SW * 2; c.height = SH * 2; const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(s, rect.x * k, rect.y * k, rect.w * k, rect.h * k, 0, 0, c.width, c.height); // 大头贴的味道：提亮、磨一层柔光
    x.globalCompositeOperation = 'soft-light'; x.globalAlpha = .28; x.filter = 'blur(10px) brightness(1.15)'; x.drawImage(c, 0, 0); x.filter = 'none'; x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; shots.push(c); const v = slot[shots.length - 1]; c.style.cssText = 'width:100%;height:100%;display:block;animation:iwPop .3s'; v.replaceChildren(c); synthNoise(.12, .1, 5000, 1); w.flash();
    if (shots.length === 4) { w.later(.9, () => { if (page === 'shoot' && root.isConnected) decorate(); }); } else { go.style.visibility = ''; setPose(ps + 1); paint(); }
  }

  // ---------------- 贴贴纸
  type Op = { k: number; x: number; y: number; r: number; a: number } | { p: [number, number][]; c: string }; const ops: Op[] = []; let fr = 1, sel = 0, pen = -1, redraw = () => {};
  const PW = SW * 2 + 66, PH = SH * 2 + 92;
  function decorate() {
    page = 'deco'; root.replaceChildren(); root.style.pointerEvents = 'auto'; root.style.background = 'linear-gradient(160deg,#ffd0e6,#b8c8ff)'; root.appendChild(deco); const cv = document.createElement('canvas'), dp = 1.5; cv.width = PW * dp; cv.height = PH * dp; const x = cv.getContext('2d')!;
    const W = w.host.clientWidth, H = w.host.clientHeight, tall = W < H * .9, cw = tall ? W * .92 : Math.min(W - 410, W * .6, (H - 60) * PW / PH), ch = cw * PH / PW, x0 = tall ? (W - cw) / 2 : (W - cw - 356) / 2; cv.style.cssText = `position:absolute;left:${x0}px;top:${tall ? 64 : (H - ch) / 2}px;width:${cw}px;height:${ch}px;border-radius:6px;box-shadow:0 14px 40px rgba(60,30,90,.4);cursor:crosshair;touch-action:none`; root.appendChild(cv);
    redraw = () => { x.setTransform(dp, 0, 0, dp, 0, 0); x.fillStyle = FRAME[fr]; x.fillRect(0, 0, PW, PH); x.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 44; i++) { x.beginPath(); x.arc((i * 97) % PW, (i * 53) % PH, 5 + i % 3 * 3, 0, 7); x.fill(); } shots.forEach((s, i) => { const a = 22 + (i % 2) * (SW + 22), b = 22 + Math.floor(i / 2) * (SH + 18); x.save(); x.beginPath(); x.roundRect(a, b, SW, SH, 10); x.clip(); x.drawImage(s, a, b, SW, SH); x.restore(); }); const d = new Date(); x.fillStyle = fr === 5 ? '#fff' : '#3a2a4a'; x.font = '900 24px "Klee One","KaiTi",sans-serif'; x.textBaseline = 'middle'; x.fillText(T.mark, 26, PH - 27); x.textAlign = 'right'; x.font = '700 18px system-ui'; x.fillText(`${d.getMonth() + 1}.${d.getDate()}`, PW - 26, PH - 26); x.textAlign = 'left';
      for (const q of ops) if ('k' in q) drawStick(x, q.k, q.x, q.y, q.r, q.a); else { x.lineCap = x.lineJoin = 'round'; for (const [c, l] of [['rgba(255,255,255,.85)', 11], [q.c, 6]] as const) { x.strokeStyle = c; x.lineWidth = l; x.beginPath(); q.p.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); if (q.p.length === 1) x.lineTo(q.p[0][0] + .1, q.p[0][1]); x.stroke(); } } }; redraw();
    const at = (e: PointerEvent): [number, number] => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * PW, (e.clientY - b.top) / b.height * PH]; }; let cur: Op | null = null;
    cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); const [a, b] = at(e); if (pen >= 0) cur = { p: [[a, b]], c: PEN[pen] }; else { cur = { k: sel, x: a, y: b, r: 34, a: Math.random() * .5 - .25 }; synthTone(700 + sel * 40, .06, 'triangle', .06); } ops.push(cur); redraw(); };
    cv.onpointermove = e => { if (!cur) return; const [a, b] = at(e); if ('p' in cur) cur.p.push([a, b]); else { const d = Math.hypot(a - cur.x, b - cur.y); if (d > 8) { cur.r = Math.max(20, Math.min(130, d)); } } redraw(); }; cv.onpointerup = cv.onpointercancel = () => { cur = null; };
    // 右边（竖屏在下面）的工具
    const side = el('', '', 'div', tall ? `position:absolute;left:4vw;right:4vw;top:${76 + ch}px;display:flex;flex-direction:column;gap:12px;align-items:center` : `position:absolute;left:${x0 + cw + 26}px;right:16px;top:50%;transform:translateY(-50%);display:flex;flex-direction:column;gap:16px;align-items:flex-start`), row = (h: string) => { const r = el('', '', 'div', `display:grid;grid-template-columns:repeat(${h},auto);gap:8px`); side.appendChild(r); return r; };
    const sb: HTMLElement[] = [], pp: HTMLElement[] = [], ff: HTMLElement[] = [], mark = () => { sb.forEach((b, i) => { const on = pen < 0 && i === sel; b.style.background = on ? C.LEMON : 'rgba(255,255,255,.85)'; b.style.transform = on ? 'scale(1.12)' : ''; }); pp.forEach((b, i) => { b.style.outline = pen === i ? `4px solid ${C.INK}` : 'none'; }); ff.forEach((b, i) => { b.style.outline = fr === i ? `4px solid ${C.INK}` : 'none'; }); };
    const r1 = row('5'); STICK.forEach((_, i) => { const b = btn('', 'width:58px;height:58px;border-radius:12px;display:grid;place-items:center', () => { sel = i; pen = -1; mark(); }), c = document.createElement('canvas'); c.width = c.height = 92; c.style.width = '46px'; if (i === 5) b.style.filter = 'drop-shadow(0 0 3px #b06ad0)'; drawStick(c.getContext('2d')!, i, 46, 48, 34, 0); b.setAttribute('aria-label', '贴纸 ' + (i + 1)); b.appendChild(c); r1.appendChild(b); sb.push(b); });
    const r2 = row('4'), r4 = row('6'); PEN.forEach((c, i) => { const b = btn('✎', `width:38px;height:38px;border-radius:50%;background:${c};color:${i ? '#fff' : '#a090b0'};font-size:18px`, () => { pen = i; mark(); }); b.setAttribute('aria-label', '笔 ' + (i + 1)); r2.appendChild(b); pp.push(b); }); FRAME.forEach((c, i) => { const b = btn('', `width:30px;height:30px;border-radius:5px;background:${c}`, () => { fr = i; mark(); redraw(); }); b.setAttribute('aria-label', '相纸 ' + (i + 1)); r4.appendChild(b); ff.push(b); });
    const r3 = row('2'); r3.append(btn(T.undo, `padding:10px 22px;box-shadow:4px 4px 0 ${C.INK}`, undo), btn(T.print, `padding:10px 30px;font-size:22px;background:${C.LEMON};box-shadow:4px 4px 0 ${C.INK}`, print)); side.appendChild(el('', T.tip, 'div', 'font-size:15px;opacity:.75')); root.appendChild(side); mark();
    function print() { const out = document.createElement('canvas'); out.width = 640; out.height = Math.round(640 * PH / PW); out.getContext('2d')!.drawImage(cv, 0, 0, out.width, out.height); url = out.toDataURL('image/jpeg', .86); for (let i = 0; i < 6; i++) synthNoise(.05, .05, 2400, 1, i * .09); w.endModal(); }
    print_ = print;
  }
  const undo = () => { if (ops.pop()) { redraw(); synthTone(420, .05, 'triangle', .05); } }; let print_ = () => {}, url: string | null = null;

  setBack(0); setPose(0); const onR = () => page === 'shoot' && layout(); addEventListener('resize', onR);
  w.setModal({
    hud: false, keys: false, music: 'pt_street', view: () => ({ scene: sc, cam }), get calm() { return page === 'deco'; },
    update(dt) { if (page === 'deco') return; for (const [who, a] of cast) if (who !== 'dousha') a.update(dt); if (count < 0) return; count -= dt; const n = Math.ceil(count - .2); if (n !== last && n > 0) { last = n; num.innerHTML = `<span style="display:block;animation:iwPop .3s">${n}</span>`; synthTone(880, .08, 'square', .05); } if (count <= .2 && last !== 0) { last = 0; num.textContent = ''; synthTone(1320, .16, 'square', .05); } if (count <= 0) { count = -1; grab(); } },
    key(code, down) { if (!down) return true; if (page === 'deco') { if (code === 'KeyZ' || code === 'Backspace') undo(); else if (code === 'Enter') print_(); return true; } if (count >= 0) return true; if (code === 'ArrowUp' || code === 'KeyW') setPose(ps - 1); else if (code === 'ArrowDown' || code === 'KeyS') setPose(ps + 1); else if (code === 'ArrowLeft' || code === 'KeyA') setBack(bk - 1); else if (code === 'ArrowRight' || code === 'KeyD') setBack(bk + 1); else if (['KeyE', 'Space', 'Enter'].includes(code)) { fire(); return true; } else return false; paint(); return true; },
    esc: () => w.endModal(),
    end() { removeEventListener('resize', onR); root.remove(); for (const t of tex) t?.dispose(); backM.dispose(); back.geometry.dispose(); for (const [who] of cast) mood(w, who, 'idle'); for (const k of keep) { k.par.add(k.a.object); k.a.object.position.copy(k.p); k.a.object.rotation.copy(k.r); k.a.object.visible = k.vis; k.a.current = ''; k.a.play((k.a === w.dousha ? 'Idle_Loop' : k.clip || 'Idle_Loop') as Clip, { fade: 0 }); k.a.settle(); } w.stage.light(outdoor().mode); done(url); },
  });
  w.stage.grade({ exp: 1.0, sat: 1.06, bloom: .12, vig: 0 }); for (let i = 0; i < 20; i++) for (const [, a] of cast) a.update(1 / 30); layout(); paint();
  if (import.meta.env.DEV) (window as any).__puri = { fire, grab, decorate, print: () => print_(), ops, shots, setPose, setBack, redraw: () => redraw() };
}
/** 收进手账相册 */
export function keepPhoto(url: string) { const o = outdoor(); o.photos.push(url); if (o.photos.length > 6) o.photos.shift(); saveOutdoor(); }
