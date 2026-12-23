// ============================================================
// 间章：照片墙上的回忆。点开一张照片 → 照片放大成一张纸 → 纸沿折痕展开 → 进入那一天。
// 现在做好的是第 1 天，其余 7 天显示「还在整理」。
// ============================================================
import React, { useEffect, useRef, useState } from 'react';
import { Day1, Day1UI } from '../game3d/interlude/day1';
import { sfx } from '../core/audio';

export const MEMORY_CAPTIONS = [
  '搬进来的第一天，箱子比家具多。',
  '她剥的橘子，总是连成一整条。',
  '那天下雨，我们没出门。',
  '厕所直播间，真的塌过一次。',
  '打针的时候，她说「痛痛飞走」。',
  '生日那天，许了一个不能说的愿望。',
  '窗台上的熊猫，一年四季都在。',
  '天台上，那扇门出现的前一天。',
];
export const MEMORY_PLAYABLE = [true, false, false, false, false, false, false, false];
const PHOTO_URL = (i: number) => new URL(`../assets/room-photos/memory-${i + 1}.jpg`, import.meta.url).href;
const SAVE_KEY = 'shadowlee.interlude.seen';
export const seenMemories = (): number[] => { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || '[]'); } catch { return []; } };
const markSeen = (i: number) => { try { const s = new Set(seenMemories()); s.add(i); localStorage.setItem(SAVE_KEY, JSON.stringify([...s])); } catch { /* 无痕模式 */ } };

// ---------- 照片墙（选择回忆） ----------
export const MemoryWall: React.FC<{ onPick: (i: number) => void; onClose: () => void }> = ({ onPick, onClose }) => {
  const seen = seenMemories();
  const [tip, setTip] = useState<number | null>(null);
  return (
    <div className="absolute inset-0 z-40 bg-[#1b1622]/90 flex flex-col items-center justify-center p-4 anim-fade" onClick={onClose}>
      <p className="text-white/80 text-sm mb-4 font-bold">墙上的照片。点开一张，回到那一天。</p>
      <div className="grid grid-cols-4 gap-3 md:gap-5 max-w-3xl w-full" onClick={e => e.stopPropagation()}>
        {MEMORY_CAPTIONS.map((c, i) => (
          <button key={i} className="group bg-[#fbf7ef] p-2 pb-1 shadow-lg text-left transition-transform hover:-translate-y-1 hover:rotate-[-1deg] focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
                  style={{ transform: `rotate(${((i * 37) % 7) - 3}deg)` }}
                  onClick={() => { if (MEMORY_PLAYABLE[i]) { sfx('confirm'); onPick(i); } else { sfx('click'); setTip(i); } }}>
            <div className="relative aspect-[4/3] overflow-hidden bg-[#d8cbb8]">
              <img src={PHOTO_URL(i)} alt="" className={`w-full h-full object-cover ${MEMORY_PLAYABLE[i] ? '' : 'grayscale opacity-60'}`} />
              {seen.includes(i) && <span className="absolute right-1 top-1 text-[10px] bg-white/90 text-ink px-1 rounded">看过</span>}
            </div>
            <p className="mt-1 text-[10px] md:text-xs text-[#4a3b33] leading-snug line-clamp-2" style={{ fontFamily: '"Klee One","KaiTi",serif' }}>{c}</p>
          </button>
        ))}
      </div>
      <p className="h-6 mt-4 text-white/70 text-sm">{tip !== null ? '这一天还在整理。' : ''}</p>
      <button className="btn px-4 py-1.5 text-sm mt-1" onClick={onClose}>回到房间</button>
    </div>
  );
};

