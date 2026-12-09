// ============================================================
// 出错面板：任何没被接住的错误都直接显示在屏幕上（手机上没有控制台，截图就能看到原因）。
// 用纯 DOM 画，不依赖 React——React 整棵树崩掉时面板也能出来。
// ============================================================
import { GAME_VERSION } from '../version';

const IGNORE = /ResizeObserver loop|^Script error\.?$|AbortError|play\(\) request was interrupted|NotAllowedError/i;
let shown = 0;

const describe = (err: unknown): string => {
  if (err instanceof Error) {
    const stack = (err.stack || '').split('\n').slice(0, 6).join('\n');
    return `${err.name}: ${err.message}${stack && !stack.includes(err.message) ? '\n' + stack : stack ? '\n' + stack.split('\n').slice(1).join('\n') : ''}`;
  }
  try { return typeof err === 'string' ? err : JSON.stringify(err); } catch { return String(err); }
};

export const showCrash = (err: unknown, where: string) => {
  const text = describe(err);
  if (IGNORE.test(text)) return;
  if (++shown > 3) return;   // 连环报错只显示前几条
  // eslint-disable-next-line no-console
  console.error('[crash]', where, err);
  const box = document.createElement('div');
  box.setAttribute('data-ui', '');
  Object.assign(box.style, {
    position: 'fixed', left: '12px', right: '12px', top: '12px', zIndex: '2147483647', maxHeight: 'calc(100% - 24px)', overflow: 'auto',
    background: 'rgba(20,6,10,.96)', color: '#ffd6dc', border: '2px solid #ff5d6c', borderRadius: '8px', padding: '12px 14px',
    font: '12px/1.5 ui-monospace, Menlo, monospace', whiteSpace: 'pre-wrap', wordBreak: 'break-all', boxShadow: '0 6px 30px rgba(0,0,0,.6)',
  } as CSSStyleDeclaration);
  const build = typeof __TOY_BUILD__ !== 'undefined' && __TOY_BUILD__ ? ` · ${__TOY_BUILD__}` : '';
  const head = document.createElement('div');
  head.style.cssText = 'font-weight:bold;color:#ff8a98;margin-bottom:6px;font-size:13px';
  head.textContent = '出错了 —— 请截图发给作者';
  const body = document.createElement('div');
  body.textContent = `[${where}] ${GAME_VERSION}${build}\n${text}\n\n${navigator.userAgent}`;
  const row = document.createElement('div');
  row.style.cssText = 'display:flex;gap:10px;margin-top:10px';
  const btn = (label: string, fn: () => void) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.style.cssText = 'padding:6px 14px;border:1px solid #ff8a98;color:#ffd6dc;background:transparent;border-radius:4px;font:inherit;font-weight:bold';
    b.onclick = e => { e.stopPropagation(); fn(); };
    row.appendChild(b);
  };
  btn('继续', () => box.remove());
  btn('重新加载', () => location.reload());
  box.append(head, body, row);
  (document.body || document.documentElement).appendChild(box);
};

// ---- 「死在哪一步」：iOS 内存超限时会直接杀掉网页进程（整屏变白），JS 来不及报错。
// 关键步骤开始前往 localStorage 写一笔（同步写入，进程被杀也留得住），顺利走完再擦掉；
// 下次打开游戏时如果还留着，就说明上次是在这一步被系统关掉的。
const STAGE_KEY = 'dsh:stage';
export const markStage = (s: string) => { try { localStorage.setItem(STAGE_KEY, JSON.stringify({ s, t: Date.now() })); } catch { /* ignore */ } };
export const clearStage = (only?: string) => {
  try {
    if (only) { const v = JSON.parse(localStorage.getItem(STAGE_KEY) || 'null'); if (!v || v.s !== only) return; }
    localStorage.removeItem(STAGE_KEY);
  } catch { /* ignore */ }
};

export const installCrashReporter = () => {
  try {
    const v = JSON.parse(localStorage.getItem(STAGE_KEY) || 'null');
    if (v && v.s) {
      localStorage.removeItem(STAGE_KEY);
      const when = new Date(v.t);
      const hhmm = `${String(when.getHours()).padStart(2, '0')}:${String(when.getMinutes()).padStart(2, '0')}`;
      const show = () => showCrash(`上次游戏在「${v.s}」这一步被系统强制关闭（${hhmm}，多半是内存不够）`, 'last-run');
      if (document.body) setTimeout(show, 1500); else window.addEventListener('DOMContentLoaded', () => setTimeout(show, 1500));
    }
  } catch { /* ignore */ }
  window.addEventListener('error', e => showCrash(e.error ?? e.message, 'error'));
  window.addEventListener('unhandledrejection', e => showCrash(e.reason, 'promise'));
};
