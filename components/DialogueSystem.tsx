// ============================================================
// 对话系统：按章节自动匹配画风！
//  · 第一章（2D 像素世界）：精修 64×64 像素立绘 + 像素正交背景（image-rendering: pixelated）
//  · 第二章（3D 体素世界）：实时离屏渲染与玩法同源的 3D 体素立绘（含当前换装与 12 表情）+ 3D 浮岛主题背景；
//    且在线框层（mood === 'wire'）下，豆沙立绘自动变为白线 3D 线框，而室友姐保持全彩！
//  · 间章 / 后续章节备用（portraitStyle="hd" 或 chapter >= 3）：高清二次元立绘表情包（public/portraits_hd/）
// 支持：点击/空格/回车推进，Ctrl 按住快进，A 自动，L 回看，1~3 选择
// ============================================================
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { History, FastForward, Play, X } from 'lucide-react';
import { Scene, Line, Mood, Choice, SPEAKER_NAME, SPEAKER_COLOR, Face } from '../story/types';
import { portrait } from '../game2d/portraits';
import { renderVoxelPortrait, renderVoxelBackdrop } from '../game3d/voxelPortraits';
import type { SkinId } from '../game3d/characters3d';
import { sfx, voiceBlip } from '../core/audio';
import { getSave, hasSeen } from '../core/save';

export interface DialogueResult {
  aff: number;
  path: string[];      // 走过的节点
  choices: string[];   // 选过的选项文本
}

export type PortraitStyle = 'pixel' | 'voxel' | 'hd';

interface Props {
  scene: Scene;
  ngPlus: boolean;
  onEnd: (r: DialogueResult) => void;
  /** 叠加在游戏画面上（半透明背景），否则整屏 */
  overlay?: boolean;
  /** 显式指定立绘风格（缺省：第一章='pixel'，第二章='voxel'，间章/后续章节='hd'） */
  portraitStyle?: PortraitStyle;
}

type Who = 'dousha' | 'novus' | 'kimo';
const isChar = (s: string): s is Who => s === 'dousha' || s === 'novus' || s === 'kimo';

/** 高清备用立绘表情映射（供 3D 间章与后续章节按需复用 public/portraits_hd/） */
const HD_FACE_MAP: Record<Who, Record<Face, string>> = {
  dousha: {
    normal: 'normal', smile: 'smile', grin: 'smile', blush: 'blush',
    surprised: 'surprised', sad: 'worried', worried: 'worried', dizzy: 'worried',
    pout: 'pout', closed: 'smile', serious: 'pout', tease: 'smile',
  },
  novus: {
    normal: 'normal', smile: 'smile', grin: 'smile', blush: 'smile',
    surprised: 'normal', sad: 'serious', worried: 'serious', dizzy: 'normal',
    pout: 'serious', closed: 'smile', serious: 'serious', tease: 'tease',
  },
  kimo: {
    normal: 'normal', smile: 'grin', grin: 'grin', blush: 'grin',
    surprised: 'normal', sad: 'sad', worried: 'sad', dizzy: 'sad',
    pout: 'sad', closed: 'normal', serious: 'normal', tease: 'grin',
  },
};

/** 解析高清备用立绘路径候选（优先 .webp，回退 .png，也可供间章 UI 直接复用） */
export function hdPortraitCandidates(who: Who, face: Face = 'normal'): string[] {
  const mapped = HD_FACE_MAP[who]?.[face] ?? 'normal';
  const base = `portraits_hd/${who}_${mapped}`;
  const out = [`${base}.webp`, `${base}.png`];
  if (mapped !== 'normal') out.push(`portraits_hd/${who}_normal.webp`, `portraits_hd/${who}_normal.png`);
  return out;
}

const urlCache = new Map<string, string>();
const portraitUrl2D = (who: Who, face: Face, ink: boolean) => {
  const k = `${who}:${face}:${ink}`;
  let u = urlCache.get(k);
  if (!u) { u = portrait(who, face, ink).toDataURL(); urlCache.set(k, u); }
  return u;
};

