// ============================================================
// 《快醒醒！》用的像素精灵与电子 LED 屏组件
//  · 优先加载精绘 64×64 / 80×64 原生像素图（public/wakeup/alien.png、penguin_a.png、penguin_b.png、pair.png）
//  · 搭配轻量 CSS 点阵网纹 + 扫描线 + 四角科技准星玻璃框（零千级 SVG 节点卡顿，60fps 丝滑）
//  · 图片缺失时自动无痕回退内置 SVG 点阵精灵，兼容所有 dev 验收页
// ============================================================
import React, { useState } from 'react';

export const PIXEL_COLORS: Record<string, string> = {
  O: '#12407e', D: '#1b58aa', M: '#347cde', L: '#acd8ff', W: '#ffffff', K: '#0d2a5c', Y: '#f2c96b',
};

export const PENGUIN_A: string[] = [
  '................................',
  '............OOOOOOOO............',
  '..........OODDDDDDDDOO..........',
  '.........ODDDDDDDDDDDDO.........',
  '........ODDDDDDDDDDDDDDO........',
  '.......ODDDDDDDDDDDDDDDDO.......',
  '.......ODDWWWDDDDDDWWWDDO.......',
  '......ODDWWKKWDDDDWKKWWDDO......',
  '......ODDWWKKWDDDDWKKWWDDO......',
  '......ODDDWWWLLLLLLWWWDDDO......',
  '......ODDDDLLLLYYLLLLDDDDO......',
  '.......ODDDLLLYYYYLLLDDDO.......',
  '.......ODDLLLLLYYLLLLLDDO.......',
  '......ODDLLLLLLLLLLLLLLDDO......',
  '.....ODDLLLLLWLLLLLLLLLLDDO.....',
  '....OMDDLLLLWWLLLLLLLLLLDDMO....',
  '...OMMDDLLLLWLLLLLLLLLLLDDMMO...',
  '..OMMMDDLLLLLLLLLLLLLLLLDDMMMO..',
  '..OMMDDLLLLLLLLLLLLLLLLLLDDMMO..',
  '..OMMODLLLLLLLLLLLLLLLLLLDOMMO..',
  '..OMO.DLLLLLLLLLLLLLLLLLLD.OMO..',
  '...O..DLLLLLLLLLLLLLLLLLLD..O...',
  '......DLLLLLLLLLLLLLLLLLLD......',
  '......DDLLLLLLLLLLLLLLLLDD......',
  '.......DDLLLLLLLLLLLLLLDD.......',
  '........DDLLLLLLLLLLLLDD........',
  '.........DDDLLLLLLLLDDD.........',
  '..........ODDDDDDDDDDO..........',
  '........YYYYY......YYYYY........',
  '.......YYYYYY......YYYYYY.......',
  '................................',
  '................................',
];

export const PENGUIN_B: string[] = [
  '................................',
  '............OOOOOOOO............',
  '..........OODDDDDDDDOO..........',
  '.........ODDDDDDDDDDDDO.........',
  '........ODDDDDDDDDDDDDDO........',
  '.......ODDDDDDDDDDDDDDDDO.......',
  '.......ODDWWWDDDDDDWWWDDO.......',
  '......ODDWWKKWDDDDWKKWWDDO......',
  '......ODDWWKKWDDDDWKKWWDDO......',
  '......ODDDWWWLLLLLLWWWDDDO......',
  '......ODDDDLLLLYYLLLLDDDDO......',
  '.......ODDDLLLYYYYLLLDDDO.......',
  '.......ODDLLLLLYYLLLLLDDO.......',
  '......ODDLLLLLLLLLLLLLLDDO......',
  '.....ODDLLLLLWLLLLLLLLLLDDO.....',
  '....OMDDLLLLWWLLLLLLLLLLDDMO....',
  '..OOMMDDLLLLWLLLLLLLLLLLDDMMOO..',
  '.OMMMMDDLLLLLLLLLLLLLLLLDDMMMMO.',
  '.OMMMDDLLLLLLLLLLLLLLLLLLDDMMMO.',
  '..OMODDLLLLLLLLLLLLLLLLLLDDOMO..',
  '...O..DLLLLLLLLLLLLLLLLLLD..O...',
  '......DLLLLLLLLLLLLLLLLLLD......',
  '......DLLLLLLLLLLLLLLLLLLD......',
  '......DDLLLLLLLLLLLLLLLLDD......',
  '.......DDLLLLLLLLLLLLLLDD.......',
  '........DDLLLLLLLLLLLLDD........',
  '.........DDDLLLLLLLLDDD.........',
  '..........ODDDDDDDDDDO..........',
  '........YYYYY......YYYYY........',
  '.......YYYYYY......YYYYYY.......',
  '................................',
  '................................',
];

