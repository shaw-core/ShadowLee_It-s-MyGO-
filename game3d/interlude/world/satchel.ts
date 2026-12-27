// 豆沙腰侧的熊猫小挎包：挂在骨盆上，跟着走路轻轻晃；收进东西的时候鼓一下。不改角色模型本身。
import * as THREE from 'three';
import type { Actor } from '../cast';
import { bone } from './ik';

const M = (c: number) => new THREE.MeshLambertMaterial({ color: c });
function ball(r: number, c: THREE.Material, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 22, 16), c); m.position.set(x, y, z); m.scale.set(sx, sy, sz); return m; }

/** 包本体：正面朝 +z，挂点在原点，往下垂 */
function make() {
  const g = new THREE.Group(), body = new THREE.Group(), w = M(0xfffaf2), k = M(0x2a2430), r = M(0xe8483a), gold = M(0xf0c040); body.position.y = -.115; g.add(body);
  body.add(ball(.074, w, 0, 0, 0, 1.08, .94, .56), ball(.024, k, -.056, .062, 0, 1, 1, .6), ball(.024, k, .056, .062, 0, 1, 1, .6));
  for (const s of [-1, 1]) { const e = ball(.0165, k, s * .029, .004, .0375, 1, 1.25, .45); e.rotation.z = s * .5; body.add(e, ball(.0042, w, s * .027, .009, .0445)); }
  body.add(ball(.0062, k, 0, -.012, .0415, 1.3, .9, .6));
  const zip = new THREE.Mesh(new THREE.TorusGeometry(.071, .0036, 6, 40), gold); zip.scale.set(1.08, .94, 1); body.add(zip); const tag = ball(.0085, r, .05, -.062, .012, 1, 1, .6); body.add(tag);
  for (const s of [-1, 1]) { const c = new THREE.CatmullRomCurve3([new THREE.Vector3(s * .066, -.075, 0), new THREE.Vector3(s * .05, -.03, -.006), new THREE.Vector3(s * .018, .004, -.012)]); g.add(new THREE.Mesh(new THREE.TubeGeometry(c, 10, .0062, 7), r)); }
  g.add(ball(.0105, gold, 0, .006, -.01, 1.5, 1, .7)); g.traverse(o => { o.frustumCulled = false; }); return { g, body };
}

export class Satchel {
  private g: THREE.Group; private body: THREE.Group; private hip: THREE.Object3D | null; private sw = 0; private sv = 0; private px = new THREE.Vector3(); private pop = 0; private heading = 0;
  constructor(private a: Actor, at: [number, number, number], ry: number) {
    const m = make(); this.g = m.g; this.body = m.body; this.hip = bone(a, 'Hips'); if (!this.hip) return; const o = a.object; o.updateMatrixWorld(true);
    const p = o.localToWorld(new THREE.Vector3(...at)), h = new THREE.Group(); h.position.copy(p); o.getWorldQuaternion(h.quaternion); h.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry)); o.parent?.add(h) ?? o.add(h); h.updateMatrixWorld(true); this.hip.attach(h); h.add(this.g);
  }
  /** 收进东西：鼓一下 */
  bump() { this.pop = 1; }
  update(dt: number) {
    if (!this.hip || dt <= 0) return; const o = this.a.object, sit = /Sit|Kneel|Sleep|Lie|Hammock/.test(this.a.current); this.g.visible = !sit; const v = Math.min(4, Math.hypot(o.position.x - this.px.x, o.position.z - this.px.z) / dt); this.px.copy(o.position); const turn = Math.atan2(Math.sin(o.rotation.y - this.heading), Math.cos(o.rotation.y - this.heading)) / dt; this.heading = o.rotation.y;
    const want = v * .07 + Math.sin(performance.now() * .0088 * (v > 2.4 ? 1.5 : 1)) * Math.min(.13, v * .05); this.sv += ((want - this.sw) * 90 - this.sv * 9) * Math.min(.033, dt); this.sw += this.sv * Math.min(.033, dt); this.g.rotation.x = this.sw; this.g.rotation.z = Math.max(-.02, Math.min(.35, turn * .03)); this.pop = Math.max(0, this.pop - dt * 1.6); const k = Math.sin(this.pop * Math.PI * 3) * this.pop * .22; this.body.scale.set(1 + k, 1 - k * .6, 1 + k);
  }
}
