// 客人们。本地版有正主的模型就用正主的，没有（线上版）就返回 null，由调用的地方决定怎么办。
import { loadKaoru, type Actor } from '../cast';
export type Guest = 'kaoru';
export const loadGuest = (who: Guest): Promise<Actor | null> => who === 'kaoru' ? loadKaoru() : Promise.resolve(null);