// 第一章像素场景底图异步加载（读取 public/bg_ch1/{theme}.webp|.png，缺失时回退主题渐变）
const ASSET_BASE = import.meta.env.BASE_URL;
const bgCache = new Map<string, string | null>();
function usePixelBg(candidates: string[]): string | null {
  const key = candidates.join('|');
  const [url, setUrl] = useState<string | null>(() => (bgCache.has(key) ? bgCache.get(key)! : null));
  useEffect(() => {
    if (!candidates.length) { setUrl(null); return; }
    if (bgCache.has(key)) { setUrl(bgCache.get(key)!); return; }
    setUrl(null);
    let alive = true;
    (async () => {
      for (const rel of candidates) {
        const full = ASSET_BASE + rel;
        const ok = await new Promise<boolean>(res => {
          const img = new Image();
          img.onload = () => res(img.naturalWidth > 0);
          img.onerror = () => res(false);
          img.src = full;
        });
        if (!alive) return;
        if (ok) { bgCache.set(key, full); setUrl(full); return; }
      }
      bgCache.set(key, null); setUrl(null);
    })();
    return () => { alive = false; };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return url;
}

/** 第一章剧情 ID → 对应像素远景主题 */
const SCENE_BG_CH1: Record<string, string> = {
  c1_l1: 'room',
  c1_l2: 'room',
  c1_m_clock: 'street',
  c1_l3: 'room',
  c1_m_tv: 'apartment',
  c1_l4: 'room',
  c1_m_box: 'warehouse',
  c1_l5: 'room',
  c1_l6: 'danmaku',
  c1_l7: 'rooftop',
  c1_m_door: 'rooftop',
};

const THEME_GRADIENT: Record<string, string> = {
  room: 'linear-gradient(180deg, #dbe8ff 0%, #eaf1ff 55%, #f7ebee 100%)',
  street: 'linear-gradient(180deg, #5b4b99 0%, #be79a6 45%, #f7a58e 78%, #ffe9c6 100%)',
  apartment: 'linear-gradient(180deg, #0c122e 0%, #1a2450 50%, #2b3972 84%, #424980 100%)',
  warehouse: 'linear-gradient(180deg, #222638 0%, #313750 55%, #444b66 100%)',
  park: 'linear-gradient(180deg, #0d1638 0%, #1d2d62 50%, #24445c 85%, #193552 100%)',
  danmaku: 'linear-gradient(180deg, #100a28 0%, #261859 48%, #4a2576 100%)',
  rooftop: 'linear-gradient(180deg, #080d26 0%, #1b2459 45%, #483d7e 78%, #9c6c99 100%)',
};

const INK_MOODS: Mood[] = ['manga', 'wire'];

/** 客厅墙上的熊猫闹钟：七点整（第2话结尾，和街角的钟是两处异常） */
const WallClock7: React.FC = () => (
  <div className="absolute left-1/2 top-[9%] -translate-x-1/2 w-[clamp(96px,14vw,150px)] pointer-events-none anim-fade" aria-label="墙上的熊猫闹钟，指着七点整">
    <svg viewBox="0 0 120 132" className="w-full h-auto drop-shadow-[3px_3px_0_rgba(30,58,138,.35)]">
      <circle cx="22" cy="26" r="15" fill="#16182a" />
      <circle cx="98" cy="26" r="15" fill="#16182a" />
      <circle cx="60" cy="72" r="56" fill="#fff7d6" stroke="#16182a" strokeWidth="6" />
      <circle cx="60" cy="72" r="47" fill="#fffdf3" stroke="#16182a" strokeWidth="1.5" strokeDasharray="2 4" />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2; const big = i % 3 === 0;
        return <line key={i} x1={60 + Math.sin(a) * (big ? 36 : 40)} y1={72 - Math.cos(a) * (big ? 36 : 40)} x2={60 + Math.sin(a) * 45} y2={72 - Math.cos(a) * 45}
                     stroke="#16182a" strokeWidth={big ? 4 : 2} strokeLinecap="round" />;
      })}
      <line x1="60" y1="72" x2={60 + Math.sin((7 / 12) * Math.PI * 2) * 24} y2={72 - Math.cos((7 / 12) * Math.PI * 2) * 24} stroke="#16182a" strokeWidth="6" strokeLinecap="round" />
      <line x1="60" y1="72" x2="60" y2="35" stroke="#16182a" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="60" cy="72" r="5" fill="#f472b6" stroke="#16182a" strokeWidth="2" />
    </svg>
  </div>
);

