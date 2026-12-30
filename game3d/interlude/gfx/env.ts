// 间章的场景材质与加载：烘焙好的网格 + 分层光照贴图（天光/阳光反弹/灯光/夏日祭），运行时按时段混合。
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { MeshBVH } from 'three-mesh-bvh';
import { COMMON, ENV_FRAG, ENV_VERT } from './glsl';
import { again, grab } from '../../../core/net';
import { share } from './free';

export const BASE = import.meta.env.BASE_URL + 'interlude/';
export type Tier = 'high' | 'medium' | 'low';
export const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const V3 = THREE.Vector3;

const dummyDepth = () => { const t = new THREE.DepthTexture(1, 1); t.compareFunction = THREE.LessEqualCompare; t.minFilter = t.magFilter = THREE.LinearFilter; return t; };
const dummyCube = () => new THREE.WebGLCubeRenderTarget(1).texture;
/** 全局光照状态：所有材质共享同一组 uniform 对象 */
export const U: Record<string, THREE.IUniform> = {
  uSunDir: { value: new V3(-.7, .5, .5).normalize() }, uSunCol: { value: new THREE.Color(0, 0, 0) }, uSkyCol: { value: new THREE.Color(1, 1, 1) }, uGroundCol: { value: new THREE.Color(.3, .3, .3) },
  uFogCol: { value: new THREE.Color() }, uFogSun: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uZen: { value: new THREE.Color() }, uFog: { value: new THREE.Vector4(0, 0, 0, 1) },
  uTime: { value: 0 }, uWet: { value: 0 }, uLampK: { value: 1 }, uFestK: { value: 0 }, uEnvK: { value: 0 }, uEmitK: { value: 1 }, uWind: { value: 1 },
  uShadow: { value: dummyDepth() }, uShadowM: { value: new THREE.Matrix4() }, uShadowTx: { value: 1 / 2048 }, uShadowK: { value: 0 },
  uShadowC: { value: dummyDepth() }, uShadowCM: { value: new THREE.Matrix4() }, uShadowCK: { value: 0 },
  uPool: { value: new THREE.Vector4(0, 2, 0, 1) }, uPoolC: { value: new THREE.Color(1, .74, .46) }, uPoolK: { value: 0 },
  uBlob: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 0)) },
  uEnv: { value: dummyCube() }, uBoxA: { value: new V3() }, uBoxB: { value: new V3() }, uBoxP: { value: new V3() }, uBoxK: { value: 0 }, /** 换探头时的上一张，淡出用 */ uEnv2: { value: dummyCube() }, uBoxA2: { value: new V3() }, uBoxB2: { value: new V3() }, uBoxP2: { value: new V3() }, uBoxK2: { value: 0 }, uEnvMix: { value: 0 }, uSpecAA: { value: 1 },
};

// ---------- 贴图 ----------
const texLoader = new THREE.TextureLoader(); const texCache = new Map<string, Promise<THREE.Texture>>();
let tierNow: Tier = 'high', aniso = 8, matScale = 1; export function setTier(t: Tier) { tierNow = t; aniso = t === 'high' ? 8 : t === 'medium' ? 4 : 2; matScale = t === 'low' ? .5 : 1; }
/** 贴图按画质分开记：流畅档的是缩小过的，换档以后不能接着用 */
const texKey = (file: string) => tierNow + '/' + file;
/** 换完画质，把别的档位的贴图放掉 */
export function dropTex() { for (const [k, p] of texCache) if (!k.startsWith(tierNow + '/')) { texCache.delete(k); void p.then(t => { texDone.delete(t); t.dispose(); }, () => {}); } }
async function downscale(tex: THREE.Texture, max: number) {
  const im = tex.image as HTMLImageElement; if (!im || im.width <= max) return tex;
  const c = document.createElement('canvas'); c.width = max; c.height = Math.round(im.height * max / im.width); c.getContext('2d')!.drawImage(im, 0, 0, c.width, c.height); tex.image = c as any; return tex;
}
function loadTex(file: string, srgb: boolean, clamp = false, mip = true, max = 0) {
  const key = texKey(file); let p = texCache.get(key);
  if (!p) {
    p = again(() => texLoader.loadAsync(BASE + file)).then(async t => {
      t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.flipY = false;
      t.generateMipmaps = mip; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.anisotropy = mip ? aniso : 1; if (max) await downscale(t, max); t.needsUpdate = true; return t;
    }).catch(e => {   // 试了几次还是没下来：材质贴图用纯色顶上（树叶和贴纸就先不画），烘焙光照不能缺，往外报
      if (!file.startsWith('mat/')) throw e; texCache.delete(key); return /leaf|decals/.test(file) ? flat(0, 0, 0, 0) : srgb ? flat(210, 205, 198) : FLATN;
    });
    texCache.set(key, p); p.then(t => { if (file.startsWith('mat/')) texDone.add(t); }, () => texCache.delete(key));   // 没下来的不记着，下次重新下
  }
  return p;
}
const flat = (r: number, g: number, b: number, a = 255) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, a]), 1, 1); t.needsUpdate = true; return t; };
const WHITE = flat(255, 255, 255), FLATN = flat(128, 128, 200), BLACK = flat(0, 0, 0);
const texDone = new Set<THREE.Texture>(); share(() => [...texDone, WHITE, FLATN, BLACK]);

