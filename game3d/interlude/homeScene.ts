// ============================================================
// 间章场景：一户建 + 街道
// 模型来自 Comicaroid（Sketchfab @yuuuusukeeee），CC BY 4.0：
//   House_[1F interior] / House_[exterior] / Street_[town]
// 原模型是给漫画画背景用的灰模。一楼的墙、地板、家具在 Blender 里用 Cycles 烘了一张光照贴图
// （tools/interlude/bake_home.py：傍晚的太阳 + 天光 + 屋里暖灯，第二套 UV），网页里只贴图不算光：
// 人景分离——场景是写实的烘焙光影，角色用自己的卡通光（home.ts 里的灯只照角色和少数道具）。
// 没烘的（面数太多的家电、街道、二楼）还是卡通材质。所有网格合成一张碰撞网格（three-mesh-bvh）。
// 房子在 Blender 里已经放进街道上的一块空地（tools 见 docs/INTERLUDE_DESIGN.md）。
// ============================================================
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MeshBVH } from 'three-mesh-bvh';
import { gradient, woodFloor, grass, canvasTex } from './props';

const BASE = import.meta.env.BASE_URL + 'interlude/home/';
/** 一楼地板的高度（世界坐标 y） */
export const FLOOR = 1.12;

// 材质名 → 颜色（暖一点的日系动画背景色）
const PALETTE: Record<string, number> = {
  'color-white': 0xf4efe6, 'plastic-white': 0xfafafa, 'color-lightGrey': 0xe6e0d6, 'color-Grey': 0xbdb5aa,
  'color-darkGrey': 0x5c5866, 'color-black': 0x3a3640, 'color-brown': 0x8f5f3e, 'color-brown2': 0xa8744c, 'color-green': 0x7fae5e,
  'metal-Grey': 0xb8bdc4, 'metal-DarkGrey': 0x6a6e76, 'metal': 0xc4c8ce, 'metal-mirror': 0xdce8f2, 'mirror': 0xdce8f2,
  'material': 0xe2d4bc, 'color-grey': 0xbdb5aa,
  // 街道
  'C-Grey': 0xc2bcb4, 'C-beige': 0xeadcc0, 'C-darkGrey': 0x6e6a74, 'C-lightGrey': 0xdcd6cc, 'M-Grey': 0xa0a6ae, 'M-darkGrey': 0x5e626a,
  'Site_Mat': 0x55545c, 'color_brown': 0x8f5f3e, 'color_middle-grey': 0x8e8a86, 'color_yellow': 0xeec466, 'galvanize_gate': 0xa4aab0,
  'HMI-_3P14': 0x7a7680, 'Emissive': 0xfff1c8,
};
const GLASS = /glass|window|Window/;

export interface HomeScene { root: THREE.Group; bvh: MeshBVH; collider: THREE.Mesh; }
/** 场景分区：家里（只有房子）、外面（街道 + 房子外观）、二楼（单独的房间）——用到哪个才加载哪个 */
export type AreaId = 'house' | 'street' | 'up';
const AREA_FILES: Record<AreaId, string[]> = { house: ['house.glb'], street: ['town.glb', 'house.glb'], up: ['upstairs.glb'] };
/** 二楼房间在世界里的位置（离一楼很远，互不干扰） */
export const UP_ORIGIN = new THREE.Vector3(60, 0, 0);

