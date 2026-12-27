// 音游的按键音：按下去马上响，不管打没打中音符。三台机器音色不一样；大小在选歌页左下角调（0 关 … 3 大）。
import { synthNoise, synthTone } from '../../../core/audio';
import { outdoor } from '../outdoor/state';
export type KeySnd = 'don' | 'ka' | 'mai' | 'rub' | 'chuni' | 'air';
export const keyVol = () => outdoor().keySnd ?? 2;
export function keySound(k: KeySnd) {
  const v = [0, .5, 1, 1.6][keyVol()] ?? 1; if (!v) return;
  switch (k) {
    case 'don': synthTone(190, .17, 'sine', .27 * v, 74); synthTone(380, .05, 'triangle', .07 * v, 150); synthNoise(.045, .09 * v, 480, 1); break;          // 咚：鼓面
    case 'ka': synthTone(1180, .045, 'triangle', .11 * v, 760); synthTone(2360, .02, 'square', .02 * v, 1700); synthNoise(.03, .08 * v, 3800, 1.5); break;    // 咔：鼓边
    case 'mai': synthTone(2217, .035, 'triangle', .075 * v, 1480); synthNoise(.02, .11 * v, 5400, 1.5); break;                                                // 圆屏机：清脆的“哒”
    case 'rub': synthNoise(.03, .035 * v, 4600, .9); break;                                                                                                   // 圆屏上划过去
    case 'chuni': synthTone(932, .05, 'sine', .1 * v, 622); synthNoise(.014, .07 * v, 2400, 1.2); break;                                                      // 滑条机：软一点的“嗒”
    case 'air': synthNoise(.13, .055 * v, 3400, .6); synthTone(620, .09, 'sine', .05 * v, 1040); break;                                                       // 抬手：“呼”
  }
}
