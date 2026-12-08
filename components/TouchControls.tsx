// ============================================================
// 触屏虚拟按键（只在手机 / 平板上出现，见 core/touch.ts）
//  · 左下：浮动摇杆（2d = ← → ↓，3d = WASD）
//  · 右下：动作按钮，由调用方给（大按钮放最右下，小按钮排成弧形）
// 按键只是往 window 派发键盘事件，游戏里原来的键盘逻辑照常工作。
// 带 data-ui：档案馆那种「在窗口任意位置拖动转视角」的场景会跳过这里。
// ============================================================
import React, { useEffect, useRef, useState } from 'react';
import { isTouch, press, release, releaseAll } from '../core/touch';

export interface TouchButton {
  code: string;          // 对应的键盘 code，如 'Space'、'KeyQ'
  label: string;
  big?: boolean;
  color?: 'blue' | 'pink' | 'ink' | 'violet';
}

const COLORS = {
  blue: { bg: 'rgba(219,234,254,.82)', border: '#1e3a8a', text: '#1e3a8a' },
  pink: { bg: 'rgba(252,231,243,.82)', border: '#9d174d', text: '#9d174d' },
  ink: { bg: 'rgba(255,255,255,.82)', border: '#16182a', text: '#16182a' },
  violet: { bg: 'rgba(237,233,254,.82)', border: '#6d28d9', text: '#6d28d9' },
};

/** 一个按住生效、松开结束的按钮（手指滑出去也算松开） */
const Key: React.FC<{ b: TouchButton; size: number; dark?: boolean }> = ({ b, size, dark }) => {
  const c = dark ? { bg: 'rgba(0,0,0,.55)', border: 'rgba(255,255,255,.75)', text: '#fff' } : COLORS[b.color ?? 'ink'];
  const down = (e: React.PointerEvent) => {
    e.preventDefault(); e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    (e.currentTarget as HTMLElement).dataset.on = '1';
    press(b.code);
  };
  const up = (e: React.PointerEvent) => {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).dataset.on = '';
    release(b.code);
  };
  return (
    <button
      onPointerDown={down} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up}
      onContextMenu={e => e.preventDefault()}
      className="touch-key grid place-items-center rounded-full font-display select-none pointer-events-auto"
      style={{ width: size, height: size, background: c.bg, border: `3px solid ${c.border}`, color: c.text,
               fontSize: b.big ? 26 : 17, lineHeight: 1.05, boxShadow: `3px 3px 0 0 ${c.border}` }}
      aria-label={b.label}>
      <span className="relative">
        {b.label}
        {/^Key[A-Z]$/.test(b.code) && (
          <span className="absolute -top-3 -right-3 text-[10px] font-mono font-bold leading-none px-1 rounded" style={{ background: c.border, color: dark ? '#000' : '#fff' }}>{b.code.slice(3)}</span>
        )}
      </span>
    </button>
  );
};

/** 浮动摇杆：在左下区域任意位置按下，摇杆就出现在手指下面。
 *  3d：推动方向 = W/A/S/D；2d：左右 = ← →，往下 = ↓（往上不做事，跳用右边的按钮） */
