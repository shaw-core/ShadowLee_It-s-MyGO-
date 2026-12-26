// ============================================================
// 室外新场景的搭建工具：网格小工具、程序贴图、常用道具
// 风格和二楼卧室一致：卡通材质（MeshToon + 统一渐变）+ 有细节的画布贴图 + 少量 HDR 发光（辉光只点亮灯）
// 所有网格都标 keepMat（不走 homeScene 的调色板替换），默认进碰撞；地贴、灯光、装饰小件标 noCollide
// ============================================================
import * as THREE from 'three';
import { inWind } from '../wind';
import { finishStreet } from './surfaceDetail';
import { surface } from '../surface';
import { toon as matte, rgeo, canvasTex, rnd, loadInterludeTex } from '../props';

export { rgeo, canvasTex, rnd };
export const toon: typeof matte = (color, map, opts) => map?.userData.wood && !opts
  ? surface('wood', color, map) : matte(color, map, opts);

export interface Place {
  root: THREE.Group;
  /** 进场落脚点（世界坐标）和朝向 */
  spawn: THREE.Vector3; yaw: number;
  /** indoor：压低太阳和天光，主要靠场景自己的灯；outdoor：用天色模式的室外光 */
  profile: 'indoor' | 'outdoor';
  fog?: [number, number, number];
  /** 各种互动点（世界坐标） */
  spots: Record<string, THREE.Vector3>;
  /** 每帧动画（水面、列车、灯闪…） */
  anim?: (dt: number, t: number) => void;
  /** 需要在玩法里动的对象 */
  objs: Record<string, THREE.Object3D>;
}

export const tagAll = (o: THREE.Object3D, collide = true) => { o.traverse(c => { c.userData.keepMat = true; if (!collide) c.userData.noCollide = true; if ((c as THREE.Mesh).isMesh) { (c as THREE.Mesh).castShadow = true; (c as THREE.Mesh).receiveShadow = true; } }); return o; };
export const M = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, collide = true, cast = true) => {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true;
  o.userData.keepMat = true; if (!collide) o.userData.noCollide = true; return o;
};
/** 圆角盒 */
export const B = (w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0, r?: number, collide = true) => M(rgeo(w, h, d, r), m, x, y, z, collide);
/** 直角盒（墙、地板这类大面） */
export const F = (w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0, collide = true) => M(new THREE.BoxGeometry(w, h, d), m, x, y, z, collide);
export const C = (rt: number, rb: number, h: number, m: THREE.Material, x = 0, y = 0, z = 0, seg = 16, collide = true) => M(new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z, collide);
export const S = (r: number, m: THREE.Material, x = 0, y = 0, z = 0, collide = false) => M(new THREE.SphereGeometry(r, 16, 12), m, x, y, z, collide);
/** 平铺在地上的贴片（不挡人） */
export const decal = (w: number, d: number, m: THREE.Material, x: number, y: number, z: number, ry = 0) => {
  const o = M(new THREE.PlaneGeometry(w, d), m, x, y, z, false, false); o.rotation.set(-Math.PI / 2, 0, ry); return o;
};
/** 同一层的静态接触阴影合成一次绘制。尺寸为占地宽、深，边缘再各向外淡出约 30cm。 */
type Footprint = [x: number, z: number, width: number, depth: number];
let contactMat: THREE.MeshBasicMaterial;
export function groundShadows(root: THREE.Group, y: number, footprints: Footprint[]) {
  contactMat ??= new THREE.MeshBasicMaterial({
    map: canvasTex(128, 128, c => {
      // 从里到外逐层晕开，窄边在桌脚和墙根留下一圈柔和的暗部
      for (let i = 0; i < 22; i++) {
        const pad = 5 + i * 1.25;
        c.fillStyle = 'rgba(36,24,49,0.033)';
        c.beginPath(); c.roundRect(pad, pad, 128 - 2 * pad, 128 - 2 * pad, 28); c.fill();
      }
    }),
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetUnits: -2,
  });
  const batch = new THREE.InstancedMesh(new THREE.PlaneGeometry().rotateX(-Math.PI / 2), contactMat, footprints.length);
  const m = new THREE.Matrix4();
  footprints.forEach(([x, z, w, d], i) => batch.setMatrixAt(i, m.makeScale(w * 1.28 + 0.6, 1, d * 1.28 + 0.6).setPosition(x, y + 0.003, z)));
  batch.userData.keepMat = batch.userData.noCollide = true;
  root.add(batch);
}