const Backdrop: React.FC<{ chapter: number; mood: Mood; overlay?: boolean; sceneId?: string }> = ({ chapter, mood, overlay, sceneId }) => {
  const base = 'absolute inset-0 transition-all duration-500';
  const isCh2 = chapter === 2;

  // 第二章：实时离屏渲染与该关 3D 玩法同源的体素浮岛 / 3D 线框背景
  const voxelBg = useMemo(() => {
    if (!isCh2 || overlay) return null;
    if (mood === 'poly' || mood === 'wire') return renderVoxelBackdrop(sceneId, mood === 'wire');
    return null;
  }, [isCh2, overlay, mood, sceneId]);

  const theme = sceneId ? SCENE_BG_CH1[sceneId] : 'room';
  const bgCandidates = useMemo(() => {
    if (overlay) return [];
    if (!isCh2 && mood === 'real') {
      const k = theme ?? 'room';
      return [`bg_ch1/${k}.webp`, `bg_ch1/${k}.png`];
    }
    if (isCh2 && mood === 'poly' && !voxelBg) return ['bg_ch1/poly.webp', 'bg_ch1/poly.png'];
    return [];
  }, [isCh2, mood, overlay, theme, voxelBg]);
  const pixelBgUrl = usePixelBg(bgCandidates);

  if (voxelBg && !overlay) {
    return (
      <div className={base}>
        <img src={voxelBg} alt="" className="w-full h-full object-cover" />
        <div
          className="absolute inset-0"
          style={{
            background: mood === 'wire'
              ? 'linear-gradient(180deg, rgba(10,12,24,0.12) 0%, rgba(10,12,24,0.22) 55%, rgba(8,10,20,0.58) 100%)'
              : 'linear-gradient(180deg, rgba(255,255,255,0.04) 0%, rgba(28,36,74,0.10) 56%, rgba(18,22,48,0.44) 100%)',
          }}
        />
      </div>
    );
  }

  if (pixelBgUrl && !overlay) {
    const isLight = mood === 'real' && (!theme || theme === 'room');
    return (
      <div className={base}>
        <img
          src={pixelBgUrl}
          alt=""
          className="pixel w-full h-full object-cover"
          style={{ imageRendering: 'pixelated' }}
        />
        <div
          className="absolute inset-0"
          style={{
            background: isLight
              ? 'linear-gradient(180deg, rgba(255,250,240,0.08) 0%, rgba(255,244,238,0.16) 55%, rgba(28,24,48,0.34) 100%)'
              : 'linear-gradient(180deg, rgba(16,18,36,0.08) 0%, rgba(16,18,36,0.16) 50%, rgba(16,18,36,0.52) 100%)',
          }}
        />
      </div>
    );
  }

  switch (mood) {
    case 'manga':
      return <div className={base} style={{ background: '#fcfbf7', backgroundImage: 'radial-gradient(rgba(22,24,42,.24) 1px, transparent 1.3px)', backgroundSize: '6px 6px', opacity: overlay ? 0.94 : 1 }}>
        <div className="absolute inset-3 border-[5px] border-ink-black" />
        <div className="absolute inset-0" style={{ background: 'repeating-conic-gradient(from 0deg at 50% 38%, rgba(22,24,42,.06) 0deg 2deg, transparent 2deg 9deg)' }} />
      </div>;
    case 'dark':
      return <div className={base} style={{ background: 'radial-gradient(ellipse at 50% 30%, #1b2140 0%, #07080f 75%)', opacity: overlay ? 0.92 : 1 }} />;
    case 'white':
      return <div className={base} style={{ background: 'radial-gradient(ellipse at 50% 40%, #ffffff 0%, #f1f3f8 80%)' }} />;
    case 'poly':
      return <div className={base} style={{ background: 'linear-gradient(170deg, rgba(196,181,253,.88) 0%, rgba(147,197,253,.82) 45%, rgba(254,215,226,.86) 100%)', backdropFilter: 'blur(4px)' }} />;
    case 'wire':
      return <div className={base} style={{ background: '#0c0d12', backgroundImage: 'linear-gradient(rgba(255,255,255,.07) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.07) 1px, transparent 1px)', backgroundSize: '32px 32px', opacity: overlay ? 0.95 : 1 }} />;
    default:
      if (!overlay && theme && THEME_GRADIENT[theme]) {
        return <div className={base} style={{ background: THEME_GRADIENT[theme] }} />;
      }
      return <div className={base} style={{ background: overlay ? 'linear-gradient(180deg, rgba(254,247,205,.25) 0%, rgba(254,247,205,.75) 55%, rgba(254,247,205,.95) 100%)' : 'linear-gradient(180deg,#fff7d6,#fde7ef)', backdropFilter: overlay ? 'blur(2px)' : undefined }} />;
  }
};

