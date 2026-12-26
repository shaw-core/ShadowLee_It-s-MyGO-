// ============================================================
// 豆沙「大墨镜小李」立绘上的配件（docs/reference/forms/09_sunglasses_xiaoli.png）：
// 毛绒白围巾（粉爪印 + 红蝴蝶结）、外套毛领、黑色斜挎带 + 戴墨镜的熊猫包、左大腿黑绑带 + 熊猫挂件、
// 左脚踝趴着的小熊猫、鞋上的熊猫头扣、呆毛、挂熊猫的细辫。
// 都是简单几何体挂在骨骼上。坐标按 AvatarSample_S 的 rest pose 世界坐标写，再换算成骨骼局部坐标。
// ============================================================
import * as THREE from 'three';
import type { VRM } from '@pixiv/three-vrm';

const toon = (color: THREE.ColorRepresentation) => new THREE.MeshToonMaterial({ color });
const M = {
  white: toon(0xfbfbff), fur: toon(0xfff9f2), black: toon(0x17171c), pink: toon(0xf6a7b4),
  red: toon(0xd8323c), green: toon(0x4f9a4a), strap: toon(0x1c1c22), metal: toon(0x9aa0aa),
  silver: toon(0xeef0f8), blue: toon(0x6fa6ee), lens: toon(0x0c0c12), brown: toon(0x3b2a22),
};

// S 的骨骼 rest 位置（世界坐标）
const BONE: Record<string, [number, number, number]> = {
  hips: [0, 0.931, 0.004], chest: [0, 1.111, -0.005], upperChest: [0, 1.223, -0.006],
  neck: [0, 1.361, 0.002], head: [0, 1.436, 0.002],
  leftUpperLeg: [0.077, 0.891, 0.005], leftLowerLeg: [0.077, 0.538, 0.005],
  leftFoot: [0.077, 0.122, 0.008], rightFoot: [-0.077, 0.122, 0.008],
};
function attach(vrm: VRM, bone: string, obj: THREE.Object3D, world: [number, number, number]) {
  const b = vrm.humanoid.getRawBoneNode(bone as any); if (!b) return;
  const o = BONE[bone];
  obj.position.set(world[0] - o[0], world[1] - o[1], world[2] - o[2]);
  b.add(obj);
}
/** 描边：沿法线外扩的背面黑壳（和 VRoid 的 MToon 描边一致的二次元效果） */
const outlineMat = new THREE.MeshBasicMaterial({ color: 0x3a3440, side: THREE.BackSide });
function outline<T extends THREE.Mesh>(m: T, w = 0.0025): T {
  const g = m.geometry.clone(); const p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * w, p.getY(i) + n.getY(i) * w, p.getZ(i) + n.getZ(i) * w);
  m.add(new THREE.Mesh(g, outlineMat)); return m;
}
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const sphere = (r: number, mat: THREE.Material, seg = 16) => new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(8, seg * 0.7 | 0)), mat);

/** 毛绒感：顶点沿法线随机起伏 */
function fluff(geo: THREE.BufferGeometry, amt: number, seed = 1) {
  const p = geo.attributes.position, n = geo.attributes.normal;
  let s = seed;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < p.count; i++) {
    const d = (rnd() - 0.5) * amt;
    p.setXYZ(i, p.getX(i) + n.getX(i) * d, p.getY(i) + n.getY(i) * d, p.getZ(i) + n.getZ(i) * d);
  }
  geo.computeVertexNormals();
  return geo;
}

/** 小熊猫头：白脸、黑耳朵、黑眼圈（朝 +z） */
export function pandaHead(r: number, sunglasses = false) {
  const g = new THREE.Group();
  const face = outline(sphere(r, M.white), r * 0.05); face.scale.set(1, 0.92, 0.85); g.add(face);
  for (const sx of [-1, 1]) {
    const ear = sphere(r * 0.38, M.black, 10); ear.position.set(sx * r * 0.72, r * 0.72, -r * 0.1); g.add(ear);
    const eye = sphere(r * 0.26, M.black, 10); eye.scale.set(1, 1.2, 0.5);
    eye.position.set(sx * r * 0.38, r * 0.05, r * 0.72); eye.rotation.z = sx * 0.5; g.add(eye);
  }
  const nose = sphere(r * 0.1, M.black, 8); nose.position.set(0, -r * 0.28, r * 0.82); g.add(nose);
  if (sunglasses) {
    for (const sx of [-1, 1]) {
      const l = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.34, r * 0.34, r * 0.08, 18), M.lens);
      l.rotation.x = Math.PI / 2; l.position.set(sx * r * 0.4, r * 0.08, r * 0.86); g.add(l);
    }
    const bar = new THREE.Mesh(new THREE.BoxGeometry(r * 0.3, r * 0.06, r * 0.06), M.lens);
    bar.position.set(0, r * 0.14, r * 0.9); g.add(bar);
  }
  return g;
}