/** 复用街道模型的外墙、玻璃与路面纹理，保持相同的铺贴尺度。 */
export function streetSurface(name: 'wall_stucco' | 'window_sunset' | 'asphalt' | 'retaining_wall', repeat: [number, number], color = 0xffffff) {
  const fallback = name === 'asphalt' ? asphaltTex(repeat) : concreteTex(name === 'window_sunset' ? '#9289a2' : '#ece6de', repeat);
  const mat = name === 'window_sunset' ? surface('glass', color, fallback) : toon(color, fallback);
  if (name !== 'window_sunset') finishStreet(mat, name === 'asphalt' ? 'asphalt' : 'wall');
  loadInterludeTex('street_' + name, fallback, { repeat, onReady: t => { mat.map = t; } });
  return mat;
}

/** 竖直贴片（招牌、海报，贴在墙前 1cm） */
export const panel = (w: number, h: number, m: THREE.Material, x: number, y: number, z: number, ry = 0) => {
  const o = M(new THREE.PlaneGeometry(w, h), m, x, y, z, false, false); o.rotation.y = ry; return o;
};
/** HDR 发光色（toneMapped false，亮度 >1 才会被辉光点亮） */
export const glow = (hex: number, k = 1.6) => { const c = new THREE.Color(hex).multiplyScalar(k > 1.25 ? 1.25 + (k - 1.25) * 0.35 : k); return new THREE.MeshBasicMaterial({ color: c, toneMapped: false }); };
export const glowTex = (t: THREE.Texture, k = 1.3) => new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(k, k, k), toneMapped: false, transparent: true });
export const point = (root: THREE.Object3D, color: number, intensity: number, dist: number, x: number, y: number, z: number, shadow = false) => {
  const l = new THREE.PointLight(color, intensity, dist, 2); l.position.set(x, y, z);
  if (shadow) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.002; l.shadow.radius = 4; }
  root.add(l); return l;
};

