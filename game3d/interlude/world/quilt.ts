// 谁躺下就给谁盖上被子：一床一床照着人躺的方向铺，胸口往下盖住，边上垂到床面
import * as THREE from 'three';
import type { World } from './main';
import type { Who } from '../people';
import { actorOf } from './actors';

/** 每个人自己的被子颜色 */ const COL: Record<Who, number> = { dousha: 0x86b4f0, shitsu: 0xf0a878, kaoru: 0xc4e8f6, ludis: 0xbca8e4, rinco: 0xf6dcc8, nanting: 0xb4dcae, ling: 0xf2c0c0 };
const NX = 26, NZ = 34;
/** 本地坐标：人的胯在原点，脚朝 +z，y=0 是床面 */
function geo(half: number) {
  const g = new THREE.PlaneGeometry(1, 1, NX, NZ); const p = g.attributes.position as THREE.BufferAttribute, col = new Float32Array(p.count * 3); const S = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2, v = p.getY(i) + .5, x = u * half, z = -.3 + v * 1.36; const body = z < 0 ? .27 : z < .42 ? .27 + .1 * S(0, .4, z) : .37 - .22 * S(.42, .95, z); const w = .15 + .05 * S(0, .4, z); const k = Math.exp(-((Math.abs(x) / (w + .09)) ** 2.6)); const edge = S(.98, .7, Math.abs(u)); let y = .035 + body * k * (z > .95 ? 1 - .4 * S(.95, 1.06, z) : 1); y += (.012 * Math.sin(x * 21 + z * 9) + .009 * Math.sin(z * 26 - x * 13)) * (1 - k * .6); y = .012 + (y - .012) * (edge * .75 + .25 + k * .001); if (v > .985) y *= .6; if (v < .02) y -= .02;
    p.setXYZ(i, x, y, z); const hem = z < -.17 ? 1 : 0; const c = .9 + .1 * Math.min(1, y * 3); col[i * 3] = hem; col[i * 3 + 1] = c; col[i * 3 + 2] = 0;
  }
  g.setAttribute('fold', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
}
export function setupQuilts(w: World) {
  const Q = new Map<Who, THREE.Mesh>(); let G: THREE.BufferGeometry | null = null, G2: THREE.BufferGeometry | null = null;
  const make = (who: Who, wide: boolean, L: any) => { const g = wide ? G2 ??= geo(.5) : G ??= geo(.46); const c = new THREE.Color(COL[who]), m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); const u = { uC: { value: c }, uCube: L.uCube, uKeyDir: L.uKeyDir, uKeyCol: L.uKeyCol };
    m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 fold; varying vec3 vF; varying vec3 vNo; varying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvF = fold; vNo = normalize(mat3(modelMatrix) * normal); vL = position;').replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 q = projectionMatrix * vec4(mvPosition.xyz * (1. - .19 / max(.3, length(mvPosition.xyz))), 1.); gl_Position.z = q.z / q.w * gl_Position.w; }'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uC, uKeyDir, uKeyCol; uniform vec3 uCube[6]; varying vec3 vF; varying vec3 vNo; varying vec3 vL;').replace('#include <color_fragment>', '#include <color_fragment>\nvec3 n0 = normalize(vNo); n0 *= n0.y < 0. ? -1. : 1.; float up = clamp(n0.y, 0., 1.); float sd = clamp(dot(n0, normalize(uKeyDir)) * .75 + .25, 0., 1.); vec3 am = (uCube[0] + uCube[1] + uCube[3] + uCube[4] + uCube[5]) / 5.; am = mix(am, uCube[2], up * .6); diffuseColor.rgb = mix(uC, vec3(.96, .94, .9), step(.5, vF.x)) * (am * (.55 + .5 * up) + uKeyCol * sd * .8) * vF.y; { vec2 g = vec2(vL.x + vL.z, vL.x - vL.z) * 5.2; vec2 e = abs(fract(g) - .5); float st = smoothstep(.5, .44, max(e.x, e.y)), th = sin(vL.x * 900.) * sin(vL.z * 900.); diffuseColor.rgb *= vF.x > .5 ? 1. + th * .03 : mix(.8, 1., st) * (1.02 - .1 * smoothstep(.0, .44, max(e.x, e.y))) + th * .025; }'); };
    const q = new THREE.Mesh(g, m); q.frustumCulled = false; return q; };
    w.tick('*', () => {
    for (const who of ['dousha', 'shitsu', 'kaoru', 'ludis', 'rinco', 'nanting', 'ling'] as Who[]) {
      const a = actorOf(w, who), on = !!a && a.object.visible && a.current === 'Lie_Loop'; let q = Q.get(who); if (!on) { if (q?.parent) q.removeFromParent(); continue; }
      if (!q) { q = make(who, who === 'dousha' || who === 'shitsu', a!.light); Q.set(who, q); } const o = a!.object; if (q.parent !== w.A!.root) w.A!.root.add(q); const h = o.position.y + (a!.motion.seat ?? .47), hip = a!.motion.hipBone.getWorldPosition(q.position); hip.y = h - .02; q.rotation.y = o.rotation.y; q.scale.y = 1 + Math.sin(w.t * 1.5 + who.length) * .012;
    }
  });
}
