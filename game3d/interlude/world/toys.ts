// 小东西的模型库（tools/studio/areas/toys.py 导出的 toys.glb）：
// 娃娃机里、背包照片上、架子上、鱼缸里、头上戴的，全从这一份里复制，所以永远是同一个样子。
import * as THREE from 'three';
import { again } from '../../../core/net';
import { BASE, envMaterial, gltf, probeLit, type AreaScene } from '../gfx/env';
import { share } from '../gfx/free';

const lib = new Map<string, THREE.Group>(), mats = new Map<string, THREE.ShaderMaterial>(); let p: Promise<void> | null = null;
share(() => [...mats.values(), ...[...lib.values()].flatMap(h => h.children.map(c => (c as THREE.Mesh).geometry))]);
export function loadToys() {
  return p ??= again(() => gltf.loadAsync(`${BASE}areas/toys.glb`)).then(async g => {
    g.scene.updateMatrixWorld(true);
    for (const n of g.scene.children) { if (!n.name.startsWith('dyn')) continue; const h = new THREE.Group(); h.name = n.name.replace(/^dyn[_:]?/, '');
      n.traverse(o => { const s = o as THREE.Mesh; if (!s.isMesh) return; const m = new THREE.Mesh(s.geometry); m.name = (s.material as THREE.Material).name; s.matrixWorld.decompose(m.position, m.quaternion, m.scale); m.castShadow = true; h.add(m); }); lib.set(h.name, h); }
    const names = new Set([...lib.values()].flatMap(h => h.children.map(c => c.name))); await Promise.all([...names].map(async n => mats.set(n, await envMaterial(n, null, false)))); for (const h of lib.values()) for (const c of h.children) (c as THREE.Mesh).material = mats.get(c.name)!;
  }).catch(e => { p = null; throw e; });
}
/** 换画质：小玩具的材质是共用的，贴图也得换成新档位的。这里先下好，返回的函数负责换上 */
export async function retexToys() {
  if (p) await p.catch(() => {}); const N = await Promise.all([...mats].map(async ([n, m]) => [m, await envMaterial(n, null, false)] as const));
  return () => { for (const [m, q] of N) { for (const k of ['uMap', 'uNrm']) if (q.uniforms[k]) m.uniforms[k].value = q.uniforms[k].value; q.dispose(); } };
}
export const hasToy = (k: string) => lib.has(k);
/** 放进场景里的一份（按所在位置取光） */
export function toy(k: string, area: () => AreaScene | null): THREE.Group { const g = new THREE.Group(), t = lib.get(k); if (!t) return g; for (const c of t.children as THREE.Mesh[]) { const m = c.clone(); probeLit(m, area); g.add(m); } return g; }
/** 拍背包照片用的一份：同一个网格，换成不依赖场景灯光的材质 */
const PIC = new Map<string, THREE.Material>(), geos = new Map<THREE.BufferGeometry, THREE.BufferGeometry>();
const picGeo = (g: THREE.BufferGeometry) => { let q = geos.get(g); if (!q) { q = new THREE.BufferGeometry(); q.setAttribute('position', g.attributes.position); q.setAttribute('normal', g.attributes.normal); q.setIndex(g.index); const c = g.attributes.color, f = new Float32Array(c.count * 3); for (let i = 0; i < c.count; i++) { f[i * 3] = c.getX(i) ** 2; f[i * 3 + 1] = c.getY(i) ** 2; f[i * 3 + 2] = c.getZ(i) ** 2; } q.setAttribute('color', new THREE.BufferAttribute(f, 3)); geos.set(g, q); } return q; };
const picMat = (n: string) => { const b = n.split('.')[0]; let m = PIC.get(b); if (!m) { m = b === 'emit' ? new THREE.MeshBasicMaterial({ vertexColors: true }) : b === 'metal' ? new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .35, roughness: .35 }) : b === 'glass' ? new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .4 }) : new THREE.MeshLambertMaterial({ vertexColors: true }); PIC.set(b, m); } return m; };
export function toyPic(k: string): THREE.Group { const g = new THREE.Group(), t = lib.get(k); if (!t) return g; for (const c of t.children as THREE.Mesh[]) { const m = new THREE.Mesh(picGeo(c.geometry), picMat(c.name)); m.position.copy(c.position); m.quaternion.copy(c.quaternion); m.scale.copy(c.scale); g.add(m); } return g; }
