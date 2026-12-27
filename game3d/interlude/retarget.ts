// 骨骼名对照：motion.ts 用一套统一的骨骼名算动作，这里换成豆沙模型（MMD 风格）的名字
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
