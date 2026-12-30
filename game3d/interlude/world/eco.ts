// 熊猫币：所有赚的、花的都在这一张表里（docs/INTERLUDE_DESIGN.md「熊猫币」一节是同一份说明）。
// 定价的想法：开局 50 枚够逛一圈；认真玩一局够吃一顿、坐一趟车；想把家里的大件买齐，要玩两三个小时。
import { outdoor, saveOutdoor } from '../outdoor/state';
import { dayKey } from '../outdoor/clock';

export const PRICE = {
  ticket: 2, can: 1, taiyaki: 2, latte: 3, popcorn: 2, omikuji: 1, box: 1, capsule: 3, claw: 3, puri: 3, ramen: 4, fries: 3, cone: 2, goldfish: 2, shooting: 2, rhythm: 2, race: 2, bill: 1, party: 10,
  med: { happy: 2, sleep: 3, back: 4 }, organ: 5, yam: 2, cookie: 1, mask: 8,
} as const;
/** 周边店：[物品, 价钱]。买了直接摆进家里（或者能戴） */
export const GOODS: readonly (readonly [string, number])[] = [['tank:bubble', 12], ['tank:castle', 25], ['home:neon', 45], ['home:star', 50], ['wear:crown', 60], ['home:disco', 70], ['home:kimo', 90], ['home:train', 120]];

/** 「今天」按游戏里的日子算 */
const book = () => { const o = outdoor(), t = dayKey(); if (o.daily?.d !== t) o.daily = { d: t, n: {} }; return o.daily!.n; };
/** 街上的小活（踢罐、荡秋千、送快递……）：一天里前几次给全额，之后只给三分之一，免得一直刷同一件。max：一天最多给几次，再多就不给了 */
export function chore(key: string, n: number, full = 3, max = Infinity) { if (n <= 0) return 0; const b = book(), k = (b[key] = (b[key] ?? 0) + 1); saveOutdoor(); return k > max ? 0 : k <= full ? n : Math.max(1, Math.round(n / 3)); }
/** 每天第一次赢：多给一份。返回多给几枚（不是第一次就是 0） */
export function firstWin(key: 'table' | 'rhythm' | 'race' | 'stream' | 'case') { const b = book(), k = 'win:' + key; if (b[k]) return 0; b[k] = 1; saveOutdoor(); return 8; }

/** 一局下来给几枚 */
export const EARN = {
  /** 厕所大战：按收到的礼物，打赢再加 */
  stream: (gifts: number, won: boolean) => Math.min(60, Math.floor(gifts / 4) + (won ? 20 : 0)),
  /** 桌游：对手越多赢得越多，输了也有辛苦费 */
  table: (won: boolean, opp: number) => won ? 8 + 4 * (opp - 1) : 3,
  /** 十点半赢来的筹码 */
  chips: (me: number) => Math.max(0, Math.min(20, me - 20)),
  /** 音游：评级从高到低；难度、全连另加。家里的机器不用投币，给一半 */
  rhythm: (rank: number, pass: boolean, lv: number, fc: boolean, free: boolean) => { const n = [10, 9, 7, 5, 4, 3, 2][Math.max(0, Math.min(6, rank))] + (pass ? lv : 0) + (fc ? 3 : 0); return free ? Math.max(1, Math.round(n / 2)) : n; },
  race: (place: number, lv: number, rec: boolean, free: boolean) => { const n = [10, 7, 5, 3, 2, 2, 1, 1][Math.max(0, Math.min(7, place - 1))] + (place <= 3 ? lv : 0) + (rec ? 2 : 0); return free ? Math.max(1, Math.round(n / 2)) : n; },
  /** 娃娃机：钱花在娃娃上，第一次抓到这一种才有奖 */
  toy: (first: boolean) => first ? 5 : 1,
  can: (pts: number) => Math.max(1, Math.min(6, Math.floor(pts / 15))), courier: 5, konbini: 5, sand: 2, swing: (d: number) => Math.max(1, Math.round(d / 1.8)), skip: (n: number) => Math.min(8, Math.ceil(n / 2)), eggs: 15, case: 12, fish: (n: number) => Math.min(6, n), shoot: (hits: number) => hits,
  jam: (groove: number) => Math.min(6, Math.floor(groove / 10)),
  /** 咕咕街：差评清零按分数，艾宾浩斯套餐按记住几轮，手术按剩几条命 */
  reviews: (score: number) => Math.min(6, Math.floor(score / 5)), memory: (rounds: number) => Math.min(6, Math.ceil(rounds * .8)), op: (lives: number) => lives > 0 ? 2 + lives : 0,
  /** 街头钢琴：弹够 8 个音才算弹过 */
  piano: (notes: number) => notes >= 8 ? 2 : 0,
};