export const ALIEN: string[] = [
  '................................',
  '................................',
  '...........OOOOOOOOOO...........',
  '.........OOMMMMMMMMMMOO.........',
  '........OMMMMMMMMMMMMMMO........',
  '.......OMMMMMMMMMMMMMMMMO.......',
  '......OMMMMMMMMMMMMMMMMMMO......',
  '.....OMMMMMMMMMMMMMMMMMMMMO.....',
  '.....OMMMMMMMMMMMMMMMMMMMMO.....',
  '....OMMKKKKKMMMMMMMMKKKKKMMO....',
  '....OMKKKKKKKMMMMMMKKKKKKKMO....',
  '....OMKKWKKKKKMMMMKKKKKWKKMO....',
  '....OMMKKKKKKKMMMMKKKKKKKMMO....',
  '.....OMMKKKKKMMMMMMKKKKKMMO.....',
  '.....OMMMMMMMMMMMMMMMMMMMMO.....',
  '......OMMMMMMMMMMMMMMMMMMO......',
  '.......OMMMMMMMMMMMMMMMMO.......',
  '........OMMMMMMKKMMMMMMO........',
  '.........OMMMMMMMMMMMMO.........',
  '..........OMMMMMMMMMMO..........',
  '...........OOMMMMMMOO...........',
  '.............OOOOOO.............',
  '................................',
];

export const PAIR: string[] = [
  '........................................',
  '..........................OOOOO.........',
  '.....OO....OO...........OOOOOOOOO.......',
  '....OOOO..OOOO.........OOOOOOOOOOO......',
  '....OOOOOOOOOO........OOOOOOOOOOOOO.....',
  '.....OOOOOOOO.........OOOOOOOOOOOOO.....',
  '....OOOOOOOOOO........OOOOOOOOOOOOO.....',
  '....OOOOOOOOOO........OOOOOOOOOOOOO.....',
  '....OOOOOOOOOO........OOOOOOOOOOOOO.....',
  '.....OOOOOOOO.........OOOOOOOOOOOOO.....',
  '......OOOOOO..........OOOOOOOOOOOOO.....',
  '.......OOOO...........OOOOOOOOOOOOO.....',
  '.....OOOOOOOO.........OOOOOOOOOOOOO.....',
  '....OOOOOOOOOO........OOOOOOOOOOOOO.....',
  '...OOOOOOOOOOOO.......OOOOOOOOOOOOO.....',
  '...OOOOOOOOOOOO.......OOOOOOOOOOOOO.....',
  '..OO.OOOOOOOOOOO.....OOOOOOOOOOOOOOO....',
  '..OO.OOOOOOOOOOOOOOOOOO.OOOOOOOOO.OO....',
  '..OO.OOOOOOOOOO.OOOOOO..OOOOOOOOO.OO....',
  '..O..OOOOOOOOOO.........OOOOOOOOO..O....',
  '.....OOOOOOOOOO.........OOOOOOOOO.......',
  '....OOOOOOOOOOOO........OOOOOOOOO.......',
  '....OOOOOOOOOOOO.......OOOOOOOOOOO......',
  '....OOOOOOOOOOOO.......OOOOOOOOOOO......',
  '.....OOO....OOO.......OOOOOOOOOOOOO.....',
  '.....OOO....OOO.......OOOOOOOOOOOOO.....',
  '.....OOO....OOO........OOO.....OOO......',
  '.....OOO....OOO........OOO.....OOO......',
  '.....OOO....OOO........OOO.....OOO......',
  '.....OOO....OOO........OOO.....OOO......',
  '.....OOO....OOO........OOO.....OOO......',
  '....OOOO....OOOO.......OOO.....OOO......',
  '....OOOO....OOOO......OOOO.....OOOO.....',
  '........................................',
];

