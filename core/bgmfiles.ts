// 间章的背景音乐：PeriTune（むつき醒）的曲子，全部是 2026 年 2 月以前发布、按 CC BY 4.0 授权的版本。
// 改动：转成 112k mp3、统一音量、在末尾接了开头 3 秒（循环用）。曲名、出处和授权写在 README 里。
// syn = 文件没加载出来时用的自制合成曲（core/tracks.ts）
export interface BgmFile { f: string; dur: number; title: string; url: string; syn: string }
const F = (f: string, dur: number, title: string, url: string, syn: string): BgmFile => ({ f, dur, title, url: 'https://peritune.com/blog/' + url, syn });
export const BGM_FILES: Record<string, BgmFile> = {
  pt_home: F('home', 76.471, 'Laid Back3', '2021/04/06/laid_back3/', 'interlude'),
  pt_home_night: F('home_night', 98.827, 'Gentle Theme2', '2018/11/21/gentle_theme2/', 'interlude'),
  pt_dusk_walk: F('dusk_walk', 74.667, 'Ramble', '2015/10/09/ramble/', 'outdoor'),
  pt_night: F('night', 106.875, 'Recollection', '2022/05/03/recollection/', 'night_walk'),
  pt_clinic: F('clinic', 55.172, 'NoWay3', '2018/10/06/noway3/', 'gugu'),
  pt_basement: F('basement', 75.294, 'Spook4', '2018/09/28/spook4/', 'gugu_b'),
  pt_detective: F('detective', 137.941, 'Investigation2', '2016/01/17/investigation2/', 'gugu'),
  pt_crema: F('crema', 114.667, 'Puppet', '2016/08/30/puppet/', 'gugu_b'),
  pt_matsuri: F('matsuri', 37.093, 'Ohayashi2', '2020/09/13/ohayashi2/', 'festival'),
  pt_cafe: F('cafe', 78.545, 'Coffee Lounge', '2016/08/17/coffee_lounge/', 'card_letter'),
  pt_records: F('records', 118.554, 'Verdure2', '2016/08/27/verdure2/', 'outdoor'),
  pt_beach: F('beach', 113.454, 'Resort5', '2021/08/09/resort5/', 'outdoor'),
  pt_subway: F('subway', 115.0, 'Sparkle', '2015/08/14/sparkle/', 'interlude'),
  pt_street: F('street', 84.48, 'RetroRoman City', '2021/07/20/retroroman_city/', 'card_letter'),
  pt_terminus: F('terminus', 85.091, 'RainDrop', '2022/07/11/raindrop/', 'terminus'),
  pt_hanami: F('hanami', 122.827, 'Hanagoyomi2', '2021/03/29/hanagoyomi2/', 'card_hanami'),
  pt_carve: F('carve', 68.87, 'Michikusa3', '2019/11/05/michikusa3/', 'card_carve'),
  pt_cards: F('cards', 70.84, 'TaishoRoman Theme2', '2020/11/19/taishoroman_theme2/', 'card_tenhalf'),
  pt_letter: F('letter', 89.647, 'Afternoon Garden', '2022/07/16/afternoon_garden/', 'card_letter'),
  pt_battle2: F('battle2', 72.653, 'Battle Fun', '2021/04/13/battle_fun/', 'stream_battle'),
  pt_boss2: F('boss2', 95.0, 'Thunderclap', '2021/06/30/thunderclap/', 'stream_boss'),
  pt_boss3: F('boss3', 83.027, 'BattleField5', '2020/08/25/battlefield5/', 'stream_boss'),
  pt_battle3: F('battle3', 120.0, 'Rapid5', '2021/03/15/rapid5/', 'stream_battle'),
};
