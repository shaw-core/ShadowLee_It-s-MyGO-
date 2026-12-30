// 大屏幕上看哔哩哔哩：家里电视（坐在沙发上看）、地下影院（坐在放映椅上看）、Livehouse（站在台下看）。
// 镜头一直留在房间里，网页按屏幕四个角的投影贴上去，鼠标直接点屏幕就是在操作 B 站。
// 地址只由解析出来的编号，或者这里写死的几个 B 站官方页面拼成，不会打开别人贴进来的网址；
// 网页放在 sandbox 里，不给跳转整个标签页的权限，也不给开新标签页的权限，点什么都留在这块屏幕里。
// B 站首页、搜索结果里的卡片写死了要开新标签页，在这里点了不会有反应：复制它的链接再点「粘贴链接」，就在屏幕里放出来。
// 视频网页右边的推荐、「李豆沙的投稿」里的列表是在当前页里换的，点了直接换台，所以想随便逛就从「逛逛」进去。
import * as THREE from 'three';
import { V, D2R, type World } from './main';
import { el, C, isTouch } from './ui';
import { BILI } from './texts';
import { CATALOG } from './bilicat';
import { outdoor, saveOutdoor } from '../outdoor/state';
import { score } from '../../../core/score';
import { walkman, synthTone, synthNoise } from '../../../core/audio';