/** 电子屏（点阵）配色（SVG 兜底用） */
export const LED_COLORS: Record<string, string> = {
  O: '#5aaeff', D: '#2f72d6', M: '#3d8bef', L: '#a6dcff', W: '#eaf7ff', K: '', Y: '#8fe3ff',
};

export const LedSprite: React.FC<{ grid: string[]; colors?: Record<string, string>; className?: string; style?: React.CSSProperties; title?: string; panel?: boolean; dim?: number }> = ({ grid, colors = LED_COLORS, className, style, title, panel = true, dim = 1 }) => {
  const w = Math.max(...grid.map(r => r.length)), h = grid.length, pad = 2;
  const W = w + pad * 2, H = h + pad * 2;
  const body = React.useMemo(() => {
    const dots: React.ReactElement[] = [];
    grid.forEach((row, y) => {
      for (let x = 0; x < w; x++) {
        const c = row[x] ?? '.';
        const col = colors[c];
        if (c === '.' || !col) dots.push(<circle key={`${x}-${y}`} cx={x + 0.5 + pad} cy={y + 0.5 + pad} r={0.3} fill="#4a86d8" opacity={0.1} />);
        else dots.push(<circle key={`${x}-${y}`} cx={x + 0.5 + pad} cy={y + 0.5 + pad} r={0.43} fill={col} opacity={dim} />);
      }
    });
    return (
      <>
        <defs>
          <filter id="led-glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="0.45" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <pattern id="led-scan" width="1" height="1" patternUnits="userSpaceOnUse"><rect width="1" height="0.12" fill="rgba(0,0,0,.35)" /></pattern>
        </defs>
        {panel && <rect x={0.2} y={0.2} width={W - 0.4} height={H - 0.4} rx={W * 0.12} fill="#0a1834" stroke="#3d7fe0" strokeWidth={0.35} strokeOpacity={0.8} />}
        <g filter="url(#led-glow)">{dots}</g>
        {panel && <rect x={0.2} y={0.2} width={W - 0.4} height={H - 0.4} rx={W * 0.12} fill="url(#led-scan)" />}
        {panel && <rect x={1} y={0.9} width={W * 0.55} height={H * 0.18} rx={W * 0.08} fill="rgba(255,255,255,.06)" />}
      </>
    );
  }, [grid, colors, panel, dim, w, W, H]);
  return <svg viewBox={`0 0 ${W} ${H}`} className={className} style={style} role="img" aria-label={title}>{body}</svg>;
};

export const PixelSprite: React.FC<{ grid: string[]; colors?: Record<string, string>; className?: string; style?: React.CSSProperties; title?: string }> = ({ grid, colors = PIXEL_COLORS, className, style, title }) => {
  const w = Math.max(...grid.map(r => r.length)), h = grid.length;
  const rects: React.ReactElement[] = [];
  grid.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const c = row[x];
      if (c === '.') { x++; continue; }
      let e = x + 1; while (e < row.length && row[e] === c) e++;
      rects.push(<rect key={`${x}-${y}`} x={x} y={y} width={e - x} height={1} fill={colors[c] ?? '#000'} />);
      x = e;
    }
  });
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={className} style={{ imageRendering: 'pixelated', ...style }} shapeRendering="crispEdges" role="img" aria-label={title}>
      {rects}
    </svg>
  );
};

