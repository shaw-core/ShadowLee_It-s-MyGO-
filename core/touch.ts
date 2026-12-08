// ============================================================
// 触屏支持：手机 / 平板上显示虚拟按键。
// 游戏各处只认键盘（e.code），虚拟按键就直接往 window 派发同样的键盘事件，游戏逻辑一行不用改。
// 调试：网址加 ?touch=1 强制显示，?touch=0 强制隐藏。
// ============================================================
const q = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('touch') : null;

export const isTouch: boolean =
  q === '1' ? true : q === '0' ? false :
  typeof window !== 'undefined' && (
    // 主要输入是手指（手机 / 平板）才算；带触屏的笔记本主要输入是鼠标，不显示虚拟按键
    typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches
  );

const held = new Set<string>();
const fire = (type: 'keydown' | 'keyup', code: string, repeat = false) => {
  const key = code.startsWith('Key') ? code.slice(3).toLowerCase() : code === 'Space' ? ' ' : code;
  window.dispatchEvent(new KeyboardEvent(type, { code, key, repeat, bubbles: true, cancelable: true }));
};
/** 按下（重复调用不会重复触发） */
export const press = (code: string) => { if (held.has(code)) return; held.add(code); fire('keydown', code); };
/** 松开 */
export const release = (code: string) => { if (!held.delete(code)) return; fire('keyup', code); };
/** 点一下 */
export const tap = (code: string) => { press(code); release(code); };
/** 全部松开（切页面 / 暂停时） */
export const releaseAll = () => { [...held].forEach(release); };

if (typeof window !== 'undefined') {
  window.addEventListener('blur', releaseAll);
  document.addEventListener('visibilitychange', () => { if (document.hidden) releaseAll(); });
  if (isTouch) document.documentElement.classList.add('touch');
}

/** 教学提示里写的是键盘按键；触屏上换成虚拟按键的说法 */
const TOUCH_TEXT: Record<string, string> = {
  '← → / A D  移动': '左下摇杆  移动',
  '空格  跳跃（按住跳得更高）': '「跳」  跳跃（按住跳得更高）',
  'Q  切换次元': '「图层」  切换次元',
  'WASD 移动 · 拖动鼠标转视角 · 空格跳跃': '左下摇杆移动 · 拖动屏幕转视角 · 「跳」跳跃',
  '按 Q 切换到线框层！': '按「图层」切换到线框层！',
};
export const touchText = (s: string) => (isTouch && TOUCH_TEXT[s]) || s;