// ---------------- 程序贴图 ----------------
const cache = new Map<string, THREE.Texture>();
const memo = (k: string, f: () => THREE.Texture) => { if (!cache.has(k)) cache.set(k, f()); const t = cache.get(k)!.clone(); if (k.startsWith('plank')) t.userData.wood = true; t.needsUpdate = true; return t; };
const rep = (t: THREE.Texture, r: [number, number]) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(r[0], r[1]); return t; };
const speckle = (c: CanvasRenderingContext2D, w: number, h: number, n: number, a: number, light = true) => {
  for (let i = 0; i < n; i++) { const g = light ? 255 : 0; c.fillStyle = `rgba(${g},${g},${g},${rnd() * a})`; c.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); }
};
/** 瓷砖（底色 / 勾缝色 / 每张贴图几块） */
export const tileTex = (base: string, grout: string, n = 4, r: [number, number] = [1, 1], jitter = 10) => rep(memo(`tile${base}${grout}${n}${jitter}`, () => canvasTex(512, 512, c => {
  c.fillStyle = grout; c.fillRect(0, 0, 512, 512); const s = 512 / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const col = new THREE.Color(base).offsetHSL(0, 0, (rnd() - 0.5) * jitter / 255);
    // 窄缝、釉面边缘和同一块砖内的漫反射渐变
    const l = x * s + 1, t = y * s + 1;
    const enamel = c.createLinearGradient(l, t, l + s * 0.45, t + s);
    enamel.addColorStop(0, '#' + col.getHexString());
    enamel.addColorStop(1, '#' + col.multiplyScalar(0.9).getHexString());
    c.fillStyle = enamel; c.fillRect(l, t, s - 2, s - 2);
    c.fillStyle = 'rgba(255,255,255,0.28)'; c.fillRect(l, t, s - 2, 1.5);
    c.fillStyle = 'rgba(81,57,76,0.12)'; c.fillRect(l, t + s - 3, s - 2, 1);
  }
  speckle(c, 512, 512, 1500, 0.06);
})), r);
export const brickTex = (base = '#b5654a', r: [number, number] = [1, 1]) => rep(memo('brick' + base, () => canvasTex(512, 512, c => {
  c.fillStyle = '#d8cfc4'; c.fillRect(0, 0, 512, 512);
  const bw = 64, bh = 28;
  for (let y = 0; y < 512 / bh + 1; y++) for (let x = -1; x < 512 / bw + 1; x++) {
    const ox = (y % 2) * bw / 2; const col = new THREE.Color(base).offsetHSL((rnd() - 0.5) * 0.02, 0, (rnd() - 0.5) * 0.08);
    c.fillStyle = '#' + col.getHexString(); c.fillRect(x * bw + ox + 2, y * bh + 2, bw - 4, bh - 4);
  }
  speckle(c, 512, 512, 2500, 0.1, false);
})), r);
export const plankTex = (base = '#b88a5e', r: [number, number] = [1, 1], vertical = false) => rep(memo('plank' + base + vertical, () => canvasTex(512, 512, c => {
  c.fillStyle = base; c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8; i++) {
    const col = new THREE.Color(base).offsetHSL(0, 0, (rnd() - 0.5) * 0.08); c.fillStyle = '#' + col.getHexString();
    if (vertical) c.fillRect(i * 64 + 1, 0, 62, 512); else c.fillRect(0, i * 64 + 1, 512, 62);
    c.strokeStyle = 'rgba(80,50,30,0.12)'; c.lineWidth = 1;
    for (let k = 0; k < 6; k++) { c.beginPath(); if (vertical) { const x = i * 64 + rnd() * 64; c.moveTo(x, 0); c.bezierCurveTo(x + 6, 170, x - 6, 340, x, 512); } else { const y = i * 64 + rnd() * 64; c.moveTo(0, y); c.bezierCurveTo(170, y + 6, 340, y - 6, 512, y); } c.stroke(); }
  }
  c.fillStyle = 'rgba(60,35,20,0.35)'; for (let i = 0; i <= 8; i++) { if (vertical) c.fillRect(i * 64 - 1, 0, 2, 512); else c.fillRect(0, i * 64 - 1, 512, 2); }
})), r);
export const concreteTex = (base = '#bdb7ae', r: [number, number] = [1, 1]) => rep(memo('conc' + base, () => canvasTex(512, 512, c => {
  c.fillStyle = base; c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i++) {
    const x = rnd() * 512, y = rnd() * 512, radius = 15 + rnd() * 65;
    const grain = c.createRadialGradient(x, y, 0, x, y, radius);
    grain.addColorStop(0, rnd() < 0.5 ? '#fff8ea19' : '#453f5013'); grain.addColorStop(1, '#ffffff00');
    c.fillStyle = grain; c.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
  }
  speckle(c, 512, 512, 6000, 0.12, false); speckle(c, 512, 512, 3000, 0.1);
})), r);
export const sandTex = (r: [number, number] = [1, 1]) => rep(memo('sand', () => canvasTex(512, 512, c => {
  c.fillStyle = '#e8d3a8'; c.fillRect(0, 0, 512, 512);
  // 斜向风纹只画局部短弧，避免横贯整张沙地的平行条带。
  for (let i = 0; i < 40; i++) {
    const x = 36 + rnd() * 422, y = 42 + (i * 137) % 420;
    c.strokeStyle = i % 3 ? '#bd956a28' : '#fff8dc45'; c.lineWidth = 1.35;
    c.beginPath(); c.moveTo(x - 32, y + 6); c.quadraticCurveTo(x, y - 2, x + 46, y - 3); c.stroke();
  }
  speckle(c, 512, 512, 9000, 0.14, false); speckle(c, 512, 512, 3000, 0.21);
})), r);
export const grassTex = (r: [number, number] = [1, 1], base = '#7db35a') => rep(memo('grass' + base, () => canvasTex(512, 512, c => {
  c.fillStyle = base; c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 70; i++) {
    const col = new THREE.Color(base).offsetHSL((rnd() - 0.5) * 0.06, 0, (rnd() - 0.5) * 0.15);
    const x = 75 + rnd() * 362, y = 75 + rnd() * 362, r = 35 + rnd() * 40;
    const fade = c.createRadialGradient(x, y, 0, x, y, r);
    fade.addColorStop(0, '#' + col.getHexString() + 'aa'); fade.addColorStop(1, '#' + col.getHexString() + '00');
    c.fillStyle = fade; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 5000; i++) { const g = rnd() < 0.5; c.strokeStyle = g ? 'rgba(220,255,170,0.25)' : 'rgba(30,80,30,0.25)'; c.beginPath(); const x = rnd() * 512, y = rnd() * 512; c.moveTo(x, y); c.lineTo(x + (rnd() - 0.5) * 4, y - 4 - rnd() * 6); c.stroke(); }
})), r);
export const asphaltTex = (r: [number, number] = [1, 1]) => rep(memo('asph', () => canvasTex(512, 512, c => {
  c.fillStyle = '#4c4b52'; c.fillRect(0, 0, 512, 512); speckle(c, 512, 512, 9000, 0.12); speckle(c, 512, 512, 6000, 0.25, false);
})), r);
export const stripeTex = (a: string, b: string, n = 8, r: [number, number] = [1, 1]) => rep(memo(`stripe${a}${b}${n}`, () => canvasTex(256, 256, c => {
  for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? b : a; c.fillRect(i * 256 / n, 0, 256 / n, 256); }
  c.fillStyle = 'rgba(0,0,0,0.08)'; c.fillRect(0, 230, 256, 26);
})), r);
/** 画一张贴图（不缓存） */
export const paint = (w: number, h: number, f: (c: CanvasRenderingContext2D) => void) => canvasTex(w, h, f);