// ---------- 材质 ----------
const WETTABLE = new Set(['asphalt', 'concrete', 'paver', 'cobble', 'stonewall', 'roof', 'deck', 'brick', 'metal', 'corrugated', 'dirt', 'decal', 'rock', 'plain', 'terrazzo', 'sand']);
/** 室外这些料做的多是横梁、枝干、石头、摆件：贴到镜头跟前时淡掉，不会糊满屏幕。墙和地面不算，淡了会露出后面的空洞 */ const THIN = new Set(['concrete', 'wood', 'bark', 'rock', 'metal', 'plain', 'plush', 'leather', 'fabric', 'paper']);
const FUZZ = new Set(['plush', 'fabric']); const NOTEX = new Set(['emit', 'glass', 'mirror', 'plain0']);
export interface LmSet { sky: THREE.Texture; sun: THREE.Texture; lamp: THREE.Texture; fest: THREE.Texture | null; r: THREE.Vector4; }
export async function envMaterial(name: string, lm: LmSet | null, outdoor: boolean, planar?: string) {
  const b = name.split('.')[0]; const def: Record<string, any> = { UV0: '32.0', SOFT: outdoor ? '1.6' : '2.6' }; if (outdoor) def.OUTDOOR = 1; const u: Record<string, any> = { ...U };
  const atlas = b === 'decal' || b === 'decal_e', noLm = ['emit', 'decal_e', 'screen', 'glass', 'leaf', 'water', 'cloth_a'].includes(b) || !lm;
  let map: THREE.Texture | null = null, nrm: THREE.Texture | null = null;
  if (b === 'mirror') def.MIRROR = 1; else if (b === 'glass') def.GLASS = 1; else if (b === 'emit') { /* 纯色 */ } else if (b === 'water') { def.WATER = 1; nrm = await loadTex('mat/water_n.webp', false); }
  else if (atlas) { map = await loadTex('mat/decals.webp', true, true); def.CUT = 1; }
  else if (b === 'leaf') map = await loadTex('mat/leaf_c.webp', true, true);
  else if (b === 'cloth_a') [map, nrm] = await Promise.all([loadTex('mat/fabric_c.webp', true), loadTex('mat/fabric_n.webp', false)]);
  else if (!NOTEX.has(b)) [map, nrm] = await Promise.all([loadTex(`mat/${b}_c.webp`, true, false, true, matScale < 1 ? 512 : 0), loadTex(`mat/${b}_n.webp`, false, false, true, matScale < 1 ? 512 : 0)]);
  if (map) { def.MAP = 1; u.uMap = { value: map }; } if (nrm) { if (b !== 'water') def.NRM = 1; u.uNrm = { value: nrm }; }
  if (b === 'emit' || b === 'decal_e' || b === 'screen') def.EMIT = 1; if (b === 'leaf') { def.LEAF = 1; def.CUT = 1; } if (b === 'cloth_a') def.CLOTH = 1; if (b === 'metal') def.METAL = 1; if (FUZZ.has(b)) def.FUZZ = 1;
  if (noLm) { if (!def.EMIT) u.uCube = { value: Array.from({ length: 6 }, () => new THREE.Color(.3, .3, .3)) }; }
  else { def.LM = 1; u.uLmSky = { value: lm!.sky }; u.uLmSun = { value: lm!.sun }; u.uLmLamp = { value: lm!.lamp }; u.uLmR = { value: lm!.r }; if (lm!.fest) { def.FEST = 1; u.uLmFest = { value: lm!.fest }; } }
  if (outdoor && WETTABLE.has(b)) def.WETTABLE = 1;
  if (outdoor && THIN.has(b)) def.NEAR = 1;
  let frag = ENV_FRAG; if (planar) { def.PLANAR = 1; frag = frag.replace('PLANAR_CODE', planar); u.uPlanar = PL.uPlanar; u.uPlanarM = PL.uPlanarM; u.uPlanarK = PL.uPlanarK; u.uPlanarY = PL.uPlanarY; frag = 'uniform sampler2D uPlanar; uniform mat4 uPlanarM; uniform float uPlanarK, uPlanarY;\n' + frag; }
  const m = new THREE.ShaderMaterial({ name, defines: def, uniforms: u, vertexShader: ENV_VERT, fragmentShader: COMMON + frag, side: ['leaf', 'cloth_a', 'glass', 'decal', 'decal_e'].includes(b) ? THREE.DoubleSide : THREE.FrontSide });
  if (b === 'glass' || b === 'water') { m.transparent = true; m.depthWrite = false; } if (atlas) { m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -2; }
  return m;
}
/** 平面反射（湿路面、地铁站、游戏厅的亮地板） */
export const PL: Record<string, THREE.IUniform> = { uPlanar: { value: BLACK }, uPlanarM: { value: new THREE.Matrix4() }, uPlanarK: { value: 0 }, uPlanarY: { value: 0 } };
export const PLANAR_GLSL = `if (uPlanarK > 0. && ng.y > .9 && abs(vW.y - uPlanarY) < .12) { vec4 pp = uPlanarM * vec4(vW, 1.); vec2 pu = pp.xy / pp.w + (n.xz - ng.xz) * .06; float bl = rough * 5.; vec3 pr = textureLod(uPlanar, pu, bl).rgb; er = mix(er, pr, uPlanarK * smoothstep(.6, .3, rough)); }`;

