// 厕所大战的界面样式：斜切色块 + 大字 + 半调网点。颜色和间章主界面一致（world/ui.ts 的 C）。
import { C } from './world/ui';
import { synthTone } from '../../core/audio';

const CSS = `
.dk{position:absolute;inset:0;font-family:"Klee One","KaiTi",system-ui,sans-serif;user-select:none;color:${C.CREAM}}
.dk *{box-sizing:border-box}
.dk-pan{position:absolute;inset:0;z-index:10;pointer-events:auto;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:20px;overflow:auto;padding:18px;background:radial-gradient(circle,rgba(255,79,109,.32) 1.6px,transparent 2px) 0 0/11px 11px,linear-gradient(112deg,rgba(28,21,48,.94) 0 34%,rgba(47,30,92,.82) 34% 67%,rgba(28,21,48,.9) 67%);animation:vfade .18s}
.dk-pan>.t{display:flex;align-items:center;font:900 clamp(24px,3.4vw,40px)/1 "Klee One",system-ui;letter-spacing:.04em;color:${C.INK};background:${C.LEMON};padding:12px 34px 13px 30px;clip-path:polygon(14px 0,100% 5px,calc(100% - 16px) 100%,0 calc(100% - 4px));transform:rotate(-2deg);animation:dkSlam .26s both}
.dk-row{display:flex;gap:20px;flex-wrap:wrap;justify-content:center;max-width:100%}
.dk-card{position:relative;width:172px;min-height:224px;padding:16px 13px 13px;display:flex;flex-direction:column;align-items:center;gap:7px;cursor:pointer;color:${C.INK};background:${C.CREAM};clip-path:polygon(10px 0,100% 6px,calc(100% - 8px) 100%,0 calc(100% - 9px));transition:transform .12s,background .12s;animation:dkCard .3s both}
.dk-card::before{content:"";position:absolute;left:0;right:0;top:0;height:46px;background:var(--c);clip-path:polygon(0 0,100% 0,100% 62%,0 100%);z-index:0}
.dk-card>*{position:relative;z-index:1}
.dk-card>img{filter:drop-shadow(3px 3px 0 rgba(28,21,48,.3))}
.dk-wrap{filter:drop-shadow(7px 8px 0 rgba(10,6,24,.75));transition:filter .12s}
.dk-wrap:hover{filter:drop-shadow(10px 12px 0 ${C.CORAL});z-index:2}
.dk-wrap:hover .dk-card{transform:translate(-3px,-10px) rotate(-1.6deg);background:#fff}
.dk-row .dk-wrap:nth-child(2) .dk-card{animation-delay:.05s}.dk-row .dk-wrap:nth-child(3) .dk-card{animation-delay:.1s}.dk-row .dk-wrap:nth-child(4) .dk-card{animation-delay:.15s}.dk-row .dk-wrap:nth-child(n+5) .dk-card{animation-delay:.2s}
.dk-btn{cursor:pointer;pointer-events:auto;border:0;display:inline-flex;align-items:center;justify-content:center;gap:10px;font:900 17px "Klee One",system-ui;color:${C.INK};background:${C.CREAM};padding:10px 30px;clip-path:polygon(10px 0,100% 3px,calc(100% - 10px) 100%,0 calc(100% - 3px));transition:transform .1s,background .1s}
.dk-btn:hover{background:${C.LEMON};transform:translateX(4px) scale(1.04)}
.dk-title{position:absolute;left:4.6%;top:7%;display:flex;align-items:flex-end;pointer-events:none}
.dk-title>b{display:grid;place-items:center;width:clamp(70px,9.4vw,138px);height:clamp(80px,10.6vw,154px);font:900 clamp(50px,7.4vw,106px)/1 "Klee One",system-ui;margin-right:-10px;filter:drop-shadow(7px 8px 0 rgba(10,6,24,.8));animation:dkSlam .4s both}
.dk-title>b>i{font-style:normal;display:grid;place-items:center;width:100%;height:100%}
.dk-vs{position:absolute;left:6%;top:calc(7% + clamp(96px,11.9vw,172px));display:flex;align-items:center;background:${C.INK};color:${C.CREAM};font:900 clamp(15px,1.7vw,23px) "Klee One",system-ui;padding:8px 34px 9px 24px;clip-path:polygon(0 0,100% 4px,calc(100% - 18px) 100%,8px calc(100% - 3px));animation:dkIn .4s .12s both}
.dk-vs em{font-style:normal;color:${C.CORAL};margin:0 12px;font-size:1.25em}
.dk-rec{position:absolute;left:6%;top:calc(7% + clamp(148px,16vw,226px));display:flex;gap:10px;font:900 15px system-ui;animation:dkIn .4s .18s both}
.dk-rec span{background:rgba(28,21,48,.78);padding:4px 16px;transform:skewX(-12deg)}
.dk-menu{position:absolute;right:0;bottom:7%;display:flex;flex-direction:column;align-items:flex-end;gap:9px}
.dk-mi{position:relative;cursor:pointer;display:flex;align-items:center;width:min(76vw,330px);height:48px;padding:0 26px 0 40px;font:900 20px "Klee One",system-ui;color:${C.CREAM};background:${C.INK};clip-path:polygon(22px 0,100% 0,100% 100%,0 100%);transition:width .14s,background .14s,color .14s;animation:dkMenu .34s both}
.dk-mi.big{height:76px;width:min(86vw,410px);font-size:36px;letter-spacing:.12em;background:${C.CORAL}}
.dk-mi::after{content:"";position:absolute;right:0;top:0;bottom:0;width:8px;background:var(--c,${C.CORAL})}
.dk-mi:hover{width:min(84vw,382px);background:${C.LEMON};color:${C.INK}}.dk-mi.big:hover{width:min(92vw,470px)}
.dk-diff{display:flex;gap:0;padding-right:20px;animation:dkMenu .34s .06s both}
.dk-diff>div{cursor:pointer;padding:6px 17px;font:900 15px "Klee One",system-ui;background:rgba(28,21,48,.86);color:rgba(255,246,230,.75);clip-path:polygon(9px 0,100% 0,calc(100% - 9px) 100%,0 100%);margin-left:-5px;transition:transform .1s}
.dk-diff>div span{font:800 9px system-ui;margin-left:4px;opacity:.8}.dk-diff>div:hover{transform:translateY(-3px)}
.dk-diff>div.on{background:var(--c);color:#fff;transform:translateY(-4px) scale(1.08)}
.dk-tip{max-width:min(80vw,470px);text-align:right;padding:5px 24px 5px 22px;background:rgba(28,21,48,.72);font:700 13px/1.5 system-ui;clip-path:polygon(10px 0,100% 0,100% 100%,0 100%)}
.dk-box{display:flex;flex-direction:column;align-items:center;gap:14px;background:${C.CREAM};color:${C.INK};padding:26px 34px 24px;max-width:min(94vw,700px);max-height:80vh;overflow:auto;font:15px/1.65 "Klee One",system-ui;clip-path:polygon(14px 0,100% 8px,calc(100% - 12px) 100%,0 calc(100% - 10px));animation:dkCard .26s both}
.dk-live{display:flex;align-items:center;gap:9px;height:44px;padding:0 26px 0 20px;background:${C.INK};font:900 22px system-ui;clip-path:polygon(0 0,100% 0,calc(100% - 15px) 100%,0 100%)}
.dk-live>u{width:12px;height:12px;border-radius:50%;background:${C.CORAL};animation:vpulse 1s infinite}
.dk-hp{display:flex;align-items:center;gap:1px;height:36px;margin:0 0 0 -9px;padding:0 20px 0 18px;background:${C.CORAL};clip-path:polygon(12px 0,100% 0,calc(100% - 12px) 100%,0 100%)}
.dk-coin{display:flex;align-items:center;gap:5px;height:30px;margin-left:-6px;padding:0 20px 0 18px;background:${C.LEMON};color:${C.INK};font:900 16px system-ui;clip-path:polygon(10px 0,100% 0,calc(100% - 10px) 100%,0 100%)}
.dk-slot{position:relative;width:62px;height:56px;display:grid;place-items:center;background:${C.INK};clip-path:polygon(9px 0,100% 0,calc(100% - 9px) 100%,0 100%)}
.dk-slot.on{background:${C.CREAM}}
.dk-k{position:absolute;left:-3px;top:-12px;z-index:2;min-width:24px;height:22px;padding:0 6px;display:grid;place-items:center;background:${C.LEMON};color:${C.INK};font:900 13px system-ui;transform:skewX(-10deg);box-shadow:2px 2px 0 ${C.INK}}
.dk-tap{pointer-events:auto;touch-action:none;cursor:pointer;transition:transform .08s}.dk-tap:active{transform:scale(.9)}.dk-sw{min-width:62px;padding:8px 12px;text-align:center;background:${C.INK};color:${C.CREAM};font:900 13px/18px system-ui;clip-path:polygon(7px 0,100% 0,calc(100% - 7px) 100%,0 100%)}.dk-sw.on{background:${C.LEMON};color:${C.INK}}
@media (max-aspect-ratio:1/1){.dk-bd{bottom:100px!important}}
.dk-l{margin-top:3px;text-align:center;font:800 11px/17px system-ui;background:rgba(28,21,48,.72);transform:skewX(-10deg);padding:0 4px}
.dk-boss{display:flex;align-items:center;gap:0;width:100%}
.dk-boss .av{width:50px;height:50px;flex-shrink:0;background:${C.INK};clip-path:polygon(8px 0,100% 0,calc(100% - 8px) 100%,0 100%);display:grid;place-items:center;overflow:hidden;margin-right:-7px;z-index:1}
.dk-boss .av>div,.dk-boss .av>img{width:100%;height:100%;object-fit:cover}
.dk-boss .bar{position:relative;flex:1;height:22px;background:rgba(28,21,48,.88);clip-path:polygon(8px 0,100% 0,calc(100% - 8px) 100%,0 100%);overflow:hidden}
.dk-boss .bar>i{position:absolute;left:0;top:3px;bottom:3px;background:linear-gradient(90deg,var(--c),#fff6);background-color:var(--c);transition:width .1s}
.dk-boss .bar>b{position:absolute;left:18px;top:0;line-height:22px;font:900 13px/22px system-ui;text-shadow:0 1px 2px #000}
.dk-boss .tm{min-width:50px;text-align:center;font:900 30px/1 system-ui;font-style:italic;text-shadow:3px 3px 0 ${C.INK};margin-left:4px}
.dk-spell{position:absolute;right:0;top:62px;display:flex;align-items:center;gap:9px;background:linear-gradient(90deg,transparent,rgba(28,21,48,.86) 22%);padding:5px 20px 5px 60px;font:900 17px "Klee One",system-ui;border-bottom:3px solid ${C.CORAL};z-index:3}
.dk-cut{position:absolute;inset:0;overflow:hidden;animation:dkCutOut 1.6s both}
.dk-cut .band{position:absolute;left:-10%;right:-10%;top:9%;height:27%;transform:rotate(-4deg);background:${C.INK};border-top:7px solid var(--c);border-bottom:7px solid ${C.LEMON};overflow:hidden;animation:dkBand .32s cubic-bezier(.2,1.3,.4,1) both}
.dk-cut .band::before{content:"";position:absolute;inset:0;background:radial-gradient(circle,var(--c) 1.8px,transparent 2.4px) 0 0/13px 13px;opacity:.5}
.dk-cut .pic{position:absolute;left:9%;top:-12%;height:150%;aspect-ratio:.8;background-size:cover;background-position:50% 12%;transform:rotate(7deg);clip-path:polygon(14% 0,100% 0,86% 100%,0 100%);animation:dkPic 1.6s both}
.dk-cut .nm{position:absolute;right:13%;top:50%;transform:translateY(-50%);text-align:right;font:900 clamp(26px,4.4vw,56px)/1.12 "Klee One",system-ui;text-shadow:5px 5px 0 var(--d);white-space:nowrap;animation:dkNm 1.6s both}
.dk-cut .nm small{display:block;font:900 .42em system-ui;color:${C.LEMON};text-shadow:none;margin-bottom:.35em}
.dk-act{position:absolute;left:0;right:0;top:36%;text-align:center;animation:dkCutOut 1.7s both}
.dk-act b{display:inline-block;background:${C.CORAL};color:#fff;font:900 clamp(34px,5.6vw,68px)/1.1 "Klee One",system-ui;padding:12px 60px;transform:rotate(-3deg);clip-path:polygon(20px 0,100% 8px,calc(100% - 24px) 100%,0 calc(100% - 8px));animation:dkSlam .3s both}
.dk-act i{display:inline-block;font:900 18px system-ui;font-style:normal;background:${C.INK};padding:7px 26px;transform:rotate(-3deg) translate(70px,-6px);clip-path:polygon(8px 0,100% 0,calc(100% - 8px) 100%,0 100%);animation:dkIn .3s .14s both}
.dk-combo{font:900 italic 46px/1 system-ui;text-shadow:4px 4px 0 ${C.INK};color:${C.LEMON};text-align:right}.dk-combo small{display:block;font:900 13px system-ui;color:${C.CREAM};letter-spacing:.2em}
.dk-say{position:absolute;left:50%;top:86px;transform:translateX(-50%) rotate(-.6deg);display:flex;align-items:center;gap:14px;background:${C.CREAM};color:${C.INK};padding:12px 28px 13px 22px;font:700 17px/1.5 "Klee One",system-ui;z-index:8;max-width:min(84vw,700px);clip-path:polygon(10px 3px,100% 0,calc(100% - 12px) 100%,0 calc(100% - 4px))}
@keyframes dkSlam{0%{transform:scale(1.9) rotate(7deg);opacity:0}70%{transform:scale(.95) rotate(-3deg);opacity:1}100%{opacity:1}}
@keyframes dkCard{0%{transform:translateY(60px) rotate(5deg);opacity:0}}
@keyframes dkIn{0%{transform:translateX(-60px);opacity:0}}
@keyframes dkMenu{0%{transform:translateX(110%)}}
@keyframes dkBand{0%{transform:rotate(-4deg) scaleY(0)}}
@keyframes dkPic{0%{translate:-60vw 0}16%{translate:0 0}84%{translate:2vw 0}100%{translate:80vw 0}}
@keyframes dkNm{0%{translate:70vw 0}18%{translate:0 0}84%{translate:-2vw 0}100%{translate:-90vw 0;opacity:0}}
@keyframes dkCutOut{0%,86%{opacity:1}100%{opacity:0}}
/* 矮窗口、手机横屏：整张面板等比缩小，标题和按钮都留在画面里 */
@media (max-height:760px){.dk-pan{zoom:.86}}@media (max-height:640px){.dk-pan{zoom:.76}}@media (max-height:540px){.dk-pan{zoom:.66}}@media (max-height:460px){.dk-pan{zoom:.6}.dk-menu{zoom:.74}}
@media (max-width:760px){.dk-card{width:142px;min-height:190px;font-size:12px}.dk-boss .tm{font-size:22px;min-width:36px}.dk-spell{font-size:13px;top:104px}.dk-slot{width:50px;height:46px}.dk-slot img{width:28px!important}}
`;
export function dkStyles() { if (document.getElementById('dk-css')) return; const s = document.createElement('style'); s.id = 'dk-css'; s.textContent = CSS; document.head.appendChild(s); }
const mk = (p: HTMLElement, cls: string, html = '') => { const d = document.createElement('div'); d.className = cls; if (html) d.innerHTML = html; p.appendChild(d); return d; };
/** 全屏选择面板 + 一条大标题 */
export function panel(root: HTMLElement, title: string) { const o = mk(root, 'dk-pan'); o.style.zIndex = '10'; const t = title ? mk(o, 't', title) : null; return { ov: o, title: t!, row: () => mk(o, 'dk-row') }; }
/** 斜切卡片：外面包一层放投影 */
export function card(row: HTMLElement, color: string, html: string, on: (() => void) | null, dim = 1) { const w = mk(row, 'dk-wrap'), c = mk(w, 'dk-card', html); c.style.setProperty('--c', color); w.style.opacity = String(dim); if (on) { w.addEventListener('mouseenter', () => synthTone(1200, .03, 'triangle', .02)); c.addEventListener('click', on); } else c.style.cursor = 'default'; return w; }
export function button(p: HTMLElement, label: string, on: () => void) { const b = mk(p, 'dk-btn', label); b.addEventListener('mouseenter', () => synthTone(1200, .03, 'triangle', .02)); b.addEventListener('click', on); return b; }
/** 符卡宣言：斜带 + 头像 + 卡名 */
export const cutin = (name: string, who: string, pic: string, c = '#ff4f6d', d = '#2f6bff') => `<div class="dk-cut" style="--c:${c};--d:${d}"><div class="band"><div class="pic" style="background-color:${c};background-image:url(${pic})"></div><div class="nm"><small>${who}</small>${name}</div></div></div>`;
export const TITLE = (() => { const S = [[C.CORAL, '#fff', -6, 0], [C.CREAM, C.INK, 4, 14], [C.LEMON, C.INK, -3, -4], [C.COBALT, '#fff', 6, 10]] as const, P = ['8% 0,100% 6%,92% 100%,0 94%', '0 8%,94% 0,100% 92%,8% 100%', '4% 4%,96% 0,100% 96%,0 100%', '0 0,100% 9%,90% 100%,7% 91%']; return `<div class="dk-title">${[...'厕所大战'].map((ch, i) => `<b style="animation-delay:${i * .07}s;translate:0 ${S[i][3]}px"><i style="background:${S[i][0]};color:${S[i][1]};rotate:${S[i][2]}deg;clip-path:polygon(${P[i]})">${ch}</i></b>`).join('')}</div>`; })();
