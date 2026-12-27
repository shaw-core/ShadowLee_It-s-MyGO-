// 能钓到的鱼：k 模型名（toys.glb 里的 sea_*），w 多常见，p 卖几枚，pow 力气，cm 大小，at 在哪钓，t 什么时候更容易上钩
export interface Fish { k: string; n: string; c: string; w: number; p: number; pow: number; cm: [number, number]; at: 'sea' | 'river' | 'both'; t?: 'night' | 'dusk' | 'morning' | 'rain' }
export const FISH: readonly Fish[] = [
  { k: 'sardine', n: '沙丁鱼', c: '#a8c4e0', w: 30, p: 1, pow: .28, cm: [12, 22], at: 'sea' }, { k: 'aji', n: '竹荚鱼', c: '#a8d8c4', w: 26, p: 2, pow: .38, cm: [16, 32], at: 'sea', t: 'morning' }, { k: 'puffer', n: '河豚', c: '#f4dc8a', w: 11, p: 3, pow: .45, cm: [14, 28], at: 'sea' },
  { k: 'crab', n: '螃蟹', c: '#f4a08a', w: 11, p: 3, pow: .4, cm: [9, 18], at: 'sea' }, { k: 'ika', n: '鱿鱼', c: '#ffd8dc', w: 9, p: 4, pow: .55, cm: [18, 40], at: 'sea', t: 'night' }, { k: 'tako', n: '章鱼', c: '#f8a898', w: 8, p: 5, pow: .7, cm: [24, 60], at: 'sea' },
  { k: 'hirame', n: '比目鱼', c: '#d8c4a0', w: 7, p: 6, pow: .72, cm: [28, 62], at: 'sea' }, { k: 'tai', n: '真鲷', c: '#ffb0a8', w: 5, p: 8, pow: .85, cm: [30, 70], at: 'sea', t: 'dusk' }, { k: 'shark', n: '小鲨鱼', c: '#b4c4d4', w: 1.6, p: 15, pow: 1, cm: [80, 140], at: 'sea', t: 'night' }, { k: 'kelp', n: '海带', c: '#8ab07a', w: 7, p: 1, pow: .1, cm: [40, 120], at: 'sea' },
  { k: 'shrimp', n: '河虾', c: '#f8c8b0', w: 24, p: 1, pow: .2, cm: [5, 12], at: 'river' }, { k: 'ayu', n: '香鱼', c: '#c4d49a', w: 28, p: 3, pow: .46, cm: [14, 28], at: 'river', t: 'morning' }, { k: 'koi', n: '鲤鱼', c: '#c8b890', w: 18, p: 4, pow: .68, cm: [30, 72], at: 'river' }, { k: 'catfish', n: '鲶鱼', c: '#a8a8b8', w: 8, p: 6, pow: .8, cm: [35, 80], at: 'river', t: 'night' }, { k: 'nishiki', n: '锦鲤', c: '#ffd0c0', w: 2, p: 15, pow: .92, cm: [40, 78], at: 'river', t: 'rain' },
  { k: 'boot', n: '雨靴', c: '#f4d87a', w: 4, p: 1, pow: .12, cm: [24, 26], at: 'both' },
];
