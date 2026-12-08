// ============================================================
// 手机强制横屏
// 游戏是横版的，但 B 站 Toy 的页面在手机上是竖着的（手机锁了方向时也转不过来）。
// 做法：手机上外层页面只当一个「壳」，把游戏放进一个横向尺寸的 iframe 里；
//   · 手机竖着拿：iframe 转 90°，玩家把手机横过来就是正的
//   · 手机横着拿：iframe 不转，铺满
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
  Object.assign(f.style, { position: 'fixed', top: '0', left: '0', border: '0', display: 'block', transformOrigin: '0 0' } as CSSStyleDeclaration);
  document.body.appendChild(f);

  const layout = () => {
    const W = window.innerWidth, H = window.innerHeight;
    if (H > W) {   // 竖着拿：转过来
      f.style.width = `${H}px`; f.style.height = `${W}px`;
      f.style.transform = `translateX(${W}px) rotate(90deg)`;
    } else {
      f.style.width = `${W}px`; f.style.height = `${H}px`;
      f.style.transform = 'none';
    }
  };
  layout();
  window.addEventListener('resize', layout);
  window.addEventListener('orientationchange', () => setTimeout(layout, 120));
  // 让 iframe 拿到焦点，声音和按键都在里面
  f.addEventListener('load', () => { try { f.contentWindow?.focus(); } catch { /* ignore */ } });
};
