// 两节骨头的手臂 IK：弹琴、打鼓、握方向盘、推摇杆的时候，手真的放在该放的地方。
import * as THREE from 'three';
import type { Actor } from '../cast';
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
export const bone = (a: Actor, n: string) => a.body.getObjectByName(n) ?? a.body.getObjectByName(n.replace(/ /g, '_')) ?? null;
const A = V(), B = V(), Cc = V(), T = V(), E = V(), D = V(), P = V(), U1 = V(), U2 = V(), q = Q(), pq = Q(), wq = Q();
function turn(b: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3) { q.setFromUnitVectors(from.normalize(), to.normalize()); b.parent!.getWorldQuaternion(pq); b.getWorldQuaternion(wq); b.quaternion.copy(pq.invert().multiply(q).multiply(wq)); b.updateMatrixWorld(true); }
/** 把 side 侧的手腕送到 target（世界坐标）；pole 是手肘往哪边弯 */
export function armTo(a: Actor, side: 'Left' | 'Right', target: THREE.Vector3, pole: THREE.Vector3, k = 1, dir?: THREE.Vector3) {
  const u = bone(a, side + ' arm'), l = bone(a, side + ' elbow'), h = bone(a, side + ' wrist'); if (!u || !l || !h || k <= 0) return; u.updateWorldMatrix(true, true); u.getWorldPosition(A); l.getWorldPosition(B); h.getWorldPosition(Cc); T.copy(Cc).lerp(target, k); const la = A.distanceTo(B), lb = B.distanceTo(Cc); D.copy(T).sub(A); let d = D.length(); const m = (la + lb) * .995; if (d > m) { D.multiplyScalar(m / d); T.copy(A).add(D); d = m; } D.normalize(); const x = (la * la - lb * lb + d * d) / (2 * d), y = Math.sqrt(Math.max(0, la * la - x * x)); P.copy(pole).addScaledVector(D, -pole.dot(D)).normalize(); E.copy(A).addScaledVector(D, x).addScaledVector(P, y);
  turn(u, U1.copy(B).sub(A), U2.copy(E).sub(A)); l.getWorldPosition(B); h.getWorldPosition(Cc); turn(l, U1.copy(Cc).sub(B), U2.copy(T).sub(B));
  if (dir) { const f = bone(a, side === 'Left' ? 'MiddleFinger1_L' : 'MiddleFinger1_R'); if (f) { h.getWorldPosition(A); f.getWorldPosition(B); turn(h, U1.copy(B).sub(A), U2.copy(dir)); } }
}
