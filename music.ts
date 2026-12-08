// BGM 曲目表（主菜单可切换，选择持久化到 localStorage）
import { BGM_TRACKS } from './music.bgm';
export { BGM_TRACKS };

export interface BgmTrack {
  id: string;
  name: string;
  url: string;
  /** 需要这个存档 flag 才会出现在随身听里；没有就是一开始就有 */
  unlockFlag?: string;
}

// BGM_TRACKS 在 music.bgm.ts（Toy 构建换成 music.bgm.toy.ts，是空的）

/** public/ 下的静态文件：按部署子路径解析（Pages 是 /ShadowLee_It-s-MyGO-/，本地测试版是 ./） */
export const publicUrl = (path: string) => `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;

// 开发 / 验收用：?uauaAudio=missing 把音源地址换成一个不存在的文件，测试加载失败时的回退
const missingTest = typeof location !== 'undefined' && new URLSearchParams(location.search).get('uauaAudio') === 'missing';

/** 悠亚的专属曲。原曲实录，不做任何改编；公开发布的授权尚待确认（见 docs/UNRESOLVED_ASSETS.md） */
export const UAUA_TRACK: BgmTrack = {
  id: 'uaua_kanashibari',
  name: 'かなしばりに遭ったら · 如若遭遇梦魇',
  url: publicUrl(missingTest ? 'audio/__missing__.mp3' : 'audio/uaua_kanashibari.mp3'),
  unlockFlag: 'music:uaua_kanashibari',
};
/** 循环点：去掉文件开头 0.2 秒和结尾约 2.4 秒的静音（只在悠亚在场循环时用；随身听从头放完整首） */
export const UAUA_LOOP = { start: 0.2, end: 217.9 };

/** 解锁后才追加到随身听末尾的曲目（追加在后面，前面的下标不会漂移） */
export const EXTRA_TRACKS: BgmTrack[] = [UAUA_TRACK];
