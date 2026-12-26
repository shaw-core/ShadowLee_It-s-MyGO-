// ============================================================
// 间章场景：一户建 + 街道 + 二楼卧室
// 模型来自 Comicaroid（Sketchfab @yuuuusukeeee），CC BY 4.0：
//   House_[1F interior] / House_[exterior] / Street_[town]
// 升级要点：
//  - 一楼维持 Cycles 烘焙光影 + UV 接缝暖紫暗部托底（防死黑缝）；
//  - 二楼采用精装 bedroom.ts（含门框背板防漏天、电竞椅、高清贴图、立体书架、熊猫+企鹅玩偶）；
//  - 街道接入定制高清无缝贴图（傍晚反光/暖灯实心窗格消除空心白模、深灰柏油路消灭 400m 砖块荒漠、
//    柔和暖灰泥外墙、混凝土挡土墙砌块），下调屋外 house_baked 曝光防惨白，并挂载 streetProps
//    （4 级入户台阶彻底解死档 + 红邮筒 + 发光贩卖机 + 路灯 + 行道树 + 街区空气墙）。
// ============================================================
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MeshBVH } from 'three-mesh-bvh';
import { buildBedroom, type Bedroom } from './bedroom';
import { shadeBaked, wetAsphalt } from './lighting';
import { skyline } from './outdoor/skyline';
import { finishStreet } from './outdoor/surfaceDetail';
import { buildCityLife } from './outdoor/cityLife';
import { buildWaterside } from './outdoor/waterside';
import { buildRoomLife } from './roomLife';
import type { Place } from './outdoor/kit';
import { buildKonbini, buildPark, buildRiver, buildShrine, buildRoof, buildBeach } from './outdoor/placesNear';
import { buildSubway, buildShotengai, buildArcade, buildBackstage, buildTerminus } from './outdoor/placesFar';
import { buildStreetExtras, StreetExtras } from './outdoor/streetExtras';
import { buildStreetProps } from './streetProps';
import { gradient, woodFloor, grass, canvasTex, loadInterludeTex } from './props';

const BASE = import.meta.env.BASE_URL + 'interlude/home/';
/** 一楼地板的高度（世界坐标 y） */
export const FLOOR = 1.12;

// 材质名 → 颜色（拉开傍晚日系街区建筑群明度与色相层次，不再灰糊成一片）
const PALETTE: Record<string, number> = {
  'color-white': 0xf4efe6, 'plastic-white': 0xfafafa, 'color-lightGrey': 0xe6e0d6, 'color-Grey': 0xbdb5aa,
  'color-darkGrey': 0x5c5866, 'color-black': 0x3a3640, 'color-brown': 0x8f5f3e, 'color-brown2': 0xa8744c, 'color-green': 0x7fae5e,
  'metal-Grey': 0xb8bdc4, 'metal-DarkGrey': 0x6a6e76, 'metal': 0xc4c8ce, 'metal-mirror': 0xdce8f2, 'mirror': 0xdce8f2,
  'material': 0xe2d4bc, 'color-grey': 0xbdb5aa,
  // 街道建筑层次色板
  'C-Grey': 0xb8b0a8, 'C-beige': 0xeed9ba, 'C-darkGrey': 0x5a5666, 'C-lightGrey': 0xdcd4c8, 'M-Grey': 0x9aa2ae, 'M-darkGrey': 0x525664,
  'Site_Mat': 0x4b4a56, 'color_brown': 0x8f5f3e, 'color_middle-grey': 0x847e7c, 'color_yellow': 0xf2bf58, 'galvanize_gate': 0x9ca4ae,
  'HMI-_3P14': 0x706c7a, 'Emissive': 0xfff1c8,
};
const GLASS = /glass|window|Window/;