type Item = { id: string; t: string };
export type Screen = 'tv' | 'cinema' | 'live';
/** 坐在哪看；不给就站在原地 */
export type Seat = { at: THREE.Vector3; ry: number; back: THREE.Vector3 };
/** 默认摆在频道墙上的：都是仓库里本来就有的链接 */
const PICKS: Item[] = [{ id: 'BV1BmUWzMEau', t: '「折纸的世界-二人的房间」李豆沙的次元冲刺概念MV' }, { id: 'BV1DLjhzhEdN', t: '【室豆沙】因为之前亲亲没报备被疯狂拷打变成了撒娇小狗了好可爱哦' }, { id: 'BV1ZijBzFEMM', t: '【室豆沙】小室说可以接受我亲亲但是不能接受我不告诉她' }, { id: 'BV1413gzQESe', t: '【室豆沙】睡醒后的对豆沙宠溺的小室' }];
const SHELF: Item[] = [...PICKS, ...CATALOG.map(([id, t]) => ({ id, t }))], ROOM: Item = { id: 'live22966160', t: '李豆沙的直播间' };
const LIVE = /live\.bilibili\.com\/(?:blanc\/|h5\/)?(\d{1,12})/, BVR = /\b(BV[0-9A-Za-z]{10})\b/, AVR = /(?:\bav|\/av|aid=)(\d{1,12})\b/i;
/** 从随便一段文字里认出视频号或直播间号；认不出来就是 null */
export function parseBili(s: string): string | null { const t = s.slice(0, 2000); const l = LIVE.exec(t); if (l) return 'live' + l[1]; const b = BVR.exec(t); if (b) return b[1]; const a = AVR.exec(t); return a ? 'av' + a[1] : null; }
const isLive = (id: string) => /^live\d{1,12}$/.test(id), isBV = (id: string) => /^BV[0-9A-Za-z]{10}$/.test(id), isAV = (id: string) => /^av\d{1,12}$/.test(id);
/** 只有画面的官方外链播放器 */
const player = (id: string) => isLive(id) ? `https://www.bilibili.com/blackboard/live/live-activity-player.html?cid=${id.slice(4)}&quality=0&fullscreen=1&mute=0` : isBV(id) || isAV(id) ? `https://player.bilibili.com/player.html?${isBV(id) ? 'bvid=' + id : 'aid=' + id.slice(2)}&page=1&autoplay=1&high_quality=1&danmaku=1` : '';
/** 带评论区和推荐列表的整张网页：点右边的推荐会直接在这块屏幕里换台 */
const page = (id: string) => isLive(id) ? `https://live.bilibili.com/${id.slice(4)}` : isBV(id) || isAV(id) ? `https://www.bilibili.com/video/${id}/` : '';
const WEB = { dousha: 'https://www.bilibili.com/list/1703797642', home: 'https://www.bilibili.com/' } as const; type Web = keyof typeof WEB;
const find = (q: string) => 'https://search.bilibili.com/all?keyword=' + encodeURIComponent(q.trim().slice(0, 60));
const HUE = ['#ff6a9a', '#5ab0ff', '#ffb02e', '#8a6aff', '#3ac8a0', '#ff7a4a'];
/** 每块屏幕是哪个 dyn 网格 */
const DYN = { tv: ['house', 'tvScreen'], cinema: ['base', 'screen'], live: ['backstage', 'screen'] } as const;
const G = {
  out: '<path d="M22 8h10v10M32 8L18 22M16 10H8v22h22v-8"/>',
  home: '<path d="M6 19L20 7l14 12M10 17v16h20V17"/>', find: '<circle cx="17" cy="17" r="10"/><path d="M25 25l9 9"/>', wall: '<path d="M6 7h11v11H6zM23 7h11v11H23zM6 23h11v11H6zM23 23h11v11H23z"/>', hot: '<path d="M20 5c2 7 10 9 10 18a10 10 0 01-20 0c0-4 2-6 4-9 1 3 2 4 4 5 0-6 0-9 2-14z"/>', live: '<circle cx="20" cy="20" r="3.4"/><path d="M11 10a14 14 0 000 20M29 10a14 14 0 010 20"/>',
  star: '<path d="M20 5l4.6 10 11 1.2-8.2 7.4 2.3 10.9L20 29l-9.7 5.5 2.3-10.9L4.4 16.2l11-1.2z"/>', prev: '<path d="M25 8L12 20l13 12"/>', next: '<path d="M15 8l13 12-13 12"/>', near: '<path d="M7 15V7h8M33 15V7h-8M7 25v8h8M33 25v8h-8"/>', back: '<path d="M7 20v11h26V20M12 20v-7h16v7M7 31v4M33 31v4"/>', full: '<rect x="5" y="9" width="30" height="22" rx="3"/><path d="M17 15l8 5-8 5z"/>', page: '<rect x="5" y="7" width="30" height="26" rx="3"/><path d="M5 15h30M22 21h8M22 27h8M10 20h7v8h-7z"/>', off: '<path d="M20 6v13M12 11a12 12 0 1016 0"/>', paste: '<path d="M12 9H8v25h24V9h-4M14 6h12v7H14zM14 21h12M14 27h8"/>',
};
const svg = (d: string, s: number, col = '#1c1530', w = 3.6) => `<svg viewBox="0 0 40 40" width="${s}" height="${s}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const TVLOGO = (s: number, col = '#fff') => `<svg viewBox="0 0 60 50" width="${s}" height="${s * .83}" fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="13" width="50" height="33" rx="9"/><path d="M18 3l8 9M42 3l-8 9M20 26v7M40 26v7"/></svg>`;
const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

const CSS = `
.bl{position:absolute;inset:0;z-index:30;font-family:system-ui,'PingFang SC','Microsoft YaHei',sans-serif;user-select:none}
.bl-s{position:absolute;left:0;top:0;transform-origin:0 0;overflow:hidden;background:#0d0a16;backface-visibility:hidden}
.bl-s>iframe{position:absolute;inset:0;width:100%;height:100%;border:0;background:#fff}
.bl-w{position:absolute;left:0;top:0;width:1280px;height:720px;transform-origin:0 0;background:linear-gradient(118deg,#2a1f4a 0 60%,#fb7299 60.2%)}
.bl-t{position:absolute;overflow:hidden;cursor:pointer;color:#fff;transform:skewX(-5deg);transition:transform .12s,box-shadow .12s;box-shadow:7px 7px 0 rgba(0,0,0,.35)}
.bl-t.on{transform:skewX(-5deg) scale(1.06);box-shadow:0 0 0 6px ${C.LEMON},12px 12px 0 6px rgba(0,0,0,.4);z-index:2}
.bl-t>b{position:absolute;left:18px;right:58px;bottom:12px;font:900 19px/1.3 inherit;font-family:inherit;transform:skewX(5deg);text-shadow:0 2px 6px rgba(0,0,0,.4);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.bl-t>svg.ic{position:absolute;right:14px;top:12px;transform:skewX(5deg)}
.bl-l{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:#fb7299;animation:blp 1s ease-in-out infinite alternate;pointer-events:none;transition:opacity .4s}
@keyframes blp{to{background:#ff93b2}}
.bl-l svg{animation:blj .42s ease-in-out infinite alternate}@keyframes blj{from{transform:translateY(10px) rotate(-5deg)}to{transform:translateY(-14px) rotate(5deg)}}
.bl-g{position:absolute;inset:0;pointer-events:none;background:linear-gradient(115deg,rgba(255,255,255,.07) 0 22%,transparent 22.4% 61%,rgba(255,255,255,.035) 61.4% 74%,transparent 74.4%);box-shadow:inset 0 0 60px rgba(0,0,0,.28)}
.bl-b{position:absolute;left:0;right:0;bottom:max(12px,env(safe-area-inset-bottom));display:flex;flex-wrap:wrap;justify-content:center;gap:8px 9px;padding:0 10px}
.bl-b button{border:0;min-width:68px;height:56px;padding:5px 9px 4px;cursor:pointer;transform:skewX(-8deg);box-shadow:5px 5px 0 rgba(0,0,0,.4);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;font:900 12.5px/1.15 system-ui,'PingFang SC','Microsoft YaHei',sans-serif;color:#1c1530;transition:transform .1s}
;background:rgba(255,210,31,.22);transform:skewX(-8deg);pointer-events:none}.bl-b button:hover{transform:skewX(-8deg) translateY(-4px)}.bl-b button>*{transform:skewX(8deg)}
@media(max-width:760px),(max-height:460px){.bl-b{gap:5px 6px}.bl-b button{min-width:50px;height:44px;font-size:10.5px;padding:3px 5px}.bl-b svg{width:20px;height:20px}}
.bl-in{position:absolute;left:170px;right:170px;top:270px;height:96px;border:7px solid #1c1530;background:#fffaf0;color:#1c1530;font:800 32px system-ui;padding:0 24px;box-sizing:border-box;box-shadow:14px 14px 0 rgba(0,0,0,.45);outline:none;z-index:6}
.bl-n{position:absolute;left:170px;right:170px;top:386px;color:#fff;font:800 22px/1.5 system-ui;z-index:6;text-shadow:0 2px 8px rgba(0,0,0,.6)}`;

/** 把 w×h 的矩形贴进屏幕上的四边形（左上、右上、右下、左下）：返回 CSS matrix3d */
function quad(w: number, h: number, [a, b, c, d]: number[][]) {
  const dx1 = b[0] - c[0], dx2 = d[0] - c[0], dx3 = a[0] - b[0] + c[0] - d[0], dy1 = b[1] - c[1], dy2 = d[1] - c[1], dy3 = a[1] - b[1] + c[1] - d[1], det = dx1 * dy2 - dx2 * dy1 || 1e-6, g = (dx3 * dy2 - dx2 * dy3) / det, k = (dx1 * dy3 - dx3 * dy1) / det;
  return `matrix3d(${[(b[0] - a[0] + g * b[0]) / w, (b[1] - a[1] + g * b[1]) / w, 0, g / w, (d[0] - a[0] + k * d[0]) / h, (d[1] - a[1] + k * d[1]) / h, 0, k / h, 0, 0, 1, 0, a[0], a[1], 0, 1].map(x => +x.toFixed(9)).join(',')})`;
}

export function openScreen(w: World, kind: Screen, o: { seat?: Seat; closed?: () => void; swap?: (m: THREE.Object3D | null) => void } = {}) {
  const scr = w.dyn(DYN[kind][1]); if (w.modal || !scr) return;
  const st = outdoor(), mem = (st.bili ??= { fav: [], rec: [] }), cam = w.stage.camera;
  // 屏幕在房间里的位置、朝向、大小
  const box = new THREE.Box3(); scr.updateMatrixWorld(true); scr.traverse(x => { const m = x as THREE.Mesh; if (m.isMesh) { m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox!.clone().applyMatrix4(m.matrixWorld)); } });
  const ctr = box.getCenter(V(0, 0, 0)), ry = scr.rotation.y, n = V(Math.sin(ry), 0, Math.cos(ry)), rt = V(n.z, 0, -n.x), sz = box.getSize(V(0, 0, 0)), W = Math.abs(sz.x * rt.x) + Math.abs(sz.z * rt.z), H = sz.y, face = ctr.clone().addScaledVector(n, .012);
  const me0 = o.seat?.back.clone() ?? w.me.clone(), yaw0 = w.player.yaw, head0 = w.player.heading;

  // ---------------------------------------------------------------- 坐下、两个机位：坐着看 / 凑近看
  const sit = o.seat?.at, eye = V(0, 0, 0), look = ctr.clone(); let share = .6, tall = .6;
  if (sit) { w.sitAt(w.dousha, sit, o.seat!.ry * D2R); w.player.heading = o.seat!.ry * D2R; } else if (kind === 'live') { const p = w.S.pit.clone().add(V(-.75, 0, .2)); w.player.place(p, 0); w.dousha.play('Idle_Loop', { fade: 0 }); }
  if (kind === 'tv') { eye.set((sit?.x ?? 6.45) + 1.75, 1.86, -1.775); look.y -= .23; share = .6; tall = .5; } else if (kind === 'cinema') { eye.set((sit?.x ?? 6.85) - 1.7, 2.46, -2.9); share = .66; tall = .68; } else { eye.set(w.S.pit.x + .35, 1.15, w.S.pit.z - 2.1); share = .66; tall = .66; }
  const fit = (d: number, a: number, b: number) => Math.max(W / (2 * d * cam.aspect * a), H / (2 * d * b)); let FN = 40; /** 凑近时最远能退到哪：再远就退到沙发、鱼缸里去了 */ const FAR = { tv: 2.6, cinema: 5.6, live: 8.6 }[kind];
  const nearT = V(0, 0, 0), nearL = V(0, 0, 0), bar = el('bl-b'); const aim = () => { const vh = Math.max(1, w.host.clientHeight), low = (bar.offsetHeight + 26) / vh, k = Math.min(.9, 1 - low - .05), need = Math.max(H / (2 * k), W / (2 * cam.aspect * .955)), d = Math.min(FAR, need / Math.tan(20 * D2R)), T = need / d, drop = -d * 2 * T * low / 2 * .92; nearT.copy(ctr).addScaledVector(n, d); nearT.y += drop; nearL.copy(ctr); nearL.y += drop; FN = 2 * Math.atan(T) / D2R; };
  let near = 0, nearTo = 0, open = 0; const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), m4 = new THREE.Matrix4(), UP = V(0, 1, 0), p = V(0, 0, 0), sway = V(0, 0, 0);
  const setCam = (c: THREE.PerspectiveCamera, dt: number) => {
    near += (nearTo - near) * (1 - Math.exp(-dt * 6)); if (Math.abs(nearTo - near) < .001) near = nearTo; open = Math.min(1, open + dt * 1.1); aim(); const e = near, push = (1 - (1 - open) ** 3); p.copy(eye); sway.set(Math.sin(w.t * .23) * .012, Math.sin(w.t * .31) * .008, 0); p.add(sway); p.addScaledVector(n, (1 - push) * .5); const f0 = 2 * Math.atan(fit(p.distanceTo(ctr), share, tall)) / D2R;
    m4.lookAt(p, look, UP); qa.setFromRotationMatrix(m4); m4.lookAt(nearT, nearL, UP); qb.setFromRotationMatrix(m4); c.position.lerpVectors(p, nearT, e); c.quaternion.slerpQuaternions(qa, qb, e); c.fov = f0 + (FN - f0) * e; c.updateProjectionMatrix(); c.updateMatrixWorld(); place();
  };

  // ---------------------------------------------------------------- 屏幕里的东西
  const lay = el('bl iw-modal'), css = document.createElement('style'); css.textContent = CSS; const port = el('bl-s'), wall = el('bl-w'), gloss = el('bl-g'); lay.append(css, port, bar); port.append(wall, gloss); w.host.appendChild(lay);
  let LW = 1280, LH = 720; const size = () => { const r = w.host.getBoundingClientRect(); LW = Math.round(isTouch() ? Math.max(640, Math.min(1280, r.width * .94)) : Math.max(1160, Math.min(1600, r.width * .9))); /* 手机上按真实大小放，播放器自己的按钮才点得着 */ LH = Math.round(LW * H / W); port.style.width = LW + 'px'; port.style.height = LH + 'px'; wall.style.transform = `scale(${LW / 1280},${LH / 720})`; }; size(); addEventListener('resize', size);
  const place = () => { const r = w.host.getBoundingClientRect(), P = (sx: number, sy: number) => { const q = face.clone().addScaledVector(rt, sx * W / 2); q.y += sy * H / 2; q.project(cam); return [(q.x + 1) / 2 * r.width, (1 - q.y) / 2 * r.height]; }; port.style.transform = quad(LW, LH, [P(-1, 1), P(1, 1), P(1, -1), P(-1, -1)]); };
  let frame: HTMLIFrameElement | null = null, cur: string | null = null, plain = true, sel = 0, input: HTMLInputElement | null = null, told = false; const loud = (on: boolean) => { score.duckBy('mv', on); walkman.suppress(on, 'bili'); if (kind !== 'live') dimT = on ? (kind === 'cinema' ? .16 : .72) : 1; };
  let dim = 1, dimT = 1;
  /** 频道墙：几个 B 站页面 + 收藏、最近看过、片单；一页十二格，翻页看完 */
  let pg = 0;
  type Tile = { k: 'web'; id: Web | 'find' | 'roam' | 'room'; t: string; g: string; c: string } | { k: 'vid'; it: Item; from: 'fav' | 'rec' | 'pick' };
  const all = (): Tile[] => { const seen = new Set<string>(), L: Tile[] = [{ k: 'web', id: 'dousha', t: BILI.dousha, g: G.star, c: '#3f8cf0' }, { k: 'web', id: 'room', t: ROOM.t, g: G.live, c: '#8a6aff' }, { k: 'web', id: 'roam', t: BILI.roam, g: G.hot, c: '#ff7a4a' }, { k: 'web', id: 'home', t: BILI.home, g: G.home, c: '#00aeec' }]; for (const [from, a] of [['fav', mem.fav], ['rec', mem.rec.slice(0, 4)], ['pick', SHELF]] as const) for (const it of a) if (!seen.has(it.id) && player(it.id)) { seen.add(it.id); L.push({ k: 'vid', it, from }); } return L; };
  const pages = () => Math.ceil(all().length / 12), tiles = (): Tile[] => all().slice(pg * 12, pg * 12 + 12), flip = (d: number, at = 0) => { const n = pages(); pg = (pg + d + n) % n; sel = at; synthNoise(.08, .03, 2400, 1); draw(); };
  function draw() {
    const L = tiles(), few = L.length <= 8; sel = Math.max(0, Math.min(L.length - 1, sel)); let h = `<div style="position:absolute;left:44px;top:24px;display:flex;align-items:center;gap:16px;color:#fff;font:900 34px system-ui">${TVLOGO(62)}${BILI.wall}</div><div style="position:absolute;right:46px;top:30px;display:flex;gap:9px;align-items:center">${Array.from({ length: pages() }, (_, i) => `<i style="width:${i === pg ? 34 : 14}px;height:14px;background:${i === pg ? C.LEMON : 'rgba(255,255,255,.45)'};transform:skewX(-12deg)"></i>`).join('')}</div>`;
    L.forEach((x, i) => { const web = x.k === 'web', col = i % 4, row = Math.floor(i / 4), y = few ? [126, 350][row] : [112, 272, 444][row], hh = few ? [180, 220][row] : row ? 150 : 128; h += `<div class="bl-t${i === sel ? ' on' : ''}" data-i="${i}" style="left:${48 + col * 302}px;top:${y}px;width:278px;height:${hh}px;background:${web ? x.c : HUE[[...x.it.id].reduce((a, c) => a + c.charCodeAt(0), 0) % 6]}"><svg viewBox="0 0 100 60" style="position:absolute;inset:0;width:100%;height:100%" preserveAspectRatio="none"><path d="M0 60L38 0H60L22 60zM54 60L92 0H100V12L70 60z" fill="rgba(255,255,255,.15)"/></svg>${svg(web ? x.g : isLive(x.it.id) ? G.live : '<path d="M12 7l20 13-20 13z" fill="#fff"/>', web ? 54 : 38, '#fff', 4).replace('<svg', '<svg class="ic"')}${!web && x.from === 'fav' ? `<svg viewBox="0 0 40 40" width="28" height="28" style="position:absolute;left:14px;top:12px"><path d="M20 4l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="#ffd21f"/></svg>` : ''}<b${web ? ' style="font-size:30px"' : ''}>${esc(web ? x.t : x.it.t)}</b></div>`; }); wall.innerHTML = h; input = null;
  }
  wall.onpointermove = e => { const t = (e.target as Element).closest('[data-i]'), i = t ? +t.getAttribute('data-i')! : -1; if (i >= 0 && i !== sel) { sel = i; wall.querySelectorAll('.bl-t').forEach((x, k) => x.classList.toggle('on', k === sel)); } }; wall.onclick = e => { const t = (e.target as Element).closest('[data-i]'); if (t) { sel = +t.getAttribute('data-i')!; ok(); } };
  const ok = () => { const t = tiles()[sel]; if (!t) return; if (t.k === 'vid') play(t.it); else if (t.id === 'find') ask(); else if (t.id === 'room') play(ROOM); else if (t.id === 'roam') roam(); else web(t.id); };
  /** 随便挑一个视频，开整张网页：右边的推荐点了就在这里换台，能一直逛下去 */
  const roam = () => { const it = SHELF[Math.floor(Math.random() * SHELF.length)]; plain = false; play(it); nearTo = 1; tools(); };
  const clear = () => { frame?.remove(); frame = null; port.querySelector('.bl-l')?.remove(); };
  /** 打开一张网页；没有「跳转整个标签页」和「开新标签页」的权限 */
  function show(url: string) {
    clear(); const f = document.createElement('iframe'); f.src = url; f.allow = 'autoplay; fullscreen; encrypted-media; picture-in-picture; clipboard-write'; f.setAttribute('allowfullscreen', ''); f.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-presentation'); f.referrerPolicy = 'no-referrer-when-downgrade'; const load = el('bl-l', TVLOGO(150)); const gone = () => { load.style.opacity = '0'; setTimeout(() => load.remove(), 450); }; f.onload = gone; setTimeout(gone, 9000); wall.style.display = 'none'; port.insertBefore(f, gloss); port.insertBefore(load, gloss); frame = f; loud(true); synthNoise(.12, .04, 3200, 1); tools();
  }
  function web(k: Web) { cur = null; show(WEB[k]); nearTo = 1; if (k !== 'dousha') drag(); }
  /** 这几张网页里的卡片点了没反应，告诉怎么看 */
  const drag = () => { if (told || isTouch()) return; told = true; w.ui.pill(BILI.drag, 120, 7000); };
  function play(it: Item) { cur = it.id; mem.rec = [it, ...mem.rec.filter(x => x.id !== it.id)].slice(0, 8); saveOutdoor(); show(plain || isLive(it.id) ? player(it.id) : page(it.id)); phone(); }
  /** 手机上 B 站的播放器不会自己开始放，黑屏上只有一个小图标：先凑近，再说一声 */
  let hinted = 0; const phone = () => { if (!isTouch()) return; nearTo = 1; tools(); if (hinted++ < 2) w.ui.pill(BILI.tap, 74, 6500); };
  function toWall() { clear(); cur = null; wall.style.display = ''; loud(false); draw(); tools(); }
  /** 输入框：写字就搜索，贴链接就直接放 */
  function ask() { if (frame) toWall(); if (input) { input.focus(); return; } const q = el('bl-in', '', 'input') as HTMLInputElement; q.placeholder = BILI.type; q.spellcheck = false; const tip = el('bl-n', BILI.typeTip); wall.append(q, tip); input = q; q.focus(); nearTo = 1; const drop = () => { q.remove(); tip.remove(); input = null; }; const go = () => { const id = parseBili(q.value); if (id) got(id); else if (q.value.trim()) { cur = null; show(find(q.value)); drag(); } }; let was = 0; q.oninput = () => { const id = parseBili(q.value), much = q.value.length - was > 3; was = q.value.length; if (id && (much || /^BV/.test(id))) go(); /* 贴进来的直接放。av 号和直播间号有长有短，手打的等回车 */ }; q.onclick = e => e.stopPropagation(); q.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter' && !e.isComposing) go(); if (e.key === 'Escape') drop(); }; }
  function got(id: string) { play([...mem.fav, ...mem.rec, ...SHELF, ROOM].find(x => x.id === id) ?? { id, t: isLive(id) ? BILI.room + ' ' + id.slice(4) : id }); }
  const take = (s: string) => { const id = parseBili(s); if (!id || id === cur) return false; got(id); return true; };
  const clip = () => { const r = navigator.clipboard?.readText?.(); if (!r) { ask(); return; } void r.then(s => { if (!take(s)) ask(); }).catch(ask); };
  const onPaste = (e: ClipboardEvent) => { if (e.target !== input && take(e.clipboardData?.getData('text') ?? '')) e.preventDefault(); }, over = (e: DragEvent) => e.preventDefault(), onDrop = (e: DragEvent) => { e.preventDefault(); const d = e.dataTransfer; take((d?.getData('text/uri-list') ?? '') + '\n' + (d?.getData('text') ?? '')); };
  addEventListener('paste', onPaste); lay.addEventListener('drop', onDrop); lay.addEventListener('dragover', over); lay.addEventListener('pointerdown', e => { if (e.target === lay) (document.activeElement as HTMLElement | null)?.blur?.(); }); lay.addEventListener('wheel', e => { if (e.target === lay) lean(e.deltaY < 0); }, { passive: true }); let whl = 0; wall.addEventListener('wheel', e => { if (w.t - whl < .35 || Math.abs(e.deltaY) < 8) return; whl = w.t; flip(e.deltaY > 0 ? 1 : -1); }, { passive: true });
  const lean = (on: boolean) => { if (!!nearTo === on) return; nearTo = on ? 1 : 0; synthNoise(.1, .025, on ? 1800 : 1100, 1); tools(); };
  /** 遥控器 */
  function tools() {
    bar.innerHTML = ''; const B = (g: string, t: string, c: string, f: () => void, fill = 'none') => { const b = el('', `${svg(g, 26).replace('fill="none"', `fill="${fill}"`)}<span>${t}</span>`, 'button', `background:${c}`) as HTMLButtonElement; b.onclick = () => { synthTone(700, .03, 'square', .02); f(); }; bar.appendChild(b); };
    if (frame) B(G.wall, BILI.wall, C.CREAM, toWall); else if (pages() > 1) { B(G.prev, BILI.prev, C.CREAM, () => flip(-1)); B(G.next, BILI.next, C.CREAM, () => flip(1)); } B(G.find, BILI.find, '#9fe6cf', ask); B(G.paste, BILI.paste, '#ffc6d8', clip);
    if (cur) { const id = cur, on = mem.fav.some(x => x.id === id); B(G.star, on ? BILI.unfav : BILI.fav, C.LEMON, () => { mem.fav = on ? mem.fav.filter(x => x.id !== id) : [...[...mem.rec, ...SHELF].filter(x => x.id === id).slice(0, 1), ...mem.fav].slice(0, 12); saveOutdoor(); tools(); }, on ? '#ff4f6d' : 'none'); if (!isLive(id)) B(plain ? G.page : G.full, plain ? BILI.page : BILI.full, '#d8c8ff', () => { plain = !plain; show(plain ? player(id) : page(id)); }); }
    if (cur && isTouch()) { const id = cur; B(G.out, BILI.go, '#9fd8ff', () => { window.open(page(id), '_blank', 'noopener'); }); }   // 播放器放不出来时的退路
    B(nearTo ? G.back : G.near, nearTo ? (o.seat ? BILI.sit : BILI.far) : BILI.near, '#ffe28a', () => lean(!nearTo)); B(G.off, BILI.off, C.CORAL, () => w.endModal());
  }

  draw(); tools(); o.swap?.(scr); if (kind === 'live') scr.visible = true;
  w.setModal({ hud: false, music: undefined, calm: false, update: dt => { if (Math.abs(dim - dimT) > .002) { dim += Math.sign(dimT - dim) * Math.min(Math.abs(dimT - dim), dt / 2.2); w.stage.light(w.stage.mode, { lamp: dim } as any); } }, press: () => { if (!frame && !input) ok(); }, out: () => w.endModal(), esc: () => { if (nearTo && frame) lean(false); else w.endModal(); },
    key: (c, d) => { if (!d) return false; if (c === 'KeyZ') { lean(!nearTo); return true; } if (frame) return false; const N = tiles().length; if (c === 'ArrowLeft' || c === 'KeyA') { if (sel) sel--; else { flip(-1, 11); return true; } } else if (c === 'ArrowRight' || c === 'KeyD') { if (sel < N - 1) sel++; else { flip(1); return true; } } else if (c === 'ArrowUp' || c === 'KeyW') sel = Math.max(0, sel - 4); else if (c === 'ArrowDown' || c === 'KeyS') sel = Math.min(N - 1, sel + 4); else return false; synthTone(700, .03, 'square', .02); draw(); return true; },
    end: () => { removeEventListener('paste', onPaste); removeEventListener('resize', size); clear(); score.duckBy('mv', false); walkman.suppress(false, 'bili'); lay.remove(); if (dim < 1) { const d0 = dim; w.tween(1.2, q => w.stage.light(w.stage.mode, { lamp: d0 + (1 - d0) * q } as any)); } w.modalCam = null; w.player.place(me0, head0, yaw0); w.player.camera(0); w.dousha.play('Idle_Loop', { fade: .2 }); o.swap?.(null); o.closed?.(); } });
  w.modalCam = setCam; setCam(cam, 0);
}
