// 头饰（王冠、耳机）和小工具：canvas 贴图、圆角方块、柔和色阶。
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

let grad: THREE.DataTexture | null = null;
/** 道具/没烘焙的场景用的色阶：柔和过渡（不再是三段硬切），暗部 0.62 */
export const gradient = () => {
  if (grad) return grad;
  const N = 32, d = new Uint8Array(N * 4);
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1), k = Math.min(1, Math.max(0, (t - 0.4) / 0.2)), v = 0.62 + 0.38 * k * k * (3 - 2 * k);
    d.set([v * 255, v * 255, v * 255, 255].map(Math.round), i * 4);
  }
  grad = new THREE.DataTexture(d, N, 1, THREE.RGBAFormat);
  grad.minFilter = grad.magFilter = THREE.LinearFilter; grad.needsUpdate = true; return grad;
};
const toonCache = new Map<string, THREE.MeshToonMaterial>();
/** 卡通材质（同色复用） */
export const toon = (color: THREE.ColorRepresentation, map?: THREE.Texture | null, opts: THREE.MeshToonMaterialParameters = {}) => {
  const key = map || Object.keys(opts).length ? '' : String(new THREE.Color(color).getHex());
  if (key && toonCache.has(key)) return toonCache.get(key)!;
  const m = new THREE.MeshToonMaterial({ color, map: map ?? null, gradientMap: gradient(), ...opts });
  if (key) toonCache.set(key, m);
  return m;
};
export function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, repeat?: [number, number]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
/** 圆角盒子（倒角半径按最短边取，避免道具看起来像积木） */
export const rgeo = (w: number, h: number, d: number, r?: number) => new RoundedBoxGeometry(w, h, d, 2, r ?? Math.min(0.03, Math.min(w, h, d) * 0.3));
const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m;
};
/** 头戴式耳机（头梁朝上，左右耳罩在 ±x） */
export function makeHeadphones() {
  const g = new THREE.Group();
  const band = mesh(new THREE.TorusGeometry(0.1, 0.012, 8, 28, Math.PI), toon(0x2a2a32), 0, 0, 0); g.add(band);
  for (const s of [-1, 1]) {
    const cup = mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.035, 20), toon(0xffffff), s * 0.1, -0.01, 0); cup.rotation.z = Math.PI / 2; g.add(cup);
    const pad = mesh(new THREE.TorusGeometry(0.034, 0.012, 6, 18), toon(0xff8fb0), s * 0.083, -0.01, 0); pad.rotation.y = Math.PI / 2; g.add(pad);
    const ear = mesh(new THREE.SphereGeometry(0.022, 10, 8), toon(0x1b1b22), s * 0.12, 0.03, 0); g.add(ear);
  }
  return g;
}
export function makeCrown() {
  const crown = new THREE.Group();
  const gold = new THREE.MeshToonMaterial({ color: 0xf2c14e, gradientMap: gradient(), emissive: 0x6a4a10 });
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.075, 0.05, 20, 1, true), gold); band.material.side = THREE.DoubleSide; crown.add(band);
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2;
    crown.add(mesh(new THREE.ConeGeometry(0.018, 0.05, 6), gold, Math.cos(a) * 0.07, 0.045, Math.sin(a) * 0.07));
    crown.add(mesh(new THREE.SphereGeometry(0.009, 6, 6), toon(0xd94a6a), Math.cos(a) * 0.072, 0.075, Math.sin(a) * 0.072));
  }
  return crown;
}
/** 手里拿的那只橘子 */
export function makeOrangeFruit() { const g = new THREE.Group(); const o = new THREE.Mesh(new THREE.SphereGeometry(0.05, 22, 16), new THREE.MeshLambertMaterial({ color: 0xf7922a })); o.scale.y = 0.87; const lf = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), new THREE.MeshLambertMaterial({ color: 0x4f9a4a })); lf.position.set(0.008, 0.046, 0); lf.scale.set(1.8, 0.4, 0.9); lf.rotation.z = 0.4; const st = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.004, 0.012, 6), new THREE.MeshLambertMaterial({ color: 0x5a4a2a })); st.position.y = 0.046; g.add(o, lf, st); return g; }
