import * as THREE from 'three';
import { gradient } from '../props';

// 每人一份实例缓冲。关节只负责局部变换，衣服、头发、四肢等全部在一次绘制内提交。
const shape = new THREE.CapsuleGeometry(0.5, 0.46, 3, 10).scale(1, 1 / 1.46, 1);
const cloth = new THREE.MeshToonMaterial({ gradientMap: gradient() });
// 明度随服装颜色变化，保留站内侧光下的袖口和发梢。
cloth.onBeforeCompile = shader => {
  shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>',
    'outgoingLight += diffuseColor.rgb * 0.115;\n#include <opaque_fragment>');
};

export function pedestrian(color: number, height: number, style: number) {
  const person = new THREE.Group();
  const body = new THREE.Group();
  body.scale.setScalar(height / 1.65);
  const pieces: THREE.Object3D[] = [], colors: number[] = [];
  function joint(parent: THREE.Object3D, x: number, y: number, z: number) {
    const part = new THREE.Object3D();
    part.position.set(x, y, z); parent.add(part);
    return part;
  }
  function piece(parent: THREE.Object3D, col: number, x: number, y: number, z: number, w: number, h: number, d: number, roll = 0) {
    const part = joint(parent, x, y, z);
    part.scale.set(w, h, d); part.rotation.z = roll;
    pieces.push(part); colors.push(col);
    return part;
  }
  const hair = [0x473344, 0x704733, 0x3b3a4a, 0x624139][style];
  const skin = [0xf4ceba, 0xf1bc97, 0xffd8b5, 0xdeab8a][style];
  const trim = [0xe4bd71, 0xcde5e2, 0xfcab9a, 0xf2d9ba][style];
  const pants = style === 2 ? 0x856461 : 0x403e5c;
  const chest = joint(body, 0, 0.82, 0);
  piece(chest, color, 0, 0.207, 0, 0.365, 0.65, 0.239);
  piece(chest, color, 0, 0.032, 0, 0.384, 0.27, 0.25);
  piece(chest, skin, 0, 0.508, 0, 0.128, 0.17, 0.123);
  piece(chest, trim, 0, 0.468, 0, 0.253, 0.082, 0.22);
  const head = joint(chest, 0, 0.559, 0);
  piece(head, skin, 0, 0.101, 0.012, 0.249, 0.292, 0.258);
  piece(head, hair, 0, 0.192, -0.018, 0.285, 0.203, 0.278);
  piece(head, hair, 0, 0.087, -0.073, 0.272, style % 2 ? 0.182 : 0.308, 0.184);
  piece(head, hair, -0.04, 0.19, 0.095, 0.182, 0.093, 0.109, 0.48);
  if (style === 0) piece(head, hair, 0, 0.192, -0.149, 0.156, 0.155, 0.157);
  if (style === 2) piece(head, hair, 0, 0.046, -0.146, 0.117, 0.267, 0.118).rotation.x = 0.33;
  if (style % 2) {
    piece(chest, trim, -0.194, 0.159, -0.013, 0.037, 0.534, 0.048);
    piece(chest, 0x8d5740, -0.214, -0.033, -0.024, 0.1, 0.247, 0.207);
    piece(chest, trim, -0.244, 0.001, -0.024, 0.061, 0.089, 0.192);
  } else {
    piece(chest, 0x956144, 0, 0.198, 0.116, 0.038, 0.555, 0.023, -0.59);
    piece(chest, 0xac6a40, -0.13, -0.015, 0.119, 0.217, 0.157, 0.081, 0.1);
    piece(chest, trim, -0.13, 0.008, 0.154, 0.034, 0.031, 0.016);
  }
  const limbs = [-1, 1].map(s => {
    piece(head, hair, s * 0.111, 0.139, 0.056, 0.048, style % 2 ? 0.1 : 0.221, 0.122, s * 0.09);
    piece(head, 0x453040, s * 0.049, 0.101, 0.134, 0.018, 0.033, 0.014);
    piece(head, 0xf09c85, s * 0.074, 0.073, 0.114, 0.035, 0.014, 0.011);
    const arm = joint(chest, s * 0.174, 0.377, 0);
    arm.rotation.z = s * 0.12;
    piece(arm, color, 0, -0.106, 0, 0.119, 0.32, 0.122);
    const elbow = joint(arm, 0, -0.25, 0);
    piece(elbow, color, 0, -0.115, 0, 0.096, 0.294, 0.113);
    piece(elbow, trim, 0, -0.23, 0, 0.101, 0.054, 0.117);
    piece(elbow, skin, 0, -0.288, 0.004, 0.07, 0.118, 0.088);
    const hip = joint(body, s * 0.095, 0.807, 0);
    piece(hip, pants, 0, -0.167, 0, 0.156, 0.46, 0.174);
    const knee = joint(hip, 0, -0.36, 0);
    piece(knee, pants, 0, -0.164, 0, 0.121, 0.416, 0.139);
    const shoe = joint(knee, 0, -0.363, 0);
    piece(shoe, 0x584348, 0, -0.013, 0.043, 0.129, 0.112, 0.227);
    piece(shoe, 0xe7c8ac, 0, -0.061, 0.048, 0.134, 0.043, 0.235);
    return { s, arm, elbow, hip, knee, shoe };
  });
  const mesh = new THREE.InstancedMesh(shape, cloth, pieces.length);
  colors.forEach((col, i) => mesh.setColorAt(i, new THREE.Color(col)));
  mesh.userData.keepMat = mesh.userData.noCollide = true;
  mesh.castShadow = mesh.receiveShadow = true; person.add(mesh);

  // 足部根据步幅定落点，用两段腿长解膝盖角度，避免脚掌划过地面。
  function pose(time: number, phase = 0, stride = 0, look = 0) {
    const idle = Math.sin(time * 1.63 + style);
    chest.position.y = 0.82 + 0.004 * idle - 0.022 * stride;
    chest.rotation.y = -0.089 * Math.sin(phase) * stride + look * 0.18;
    head.rotation.y = idle * 0.102 + look * 0.44;
    head.rotation.x = 0.025 * Math.sin(time * 1.21) + (style === 1 ? 0.119 : 0.015);
    for (const { s, arm, elbow, hip, knee, shoe } of limbs) {
      const swing = s * Math.sin(phase), lift = Math.max(0, s * Math.cos(phase));
      arm.rotation.x = swing * stride * 0.256 + idle * 0.023;
      elbow.rotation.x = -0.14 - (style % 2 && s < 0 ? 1.13 : 0.13 * stride);
      const z = stride * swing * 0.18 + s * 0.039;
      const reach = 0.72 - 0.031 * stride - lift * stride * 0.064;
      hip.position.y = 0.803 - 0.031 * stride;
      knee.rotation.x = 2 * Math.acos(Math.min(1, Math.hypot(z, reach) / 0.723));
      hip.rotation.x = -Math.atan2(z, reach) - knee.rotation.x / 2;
      shoe.rotation.x = -hip.rotation.x - knee.rotation.x;
    }
    body.updateMatrixWorld();
    pieces.forEach((part, i) => mesh.setMatrixAt(i, part.matrixWorld));
    mesh.instanceMatrix.needsUpdate = true;
  }
  pose(0);
  return { person, pose };
}

