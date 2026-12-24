// ============================================================
// 第二章对话立绘与场景底图：原生 3D 体素离屏渲染工作室
// 与第二章玩法 & 3D 漫画分镜（mangaShots.ts）共享同一套体素模型与天空主题：
//  · 立绘自动同步玩家当前换装皮肤（skin1~skin4）、室友姐（skinNovus）与 Kimo 熊
//  · 12 种表情均通过 3D 姿态 + 眼型切换 + 同网格 3D 体素表情块表现
//  · 线框层（mood === 'wire'）下，豆沙自动变为白线 3D 线框，而室友姐保持全彩（呼应主线伏笔！）
//  · 背景按第二章第 1~5 关主题实时渲染对应天空、体素浮岛、方块云与天空裂缝
// ============================================================
import * as THREE from 'three';
import { buildCharacter, buildCheckpointPanda, CharacterRig, SkinId } from './characters3d';
import { THEMES, buildSky, rand } from './world3d';
import { voxIsland, voxCloud } from './voxworld';
import { WireSkin } from './style';
import type { Face } from '../story/types';

export type PortraitWho = 'dousha' | 'novus' | 'kimo';

const VX = 0.023; // 人类体素格尺寸（与 voxelChars.ts 一致）
const MV = 0.03;  // 吉祥物体素格尺寸

// 复用单一 WebGLRenderer，避免多上下文超限；同时支持透明立绘与不透明背景
let sharedRd: THREE.WebGLRenderer | null = null;
const getRenderer = () => {
  if (sharedRd) return sharedRd;
  try {
    sharedRd = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  } catch {
    return null;
  }
  sharedRd.setPixelRatio(1);
  sharedRd.toneMapping = THREE.NeutralToneMapping;
  sharedRd.toneMappingExposure = 1.04;
  sharedRd.outputColorSpace = THREE.SRGBColorSpace;
  return sharedRd;
};

const portraitCache = new Map<string, string>();
const bgCache = new Map<string, string>();

// ---------------- 体素表情装饰块构建（材质缓存复用，零泄漏） ----------------
const matCache = new Map<string, THREE.Material>();
const flatMat = (color: number, emissive = false) => {
  const k = `${color}:${emissive ? 1 : 0}`;
  let m = matCache.get(k);
  if (!m) {
    m = emissive
      ? new THREE.MeshBasicMaterial({ color, toneMapped: false })
      : new THREE.MeshStandardMaterial({ color, roughness: 0.95, metalness: 0, flatShading: true });
    matCache.set(k, m);
  }
  return m;
};

/** 在 head 局部体素网格上放置扁平体素块（避免与脸面 Z 冲突，同时保持纯体素方块质感） */
const addVoxBlock = (
  parent: THREE.Object3D,
  x: number, y: number, z: number,
  w: number, h: number, d: number,
  color: number,
  unit = VX,
  emissive = false,
) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w * unit, h * unit, d * unit), flatMat(color, emissive));
  m.position.set((x + w * 0.5) * unit, (y + h * 0.5) * unit, (z + d * 0.5) * unit);
  parent.add(m);
  return m;
};

