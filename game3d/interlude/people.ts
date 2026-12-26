// 间章里出场的人：编号、名字、代表色。替身（线上版）和原模型（本地版）共用这一份。
export type Who = 'dousha' | 'shitsu' | 'kaoru' | 'ludis' | 'rinco' | 'nanting' | 'ling';
export type Guest = Exclude<Who, 'dousha' | 'shitsu'>;
export const EVERYONE: Who[] = ['dousha', 'shitsu', 'kaoru', 'ludis', 'rinco', 'nanting', 'ling'];
export const GUESTS: Guest[] = ['kaoru', 'ludis', 'rinco', 'nanting', 'ling'];
export const NAME: Record<Who, string> = { dousha: '豆沙', shitsu: '小室', kaoru: '海月薰', ludis: '露蒂丝', rinco: '秋凛子', nanting: '南町', ling: '病院坂灵' };
export const WHO_COL: Record<Who, string> = { dousha: '#4f7cff', shitsu: '#ff8a3c', kaoru: '#ff9ac8', ludis: '#9a6cff', rinco: '#f0483e', nanting: '#2fb8a8', ling: '#8fd0f0' };
/** 牌桌上的一个人 */
export interface Player { who: Who; name: string; color: string; pic: string }
export type TableMood = 'idle' | 'happy' | 'sad' | 'think';
