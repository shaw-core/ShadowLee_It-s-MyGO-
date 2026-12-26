// ============================================================
// 原创配乐曲目表（每个场景一首）
// 旋律写法：每小节 8 个八分音符；「-」延长上一个音，「.」休止，「e5,d5」把一个八分拆成两个十六分
// 第一章：8bit 方波 / 三角波（漫画的世界）
// 第二章：钟琴、拨弦、长音垫和大混响（多出来的一维，空气感）
// ============================================================
import { TrackDef } from './synth';

const T: TrackDef[] = [
  // ---------------- 标题：晚安电台 ----------------
  {
    id: 'title', title: '晚安电台', bpm: 84, swing: 0.16, space: 0.7,
    chords: ['Fmaj7', 'Em7 A7', 'Dm7', 'Cm7 F7', 'Bbmaj7', 'Am7 D7', 'Gm7', 'C7sus4 C7'],
    lead: {
      inst: 'pulse', vol: 0.42, bars: [
        '. a4 c5 e5 - d5 c5 a4',
        'g4 - - . e5 d5 c#5 a4',
        'd5 - f5 - a5 - g5 f5',
        'eb5 - d5 c5 - a4 . .',
        'd5 - c5 a4 - f4 g4 a4',
        'c5 - - e5 - f#5 a5 -',
        'g5 - f5 d5 - bb4 a4 g4',
        'f4 - g4 - - e4 . .',
      ],
    },
    arp: { inst: 'epiano', style: 'off8', vol: 0.34, oct: 0 },
    bass: { inst: 'softbass', style: 'rootFifth', vol: 0.5 },
    drums: { kick2: 'x......x..x.....', rim: '....x.......x...', hat: 'x.x.x.x.x.x.x.xo', crackle: 'x...x...x...x...', vol: 0.5 },
  },

  // ---------------- 第一章 · 1 房间：直播开始前 ----------------
  {
    id: 'c1_1', title: '直播开始前', bpm: 120, space: 0.35,
    chords: ['C', 'Am', 'F', 'G', 'C', 'Am', 'Dm7', 'G7', 'F', 'G', 'Em', 'Am', 'F', 'G', 'C', 'C'],
    lead: {
      inst: 'pulse', vol: 0.5, bars: [
        'e5 . g5 . c6 - b5 g5',
        'a5 - e5 - c5 . e5 .',
        'f5 . a5 . c6 - a5 f5',
        'g5 - - . d5 . b4 .',
        'e5 . g5 . c6 - d6 e6',
        'c6 - a5 - e5 . a5 .',
        'f5 - e5 d5 - c5 a4 .',
        'b4 - d5 - g5 - - .',
        'a5 . a5 g5 a5 - c6 -',
        'b5 . b5 a5 g5 - d5 -',
        'e5 . g5 - b5 - g5 e5',
        'a5 - - . c6 - b5 a5',
        'f5 . a5 . c6 - f6 -',
        'd6 - b5 - g5 - d5 -',
        'e5 . g5 . e5 . c5 .',
        'c5 - - - . . . .',
      ],
    },
    arp: { inst: 'chipArp', style: 'up16', vol: 0.3, oct: 0 },
    bass: { inst: 'tri', style: 'octave', vol: 0.55 },
    drums: { kick: 'x.......x.......', snare: '....x.......x...', hat: '..x...x...x...x.', fill: { snare: '....x.....x.xxxx' }, vol: 0.55 },
  },

  // ---------------- 第一章 · 2 黄昏的街：路灯一盏一盏亮起来 ----------------
  {
    id: 'c1_2', title: '黄昏的路灯', bpm: 108, swing: 0.1, space: 0.4,
    chords: ['Ebmaj7', 'Dm7', 'Cm7', 'F7', 'Ebmaj7', 'Dm7 G7', 'Cm7', 'F7sus4 F7',
      'Gm7', 'Cm7 F7', 'Bbmaj7', 'Ebmaj7', 'Am7 D7', 'Gm7', 'Cm7', 'F7'],
    lead: {
      inst: 'pulse', vol: 0.48, bars: [
        'bb4 - d5 - g5 - f5 d5',
        'f5 - - . c5 d5 f5 a5',
        'g5 - - eb5 - c5 bb4 g4',
        'a4 - c5 - eb5 - d5 c5',
        'bb4 - d5 - g5 - bb5 a5',
        'f5 - d5 - b4 - d5 f5',
        'eb5 - d5 c5 - bb4 g4 bb4',
        'c5 - - - bb4 - a4 .',
        'd5 . f5 . bb5 - a5 g5',
        'g5 - eb5 - a5 - f5 eb5',
        'd5 - f5 - a5 - c6 -',
        'bb5 - g5 - - . d5 eb5',
        'e5 - g5 - f#5 - a5 c6',
        'bb5 - - a5 g5 - d5 -',
        'eb5 - g5 - c6 - bb5 g5',
        'a5 - - - f5 - eb5 c5',
      ],
    },
    arp: { inst: 'square', style: 'off8', vol: 0.22, oct: 0 },
    bass: { inst: 'tri', style: 'octave', vol: 0.55 },
    drums: { kick: 'x.....x...x.....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', fill: { snare: '....x.......x.xx' }, vol: 0.5 },
  },

  // ---------------- 第一章 · 3 深夜公寓：隔墙的吹风机 ----------------
  {
    id: 'c1_3', title: '隔墙的吹风机', bpm: 92, space: 0.55,
    chords: ['Dm', 'Bbmaj7', 'Gm7', 'A7', 'Dm', 'Bbmaj7', 'Gm7', 'A7sus4 A7'],
    lead: {
      inst: 'pulse', vol: 0.42, bars: [
        'd5 - - . f5 - e5 d5',
        'a4 - - - . . . .',
        'bb4 - d5 - f5 - e5 d5',
        'c#5 - - - e5 - . .',
        'a5 - - g5 f5 - e5 d5',
        'f5 - - - d5 - . .',
        'g5 - f5 e5 d5 - bb4 -',
        'a4 - - - . . c#5 .',
      ],
    },
    arp: { inst: 'chipArp', style: 'up8', vol: 0.22, oct: 1 },
    bass: { inst: 'tri', style: 'half', vol: 0.5 },
    drums: { kick: 'x.........x.....', rim: '....x.......x..o', shaker: '..o...o...o...o.', vol: 0.45 },
  },

  // ---------------- 第一章 · 4 快递站：传送带不停 ----------------
  {
    id: 'c1_4', title: '传送带不停', bpm: 132, space: 0.3,
    chords: ['G', 'F', 'C', 'G', 'G', 'F', 'C', 'D'],
    lead: {
      inst: 'pulse', vol: 0.48, bars: [
        'g5 g5 . d5 g5 . a5 b5',
        'c6 - a5 f5 - c5 . f5',
        'e5 e5 . c5 e5 . g5 a5',
        'b5 - - . d6 - b5 .',
        'g5 g5 . d5 g5 . a5 b5',
        'c6 - a5 f5 - a5 c6 d6',
        'e6 - d6 c6 - g5 . e5',
        'f#5 - a5 - d6 - - .',
      ],
    },
    arp: { inst: 'chipArp', style: 'up16', vol: 0.26, oct: 0 },
    bass: { inst: 'tri', style: 'root8', vol: 0.55 },
    drums: { kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'oxoxoxoxoxoxoxox', fill: { snare: '....x...x.x.xxxx' }, vol: 0.5 },
  },

  // ---------------- 第一章 · 5 回家的路：萤火虫 ----------------
  {
    id: 'c1_5', title: '萤火虫回家', bpm: 98, space: 0.55,
    chords: ['A', 'E/G#', 'F#m', 'E', 'D', 'A/C#', 'Bm7', 'E7sus4 E7'],
    lead: {
      inst: 'pulse', vol: 0.44, bars: [
        'c#5 - e5 - a5 - - g#5',
        'b5 - - - g#5 - e5 -',
        'a5 - c#6 - b5 a5 f#5 -',
        'g#5 - - - . . e5 f#5',
        'f#5 - a5 - d6 - c#6 b5',
        'c#6 - - - a5 - e5 -',
        'd5 - f#5 - a5 - b5 a5',
        'a5 - - g#5 - - . .',
      ],
    },
    arp: { inst: 'chipArp', style: 'updown8', vol: 0.24, oct: 1 },
    bass: { inst: 'tri', style: 'rootFifth', vol: 0.5 },
    drums: { kick: 'x.......x.......', hat: '..x...x...x...x.', shaker: 'o.o.o.o.o.o.o.o.', vol: 0.45 },
  },

  // ---------------- 第一章 · 6 弹幕：流星雨 ----------------
  {
    id: 'c1_6', title: '弹幕流星雨', bpm: 148, space: 0.3,
    chords: ['Em', 'C', 'G', 'D', 'Em', 'C', 'Am', 'B7'],
    lead: {
      inst: 'pulse', vol: 0.48, bars: [
        'e5 . e5 g5 . b5 . e6',
        'd6 . c6 . b5 . g5 .',
        'b5 . b5 d6 . g6 . f#6',
        'e6 - d6 - a5 - f#5 -',
        'e5 . e5 g5 . b5 . e6',
        'g6 - f#6 e6 - d6 c6 -',
        'c6 - b5 a5 - e5 a5 c6',
        'd#6 - - - f#6 - b5 -',
      ],
    },
    arp: { inst: 'chipArp', style: 'up16', vol: 0.28, oct: 0 },
    bass: { inst: 'tri', style: 'octave', vol: 0.58 },
    drums: { kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', ohat: '..o...o...o...o.', fill: { snare: '....x.x.x.xxxxxx' }, vol: 0.52 },
  },

  // ---------------- 第一章 · 7 天台：门前的风 ----------------
  {
    id: 'c1_7', title: '门前的风', bpm: 82, space: 0.65,
    chords: ['Am', 'F', 'C', 'G', 'Am', 'F', 'C', 'E7', 'F', 'G', 'Em7', 'Am', 'Dm7', 'G', 'C', 'C'],
    lead: {
      inst: 'pulse', vol: 0.44, bars: [
        'e5 - - - c5 - d5 e5',
        'f5 - - - e5 - c5 a4',
        'g4 - - - c5 - d5 e5',
        'd5 - - - . . . .',
        'e5 - - - c5 - d5 e5',
        'a5 - - - g5 - f5 e5',
        'e5 - - - d5 - c5 d5',
        'b4 - - - g#4 - . .',
        'c5 - f5 - a5 - g5 f5',
        'g5 - - - d5 - e5 f5',
        'g5 - - - b5 - a5 g5',
        'e5 - - - . . c5 d5',
        'f5 - - - a5 - c6 -',
        'b5 - - - g5 - d5 -',
        'c6 - - - b5 - g5 e5',
        'c5 - - - - - . .',
      ],
    },
    arp: { inst: 'piano', style: 'broken8', vol: 0.36, oct: 0 },
    bass: { inst: 'tri', style: 'long', vol: 0.45 },
    drums: { from: 8, kick: 'x.......x.......', snare: '....x.......x...', hat: '..x...x...x...x.', vol: 0.45 },
  },

  // ---------------- 第二章 · 1 多出来的一维 ----------------
  {
    id: 'c2_1', title: '多出来的一维', bpm: 100, space: 1,
    chords: ['Dmaj7', 'E/D', 'Bm7', 'Gmaj7', 'Dmaj7', 'E/D', 'F#m7', 'Gmaj7 A'],
    lead: {
      inst: 'bell', vol: 0.5, bars: [
        'f#5 - a5 - c#6 - - a5',
        'g#5 - - - b5 - e5 -',
        'd6 - c#6 - b5 - f#5 -',
        'a5 - - - . . f#5 g5',
        'a5 - f#5 - c#6 - e6 -',
        'd6 - b5 - g#5 - e5 -',
        'a5 - c#6 - e6 - c#6 -',
        'b5 - - - a5 - - .',
      ],
    },
    pad: { inst: 'pad', vol: 0.35 },
    arp: { inst: 'pluck', style: 'updown8', vol: 0.3, oct: -1 },
    bass: { inst: 'sub', style: 'long', vol: 0.5 },
    drums: { kick2: 'x.......x.......', shaker: '..o...o...o...o.', vol: 0.45 },
  },

  // ---------------- 第二章 · 2 空中回廊（远处是那条街） ----------------
  {
    id: 'c2_2', title: '远处的那条街', bpm: 92, swing: 0.12, space: 0.9,
    chords: ['Cmaj7', 'Bm7', 'Am7', 'D', 'Cmaj7', 'Bm7 E7', 'Am7', 'D7sus4'],
    lead: {
      inst: 'flute', vol: 0.5, bars: [
        'e5 - g5 - b5 - - a5',
        'f#5 - - - d5 - b4 -',
        'c5 - e5 - a5 - g5 e5',
        'f#5 - - - . . d5 e5',
        'g5 - e5 - b5 - c6 b5',
        'a5 - f#5 - g#5 - b5 -',
        'c6 - b5 a5 - e5 - g5',
        'g5 - - - f#5 - - .',
      ],
    },
    pad: { inst: 'pad', vol: 0.25 },
    arp: { inst: 'epiano', style: 'broken8', vol: 0.34, oct: 0 },
    bass: { inst: 'softbass', style: 'rootFifth', vol: 0.5 },
    drums: { kick2: 'x.....x...x.....', rim: '....x.......x...', shaker: '..o...o...o...o.', vol: 0.45 },
  },

  // ---------------- 第二章 · 3 线框断层塔 ----------------
  {
    id: 'c2_3', title: '断层塔', bpm: 96, space: 1,
    chords: ['Am9', 'Fmaj7', 'Dm9', 'Em7', 'Am9', 'Fmaj7', 'Dm7', 'E7sus4 E7'],
    lead: {
      inst: 'pluck', vol: 0.55, bars: [
        'e5 . b5 . c6 - b5 .',
        'a5 - - . e5 - c5 .',
        'f5 . e6 . d6 - a5 .',
        'g5 - - - b5 - - .',
        'e5 . b5 . c6 - e6 .',
        'd6 - c6 - a5 - e5 .',
        'f5 - a5 - c6 - d6 c6',
        'b5 - - - g#5 - - .',
      ],
    },
    pad: { inst: 'pad', vol: 0.3 },
    arp: { inst: 'bell', style: 'up16', vol: 0.16, oct: 1 },
    bass: { inst: 'sub', style: 'synco', vol: 0.5 },
    drums: { kick2: 'x.........x.....', snare: '....x.......x...', hat: 'o.o.o.o.o.o.o.o.', vol: 0.4 },
  },

  // ---------------- 第二章 · 4 云端跳线（傍晚的风） ----------------
  {
    id: 'c2_4', title: '傍晚的风', bpm: 112, space: 0.8,
    chords: ['Bbmaj7', 'C/Bb', 'Am7', 'Dm7', 'Gm7', 'C7', 'Fmaj7', 'F7'],
    lead: {
      inst: 'saw', vol: 0.45, bars: [
        'd5 - f5 - a5 - c6 a5',
        'g5 - - - e5 - c5 -',
        'e5 - g5 - c6 - a5 g5',
        'f5 - - - . . a5 c6',
        'bb5 - a5 - g5 - f5 d5',
        'e5 - - - g5 - bb5 -',
        'a5 - c6 - e6 - c6 a5',
        'f5 - - - . . . .',
      ],
    },
    pad: { inst: 'pad', vol: 0.22 },
    arp: { inst: 'pluck', style: 'up16', vol: 0.22, oct: 0 },
    bass: { inst: 'softbass', style: 'synco', vol: 0.55 },
    drums: { kick: 'x...x...x...x...', clap: '....x.......x...', ohat: '..o...o...o...o.', shaker: 'oooooooooooooooo', vol: 0.45 },
  },

  // ---------------- 第二章 · 5 世界的接缝 ----------------
  {
    id: 'c2_5', title: '世界的接缝', bpm: 88, space: 1,
    chords: ['Em', 'C', 'G', 'D', 'Em', 'C', 'G', 'D/F#', 'C', 'D', 'Bm', 'Em', 'C', 'D', 'G', 'G'],
    lead: {
      inst: 'bell', vol: 0.5, until: 8, bars: [
        'b4 - - - e5 - g5 -',
        'g5 - - - e5 - - -',
        'd5 - - - g5 - b5 -',
        'a5 - - - f#5 - - -',
        'b5 - - - g5 - e5 -',
        'e5 - - - g5 - c6 -',
        'b5 - - - d6 - b5 -',
        'a5 - - - - - . .',
        '. . . . . . . .', '. . . . . . . .', '. . . . . . . .', '. . . . . . . .',
        '. . . . . . . .', '. . . . . . . .', '. . . . . . . .', '. . . . . . . .',
      ],
    },
    lead2: {
      inst: 'saw', vol: 0.48, from: 8, bars: [
        '. . . . . . . .', '. . . . . . . .', '. . . . . . . .', '. . . . . . . .',
        '. . . . . . . .', '. . . . . . . .', '. . . . . . . .', '. . . . . . . .',
        'e6 - - - d6 - c6 -',
        'd6 - - - a5 - f#5 -',
        'd6 - - - f#6 - e6 d6',
        'e6 - - - b5 - - .',
        'c6 - d6 - e6 - g6 -',
        'f#6 - - - e6 - d6 -',
        'd6 - - - b5 - g5 -',
        'g5 - - - - - . .',
      ],
    },
    pad: { inst: 'pad', vol: 0.36 },
    arp: { inst: 'pluck', style: 'up8', vol: 0.24, oct: 0, from: 4 },
    bass: { inst: 'sub', style: 'long', vol: 0.55 },
    drums: { from: 8, kick2: 'x.......x.......', snare: '........x.......', hat: '..o...o...o...o.', vol: 0.5 },
  },

  // ---------------- 漫画分镜（第一章：八音盒） ----------------
  {
    id: 'manga', title: '分镜', bpm: 76, space: 0.8,
    chords: ['C', 'G/B', 'Am', 'Em/G', 'F', 'C/E', 'Dm7', 'G7'],
    lead: {
      inst: 'musicbox', vol: 0.95, bars: [
        'g5 - e5 - c6 - - g5',
        'd6 - - - b5 - g5 -',
        'c6 - a5 - e6 - - c6',
        'b5 - - - g5 - - -',
        'a5 - f5 - c6 - a5 -',
        'g5 - e5 - c6 - - e6',
        'd6 - c6 - a5 - f5 -',
        'g5 - - - b5 - d6 -',
      ],
    },
    pad: { inst: 'pad', vol: 0.34 },
    arp: { inst: 'musicbox', style: 'up8', vol: 0.34, oct: 0 },
  },

  // ---------------- 漫画分镜（第二章：3D 页，钟琴 + 长音） ----------------
  {
    id: 'manga3d', title: '另一面的分镜', bpm: 76, space: 1,
    chords: ['C', 'G/B', 'Am', 'Em/G', 'F', 'C/E', 'Dm7', 'G7'],
    lead: {
      inst: 'bell', vol: 0.45, bars: [
        'g5 - e5 - c6 - - g5',
        'd6 - - - b5 - g5 -',
        'c6 - a5 - e6 - - c6',
        'b5 - - - g5 - - -',
        'a5 - f5 - c6 - a5 -',
        'g5 - e5 - c6 - - e6',
        'd6 - c6 - a5 - f5 -',
        'g5 - - - b5 - d6 -',
      ],
    },
    pad: { inst: 'pad', vol: 0.32 },
    arp: { inst: 'pluck', style: 'updown8', vol: 0.18, oct: -1 },
    bass: { inst: 'sub', style: 'long', vol: 0.35 },
  },

  // ---------------- 尾声：门的另一边 ----------------
  {
    id: 'ending', title: '门的另一边', bpm: 72, space: 0.9,
    chords: ['Fmaj7', 'C/E', 'Dm7', 'Bbmaj7', 'Gm7', 'C7', 'Fmaj7', 'Fmaj7'],
    lead: {
      inst: 'piano', vol: 0.55, bars: [
        'a5 - - - c6 - e6 -',
        'g5 - - - e5 - g5 c6',
        'a5 - - - f5 - d5 -',
        'd5 - f5 - a5 - - -',
        'bb5 - - - a5 - g5 -',
        'e5 - - - g5 - bb5 -',
        'a5 - - - g5 - f5 -',
        'f5 - - - - - . .',
      ],
    },
    pad: { inst: 'pad', vol: 0.3 },
    arp: { inst: 'piano', style: 'broken8', vol: 0.3, oct: -1 },
    bass: { inst: 'sub', style: 'long', vol: 0.35 },
  },
  // ================= 间章（她们的家）专属配乐 =================
  // ---------------- 间章 · 家：傍晚的客厅（Lo-fi 电钢 + 拨弦，懒洋洋的同居日常） ----------------
  {
    id: 'interlude', title: '傍晚的客厅', bpm: 88, swing: 0.16, space: 0.6,
    chords: ['Gmaj7', 'F#m7', 'Em7', 'A7sus4 A7', 'Gmaj7', 'F#m7 Bm7', 'Em7', 'A7sus4 A7'],
    lead: {
      inst: 'epiano', vol: 0.31, bars: [
        '. d5 f#5 a5 - g5 f#5 e5',
        'f#5 - - . e5 - c#5 -',
        'b4 - d5 e5 - f#5 e5 d5',
        'e5 - - - . . a4 .',
        '. d5 f#5 a5 - b5 a5 f#5',
        'a5 - g5 f#5 - e5 - .',
        'g5 - f#5 e5 - d5 - b4',
        'c#5 - - - d5 - . .',
      ],
    },
    arp: { inst: 'pluck', style: 'off8', vol: 0.14, oct: -1 },
    bass: { inst: 'softbass', style: 'rootFifth', vol: 0.28 },
    drums: { kick2: 'x......x..x.....', rim: '....x.......x...', shaker: 'x.x.x.x.x.x.x.x.', crackle: 'x...x...x...x...', vol: 0.26 },
  },

  // ---------------- 厕所大战 · 标题：开播待机 ----------------
  {
    id: 'stream_title', title: '开播待机', bpm: 128, space: 0.35,
    chords: ['Am', 'F', 'C', 'G', 'Am', 'F', 'G', 'E7'],
    lead: {
      inst: 'pulse', vol: 0.45, bars: [
        'a5 - e5 - a5 c6 b5 a5',
        'f5 - c5 - f5 a5 g5 f5',
        'g5 - e5 - c5 e5 g5 c6',
        'b5 - - . g5 - d5 -',
        'a5 - e5 - a5 c6 e6 -',
        'd6 c6 a5 - f5 - a5 -',
        'g5 - b5 - d6 - b5 g5',
        'g#5 - - - e5 - . .',
      ],
    },
    arp: { inst: 'chipArp', style: 'up16', vol: 0.26, oct: 0 },
    bass: { inst: 'tri', style: 'octave', vol: 0.5 },
    drums: { kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', fill: { snare: '....x.....x.xxxx' }, vol: 0.5 },
  },

  // ---------------- 厕所大战 · 道中：厕所大战（快节奏 8bit，东方道中曲的感觉） ----------------
  {
    id: 'stream_battle', title: '厕所大战', bpm: 156, space: 0.3,
    chords: ['Em', 'C', 'D', 'B7', 'Em', 'C', 'Am', 'B7'],
    lead: {
      inst: 'pulse', vol: 0.45, bars: [
        'e5 g5 b5 e6 d6 b5 a5 g5',
        'e5,f#5 g5 - e5 c6 - b5 a5',
        'f#5 a5 d6 - c6 a5 f#5 d5',
        'd#5 f#5 b5 - a5 f#5 d#5 b4',
        'e5 g5 b5 e6 f#6 e6 d6 b5',
        'c6 - e6 - g6 f#6 e6 c6',
        'a5 c6 e6 - d6 c6 b5 a5',
        'b5 - d#6 - f#6 - - .',
      ],
    },
    arp: { inst: 'chipArp', style: 'up16', vol: 0.24, oct: 0 },
    bass: { inst: 'tri', style: 'root8', vol: 0.55 },
    drums: { kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.xx', fill: { snare: '....x...x.x.xxxx' }, vol: 0.55 },
  },

  // ---------------- 厕所大战 · Boss：Kimo熊来了（更急、更压迫的小调） ----------------
  {
    id: 'stream_boss', title: 'Kimo熊来了', bpm: 168, space: 0.35,
    chords: ['Am', 'Am', 'F', 'G', 'Dm', 'E7', 'Am', 'E7'],
    lead: {
      inst: 'saw', vol: 0.27, bars: [
        'a5 - c6 e6 - a6 g6 e6',
        'f6 e6 d6 c6 b5 c6 d6 e6',
        'f6 - e6 d6 - c6 a5 f5',
        'g5 - b5 d6 - g6 f6 d6',
        'f6 e6 d6 - a5 - d6 f6',
        'e6 - g#5 - b5 - d6 -',
        'c6 b5 a5 e5 c6 b5 a5 e5',
        'g#5 - b5 - e6 - - .',
      ],
    },
    arp: { inst: 'chipArp', style: 'up16', vol: 0.19, oct: 0 },
    bass: { inst: 'tri', style: 'octave', vol: 0.51 },
    drums: { kick: 'x.x.x.x.x.x.x.x.', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.xx', fill: { snare: '..x.x.x.xxxxxxxx' }, vol: 0.47 },
  },

  // ---------------- 桌游 · 情书对决（慵懒的爵士） ----------------
  {
    id: 'card_letter', title: '情书对决', bpm: 100, swing: 0.22, space: 0.55,
    chords: ['Dm9', 'G9', 'Cmaj7', 'Am7', 'Dm9', 'G9', 'Em7 A7', 'Dm7 G7'],
    lead: {
      inst: 'flute', vol: 0.22, bars: [
        '. f5 a5 c6 - e6 d6 c6',
        'b5 - - . a5 - g5 -',
        'e5 - g5 b5 - d6 c6 b5',
        'a5 - - - . . e5 .',
        '. f5 a5 c6 - e6 f6 e6',
        'd6 - b5 - g5 - f5 -',
        'e5 - g5 - c#6 - e6 -',
        'd6 - c6 - b5 - . .',
      ],
    },
    arp: { inst: 'epiano', style: 'off8', vol: 0.18, oct: 0 },
    bass: { inst: 'softbass', style: 'half', vol: 0.27 },
    drums: { kick2: 'x.......x.......', rim: '....x.......x...', shaker: 'x.x.x.x.x.x.x.x.', vol: 0.23 },
  },

  // ---------------- 桌游 · 熊猫铭刻（昏暗木屋里的八音盒，有点诡异） ----------------
  {
    id: 'card_carve', title: '熊猫铭刻', bpm: 72, space: 0.9,
    chords: ['Cm', 'Cm', 'Ab', 'G', 'Fm', 'Ab', 'G7', 'G7'],
    lead: {
      inst: 'musicbox', vol: 0.68, bars: [
        'c5 - eb5 - g5 - - .',
        'f5 - eb5 - d5 - - .',
        'c5 - eb5 - ab5 - g5 -',
        'f5 - - - d5 - - .',
        'c6 - - bb5 ab5 - g5 -',
        'ab5 - c6 - eb6 - d6 -',
        'b5 - - - g5 - d5 -',
        'f5 - - - . . . .',
      ],
    },
    pad: { inst: 'pad', vol: 0.26 },
    bass: { inst: 'sub', style: 'long', vol: 0.38 },
    drums: { kick2: 'x...............', crackle: 'x...x...x...x...', vol: 0.34 },
  },

  // ---------------- 桌游 · 熊猫小路（花见小路：拨弦和风） ----------------
  {
    id: 'card_hanami', title: '熊猫小路', bpm: 96, space: 0.7,
    chords: ['Dm', 'Bb', 'Gm', 'A', 'Dm', 'Bb', 'C', 'A'],
    lead: {
      inst: 'pluck', vol: 0.38, bars: [
        'd5 - e5 f5 - a5 - .',
        'bb5 - a5 - f5 - e5 -',
        'd5 - f5 - g5 a5 bb5 -',
        'a5 - - - e5 - . .',
        'f5 - a5 - d6 - c6 a5',
        'bb5 - a5 f5 - e5 - d5',
        'e5 - f5 - g5 - e5 c5',
        'd5 - - - . . a4 .',
      ],
    },
    arp: { inst: 'bell', style: 'up8', vol: 0.12, oct: 0 },
    bass: { inst: 'softbass', style: 'half', vol: 0.30 },
    drums: { rim: 'x.......x...x...', shaker: '..x...x...x...x.', vol: 0.27 },
  },

  // ---------------- 桌游 · 黑白10点半（赌场摇摆） ----------------
  {
    id: 'card_tenhalf', title: '黑白10点半', bpm: 132, swing: 0.28, space: 0.45,
    chords: ['C6', 'A7', 'Dm7', 'G7', 'Em7', 'A7', 'Dm7 G7', 'C6'],
    lead: {
      inst: 'piano', vol: 0.28, bars: [
        'e5 g5 a5 c6 - a5 g5 e5',
        'c#5 - e5 - g5 - bb5 -',
        'a5 - f5 - d5 - f5 a5',
        'b5 - g5 - f5 - d5 -',
        'e5 - g5 b5 - d6 b5 g5',
        'a5 - c#6 - e6 - c#6 a5',
        'f5 - a5 - b5 - d6 -',
        'c6 - - - . . . .',
      ],
    },
    arp: { inst: 'epiano', style: 'off8', vol: 0.13, oct: -1 },
    bass: { inst: 'softbass', style: 'rootFifth', vol: 0.28 },
    drums: { kick2: 'x.......x.......', rim: '....x.......x...', hat: 'x..xx..xx..xx..x', vol: 0.25 },
  },
  // ================= 室外各处的配乐 =================
  // ---------------- 街道 / 公园 / 河堤 / 海边（傍晚）：散步 ----------------
  {
    id: 'outdoor', title: '傍晚散步', bpm: 96, swing: 0.12, space: 0.55,
    chords: ['Fmaj7', 'Em7', 'Dm7', 'G7sus4 G7', 'Fmaj7', 'Em7 Am7', 'Dm7', 'G7sus4 G7'],
    lead: { inst: 'flute', vol: 0.22, bars: [
      '. c5 e5 g5 - a5 g5 e5', 'g5 - - . e5 - d5 -', 'c5 - d5 f5 - a5 g5 f5', 'g5 - - - . . d5 .',
      '. c5 e5 g5 - c6 b5 g5', 'b5 - a5 g5 - e5 - .', 'f5 - e5 d5 - c5 - a4', 'b4 - - - c5 - . .'] },
    arp: { inst: 'pluck', style: 'broken8', vol: 0.14, oct: -1 },
    bass: { inst: 'softbass', style: 'rootFifth', vol: 0.3 },
    drums: { kick2: 'x.......x.......', rim: '....x.......x...', shaker: 'x.x.x.x.x.x.x.x.', vol: 0.28 },
  },
  // ---------------- 夜晚 / 雨天：安静的夜路 ----------------
  {
    id: 'night_walk', title: '夜路', bpm: 74, space: 0.85,
    chords: ['Am9', 'Fmaj7', 'Cmaj7', 'G6', 'Am9', 'Fmaj7', 'Dm9', 'E7sus4 E7'],
    lead: { inst: 'epiano', vol: 0.3, bars: [
      'e5 - - . c5 - b4 -', 'a4 - - - . . c5 .', 'g4 - b4 - e5 - d5 -', 'd5 - - - . . . .',
      'e5 - g5 - a5 - g5 -', 'e5 - - - c5 - . .', 'f5 - e5 - d5 - c5 -', 'b4 - - - g#4 - . .'] },
    pad: { inst: 'pad', vol: 0.18 },
    bass: { inst: 'sub', style: 'long', vol: 0.3 },
    drums: { kick2: 'x...............', crackle: 'x...x...x...x...', vol: 0.26 },
  },
  // ---------------- 神社：巫女和石阶。小调、五声音阶、钢琴快句，后半段升小三度再唱一遍 ----------------
  {
    id: 'shrine', title: '朱红与石阶', bpm: 138, space: 0.5,
    chords: [
      'Em', 'Em', 'Cmaj7', 'D', 'Em', 'Em', 'Cmaj7', 'D B7',
      'C', 'D', 'Em', 'Em', 'C', 'D', 'G', 'B7', 'C', 'D', 'Bm7', 'Em', 'Am7', 'Bm7', 'C D', 'Em',
      'Eb', 'F', 'Gm', 'Gm', 'Eb', 'F', 'Bb', 'D7', 'Eb', 'F', 'Dm7', 'Gm', 'Cm7', 'Dm7', 'Eb F', 'Am7 B7'],
    lead: { inst: 'piano', vol: 0.4, bars: [
      'e5 - f#5 g5 b5 - g5 f#5', 'e5 - b4 - e5 f#5 g5 b5', 'c6 - b5 g5 e5 - g5 b5', 'a5 - f#5 - d5 - f#5 a5',
      'b5 - e6 - d6 b5 g5 b5', 'e5 - f#5 g5 f#5 e5 b4 .', 'c5 e5 g5 b5 c6 - b5 g5', 'f#5 - a5 - f#5 - d#5 -',
      'g5 - - f#5 g5 - b5 -', 'a5 - - f#5 d5 - e5 f#5', 'g5 - e5 - - b4 e5 f#5', 'g5,a5 g5 f#5 e5 - - . .',
      'g5 - - f#5 g5 - c6 -', 'b5 - a5 - f#5 - a5 -', 'b5 - d6 - b5 a5 g5 a5', 'f#5 - - - d#5 - f#5 -',
      'e6 - - d6 b5 - g5 -', 'd6 - - b5 a5 - f#5 -', 'b5 - a5 f#5 d5 - f#5 a5', 'g5 - - f#5 e5 - b4 -',
      'c5 e5 g5 - a5 - g5 e5', 'd5 f#5 a5 - b5 - a5 f#5', 'g5 - c6 - a5 - d6 -', 'e6 - - - - - b5 d6',
      'bb5 - - a5 bb5 - d6 -', 'c6 - - a5 f5 - g5 a5', 'bb5 - g5 - - d5 g5 a5', 'bb5,c6 bb5 a5 g5 - d6 - -',
      'eb6 - d6 bb5 g5 - bb5 -', 'd6 - c6 - a5 - c6 -', 'd6 - f6 - d6 c6 bb5 c6', 'a5 - - - f#5 - a5 -',
      'g6 - - f6 d6 - bb5 -', 'f6 - - d6 c6 - a5 -', 'd6 - c6 a5 f5 - a5 c6', 'bb5 - - a5 g5 - d5 -',
      'eb5 g5 bb5 - c6 - bb5 g5', 'f5 a5 c6 - d6 - c6 a5', 'bb5 - eb6 - c6 - f6 -', 'e6 - d6 c6 b5 - a5 f#5'] },
    lead2: { inst: 'flute', vol: 0.15, bars: [...Array(16).fill('.'),
      'g5 - - - e5 - - -', 'f#5 - - - a5 - - -', 'f#5 - - - b4 - - -', 'e5 - - - - - - -', 'e5 - - - c5 - - -', 'f#5 - - - d5 - - -', 'e5 - - - f#5 - - -', 'g5 - - - - - - -',
      'g5 - - - bb5 - - -', 'a5 - - - c6 - - -', 'bb5 - - - g5 - - -', 'g5 - - - bb5 - - -', 'bb5 - - - g5 - - -', 'a5 - - - f5 - - -', 'bb5 - - - d6 - - -', 'f#5 - - - a5 - - -',
      'bb5 - - - g5 - - -', 'a5 - - - f5 - - -', 'a5 - - - f5 - - -', 'g5 - - - - - - -', 'g5 - - - eb5 - - -', 'a5 - - - f5 - - -', 'g5 - - - a5 - - -', 'c6 - - - d#5 - - -'] },
    arp: { inst: 'pluck', style: 'up16', vol: 0.12, oct: -1 },
    pad: { inst: 'pad', vol: 0.09, from: 24 },
    bass: { inst: 'softbass', style: 'octave', vol: 0.3, from: 4 },
    drums: { from: 8, kick2: 'x.....x.x.......', rim: '....x..x....x...', shaker: 'x.x.x.x.x.x.x.x.', fill: { rim: '....x..x..x.x.xx' }, vol: 0.3 },
  },
  // ---------------- 咕咕诊所 / 事务所：窗明几净，但是哪里怪怪的（侦探片味的轻爵士） ----------------
  {
    id: 'gugu', title: '好评如潮', bpm: 116, swing: 0.2, space: 0.4,
    chords: ['Am9', 'Dm9', 'E7', 'Am9', 'Fmaj7', 'Dm7', 'Bm7b5 E7', 'Am9', 'Dm9', 'G7', 'Cmaj9', 'Fmaj7', 'Bm7b5', 'E7', 'Am9', 'E7'],
    lead: { inst: 'epiano', vol: 0.32, bars: [
      '. e5 . g5 - e5 c5 .', 'd5 - f5 - e5 . . .', '. g#5 . b5 - g#5 e5 .', 'a5 - - e5 c5 . . .',
      '. a5 . c6 - a5 e5 .', 'f5 - e5 d5 - a4 . .', 'd5 - f5 a5 g#5 - e5 -', 'a5 - . a4 . . . .',
      '. d5 f5 a5 - c6 a5 f5', 'b5 - g5 - d5 - . .', '. e5 g5 b5 - d6 b5 g5', 'a5 - e5 - c5 - . .',
      '. d5 f5 a5 - f5 d5 b4', 'e5 - g#5 - b5 - d6 -', 'c6 - b5 a5 - e5 . .', 'g#4 - b4 - e5 - . .'] },
    arp: { inst: 'pluck', style: 'off8', vol: 0.12, oct: 0 },
    bass: { inst: 'softbass', style: 'rootFifth', vol: 0.34 },
    drums: { kick2: 'x.....x.x.......', rim: 'x..x..x...x.x...', shaker: 'x.x.x.x.x.x.x.x.', vol: 0.26 },
  },
  // ---------------- 诊所地下 / 火葬场：踮着脚走路 ----------------
  {
    id: 'gugu_b', title: '踮脚走', bpm: 96, swing: 0.22, space: 0.55,
    chords: ['Cm', 'Cm', 'Ab7', 'G7', 'Cm', 'Fm6', 'Ab7 G7', 'Cm'],
    lead: { inst: 'pluck', vol: 0.34, bars: [
      'c5 . eb5 . g5 . f#5 .', 'g5 . . eb5 c5 . . .', 'ab5 . g5 . gb5 . eb5 .', 'd5 . b4 . g4 . . .',
      'c5 . eb5 . g5 . b5 .', 'c6 . ab5 . f5 . d5 .', 'eb5 . gb5 . f5 . d5 b4', 'c5 . . g4 c5 . . .'] },
    lead2: { inst: 'bell', vol: 0.1, bars: ['. . . . . . . .', '. . . . . . g6 f#6', '. . . . . . . .', '. . . . . b5 d6 g6', '. . . . . . . .', '. . . . . . ab6 g6', '. . . . . . . .', '. . . . . . . c7'] },
    bass: { inst: 'softbass', style: 'half', vol: 0.36 },
    drums: { kick2: 'x.......x.......', rim: '....x.....x.x...', hat: '..x...x...x...x.', vol: 0.24 },
  },
  // ---------------- 夏日祭：笛子 + 太鼓 ----------------
  {
    id: 'festival', title: '夏日祭', bpm: 112, space: 0.5,
    chords: ['Dm', 'Dm', 'C', 'Dm', 'Bb', 'C', 'Dm', 'A'],
    lead: { inst: 'flute', vol: 0.3, bars: [
      'd5 - f5 g5 a5 - g5 f5', 'a5 - d6 - c6 a5 g5 -', 'g5 - e5 - c5 - e5 g5', 'f5 - d5 - - - . .',
      'f5 - g5 a5 - c6 a5 g5', 'e5 - g5 - c6 - a5 g5', 'f5 - a5 - d6 - c6 a5', 'a5 - - - e5 - . .'] },
    arp: { inst: 'pluck', style: 'up8', vol: 0.14, oct: 0 },
    bass: { inst: 'softbass', style: 'root8', vol: 0.32 },
    drums: { kick: 'x..x..x.x..x..x.', rim: '..x...x...x...xx', clap: '....x.......x...', vol: 0.4 },
  },
  // ---------------- 电玩城：明亮的 8bit ----------------
  {
    id: 'arcade', title: '投币口', bpm: 140, space: 0.3,
    chords: ['C', 'Am', 'F', 'G', 'C', 'Am', 'F', 'G7'],
    lead: { inst: 'square', vol: 0.18, bars: [
      'c6 g5 e5 g5 c6 - e6 -', 'a5 e5 c5 e5 a5 - c6 -', 'f5 a5 c6 - a5 f5 c6 a5', 'g5 b5 d6 - b5 g5 d6 b5',
      'e6 - d6 c6 - g5 - c6', 'c6 - a5 - e5 - a5 -', 'f5 g5 a5 c6 - a5 c6 f6', 'g6 - f6 - d6 - b5 -'] },
    arp: { inst: 'chipArp', style: 'up16', vol: 0.16, oct: 0 },
    bass: { inst: 'tri', style: 'octave', vol: 0.4 },
    drums: { kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', vol: 0.38 },
  },
  // ---------------- 赛车机（八十年代夜路的感觉，王道进行） ----------------
  {
    id: 'race', title: '末班高速', bpm: 152, space: 0.4,
    chords: ['Fmaj7', 'G', 'Em7', 'Am7', 'Fmaj7', 'G', 'C', 'E7', 'Fmaj7', 'G', 'Em7', 'Am7', 'Dm7', 'G', 'Am7', 'Am7'],
    lead: {
      inst: 'saw', vol: 0.21, bars: [
        'e5 - c5 e5 - a5 - g5',
        '- d5 - g5 - b5 a5 g5',
        'g5 - e5 g5 - b5 - d6',
        'c6 - - b5 a5 - e5 -',
        'a5 - c6 - e6 - d6 c6',
        'b5 - g5 - d6 - - b5',
        'c6 - - g5 e5 g5 c6 e6',
        'd6 - b5 - g#5 - b5 -',
        'e6 - - c6 - a5 c6 e6',
        'd6 - - b5 - g5 b5 d6',
        'b5 - g5 b5 - d6 - e6',
        'c6 - a5 - e5 - a5 c6',
        'f6 - e6 d6 - a5 d6 f6',
        'e6 - d6 - b5 - g5 b5',
        'a5 - - e5 a5 c6 e6 a6',
        'g6 - e6 - c6 - a5 .',
      ],
    },
    arp: { inst: 'chipArp', style: 'up16', vol: 0.12, oct: 0 },
    pad: { inst: 'pad', vol: 0.16 },
    bass: { inst: 'softbass', style: 'octave', vol: 0.42 },
    drums: { kick: 'x...x...x...x...', snare: '....x.......x...', clap: '....x.......x...', hat: '..x...x...x...x.', ohat: '..x...x...x...x.', fill: { snare: '....x...x.x.xxxx' }, vol: 0.46 },
  },
  // ---------------- 终点站：空荡的低鸣 ----------------
  {
    id: 'terminus', title: '终点站', bpm: 60, space: 1.0,
    chords: ['Cm', 'Cm', 'Ab', 'Ab', 'Fm', 'Fm', 'G', 'G'],
    lead: { inst: 'musicbox', vol: 0.35, bars: [
      'g5 - - - - - - .', '. . . . eb5 - - .', 'c5 - - - - - - .', '. . . . . . . .',
      'ab5 - - - - - - .', '. . . . f5 - - .', 'd5 - - - - - - .', 'b4 - - - - - - .'] },
    pad: { inst: 'pad', vol: 0.32 },
    bass: { inst: 'sub', style: 'long', vol: 0.32 },
    drums: { crackle: 'x.......x.......', vol: 0.22 },
  },
];

export const TRACKS: Record<string, TrackDef> = Object.fromEntries(T.map(t => [t.id, t]));
export const TRACK_LIST = T;