/** 浮在角色头侧的 3D 体素情绪符号（! / ♥ / 💢 / 💧 / ✦ / 眩晕星） */
const addEmoteIcon = (head: THREE.Object3D, kind: 'heart' | 'sparkle' | 'bang' | 'anger' | 'sweat' | 'dizzy', unit = VX, side: 'L' | 'R' = 'L') => {
  const sx = side === 'L' ? 1 : -1;
  const g = new THREE.Group();
  if (kind === 'heart') {
    const pts: [number, number][] = [[0, 1], [1, 2], [2, 1], [3, 2], [4, 1], [1, 0], [2, 0], [3, 0], [2, -1]];
    for (const [x, y] of pts) addVoxBlock(g, x * 0.85, y * 0.85, 0, 0.85, 0.85, 0.85, 0xf472b6, unit, true);
    g.position.set(sx * 10.5 * unit, 11.5 * unit, 2 * unit);
  } else if (kind === 'sparkle') {
    const pts: [number, number][] = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];
    for (const [x, y] of pts) addVoxBlock(g, x * 0.9, y * 0.9, 0, 0.9, 0.9, 0.9, 0xfde047, unit, true);
    g.position.set(sx * 11 * unit, 12.5 * unit, 2.5 * unit);
  } else if (kind === 'bang') {
    addVoxBlock(g, 0, 2.4, 0, 1.4, 4.2, 1.4, 0xfbbf24, unit, true);
    addVoxBlock(g, 0, 0, 0, 1.4, 1.4, 1.4, 0xf43f5e, unit, true);
    g.position.set(sx * 11 * unit, 10.5 * unit, 2 * unit);
  } else if (kind === 'anger') {
    const pts: [number, number][] = [[-1, 1], [-1, 2], [-2, 1], [1, 1], [1, 2], [2, 1], [-1, -1], [-1, -2], [-2, -1], [1, -1], [1, -2], [2, -1]];
    for (const [x, y] of pts) addVoxBlock(g, x * 0.72, y * 0.72, 0, 0.72, 0.72, 0.72, 0xef4444, unit, true);
    g.position.set(sx * 10.5 * unit, 12 * unit, 3.5 * unit);
  } else if (kind === 'sweat') {
    const pts: [number, number][] = [[0, 3], [-0.5, 2], [0.5, 2], [-1, 1], [0, 1], [1, 1], [-0.5, 0], [0.5, 0]];
    for (const [x, y] of pts) addVoxBlock(g, x * 0.8, y * 0.8, 0, 0.85, 0.85, 0.85, 0x7dd3fc, unit, true);
    addVoxBlock(g, -0.4, 1.3, 0.5, 0.55, 0.65, 0.45, 0xffffff, unit, true);
    g.position.set(sx * 10 * unit, 8.5 * unit, 4 * unit);
  } else if (kind === 'dizzy') {
    const angles = [-0.8, 0.1, 1.1];
    angles.forEach((a, idx) => {
      const sg = new THREE.Group();
      const c = idx === 1 ? 0xfde047 : 0x93c5fd;
      addVoxBlock(sg, -0.5, -0.5, -0.5, 1.2, 1.2, 1.2, c, unit, true);
      sg.position.set(Math.sin(a) * 10 * unit, (17.5 + (idx === 1 ? 1.5 : 0)) * unit, Math.cos(a) * 5 * unit);
      sg.rotation.set(0.6, a, 0.6);
      g.add(sg);
    });
  }
  head.add(g);
};