/** 沿站台或店面来回散步，到两端停留，转身看车厢或橱窗。 */
export function stroll(color: number, style: number, x: number, y: number, z: number, station: boolean) {
  const { person, pose } = pedestrian(color, [1.57, 1.71, 1.62, 1.68][style], style);
  const span = station ? 0.89 : 1.34;
  const walk = span * 2 / 0.67, pause = 3.45 + style * 0.37;
  const face = station ? 0 : Math.sign(x) * Math.PI / 2;
  const ease = (t: number) => THREE.MathUtils.smoothstep(t, 0, 1);
  function tick(t: number) {
    const part = walk + pause;
    const time = t + style * 3.05, dir = Math.floor(time / part) % 2 ? -1 : 1;
    const u = time % part;
    const offset = dir * span * (2 * Math.min(1, u / walk) - 1);
    person.position.set(x + (station ? offset : 0), y, z + (station ? 0 : offset));
    const turn = ease((u - walk) / 0.73) + ease((u - part + 0.73) / 0.73);
    person.rotation.y = face + dir * (station ? 1 : -Math.sign(x)) * (1 - turn) * Math.PI / 2;
    const gait = ease(u / 0.31) * ease((walk - u) / 0.31);
    pose(t, u * Math.PI * 2 / 0.86, gait, Math.sin(turn * Math.PI) * dir);
  }
  tick(0);
  return { person, tick };
}