/** 一整只趴着的小熊猫（脚踝、辫子上用） */
export function pandaDoll(s: number) {
  const g = new THREE.Group();
  const body = outline(sphere(s * 0.55, M.white), s * 0.03); body.scale.set(0.9, 1.1, 0.8); g.add(body);
  const head = pandaHead(s * 0.5); head.position.set(0, s * 0.8, s * 0.05); g.add(head);
  for (const sx of [-1, 1]) {
    const arm = sphere(s * 0.2, M.black, 10); arm.scale.set(1, 1.6, 1); arm.position.set(sx * s * 0.45, s * 0.25, s * 0.25); arm.rotation.z = sx * 0.6; g.add(arm);
    const leg = sphere(s * 0.22, M.black, 10); leg.position.set(sx * s * 0.3, -s * 0.5, s * 0.15); g.add(leg);
  }
  return g;
}

export function addDoushaAccessories(vrm: VRM) {
  // ---- 围巾：绕脖子一圈的毛绒圈 + 垂在胸前的一条（末端粉色爪印）+ 红蝴蝶结 ----
  const ring = new THREE.Mesh(fluff(new THREE.TorusGeometry(0.072, 0.036, 14, 40), 0.01, 3), M.fur);
  outline(ring); ring.rotation.x = Math.PI / 2 + 0.12; ring.scale.set(1.08, 1, 1);
  attach(vrm, 'neck', ring, [0, 1.36, 0.004]);
  const tailGeo = fluff(new THREE.CapsuleGeometry(0.034, 0.2, 6, 14), 0.008, 7);
  const tail = outline(new THREE.Mesh(tailGeo, M.fur)); tail.scale.set(1.15, 1, 0.5); tail.rotation.z = 0.1; tail.rotation.x = -0.2;
  attach(vrm, 'upperChest', tail, [-0.03, 1.18, 0.17]);
  // 围巾末端：一只粉色猫爪（掌心 + 四个趾头）
  const paw = new THREE.Group();
  const pad = sphere(0.016, M.pink, 12); pad.scale.set(1.15, 0.85, 0.3); paw.add(pad);
  [[-0.019, 0.013], [-0.007, 0.022], [0.007, 0.022], [0.019, 0.013]].forEach(([x, y]) => {
    const t = sphere(0.0065, M.pink, 8); t.scale.set(1, 1.15, 0.35); t.position.set(x, y, 0); paw.add(t);
  });
  paw.rotation.x = -0.2; paw.rotation.z = 0.1;
  attach(vrm, 'upperChest', paw, [-0.042, 1.075, 0.196]);
  const bow = new THREE.Group();
  for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.024, 10), M.red); w.rotation.z = sx * Math.PI / 2; w.position.x = sx * 0.012; bow.add(w); }
  bow.add(sphere(0.006, M.red, 8));
  attach(vrm, 'neck', bow, [0.012, 1.33, 0.09]);

  // ---- 外套毛领：搭在肩膀后面的一圈毛 ----
  const collar = new THREE.Mesh(fluff(new THREE.TorusGeometry(0.165, 0.038, 10, 44, Math.PI * 1.25), 0.018, 11), M.fur);
  collar.rotation.set(Math.PI / 2 - 0.3, 0, Math.PI * 0.875); // 缺口朝前
  attach(vrm, 'upperChest', collar, [0, 1.35, -0.03]);

  // ---- 斜挎带：右肩 → 胸前 → 左胯，末端挂戴墨镜的熊猫包 ----
  const strapPts = [V(-0.135, 1.345, 0.0), V(-0.09, 1.3, 0.1), V(-0.035, 1.2, 0.152), V(0.03, 1.09, 0.138), V(0.085, 1.0, 0.13), V(0.12, 0.94, 0.12)];
  const strapLocal = strapPts.map(p => p.clone().sub(V(...BONE.chest)));
  const strap = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(strapLocal), 40, 0.007, 6), M.strap);
  strap.scale.set(1, 1, 1);
  const chestBone = vrm.humanoid.getRawBoneNode('chest'); chestBone?.add(strap);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.006), M.metal);
  buckle.rotation.z = -0.9; attach(vrm, 'chest', buckle, [0.06, 1.045, 0.14]);
  const bag = new THREE.Group();
  const head = pandaHead(0.05, true); bag.add(head);
  const bbow = new THREE.Group();
  for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.ConeGeometry(0.01, 0.02, 10), M.red); w.rotation.z = sx * Math.PI / 2; w.position.x = sx * 0.01; bbow.add(w); }
  bbow.position.set(-0.03, 0.05, 0.01); bag.add(bbow);
  const leaf = sphere(0.016, M.green, 10); leaf.scale.set(1.6, 0.6, 0.4); leaf.position.set(0.035, -0.045, 0.02); leaf.rotation.z = 0.5; bag.add(leaf);
  bag.rotation.y = -0.15;
  attach(vrm, 'hips', bag, [0.13, 0.885, 0.135]);

  // ---- 左大腿：黑色绑带 + 熊猫挂件 ----
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.006, 6, 32), M.strap);
  band.rotation.x = Math.PI / 2;
  attach(vrm, 'leftUpperLeg', band, [0.092, 0.72, -0.005]);
  const charm = pandaHead(0.017); charm.rotation.y = 0.6;
  attach(vrm, 'leftUpperLeg', charm, [0.135, 0.695, 0.055]);
  const ringC = new THREE.Mesh(new THREE.TorusGeometry(0.006, 0.0015, 6, 12), M.metal);
  attach(vrm, 'leftUpperLeg', ringC, [0.135, 0.714, 0.052]);

  // ---- 左脚踝：趴在袜子上的小熊猫 ----
  const doll = pandaDoll(0.045); doll.rotation.set(0, 1.3, -0.15);
  attach(vrm, 'leftLowerLeg', doll, [0.13, 0.27, 0.01]);

  // ---- 鞋子：熊猫头扣 ----
  for (const [bone, x] of [['leftFoot', 0.077], ['rightFoot', -0.077]] as const) {
    const h = pandaHead(0.022); h.rotation.x = -0.9;
    attach(vrm, bone, h, [x, 0.095, 0.105]);
  }

  // ---- 呆毛 ----
  const ah = new THREE.CatmullRomCurve3([V(0, 0.205, 0.02), V(0.004, 0.235, 0.035), V(0.022, 0.26, 0.03), V(0.038, 0.255, 0.012), V(0.032, 0.24, 0.0)]);
  const ahoge = new THREE.Mesh(new THREE.TubeGeometry(ah, 24, 0.008, 6), M.silver);
  ahoge.scale.set(1, 1, 0.5);
  vrm.humanoid.getRawBoneNode('head')?.add(ahoge);

  // ---- 细辫（她的右侧胸前），辫子上挂一只小熊猫 ----
  const braid = new THREE.Group();
  for (let i = 0; i < 9; i++) {
    const b = sphere(0.0135 - i * 0.0006, i % 3 === 1 ? M.blue : M.silver, 10);
    b.scale.set(1, 1.45, 1); b.position.set((i % 2 ? 0.006 : -0.006), -i * 0.026, 0); b.rotation.z = (i % 2 ? 0.5 : -0.5);
    braid.add(b);
  }
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.01, 0.04, 8), M.silver); tip.rotation.x = Math.PI; tip.position.y = -0.25; braid.add(tip);
  const bdoll = pandaDoll(0.026); bdoll.position.set(0.012, -0.03, 0.015); braid.add(bdoll);
  braid.rotation.set(0.25, 0, 0.08);
  const headBone = vrm.humanoid.getRawBoneNode('head');
  if (headBone) { braid.position.set(-0.088, -0.02, 0.065); headBone.add(braid); }
}