/** 客厅 → 玄关的门板（世界坐标，一楼地面 y≈1.12）：x 8.28~9.12、z≈-6.0；门轴在东边（x≈9.1），往玄关里（-z）开 */
const HALL_DOOR = { min: new THREE.Vector3(8.26, 1.12 - 0.08, -6.16), max: new THREE.Vector3(9.14, 1.12 + 2.2, -5.84), hinge: new THREE.Vector3(9.1, 0, -6.0), open: -Math.PI * 0.47 };
function openHallDoor(scene: THREE.Object3D) {
  const targets: THREE.Mesh[] = [];
  scene.traverse(o => { if ((o as THREE.Mesh).isMesh) targets.push(o as THREE.Mesh); });
  const pivot = new THREE.Group(); pivot.position.copy(HALL_DOOR.hinge); scene.add(pivot); pivot.updateMatrixWorld(true);
  const box = new THREE.Box3(HALL_DOOR.min, HALL_DOOR.max), v = new THREE.Vector3();
  let moved = 0;
  for (const mesh of targets) {
    const src = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry;
    const pos = src.attributes.position, n = pos.count;
    const inDoor: boolean[] = []; let any = false;
    for (let t = 0; t < n; t += 3) {
      let all = true;
      for (let k = 0; k < 3 && all; k++) { v.fromBufferAttribute(pos, t + k).applyMatrix4(mesh.matrixWorld); if (!box.containsPoint(v)) all = false; }
      inDoor.push(all); if (all) any = true;
    }
    if (!any) continue;
    // 按三角形拆成两份几何（属性一律转成浮点，量化/归一化的也正确还原）
    const split = (keep: boolean) => {
      const g = new THREE.BufferGeometry();
      for (const [name, attr] of Object.entries(src.attributes)) {
        const a = attr as THREE.BufferAttribute, sz = a.itemSize, out: number[] = [];
        for (let t = 0; t < n; t += 3) if (inDoor[t / 3] === keep) for (let k = 0; k < 3; k++) {
          const i = t + k; out.push(a.getX(i)); if (sz > 1) out.push(a.getY(i)); if (sz > 2) out.push(a.getZ(i)); if (sz > 3) out.push(a.getW(i));
        }
        g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(out), sz));
      }
      return g;
    };
    const door = new THREE.Mesh(split(true), mesh.material); door.name = mesh.name + '_hallDoor';
    door.matrixAutoUpdate = true; mesh.matrixWorld.decompose(door.position, door.quaternion, door.scale);
    // 转到门轴的局部坐标下
    const inv = pivot.matrixWorld.clone().invert();
    door.applyMatrix4(inv); pivot.add(door);
    mesh.geometry = split(false);
    moved += door.geometry.attributes.position.count / 3;
  }
  pivot.rotation.y = HALL_DOOR.open;
  if (import.meta.env.DEV) console.log('[home] hall door triangles moved:', moved);
}