export interface HomeScene {
  root: THREE.Group;
  bvh: MeshBVH;
  cameraBvh: MeshBVH;
  collider: THREE.Mesh;
  place?: Place;
  extras?: StreetExtras;
  bedroom?: Bedroom;
  dimming: THREE.IUniform<number>;
  rain: THREE.IUniform<boolean>;
  animate?: (time: number) => void;
}
/** 场景分区：家里（只有房子）、外面（街道 + 房子外观）、二楼（精装卧室）——用到哪个才加载哪个 */
export type PlaceId = 'konbini' | 'park' | 'river' | 'shrine' | 'roof' | 'subway' | 'shotengai' | 'beach' | 'arcade' | 'backstage' | 'terminus';
export type AreaId = 'house' | 'street' | 'up' | PlaceId;
/** 程序化搭的室外 / 新场景：各自放在离家很远的地方（同一时间只有一个场景在画面里） */
export const PLACE_ORIGIN: Record<PlaceId, THREE.Vector3> = {
  subway: new THREE.Vector3(140, 0, 0), shotengai: new THREE.Vector3(220, 0, 0), beach: new THREE.Vector3(300, 0, 0), arcade: new THREE.Vector3(380, 0, 0),
  backstage: new THREE.Vector3(460, 0, 0), terminus: new THREE.Vector3(540, 0, 0), konbini: new THREE.Vector3(620, 0, 0), park: new THREE.Vector3(700, 0, 0),
  river: new THREE.Vector3(780, 0, 0), shrine: new THREE.Vector3(860, 0, 0), roof: new THREE.Vector3(940, 0, 0),
};
const PLACE_BUILD: Record<PlaceId, (o: THREE.Vector3) => Place> = {
  konbini: buildKonbini, park: buildPark, river: buildRiver, shrine: buildShrine, roof: buildRoof, beach: buildBeach,
  subway: buildSubway, shotengai: buildShotengai, arcade: buildArcade, backstage: buildBackstage, terminus: buildTerminus,
};
const AREA_FILES: Record<'house' | 'street' | 'up', string[]> = { house: ['house.glb'], street: ['town.glb', 'house.glb'], up: [] };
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
    const inv = pivot.matrixWorld.clone().invert();
    door.applyMatrix4(inv); pivot.add(door);
    mesh.geometry = split(false);
    moved += door.geometry.attributes.position.count / 3;
  }
  pivot.rotation.y = HALL_DOOR.open;
  if (import.meta.env.DEV) console.log('[home] hall door triangles moved:', moved);
}

// ---------------- 街道高精贴图（带程序化兜底） ----------------
const plasterFallback = () => canvasTex(256, 256, c => {
  c.fillStyle = '#f2efe8'; c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 160; i++) { const g = 220 + Math.random() * 35; c.fillStyle = `rgba(${g},${g},${g},0.35)`; c.beginPath(); c.arc(Math.random() * 256, Math.random() * 256, 6 + Math.random() * 22, 0, 7); c.fill(); }
}, [1, 1]);

const retainFallback = () => canvasTex(256, 256, c => {
  c.fillStyle = '#b9b2a8'; c.fillRect(0, 0, 256, 256);
  c.strokeStyle = 'rgba(90,84,78,0.55)'; c.lineWidth = 3;
  for (let y = 0; y <= 256; y += 64) { c.beginPath(); c.moveTo(0, y); c.lineTo(256, y); c.stroke(); }
  for (let y = 0; y < 256; y += 64) for (let x = (y / 64) % 2 ? 64 : 0; x < 256; x += 128) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 64); c.stroke(); }
}, [1, 1]);

const asphaltFallback = () => canvasTex(256, 256, c => {
  c.fillStyle = '#4c4b56'; c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) { c.fillStyle = `rgba(${Math.random() < 0.5 ? 255 : 0},${Math.random() < 0.5 ? 255 : 0},255,0.05)`; c.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); }
}, [1, 1]);

const streetWindowFallback = () => canvasTex(256, 256, c => {
  const g = c.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#606d9e'); g.addColorStop(0.6, '#b5879a'); g.addColorStop(1, '#f2a880');
  c.fillStyle = g; c.fillRect(0, 0, 256, 256);
  c.fillStyle = 'rgba(255,212,130,0.85)'; c.fillRect(68, 12, 52, 52); c.fillRect(196, 140, 52, 52);
  c.strokeStyle = '#dcd6cc'; c.lineWidth = 6;
  for (let i = 0; i <= 256; i += 64) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 256); c.stroke(); c.beginPath(); c.moveTo(0, i); c.lineTo(256, i); c.stroke(); }
}, [1, 1]);

