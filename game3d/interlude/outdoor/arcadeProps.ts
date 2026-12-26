import * as THREE from 'three';
import { B, M, point, toon } from './kit';
import { surface } from '../surface';
import { batch, type Part } from './placeDetails';

const steel = surface('metal', 0xffffff);
const lamp = new THREE.MeshBasicMaterial();
const glass = surface('glass', 0xd8efff, null, 0.17);
const sphere = new THREE.SphereGeometry(0.5, 10, 7);
const cotton = surface('fabric', 0xffffff);
const ease = (t: number, a: number, b: number) => THREE.MathUtils.smoothstep(t, a, b);

/** 四种原创奖品的下标与 PRIZES 对齐。所有细节共用球体实例。 */
function plush(parts: Part[], kind: number, x: number, y: number, z: number, size: number) {
  const ivory = 0xfff0d7, ink = 0x3d3557;
  const coat = [ivory, 0x5376a9, 0xf2ad7d, 0xff9850][kind];
  const add = (w: number, h: number, d: number, col: number, u: number, v: number, depth: number, roll = 0) =>
    parts.push([w * size, h * size, d * size, col, x + u * size, y + v * size, z + depth * size, 0, 0, roll]);
  add(0.89, 0.91, 0.8, coat, 0, 0, 0);
  if (kind === 1) add(0.66, 0.58, 0.37, ivory, 0, -0.1, 0.221);
  if (kind === 3) add(0.36, 0.17, 0.22, 0x64a564, 0.124, 0.452, 0, 0.4);
  for (const s of [-1, 1]) {
    if (kind === 0) {
      add(0.31, 0.31, 0.23, ink, s * 0.326, 0.329, 0.012);
      add(0.21, 0.26, 0.14, ink, s * 0.17, 0.058, 0.35, 0.44 * s);
    }
    if (kind === 2) add(0.24, 0.38, 0.27, coat, s * 0.302, 0.297, 0, -s * 0.38);
    const eye = kind === 0 ? ivory : ink;
    add(0.075, 0.095, 0.065, eye, s * 0.17, 0.068, kind === 0 ? 0.417 : 0.37);
    if (kind !== 3) add(0.24, 0.168, 0.228, kind === 1 ? 0xffc766 : coat, s * 0.24, -0.369, 0.185);
  }
  add(0.133, 0.082, 0.07, kind === 1 ? 0xffb343 : ink, 0, -0.035, 0.402);
}

