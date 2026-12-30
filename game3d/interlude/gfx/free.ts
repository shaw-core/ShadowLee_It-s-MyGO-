// 拆舞台时的清理。
// three.js 里，一份贴图 / 材质 / 几何被哪个渲染器画过，身上就挂着哪个渲染器。模块里全局共用的那些（贴图缓存、小玩具、图标……）
// 会一直留着给下次用，要是不松开，旧渲染器和它的显存就跟着一直留着。
// 这里的 dispose() 只丢掉显存里的那一份，数据还在，下次画到会自动重新上传。
import * as THREE from 'three';

type Res = { dispose(): void } | null | undefined;
const shared: (() => Iterable<Res>)[] = [];
/** 登记一批全局共用的东西。传函数：拆的时候才去取，后来加进去的也算 */
export const share = (f: () => Iterable<Res>) => { shared.push(f); };
const sprite = new THREE.Sprite().geometry; share(() => [sprite]);   // three.js 里所有 Sprite（热气、光晕）共用这一份几何
export function freeShared() { for (const f of shared) for (const x of f()) x?.dispose(); }

/** 一棵物体树用到的几何、材质、贴图、骨骼 */
export function freeTree(root: THREE.Object3D) {
  const seen = new Set<unknown>(), once = (x: any) => { if (!x || seen.has(x)) return; seen.add(x); x.dispose(); };
  root.traverse(o => {
    const m = o as THREE.SkinnedMesh; if (!m.geometry) return; once(m.geometry); if (m.isSkinnedMesh) once(m.skeleton);
    for (const q of Array.isArray(m.material) ? m.material : [m.material]) {
      if (!q || seen.has(q)) continue;
      for (const v of Object.values(q)) if ((v as THREE.Texture)?.isTexture) once(v);
      for (const u of Object.values((q as THREE.ShaderMaterial).uniforms ?? {})) if (u?.value?.isTexture) once(u.value);
      once(q);
    }
  });
}