/** 世界坐标的盒式投影 UV（按每个三角形的朝向选投影面），scale = 每米贴图重复几次；返回非索引几何 */
function boxUV(mesh: THREE.Mesh, scale: number) {
  const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
  const p = g.attributes.position, n = p.count, uv = new Float32Array(n * 2);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), nr = new THREE.Vector3();
  for (let t = 0; t < n; t += 3) {
    a.fromBufferAttribute(p, t).applyMatrix4(mesh.matrixWorld); b.fromBufferAttribute(p, t + 1).applyMatrix4(mesh.matrixWorld); c.fromBufferAttribute(p, t + 2).applyMatrix4(mesh.matrixWorld);
    nr.subVectors(b, a).cross(c.clone().sub(a)); const ax = Math.abs(nr.x), ay = Math.abs(nr.y), az = Math.abs(nr.z);
    [a, b, c].forEach((v, k) => {
      const [u, w] = ay >= ax && ay >= az ? [v.x, v.z] : ax >= az ? [v.z, v.y] : [v.x, v.y];
      uv[(t + k) * 2] = u * scale; uv[(t + k) * 2 + 1] = w * scale;
    });
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
/** 把朝向接近竖直的三角形拆出来（草坪、路面块的侧面），返回 [水平部分, 竖直部分]（都是非索引、带盒式 UV） */
function splitVertical(mesh: THREE.Mesh, scale: number): [THREE.BufferGeometry, THREE.BufferGeometry | null] {
  const g = boxUV(mesh, scale), p = g.attributes.position, n = p.count;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), nr = new THREE.Vector3();
  const vert: boolean[] = []; let any = false;
  for (let t = 0; t < n; t += 3) {
    a.fromBufferAttribute(p, t).applyMatrix4(mesh.matrixWorld); b.fromBufferAttribute(p, t + 1).applyMatrix4(mesh.matrixWorld); c.fromBufferAttribute(p, t + 2).applyMatrix4(mesh.matrixWorld);
    nr.subVectors(b, a).cross(c.clone().sub(a)).normalize(); const v = Math.abs(nr.y) < 0.5; vert.push(v); if (v) any = true;
  }
  if (!any) return [g, null];
  const pick = (want: boolean) => {
    const out = new THREE.BufferGeometry();
    for (const [name, attr] of Object.entries(g.attributes)) {
      const at = attr as THREE.BufferAttribute, sz = at.itemSize, arr: number[] = [];
      for (let t = 0; t < n; t += 3) if (vert[t / 3] === want) for (let k = 0; k < 3; k++) { const i = t + k; arr.push(at.getX(i)); if (sz > 1) arr.push(at.getY(i)); if (sz > 2) arr.push(at.getZ(i)); if (sz > 3) arr.push(at.getW(i)); }
      out.setAttribute(name, new THREE.BufferAttribute(new Float32Array(arr), sz));
    }
    return out;
  };
  return [pick(false), pick(true)];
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
  const files = id in AREA_FILES ? AREA_FILES[id as keyof typeof AREA_FILES] : [];
  const parts = await Promise.all(files.map(f => loader.loadAsync(BASE + f)));
  const lm = files.includes('house.glb') ? await lightmap() : null;
  let place: Place | undefined, extras: StreetExtras | undefined, bedroom: Bedroom | undefined;
  const dimming = { value: 0 }, rain = { value: false };
  const root = new THREE.Group();
  parts.forEach((g, i) => { if (files[i] === 'house.glb') g.scene.userData.house = true; root.add(g.scene); });
  if (id === 'up') {
    root.position.copy(UP_ORIGIN);
    bedroom = await buildBedroom();
    root.add(bedroom.root);
  }
  if (id in PLACE_BUILD) { place = PLACE_BUILD[id as PlaceId](PLACE_ORIGIN[id as PlaceId]); root.add(place.root); }
  if (id === 'street') { extras = buildStreetExtras(); root.add(extras.root); }
  root.updateMatrixWorld(true);
  parts.forEach((g, i) => { if (files[i] === 'house.glb') openHallDoor(g.scene); });
  root.updateMatrixWorld(true);

  const mats = new Map<string, THREE.Material>();
  const glass = new THREE.MeshBasicMaterial({ color: 0xcfe6f2, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide });
  const floorTex = woodFloor([1, 1], id === 'house' ? [7, -15, -28] : undefined);
  floorTex.repeat.set(.45, id === 'house' ? .76 : .45);
  const floorTexLm = floorTex.clone(); floorTexLm.channel = 1; floorTexLm.needsUpdate = true;
  const grassTex = grass(); grassTex.repeat.set(0.35, 0.35);

  // 街道高精材质集合（异步替换为 public/interlude/tex/*.webp|.jpg，无缝零闪烁）
  const asphaltMat = new THREE.MeshToonMaterial({ map: asphaltFallback(), color: 0xffffff, gradientMap: gradient() });
  const stuccoMats: THREE.MeshToonMaterial[] = [];
  const retainMat = new THREE.MeshToonMaterial({ map: retainFallback(), color: 0xf4efe8, gradientMap: gradient() });
  const streetWinFb = streetWindowFallback();
  const streetWinMat = new THREE.MeshStandardMaterial({
    map: streetWinFb,
    emissive: new THREE.Color(0xffcfa0),
    emissiveMap: streetWinFb,
    emissiveIntensity: 0.32,
    roughness: 0.35,
    metalness: 0.08,
  });

  if (id === 'street') {
    wetAsphalt(asphaltMat, rain);
    finishStreet(asphaltMat, 'asphalt');
    finishStreet(retainMat, 'wall');
    streetWinMat.userData.townWindow = true;
    loadInterludeTex('street_asphalt', asphaltMat.map!, {
      onReady: t => { asphaltMat.map = t; asphaltMat.needsUpdate = true; },
    });
    loadInterludeTex('street_retaining_wall', retainMat.map!, {
      onReady: t => { retainMat.map = t; retainMat.needsUpdate = true; },
    });
    loadInterludeTex('street_window_sunset', streetWinFb, {
      onReady: t => {
        streetWinMat.map = t;
        streetWinMat.emissiveMap = t;
        streetWinMat.needsUpdate = true;
      },
    });
    const stuccoBase = plasterFallback();
    loadInterludeTex('street_wall_stucco', stuccoBase, {
      onReady: t => {
        for (const sm of stuccoMats) { sm.map = t; sm.needsUpdate = true; }
      },
    });
    mats.set('stucco_tex_holder', new THREE.MeshBasicMaterial({ map: stuccoBase }));
    // 挂载 4 级入户台阶 + 踏脚石 + 栅栏 + 红邮筒 + 发光贩卖机 + 路灯 + 行道树 + 空气墙
    const sp = buildStreetProps(retainMat);
    root.add(sp);
    root.updateMatrixWorld(true);
  }

  const baked = new Map<string, THREE.Material>();
  // 室外看自家外墙时适度压低室内烘焙曝光，避免在傍晚街景里惨白刺眼
  const lmScale = id === 'street' ? 0.72 : 1.0;
  const bakedFor = (name: string) => {
    if (baked.has(name)) return baked.get(name)!;
    const params = { color: PALETTE[name] ?? 0xcfc8be, lightMap: lm, lightMapIntensity: LM_RANGE * Math.PI * LM_EXPOSURE * lmScale };
    const m = id === 'house' ? new THREE.MeshLambertMaterial(params) : new THREE.MeshBasicMaterial(params);
    if (name === 'floor-wood') Object.assign(m, { map: floorTexLm, color: new THREE.Color(0xffffff), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    if (name === 'floor-wood' && id === 'house') m.defines = { ...m.defines, WOOD_FLOOR: 1 };
    shadeBaked(m, dimming);
    baked.set(name, m); return m;
  };
  const toonFor = (name: string) => {
    const key = id === 'street' && name === 'color-white' ? 'street-white' : name;
    if (mats.has(key)) return mats.get(key)!;
    let m: THREE.Material;
    if (GLASS.test(name)) m = glass;
    else if (name === 'floor-wood') m = new THREE.MeshToonMaterial({ map: floorTex, gradientMap: gradient(), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    else if (name === 'Site_Mat') m = asphaltMat;
    else if (name === 'color-green') m = new THREE.MeshToonMaterial({ map: grassTex, color: 0xdfe6d6, gradientMap: gradient() });
    else if (name === 'Emissive') m = new THREE.MeshBasicMaterial({ color: PALETTE.Emissive });
    else if (key === 'street-white') m = new THREE.MeshToonMaterial({ color: 0xe2d8cc, gradientMap: gradient() });
    else m = new THREE.MeshToonMaterial({ color: PALETTE[name] ?? 0xcfc8be, gradientMap: gradient() });
    mats.set(key, m); return m;
  };
  const geos: THREE.BufferGeometry[] = [];
  const boundaries: THREE.BufferGeometry[] = [], cameraOnly: THREE.BufferGeometry[] = [];
  const extra: [THREE.Object3D, THREE.Object3D][] = [];
  const stuccoInitMap = (mats.get('stucco_tex_holder') as THREE.MeshBasicMaterial | undefined)?.map ?? null;

  root.traverse(o => {
    const mesh = o as THREE.Mesh; if (!mesh.isMesh) return;
    if (mesh.userData.keepMat) {
      if (mesh.userData.noCollide) return;
      const p = mesh.geometry.attributes.position, wp = new Float32Array(p.count * 3), v = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld); wp[i * 3] = v.x; wp[i * 3 + 1] = v.y; wp[i * 3 + 2] = v.z; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(wp, 3));
      if (mesh.geometry.index) g.setIndex(mesh.geometry.index.clone());
      // 天台、参道、河岸等地的隐形边界只拦人物，让镜头可以退到栏杆外。
      const target = mesh.userData.cameraOnly ? cameraOnly
        : place?.profile === 'outdoor' && mesh.material instanceof THREE.Material && !mesh.material.visible ? boundaries : geos;
      target.push(g.index ? g.toNonIndexed() : g); return;
    }
    let inHouse = false; for (let q: THREE.Object3D | null = mesh; q; q = q.parent) if (q.userData.house) { inHouse = true; break; }
    const isBaked = !!lm && inHouse && !!mesh.geometry.attributes.uv;
    const src = mesh.material as THREE.Material;
    const name = (src.name || 'none').replace(/\.\d+$/, '');
    // 原烘焙网格省略了法线。室内需要它们接收人物和窗框的实时阴影。
    if (id === 'house' && isBaked && !mesh.geometry.attributes.normal) mesh.geometry.computeVertexNormals();
    const isGlass = GLASS.test(name);
    const isStreetWin = id === 'street' && !inHouse && isGlass;

    let wallPart: THREE.BufferGeometry | null = null;
    if (isStreetWin) {
      // 街道外围建筑窗户：实心傍晚反光/暖灯窗格，彻底消灭空心白模穿帮！
      mesh.geometry = boxUV(mesh, 0.24);
    } else if (id === 'street' && !isBaked && !isGlass && name !== 'Emissive') {
      if (name === 'color-green' || name === 'Site_Mat') {
        const [h, v] = splitVertical(mesh, 0.55); mesh.geometry = h; wallPart = v;
      } else mesh.geometry = boxUV(mesh, 0.32);
    }

    const p = mesh.geometry.attributes.position, wp = new Float32Array(p.count * 3), v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld); wp[i * 3] = v.x; wp[i * 3 + 1] = v.y; wp[i * 3 + 2] = v.z; }
    if (name === 'floor-wood' || (!isBaked && (name === 'Site_Mat' || name === 'color-green'))) {
      const uv = new Float32Array(p.count * 2);
      const uvScale = name === 'Site_Mat' ? 0.35 : 1.0;
      for (let i = 0; i < p.count; i++) { uv[i * 2] = wp[i * 3] * uvScale; uv[i * 2 + 1] = wp[i * 3 + 2] * uvScale; }
      mesh.geometry.setAttribute(isBaked ? 'uv1' : 'uv', new THREE.BufferAttribute(uv, 2));
    }

    if (isStreetWin) {
      mesh.material = streetWinMat;
      mesh.castShadow = false; mesh.receiveShadow = true;
    } else {
      mesh.material = isBaked && !isGlass ? bakedFor(name) : toonFor(name);
      mesh.castShadow = !isGlass; mesh.receiveShadow = true;
      if (id === 'street' && !isBaked && !isGlass && name !== 'Emissive' && name !== 'color-green' && name !== 'Site_Mat') {
        const k = 'tex:' + name;
        if (!mats.has(k)) {
          const m0 = mesh.material as THREE.MeshToonMaterial;
          const m1 = m0.clone();
          m1.map = stuccoInitMap;
          finishStreet(m1, 'wall');
          stuccoMats.push(m1);
          mats.set(k, m1);
        }
        mesh.material = mats.get(k)!;
      }
    }

    if (wallPart) {
      const wm = new THREE.Mesh(wallPart, retainMat);
      wm.castShadow = wm.receiveShadow = true; wm.matrixAutoUpdate = false; wm.matrix.copy(mesh.matrix); wm.userData.keepMat = true; wm.userData.noCollide = true;
      extra.push([mesh.parent!, wm]);
      const p2 = wallPart.attributes.position, w2 = new Float32Array(p2.count * 3), v2 = new THREE.Vector3();
      for (let i = 0; i < p2.count; i++) { v2.fromBufferAttribute(p2, i).applyMatrix4(mesh.matrixWorld); w2[i * 3] = v2.x; w2[i * 3 + 1] = v2.y; w2[i * 3 + 2] = v2.z; }
      const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.BufferAttribute(w2, 3)); geos.push(g2);
    }

    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(wp, 3));
    if (mesh.geometry.index) g.setIndex(mesh.geometry.index.clone());
    geos.push(g.index ? g.toNonIndexed() : g);
  });
  for (const [par, o] of extra) par.add(o);

  if (id === 'street') {
    // 从门廊和车站看出去，街尾接到下一排屋顶。最近的建筑也在街区边界之外。
    const blocks = skyline(78, 34, .83, 0, 0, 0, 'street');
    blocks.position.set(-2, 0, -4);
    root.add(blocks);
    const groundTex = asphaltFallback();
    groundTex.repeat.set(90, 90);
    const groundMat = new THREE.MeshToonMaterial({ map: groundTex, color: 0xb8b2bc, gradientMap: gradient() });
    wetAsphalt(groundMat, rain);
    finishStreet(groundMat, 'asphalt');
    loadInterludeTex('street_asphalt', groundTex, {
      repeat: [90, 90],
      onReady: t => { groundMat.map = t; groundMat.needsUpdate = true; },
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(360, 360), groundMat);
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.025; ground.receiveShadow = true; root.add(ground);
    const gp = new THREE.BufferGeometry(); gp.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-180, -0.025, -180, -180, -0.025, 180, 180, -0.025, 180, -180, -0.025, -180, 180, -0.025, 180, 180, -0.025, -180]), 3)); geos.push(gp);
  }
  const merged = BufferGeometryUtils.mergeGeometries(geos.concat(boundaries), false)!;
  const bvh = new MeshBVH(merged);
  const cameraBvh = boundaries.length || cameraOnly.length ? new MeshBVH(BufferGeometryUtils.mergeGeometries(geos.concat(cameraOnly))!) : bvh;
  merged.boundsTree = bvh as any;
  const collider = new THREE.Mesh(merged, new THREE.MeshBasicMaterial({ visible: false }));
  if (place && (id === 'konbini' || id === 'arcade' || id === 'shotengai')) groupFixtures(place);
  // 纯装饰在碰撞体和相机遮挡网格完成后再添加。
  let animate: HomeScene['animate'];
  if (id === 'street' || id === 'subway' || id === 'konbini') animate = buildCityLife(id, place?.root ?? root);
  else if (id === 'house' || id === 'up') animate = buildRoomLife(id, root, rain);
  else if (place && (id === 'beach' || id === 'river' || id === 'shrine')) animate = buildWaterside(id, place.root);
  return { root, bvh, cameraBvh, collider, place, extras, bedroom, dimming, rain, animate };
}

