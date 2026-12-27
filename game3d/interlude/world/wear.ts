// 能戴的东西：祭典面具（侧戴 / 戴在脸上）、小皇冠。戴着去哪都看得见，拍照也在；存在存档里，下次开门还戴着。
import * as THREE from 'three';
import type { World } from './main';
import { hasToy, loadToys, toy } from './toys';
import { outdoor, saveOutdoor } from '../outdoor/state';

type Pose = [p: [number, number, number], r: [number, number, number], s: number];
const SIDE: Pose = [[.122, .13, .012], [-.12, 1.2, -.1], .8], FACE: Pose = [[.003, .075, .108], [0, 0, 0], .95];
/** 物品 → 模型、几种戴法 */
export const WEAR: Record<string, { t: string; at: Pose[]; name: string[] }> = {
  mask: { t: 'mask0', at: [SIDE, FACE], name: ['斜戴在头边', '戴在脸上'] }, 'mask:fox': { t: 'mask1', at: [SIDE, FACE], name: ['斜戴在头边', '戴在脸上'] }, 'mask:cat': { t: 'mask2', at: [SIDE, FACE], name: ['斜戴在头边', '戴在脸上'] },
  'wear:crown': { t: 'crown', at: [[[.03, .252, -.005], [0, 0, .16], 1.05]], name: ['戴在头上'] },
};
export class Wear {
  private g: THREE.Group | null = null; private key = '';
  constructor(private w: World) { const o = outdoor(); if (o.wear && (!WEAR[o.wear.id] || !o.bag?.[o.wear.id])) delete o.wear; void this.show(); }
  get now() { return outdoor().wear ?? null; }
  /** 没戴 → 第一种戴法 → 第二种 → 摘下 */
  next(id: string) { const o = outdoor(), d = WEAR[id]; if (!d) return; const c = o.wear; if (!c || c.id !== id) o.wear = { id, k: 0 }; else if (c.k + 1 < d.at.length) o.wear = { id, k: c.k + 1 }; else delete o.wear; saveOutdoor(); void this.show(); }
  /** 现在的状态、按下去会怎样 */
  hint(id: string) { const d = WEAR[id], c = this.now; if (!d) return ''; if (!c || c.id !== id) return d.name[0]; return c.k + 1 < d.at.length ? d.name[c.k + 1] : '摘下来'; }
  private async show() { const c = this.now, key = c ? c.id + c.k : ''; if (key === this.key) return; this.key = key; if (c) await loadToys(); if (this.key !== key) return; this.g?.removeFromParent(); this.g = null; const d = c && WEAR[c.id], h = this.w.dousha?.headBone; if (!c || !d || !h || !hasToy(d.t)) return; const [p, r, s] = d.at[c.k] ?? d.at[0], g = toy(d.t, () => this.w.A); g.position.set(...p); g.rotation.set(r[0], r[1], r[2], 'YXZ'); g.scale.setScalar(s); g.traverse(x => { x.frustumCulled = false; }); h.add(g); this.g = g; }
}