const PortraitSlot: React.FC<{
  chapter: number;
  who: Who;
  face: Face;
  mood: Mood;
  ink: boolean;
  active: boolean;
  side: 'L' | 'R';
  skin: SkinId;
  portraitStyle?: PortraitStyle;
}> = ({ chapter, who, face, mood, ink, active, side, skin, portraitStyle }) => {
  const style: PortraitStyle = portraitStyle ?? (chapter === 2 ? 'voxel' : chapter === 1 ? 'pixel' : 'hd');
  const isVoxel = style === 'voxel';
  const isHd = style === 'hd';

  const voxelSrc = useMemo(
    () => (isVoxel ? renderVoxelPortrait(who, face, skin, mood === 'wire', side) : null),
    [isVoxel, who, face, skin, mood, side],
  );

  const hdCandidates = useMemo(
    () => (isHd ? hdPortraitCandidates(who, face) : []),
    [isHd, who, face],
  );
  const hdSrc = usePixelBg(hdCandidates);
  const lastHdRef = useRef<{ who: Who; src: string } | null>(null);
  if (hdSrc) lastHdRef.current = { who, src: hdSrc };
  const effectiveHdSrc = hdSrc ?? (lastHdRef.current?.who === who ? lastHdRef.current.src : null);
  const hdFailed = isHd && hdCandidates.length > 0 && bgCache.get(hdCandidates.join('|')) === null;

  // 间章 / 后续章节：高清二次元立绘（不水平翻转，严格保留 Kimo 熊单侧右脸蓝星朝向；切换表情无闪烁）
  if (isHd && !hdFailed) {
    const dim = active ? 'opacity-100 scale-100' : 'opacity-72 scale-[0.94]';
    const shadow = active
      ? 'drop-shadow(0 12px 20px rgba(18,22,48,0.34))'
      : 'brightness(0.84) drop-shadow(0 6px 12px rgba(18,22,48,0.22))';
    return (
      <div
        className={`pointer-events-none select-none transition-all duration-200 origin-bottom ${dim}`}
        style={{
          width: 'clamp(200px, 31vw, 340px)',
          height: 'clamp(200px, 31vw, 340px)',
          transform: active ? 'translateY(10px)' : 'translateY(18px)',
        }}
      >
        {effectiveHdSrc && (
          <img
            src={effectiveHdSrc}
            alt={SPEAKER_NAME[who]}
            className="w-full h-full object-contain object-bottom"
            style={{ filter: shadow }}
          />
        )}
      </div>
    );
  }

  // 第二章：原生 3D 体素立绘（含当前换装皮肤、12 表情与线框层彩/白伏笔）
  if (voxelSrc) {
    const dim = active ? 'opacity-100 scale-100' : 'opacity-72 scale-[0.94]';
    const isWireSelf = mood === 'wire' && who !== 'novus';
    const shadow = isWireSelf
      ? 'drop-shadow(0 0 12px rgba(147,197,253,0.45))'
      : active
        ? 'drop-shadow(0 10px 18px rgba(18,22,48,0.34))'
        : 'brightness(0.86) drop-shadow(0 6px 12px rgba(18,22,48,0.22))';
    return (
      <div
        className={`pointer-events-none select-none transition-all duration-200 origin-bottom ${dim}`}
        style={{
          width: 'clamp(180px, 28vw, 310px)',
          height: 'clamp(180px, 28vw, 310px)',
          transform: active ? 'translateY(8px)' : 'translateY(16px)',
        }}
      >
        <img
          src={voxelSrc}
          alt={SPEAKER_NAME[who]}
          className="w-full h-full object-contain"
          style={{ filter: shadow }}
        />
      </div>
    );
  }

  // 第一章（或无 WebGL 兜底）：精修 64×64 纯像素立绘
  const src = portraitUrl2D(who, face, ink);
  const flip = side === 'R' && who !== 'kimo';
  const dim = active ? 'opacity-100 scale-100' : 'opacity-65 scale-[0.94]';
  const shadow = ink
    ? 'drop-shadow(4px 4px 0 rgba(22,24,42,0.45))'
    : active
      ? 'drop-shadow(4px 5px 0 rgba(22,24,42,0.34))'
      : 'brightness(0.86) drop-shadow(3px 4px 0 rgba(22,24,42,0.22))';

  return (
    <div
      className={`pointer-events-none select-none transition-all duration-200 origin-bottom ${dim}`}
      style={{
        width: 'clamp(148px, 24vw, 256px)',
        height: 'clamp(148px, 24vw, 256px)',
        transform: active ? 'translateY(0)' : 'translateY(8px)',
      }}
    >
      <img
        src={src}
        alt={SPEAKER_NAME[who]}
        className="pixel w-full h-full object-contain"
        style={{
          imageRendering: 'pixelated',
          transform: flip ? 'scaleX(-1)' : undefined,
          filter: shadow,
        }}
      />
    </div>
  );
};

