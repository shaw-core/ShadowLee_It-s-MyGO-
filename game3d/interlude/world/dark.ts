// 咕咕街的隐藏委托「0001」：查到最后，发现那个一直来的病人就是自己。
// 没有标记、没有提示框，全靠看见的东西一件件接下去。选「忘掉」就从头再来一遍（登记簿上的次数会多一次），选「记住」才算结案。
import { V, type World } from './main';
import { DARK as D } from './texts';
import { el, openMenu, C } from './ui';
import { actorOf, headPos, mood } from './actors';
import { outdoor, saveOutdoor } from '../outdoor/state';
import { synthNoise, synthTone } from '../../../core/audio';

/** 第几步去看哪里 */
const STEP = ['', 'clinic/number', 'lab/dr3', 'agency/files', 'agency/dark', 'crema/bad', 'crema/jars', 'cell/board'];
const LAST = 8, STREET = ['gugu', 'clinic', 'office', 'lab', 'agency', 'crema'];
export const darkHint = () => { const d = outdoor().dark; return d && !d.known ? D.hint[d.s] ?? '' : ''; };
export function initDark(w: World) {
  const o = outdoor(); const on = () => !!o.dark && !o.dark.known && o.dark.s > 0; let flag = false, told = false, know2 = false, beat = 0, playing = false;
  const low = () => { synthTone(98, 1.1, 'sine', .06, 92); synthTone(103.8, 1.1, 'sine', .04, 98, .05); }, to = (s: number) => { o.dark!.s = s; saveOutdoor(); };
  /** 一句接一句的查看文字 */
  const tell = (l: readonly string[], then?: () => void) => { let t = 0; l.forEach((x, i) => { w.later(t, () => { w.card(x); if (i) low(); }); t += 1.6 + x.length * .095; }); if (then) w.later(t, then); };
  const begin = (from: 'letter' | 'slip') => { if (o.dark?.s || o.dark?.known) return false; o.dark = { ...(o.dark ?? {}), s: 1 }; w.gain('dark:note'); saveOutdoor(); if (from === 'letter') { w.home.sayBy('nanting', [D.nanting], 3.4); w.later(2.6, () => { w.card(D.letter); low(); }); } else { w.card(D.slip); low(); } return true; };
  const forward = (s: number, l: readonly string[], then?: () => void) => { to(s + 1); low(); tell(l, then); };

  w.hook = key => {
    const d = o.dark;
    if (key === 'office/folder' && !d?.s && !d?.known && (o.solved || o.met?.includes('ludis'))) { w.face(w.S.folder); w.reach(); return begin('slip'); }
    if (key === 'clinic/flags' && d?.n && !flag) { flag = true; w.face(w.S.flags); w.card(D.flag); return true; }
    if (key === 'clinic/number' && d?.known && !know2) { know2 = true; w.face(w.S.number); w.reach(); w.card(D.next); synthTone(1319, .2, 'sine', .04); synthTone(1568, .3, 'sine', .04, undefined, .18); return true; }
    if (!on()) return false; if (key === 'agency/board') { w.face(w.S.board); w.reach(); w.card(D.hint[d!.s]); return true; }
    if (STEP[d!.s] !== key) return false; const sp = key.split('/')[1]; w.face(w.S[sp]);
    switch (d!.s) {
      case 1: w.reach(); forward(1, D.number); return true;
      case 2: { const g = w.dyn('dr3'), open = !!g && g.position.z > g.userData.at[2] + .5; to(3); w.later(open ? .1 : 1.5, () => { low(); tell(D.drawer(47 + (d!.n ?? 0))); }); if (open) w.reach(); return open; }   // 关着的先照常拉开
      case 3: w.reach(); synthTone(2100, .04, 'square', .03); synthTone(1500, .05, 'square', .03, undefined, .09); synthNoise(.4, .05, 380, .8, .3); forward(3, D.files); return true;
      case 4: w.reach(); void photos(() => { to(5); tell(D.photos); }); return true;
      case 5: w.reach(); synthNoise(.3, .04, 3600, 1); forward(5, D.bad, () => { if (w.area === 'crema' && w.dyn('keeper')) w.ui.pill('「' + D.keeper + '」', 150, 3200); }); return true;
      case 6: w.reach(); synthTone(1760, .1, 'sine', .04); forward(6, D.jars); return true;
      case 7: w.reach(); synthNoise(.3, .04, 900, 1); forward(7, D.cell, () => { if (w.area === 'cell' && !o.kaoru) { w.home.sayBy('kaoru', [D.kaoruCell], 4); mood(w, 'kaoru', 'sad'); } }); return true;
    }
    return false;
  };
  w.inter('cell', 'board', .95, 'paper', () => { w.face(w.S.board); w.reach(); w.card('一块旧木板，钉得很结实。'); });

  // ---------------- 暗房：四张照片慢慢显影
  async function photos(done: () => void) {
    const root = el('', '', 'div', 'position:absolute;inset:0;z-index:48;background:radial-gradient(ellipse at 50% 40%,rgba(120,8,14,.82),rgba(24,2,6,.97));opacity:0;transition:opacity .7s;display:flex;align-items:center;justify-content:center;gap:min(2.4vw,26px);flex-wrap:wrap;padding:6vh 4vw;overflow:hidden'); w.host.appendChild(root); requestAnimationFrame(() => requestAnimationFrame(() => { root.style.opacity = '1'; })); const P: HTMLElement[] = []; let t = 0, n = 0;
    for (let i = 0; i < 4; i++) { const p = el('', `<img src="${import.meta.env.BASE_URL}interlude/dark${i}.webp" alt="" style="display:block;width:100%;aspect-ratio:4/3;object-fit:cover;filter:brightness(2.6) contrast(.05) sepia(1);transition:filter 2.6s ease-in">`, 'div', `width:${w.host.clientWidth > w.host.clientHeight ? 'min(20vw,290px)' : '40vw'};padding:10px 10px 34px;background:#e8c9c0;box-shadow:0 14px 34px rgba(0,0,0,.6);transform:rotate(${[-3.5, 2, -1.5, 4][i]}deg) translateY(${[6, -8, 10, -4][i]}px);opacity:.25;transition:opacity 1.2s`); root.appendChild(p); P.push(p); }
    const show = () => { if (n >= 4) return; const p = P[n++]; p.style.opacity = '1'; (p.firstElementChild as HTMLElement).style.filter = 'brightness(.92) contrast(1.05) sepia(.55) saturate(1.3) hue-rotate(-18deg)'; synthNoise(.5, .025, 1400, 1); synthTone(110 - n * 7, 1.4, 'sine', .05); };
    const end = () => { root.style.opacity = '0'; setTimeout(() => root.remove(), 700); done(); };
    w.setModal({ hud: false, keys: false, solo: false, calm: true, music: 'pt_basement', update: dt => { t += dt; if (n < 4 && t > .8 + n * 1.7) show(); if (t > 11.5) w.endModal(); }, press: () => { if (t > 1 && n < 4) { t = Math.max(t, .8 + n * 1.7); show(); } else if (t > 6.5 || n >= 4 && t > .8 + 4 * 1.7) w.endModal(); }, esc: () => w.endModal(), end });
  }

  // ---------------- 顶层：问她 0001 是谁
  /** 走到最后一步，院长一定在办公室 */
  const waiting = () => on() && o.dark!.s === LAST;
  function confront() {
    const a = actorOf(w, 'ludis'); if (!a || playing) return; playing = true; const h = headPos(a), at = w.me.clone(), hd = w.player.heading, yaw = w.player.yaw; let i = -1, t = 0, hold = 0, T = 0, asked = false, list: readonly string[] = D.talk, after: () => void = choose; w.stage.grade({ exp: .62, sat: .72, vig: .7, con: 1.12 }); mood(w, 'ludis', 'think'); 
    const next = () => { i++; hold = 0; if (i >= list.length) { after(); return; } const x = list[i]; if (x[0] === '#') { w.home.sayBy('ludis', [''], .01); w.card(x.slice(1)); } else { w.home.sayBy('ludis', [x], 30); a.play('Sitting_Talking_Loop', { fade: .3 }); w.later(Math.min(3, .6 + x.length * .07), () => { if (playing) a.play('Sitting_Idle_Loop', { fade: .4 }); }); } if (i % 3 === 0) low(); };
    function choose() { if (asked) return; asked = true; w.cover(c => { const go = (f: () => void) => () => { c(); f(); }; openMenu(w.host, [{ g: 'night', label: D.ask[0], c: '#fffaf0', act: go(forget) }, { g: 'eye', label: D.ask[1], c: C.CORAL, act: go(keep) }], () => { c(); asked = false; choose(); }, null); }); }
    function forget() { mood(w, 'ludis', 'happy'); list = [D.forget]; i = -1; after = () => { after = () => {}; o.dark = { s: 0, n: (o.dark?.n ?? 0) + 1 }; if (o.bag) delete o.bag['dark:note']; saveOutdoor(); flag = false; const f = el('', '', 'div', 'position:absolute;inset:0;z-index:90;background:#fff;opacity:0;transition:opacity 1.6s'); w.host.appendChild(f); requestAnimationFrame(() => requestAnimationFrame(() => { f.style.opacity = '1'; })); synthTone(880, 2.6, 'sine', .05, 1760); synthTone(660, 2.6, 'sine', .04, 1320); w.later(1.9, () => { leave(); void w.goQuiet('clinic', 'seatIn', 0).then(() => { const p = w.S.seat; w.sit(p.clone(), (w.A!.json.meta.seatRy ?? -90) * Math.PI / 180, w.S.seatIn, {}); f.style.transition = 'opacity 2.4s'; f.style.opacity = '0'; setTimeout(() => f.remove(), 2600); w.later(1.6, () => tell(D.woke)); }); }); }; next(); }
    function keep() { mood(w, 'ludis', 'wow'); list = D.keep; i = -1; after = () => { after = () => {}; o.dark = { ...(o.dark ?? { s: 0 }), s: 0, known: true }; if (o.bag) delete o.bag['dark:note']; saveOutdoor(); leave(true); w.gain('dark:file'); w.ui.pill('0001 号病历 ×1', 120, 2400); w.later(.8, () => w.coin(30)); [392, 494, 587, 784].forEach((f, k) => synthTone(f, .5, 'triangle', .05, undefined, k * .16)); }; next(); }
    function leave(stay = false) { w.home.sayBy('ludis', [''], .01); w.endModal(); if (stay) w.player.place(at, hd, yaw); }
    w.setModal({ hud: false, keys: false, solo: true, music: 'pt_basement', update: dt => { T += dt; t += dt; hold += dt; const k = Math.min(1, T / 34), s = k * k * (3 - 2 * k); w.camTo(V(h.x - 1.75 + s * .95, h.y + .1 - s * .06, h.z + .5 - s * .42), V(h.x, h.y - .06 + s * .04, h.z), 34, 3); if (t > 1.15 - s * .35) { t = 0; synthTone(56, .16, 'sine', .1 + s * .06, 40); synthTone(50, .14, 'sine', .07 + s * .05, 38, .24); } if (i >= 0 && i < list.length && hold > 2.2 + list[i].length * .13) next(); }, press: () => { if (hold > .35 && (!asked || i >= 0 && i < list.length)) next(); }, end: () => { playing = false; w.camFree(); w.stage.light(outdoor().mode); mood(w, 'ludis', 'idle'); w.dousha.object.visible = true; } });
    w.later(.7, next);
  }

  // ---------------- 气氛：查得越深，街上的客人越爱盯着你看
  w.tick('*', dt => { if (!on() || o.dark!.s < 5 || !STREET.includes(w.area)) return; for (const n of w.npcs.list) { if (n.walk) continue; const x = w.me.x - n.x, z = w.me.z - n.z; if (Math.hypot(x, z) < 8) { const a = Math.atan2(x, z); n.ry += Math.atan2(Math.sin(a - n.ry), Math.cos(a - n.ry)) * Math.min(1, dt * .9); } } if (w.modal || (beat -= dt) > 0) return; beat = 1.5; synthTone(54, .14, 'sine', .045, 40); synthTone(49, .12, 'sine', .03, 38, .25); });
  w.onEnter(id => {
    if (id === 'house' && o.kaoru && o.dark && !told && (o.dark.s === LAST || (o.dark.known && !o.dark.k))) { told = true; const k = !!o.dark.known; let n = 0;
      // 等她真的在客厅里、手边没别的事，再开口；这趟没碰上就下次回家再说
      const tell = () => { if (w.area !== 'house') return; if (w.modal || !actorOf(w, 'kaoru')?.object.visible) { if (n++ < 40) w.later(2, tell); return; } if (k) { o.dark!.k = true; saveOutdoor(); } w.home.sayBy('kaoru', [k ? D.kaoruKnow : D.kaoruHome], 4.5); }; w.later(3.2, tell);
    } else if (id !== 'house') told = false;
  });
  const extra = new Set<string>();
  return { begin, waiting, confront, /** 结案以后，他们会多说一句 */ line: (who: string) => { if (!o.dark?.known || extra.has(who)) return null; extra.add(who); return ({ nanting: D.nantingKnow, ling: D.lingKnow, ludis: D.ludisKnow } as Record<string, string>)[who] ?? null; } };
}
