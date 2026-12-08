// ============================================================
// 「喊话」卡片：召唤悠亚的咒语「我要和＿＿结婚！」×3
// 空里填谁？四选一，只有选对 uaua 才会降临。
// 手机 / 电脑都用这张卡片；电脑上支持语音识别时，额外给一个「用麦克风喊」。
// ============================================================
import React, { useState } from 'react';
import { sfx } from '../core/audio';

const CHOICES = [
  { id: 'dousha', label: '李豆沙' },
  { id: 'limo', label: '礼墨' },
  { id: 'novus', label: '室友姐' },
  { id: 'uaua', label: 'uaua' },
] as const;
const ANSWER = 'uaua';

const ChantInput: React.FC<{
  onComplete: () => void;
  onClose: () => void;
  /** 有就显示「用麦克风喊」（电脑上） */
  onMic?: () => void;
}> = ({ onComplete, onClose, onMic }) => {
  const [picked, setPicked] = useState<string | null>(null);
  const [wrong, setWrong] = useState(0);
  const [done, setDone] = useState(false);

  const choose = (id: string) => {
    if (done) return;
    setPicked(id);
    if (id === ANSWER) {
      setDone(true);
      sfx('confirm');
      setTimeout(() => { onComplete(); onClose(); }, 900);
    } else {
      setWrong(w => w + 1);
      sfx('back');
    }
  };
  const name = picked ? CHOICES.find(c => c.id === picked)!.label : null;

  return (
    <div data-ui className="fixed inset-0 z-[96] flex items-center justify-center p-4 bg-ink-black/40 anim-fade"
         onPointerDown={e => { e.stopPropagation(); if (e.target === e.currentTarget) onClose(); }}>
      <div key={wrong} className="w-[min(92vw,400px)] bg-white border-[3px] border-[#7c3aed] px-5 pt-4 pb-4 anim-pop"
           style={{ boxShadow: '5px 5px 0 0 #7c3aed', animation: wrong ? 'chant-shake .35s' : undefined }}
           onPointerDown={e => e.stopPropagation()}>
        <div className="flex items-center gap-2 text-[#6d28d9] font-bold text-sm">
          <span className="text-2xl leading-none">🐧</span>大喊三声，她就会穿越次元降临
        </div>

        {/* 咒语 ×3 */}
        <div className="mt-3 space-y-0.5 text-center font-display text-lg text-[#6d28d9]">
          {[0, 1, 2].map(i => (
            <div key={i} style={{ opacity: 1 - i * 0.22, transform: `scale(${1 - i * 0.06})`,
                                  animation: done ? `chant-pop .3s ${i * 0.18}s both` : undefined }}>
              「我要和<span className={`inline-block min-w-[4.2em] mx-1 border-b-[3px] ${done ? 'border-pink-400 text-pink-600' : picked ? 'border-ink/30 text-ink/40 line-through' : 'border-[#a78bfa]'}`}>{name ?? ' '}</span>结婚！」
            </div>
          ))}
        </div>

        <p className="mt-3 text-xs font-bold text-ink/70">
          {done ? '……她听见了。' : picked ? '不是她……再想想？' : '空着的地方，该喊谁的名字？'}
        </p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {CHOICES.map(c => (
            <button key={c.id} onClick={() => choose(c.id)} disabled={done}
              className={`btn py-1.5 text-sm ${done && c.id === ANSWER ? 'btn-pink' : picked === c.id && !done ? 'opacity-50' : ''}`}>
              {c.label}
            </button>
          ))}
        </div>

        <div className="mt-3 flex items-center justify-between">
          {onMic ? (
            <button className="text-[11px] font-bold text-[#7c3aed] underline underline-offset-2" onClick={() => { onClose(); onMic(); }}>🎤 用麦克风喊</button>
          ) : <span />}
          <button className="btn px-3 py-1 text-xs" onClick={onClose}>算了</button>
        </div>
      </div>
      <style>{`
        @keyframes chant-shake { 0%,100% { transform: translateX(0) } 25% { transform: translateX(-8px) } 75% { transform: translateX(8px) } }
        @keyframes chant-pop { 0% { transform: scale(1) } 50% { transform: scale(1.12); color: #db2777 } 100% { transform: scale(1) } }
      `}</style>
    </div>
  );
};

export default ChantInput;