/** 人类体素角色：根据 Face 切换眼型、贴体素表情细节并调整 3D 头部与手臂姿态 */
const applyHumanExpression = (rig: CharacterRig, face: Face, isTvHead: boolean, hugging: boolean, side: 'L' | 'R') => {
  const setEyes = (rig.head.userData as { setEyes?: (st: 'open' | 'half' | 'shut') => void }).setEyes;
  const setEyeState = (st: 'open' | 'half' | 'shut') => setEyes?.(st);

  // 基础站姿微调（避免僵直）
  if (!hugging) {
    rig.armL.rotation.x = -0.06;
    rig.armR.rotation.x = -0.06;
  }

  // 头部与身体姿态
  switch (face) {
    case 'smile':
      rig.head.rotation.set(-0.04, 0, 0.05);
      break;
    case 'grin':
      rig.head.rotation.set(-0.08, 0, 0.07);
      if (!hugging) { rig.armL.rotation.x = -0.35; rig.armR.rotation.x = -0.35; }
      break;
    case 'blush':
      rig.head.rotation.set(0.08, side === 'L' ? -0.1 : 0.1, -0.07);
      break;
    case 'surprised':
      rig.head.rotation.set(-0.14, 0, 0);
      if (!hugging) { rig.armL.rotation.set(-0.65, 0, -0.32); rig.armR.rotation.set(-0.65, 0, 0.32); }
      break;
    case 'pout':
      rig.head.rotation.set(0.04, side === 'L' ? -0.14 : 0.14, 0.06);
      break;
    case 'worried':
      rig.head.rotation.set(0.1, 0, -0.06);
      break;
    case 'sad':
      rig.head.rotation.set(0.16, 0, -0.04);
      break;
    case 'dizzy':
      rig.head.rotation.set(0.12, 0, 0.2);
      if (!hugging) { rig.armR.rotation.set(-0.85, 0, -0.2); }
      break;
    case 'closed':
      rig.head.rotation.set(0.06, 0, 0.03);
      break;
    case 'serious':
      rig.head.rotation.set(0.03, 0, 0);
      break;
    case 'tease':
      rig.head.rotation.set(-0.04, side === 'L' ? 0.08 : -0.08, -0.1);
      break;
    default:
      rig.head.rotation.set(0, 0, 0);
  }

  // 电视头只加头侧 3D 体素情绪符号（保留发光屏幕本身）
  if (isTvHead) {
    if (face === 'blush') addEmoteIcon(rig.head, 'heart', VX, side);
    else if (face === 'grin' || face === 'smile') addEmoteIcon(rig.head, 'sparkle', VX, side);
    else if (face === 'surprised') addEmoteIcon(rig.head, 'bang', VX, side);
    else if (face === 'pout') addEmoteIcon(rig.head, 'anger', VX, side);
    else if (face === 'worried' || face === 'sad') addEmoteIcon(rig.head, 'sweat', VX, side);
    else if (face === 'dizzy') addEmoteIcon(rig.head, 'dizzy', VX, side);
    return;
  }

  // 眼型切换 + 3D 体素脸部细节
  // 依据 voxel.ts：[x,x+1]×[y,y+1]×[z,z+1] —— 脸面 z=6 的前表面在 z=7.0，刘海 z=7 的前表面在 z=8.0，
  // 眼睛占 x∈[-6,-2] 与 [2,6]、y∈[4,8]
  const ZF = 7.04; // 贴脸前表面（绝不穿模或 Z 冲突）
  const ZB = 8.05; // 盖在刘海前表面（漫画眉）
  const addBlush = (wide = false) => {
    const c = wide ? 0xff8fab : 0xffb3c6;
    const w = wide ? 2.5 : 1.8;
    addVoxBlock(rig.head, -7.2, 2.6, ZF, w, 1.0, 0.35, c, VX, wide);
    addVoxBlock(rig.head, 4.7, 2.6, ZF, w, 1.0, 0.35, c, VX, wide);
  };
  const addBrows = (mode: 'angry' | 'worried' | 'flat') => {
    const c = 0x262838;
    if (mode === 'angry') {
      addVoxBlock(rig.head, -6.1, 8.6, ZB, 2.2, 0.7, 0.4, c, VX);
      addVoxBlock(rig.head, -4.3, 8.0, ZB, 1.9, 0.7, 0.4, c, VX);
      addVoxBlock(rig.head, 2.4, 8.0, ZB, 1.9, 0.7, 0.4, c, VX);
      addVoxBlock(rig.head, 3.9, 8.6, ZB, 2.2, 0.7, 0.4, c, VX);
    } else if (mode === 'worried') {
      addVoxBlock(rig.head, -6.1, 7.9, ZB, 1.9, 0.7, 0.4, c, VX);
      addVoxBlock(rig.head, -4.5, 8.6, ZB, 2.1, 0.7, 0.4, c, VX);
      addVoxBlock(rig.head, 2.4, 8.6, ZB, 2.1, 0.7, 0.4, c, VX);
      addVoxBlock(rig.head, 4.2, 7.9, ZB, 1.9, 0.7, 0.4, c, VX);
    } else {
      addVoxBlock(rig.head, -6.0, 8.3, ZB, 3.8, 0.7, 0.4, c, VX);
      addVoxBlock(rig.head, 2.2, 8.3, ZB, 3.8, 0.7, 0.4, c, VX);
    }
  };
  const addHappyArc = (x0: number) => {
    const c = 0x262838;
    // 用皮肤色贴片盖住原本眼睛区间 [x0, x0+4] × [4, 8]，再画上扬 ^ 笑眼体素
    addVoxBlock(rig.head, x0, 4.0, 7.02, 4.0, 4.0, 0.22, 0xffe4d4, VX);
    addVoxBlock(rig.head, x0 + 0.2, 5.0, 7.26, 1.0, 0.9, 0.35, c, VX);
    addVoxBlock(rig.head, x0 + 1.1, 5.9, 7.26, 1.8, 0.9, 0.35, c, VX);
    addVoxBlock(rig.head, x0 + 2.8, 5.0, 7.26, 1.0, 0.9, 0.35, c, VX);
  };

  switch (face) {
    case 'normal':
      setEyeState('open');
      break;
    case 'smile':
      setEyeState('open');
      addBlush(false);
      addEmoteIcon(rig.head, 'sparkle', VX, side);
      break;
    case 'grin':
      setEyeState('shut');
      addHappyArc(-6); addHappyArc(2);
      addBlush(false);
      addEmoteIcon(rig.head, 'sparkle', VX, side);
      break;
    case 'blush':
      setEyeState('open');
      addBlush(true);
      addEmoteIcon(rig.head, 'heart', VX, side);
      break;
    case 'surprised':
      setEyeState('open');
      addEmoteIcon(rig.head, 'bang', VX, side);
      break;
    case 'pout':
      setEyeState('half');
      addBrows('angry');
      addBlush(false);
      addEmoteIcon(rig.head, 'anger', VX, side);
      break;
    case 'worried':
      setEyeState('open');
      addBrows('worried');
      addEmoteIcon(rig.head, 'sweat', VX, side);
      break;
    case 'sad':
      setEyeState('half');
      addBrows('worried');
      // 眼角体素泪珠
      addVoxBlock(rig.head, -5.8, 3.2, 7.12, 1.1, 1.2, 0.4, 0x7dd3fc, VX, true);
      addVoxBlock(rig.head, 4.7, 3.2, 7.12, 1.1, 1.2, 0.4, 0x7dd3fc, VX, true);
      break;
    case 'dizzy':
      setEyeState('shut');
      for (const x0 of [-6, 2]) {
        addVoxBlock(rig.head, x0, 4.0, 7.02, 4.0, 4.0, 0.22, 0xffffff, VX);
        addVoxBlock(rig.head, x0 + 0.5, 4.6, 7.26, 3.0, 0.65, 0.35, 0x262838, VX);
        addVoxBlock(rig.head, x0 + 0.5, 6.7, 7.26, 3.0, 0.65, 0.35, 0x262838, VX);
        addVoxBlock(rig.head, x0 + 1.4, 5.5, 7.26, 1.2, 1.0, 0.35, 0x60a5fa, VX, true);
      }
      addEmoteIcon(rig.head, 'dizzy', VX, side);
      break;
    case 'closed':
      setEyeState('shut');
      break;
    case 'serious':
      setEyeState('half');
      addBrows('flat');
      break;
    case 'tease':
      // 不对称俏皮眨眼：仅画面右眼闭成笑眼，另一只保持睁眼！
      setEyeState('open');
      addHappyArc(2);
      addBlush(false);
      break;
  }
};

