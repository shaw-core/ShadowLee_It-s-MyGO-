// 客人们。本地版有原模型就用原模型，没有（线上版）就用替身；两样都没有时返回 null。
import { loadKaoru, loadAlt, STYLE, type Actor } from '../cast';
import type { Guest } from '../people';
export async function loadGuest(who: Guest): Promise<Actor | null> {
  const has = (n: string) => __LOCAL_MODELS__.includes(n);
  if (who === 'kaoru' && has('kaoru')) { const a = await loadKaoru().catch(() => null); if (a) return a; }
  if (who === 'ludis' && has('lds')) { const a = await loadAlt('lds.glb', STYLE.ludis).catch(() => null); if (a) { a.object.userData.lift = .075; return a; } } // 模型制作：Yueou，只有本地有。袖子很长
  if (who !== 'kaoru' && who !== 'ludis' && has(who)) { const a = await loadAlt(`${who}.glb`, STYLE[who]).catch(() => null); if (a) return a; }
  return loadAlt(`alt_${who}.glb`, STYLE[who]).catch(() => null);
}