const DialogueSystem: React.FC<Props> = ({ scene, ngPlus, onEnd, overlay, portraitStyle }) => {
  const [nodeId, setNodeId] = useState(scene.start);
  const [li, setLi] = useState(0);
  const [shown, setShown] = useState(0);
  const [log, setLog] = useState<Line[]>([]);
  const [showLog, setShowLog] = useState(false);
  const [auto, setAuto] = useState(false);
  const [skipping, setSkipping] = useState(false);
  const affRef = useRef(0);
  const pathRef = useRef<string[]>([scene.start]);
  const choicesRef = useRef<string[]>([]);
  const endedRef = useRef(false);
  const lastChar = useRef<Record<'L' | 'R', { who: Who; face: Face } | null>>({ L: null, R: null });
  const seenBefore = useMemo(() => hasSeen(scene.id), [scene.id]);
  const activeSkin = useMemo<SkinId>(() => getSave().skin ?? 'skin1', [scene.id]);

  const node = scene.nodes[nodeId];
  const line: Line | undefined = node?.lines[li];
  const mood: Mood = line?.m ?? scene.mood;
  const ink = INK_MOODS.includes(mood);
  const full = line?.t ?? '';
  const typing = shown < full.length;
  const atChoices = !!node && li >= node.lines.length - 1 && !typing && !!node.choices?.length;
  const choices: Choice[] = (node?.choices ?? []).filter(c => !c.ng || ngPlus);

  if (line && isChar(line.s)) {
    const side = line.s === 'dousha' ? 'L' : 'R';
    lastChar.current[side] = { who: line.s, face: line.f ?? 'normal' };
  }
  const left = lastChar.current.L, right = lastChar.current.R;

  const end = useCallback(() => {
    if (endedRef.current) return;
    endedRef.current = true;
    onEnd({ aff: affRef.current, path: pathRef.current, choices: choicesRef.current });
  }, [onEnd]);

  useEffect(() => {
    if (!line) return;
    setShown(0);
    setLog(l => [...l, line]);
  }, [nodeId, li]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!line || shown >= full.length) return;
    const speed = getSave().settings.typeSpeed || 1;
    const ch = full[shown];
    const pause = '，。！？…、'.includes(ch) ? 90 : 0;
    const t = setTimeout(() => {
      setShown(s => Math.min(full.length, s + (skipping ? full.length : 1)));
      if (isChar(line.s) && ch.trim() && shown % 2 === 0) voiceBlip(line.s);
    }, skipping ? 10 : (28 + pause) / speed);
    return () => clearTimeout(t);
  }, [shown, full, line, skipping]);

  const advance = useCallback(() => {
    if (!node || endedRef.current) return;
    if (typing) { setShown(full.length); return; }
    if (li < node.lines.length - 1) { setLi(li + 1); sfx('type'); return; }
    if (choices.length) return;
    if (node.next) { setNodeId(node.next); setLi(0); pathRef.current.push(node.next); sfx('type'); }
    else end();
  }, [node, typing, full, li, choices.length, end]);

  const choose = useCallback((c: Choice) => {
    sfx('confirm');
    affRef.current += c.aff ?? 0;
    choicesRef.current.push(c.t);
    setLog(l => [...l, { s: 'dousha', t: `▶ ${c.t}` }]);
    if (c.next) { setNodeId(c.next); setLi(0); pathRef.current.push(c.next); }
    else end();
  }, [end]);

  useEffect(() => {
    if (atChoices || showLog) return;
    if (skipping && !typing) { const t = setTimeout(advance, 60); return () => clearTimeout(t); }
    if (auto && !typing) { const t = setTimeout(advance, 900 + full.length * 45); return () => clearTimeout(t); }
  }, [auto, skipping, typing, atChoices, showLog, advance, full.length]);

  useEffect(() => {
    const kd = (e: KeyboardEvent) => {
      if (showLog) { if (e.code === 'Escape' || e.code === 'KeyL') { e.preventDefault(); setShowLog(false); } return; }
      if (e.code === 'ControlLeft' || e.code === 'ControlRight') { setSkipping(true); return; }
      if (e.code === 'KeyA') { setAuto(a => !a); return; }
      if (e.code === 'KeyL') { setShowLog(true); return; }
      if (atChoices) {
        const idx = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code);
        if (idx >= 0 && choices[idx]) { e.preventDefault(); choose(choices[idx]); }
        return;
      }
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') {
        e.preventDefault();
        if (!e.repeat) advance();
      }
    };
    const ku = (e: KeyboardEvent) => {
      if (e.code === 'ControlLeft' || e.code === 'ControlRight') setSkipping(false);
    };
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    return () => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); };
  }, [advance, atChoices, choices, choose, showLog]);

  if (!line) return null;
  const isNote = line.s === 'note';
  const isNarr = line.s === 'narr';
  const isDm = line.s === 'danmaku';
  const isDarkBg = mood === 'dark' || mood === 'wire';
  const isMangaUI = mood === 'manga';

  return (
    <div className="fixed inset-0 z-[90] flex flex-col justify-end select-none" onClick={() => !atChoices && !showLog && advance()}>
      <Backdrop chapter={scene.chapter} mood={mood} overlay={overlay} sceneId={scene.id} />

      {/* 顶部栏：标题 + 功能按钮 */}
      <div className="relative z-10 flex items-center justify-between px-4 pt-3 pb-1 pointer-events-none">
        <div className={`px-3 py-1 text-xs md:text-sm font-bold border-2 ${isMangaUI || isDarkBg ? 'bg-ink-black text-white border-white/80' : 'bg-white/95 text-ink border-ink'}`}
             style={{ boxShadow: '3px 3px 0 rgba(22,24,42,.35)' }}>
          {scene.title}
        </div>
        <div className="flex items-center gap-1.5 pointer-events-auto" onClick={e => e.stopPropagation()}>
          <button onClick={() => setAuto(a => !a)}
                  className={`px-2.5 py-1 text-xs font-bold border-2 flex items-center gap-1 ${auto ? 'bg-sakura text-white border-ink-black' : 'bg-white/95 text-ink border-ink'}`}
                  title="自动播放（A）"><Play size={12} /> 自动</button>
          {seenBefore && (
            <button onClick={() => end()}
                    className="px-2.5 py-1 text-xs font-bold border-2 bg-white/95 text-ink border-ink flex items-center gap-1"
                    title="跳过已读剧情"><FastForward size={12} /> 跳过</button>
          )}
          <button onClick={() => setShowLog(true)}
                  className="px-2.5 py-1 text-xs font-bold border-2 bg-white/95 text-ink border-ink flex items-center gap-1"
                  title="对话记录（L）"><History size={12} /> 回看</button>
        </div>
      </div>

      {/* 特殊道具：七点整熊猫闹钟 */}
      {node.prop === 'clock7' && <WallClock7 />}

      {/* 纸条卡片 */}
      {isNote && (
        <div className="relative z-10 flex-1 flex items-center justify-center px-6 pointer-events-none">
          <div className="anim-pop max-w-md w-full bg-[#fffbe8] border-[3px] border-ink-black px-6 py-5 -rotate-1"
               style={{ boxShadow: '6px 6px 0 rgba(22,24,42,.35)' }}>
            <div className="text-xs font-bold text-ink/60 mb-2 tracking-wider">便签纸条</div>
            <div className="text-base md:text-lg font-bold text-ink-black whitespace-pre-line leading-relaxed">
              {full.slice(0, shown)}
            </div>
          </div>
        </div>
      )}

      {/* 立绘与选项舞台 */}
      <div className="relative z-10 flex-1 flex flex-col justify-end">
        {atChoices && (
          <div className="mx-auto w-[min(92vw,680px)] mb-4 flex flex-col gap-2.5 px-2 z-20" onClick={e => e.stopPropagation()}>
            {choices.map((c, idx) => (
              <button
                key={idx}
                onClick={() => choose(c)}
                className={`anim-up text-left px-4 py-3 border-[3px] font-bold text-sm md:text-base transition-transform hover:-translate-y-0.5 active:translate-y-0 ${
                  c.ng
                    ? 'bg-[#fff0f6] border-[#db2777] text-[#9d174d]'
                    : isMangaUI
                      ? 'bg-white border-ink-black text-ink-black hover:bg-[#f1f3f9]'
                      : isDarkBg
                        ? 'bg-[#151a36]/95 border-[#93c5fd] text-white hover:bg-[#1e264d]'
                        : 'bg-white/95 border-ink text-ink hover:bg-[#eef4ff]'
                }`}
                style={{ boxShadow: `4px 4px 0 ${c.ng ? '#db2777' : isDarkBg ? '#3b82f6' : '#16182a'}` }}
              >
                <span className="inline-block w-5 text-xs opacity-60">{idx + 1}.</span>{c.t}
              </button>
            ))}
          </div>
        )}

        {/* 左右立绘（第一章=纯像素 / 第二章=3D体素 / 间章与后续章节=高清二次元） */}
        {!isNote && (
          <div className="mx-auto w-[min(96vw,840px)] flex items-end justify-between px-4 md:px-10 -mb-2 pointer-events-none">
            <div>
              {left && (
                <PortraitSlot
                  chapter={scene.chapter}
                  who={left.who}
                  face={left.face}
                  mood={mood}
                  ink={ink}
                  active={line.s === left.who}
                  side="L"
                  skin={activeSkin}
                  portraitStyle={portraitStyle}
                />
              )}
            </div>
            <div>
              {right && (
                <PortraitSlot
                  chapter={scene.chapter}
                  who={right.who}
                  face={right.face}
                  mood={mood}
                  ink={ink}
                  active={line.s === right.who}
                  side="R"
                  skin={activeSkin}
                  portraitStyle={portraitStyle}
                />
              )}
            </div>
          </div>
        )}
      </div>

      {/* 底部对话框 */}
      {!isNote && (
        <div className="relative z-20 mx-auto w-[min(96vw,860px)] mb-4 md:mb-6 px-2">
          <div
            className={`relative border-[3px] px-5 pt-4 pb-5 min-h-[118px] md:min-h-[132px] ${
              isMangaUI
                ? 'bg-white border-ink-black text-ink-black'
                : isDarkBg
                  ? 'bg-[#12162e]/95 border-[#93c5fd] text-white'
                  : 'bg-[#fffdf6]/95 border-ink text-ink-black'
            }`}
            style={{ boxShadow: isMangaUI ? '6px 6px 0 #16182a' : '6px 6px 0 rgba(22,24,42,.45)' }}
          >
            {!isNarr && (
              <div
                className="absolute -top-4 left-4 px-3.5 py-0.5 text-sm md:text-base font-display border-[2.5px] border-ink-black text-white"
                style={{
                  background: isMangaUI ? '#16182a' : (SPEAKER_COLOR[line.s] ?? '#3b6fd8'),
                  boxShadow: '2px 2px 0 #16182a',
                }}
              >
                {SPEAKER_NAME[line.s]}
              </div>
            )}

            <div className={`text-base md:text-lg leading-relaxed font-bold ${isNarr ? 'italic opacity-85' : ''} ${isDm ? 'text-center tracking-wide' : ''}`}>
              {full.slice(0, shown)}
              {!typing && !atChoices && (
                <span className="inline-block ml-1.5 text-sakura animate-bounce">▼</span>
              )}
            </div>

            <div className="absolute right-3 bottom-1.5 text-[11px] opacity-45">
              {atChoices ? '按 1~3 选择' : '空格 / 点击继续 · 按住 Ctrl 快进'}
            </div>
          </div>
        </div>
      )}

      {/* 回看弹窗 */}
      {showLog && (
        <div className="fixed inset-0 z-30 bg-ink-black/70 flex items-center justify-center p-4" onClick={e => { e.stopPropagation(); setShowLog(false); }}>
          <div className="bg-paper border-[3px] border-ink-black w-[min(92vw,680px)] max-h-[78vh] flex flex-col"
               style={{ boxShadow: '6px 6px 0 #16182a' }} onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-4 py-2.5 border-b-2 border-ink-black bg-white">
              <span className="font-display text-base text-ink">对话记录</span>
              <button onClick={() => setShowLog(false)} className="p-1 hover:bg-ink/10"><X size={18} /></button>
            </div>
            <div className="overflow-y-auto p-4 space-y-2.5 text-sm">
              {log.map((item, i) => (
                <div key={i} className="leading-relaxed">
                  {item.s !== 'narr' && (
                    <span className="font-bold mr-2" style={{ color: SPEAKER_COLOR[item.s] ?? '#1e3a8a' }}>
                      {SPEAKER_NAME[item.s]}
                    </span>
                  )}
                  <span className={item.s === 'narr' ? 'italic text-ink/70' : 'text-ink-black'}>{item.t}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DialogueSystem;
