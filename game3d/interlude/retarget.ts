// ============================================================
// 动作重定向：把 Quaternius Universal Animation Library（CC0，UE 风格骨骼）的动作
// 实时套到官方豆沙模型（MMD 风格骨骼名）上。
//
// 做法：两边都在世界空间里算。对每根骨骼，先求一个“对齐”旋转 C，让目标骨骼在 rest 姿势下
// 的朝向（指向子骨骼的方向）和源骨骼 rest 朝向一致（源是 T 字，豆沙是 A 字）；
// 之后每帧：目标世界旋转 = 源的世界旋转变化量 × C × 目标 rest 世界旋转，再换回局部旋转。
// ============================================================
import * as THREE from 'three';

/** UE 骨骼名 → 豆沙骨骼名 */
export const UE_TO_DOUSHA: Record<string, string> = {
  pelvis: 'Hips', spine_01: 'Spine', spine_02: 'Chest', spine_03: 'Upper Chest', neck_01: 'Neck', Head: 'Head',
  clavicle_l: 'Left shoulder', upperarm_l: 'Left arm', lowerarm_l: 'Left elbow', hand_l: 'Left wrist',
  clavicle_r: 'Right shoulder', upperarm_r: 'Right arm', lowerarm_r: 'Right elbow', hand_r: 'Right wrist',
  thigh_l: 'Left leg', calf_l: 'Left knee', foot_l: 'Left ankle', ball_l: 'Left toe',
  thigh_r: 'Right leg', calf_r: 'Right knee', foot_r: 'Right ankle', ball_r: 'Right toe',
};
for (const s of ['l', 'r'] as const) {
  const S = s.toUpperCase();
  UE_TO_DOUSHA[`thumb_01_${s}`] = `Thumb0_${S}`; UE_TO_DOUSHA[`thumb_02_${s}`] = `Thumb1_${S}`; UE_TO_DOUSHA[`thumb_03_${s}`] = `Thumb2_${S}`;
  for (const [ue, mmd] of [['index', 'IndexFinger'], ['middle', 'MiddleFinger'], ['ring', 'RingFinger'], ['pinky', 'LittleFinger']]) {
    for (let i = 1; i <= 3; i++) UE_TO_DOUSHA[`${ue}_0${i}_${s}`] = `${mmd}${i}_${S}`;
  }
}

const find = (root: THREE.Object3D, name: string) =>
  root.getObjectByName(name) ?? root.getObjectByName(name.replace(/ /g, '_'));

interface Pair { src: THREE.Object3D; dst: THREE.Object3D; srcRest: THREE.Quaternion; dstRestAligned: THREE.Quaternion; dstRest: THREE.Quaternion; /* rest 时的局部旋转 */ keep: number; }

export class Retargeter {
  pairs: Pair[] = [];
  private hipSrc?: THREE.Object3D; private hipDst?: THREE.Object3D;
  private hipSrcRest = new THREE.Vector3(); private hipDstRest = new THREE.Vector3(); private hipScale = 1;

  /** 两边都必须处于 rest 姿势时构造 */
  /**
   * keep：这根骨骼保留多少原始 rest 姿势（0 = 完全跟动作，1 = 不动）。
   * 豆沙的外套是滑肩款，毛领搭在上臂上，手臂完全贴身时毛领会悬在半空，所以上臂留一点张开。
   */
  constructor(public srcRoot: THREE.Object3D, public dstRoot: THREE.Object3D, map = UE_TO_DOUSHA, private keep: Record<string, number> = {}) {
    srcRoot.updateMatrixWorld(true); dstRoot.updateMatrixWorld(true);
    const wq = (o: THREE.Object3D) => o.getWorldQuaternion(new THREE.Quaternion());
    const wp = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3());
    for (const [sn, dn] of Object.entries(map)) {
      const src = find(srcRoot, sn), dst = find(dstRoot, dn);
      if (!src || !dst) continue;
      // 对齐：让目标骨骼指向子骨骼的方向，转到和源骨骼一样的方向
      const C = new THREE.Quaternion();
      const sChild = src.children.find(c => c.name in map);
      const dChildName = sChild ? map[sChild.name] : undefined;
      const dChild = dChildName ? find(dstRoot, dChildName) : undefined;
      if (sChild && dChild && /arm|hand|thigh|calf|clavicle|thumb|index|middle|ring|pinky/.test(sn)) {
        const sd = wp(sChild).sub(wp(src)).normalize();
        const dd = wp(dChild).sub(wp(dst)).normalize();
        if (sd.lengthSq() > 0 && dd.lengthSq() > 0) C.setFromUnitVectors(dd, sd);
      }
      this.pairs.push({ src, dst, srcRest: wq(src), dstRestAligned: C.multiply(wq(dst)), dstRest: dst.quaternion.clone(), keep: this.keep[sn] ?? 0 });
    }
    // 父骨骼先算
    const depth = (o: THREE.Object3D) => { let d = 0; for (let p = o.parent; p; p = p.parent) d++; return d; };
    this.pairs.sort((a, b) => depth(a.dst) - depth(b.dst));
    this.hipSrc = find(srcRoot, 'pelvis'); this.hipDst = find(dstRoot, map.pelvis ?? 'Hips');
    if (this.hipSrc && this.hipDst) {
      this.hipSrcRest = wp(this.hipSrc); this.hipDstRest = this.hipDst.position.clone();
      this.hipScale = wp(this.hipDst).y / Math.max(0.01, this.hipSrcRest.y);
    }
  }

  /** 源已经被 AnimationMixer 驱动到当前帧之后调用 */
  apply(withRootMotion = false) {
    this.srcRoot.updateMatrixWorld(true);
    const q = new THREE.Quaternion(), pw = new THREE.Quaternion(), d = new THREE.Quaternion();
    for (const p of this.pairs) {
      p.src.getWorldQuaternion(q);
      d.copy(q).multiply(p.srcRest.clone().invert());            // 源的世界旋转变化量
      const target = d.multiply(p.dstRestAligned);               // 目标的世界旋转
      p.dst.parent!.getWorldQuaternion(pw);
      p.dst.quaternion.copy(pw.invert().multiply(target));
      if (p.keep > 0) p.dst.quaternion.slerp(p.dstRest, p.keep); // 局部旋转往 rest 拉回一部分
      p.dst.updateMatrixWorld(true);
    }
    if (this.hipSrc && this.hipDst) {
      const now = this.hipSrc.getWorldPosition(new THREE.Vector3());
      // 用角色外层（actor.object）的局部坐标：角色在二楼、三楼时不会把楼层高度再加一遍
      this.srcRoot.parent?.worldToLocal(now);
      const dy = (now.y - this.hipSrcRest.y) * this.hipScale;
      const dx = withRootMotion ? (now.x - this.hipSrcRest.x) * this.hipScale : 0;
      const dz = withRootMotion ? (now.z - this.hipSrcRest.z) * this.hipScale : 0;
      // Hips 的父节点在世界里没有旋转/缩放（导出时是单位变换），直接加到局部位置上
      this.hipDst.position.set(this.hipDstRest.x + dx, this.hipDstRest.y + dy, this.hipDstRest.z + dz);
    }
  }
}