// ---------- 光照探针 ----------
interface ProbeGrid { x0: number; z0: number; dx: number; dz: number; nx: number; nz: number; y: number; data: Record<string, Float32Array>; }
const b64 = (s: string) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
const PASSES = ['sky', 'sun', 'lamp', 'fest'] as const;
/** 当前时段下每一层光的颜色 */
export const layerK = { sky: new THREE.Color(1, 1, 1), sun: new THREE.Color(0, 0, 0), lamp: 1, fest: 0 };

export interface AreaJson { id: string; outdoor: boolean; sun: number[]; passes: Record<string, number>; spots: Record<string, [number, number, number]>; meta: any; trees: any[]; grass: any[]; lights: any[]; probes: any[]; dyn: Record<string, any>; }
export class AreaScene {
  root = new THREE.Group(); statics: THREE.Mesh[] = []; dyn: Record<string, THREE.Object3D> = {}; bvh: MeshBVH | null = null; /** 天花板、墙板、柜子的大面：不挡人，只挡镜头 */ ceil: MeshBVH | null = null; colGeo: THREE.BufferGeometry | null = null; grids: ProbeGrid[] = []; box = new THREE.Box3(); disposables: { dispose(): void }[] = [];
  spots: Record<string, THREE.Vector3> = {};
  constructor(public json: AreaJson) { for (const [k, v] of Object.entries(json.spots)) this.spots[k] = new V3(...v); }
  /** p 点的 6 向环境光（已按时段混合），写进 out */
  sampleProbe(p: THREE.Vector3, out: THREE.Color[]) {
    let g: ProbeGrid | null = null, bd = 1e9;
    for (const q of this.grids) { const ex = Math.max(q.x0 - p.x, 0, p.x - q.x0 - q.dx * (q.nx - 1)), ez = Math.max(q.z0 - p.z, 0, p.z - q.z0 - q.dz * (q.nz - 1)), dy = Math.abs(p.y - q.y) * 3; const d = ex + ez + dy; if (d < bd) { bd = d; g = q; } }
    for (const c of out) c.setRGB(0, 0, 0); if (!g) { for (const c of out) c.copy(U.uSkyCol.value); return; }
    const fx = Math.min(g.nx - 1.001, Math.max(0, (p.x - g.x0) / g.dx)), fz = Math.min(g.nz - 1.001, Math.max(0, (p.z - g.z0) / g.dz)); const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
    const w = [(1 - u) * (1 - v), u * (1 - v), (1 - u) * v, u * v], id = [j * g.nx + i, j * g.nx + i + 1, (j + 1) * g.nx + i, (j + 1) * g.nx + i + 1];
    for (const ps of PASSES) {
      const d = g.data[ps]; if (!d) continue; const c = ps === 'sky' ? layerK.sky : ps === 'sun' ? layerK.sun : null, k = ps === 'lamp' ? layerK.lamp : ps === 'fest' ? layerK.fest : 1; if (!c && !k) continue;
      for (let a = 0; a < 4; a++) for (let f = 0; f < 6; f++) { const o = (id[a] * 6 + f) * 3; out[f].r += d[o] * w[a] * (c ? c.r : k); out[f].g += d[o + 1] * w[a] * (c ? c.g : k); out[f].b += d[o + 2] * w[a] * (c ? c.b : k); }
    }
  }
  dispose() { this.root.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (Array.isArray(m.material) ? m.material : [m.material]).forEach(q => q.dispose()); } }); this.disposables.forEach(d => d.dispose()); this.root.removeFromParent(); }
}
const tmpP = new V3();
/** 会动的物体：每次画之前按自己的位置取探针 */
export function probeLit(mesh: THREE.Mesh, area: () => AreaScene | null) {
  const m = mesh.material as THREE.ShaderMaterial; if (!m.uniforms?.uCube) return; let last = -1; const lp = new V3(1e9, 0, 0);
  // 好几件东西会共用一份材质（一街的伞、娃娃机里的玩偶）：光要各记各的，画自己之前换上，不然别人一动，自己跟着闪一下
  const cube = (m.uniforms.uCube.value as THREE.Color[]).map(c => c.clone());
  mesh.onBeforeRender = () => { const a = area(); if (!a) return; mesh.getWorldPosition(tmpP); const v = lightVersion.v; if (last !== v || lp.distanceToSquared(tmpP) > .01) { a.sampleProbe(tmpP, cube); lp.copy(tmpP); last = v; } m.uniforms.uCube.value = cube; m.uniformsNeedUpdate = true; };
}
export const lightVersion = { v: 0 };