/** 统一朝局部 +z 的抓机。保留两地原来的外壳碰撞，里面的吊轨、指爪和礼物都不参与碰撞。 */
export function clawMachine(root: THREE.Group, x: number, z: number, color: number, street: boolean, index: number) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  g.rotation.y = street ? Math.PI / 2 : Math.PI; root.add(g);
  const w = street ? 1.1 : 1.2, top = street ? 2 : 1.92;
  if (!street) g.add(B(1.2, 2.2, 1.1, new THREE.MeshBasicMaterial({ visible: false }), 0, 1.1, 0, 0.06));
  g.add(B(w, 0.9, 1.1, toon(color), 0, 0.45, 0, 0.05, street));
  g.add(M(new THREE.BoxGeometry(1, top - 0.9, 1), glass, 0, (0.9 + top) / 2, 0, street, false));
  g.add(B(w, street ? 0.3 : 0.28, 1.1, toon(color), 0, top + (street ? 0.15 : 0.14), 0, 0.05, street));
  if (street) point(g, 0xffe5cc, 0.26, 2, 0, 1.872, 0.092);

  const frame: Part[] = [], lights: Part[] = [], toys: Part[] = [];
  const cream = 0xffeedf, pearl = 0xd2c9f4;
  for (const side of [-1, 1]) {
    for (const depth of [-0.486, 0.486]) frame.push([0.053, top - 0.9, 0.053, cream, 0.486 * side, (top + 0.9) / 2, depth]);
    lights.push([0.016, top - 1.01, 0.021, cream, side * 0.466, (top + 0.9) / 2, 0.51]);
    frame.push([0.92, 0.035, 0.028, pearl, 0, top - 0.058, 0.25 + side * 0.073]);
    for (let i = 0; i < 3; i++) lights.push([0.033, 0.089, 0.089, i === 1 ? 0xffc674 : cream, side * w / 2, top + 0.139, (i - 1) * 0.24, Math.PI / 4]);
  }
  frame.push([0.975, top - 0.905, 0.036, 0x7774a3, 0, (top + 0.9) / 2, -0.474],
    [0.96, 0.04, 0.936, pearl, 0, 0.916, 0], [0.26, 0.019, 0.325, 0x594865, -0.349, 0.942, 0.295],
    [0.98, 0.098, 0.2, cream, 0, 0.828, 0.568], [0.537, 0.36, 0.068, pearl, 0, 0.387, 0.549],
    [0.465, 0.296, 0.038, 0x534768, 0, 0.383, 0.578], [0.503, 0.038, 0.116, cream, 0, 0.229, 0.589],
    [0.037, 0.116, 0.037, 0x837a86, -0.224, 0.93, 0.594], [0.139, 0.041, 0.101, 0xea678c, 0.217, 0.892, 0.594]);
  lights.push([0.875, 0.056, 0.03, cream, 0, top + 0.133, 0.552], [0.924, 0.022, 0.046, 0xffdaab, 0, top - 0.012, 0.423]);
  toys.push([0.101, 0.101, 0.101, 0xdc4c74, -0.224, 0.996, 0.594]);
  for (let row = 0; row < 3; row++) {
    for (let j = 0; j < (row === 2 ? 3 : 4); j++) {
      plush(toys, (j + row * 3 + index) % 4, (j - (row === 2 ? 1 : 1.5)) * 0.219,
        row === 2 ? 1.185 : 1.034, [-0.337, -0.082, -0.211][row], 0.222);
    }
  }
  batch(g, lights, undefined, lamp); batch(g, toys, sphere, cotton);
  const gift = batch(g, [[0.182, 0.189, 0.18, 0xffb2ca, 0, 0, 0], [0.048, 0.192, 0.186, 0xffe99f, 0, 0, 0],
    [0.19, 0.038, 0.188, 0xffe99f, 0, 0, 0], [0.104, 0.046, 0.065, 0xf57b99, 0, 0.106, 0, 0, 0, 0.28]]);
  // 活动金属件与固定框共用一批，只改动关节对应的实例矩阵。
  const joints: { pivot: THREE.Object3D; id: number; local: THREE.Matrix4 }[] = [];
  function joint(parts: Part[]) {
    const pivot = new THREE.Object3D();
    for (const part of parts) joints.push({ pivot, id: frame.push(part) - 1, local: new THREE.Matrix4() });
    return pivot;
  }
  const motor = joint([[0.18, 0.09, 0.202, pearl, 0, 0, 0], [0.101, 0.025, 0.201, color, 0, -0.051, 0]]);
  const wire = joint([[0.018, 1, 0.018, 0x655878, 0, 0, 0]]);
  const head = joint([[0.139, 0.095, 0.114, cream, 0, 0, 0], [0.12, 0.049, 0.128, color, 0, -0.036, 0]]);
  const fingers = [-1, 1].map(s => joint([
    [0.027, 0.191, 0.044, pearl, 0, -0.092, 0],
    [0.074, 0.027, 0.046, cream, -s * 0.023, -0.187, 0, 0, 0, s * 0.3],
  ]));
  const cabinet = batch(g, frame, undefined, steel);
  const matrix = new THREE.Matrix4();
  for (const { id, local } of joints) cabinet.getMatrixAt(id, local);

  const rest = top - 0.208;
  let outlet: THREE.InstancedMesh | undefined;
  let aimX = 0.066, grabX = 0.066, elapsed = -1, success = false, near = false;
  const rail = (v: number) => v * 0.56 - 0.24;
  function pose(t: number) {
    const down = ease(t, 0, 0.262) - ease(t, 0.34, 0.57);
    const carry = success ? ease(t, 0.547, 0.742) : 0;
    const x = THREE.MathUtils.lerp(grabX, -0.344, carry);
    const y = THREE.MathUtils.lerp(rest, 1.202, down);
    const closed = ease(t, 0.23, 0.32) - ease(t, near && !success ? 0.433 : 0.727, near && !success ? 0.52 : 0.798);
    motor.position.set(x, top - 0.054, 0.25);
    wire.position.set(x, (top - 0.054 + y) / 2, 0.25); wire.scale.y = top - 0.054 - y;
    head.position.set(x, y, 0.25);
    fingers.forEach((f, i) => {
      const s = 2 * i - 1;
      f.position.set(x + s * 0.054, y - 0.017, 0.25); f.rotation.z = s * (0.567 - 0.26 * closed);
    });
    for (const { pivot, id, local } of joints) {
      pivot.updateMatrix();
      cabinet.setMatrixAt(id, matrix.multiplyMatrices(pivot.matrix, local));
    }
    cabinet.instanceMatrix.needsUpdate = true;
    const drop = ease(t, 0.733, 0.91);
    gift.position.set(THREE.MathUtils.lerp(aimX, x, near ? ease(t, 0.25, 0.338) : 0),
      1.036 + (near && t > 0.34 ? (y - 1.202) * (success ? 1 : 1 - ease(t, 0.451, 0.609)) : 0) - drop * (success ? 0.909 : 0), 0.25);
    gift.rotation.z = near && !success ? 0.34 * Math.sin(Math.PI * ease(t, 0.446, 0.62)) : 0;
    if (success && gift.position.y < 0.925) gift.visible = false;
  }
  function reset() {
    elapsed = -1; success = near = false; gift.visible = true;
    aimX = grabX = 0.066; pose(0);
  }
  reset();
  return Object.assign(g, {
    aim(value: number, target: number) {
      if (outlet) { g.remove(outlet); outlet.dispose(); outlet = undefined; }
      aimX = rail(target); grabX = rail(value); pose(0);
    },
    drop(win: boolean, close: boolean) { elapsed = 0; success = win; near = close; },
    award(kind: number) {
      const plushie: Part[] = []; plush(plushie, kind, 0, 0.372, 0, 0.255);
      outlet = batch(g, plushie, sphere, cotton); outlet.scale.z = 0.49; outlet.position.z = 0.603;
    },
    reset,
    tick(dt: number) {
      if (elapsed < 0) return;
      elapsed += dt; pose(elapsed);
      if (elapsed >= 0.9) reset();
    },
  });
}
export type ClawMachine = ReturnType<typeof clawMachine>;