export function loadHome() { return loadArea('house'); }
/** 烘焙贴图存的是 sRGB 编码的「光照 ÷ RANGE」（见 tools/interlude/encode_lightmap.py） */
const LM_RANGE = 2.0;
/** 整体曝光：烘焙是物理亮度，屋里比屋外暗很多，这里拉到动画背景的亮度 */
export const LM_EXPOSURE = 0.72;
let lmTex: Promise<THREE.Texture> | null = null;
function lightmap() {
  lmTex ??= new THREE.TextureLoader().loadAsync(BASE + 'house_lm.webp').then(t => {
    t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  });
  return lmTex;
}
export async function loadArea(id: AreaId): Promise<HomeScene> {
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  const parts = await Promise.all(AREA_FILES[id].map(f => loader.loadAsync(BASE + f)));
  const lm = AREA_FILES[id].includes('house.glb') ? await lightmap() : null;
  const root = new THREE.Group();
  parts.forEach((g, i) => { if (AREA_FILES[id][i] === 'house.glb') g.scene.userData.house = true; root.add(g.scene); });
  if (id === 'up') {
    root.position.copy(UP_ORIGIN);
    // 二楼是封闭的房间，太阳照不进来：两盏柔和暖色吸顶灯（避免白发和走廊过曝）
    for (const z of [-2.2, -5.8]) { const l = new THREE.PointLight(0xffe8cc, 0.95, 8, 1.6); l.position.set(0, 2.35, z); root.add(l); }
  }
  root.updateMatrixWorld(true);
  // 模型里客厅通往玄关（大门、楼梯）的那扇门是关着的，而且是碰撞墙：把门板拆出来、绕门轴转开，客厅和玄关才连得上
  parts.forEach((g, i) => { if (AREA_FILES[id][i] === 'house.glb') openHallDoor(g.scene); });
  root.updateMatrixWorld(true);
  const mats = new Map<string, THREE.Material>();
  const glass = new THREE.MeshBasicMaterial({ color: 0xcfe6f2, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide });
  const floorTex = woodFloor([1, 1]); floorTex.repeat.set(0.45, 0.45);
  // 烘焙过的地板：第一套 UV 是 lightmap，木纹走第二套（按世界坐标生成）
  const floorTexLm = floorTex.clone(); floorTexLm.channel = 1; floorTexLm.needsUpdate = true;
  const grassTex = grass(); grassTex.repeat.set(0.35, 0.35);
  const asphalt = canvasTex(256, 256, c => {
    c.fillStyle = '#55545c'; c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1800; i++) { c.fillStyle = `rgba(${Math.random() < 0.5 ? 255 : 0},${Math.random() < 0.5 ? 255 : 0},255,0.05)`; c.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); }
  }, [1, 1]);
  const baked = new Map<string, THREE.Material>();
  const bakedFor = (name: string) => {
    if (baked.has(name)) return baked.get(name)!;
    const m = new THREE.MeshBasicMaterial({ color: PALETTE[name] ?? 0xcfc8be, lightMap: lm, lightMapIntensity: LM_RANGE * Math.PI * LM_EXPOSURE });
    if (name === 'floor-wood') Object.assign(m, { map: floorTexLm, color: new THREE.Color(0xffffff), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    // 消除烘焙 UV 接缝处的死黑像素渗色：在 MeshBasicMaterial 的 aomap_fragment 处（紧跟 lightMap 采样、乘漫反射色之前）
    // 给线性空间的间接漫反射抬起柔和的傍晚暖紫暗部底限（0.11 线性 ≈ sRGB 0.37，只托住死黑缝隙，不冲淡正常 Cycles 阴影）
    m.onBeforeCompile = sh => {
      sh.fragmentShader = sh.fragmentShader.replace(
        '#include <aomap_fragment>',
        `#ifdef USE_LIGHTMAP
          reflectedLight.indirectDiffuse = max( reflectedLight.indirectDiffuse, vec3( 0.11, 0.10, 0.13 ) );
        #endif
        #include <aomap_fragment>`,
      );
    };
    m.customProgramCacheKey = () => 'bakedLmFloor';
    baked.set(name, m); return m;
  };
  const toonFor = (name: string) => {
    const key = id === 'street' && name === 'color-white' ? 'street-white' : name;
    if (mats.has(key)) return mats.get(key)!;
    let m: THREE.Material;
    if (GLASS.test(name)) m = glass;
    else if (name === 'floor-wood') m = new THREE.MeshToonMaterial({ map: floorTex, gradientMap: gradient(), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    else if (name === 'Site_Mat') m = new THREE.MeshToonMaterial({ map: asphalt, gradientMap: gradient() });
    else if (name === 'color-green') m = new THREE.MeshToonMaterial({ map: grassTex, color: 0xdfe6d6, gradientMap: gradient() });
    else if (name === 'Emissive') m = new THREE.MeshBasicMaterial({ color: PALETTE.Emissive });
    else if (key === 'street-white') m = new THREE.MeshToonMaterial({ color: 0xe6dfd4, gradientMap: gradient() });
    else m = new THREE.MeshToonMaterial({ color: PALETTE[name] ?? 0xcfc8be, gradientMap: gradient() });
    mats.set(key, m); return m;
  };
  const geos: THREE.BufferGeometry[] = [];
  root.traverse(o => {
    const mesh = o as THREE.Mesh; if (!mesh.isMesh) return;
    let inHouse = false; for (let q: THREE.Object3D | null = mesh; q; q = q.parent) if (q.userData.house) { inHouse = true; break; }
    const isBaked = !!lm && inHouse && !!mesh.geometry.attributes.uv;
    const src = mesh.material as THREE.Material;
    const name = (src.name || 'none').replace(/\.\d+$/, '');
    // 木地板和柏油路没有 UV：按世界坐标的 xz 生成
    // 位置是量化存储的（KHR_mesh_quantization），先读成浮点世界坐标
    const p = mesh.geometry.attributes.position, wp = new Float32Array(p.count * 3), v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld); wp[i * 3] = v.x; wp[i * 3 + 1] = v.y; wp[i * 3 + 2] = v.z; }
    if (name === 'floor-wood' || (!isBaked && (name === 'Site_Mat' || name === 'color-green'))) {
      const uv = new Float32Array(p.count * 2);
      for (let i = 0; i < p.count; i++) { uv[i * 2] = wp[i * 3]; uv[i * 2 + 1] = wp[i * 3 + 2]; }
      mesh.geometry.setAttribute(isBaked ? 'uv1' : 'uv', new THREE.BufferAttribute(uv, 2));
    }
    const isGlass = GLASS.test(name);
    mesh.material = isBaked && !isGlass ? bakedFor(name) : toonFor(name);
    mesh.castShadow = !isGlass; mesh.receiveShadow = true;
    // 碰撞：玻璃也算墙（走不出窗户）
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(wp, 3));
    if (mesh.geometry.index) g.setIndex(mesh.geometry.index.clone());
    geos.push(g.index ? g.toNonIndexed() : g);
  });
  const merged = BufferGeometryUtils.mergeGeometries(geos, false)!;
  const bvh = new MeshBVH(merged);
  merged.boundsTree = bvh as any;
  const collider = new THREE.Mesh(merged, new THREE.MeshBasicMaterial({ visible: false }));
  return { root, bvh, collider };
}