const Stick: React.FC<{ axes: '2d' | '3d'; dark?: boolean }> = ({ axes, dark }) => {
  const zone = useRef<HTMLDivElement>(null);
  const id = useRef<number | null>(null);
  const origin = useRef({ x: 0, y: 0 });
  const [pos, setPos] = useState<{ x: number; y: number; kx: number; ky: number } | null>(null);
  const R = 66;   // 手机上整体会缩小约 0.7 倍（见 core/landscape.ts），这里按缩小前的尺寸给
  const K = axes === '3d'
    ? { l: 'KeyA', r: 'KeyD', u: 'KeyW', d: 'KeyS' }
    : { l: 'ArrowLeft', r: 'ArrowRight', u: '', d: 'ArrowDown' };
  const apply = (dx: number, dy: number) => {
    const d = Math.hypot(dx, dy), k = d > R ? R / d : 1;
    const x = dx * k, y = dy * k, t = R * 0.32;
    (x < -t ? press : release)(K.l); (x > t ? press : release)(K.r);
    if (K.u) (y < -t ? press : release)(K.u);
    // 2D 的「下」要推得更明显才算，免得左右跑的时候误触下穿平台
    (y > (axes === '2d' ? R * 0.7 : t) ? press : release)(K.d);
    return { x, y };
  };
  const local = (e: React.PointerEvent) => { const r = zone.current!.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const down = (e: React.PointerEvent) => {
    e.preventDefault(); e.stopPropagation();
    if (id.current !== null) return;
    id.current = e.pointerId; zone.current!.setPointerCapture(e.pointerId);
    const p = local(e); origin.current = p; setPos({ x: p.x, y: p.y, kx: 0, ky: 0 });
  };
  const move = (e: React.PointerEvent) => {
    if (e.pointerId !== id.current) return;
    e.stopPropagation();
    const p = local(e), o = origin.current;
    const k = apply(p.x - o.x, p.y - o.y);
    setPos({ x: o.x, y: o.y, kx: k.x, ky: k.y });
  };
  const up = (e: React.PointerEvent) => {
    if (e.pointerId !== id.current) return;
    id.current = null; apply(0, 0); setPos(null);
  };
  const ring = dark ? 'rgba(255,255,255,.75)' : '#1e3a8a';
  // 没按的时候在左下角留一个淡淡的摇杆，告诉玩家这里可以按
  const show = pos ?? { x: 24 + R + 20, y: -1, kx: 0, ky: 0 };
  return (
    <div ref={zone} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up}
         className="absolute left-0 bottom-0 pointer-events-auto" style={{ width: '42%', height: '62%', touchAction: 'none' }}
         aria-label="移动摇杆">
      <div className="absolute rounded-full" style={{
        width: R * 2 + 36, height: R * 2 + 36,
        left: show.x - R - 18, top: show.y < 0 ? undefined : show.y - R - 18, bottom: show.y < 0 ? 'max(14px, env(safe-area-inset-bottom))' : undefined,
        background: dark ? 'rgba(0,0,0,.35)' : 'rgba(255,255,255,.45)', border: `3px dashed ${ring}`, opacity: pos ? 1 : 0.6,
      }}>
        <div className="absolute left-1/2 top-1/2 w-[70px] h-[70px] -ml-[35px] -mt-[35px] rounded-full"
             style={{ transform: `translate(${show.kx}px, ${show.ky}px)`, background: dark ? 'rgba(255,255,255,.85)' : '#fbcfe8', border: `3px solid ${ring}`, boxShadow: `2px 2px 0 0 ${ring}` }} />
        {axes === '2d' && !pos && (
          <div className="absolute inset-0 flex items-center justify-between px-2 text-xs font-bold" style={{ color: ring }}><span>◀</span><span>▶</span></div>
        )}
      </div>
    </div>
  );
};

const TouchControls: React.FC<{
  layout: '2d' | '3d';
  buttons: TouchButton[];
  hidden?: boolean;
  dark?: boolean;
}> = ({ layout, buttons, hidden, dark }) => {
  // 隐藏（暂停、对话、离开场景）时松开所有按住的键，免得角色自己一直走
  useEffect(() => { if (hidden) releaseAll(); }, [hidden]);
  useEffect(() => () => releaseAll(), []);
  if (!isTouch || hidden) return null;

  const big = buttons.filter(b => b.big), small = buttons.filter(b => !b.big);
  return (
    <div data-ui className="touch-controls fixed inset-0 z-30 pointer-events-none select-none"
         style={{ paddingLeft: 'max(16px, env(safe-area-inset-left))', paddingRight: 'max(16px, env(safe-area-inset-right))', paddingBottom: 'max(14px, env(safe-area-inset-bottom))' }}>
      {/* 左下：摇杆 */}
      <Stick axes={layout} dark={dark} />
      {/* 右下：动作。大按钮（跳）在最右下，小按钮排成弧形在它左上方 */}
      <div className="absolute bottom-0 right-0" style={{ padding: 'inherit' }}>
        <div className="relative" style={{ width: 250, height: 230 }}>
          {big.map(b => (
            <div key={b.code} className="absolute right-0 bottom-0"><Key b={b} size={100} dark={dark} /></div>
          ))}
          {small.map((b, i) => {
            // 从正左到正上，均匀分在一段圆弧上
            const n = small.length, a = Math.PI * (n === 1 ? 0.25 : (i / (n - 1)) * 0.5);
            const r = 134;
            return (
              <div key={b.code} className="absolute" style={{ right: 50 + Math.cos(a) * r - 33, bottom: 50 + Math.sin(a) * r - 33 }}>
                <Key b={b} size={66} dark={dark} />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default TouchControls;