/** 睡成一个圈的灰猫（收留的那只流浪猫） */
export function sleepyCat() {
  const g = new THREE.Group(), L = (c: number) => new THREE.MeshLambertMaterial({ color: c }), grey = L(0x8f8f9a), dark = L(0x6c6c78), pink = L(0xf0a8a8), line = L(0x3a3440); const S = (m: THREE.Material, r: number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 26, 18), m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); g.add(o); return o; };
  const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.27, 0.07, 34), L(0xe8785a)); cushion.position.y = 0.035; const rim = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.042, 12, 40), L(0xf49a78)); rim.rotation.x = Math.PI / 2; rim.position.y = 0.075; g.add(cushion, rim);
  const body = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.082, 18, 44, 5.3), grey); body.rotation.set(Math.PI / 2, 0, 0.7); body.position.y = 0.13; g.add(body); S(grey, 0.1, 0, 0.12, 0, 1, 0.8, 1); for (let i = 0; i < 5; i++) { const a = 2.2 + i * 0.42; const st = new THREE.Mesh(new THREE.TorusGeometry(0.083, 0.009, 8, 20, 2.2), dark); st.position.set(Math.cos(a) * 0.115, 0.13, Math.sin(a) * 0.115); st.rotation.set(0, -a, 0.45); g.add(st); }
  const h = new THREE.Group(); h.position.set(0.1, 0.17, 0.1); h.rotation.set(0.25, 0.55, -0.3); g.add(h); const H = (m: THREE.Material, r: number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); h.add(o); }; H(grey, 0.078, 0, 0, 0, 1.08, 0.92, 1); H(L(0xd8d4dc), 0.032, 0, -0.018, 0.06, 1.3, 0.8, 0.8); H(pink, 0.008, 0, -0.006, 0.086, 1.2, 0.8, 0.8); for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.ConeGeometry(0.029, 0.05, 14), grey); e.position.set(s * 0.045, 0.072, 0); e.rotation.z = -s * 0.25; h.add(e); const c = new THREE.Mesh(new THREE.TorusGeometry(0.013, 0.0028, 6, 14, Math.PI), line); c.position.set(s * 0.031, 0.008, 0.071); c.rotation.z = Math.PI; h.add(c); }
  const tail = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.026, 10, 30, 1.9), dark); tail.rotation.set(Math.PI / 2, 0, -0.6); tail.position.y = 0.11; g.add(tail); return g;
}
