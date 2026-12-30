// ============================================================
// 两个标签页开着同一份存档：写之前先看盘上现在是什么，只把「这一页改过的」叠上去，谁也不拿旧数据盖掉谁。
// b = 上次对齐时的样子，m = 这一页现在的，t = 盘上现在的
// ============================================================
/** 两边都改了同一格时怎么算（path 像 'bag/fish'）。返回 undefined 就按默认：对象逐格往下合，清单并起来，其余听这一页的 */
export type Clash = (path: string, b: any, m: any, t: any) => unknown;
const key = (x: unknown) => JSON.stringify(x), same = (a: unknown, b: unknown) => a === b || key(a) === key(b);
const obj = (x: unknown): x is Record<string, any> => !!x && typeof x === 'object' && !Array.isArray(x);
/** x 里去掉 y 有的（一个抵一个，重复的不会多去） */
const minus = (x: any[], y: any[]) => { const n = new Map<string, number>(); for (const v of y) n.set(key(v), (n.get(key(v)) ?? 0) + 1); return x.filter(v => { const k = key(v), c = n.get(k) ?? 0; if (c) n.set(k, c - 1); return !c; }); };

export function merge3(b: any, m: any, t: any, clash: Clash, path = ''): any {
  if (same(m, b)) return t; if (same(t, b)) return m;
  const r = path ? clash(path, b, m, t) : undefined; if (r !== undefined) return r;
  if (obj(m) && obj(t)) {
    const out: Record<string, any> = {};
    for (const k of new Set([...Object.keys(t), ...Object.keys(m)])) { const v = merge3(obj(b) ? b[k] : undefined, m[k], t[k], clash, path ? `${path}/${k}` : k); if (v !== undefined) out[k] = v; }
    return out;
  }
  // 清单：我删的从对方那份里去掉，我加的接在后面。两边加了同一样只留一份（纯数字的清单除外，那是一条条的鱼）
  if (Array.isArray(m) && Array.isArray(t)) { const old = Array.isArray(b) ? b : [], left = minus(t, minus(old, m)), has = new Set(left.map(key)); return [...left, ...minus(m, old).filter(v => typeof v === 'number' || !has.has(key(v)))]; }
  return m;
}
/** 把 src 搬进 dst，但不换掉 dst 里面的对象和清单：游戏里到处拿着它们的引用 */
export function pour(dst: any, src: any) {
  if (dst === src) return; if (Array.isArray(dst)) { dst.splice(0, dst.length, ...src); return; }
  for (const k of Object.keys(dst)) if (!(k in src)) delete dst[k];
  for (const k of Object.keys(src)) { const a = dst[k], c = src[k]; if (obj(a) && obj(c) || Array.isArray(a) && Array.isArray(c)) pour(a, c); else dst[k] = c; }
}
