// ============================================================
// 间章：照片墙上的回忆。点开一张照片 → 照片放大成一张纸 → 纸沿折痕展开 → 进入那一天。
// 现在做好的是第 1 张（别墅里的直播救火）。整段间章不用字：照片墙也只有照片。
// ============================================================
import { openWalkman } from './Walkman';
import { Headphones } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import type { Villa } from '../game3d/interlude/home';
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
      <div className="grid grid-cols-4 gap-3 md:gap-5 max-w-3xl w-full" onClick={e => e.stopPropagation()}>
        {MEMORY_CAPTIONS.map((_c, i) => (
          <button key={i} className="group bg-[#fbf7ef] p-2 pb-1 shadow-lg text-left transition-transform hover:-translate-y-1 hover:rotate-[-1deg] focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
                  style={{ transform: `rotate(${((i * 37) % 7) - 3}deg)` }}
                  onClick={() => { if (MEMORY_PLAYABLE[i]) { sfx('confirm'); onPick(i); } else { sfx('click'); setTip(i); } }}>
            <div className="relative aspect-[4/3] overflow-hidden bg-[#d8cbb8]">
              <img src={PHOTO_URL(i)} alt="" className={`w-full h-full object-cover ${MEMORY_PLAYABLE[i] ? '' : 'grayscale opacity-60'}`} />
              {seen.includes(i) && <span className="absolute right-1 top-1 w-3 h-3 rounded-full bg-[#ffd25a] ring-2 ring-white" />}
              {!MEMORY_PLAYABLE[i] && <span className={`absolute inset-0 grid place-items-center transition-opacity ${tip === i ? 'opacity-100' : 'opacity-0'}`}><svg viewBox="0 0 24 24" width="28" height="28"><rect x="5" y="11" width="14" height="10" rx="2" fill="#fff"/><path d="M8 11V8a4 4 0 0 1 8 0v3" stroke="#fff" strokeWidth="2.5" fill="none"/></svg></span>}
            </div>
          </button>
        ))}
      </div>
      <button aria-label="回到房间" className="mt-6 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 grid place-items-center" onClick={onClose}><svg viewBox="0 0 20 20" width="16" height="16"><path d="M4 4l12 12M16 4L4 16" stroke="#fff" strokeWidth="2.5" strokeLinecap="round"/></svg></button>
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
      </div>
    </div>
  );
};

// ---------- 一段回忆 ----------
export const Memory: React.FC<{ index: number; onExit: () => void }> = ({ index, onExit }) => {
  const host = useRef<HTMLDivElement>(null);
  const game = useRef<Villa | null>(null);
  const [ready, setReady] = useState(false);
  const [entered, setEntered] = useState(false);
  const [prog, setProg] = useState(0);
  const [photo, setPhoto] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const exitRef = useRef(onExit); exitRef.current = onExit;

  useEffect(() => {
    // 照片展开时才下载 3D 场景，复用展开动画和原有的加载失败界面。
    let alive = true;
    import('../game3d/interlude/home').then(async ({ Villa }) => {
      if (!alive) return;
      const instance = new Villa(host.current!, {
        progress: setProg,
        photo: url => { sfx('confirm'); markSeen(index); setPhoto(url); },
        exit: () => exitRef.current(),
      });
      try { await instance.load(); } catch (e) { instance.dispose(); throw e; }
      if (!alive) { instance.dispose(); return; }
      // 纸片翻开时只显示已就位的一帧，避免后台连续渲染拖慢入场动画。
      game.current = instance;
      instance.frame();
      setReady(true);
    }).catch(e => {
      if (alive) { console.error(e); setErr(String(e?.message ?? e)); }
    });
    return () => { alive = false; game.current?.dispose(); game.current = null; };
  }, [index]);

  return (
    <div className="fixed inset-0 z-50 bg-[#1b1622] overflow-hidden select-none">
      <div ref={host} className="absolute inset-0" style={{ visibility: ready ? 'visible' : 'hidden' }} />
      {/* 随身听：间章里也能随时掏出来（按 M 或点这里） */}
      {entered && (
        <button aria-label="随身听（M）" title="随身听（M）" onPointerDown={e => e.stopPropagation()} onClick={e => { e.currentTarget.blur(); openWalkman(); }}
          className="absolute top-3 right-14 z-40 w-9 h-9 rounded-full bg-black/35 text-white grid place-items-center hover:bg-black/50 transition-colors">
          <Headphones size={16} />
        </button>
      )}
      {!entered && <Unfold i={index} ready={ready} onDone={() => { setEntered(true); game.current?.start(); }} />}
      {!ready && !err && (
        <div className="absolute left-1/2 bottom-12 -translate-x-1/2 z-40 w-64">
          <div className="h-1 bg-white/15 rounded overflow-hidden"><div className="h-full bg-[#f6d7a7] transition-all" style={{ width: `${prog * 100}%` }} /></div>
        </div>
      )}
      {err && <div className="absolute inset-0 z-50 grid place-items-center text-white/80 text-sm p-6 text-center">这段回忆没能展开：{err}<br /><button className="btn px-3 py-1 mt-3 text-sm" onClick={onExit}>回到房间</button></div>}
      {/* 定格成照片，挂回墙上 */}
      {photo && (
        <div className="absolute inset-0 z-30 bg-[#1b1622]/80 flex flex-col items-center justify-center anim-fade p-6">
          <div className="bg-[#fbf7ef] p-3 pb-10 shadow-2xl anim-pop" style={{ transform: 'rotate(-2deg)', width: 'min(78vw, 640px)' }}>
            <img src={photo} alt="合照" className="w-full aspect-video object-cover" />
          </div>
          <button aria-label="把照片挂回墙上" className="mt-6 w-14 h-14 rounded-full bg-[#fbf7ef] hover:scale-105 transition-transform grid place-items-center shadow-lg" onClick={onExit}>
            <svg viewBox="0 0 24 24" width="26" height="26"><circle cx="12" cy="7" r="4" fill="#ff6b6b"/><path d="M12 11v10" stroke="#4a3b33" strokeWidth="2.5" strokeLinecap="round"/></svg>
          </button>
        </div>
      )}
    </div>
  );
};
