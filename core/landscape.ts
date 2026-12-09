// ============================================================
// 手机强制横屏
// 游戏是横版的，但 B 站 Toy 的页面在手机上是竖着的（手机锁了方向时也转不过来）。
// 做法：手机上外层页面只当一个「壳」，把游戏放进一个横向尺寸的 iframe 里；
//   · 手机竖着拿：iframe 转 90°，玩家把手机横过来就是正的
//   · 手机横着拿：iframe 不转
//   · 两种情况都四周留边、整体缩小，避开 Toy 页面自己盖在四角的按钮
// iframe 里的游戏永远看到的是横屏尺寸（vh / vw / innerWidth 都对），游戏代码一行不用改；
// 转手机只是改 iframe 的样式，游戏不会重新加载、进度不丢。
// ============================================================
export const IN_FRAME = typeof location !== 'undefined' && new URLSearchParams(location.search).has('lsframe');

export const mountLandscapeShell = () => {
  const url = new URL(location.href);
  url.searchParams.set('lsframe', '1');
  document.documentElement.style.background = '#FEF7CD';
  document.body.style.margin = '0';
  document.body.style.overflow = 'hidden';
  document.getElementById('root')?.remove();

  const f = document.createElement('iframe');
  f.src = url.toString();
  f.title = '李豆沙的次元冲刺';
  f.allow = 'autoplay; fullscreen; microphone';   // 第二章的「语音」要用麦克风
  Object.assign(f.style, {
    position: 'fixed', top: '0', left: '0', border: '0', display: 'block', transformOrigin: '0 0',
    borderRadius: '14px', boxShadow: '0 0 0 3px #1e3a8a, 6px 6px 0 3px rgba(30,58,138,.35)', background: '#FEF7CD',
  } as CSSStyleDeclaration);
  // 背景：和主菜单一样的网点
  document.body.style.background = '#FEF7CD radial-gradient(rgba(30,58,138,.10) 1.2px, transparent 1.4px) 0 0 / 14px 14px';
  document.body.style.height = '100vh';
  document.body.appendChild(f);

  // 留边 + 整体缩小：Toy 页面自己的按钮会盖在屏幕四角，游戏画面缩进中间，不铺满
  const PAD_X = 0.075, PAD_Y = 0.11;   // 占横屏宽 / 高的比例
  const DESIGN_H = 440;                // 游戏里按这个高度排版（不够就整体缩小），手机上看起来更从容
  let full = false;   // 全屏演出：不留边、不描边，铺满整个手机屏幕
  const layout = () => {
    const W = window.innerWidth, H = window.innerHeight;
    const rotated = H > W;
    const LW = Math.max(W, H), LH = Math.min(W, H);           // 横过来看的宽高
    const px = full ? 0 : Math.round(LW * PAD_X), py = full ? 0 : Math.round(LH * PAD_Y);
    f.style.borderRadius = full ? '0' : '14px';
    f.style.boxShadow = full ? 'none' : '0 0 0 3px #1e3a8a, 6px 6px 0 3px rgba(30,58,138,.35)';
    document.body.style.backgroundColor = full ? '#000' : '#FEF7CD';
    const aw = LW - px * 2, ah = LH - py * 2;
    const k = Math.min(1, ah / DESIGN_H);
    f.style.width = `${Math.round(aw / k)}px`; f.style.height = `${Math.round(ah / k)}px`;
    f.style.transform = `${rotated ? `translateX(${W}px) rotate(90deg) ` : ''}translate(${px}px, ${py}px) scale(${k})`;
  };
  layout();
  window.addEventListener('resize', layout);
  // 给 iframe 里的游戏用（同源）：标题页的警告 / 禁止进入 / 电视头终端演出要铺满整个屏幕
  (window as any).__lsShell = { setFull: (on: boolean) => { if (full === on) return; full = on; layout(); } };
  window.addEventListener('orientationchange', () => setTimeout(layout, 120));
  // 让 iframe 拿到焦点，声音和按键都在里面
  f.addEventListener('load', () => { try { f.contentWindow?.focus(); } catch { /* ignore */ } });
};

/** 游戏里调用：让手机外壳把游戏画面铺满整个屏幕（去掉留边和描边）/ 恢复。电脑上什么都不做 */
export const setShellFullscreen = (on: boolean) => {
  if (!IN_FRAME) return;
  try { (window.parent as any).__lsShell?.setFull(on); } catch { /* 跨域：忽略 */ }
};
