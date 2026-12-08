// ============================================================
// 「喊话」卡片：麦克风用不了时（手机 / Toy 里权限被拒 / 浏览器不支持语音识别）的替代方式。
// 填空「我要和 ＿＿ 结婚！」，按三次「喊！」——空里填什么还是谜题本身，这里不给答案。
// 判定和语音一样用 matchChant（同音字也算）。
// ============================================================
import React, { useEffect, useRef, useState } from 'react';
import { matchChant } from '../core/voice';
import { sfx } from '../core/audio';

const ChantInput: React.FC<{ onComplete: () => void; onClose: () => void; note?: string }> = ({ onComplete, onClose, note }) => {
  const [name, setName] = useState('');
  const [count, setCount] = useState(0);
  const [shake, setShake] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { setTimeout(() => input.current?.focus(), 50); }, []);

  const shout = () => {
    const n = name.trim();
    if (!n) { input.current?.focus(); return; }
    if (matchChant(`我要和${n}结婚`) > 0) {
      const c = count + 1;
      setCount(c);
      sfx('confirm');
      if (c >= 3) { setTimeout(() => { onComplete(); onClose(); }, 350); }
    } else {
      setShake(s => s + 1);
      sfx('back');
      setCount(0);
    }
  };

  return (
    <div data-ui className="fixed inset-0 z-[96] flex items-center justify-center p-4 bg-ink-black/40 anim-fade"
         onPointerDown={e => { e.stopPropagation(); if (e.target === e.currentTarget) onClose(); }}>
      <div key={shake} className="w-[min(92vw,380px)] bg-white border-[3px] border-[#7c3aed] px-5 pt-4 pb-4 anim-pop"
           style={{ boxShadow: '5px 5px 0 0 #7c3aed', animation: shake ? 'chant-shake .35s' : undefined }}
           onPointerDown={e => e.stopPropagation()}>
        <div className="flex items-center gap-2 text-[#6d28d9] font-bold text-sm">
          <span className="text-2xl leading-none">🐧</span>大喊三声，她就会穿越次元降临
        </div>
        <form className="mt-3 flex items-center justify-center gap-1.5 font-display text-xl text-[#6d28d9] whitespace-nowrap"
              onSubmit={e => { e.preventDefault(); shout(); }}>
          <span>「我要和</span>
          <input ref={input} value={name} onChange={e => setName(e.target.value)} maxLength={8}
                 className="w-24 border-b-[3px] border-[#a78bfa] text-center outline-none bg-transparent text-pink-600"
                 enterKeyHint="send" autoComplete="off" aria-label="填空" />
          <span>结婚！」</span>
        </form>
        <div className="mt-4 flex items-center justify-between">
          <div className="flex gap-1.5" aria-label={`已喊 ${count}/3`}>
            {[0, 1, 2].map(i => (
              <span key={i} className={`w-3.5 h-3.5 rounded-full border-2 border-pink-400 ${i < count ? 'bg-pink-400' : 'bg-white'}`} />
            ))}
          </div>
          <div className="flex gap-2">
            <button className="btn px-3 py-1 text-xs" onClick={onClose}>算了</button>
            <button className="btn btn-pink px-4 py-1 text-sm" onClick={shout}>📣 喊！</button>
          </div>
        </div>
        {note && <p className="mt-2 text-[10px] text-ink/45">{note}</p>}
      </div>
      <style>{`@keyframes chant-shake { 0%,100% { transform: translateX(0) } 25% { transform: translateX(-8px) } 75% { transform: translateX(8px) } }`}</style>
    </div>
  );
};

export default ChantInput;