// ---------------- 升级版电子像素图标（读取 public/wakeup/*.png，无缝回退 SVG） ----------------
const WAKEUP_BASE = import.meta.env.BASE_URL + 'wakeup/';
const FALLBACK_GRID = { alien: ALIEN, penguin_a: PENGUIN_A, penguin_b: PENGUIN_B } as const;

export const CyberLedIcon: React.FC<{
  kind: 'alien' | 'penguin_a' | 'penguin_b';
  panel?: boolean;
  className?: string;
  style?: React.CSSProperties;
  title?: string;
}> = ({ kind, panel = true, className, style, title }) => {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return <LedSprite grid={FALLBACK_GRID[kind]} panel={panel} className={className} style={style} title={title} />;
  }
  const src = `${WAKEUP_BASE}${kind}.png`;

  if (!panel) {
    return (
      <div className={className} style={style}>
        <img
          src={src}
          alt={title ?? ''}
          onError={() => setFailed(true)}
          className="pixel w-full h-full object-contain"
          style={{ imageRendering: 'pixelated' }}
        />
      </div>
    );
  }

  return (
    <div
      className={`${className ?? ''} overflow-hidden`}
      style={{
        borderRadius: '14%',
        background: 'radial-gradient(circle at 50% 42%, #0e2450 0%, #07142e 72%, #040c1f 100%)',
        border: '2px solid rgba(92, 172, 255, 0.78)',
        boxShadow: '0 0 26px rgba(56, 136, 245, 0.36), inset 0 0 22px rgba(72, 152, 255, 0.24)',
        ...style,
      }}
      role="img"
      aria-label={title}
    >
      {/* 微细 LED 像素灯珠矩阵底纹 */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(rgba(100, 175, 255, 0.16) 1px, transparent 1.2px)',
          backgroundSize: '4px 4px',
        }}
      />
      {/* 精绘 64×64 电子像素精灵 */}
      <img
        src={src}
        alt=""
        onError={() => setFailed(true)}
        className="pixel relative w-full h-full object-contain p-[6%]"
        style={{
          imageRendering: 'pixelated',
          filter: 'drop-shadow(0 0 8px rgba(96, 192, 255, 0.55))',
        }}
      />
      {/* 细扫描线 + 玻璃左上角高光反光 */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: 'repeating-linear-gradient(0deg, rgba(0, 0, 0, 0.24) 0 1px, transparent 1px 3px)',
        }}
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'linear-gradient(142deg, rgba(255, 255, 255, 0.13) 0%, rgba(255, 255, 255, 0.03) 34%, transparent 42%)',
        }}
      />
      {/* 四角微细电子准星框 */}
      <span className="absolute left-2 top-2 w-2.5 h-2.5 border-l-2 border-t-2 border-[#93dbff]/70 pointer-events-none" />
      <span className="absolute right-2 top-2 w-2.5 h-2.5 border-r-2 border-t-2 border-[#93dbff]/70 pointer-events-none" />
      <span className="absolute left-2 bottom-2 w-2.5 h-2.5 border-l-2 border-b-2 border-[#93dbff]/70 pointer-events-none" />
      <span className="absolute right-2 bottom-2 w-2.5 h-2.5 border-r-2 border-b-2 border-[#93dbff]/70 pointer-events-none" />
    </div>
  );
};

export const MistPairSprite: React.FC<{ className?: string; style?: React.CSSProperties; title?: string }> = ({ className, style, title }) => {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return <PixelSprite grid={PAIR} colors={{ O: '#c3d5ec' }} className={className} style={style} title={title} />;
  }
  return (
    <img
      src={`${WAKEUP_BASE}pair.png`}
      alt={title ?? '豆沙和室友姐的剪影'}
      onError={() => setFailed(true)}
      className={`pixel ${className ?? ''}`}
      style={{ imageRendering: 'pixelated', ...style }}
    />
  );
};
