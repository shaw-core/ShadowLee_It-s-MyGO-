// ============================================================
// 二楼：豆沙的卧室（精装升级版）
//
// 修复 v0.33.1 遗留缺陷并接入定制高清贴图与立体道具：
//  1. 北墙门洞补齐三边木门框 + 门后暗色走廊背板 + 雕花门板与执手（彻底消灭门缝漏蓝色天空）；
//  2. 书桌椅改复用 props.ts 的精致粉色熊猫电竞椅（makeGamingChair），告别简陋方块椅；
//  3. 接入定制高清贴图：OBS 直播桌面显示器、3 幅二次元挂画（Kimo熊/晚霞街景/星空天台）、
//     樱粉针织波浪边圆地毯、蓝白格棉被（缺失时自动回退程序化绘制）；
//  4. 立体凹槽书架（真正 4 层书格 + 30 册高低错落的立体圆角书脊，告别 2D 平面贴纸）；
//  5. 修正床头毛绒熊猫按 Box3 min.y 稳坐床面不穿模，并在窗台摆上工作区现成的企鹅玩偶（plush-penguin-toy）。
// 坐标：房间局部坐标（root 挂在 UP_ORIGIN），地面 y = 0，层高 2.5，x ∈ [-2.4, 2.4]，z ∈ [-8.6, -3.8]。
// ============================================================
import * as THREE from 'three';
import { buildLoftSun } from './loftSun';
import { windowRain } from './roomLife';
import { surface } from './surface';
import { bookCovers, contactShade, details, type Detail } from './roomDetails';
import { groundShadows } from './outdoor/kit';
import type { SkyMode } from './outdoor/state';
import { toon, rgeo, canvasTex, woodFloor, loadProp, loadSkyTex, loadInterludeTex, makeGamingChair } from './props';

const W = { x0: -2.4, x1: 2.4, z0: -8.6, z1: -3.8, h: 2.5 };
const T = 0.12;   // 墙厚

const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, cast = true) => {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; o.userData.keepMat = true; return o;
};
const rbox = (w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0, r?: number) => mesh(rgeo(w, h, d, r), m, x, y, z);
const fbox = (w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z);

// ---------------- 兜底贴图（高精贴图加载前瞬时显示，零黑帧） ----------------
const wallTex = () => canvasTex(512, 512, c => {
  c.fillStyle = '#f4e8dc'; c.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 64) { c.fillStyle = 'rgba(232,196,190,0.28)'; c.fillRect(x, 0, 22, 512); }
  c.fillStyle = 'rgba(190,150,140,0.22)';
  for (let y = 32; y < 512; y += 128) for (let x = 43; x < 512; x += 128) {
    const ox = Math.floor(y / 128) % 2 ? 64 : 0;
    c.beginPath(); c.arc(x + ox, y, 7, 0, 7); c.fill();
    for (const [dx, dy] of [[-8, -9], [0, -12], [8, -9]]) { c.beginPath(); c.arc(x + ox + dx, y + dy, 3, 0, 7); c.fill(); }
  }
}, [4, 2]);
const rugFallback = () => canvasTex(512, 512, c => {
  const g = c.createRadialGradient(256, 256, 20, 256, 256, 256);
  g.addColorStop(0, '#f7d9e3'); g.addColorStop(0.55, '#efc0d0'); g.addColorStop(0.56, '#fff6f0'); g.addColorStop(0.62, '#fff6f0'); g.addColorStop(0.63, '#e9b2c6'); g.addColorStop(1, '#e3a6bd');
  c.fillStyle = g; c.fillRect(0, 0, 512, 512);
});
const duvetFallback = () => canvasTex(512, 512, c => {
  c.fillStyle = '#dbe7f7'; c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 512; i += 64) { c.fillStyle = 'rgba(70,110,190,0.16)'; c.fillRect(i, 0, 18, 512); c.fillRect(0, i, 512, 18); }
  c.fillStyle = 'rgba(255,255,255,0.35)'; for (let i = 0; i < 512; i += 64) c.fillRect(i + 30, 0, 3, 512);
}, [2, 2]);
const monitorFallback = () => canvasTex(256, 144, c => {
  const g = c.createLinearGradient(0, 0, 256, 144); g.addColorStop(0, '#7eb4f6'); g.addColorStop(1, '#f4b8d6');
  c.fillStyle = g; c.fillRect(0, 0, 256, 144);
  c.fillStyle = '#1c2238'; c.fillRect(36, 14, 184, 112);
  c.fillStyle = '#dcebff'; c.fillRect(44, 24, 120, 74);
});
const artFallback = (kind: 'panda' | 'star' | 'dusk') => canvasTex(256, 320, c => {
  c.fillStyle = '#fffaf2'; c.fillRect(0, 0, 256, 320);
  const bg = kind === 'dusk' ? '#f2a7a0' : kind === 'panda' ? '#dceaff' : '#2d3a6e';
  c.fillStyle = bg; c.fillRect(16, 16, 224, 288);
});

