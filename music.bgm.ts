// 随身听里的 10 首 8bit 曲目（完整版 / GitHub Pages 用）。
// Toy 构建（BUILD_TARGET=toy）会把这个文件替换成 music.bgm.toy.ts，不打包这些音频。
import type { BgmTrack } from './music';
import haruhikage from './components/haruhikage_8bit.mp3';
import magnet from './components/magnet_8bit.mp3';
import hananotou from './components/hananotou_8bit.mp3';
import seiza from './components/seiza_8bit.mp3';
import magnetTrue from './components/magnet_8bit_2.mp3';
import goose from './components/goose_8bit.mp3';
import tsugihagi from './components/tsugihagi_8bit.mp3';
import shinkai from './components/shinkai_8bit.mp3';
import roshin from './components/roshin_8bit.mp3';
import kumoito from './components/kumoito_8bit.mp3';

// 注意：前 10 首的顺序就是存档里 player.idx 的下标，不能改顺序、不能往中间插。
export const BGM_TRACKS: BgmTrack[] = [
  { id: 'haruhikage', name: '春日影 (8bit)', url: haruhikage },
  { id: 'rolling_girl', name: 'rolling girl (8bit)', url: magnet }, // 文件名沿用 magnet_8bit.mp3
  { id: 'hananotou', name: '花之塔 (8bit)', url: hananotou },
  { id: 'seiza', name: '若能化作星座 (8bit)', url: seiza },
  { id: 'magnet', name: 'magnet (8bit)', url: magnetTrue },
  { id: 'goose', name: '不为人知的鹅妈妈童谣 (8bit)', url: goose },
  { id: 'tsugihagi', name: '拼凑的断音 (8bit)', url: tsugihagi },
  { id: 'shinkai', name: '深海少女 (8bit)', url: shinkai },
  { id: 'roshin', name: '炉心融解 (8bit)', url: roshin },
  { id: 'kumoito', name: '蜘蛛糸モノポリー (8bit)', url: kumoito },
];