/** Kimo 熊 3D 体素立绘：大红围巾 + 仅右脸单颗浅蓝体素星星 + 表情差分 */
const applyKimoExpression = (mascot: ReturnType<typeof buildCheckpointPanda>, face: Face, side: 'L' | 'R') => {
  // 把围巾设为大红色（保持与角色设定一致）
  mascot.body.traverse(o => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const mat = m.material as THREE.MeshStandardMaterial;
    if (mat?.color && mat.color.getHex() === 0x91adc9) {
      mat.color.setHex(0xdc2626);
    }
  });

  // 仅右侧脸颊一颗浅蓝体素星星（画面右侧 = +x，盖在原右脸腮红 voxel [6..7, 3..4, 7..8] 前表面 z=8.04，左侧无星）
  const starPts: [number, number][] = [[5.5, 2.8], [4.6, 2.8], [6.4, 2.8], [5.5, 3.7], [5.5, 1.9]];
  for (const [x, y] of starPts) {
    addVoxBlock(mascot.head, x, y, 8.04, 0.9, 0.9, 0.4, x === 5.5 && y === 2.8 ? 0xcfe5ff : 0x8db8f5, MV, true);
  }

  // Kimo 熊表情覆盖（head 局部坐标：脸面 z=6 前表面在 z=7.0，眼圈 x∈[-6,-2] & [2,6]，眼睛 y∈[5,7]）
  const Z = 7.26;
  if (face === 'grin' || face === 'smile') {
    mascot.head.rotation.set(-0.08, 0, 0.08);
    mascot.armL.rotation.x = -0.5; mascot.armR.rotation.x = -0.5;
    for (const x0 of [-5.5, 2.5]) {
      addVoxBlock(mascot.head, x0, 4.8, 7.02, 3.0, 2.4, 0.22, 0x24252e, MV);
      addVoxBlock(mascot.head, x0 + 0.1, 5.3, Z, 0.85, 0.85, 0.35, 0xffffff, MV, true);
      addVoxBlock(mascot.head, x0 + 1.0, 6.1, Z, 1.0, 0.85, 0.35, 0xffffff, MV, true);
      addVoxBlock(mascot.head, x0 + 2.0, 5.3, Z, 0.85, 0.85, 0.35, 0xffffff, MV, true);
    }
    addEmoteIcon(mascot.head, 'sparkle', MV, side);
  } else if (face === 'closed') {
    mascot.head.rotation.set(0.06, 0, 0.04);
    for (const x0 of [-5.5, 2.5]) {
      addVoxBlock(mascot.head, x0, 4.8, 7.02, 3.0, 2.4, 0.22, 0x24252e, MV);
      addVoxBlock(mascot.head, x0 + 0.3, 5.5, Z, 2.4, 0.7, 0.35, 0xe2e8f0, MV, true);
    }
  } else if (face === 'sad' || face === 'worried') {
    mascot.head.rotation.set(0.14, 0, -0.07);
    addVoxBlock(mascot.head, -5.2, 3.6, Z, 1.0, 1.3, 0.4, 0x7dd3fc, MV, true);
    addVoxBlock(mascot.head, 4.1, 3.6, Z, 1.0, 1.3, 0.4, 0x7dd3fc, MV, true);
    addEmoteIcon(mascot.head, 'sweat', MV, side);
  } else {
    // normal：眼圈里加亮蓝色星眸点缀
    for (const x0 of [-5.0, 3.0]) {
      addVoxBlock(mascot.head, x0, 5.0, 7.04, 1.1, 1.6, 0.3, 0x3b82f6, MV, true);
      addVoxBlock(mascot.head, x0 - 0.1, 6.0, 7.32, 0.7, 0.7, 0.3, 0xffffff, MV, true);
    }
  }
};