// 窗外保留大块晚霞，底部两排屋檐与玻璃隔开，走近窗台时能看出视差。
function windowView() {
  return canvasTex(1024, 256, c => {
    for (let i = 0; i < 18; i++) {
      const x = i * 58, y = 34 + 29 * Math.sin(2.18 * i);
      c.fillStyle = i % 2 ? '#c89096' : '#d09c96';
      c.fillRect(x, y, 58, 256 - y); c.fillRect(x + 4, y - 6, 16, 8);
      c.fillStyle = '#ffdaab';
      for (let j = 0; j < 4; j++) c.fillRect(x + 4 + 13 * j, y + 7, 8, 9);
    }
    for (let i = 0; i < 12; i++) {
      const x = i * 89, y = 80 + 22 * Math.sin(i * 2.7);
      c.fillStyle = i % 2 ? '#927b8d' : '#a67e84';
      c.fillRect(x, y, 85, 256 - y);
      c.fillStyle = '#6b6179';
      c.beginPath(); c.moveTo(x - 5, y); c.lineTo(x + 20, y - 20);
      c.lineTo(x + 65, y - 20); c.lineTo(x + 91, y); c.fill();
      c.fillRect(x, y, 85, 5);
      for (let j = 0; j < 3; j++) {
        c.fillStyle = (i + j) % 3 ? '#74637d' : '#ffdd96';
        c.fillRect(x + 8 + j * 26, y + 13, 18, 17);
      }
    }
  });
}

export interface Bedroom { root: THREE.Group; setLight(mode: SkyMode): void }