// 币台三层分离。每次投币只读取已经判定的出币数，动画不触碰钱包。
export function coinBed(root: THREE.Group) {
  const coin = new THREE.CylinderGeometry(0.061, 0.061, 0.019, 20);
  const plate = B(1.98, 0.15, 0.53, steel, 0, 1.162, -0.391, 0.025, false); root.add(plate);
  const trim: Part[] = [[2.091, 0.766, 0.06, 0x994d75, 0, 1.39, -0.658],
    [1.99, 0.106, 0.62, 0xb45952, 0, 1.053, 0.283], [1.94, 0.04, 0.063, 0xfdb559, 0, 1.106, 0.56],
    [0.29, 0.071, 0.14, 0x7f5667, 0, 1.697, -0.552]];
  const lights: Part[] = [[1.926, 0.024, 0.026, 0xffdaa1, 0, 1.059, 0.597]];
  for (const s of [-1, 1]) {
    trim.push([0.046, 0.141, 1.28, 0xe5985d, 1.026 * s, 1.157, 0],
      [0.026, 0.388, 0.037, 0xebb485, s * 0.081, 1.5, -0.541],
      [0.204, 0.133, 0.058, 0xb27b55, s * 0.371, 0.818, 0.829],
      [0.125, 0.027, 0.04, 0x65455e, s * 0.371, 0.826, 0.844]);
    for (let i = 0; i < 4; i++) lights.push([0.064, 0.064, 0.02, i % 2 ? 0xffde90 : 0xff8a77,
      s * (0.277 + 0.204 * i), 1.502 + 0.068 * Math.sin(i * 1.4), -0.619, 0, 0, Math.PI / 4]);
  }
  for (let i = -2; i <= 2; i++) lights.push([0.039, 0.039, 0.02, i ? 0xffb881 : 0xffead0, 0.082 * i, 0.813, 0.834, 0, 0, Math.PI / 4]);
  batch(root, trim, undefined, steel); batch(root, lights, undefined, lamp);

  const upper: Part[] = [], lower: Part[] = [];
  for (let row = 0; row < 8; row++) for (let i = -7; i <= 7; i++) {
    const back = row < 4, raised = row % 4 === 3;
    const x = 0.128 * i + Math.sin(i * 5 + row) * 0.011;
    const z = (back ? -0.13 : 0.156) + row % 4 * 0.122 - (raised ? 0.069 : 0);
    (back ? upper : lower).push([0.122, 0.02, 0.122, (i + row) % 4 ? 0xffc755 : 0xffeaaa, x,
      (back ? 0.085 : 1.116) + (raised ? 0.024 : 0), z, 0.055 * Math.cos(i)]);
  }
  const disk = new THREE.CylinderGeometry(0.5, 0.5, 1, 16);
  batch(plate, upper, disk, steel);
  const coins = batch(root, lower, disk, steel);
  // 玩家靠近时可能挡住托盘，灯箱中间三格也逐颗亮起。
  const result: Part[] = [];
  for (let i = -1; i <= 1; i++) result.push([0.13, 0.13, 0.055, i ? 0xffeaba : 0xff83c0, i * 0.29, 2.05, 0.84, 0, 0, Math.PI / 4]);
  const indicator = batch(root, result, undefined, lamp);
  const pulses: { t: number; chips: THREE.InstancedMesh }[] = [];
  const tr = new THREE.Object3D();
  function push(win: number) {
    // 第一枚投入，余下的从柜内落入下方托盘。连续投币各自保留出币过程。
    const chips = new THREE.InstancedMesh(coin, steel, win + 1);
    chips.userData.keepMat = chips.userData.noCollide = true;
    for (let i = 0; i <= win; i++) chips.setColorAt(i, new THREE.Color(0xffdd78));
    chips.visible = false; root.add(chips); pulses.push({ t: 0, chips });
  }
  function tick(dt: number) {
    if (!pulses.length) return;
    let travel = 0;
    for (let j = pulses.length - 1; j >= 0; j--) {
      const p = pulses[j], chips = p.chips, t = p.t += dt;
      travel = Math.max(travel, ease(t, 0.14, 0.48) - ease(t, 0.525, 0.794));
      if (t > 1.68) {
        root.remove(chips); chips.dispose(); pulses.splice(j, 1); continue;
      }
      chips.visible = true;
      for (let i = 0; i < chips.count; i++) {
        const k = t - i * 0.046;
        if (!i) {
          tr.position.set(0, 1.62 - 0.338 * ease(t, 0, 0.213), -0.52 + 0.34 * ease(t, 0.05, 0.49));
          tr.rotation.x = Math.PI / 2 * (1 - ease(t, 0.104, 0.25)); tr.visible = t < 0.483;
        } else {
          const u = i - chips.count / 2;
          const chute = k > 0.65;
          tr.position.set(u * 0.171, chute ? 0.439 - 0.14 * ease(k, 0.65, 0.83) : 1.147 - 0.267 * ease(k, 0.49, 0.625),
            chute ? 0.819 + 0.045 * ease(k, 0.65, 0.83) : 0.497 + 0.159 * ease(k, 0.31, 0.534));
          tr.rotation.x = 1.31 * (ease(k, 0.447, 0.597) - ease(k, 0.695, 0.838));
          tr.visible = k > 0.25 && k < 1.523;
        }
        tr.scale.setScalar(tr.visible ? 1 : 0); tr.updateMatrix(); chips.setMatrixAt(i, tr.matrix);
      }
      chips.instanceMatrix.needsUpdate = true;
    }
    const last = pulses[pulses.length - 1];
    result.forEach((part, i) => {
      const active = last && last.t > 0.59 + i * 0.089 && last.t < 1.41;
      const col = active ? (i + 1 < last.chips.count ? 0x80ffe7 : 0xb65b7a) : part[3];
      indicator.setColorAt(i, new THREE.Color(col));
    });
    indicator.instanceColor!.needsUpdate = true;
    plate.position.z = -0.391 + 0.221 * travel; coins.position.z = 0.086 * travel;
  }
  return { plate: Object.assign(plate, { push }), coins, tick };
}