// 只处理三处室内/商店街直接挂载的静态陈设。保留门、机台内部、玻璃与玩法引用对象。
// 碰撞网格已在合批前生成。按位置分段，避免长街上远处的家具全被一起提交。
function groupFixtures({ root, objs }: Place) {
  const batches = new Map<string, THREE.Mesh<THREE.BufferGeometry, THREE.Material>[]>();
  const dynamic = new Set(Object.values(objs));
  for (const o of root.children) {
    if (!(o instanceof THREE.Mesh) || o instanceof THREE.InstancedMesh || o.children.length || dynamic.has(o)) continue;
    const m = o.material;
    if (!o.visible || !m.visible || m.transparent || o.name || !(m instanceof THREE.MeshToonMaterial)) continue;
    const key = [m.uuid, o.castShadow, o.receiveShadow, !!o.geometry.index, Math.floor(o.position.z / 10)].join('/');
    const batch = batches.get(key) ?? [];
    batch.push(o); batches.set(key, batch);
  }
  for (const batch of batches.values()) {
    if (batch.length < 4) continue;
    const merged = BufferGeometryUtils.mergeGeometries(batch.map(o => o.geometry.clone().applyMatrix4(o.matrix)));
    const first = batch[0];
    const mesh = new THREE.Mesh(merged, first.material);
    mesh.castShadow = first.castShadow; mesh.receiveShadow = first.receiveShadow;
    root.remove(...batch); root.add(mesh);
  }
}
