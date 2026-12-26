import type { X2 } from './draw';
export interface Score { pts: number; big: string; acc: number; rank: string; pass: boolean; rows: [string, number, string][]; combo: number; fc: boolean; ap: boolean }
/** 一台音游机：屏幕用虚拟坐标 W×H 画，时间 t 是歌里的秒数 */
export interface Machine { W: number; H: number; auto: boolean; tick(t: number): void; draw(x: X2, t: number, dt: number): void; key(code: string, down: boolean, t: number): boolean; ptr(id: number, x: number, y: number, ph: 'down' | 'move' | 'up', t: number): void; score(): Score }
export const RANKS = ['SSS', 'SS', 'S', 'A', 'B', 'C', 'D'];
export const rankOf = (acc: number, pass: boolean) => !pass && acc < .8 ? (acc > .6 ? 'C' : 'D') : acc >= .995 ? 'SSS' : acc >= .975 ? 'SS' : acc >= .94 ? 'S' : acc >= .86 ? 'A' : acc >= .74 ? 'B' : acc >= .55 ? 'C' : 'D';