/** 释放场景内临时生成的几何体与独立材质（不释放全局共享 charMat） */
const disposeTemp = (root: THREE.Object3D) => {
  root.traverse(o => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.geometry?.dispose();
  });
};

// ---------------- 公共 API 1：第二章 3D 体素对话立绘 ----------------
export const renderVoxelPortrait = (
  who: PortraitWho,
  face: Face,
  skin: SkinId,
  wire: boolean,
  side: 'L' | 'R',
): string | null => {
  const effSkin: SkinId = who === 'dousha' ? (skin === 'skinNovus' ? 'skin1' : skin) : 'skinNovus';
  // 剧情设定：线框层下只有室友姐还是彩色的！
  const applyWire = wire && who !== 'novus';
  const key = `${who}|${face}|${effSkin}|${applyWire ? 1 : 0}|${side}`;
  const hit = portraitCache.get(key);
  if (hit) return hit;

  const rd = getRenderer();
  if (!rd) return null;

  const W = 320, H = 320;
  rd.setSize(W, H, false);
  rd.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  // 明快柔和的 3 点体素棚拍光（呼应第二章晴空柔光质感）
  scene.add(new THREE.HemisphereLight(0xf6f9ff, 0xc7d2e8, 1.18));
  const keyLight = new THREE.DirectionalLight(0xfff5e4, 1.75);
  keyLight.position.set(side === 'L' ? 3.2 : -3.2, 4.6, 5.2);
  scene.add(keyLight);
  const rim = new THREE.DirectionalLight(applyWire ? 0x93c5fd : 0xd8e6ff, 0.85);
  rim.position.set(side === 'L' ? -4 : 4, 2.5, -4);
  scene.add(rim);

  const cam = new THREE.PerspectiveCamera(26, 1, 0.1, 20);
  let subject: THREE.Object3D;

  if (who === 'kimo') {
    const mascot = buildCheckpointPanda();
    applyKimoExpression(mascot, face, side);
    mascot.group.rotation.y = side === 'L' ? 0.24 : -0.24;
    subject = mascot.group;
    cam.position.set(side === 'L' ? 0.16 : -0.16, 0.62, 1.54);
    cam.lookAt(0, 0.56, 0);
  } else {
    const rig = buildCharacter(effSkin);
    const isTv = who === 'dousha' && effSkin === 'skin2';
    const hugging = who === 'dousha' && (effSkin === 'skin1' || effSkin === 'skin2');
    applyHumanExpression(rig, face, isTv, hugging, side);
    rig.group.rotation.y = side === 'L' ? 0.24 : -0.24;
    subject = rig.group;
    cam.position.set(side === 'L' ? 0.18 : -0.18, 0.86, 1.82);
    cam.lookAt(0, 0.78, 0);
  }

  scene.add(subject);
  if (applyWire) {
    const ws = new WireSkin(subject);
    ws.set(true);
  }

  rd.clear();
  rd.render(scene, cam);
  const url = rd.domElement.toDataURL('image/png');
  disposeTemp(scene);
  portraitCache.set(key, url);
  return url;
};

