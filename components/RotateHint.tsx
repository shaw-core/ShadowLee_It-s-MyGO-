// 手机竖着拿的时候，提示横过来玩（游戏是横版的）
import React, { useEffect, useState } from 'react';
import { isTouch } from '../core/touch';

const portrait = () => typeof window !== 'undefined' && window.innerHeight > window.innerWidth * 1.05;

const RotateHint: React.FC = () => {
  const [on, setOn] = useState(portrait);
  const [dismissed, setDismissed] = useState(false);
  useEffect(() => {
    const f = () => setOn(portrait());
    window.addEventListener('resize', f); window.addEventListener('orientationchange', f);
    return () => { window.removeEventListener('resize', f); window.removeEventListener('orientationchange', f); };
  }, []);
  if (!isTouch || !on || dismissed) return null;
  return (
    <div className="fixed inset-0 z-[200] bg-paper flex flex-col items-center justify-center gap-5 p-8 text-center select-none">
      <div className="text-6xl" style={{ animation: 'rotate-phone 1.8s ease-in-out infinite' }}>📱</div>
      <div className="font-display text-3xl text-dou" style={{ WebkitTextStroke: '6px #fff', paintOrder: 'stroke fill', filter: 'drop-shadow(3px 3px 0 #f9a8d4)' }}>请把手机横过来</div>
      <p className="text-sm text-ink/70 leading-relaxed">李豆沙要在横着的画面里才跑得开～<br />记得打开声音，体验更好。</p>
      <button className="btn px-4 py-1.5 text-sm" onClick={() => setDismissed(true)}>就这样玩</button>
      <style>{`@keyframes rotate-phone { 0%, 20% { transform: rotate(0deg); } 50%, 80% { transform: rotate(-90deg); } 100% { transform: rotate(0deg); } }`}</style>
    </div>
  );
};
export default RotateHint;