/** 车票上的四尖孔，招牌和地砖共用。颜色由底板决定。 */
export function ticketStar(c: CanvasRenderingContext2D, x: number, y: number, r: number) {
  c.save(); c.translate(x, y); c.scale(r, r);
  c.beginPath(); c.moveTo(0, -1);
  for (let i = 0; i < 4; i++) {
    c.lineTo(0.25, -0.25); c.lineTo(1, 0); c.rotate(Math.PI / 2);
  }
  c.closePath(); c.fill(); c.restore();
}

/** 指定票面宽高比时使用斜切版，其他地点保持原来的招牌。 */
export function signTex(bg: string, fg: string, kind: 'konbini' | 'fish' | 'disc' | 'claw' | 'capsule' | 'train' | 'note' | 'star' | 'torii' | 'wave' | 'cup' | 'panda', ticketAspect = 0) {
  return canvasTex(512, 256, c => {
    const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, bg); g.addColorStop(1, '#' + new THREE.Color(bg).offsetHSL(0, 0, -0.08).getHexString());
    c.fillStyle = g; c.fillRect(0, 0, 512, 256);
    if (ticketAspect) {
      // 把贴图到实体牌匾的横向拉伸算回来，切角在不同开间均为 18°。
      const scale = 2 / ticketAspect;
      c.save(); c.transform(1, 0, -Math.tan(Math.PI / 10) * scale, 1, 0, 0);
      c.fillStyle = '#21192f'; c.fillRect(0, 0, 91, 256); c.fillRect(456, 0, 160, 256);
      c.fillStyle = '#67e7e4'; c.fillRect(90, 0, 11, 256); c.fillRect(444, 0, 12, 256);
      c.fillStyle = '#ec3651'; c.fillRect(101, 0, 21, 256);
      c.restore();
      c.save(); c.translate(461 - 10 * scale, 150); c.scale(scale, 1);
      c.fillStyle = '#ec3651'; ticketStar(c, 6, 5, 42);
      c.fillStyle = '#ffcb59'; ticketStar(c, 0, 0, 42);
      c.restore();
      c.translate(256, 0); c.scale(Math.min(0.8, scale * 1.35), 1); c.translate(-256, 0);
    } else {
      c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 8; c.strokeRect(10, 10, 492, 236);
    }
    c.fillStyle = fg; c.strokeStyle = fg; c.lineWidth = 14; c.lineCap = c.lineJoin = 'round';
    const cx = 256, cy = 128;
    switch (kind) {
      case 'konbini': for (let i = 0; i < 3; i++) { c.fillStyle = ['#ff7a3d', '#2fb36b', '#3a8ee6'][i]; c.fillRect(40, 60 + i * 50, 432, 30); } break;
      case 'fish': c.beginPath(); c.ellipse(cx - 20, cy, 120, 60, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(cx + 90, cy); c.lineTo(cx + 170, cy - 60); c.lineTo(cx + 170, cy + 60); c.fill(); c.fillStyle = bg; c.beginPath(); c.arc(cx - 90, cy - 14, 12, 0, 7); c.fill(); break;
      case 'disc': c.beginPath(); c.arc(cx, cy, 96, 0, 7); c.fill(); c.fillStyle = bg; c.beginPath(); c.arc(cx, cy, 26, 0, 7); c.fill(); c.strokeStyle = bg; c.lineWidth = 3; for (let r = 40; r < 92; r += 12) { c.beginPath(); c.arc(cx, cy, r, 0.3, 2); c.stroke(); } break;
      case 'claw': c.beginPath(); c.moveTo(cx, 30); c.lineTo(cx, 110); c.stroke(); c.beginPath(); c.moveTo(cx - 60, 190); c.quadraticCurveTo(cx - 70, 120, cx, 110); c.quadraticCurveTo(cx + 70, 120, cx + 60, 190); c.stroke(); break;
      case 'capsule': for (let i = 0; i < 3; i++) { const x = 130 + i * 126; c.fillStyle = ['#ff6b8a', '#ffd25a', '#6fb7ff'][i]; c.beginPath(); c.arc(x, cy, 52, Math.PI, 0); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, cy, 52, 0, Math.PI); c.fill(); } break;
      case 'train': c.fillRect(cx - 140, cy - 60, 280, 110); c.fillStyle = bg; c.fillRect(cx - 120, cy - 44, 100, 46); c.fillRect(cx + 20, cy - 44, 100, 46); c.fillStyle = fg; c.beginPath(); c.arc(cx - 90, cy + 66, 18, 0, 7); c.arc(cx + 90, cy + 66, 18, 0, 7); c.fill(); break;
      case 'note': c.beginPath(); c.arc(cx - 50, cy + 50, 32, 0, 7); c.arc(cx + 70, cy + 30, 32, 0, 7); c.fill(); c.fillRect(cx - 24, cy - 80, 14, 130); c.fillRect(cx + 96, cy - 100, 14, 130); c.fillRect(cx - 24, cy - 100, 134, 22); break;
      case 'star': c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 40 : 96; c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } c.fill(); break;
      case 'torii': c.fillRect(cx - 150, 50, 300, 24); c.fillRect(cx - 120, 90, 240, 16); c.fillRect(cx - 100, 50, 22, 170); c.fillRect(cx + 78, 50, 22, 170); break;
      case 'wave': for (let k = 0; k < 3; k++) { c.beginPath(); for (let x = 40; x <= 472; x += 8) c.lineTo(x, 80 + k * 50 + Math.sin(x / 30) * 16); c.stroke(); } break;
      case 'cup': c.beginPath(); c.moveTo(cx - 70, 60); c.lineTo(cx + 70, 60); c.lineTo(cx + 50, 200); c.lineTo(cx - 50, 200); c.closePath(); c.fill(); c.beginPath(); c.arc(cx + 80, 120, 34, -1.2, 1.2); c.stroke(); break;
      case 'panda': c.fillStyle = '#fff'; c.beginPath(); c.arc(cx, cy + 10, 86, 0, 7); c.fill(); c.fillStyle = '#222'; c.beginPath(); c.arc(cx - 70, cy - 60, 30, 0, 7); c.arc(cx + 70, cy - 60, 30, 0, 7); c.fill(); c.beginPath(); c.ellipse(cx - 32, cy + 4, 18, 24, 0.4, 0, 7); c.ellipse(cx + 32, cy + 4, 18, 24, -0.4, 0, 7); c.fill(); break;
    }
  });
}