// ---------------- 公共 API 2：第二章 3D 体素对话背景（按关卡主题实时拍摄） ----------------
const CH2_SCENE_THEME: Record<string, { theme: 1 | 2 | 3 | 4 | 5; crack?: boolean }> = {
  c2_arrive: { theme: 1 },
  c2_firstpanda: { theme: 1 },
  c2_l1: { theme: 1 },
  c2_m_grow: { theme: 1 },
  c2_l2: { theme: 2 },
  c2_m_shift: { theme: 2 },
  c2_l3: { theme: 3 },
  c2_m_wire: { theme: 3 },
  c2_l4: { theme: 4, crack: true },
  c2_m_crack: { theme: 4, crack: true },
  c2_l5: { theme: 5, crack: true },
  c2_m_last: { theme: 5, crack: true },
};

const makeCrack = (scale = 1) => {
  const g = new THREE.Group();
  const s = new THREE.Shape();
  const len = 24 * scale, w = 2.2 * scale;
  s.moveTo(0, len / 2); s.lineTo(w / 2, len * 0.15); s.lineTo(w * 0.2, -len * 0.1);
  s.lineTo(w * 0.45, -len / 2); s.lineTo(-w * 0.1, -len * 0.05); s.lineTo(-w / 2, len * 0.2);
  g.add(new THREE.Mesh(
    new THREE.PlaneGeometry(8 * scale, 30 * scale),
    new THREE.MeshBasicMaterial({ color: 0xfff1c8, transparent: true, opacity: 0.26, depthWrite: false, fog: false, toneMapped: false }),
  ));
  const core = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, toneMapped: false }));
  core.position.z = 0.1;
  g.add(core);
  return g;
};

