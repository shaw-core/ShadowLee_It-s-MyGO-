// ============================================================
// 间章：房间墙上只挂着一张照片。点它 → 照片放大成一张纸 → 纸沿折痕展开 → 进入那一天。
// ============================================================
import { openWalkman } from './Walkman';
import { Headphones } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import type { World } from '../game3d/interlude/world/main';
import { sfx } from '../core/audio';

const PHOTO_URL = new URL('../assets/room-photos/memory-1.jpg', import.meta.url).href;
const SAVE_KEY = 'shadowlee.interlude.seen';
const seenMemories = (): number[] => { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || '[]'); } catch { return []; } };
const markSeen = (i: number) => { try { const s = new Set(seenMemories()); s.add(i); localStorage.setItem(SAVE_KEY, JSON.stringify([...s])); } catch { /* 无痕模式 */ } };

// ---------- 进入：纸展开 ----------
const Unfold: React.FC<{ ready: boolean; onDone: () => void }> = ({ ready, onDone }) => {
  const [stage, setStage] = useState(0); // 0 照片放大 1 等加载 2 展开
  const doneRef = useRef(onDone); doneRef.current = onDone; // 父组件每帧都可能重新渲染，回调走 ref，计时器才不会被反复清掉
  useEffect(() => { const t = setTimeout(() => setStage(1), 900); return () => clearTimeout(t); }, []);
  useEffect(() => { if (stage === 1 && ready) { setStage(2); sfx('page'); } }, [stage, ready]);
  useEffect(() => { if (stage !== 2) return; const t = setTimeout(() => doneRef.current(), 1300); return () => clearTimeout(t); }, [stage]);
  const url = PHOTO_URL;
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
  const [ready, setReady] = useState(false);
  const [entered, setEntered] = useState(false);
  const [prog, setProg] = useState(0);
  const [photo, setPhoto] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [turn, setTurn] = useState(0);
  const exitRef = useRef(onExit); exitRef.current = onExit;
  const world = useRef<World | null>(null);

  useEffect(() => {
    let alive = true, game: World | null = null;
    // 间章的 3D 代码和素材单独打包，点开照片才下载
    import('../game3d/interlude/world/main').then(async ({ World }) => {
      if (!alive) return;
      const g = game = new World(host.current!, {
        progress: setProg,
        photo: url => { sfx('confirm'); markSeen(index); setPhoto(url); },
        exit: () => exitRef.current(),
      });
      await g.load();
      if (!alive) return;
      world.current = g; setReady(true);
    }).catch(e => { if (!alive) return; console.error(e); setErr(String(e?.message ?? e)); });
    return () => { alive = false; world.current = null; game?.dispose(); };
  }, [index, turn]);
  // 照片展开完、画面露出来才开始一帧帧画：看不见的画布浏览器不限速，显卡慢的电脑会攒下一堆没画完的帧，进场时一次补完就卡住了
  useEffect(() => { if (entered) world.current?.start(); }, [entered]);

  return (
    <div className="fixed inset-0 z-50 bg-[#1b1622] overflow-hidden select-none">
      <div ref={host} className="absolute inset-0" style={{ visibility: entered ? 'visible' : 'hidden' }} />
      {/* 随身听：间章里也能随时掏出来（按 M 或点这里） */}
      {entered && (
        <button aria-label="随身听（M）" title="随身听（M）" onPointerDown={e => e.stopPropagation()} onClick={e => { e.currentTarget.blur(); openWalkman(); }}
          style={{ right: 'var(--iw-corner, 56px)' }}
          className="absolute top-3 z-40 w-9 h-9 rounded-full bg-black/35 text-white grid place-items-center hover:bg-black/50 transition-colors">
          <Headphones size={16} />
        </button>
      )}
      {!entered && <Unfold ready={ready} onDone={() => setEntered(true)} />}
      {!ready && !err && (
        <div className="absolute left-1/2 bottom-12 -translate-x-1/2 z-40 w-64">
          <div className="h-1 bg-white/15 rounded overflow-hidden"><div className="h-full bg-[#f6d7a7] transition-all" style={{ width: `${prog * 100}%` }} /></div>
        </div>
      )}
      {err && <div className="absolute inset-0 z-50 grid place-items-center text-white/90 text-sm p-6 text-center"><div className="bg-[#1b1622]/90 px-8 py-6 rounded-lg">这段回忆没能展开：{err}<br /><button className="btn px-3 py-1 mt-3 mr-2 text-sm" onClick={() => { setErr(null); setProg(0); setTurn(turn + 1); }}>再试一次</button><button className="btn px-3 py-1 mt-3 text-sm" onClick={onExit}>回到房间</button></div></div>}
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