// ---------- 进入：纸展开 ----------
const Unfold: React.FC<{ i: number; ready: boolean; onDone: () => void }> = ({ i, ready, onDone }) => {
  const [stage, setStage] = useState(0); // 0 照片放大 1 等加载 2 展开
  const doneRef = useRef(onDone); doneRef.current = onDone; // 父组件每帧都可能重新渲染，回调走 ref，计时器才不会被反复清掉
  useEffect(() => { const t = setTimeout(() => setStage(1), 900); return () => clearTimeout(t); }, []);
  useEffect(() => { if (stage === 1 && ready) { setStage(2); sfx('page'); } }, [stage, ready]);
  useEffect(() => { if (stage !== 2) return; const t = setTimeout(() => doneRef.current(), 1300); return () => clearTimeout(t); }, [stage]);
  const url = PHOTO_URL(i);
  // 纸分成 2×2 四片，各自沿中线翻开
  const piece = (k: number) => {
    const left = k % 2 === 0, topP = k < 2;
    const origin = `${left ? '100%' : '0%'} ${topP ? '100%' : '0%'}`;
    const rot = stage === 2 ? (k === 0 ? 'rotateY(-100deg)' : k === 1 ? 'rotateY(100deg)' : k === 2 ? 'rotateX(100deg)' : 'rotateX(-100deg)') : 'none';
    return (
      <div key={k} className="absolute overflow-hidden" style={{
        left: left ? 0 : '50%', top: topP ? 0 : '50%', width: '50%', height: '50%',
        transformOrigin: origin, transform: rot, transition: `transform 1s cubic-bezier(.6,0,.3,1) ${k * 0.08}s, opacity 0.4s ${0.8 + k * 0.08}s`,
        opacity: stage === 2 ? 0 : 1, backfaceVisibility: 'hidden',
        backgroundImage: `url(${url})`, backgroundSize: '200% 200%', backgroundPosition: `${left ? 0 : 100}% ${topP ? 0 : 100}%`,
        boxShadow: 'inset 0 0 0 1px rgba(120,90,60,.25)',
      }} />
    );
  };
  return (
    <div className="absolute inset-0 z-30 pointer-events-none flex items-center justify-center" style={{ perspective: '1600px', background: stage === 2 ? 'transparent' : '#1b1622', transition: 'background .8s .5s' }}>
      <div className="relative" style={{
        width: stage === 0 ? '30vmin' : '100vw', height: stage === 0 ? '22.5vmin' : '100vh',
        transition: 'width .9s cubic-bezier(.5,0,.2,1), height .9s cubic-bezier(.5,0,.2,1)', transformStyle: 'preserve-3d',
      }}>
        {[0, 1, 2, 3].map(piece)}
        {stage < 2 && (
          <div className="absolute inset-0 flex items-end justify-center pb-10">
            <p className="text-[#4a3b33] bg-[#fbf7ef]/90 px-4 py-2 text-lg md:text-2xl shadow" style={{ fontFamily: '"Klee One","KaiTi",serif' }}>{MEMORY_CAPTIONS[i]}</p>
          </div>
        )}
      </div>
    </div>
  );
};