export const renderVoxelBackdrop = (sceneId: string | undefined, wire: boolean): string | null => {
  const cfg = (sceneId && CH2_SCENE_THEME[sceneId]) || { theme: 1 as const };
  const key = `bg|${cfg.theme}|${wire ? 1 : 0}|${cfg.crack ? 1 : 0}`;
  const hit = bgCache.get(key);
  if (hit) return hit;

  const rd = getRenderer();
  if (!rd) return null;

  const W = 960, H = 540;
  rd.setSize(W, H, false);
  rd.setClearColor(wire ? 0x0b0d16 : THEMES[cfg.theme].fog, 1);

  const th = THEMES[cfg.theme];
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(wire ? 0x0b0d16 : th.fog, 28, 130);

  const sky = buildSky(th);
  if (wire) sky.uniforms.wire.value = 1;
  scene.add(sky.mesh);

  scene.add(new THREE.HemisphereLight(th.hemiSky, th.hemiGround, 1.08));
  const sun = new THREE.DirectionalLight(th.sunColor, th.sunIntensity * 0.9);
  sun.position.set(14, 22, 12);
  scene.add(sun);

  const world = new THREE.Group();
  scene.add(world);
  const r = rand(cfg.theme * 137 + 19);

  // 远中景多座彩色体素浮空草岛 + 方块云，构图留白居中偏上，不抢左右立绘
  const isles: { at: [number, number, number]; sz: [number, number, number]; gi: number }[] = [
    { at: [-8.5, -1.6, -15], sz: [5.4, 1.4, 4.4], gi: 0 },
    { at: [8.8, -0.8, -17], sz: [5.2, 1.4, 4.2], gi: 1 },
    { at: [-1.8, 0.8, -26], sz: [6.0, 1.4, 4.6], gi: 2 },
    { at: [13.5, 3.2, -30], sz: [4.8, 1.2, 4.0], gi: 3 },
    { at: [-14.0, 2.8, -28], sz: [4.6, 1.2, 3.8], gi: 1 },
    { at: [3.2, -4.4, -12], sz: [4.0, 1.2, 3.6], gi: 0 },
  ];
  isles.forEach((it, idx) => {
    const g = voxIsland(it.sz[0], it.sz[1], it.sz[2], th.grass[it.gi % th.grass.length], th, 2000 + cfg.theme * 41 + idx * 13, true);
    g.position.set(...it.at);
    world.add(g);
  });

  const clouds: [number, number, number][] = [[-13, 6.5, -24], [12, 7.2, -28], [1.5, 9.0, -34], [-5, -5.5, -22]];
  clouds.forEach(c => {
    const m = voxCloud(r, th.cloud, 1.5);
    m.position.set(...c);
    world.add(m);
  });

  if (wire) {
    const ws = new WireSkin(world);
    ws.set(true);
    const grid = new THREE.GridHelper(120, 70, 0x3b4470, 0x1c2138);
    grid.position.y = -6;
    scene.add(grid);
  }

  if (cfg.crack && !wire) {
    const cr = makeCrack(0.85);
    cr.position.set(0, 11.5, -36);
    scene.add(cr);
  }

  const cam = new THREE.PerspectiveCamera(44, W / H, 0.1, 500);
  cam.position.set(0, 1.8, 4.5);
  cam.lookAt(0, 1.2, -20);

  rd.clear();
  rd.render(scene, cam);
  const url = rd.domElement.toDataURL('image/jpeg', 0.9);
  disposeTemp(scene);
  bgCache.set(key, url);
  return url;
};