/** 搭卧室（含灯）。灯也挂在 root 下，切走时跟着房间一起移出场景 */
export async function buildBedroom(): Promise<Bedroom> {
  const root = new THREE.Group(); root.name = 'bedroom';
  const add = <O extends THREE.Object3D>(o: O) => { root.add(o); return o; };
  const cx = (W.x0 + W.x1) / 2, cz = (W.z0 + W.z1) / 2, sx = W.x1 - W.x0, sz = W.z1 - W.z0;

  // ---- 地板 / 天花板 / 墙 ----
  const floorTex = woodFloor([2.2, 2.2], [6, 0, -6]);
  const floor = toon(0xffffff, floorTex);
  add(fbox(sx, 0.06, sz, floor, cx, -0.03, cz)).castShadow = false;
  add(fbox(sx, 0.06, sz, toon(0xfbf6ef), cx, W.h + 0.03, cz));
  const wallM = toon(0xffffff, wallTex());
  wallM.shadowSide = THREE.FrontSide;  // 用墙体外侧挡光，避免绕过窗洞照亮内墙。
  const skirting = toon(0xcfb89c);
  const woodL = surface('wood', 0xe6c7a1), woodD = surface('wood', 0xad805f), woodFrame = surface('wood', 0xb0825a);
  const small: Detail[] = [];

  // 北墙（门洞 x 0.3 ± 0.45，高 2.1）
  const doorX = 0.3, doorW = 0.9, doorH = 2.1;
  add(fbox(doorX - doorW / 2 - W.x0, W.h, T, wallM, (W.x0 + doorX - doorW / 2) / 2, W.h / 2, W.z0 - T / 2));
  add(fbox(W.x1 - (doorX + doorW / 2), W.h, T, wallM, (W.x1 + doorX + doorW / 2) / 2, W.h / 2, W.z0 - T / 2));
  add(fbox(doorW, W.h - doorH, T, wallM, doorX, (W.h + doorH) / 2, W.z0 - T / 2));

  // 完整三边木门框 + 门后暗色遮光背板（彻底堵死门缝透蓝天穿帮）
  const trimT = 0.06, trimD = T + 0.04;
  add(fbox(trimT, doorH + 0.04, trimD, woodFrame, doorX - doorW / 2 + 0.01, (doorH + 0.04) / 2, W.z0 - T / 2 + 0.01));
  add(fbox(trimT, doorH + 0.04, trimD, woodFrame, doorX + doorW / 2 - 0.01, (doorH + 0.04) / 2, W.z0 - T / 2 + 0.01));
  add(fbox(doorW + 0.1, trimT, trimD, woodFrame, doorX, doorH + 0.01, W.z0 - T / 2 + 0.01));
  // 门外暗走廊背板：从门缝任何角度都绝对透不出天空底色
  const backBlock = add(fbox(doorW + 0.36, doorH + 0.3, 0.04, toon(0x4a3d38), doorX, (doorH + 0.2) / 2, W.z0 - T - 0.03));
  backBlock.castShadow = false;
  // 实木门板 + 凹凸双饰框 + 金属执手
  const door = add(rbox(doorW - 0.02, doorH - 0.01, 0.055, surface('wood', 0xc4976d), doorX, (doorH - 0.01) / 2, W.z0 - 0.015, 0.008));
  door.userData.door = true;
  add(rbox(doorW - 0.24, 0.86, 0.018, surface('wood', 0xb5865d), doorX, 1.48, W.z0 + 0.016, 0.006)).castShadow = false;
  add(rbox(doorW - 0.24, 0.64, 0.018, surface('wood', 0xb5865d), doorX, 0.56, W.z0 + 0.016, 0.006)).castShadow = false;
  // 门把手底座 + 水平执手
  const brass = surface('metal', 0xe6cf98);
  add(mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.02, 16), brass, doorX - doorW / 2 + 0.13, 1.0, W.z0 + 0.025)).rotation.x = Math.PI / 2;
  add(rbox(0.11, 0.022, 0.022, brass, doorX - doorW / 2 + 0.17, 1.0, W.z0 + 0.055, 0.006));

  // 东 / 西墙
  add(fbox(T, W.h, sz, wallM, W.x1 + T / 2, W.h / 2, cz));
  add(fbox(T, W.h, sz, wallM, W.x0 - T / 2, W.h / 2, cz));
  // 南墙：中间一扇大窗（x -1.3 ~ 0.5，y 0.55 ~ 2.15）
  const wx0 = -1.3, wx1 = 0.5, wy0 = 0.55, wy1 = 2.15;
  add(fbox(wx0 - W.x0, W.h, T, wallM, (W.x0 + wx0) / 2, W.h / 2, W.z1 + T / 2));
  add(fbox(W.x1 - wx1, W.h, T, wallM, (W.x1 + wx1) / 2, W.h / 2, W.z1 + T / 2));
  add(fbox(wx1 - wx0, wy0, T, wallM, (wx0 + wx1) / 2, wy0 / 2, W.z1 + T / 2));
  add(fbox(wx1 - wx0, W.h - wy1, T, wallM, (wx0 + wx1) / 2, (W.h + wy1) / 2, W.z1 + T / 2));
  // 踢脚线（避开门洞）
  for (const [w, x, z, rotY] of [
    [doorX - doorW / 2 - W.x0, (W.x0 + doorX - doorW / 2) / 2, W.z0 + 0.01, 0],
    [W.x1 - (doorX + doorW / 2), (W.x1 + doorX + doorW / 2) / 2, W.z0 + 0.01, 0],
    [sx, cx, W.z1 - 0.01, 0],
    [sz, W.x0 + 0.01, cz, Math.PI / 2],
    [sz, W.x1 - 0.01, cz, Math.PI / 2],
  ] as const) {
    const s = add(fbox(w, 0.08, 0.02, skirting, x, 0.04, z)); s.rotation.y = rotY; s.castShadow = false;
  }

  // 窗景随挂历改变，不遮挡窗外投进来的光。
  const skyMat = new THREE.MeshBasicMaterial({ toneMapped: false, fog: false });
  const overcast = { value: false };
  skyMat.onBeforeCompile = shader => {
    shader.uniforms.overcast = overcast;
    shader.fragmentShader = 'uniform bool overcast;\n' + shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      if (overcast) {
        float cloud = dot(diffuseColor.rgb, vec3(.2126, .7152, .0722));
        diffuseColor.rgb = vec3(.06, .096, .17) + cloud * vec3(.62, .95, 1.25);
      }
    `);
  };
  skyMat.map = loadSkyTex(t => { t.repeat.set(1.04, 1.36); t.offset.set(-0.025, -0.21); skyMat.map = t; skyMat.needsUpdate = true; });
  const skyQ = add(mesh(new THREE.PlaneGeometry(12, 7.2), skyMat, (wx0 + wx1) / 2, (wy0 + wy1) / 2, W.z1 + 3.24, false));
  skyQ.rotation.y = Math.PI; skyQ.receiveShadow = false; skyQ.userData.noCollide = true; skyQ.userData.sky = true;
  const roofMat = new THREE.MeshBasicMaterial({ map: windowView(), alphaTest: 0.5, toneMapped: false });
  const roofs = add(mesh(new THREE.PlaneGeometry(8, 2), roofMat, (wx0 + wx1) / 2, 0, W.z1 + 2.9, false));
  roofs.rotation.y = Math.PI; roofs.userData.noCollide = true;
  const frameM = toon(0xf6efe4);
  add(fbox(wx1 - wx0 + 0.1, 0.07, 0.16, frameM, (wx0 + wx1) / 2, wy0, W.z1));
  add(fbox(wx1 - wx0 + 0.1, 0.07, 0.16, frameM, (wx0 + wx1) / 2, wy1, W.z1));
  for (const x of [wx0, (wx0 + wx1) / 2, wx1]) add(fbox(0.06, wy1 - wy0, 0.12, frameM, x, (wy0 + wy1) / 2, W.z1));
  add(fbox(wx1 - wx0 + 0.3, 0.04, 0.26, frameM, (wx0 + wx1) / 2, wy0 - 0.02, W.z1 - 0.11));   // 窗台
  const glass = surface('glass', 0xfff0e0, null, 0.15);
  windowRain(glass, overcast);
  add(mesh(new THREE.PlaneGeometry(wx1 - wx0, wy1 - wy0), glass, (wx0 + wx1) / 2, (wy0 + wy1) / 2, W.z1 + 0.02, false)).rotation.y = Math.PI;
  // 两侧布帘在腰带处收拢，褶子的颜色和深度同向变化。不给房间增加遮光投影。
  const cloth = surface('fabric', 0xc3d7ed);
  cloth.vertexColors = true; cloth.side = THREE.DoubleSide;
  for (const side of [-1, 1]) {
    const x = side < 0 ? wx0 - 0.14 : wx1 + 0.14;
    const g = new THREE.PlaneGeometry(1, 1, 40, 16), p = g.attributes.position;
    const colors = [];
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i), t = p.getY(i) + 0.5;
      const pinch = Math.exp(-Math.pow((t - 0.38) * 6, 2));
      const fold = Math.cos((u + 0.5) * Math.PI * 10);
      p.setXYZ(i, x + side * 0.085 * pinch + u * (0.58 - 0.33 * pinch),
        0.19 + t * 2.21 + fold * (1 - t) * 0.018, W.z1 - 0.16 - fold * (0.031 - pinch * 0.012));
      const k = 0.8 + 0.17 * fold;
      colors.push(k, k, k);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); g.computeVertexNormals();
    const curtain = add(mesh(g, cloth, 0, 0, 0, false));
    curtain.name = 'curtain'; curtain.userData.noCollide = true;
    const tie = add(rbox(0.27, 0.06, 0.062, brass, x + side * 0.085, 1.03, W.z1 - 0.16, 0.02));
    tie.userData.noCollide = true; tie.castShadow = false;
  }
  add(mesh(new THREE.CylinderGeometry(0.015, 0.015, wx1 - wx0 + 0.9, 8), toon(0xc9a77a), (wx0 + wx1) / 2, wy1 + 0.25, W.z1 - 0.16)).rotation.z = Math.PI / 2;

  // 窗框内侧压条、底部滑轨和搭扣。
  for (const x of [wx0 + 0.043, wx1 - 0.043, (wx1 + wx0) / 2 - 0.043, (wx1 + wx0) / 2 + 0.043]) {
    small.push([x, (wy0 + wy1) / 2, W.z1 - 0.005, 0.025, wy1 - wy0, 0.033, 0xb5adac]);
  }
  small.push([(wx1 + wx0) / 2, wy0 + 0.04, W.z1 - 0.061, wx1 - wx0, 0.013, 0.032, 0xbfb4a8],
    [(wx1 + wx0) / 2, 1.22, W.z1 - 0.071, 0.051, 0.09, 0.024, 0x94735c],
    [(wx1 + wx0) / 2 + 0.039, 1.22, W.z1 - 0.092, 0.10, 0.019, 0.026, 0xddbe8c]);

  // ---- 双人床（靠东墙，床头朝东）----
  const bx0 = 0.55, bx1 = W.x1 - 0.02, bz0 = -5.95, bz1 = -4.45, bcx = (bx0 + bx1) / 2, bcz = (bz0 + bz1) / 2, bw = bx1 - bx0, bd = bz1 - bz0;
  add(rbox(bw, 0.26, bd, woodL, bcx, 0.17, bcz, 0.03));
  for (const [x, z] of [[bx0 + 0.06, bz0 + 0.06], [bx0 + 0.06, bz1 - 0.06], [bx1 - 0.06, bz0 + 0.06], [bx1 - 0.06, bz1 - 0.06]]) add(rbox(0.07, 0.06, 0.07, woodD, x, 0.03, z));
  add(rbox(0.08, 1.0, bd + 0.04, woodL, bx1 - 0.04, 0.5, bcz, 0.03));                       // 床头板
  add(rbox(0.06, 0.22, bd - 0.12, surface('fabric', 0xf5dcd0), bx1 - 0.08, 0.82, bcz, 0.04));            // 床头软包
  add(rbox(bw - 0.12, 0.2, bd - 0.06, surface('fabric', 0xfbf8f3), bcx - 0.02, 0.4, bcz, 0.06));         // 床垫（顶面 y = 0.50）
  // 被子：接入高精蓝白格棉被贴图
  const duvetMat = surface('fabric', 0xffffff, duvetFallback());
  duvetMat.map = loadInterludeTex('bedroom_duvet', duvetMat.map!, { repeat: [1.5, 1.5], onReady: t => { duvetMat.map = t; duvetMat.needsUpdate = true; } });
  const duvet = add(rbox(bw * 0.68, 0.12, bd + 0.06, duvetMat, bx0 + bw * 0.34 - 0.03, 0.5, bcz, 0.06));
  duvet.rotation.z = 0.02;
  // 折在床边的一层棉被和床尾叠衣共用蓝白色调，边缘自然垂落。
  const hem = new THREE.PlaneGeometry(1, 1, 42, 8);
  const folds = [];
  const hp = hem.attributes.position;
  for (let i = 0; i < hp.count; i++) {
    const u = hp.getX(i), t = hp.getY(i) + 0.5;
    const ripple = 0.012 * Math.sin(28 * u) + 0.014 * Math.sin(9 * u);
    hp.setXYZ(i, duvet.position.x - u * 1.21,
      0.5 - 0.023 * u - (0.20 + ripple) * (1 - t), bz0 - 0.031 + (ripple * 1.24 - 0.028) * (1 - t));
    const k = 0.87 + 0.13 * t - ripple * (1 - t) * 5 - (t === 0.125 ? 0.1 : 0);
    folds.push(k, k, k + 0.035 * (1 - t));
  }
  hem.setAttribute('color', new THREE.Float32BufferAttribute(folds, 3)); hem.computeVertexNormals();
  const dpos = duvet.geometry.attributes.position;
  const tone = new THREE.BufferAttribute(new Float32Array(dpos.count * 3), 3);
  for (let i = 0; i < dpos.count; i++) {
    const k = 0.93 + dpos.getY(i) * 1.16;
    tone.setXYZ(i, k, k, k);
  }
  duvet.geometry.setAttribute('color', tone);
  duvetMat.vertexColors = true;
  add(mesh(hem, duvetMat)).userData.noCollide = true;
  add(rbox(0.32, 0.1, bd + 0.07, surface('fabric', 0xfbf8f3), bx0 + bw * 0.68 - 0.04, 0.52, bcz, 0.05));
  // 枕头 ×2 + 淡粉色小抱枕
  for (const z of [bcz - 0.36, bcz + 0.36]) { const p = add(rbox(0.36, 0.13, 0.58, surface('fabric', 0xfff8f1), bx1 - 0.3, 0.57, z, 0.06)); p.rotation.z = 0.24; }
  const cushion = add(rbox(0.16, 0.26, 0.32, surface('fabric', 0xf6bfd2), bx1 - 0.50, 0.61, bcz - 0.34, 0.06)); cushion.rotation.z = 0.32;
  // 床头柜放在床北侧的过道边，南侧窗台与床之间容不下角色的碰撞胶囊。
  const sideZ = bz0 - 0.3;
  // 床板包边和床头柜对缝与原有小件同一批次。
  for (const z of [bz0, bz1]) {
    small.push([bcx, .243, z, bw - .035, .027, .015, 0xa77045],
      [bcx, .069, z, bw - .039, .028, .013, 0x9b6745]);
  }
  for (const y of [.155, .371]) {
    small.push([bx1 - .451, y, sideZ, .012, .201, .364, 0xca9263],
      [bx1 - .466, y + .019, sideZ, .023, .026, .131, 0x9e633e],
      [bx1 - .479, y + .026, sideZ, .006, .01, .116, 0xe9bd74]);
  }
  add(rbox(0.42, 0.5, 0.4, woodL, bx1 - 0.24, 0.25, sideZ, 0.02));
  add(fbox(0.3, 0.01, 0.02, woodD, bx1 - 0.24, 0.32, sideZ - 0.205)).castShadow = false;
  add(mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.22, 16), toon(0xf2e0c8), bx1 - 0.26, 0.61, sideZ));
  const shade = add(mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.16, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xf4d4a2, side: THREE.DoubleSide }), bx1 - 0.26, 0.8, sideZ, false));
  shade.name = 'bedside-shade'; shade.userData.noCollide = true;
  // 床头柜上的随身听（按 E 打开随身听）：小机身 + 圆形转盘窗 + 缠着线的耳机
  {
    const wk = new THREE.Group(); wk.position.set(bx1 - 0.36, 0.505, sideZ - 0.12); wk.rotation.y = -0.4; root.add(wk);
    const body = mesh(rgeo(0.11, 0.03, 0.08, 0.01), toon(0x3a78d6), 0, 0.015, 0, false); body.userData.noCollide = true; wk.add(body);
    const win = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.004, 16), toon(0xdfe8f6), -0.02, 0.031, 0, false); win.userData.noCollide = true; wk.add(win);
    for (const x of [0.02, 0.036]) { const b = mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.006, 8), toon(0xffffff), x, 0.032, 0.02, false); b.userData.noCollide = true; wk.add(b); }
    const band = mesh(new THREE.TorusGeometry(0.05, 0.006, 6, 20, Math.PI), toon(0xf4f1ea), 0.08, 0.012, -0.02, false); band.rotation.x = -Math.PI / 2; band.userData.noCollide = true; wk.add(band);
    for (const x of [0.03, 0.13]) { const cup = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.014, 12), toon(0xf4f1ea), x, 0.008, -0.02, false); cup.userData.noCollide = true; wk.add(cup); }
  }
  // 床尾软包矮凳 + 叠好的宝蓝外套与白围巾（不再是硬邦邦的棕色大方块）
  const benchX = bx0 - 0.23;
  add(rbox(0.34, 0.10, bd - 0.32, surface('fabric', 0xf6eadc), benchX, 0.33, bcz, 0.04));
  add(rbox(0.30, 0.06, bd - 0.38, woodL, benchX, 0.25, bcz, 0.02));
  for (const sx2 of [-0.11, 0.11]) for (const sz2 of [-(bd - 0.46) / 2, (bd - 0.46) / 2]) {
    add(mesh(new THREE.CylinderGeometry(0.02, 0.016, 0.23, 10), woodD, benchX + sx2, 0.115, bcz + sz2));
  }
  add(rbox(0.28, 0.06, 0.32, toon(0x3f6fd0), benchX, 0.41, bcz - 0.18, 0.03));
  add(rbox(0.24, 0.045, 0.28, toon(0xf8f4ee), benchX, 0.46, bcz - 0.18, 0.025));

  // ---- 书桌（靠西墙）+ 精致粉色熊猫电竞椅 ----
  const dx = W.x0 + 0.33, dz = -6.1;
  // 桌面包边，抽屉上下分开，靠床一面避开扶手。
  small.push([dx + 0.307, 0.733, dz, 0.009, 0.012, 1.31, 0xba8f6d]);
  for (const y of [0.429, 0.601]) {
    small.push([dx + 0.252, y, dz + 0.4, 0.021, 0.163, 0.383, 0xd5ac86],
      [dx + 0.269, y, dz + 0.4, 0.019, 0.022, 0.086, 0x876759]);
  }
  add(rbox(0.62, 0.04, 1.34, woodL, dx, 0.74, dz, 0.015));
  for (const z of [dz - 0.62, dz + 0.62]) add(rbox(0.56, 0.72, 0.04, woodL, dx, 0.36, z, 0.01));
  add(rbox(0.5, 0.36, 0.4, woodD, dx, 0.52, dz + 0.4, 0.015));
  // 显示器 + 真实豆沙 OBS 直播桌面高精贴图
  add(rbox(0.045, 0.37, 0.64, toon(0x2a2a33), W.x0 + 0.12, 1.08, dz - 0.1, 0.015));
  const scrMat = new THREE.MeshBasicMaterial({ map: monitorFallback(), toneMapped: false });
  scrMat.map = loadInterludeTex('bedroom_monitor_screen', scrMat.map!, { clamp: true, onReady: t => { scrMat.map = t; scrMat.needsUpdate = true; } });
  const scr = add(mesh(new THREE.PlaneGeometry(0.58, 0.325), scrMat, W.x0 + 0.145, 1.08, dz - 0.1, false));
  scr.rotation.y = Math.PI / 2; scr.receiveShadow = false; scr.userData.noCollide = true;
  add(rbox(0.12, 0.18, 0.06, toon(0x2a2a33), W.x0 + 0.13, 0.84, dz - 0.1));
  add(rbox(0.16, 0.012, 0.42, toon(0xf4f4f6), dx + 0.08, 0.77, dz - 0.1, 0.004));            // 键盘
  add(rbox(0.10, 0.016, 0.07, toon(0xf59ab4), dx + 0.08, 0.77, dz + 0.22, 0.008));           // 粉色鼠标
  // 低矮键帽和贴在显示器右下方的蓝星便签。
  small.push([dx + 0.076, 0.762, dz, 0.245, 0.003, 0.71, 0x809ab7]);
  for (let r = 0; r < 5; r++) for (let col = 0; col < 14; col++) {
    if (r === 4 && col > 3 && col < 10) continue;
    const wide = r === 4 && col === 3;
    small.push([dx + 0.023 + r * 0.028, 0.78, dz + 0.088 - (wide ? 6 : col) * 0.029,
      0.024, 0.007, wide ? 0.198 : 0.025, col === 13 || col === 0 ? 0xd499a8 : 0xd4ddf0]);
  }
  const note = canvasTex(96, 96, c => {
    c.fillStyle = '#fff3b4'; c.fillRect(0, 0, 96, 96);
    c.fillStyle = '#355fa9'; c.beginPath();
    for (const [x, y] of [[41, 12], [56, 40], [86, 38], [64, 58], [76, 82], [47, 71], [21, 85], [29, 58], [7, 40], [36, 38]]) c.lineTo(x, y);
    c.fill();
  });
  const memo = add(mesh(new THREE.PlaneGeometry(0.087, 0.087), toon(0xffffff, note), W.x0 + 0.151, 0.916, dz - 0.355, false));
  memo.rotation.set(0, Math.PI / 2, -0.14); memo.userData.noCollide = true;
  // 复用 props.ts 精致版粉色熊猫电竞椅（rotation.y = +π/2 让靠背朝东、面向西墙书桌）
  const chair = makeGamingChair();
  chair.position.set(dx + 0.58, 0, dz - 0.06);
  chair.rotation.y = Math.PI / 2;
  chair.traverse(c => { c.userData.keepMat = true; });
  add(chair);

  // ---- 衣柜（西北角）----
  add(rbox(0.6, 2.1, 1.1, toon(0xf3e9db), W.x0 + 0.31, 1.05, W.z0 + 0.6, 0.02));
  add(fbox(0.012, 2.02, 0.012, woodD, W.x0 + 0.615, 1.05, W.z0 + 0.6)).castShadow = false;
  for (const z of [W.z0 + 0.53, W.z0 + 0.67]) add(rbox(0.03, 0.24, 0.025, toon(0xc9a77a), W.x0 + 0.62, 1.1, z));

  // ---- 立体凹槽漫画书架（门右边，靠北墙；真正 4 层书格 + 立体彩色书脊）----
  const shx = 1.68, shW = 1.02, shH = 1.68, shD = 0.32, shZ = W.z0 + shD / 2 + 0.01;
  // 背板 + 左右侧板 + 顶底板 + 3 块内层隔板
  add(fbox(shW, shH, 0.03, woodD, shx, shH / 2, W.z0 + 0.025));
  for (const s of [-1, 1]) add(rbox(0.035, shH, shD, woodD, shx + s * (shW / 2 - 0.018), shH / 2, shZ, 0.008));
  for (const y of [0.03, 0.44, 0.85, 1.26, shH - 0.02]) add(rbox(shW, 0.03, shD, woodD, shx, y, shZ, 0.008));
  // 漫画按套排，书脊和烫印合为一批。上层给合照留空。
  for (let row = 0; row < 4; row++) {
    const base = 0.045 + 0.41 * row;
    for (let i = 0; i < (row === 3 ? 7 : 17); i++) {
      const series = Math.floor(i / 4) + row * 2;
      const x = shx - 0.42 + i * 0.052, h = 0.25 + (series % 3) * 0.018;
      small.push([x, base + h / 2, shZ, 0.048, h, 0.225, bookCovers[series % bookCovers.length]],
        [x, base + 0.05, shZ + 0.114, 0.044, 0.022, 0.004, 0xf5dcac],
        [x, base + h - 0.054, shZ + 0.114, 0.021, 0.048, 0.004, 0xfff6e6]);
    }
  }
  details(root, small).castShadow = false;

  // ---- 樱粉波浪边针织圆地毯（接入高精透明地毯贴图）----
  const rugMat = surface('fabric', 0xffffff, rugFallback());
  rugMat.transparent = true; rugMat.alphaTest = 0.15;
  rugMat.map = loadInterludeTex('bedroom_rug', rugMat.map!, { ext: 'png', clamp: true, onReady: t => { rugMat.map = t; rugMat.needsUpdate = true; } });
  const rug = add(mesh(new THREE.PlaneGeometry(2.05, 2.05), rugMat, -0.35, 0.008, -5.9, false));
  rug.rotation.x = -Math.PI / 2; rug.userData.noCollide = true;

  // ---- 墙上的 3 幅定制高清二次元挂画 + 串灯 ----
  const frameD = toon(0x6b4a33);
  const artSpecs: readonly ['panda' | 'star' | 'dusk', string, number, number, number, number][] = [
    ['panda', 'bedroom_art_panda', W.x1 - 0.005, 1.65, bcz, -Math.PI / 2],
    ['star', 'bedroom_art_star', W.x0 + 0.005, 1.55, dz + 0.88, Math.PI / 2],
    ['dusk', 'bedroom_art_dusk', 1.02, 1.72, W.z0 + 0.005, 0],
  ];
  for (const [kind, texName, x, y, z, ry] of artSpecs) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry;
    const f = mesh(rgeo(0.50, 0.62, 0.03, 0.008), frameD, 0, 0, 0.015, false); g.add(f);
    const pm = toon(0xffffff, artFallback(kind));
    pm.map = loadInterludeTex(texName, pm.map!, { clamp: true, onReady: t => { pm.map = t; pm.needsUpdate = true; } });
    const pic = mesh(new THREE.PlaneGeometry(0.44, 0.55), pm, 0, 0, 0.032, false); pic.userData.noCollide = true; g.add(pic);
    add(g);
  }
  // 串灯：沿南墙和东墙上沿的一串小暖灯泡（自发光，辉光会点亮）
  const bulbM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.1, 0.58), toneMapped: false });
  const wireM = toon(0x6b5a4a);
  const bulbs: THREE.Vector3[] = [];
  const strand = (a: THREE.Vector3, b: THREE.Vector3, n: number, sag: number) => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= n; i++) { const t = i / n; const p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * sag; pts.push(p); }
    const curve = new THREE.CatmullRomCurve3(pts);
    const w = mesh(new THREE.TubeGeometry(curve, n * 4, 0.004, 4), wireM, 0, 0, 0, false); w.userData.noCollide = true; add(w);
    bulbs.push(...pts.slice(1, -1));
  };
  strand(new THREE.Vector3(W.x0 + 0.05, 2.38, W.z1 - 0.05), new THREE.Vector3(W.x1 - 0.05, 2.38, W.z1 - 0.05), 16, 0.12);
  strand(new THREE.Vector3(W.x1 - 0.05, 2.38, W.z1 - 0.05), new THREE.Vector3(W.x1 - 0.05, 2.38, W.z0 + 0.05), 14, 0.1);
  const strandBulbs = add(new THREE.InstancedMesh(new THREE.SphereGeometry(0.022, 8, 6), bulbM, bulbs.length));
  strandBulbs.userData.keepMat = strandBulbs.userData.noCollide = true;
  bulbs.forEach((p, i) => strandBulbs.setMatrixAt(i, new THREE.Matrix4().makeTranslation(p.x, p.y - 0.023, p.z)));
  // 吸顶灯（圆盘）
  const ceil = add(mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.06, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.12, 1.02, 0.90), toneMapped: false }), cx, W.h - 0.03, cz, false));
  ceil.userData.noCollide = true;

  // ---- 外部真实 3D 道具（严格按 Box3 min.y 贴底摆放，零穿模！）----
  const placeGrounded = async (name: string, size: number, x: number, baseY: number, z: number, ry = 0, noCollide = false) => {
    try {
      const o = await loadProp(name, size);
      o.rotation.y = ry;
      o.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(o);
      o.position.set(x, baseY - b.min.y, z);
      o.traverse(c => { c.userData.keepMat = true; if (noCollide) c.userData.noCollide = true; });
      add(o);
    } catch { /* 道具缺了不影响房间 */ }
  };
  await Promise.all([
    placeGrounded('plush-panda-toy', 0.38, bx1 - 0.44, 0.505, bcz + 0.08, -Math.PI / 2, true),    // 稳坐床面，不再半身陷进床垫！
    placeGrounded('plush-penguin-toy', 0.28, wx0 + 0.32, wy0, W.z1 - 0.13, Math.PI, true),        // 窗台上的蓝色小企鹅玩偶！
    placeGrounded('desk_lamp_arm_01', 0.45, dx - 0.06, 0.76, dz - 0.50, Math.PI / 2, true),
    placeGrounded('gamepad', 0.16, dx + 0.12, 0.76, dz + 0.36, 0.4, true),
    placeGrounded('potted_plant_02', 0.85, -2.02, 0, W.z1 - 0.32, 0, false),
    placeGrounded('rubber_duck_toy', 0.10, wx1 - 0.18, wy0, W.z1 - 0.13, Math.PI, true),
  ]);

  // ---- 西墙上的挂历（按 E 换外面的天色：傍晚 / 夜晚 / 雨天 / 夏日祭）----
  {
    const calTex = canvasTex(256, 320, c => {
      c.fillStyle = '#fffaf2'; c.fillRect(0, 0, 256, 320);
      c.fillStyle = '#e85d4a'; c.fillRect(0, 0, 256, 70);
      c.fillStyle = '#fff'; for (const x of [40, 216]) { c.beginPath(); c.arc(x, 14, 8, 0, 7); c.fill(); }
      c.strokeStyle = '#d8cfc2'; c.lineWidth = 2;
      for (let y = 0; y < 5; y++) for (let x = 0; x < 7; x++) c.strokeRect(14 + x * 33, 86 + y * 44, 30, 40);
      c.strokeStyle = '#e85d4a'; c.lineWidth = 5; c.beginPath(); c.arc(14 + 5 * 33 + 15, 86 + 3 * 44 + 20, 17, 0, 7); c.stroke();
      c.fillStyle = '#ffb347'; c.beginPath(); c.arc(128, 36, 18, 0, 7); c.fill();
    });
    const cal = mesh(new THREE.PlaneGeometry(0.34, 0.42), toon(0xffffff, calTex), W.x0 + 0.006, 1.5, -7.1, false);
    cal.rotation.y = Math.PI / 2; cal.userData.noCollide = true; root.add(cal);
  }

  contactShade(root, [
    [wx0 + 0.32, wy0 + 0.0015, W.z1 - 0.14, 0.33, 0.21],
    [wx1 - 0.18, wy0 + 0.0015, W.z1 - 0.14, 0.14, 0.14],
    [bx1 - 0.26, 0.5015, sideZ, 0.26, 0.24],
    [dx - 0.19, 0.762, dz - 0.1, 0.24, 0.45],
    [dx + 0.08, 0.764, dz - 0.1, 0.31, 0.69],
    [dx + 0.08, 0.764, dz + 0.22, 0.15, 0.14],
    [-2.02, 0.002, W.z1 - 0.32, 0.67, 0.63],
    [benchX, 0.3815, bcz - 0.18, 0.39, 0.49],
  ]);

  // ---- 灯光：柔和暖白主灯 + 床头/书桌微光 + 傍晚窗外暖光 ----
  groundShadows(root, 0, [
    [bcx, bcz, bw, bd], [bx1 - 0.24, sideZ, 0.42, 0.4],
    [dx, dz, 0.62, 1.34], [shx, shZ, shW, shD], [W.x0 + 0.31, W.z0 + 0.6, 0.6, 1.1],
  ]);
  groundShadows(root, rug.position.y, [[chair.position.x, chair.position.z, 0.5, 0.5]]);

  // 主灯只做漫反射补光。把六面点光阴影换成穿过窗框的单锥阴影。
  const main = add(new THREE.PointLight(0xffeddc, 2.35, 8, 1.65));
  main.position.set(cx, W.h - 0.39, cz);
  const bedLamp = add(new THREE.PointLight(0xffb56e, 0.28, 2.4, 1.45));
  bedLamp.position.set(bx1 - 0.39, 0.95, sideZ);
  const deskLamp = add(new THREE.PointLight(0xaecbff, 0.24, 2.3, 1.55));
  deskLamp.position.set(dx + 0.3, 1.07, dz - 0.3);
  const setWindow = buildLoftSun(root, floor, wallM, [woodL, woodD, woodFrame], duvet, duvetMat);
  const strandGlow = add(new THREE.PointLight(0xffc27a, 0.48, 4, 1.75));
  strandGlow.position.set(1.6, 2.1, W.z1 - 0.5);

  function setLight(mode: SkyMode) {
    const night = mode === 'night' || mode === 'festival';
    roofMat.color.set(night ? 0x686eb0 : mode === 'rain' ? 0x9bb6d0 : 0xffffff);
    overcast.value = mode === 'rain';
    setWindow(mode);
    main.intensity = night ? 1.18 : mode === 'dusk' ? 1.93 : 2.35;
    bedLamp.intensity = night ? 0.52 : 0.28;
    strandGlow.intensity = night ? 0.74 : 0.48;
  }
  return { root, setLight };
}