// ---------------- 常用道具 ----------------
export function bench(len = 1.6, color = 0xc49568) {
  const g = new THREE.Group(); const wood = toon(color, plankTex('#f4e6cf', [1, 0.22])), metal = surface('metal', 0x4a4e5a);
  for (let i = 0; i < 3; i++) g.add(B(len, 0.04, 0.12, wood, 0, 0.44, -0.14 + i * 0.14, 0.01));
  for (let i = 0; i < 2; i++) { const b = B(len, 0.04, 0.1, wood, 0, 0.62 + i * 0.13, 0.24, 0.01); b.rotation.x = -0.15; g.add(b); }
  for (const x of [-len / 2 + 0.12, len / 2 - 0.12]) { g.add(B(0.05, 0.44, 0.4, metal, x, 0.22, 0)); g.add(B(0.05, 0.4, 0.05, metal, x, 0.62, 0.25)); }
  return g;
}
export function bush(r = 0.5, color = 0x5f9a4e) {
  const g = new THREE.Group(); const m = toon(color), m2 = toon(new THREE.Color(color).offsetHSL(0, 0, 0.06).getHex());
  for (let i = 0; i < 5; i++) { const s = S(r * (0.6 + rnd() * 0.5), i % 2 ? m : m2, (rnd() - 0.5) * r * 1.4, r * (0.55 + rnd() * 0.3), (rnd() - 0.5) * r * 1.4); s.scale.y = 0.8; s.castShadow = true; g.add(s); }
  return g;
}
export function lantern(color = 0xff5a4a) {
  const g = new THREE.Group();
  const paper = glow(color, 1.25);
  paper.map = memo('lantern', () => canvasTex(8, 128, c => {
    const shade = c.createLinearGradient(0, 0, 0, 128);
    shade.addColorStop(0, '#976452'); shade.addColorStop(0.45, '#fffadf'); shade.addColorStop(1, '#b97159');
    c.fillStyle = shade; c.fillRect(0, 0, 8, 128);
    c.fillStyle = '#66392860'; for (let i = 0; i < 128; i += 8) c.fillRect(0, i, 8, 1.5);
  }));
  const body = M(new THREE.SphereGeometry(0.16, 16, 12), paper, 0, 0, 0, false, false); body.scale.y = 1.3; g.add(body);
  for (const y of [-0.2, 0.2]) g.add(C(0.07, 0.07, 0.04, toon(0x2a2228), 0, y, 0, 10, false));
  return g;
}
/** 一串灯笼（a→b 之间下垂） */
export function lanternString(a: THREE.Vector3, b: THREE.Vector3, n: number, colors = [0xff5a4a, 0xffb347, 0xfff0d0]) {
  const g = new THREE.Group(); const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 20; i++) { const t = i / 20; const p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * 0.5; pts.push(p); }
  g.add(M(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.008, 4), toon(0x2a2228), 0, 0, 0, false, false));
  for (let i = 1; i < n; i++) { const t = i / n; const p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * 0.5 + 0.22; const l = lantern(colors[i % colors.length]); l.position.copy(p); g.add(l); }
  return g;
}
/** 小摊位（夏日祭 / 商店街）：木架 + 条纹布篷 + 柜台 */
export function stall(awningA: string, awningB: string, w = 2.2) {
  const g = new THREE.Group(); const wood = toon(0xb98b5e, plankTex('#b98b5e', [1, 1]));
  for (const x of [-w / 2 + 0.06, w / 2 - 0.06]) for (const z of [-0.5, 0.5]) g.add(B(0.08, 2.3, 0.08, wood, x, 1.15, z));
  g.add(B(w, 0.9, 0.5, wood, 0, 0.45, 0.35, 0.02));
  const aw = M(new THREE.PlaneGeometry(w + 0.3, 1.3, 1, 6), toon(0xffffff, stripeTex(awningA, awningB, 8, [2, 1]), { side: THREE.DoubleSide }), 0, 2.35, 0.1, false);
  aw.rotation.x = -Math.PI / 2 + 0.35; const p = aw.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getY(i) + 0.65) * 2.4) * 0.06); aw.geometry.computeVertexNormals(); g.add(aw);
  const fr = M(new THREE.PlaneGeometry(w + 0.3, 0.28, 20, 3), toon(0xffffff, stripeTex(awningA, awningB, 8, [2, 1]), { side: THREE.DoubleSide }), 0, 2.02, 0.75, false); g.add(inWind(fr, 'stall'));
  return g;
}
/** 可动的人形剪影（远处的路人 / 站台上的人影）——简单的胶囊人 */
export function figure(color = 0x6a6e86, h = 1.6) {
  const g = new THREE.Group(); const m = toon(color);
  g.add(M(new THREE.CapsuleGeometry(0.17, h * 0.45, 4, 10), m, 0, h * 0.42, 0, false));
  g.add(S(0.13, toon(0xf1d2bd), 0, h * 0.85, 0));
  g.add(S(0.14, toon(0x3a2f2a), 0, h * 0.89, -0.02));
  return g;
}

/** 室内场景外面的一层「壳」：从里面看是一圈暗色，镜头穿出墙也不会看到天空和背景色 */
export function shell(w: number, h: number, d: number, color: number, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color, side: THREE.BackSide, fog: false }));
  m.position.set(x, y, z); m.userData.keepMat = true; m.userData.noCollide = true; return m;
}