/** 跟随现有音符节拍和命中结果，只驱动机台发光。 */
export function beatPanel(group: THREE.Group, drum: boolean) {
  const lights: Part[] = [];
  if (drum) {
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++)
      lights.push([0.093, 0.039, 0.029, 0xfff8ee, s * (0.14 + i * 0.13), 1.211, 0.044]);
  } else {
    for (let i = 0; i < 18; i++) {
      const a = i * Math.PI / 9;
      lights.push([0.019, 0.058 + Math.cos(3 * a) * 0.028, 0.015, 0xf9e5ff, Math.sin(a) * 0.278, Math.cos(a) * 0.278, 0.121, 0, 0, -a]);
    }
  }
  const led = new THREE.MeshBasicMaterial();
  const bars = batch(group, lights, undefined, led);
  if (!drum) bars.position.y = 1.5;
  const matrix = new THREE.Matrix4();
  function meter(phase: number, amp: number) {
    if (!drum) { bars.rotation.z = phase * 0.035; return; }
    lights.forEach(([w, h, d, , x, y, z], i) => {
      const scale = 1 + amp * (1 + Math.sin(i * 0.79 + phase));
      matrix.makeScale(w, h * scale, d).setPosition(x, y, z);
      bars.setMatrixAt(i, matrix);
    });
    bars.instanceMatrix.needsUpdate = true;
  }
  const idle = new THREE.Color(drum ? 0xffbd77 : 0x9ecaff);
  let decay = 0;
  led.color.copy(idle);
  return Object.assign(group, {
    flash(hit: boolean) { led.color.set(hit ? 0xb9ffd9 : 0xff6992); decay = 0.269; },
    beat(phase: number) {
      meter(phase, 0.55);
      if (decay <= 0) led.color.copy(idle).multiplyScalar(0.65 + 0.32 * Math.cos(phase));
    },
    tick(dt: number) {
      if (decay > 0) {
        if (drum) meter(0, 0.93 * decay / 0.269);
        decay = Math.max(0, decay - dt);
        led.color.lerp(idle, 1 - decay / 0.269);
      }
    },
  });
}
export type BeatPanel = ReturnType<typeof beatPanel>;