// ---------- 一段回忆 ----------
export const Memory: React.FC<{ index: number; onExit: () => void }> = ({ index, onExit }) => {
  const host = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [entered, setEntered] = useState(false);
  const [prog, setProg] = useState<{ p: number; label: string }>({ p: 0, label: '' });
  const [prompt, setPrompt] = useState<string | null>(null);
  const [caption, setCaption] = useState<string | null>(null);
  const [bubble, setBubble] = useState<{ text: string; x: number; y: number } | null>(null);
  const [goals, setGoals] = useState<{ text: string; done: boolean }[]>([]);
  const [finder, setFinder] = useState(false);
  const [flash, setFlash] = useState(false);
  const [photo, setPhoto] = useState<{ url: string; caption: string } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const exitRef = useRef(onExit); exitRef.current = onExit;

  useEffect(() => {
    const ui: Day1UI = {
      prompt: setPrompt, caption: setCaption,
      bubble: (_w, text, s) => setBubble(text && s ? { text, x: s.x, y: s.y } : null),
      objectives: setGoals, viewfinder: setFinder,
      flash: () => { sfx('confirm'); setFlash(true); setTimeout(() => setFlash(false), 500); },
      photo: (url, c) => { markSeen(index); setPhoto({ url, caption: c }); },
      progress: (p, label) => setProg({ p, label }),
    };
    const game = new Day1(host.current!, ui, () => exitRef.current());
    let alive = true;
    game.load().then(() => { if (!alive) return; game.start(); setReady(true); }).catch(e => { console.error(e); setErr(String(e?.message ?? e)); });
    return () => { alive = false; game.dispose(); };
  }, [index]);

  useEffect(() => {
    if (!entered) return;
    setCaption(MEMORY_CAPTIONS[index]);
    const t = setTimeout(() => setCaption(null), 4200);
    return () => clearTimeout(t);
  }, [entered, index]);

  return (
    <div className="fixed inset-0 z-50 bg-[#1b1622] overflow-hidden select-none">
      <div ref={host} className="absolute inset-0" />
      {!entered && <Unfold i={index} ready={ready} onDone={() => setEntered(true)} />}
      {!ready && !err && (
        <div className="absolute left-1/2 bottom-12 -translate-x-1/2 z-40 w-64 text-center">
          <div className="h-1 bg-white/15 rounded overflow-hidden"><div className="h-full bg-[#f6d7a7] transition-all" style={{ width: `${prog.p * 100}%` }} /></div>
          <p className="mt-2 text-xs text-white/60">{prog.label}</p>
        </div>
      )}
      {err && <div className="absolute inset-0 z-50 grid place-items-center text-white/80 text-sm p-6 text-center">这段回忆没能展开：{err}<br /><button className="btn px-3 py-1 mt-3 text-sm" onClick={onExit}>回到房间</button></div>}

      {entered && (
        <>
          {/* 照片背面的那句话 */}
          <div className="absolute top-10 inset-x-0 flex justify-center pointer-events-none z-10">
            <p className="text-[#fbf2e2] text-lg md:text-2xl tracking-wide transition-opacity duration-1000" style={{ opacity: caption ? 1 : 0, fontFamily: '"Klee One","KaiTi",serif', textShadow: '0 2px 12px rgba(0,0,0,.6)' }}>{caption ?? MEMORY_CAPTIONS[index]}</p>
          </div>
          {/* 待办 */}
          {!photo && (
            <ul className="absolute left-4 top-4 z-10 text-[13px] text-white/90 space-y-1 pointer-events-none">
              {goals.map(g => <li key={g.text} className={`flex items-center gap-2 ${g.done ? 'text-white/45 line-through' : ''}`}><span className={`w-2 h-2 rounded-full ${g.done ? 'bg-white/40' : 'bg-[#f6d7a7]'}`} />{g.text}</li>)}
            </ul>
          )}
          <button className="absolute right-4 top-4 z-10 text-xs text-white/70 hover:text-white bg-black/30 px-2 py-1 rounded" onClick={onExit}>Esc 回到房间</button>
          {/* 交互提示 */}
          {prompt && !photo && <div className="absolute left-1/2 bottom-16 -translate-x-1/2 z-10 px-4 py-1.5 bg-[#fbf7ef] text-[#4a3b33] text-sm font-bold rounded-full shadow pointer-events-none anim-pop">{prompt}</div>}
          {!photo && <div className="absolute bottom-3 inset-x-0 text-center text-[11px] text-white/45 pointer-events-none z-10">WASD / 点地板 走动 · Shift 跑 · 拖动 转镜头 · E / 点东西 互动</div>}
          {/* 小室的气泡 */}
          {bubble && (
            <div className="absolute z-10 pointer-events-none anim-pop" style={{ left: `${bubble.x * 100}%`, top: `${bubble.y * 100}%`, transform: 'translate(-50%,-110%)' }}>
              <div className="bg-white text-[#4a3b33] px-3 py-1 rounded-2xl text-base font-bold shadow">{bubble.text}</div>
            </div>
          )}
          {/* 取景框 */}
          {finder && (
            <div className="absolute inset-[8%] z-10 pointer-events-none">
              {['left-0 top-0 border-l-4 border-t-4', 'right-0 top-0 border-r-4 border-t-4', 'left-0 bottom-0 border-l-4 border-b-4', 'right-0 bottom-0 border-r-4 border-b-4'].map(c => <span key={c} className={`absolute w-10 h-10 border-white/90 ${c}`} />)}
              <span className="absolute left-3 top-2 text-white/90 text-xs font-bold flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />REC</span>
            </div>
          )}
          {flash && <div className="absolute inset-0 z-20 bg-white anim-fade" />}
          {/* 定格成照片 */}
          {photo && (
            <div className="absolute inset-0 z-30 bg-[#1b1622]/80 flex flex-col items-center justify-center anim-fade p-6">
              <div className="bg-[#fbf7ef] p-3 pb-2 shadow-2xl anim-pop" style={{ transform: 'rotate(-2deg)', width: 'min(78vw, 640px)' }}>
                <img src={photo.url} alt="合照" className="w-full aspect-video object-cover" />
                <p className="mt-2 mb-1 text-center text-[#4a3b33] text-base md:text-xl" style={{ fontFamily: '"Klee One","KaiTi",serif' }}>{photo.caption}</p>
              </div>
              <button className="btn px-4 py-1.5 text-sm mt-6" onClick={onExit}>把照片挂回墙上</button>
            </div>
          )}
        </>
      )}
    </div>
  );
};
