// ============================================================
// 房间电脑里的「沙按钮」：语音按钮 + 表情包
// 素材来自粉丝站「沙按钮」（李豆沙非官方粉丝站），已获二创授权
// 文件名统一换成 ASCII，名字和分类在 assets/fan/fan.json 里
// ============================================================
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X, Square, Shuffle } from 'lucide-react';
import { score } from '../core/score';
import { FAN, voiceUrl, emoteUrl } from '../core/fanAssets';

type Tab = 'voice' | 'emote';

const FanBoard: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [tab, setTab] = useState<Tab>('voice');
  const [playing, setPlaying] = useState<string | null>(null);
  const [cat, setCat] = useState('全部');
  const [big, setBig] = useState<string | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);

  const stop = () => {
    if (audio.current) { audio.current.pause(); audio.current = null; }
    setPlaying(null); score.duckBy('mv', false);
  };
  const play = (file: string) => {
    stop();
    const a = new Audio(voiceUrl(file));
    a.onended = () => { if (audio.current === a) stop(); };
    audio.current = a; setPlaying(file); score.duckBy('mv', true);
    a.play().catch(() => stop());
  };
  useEffect(() => () => stop(), []);

  const allVoices = useMemo(() => FAN.voices.flatMap(v => v.items), []);
  const cats = useMemo(() => ['全部', ...Array.from(new Set(FAN.emotes.flatMap(e => e.cats)))], []);
  const emotes = cat === '全部' ? FAN.emotes : FAN.emotes.filter(e => e.cats.includes(cat));

  return (
    <div className="absolute inset-x-2 md:inset-x-12 top-3 md:top-6 bottom-12 bg-[#fff8fb] rounded-xl shadow-2xl overflow-hidden flex flex-col anim-pop" onClick={e => e.stopPropagation()}>
      <div className="flex items-center gap-2 px-3 h-9 bg-[#eef1f8] border-b border-[#d7dcea] shrink-0">
        <span className="flex gap-1.5"><i className="w-3 h-3 rounded-full bg-[#ff5f57]" /><i className="w-3 h-3 rounded-full bg-[#febc2e]" /><i className="w-3 h-3 rounded-full bg-[#28c840]" /></span>
        <span className="ml-2 text-[12px] font-bold text-ink">🐼 沙按钮</span>
        <span className="ml-3 flex gap-1">
          {(['voice', 'emote'] as Tab[]).map(t => (
            <button key={t} onClick={() => setTab(t)}
                    className={`px-2.5 py-0.5 rounded-md text-[12px] font-bold ${tab === t ? 'bg-[#1e3a8a] text-white' : 'text-ink/70 hover:bg-black/5'}`}>
              {t === 'voice' ? '🔊 语音' : '😺 表情'}
            </button>
          ))}
        </span>
        <button onClick={onClose} className="ml-auto w-7 h-7 grid place-items-center rounded-md hover:bg-black/5 text-ink" aria-label="关闭沙按钮"><X size={15} /></button>
      </div>

      {tab === 'voice' ? (
        <div className="flex-1 overflow-y-auto px-4 md:px-6 py-4">
          <div className="flex items-center gap-2 mb-3">
            <button onClick={() => play(allVoices[Math.floor(Math.random() * allVoices.length)].file)}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#1e3a8a] text-white text-xs font-bold"><Shuffle size={13} />帮我选一个</button>
            <button onClick={stop} className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-white border border-[#d7dcea] text-ink text-xs font-bold"><Square size={12} />停止</button>
            <span className="text-xs text-ink/50 truncate">{playing ? `正在播放：${allVoices.find(v => v.file === playing)?.name ?? ''}` : '点一下按钮听豆沙说话'}</span>
          </div>
          {FAN.voices.map(g => (
            <section key={g.id} className="mb-4">
              <h3 className="text-sm font-bold text-[#1e3a8a] mb-2">{g.name}</h3>
              <div className="flex flex-wrap gap-2">
                {g.items.map(v => (
                  <button key={v.file} onClick={() => play(v.file)}
                          className={`px-3 py-1.5 rounded-full text-sm font-bold border-2 transition-colors ${playing === v.file ? 'bg-[#f472b6] border-[#f472b6] text-white' : 'bg-white border-[#f9c4dc] text-ink hover:border-[#f472b6]'}`}>
                    {v.name}
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto px-4 md:px-6 py-4">
          <div className="flex flex-wrap gap-1.5 mb-3">
            {cats.map(c => (
              <button key={c} onClick={() => setCat(c)}
                      className={`px-2.5 py-1 rounded-full text-xs font-bold border ${cat === c ? 'bg-[#1e3a8a] border-[#1e3a8a] text-white' : 'bg-white border-[#d7dcea] text-ink/70'}`}>{c}</button>
            ))}
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-8 gap-2">
            {emotes.map(e => (
              <button key={e.id} onClick={() => setBig(e.id)} title={e.name} className="group flex flex-col items-center gap-1 p-1 rounded-lg hover:bg-[#fde2f0]">
                <img src={emoteUrl(e.id, true)} alt={e.name} loading="lazy" className="w-full aspect-square object-contain rounded-md bg-white border border-[#f3d5e4]" />
                <span className="text-[10px] text-ink/70 leading-tight truncate max-w-full">{e.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {big && (
        <div className="absolute inset-0 bg-black/55 grid place-items-center p-6" onClick={() => setBig(null)}>
          <div className="bg-white rounded-xl p-3 max-w-[80%] max-h-[85%] flex flex-col items-center gap-2 shadow-2xl">
            <img src={emoteUrl(big, false)} alt="" className="max-w-full max-h-[60vh] object-contain" />
            <span className="text-sm font-bold text-ink">{FAN.emotes.find(e => e.id === big)?.name}</span>
          </div>
        </div>
      )}

      <div className="px-3 py-1.5 text-[10px] text-ink/45 bg-[#eef1f8] border-t border-[#d7dcea] truncate">
        语音与表情来自粉丝站「沙按钮」（李豆沙非官方粉丝站），已获二创授权 · 来源：直播与 B 站投稿
      </div>
    </div>
  );
};

export default FanBoard;