/** 看得见、碰撞却缩进去了的几段墙：[x0, y0, z0, x1, y1, z1]，读场景时补成实心的 */
const SOLID: Record<string, number[][]> = {
  crema: [[-4.8, 0, -1.5, -3.35, 2.5, 1.5]],
  house: [[7.87, 0, -8.95, 8.35, 2.8, -6.3]],
  gugu: [[-5.66, 0, 3.95, -2.05, 3, 4.8]],
};
function extra(g: THREE.BufferGeometry, L: number[][]) {
  const p = Array.from(g.attributes.position.array), ix = Array.from(g.index!.array); for (const [a, b, c, d, e, f] of L) { const n = p.length / 3; for (let i = 0; i < 8; i++) p.push(i & 1 ? d : a, i & 2 ? e : b, i & 4 ? f : c); for (const [q, r, s, t] of [[0, 2, 3, 1], [4, 5, 7, 6], [0, 4, 6, 2], [1, 3, 7, 5], [2, 6, 7, 3], [0, 1, 5, 4]]) ix.push(n + q, n + r, n + s, n + q, n + s, n + t); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); o.setIndex(ix); return o;
}
/** 挡镜头用的大面：天花板，和没给碰撞的墙板、柜子（碰撞网格是简化过的盒子，镜头会从缝里钻进柜子或墙里）。
 *  细的、软的不算：横梁、栏杆、布帘、叶子、玻璃、贴纸 */
const SOFT = /glass|lea|foliage|grass|flower|beam|glow|halo|decal|water|fabric|plush|cloth|paper/;
function blockers(ms: THREE.Mesh[], outdoor: boolean) {
  const out: number[] = []; const a = new V3(), b = new V3(), c = new V3(), n = new V3(), e = new V3();
  for (const m of ms) { const g = m.geometry, p = g.attributes.position, ix = g.index; if (!p) continue; const N = ix ? ix.count : p.count, soft = SOFT.test(m.name), rock = outdoor && /^rock/.test(m.name);
    for (let i = 0; i < N; i += 3) { const at = (v: THREE.Vector3, k: number) => v.fromBufferAttribute(p, ix ? ix.getX(i + k) : i + k).applyMatrix4(m.matrixWorld); at(a, 0); at(b, 1); at(c, 2); n.subVectors(b, a).cross(e.subVectors(c, a)); const L = n.length(); if (rock && n.y < .9 * L) { out.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z); continue; } if (L < .5) continue;
      const top = a.y > 1.9 && L > 1.6 && n.y < -.7 * L, side = !soft && n.y < .9 * L && L / Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) > .36; if (top || side) out.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z); } }
  if (!out.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(out), 3)); return new MeshBVH(g);
}

export async function loadArea(id: string, tier: Tier): Promise<AreaScene> {
  const [json, g] = await Promise.all([grab(`${BASE}areas/${id}.json`).then(r => r.json()) as Promise<AreaJson>, again(() => gltf.loadAsync(`${BASE}areas/${id}.glb`))]);
  const A = new AreaScene(json); const ps = json.passes; const max = tier === 'high' ? 0 : tier === 'medium' ? 2048 : 1024;
  const lt = async (p: string) => { if (!(p in ps)) return null; const f = `areas/${id}_${p}.webp`, k = texKey(f), t = await loadTex(f, false, true, false, max); texCache.delete(k); A.disposables.push(t); return t; };
  const [sky, sun, lamp, fest] = await Promise.all(PASSES.map(lt));
  const lm: LmSet = { sky: sky ?? WHITE, sun: sun ?? BLACK, lamp: lamp ?? BLACK, fest, r: new THREE.Vector4(ps.sky ?? 1, ps.sun ?? 0, ps.lamp ?? 0, ps.fest ?? 0) };
  const cache = new Map<string, Promise<THREE.ShaderMaterial>>(); const planar: string[] = json.meta?.planar ?? []; const jobs: Promise<void>[] = [];
  g.scene.updateMatrixWorld(true);
  const nodes = [...g.scene.children];
  for (const n of nodes) {
    if (n.name === 'col') {
      const geos: THREE.BufferGeometry[] = []; n.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { const q = m.geometry.clone(); const p = q.attributes.position, f = new Float32Array(p.count * 3), v = new V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); v.toArray(f, i * 3); } const o2 = new THREE.BufferGeometry(); o2.setAttribute('position', new THREE.BufferAttribute(f, 3)); o2.setIndex(q.index); geos.push(o2); } });
      if (geos[0]) { const g = SOLID[id] ? extra(geos[0], SOLID[id]) : geos[0]; A.colGeo = g; A.bvh = new MeshBVH(g); } continue;
    }
    const isDyn = /^dyn/.test(n.name); const holder = isDyn ? new THREE.Group() : A.root;
    if (isDyn) { const nm = n.name.replace(/^dyn[_:]?/, ''), dj = json.dyn[nm] ?? { at: [0, 0, 0], ry: 0, visible: false }; holder.name = nm; holder.position.set(...(dj.at as [number, number, number])); holder.rotation.y = dj.ry * Math.PI / 180; holder.visible = dj.visible; Object.assign(holder.userData, dj); A.dyn[nm] = holder; A.root.add(holder); holder.updateMatrixWorld(true); }
    const inv = holder.matrixWorld.clone().invert();
    const meshes: THREE.Mesh[] = []; n.traverse(o => { if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh); });
    for (const m of meshes) {
      const mn = (m.material as THREE.Material).name, key = mn + (isDyn ? '|' + holder.name : ''); const mat = m.matrixWorld.clone(); if (isDyn) mat.premultiply(inv);
      m.removeFromParent(); mat.decompose(m.position, m.quaternion, m.scale); m.updateMatrix(); if (!isDyn) { m.matrixAutoUpdate = false; A.statics.push(m); } holder.add(m); m.name = mn;
      if (!cache.has(key)) cache.set(key, envMaterial(mn, isDyn ? null : lm, json.outdoor, planar.includes(mn) && !isDyn ? PLANAR_GLSL : undefined));
      jobs.push(cache.get(key)!.then(x => { m.material = x; if (x.uniforms.uCube) probeLit(m, () => A); }));
    }
  }
  for (const q of json.probes) { const data: Record<string, Float32Array> = {}; for (const [k, d] of Object.entries(q.data as Record<string, { r: number; b: string }>)) { const u = b64(d.b), f = new Float32Array(u.length); for (let i = 0; i < u.length; i++) { const t = u[i] / 255; f[i] = t * t * d.r; } data[k] = f; } A.grids.push({ ...q, data }); }
  await Promise.all(jobs); A.root.updateMatrixWorld(true); A.box.setFromObject(A.root); A.ceil = blockers(A.statics, json.outdoor); return A;
}
