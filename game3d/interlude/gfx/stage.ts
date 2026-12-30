// 舞台：渲染器 + 当前区域 + 阴影图 + 反射 + 后期。上层（main.ts）只管走路和玩法。
import * as THREE from 'three';
import type { SkyMode } from '../outdoor/state';
import { at, bowK, clock, rainK, type Clock } from '../outdoor/clock';
import { AreaScene, PL, U, loadArea, lightVersion, setTier, layerK, type Tier } from './env';
import { Sky, LOOKS, lookAt, type Look, type LookKey } from './sky';
import { Post } from './post';
import { Fx, TOP } from './fx';
import { freeShared, share } from './free';

const depthMat = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }); share(() => [depthMat]);
const OFF_SUN = new THREE.Color(0, 0, 0), OFF_FOG = new THREE.Vector4(0, 0, 0, 1);
/** 没有窗户的地方：几点进去都是同一套灯光 */
const SEALED = new Set(['subway', 'arcade', 'backstage', 'base', 'cell', 'lab', 'terminus']);
/** 有窗户的室内：白天太阳进来了，屋里的灯也还开着，不低于傍晚那么亮 */
const ROOM = .75;
export class Stage {
  renderer: THREE.WebGLRenderer; scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(46, 1, .06, 400); sky = new Sky(); post: Post; fx: Fx; area: AreaScene | null = null; mode: SkyMode = 'dusk'; scale = 1;
  /** 旧式卡通/漫反射材质（牌、饰品）用的普通灯 */ hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1); key = new THREE.DirectionalLight(0xffffff, 1);
  private sun = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 200); private sunRT: THREE.WebGLRenderTarget; private charCam = new THREE.OrthographicCamera(-2, 2, 2, -2, .1, 30); private charRT: THREE.WebGLRenderTarget; private topRT: THREE.WebGLRenderTarget; casters: THREE.Object3D[] = []; private cubes: THREE.WebGLCubeRenderTarget[]; /** 现在用的是哪张 */ private front = 0; /** 下一面要拍哪面；-1 = 没在拍 */ private face = -1; private cubeCam: THREE.CubeCamera; private plRT: THREE.WebGLRenderTarget | null = null; private plCam = new THREE.PerspectiveCamera();
  private noCube = U.uEnv.value; private refl: { p: number[]; a?: number[]; b?: number[] }[] = []; private reflI = -1; private B = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
  constructor(public host: HTMLElement, public tier: Tier) {
    setTier(tier); const r = this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', stencil: false, depth: false }); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.setPixelRatio(1); r.autoClear = true; r.info.autoReset = false;
    r.domElement.addEventListener('webglcontextrestored', () => this.redraw()); host.appendChild(r.domElement); Object.assign(r.domElement.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', display: 'block', touchAction: 'none' });
    this.post = new Post(r, tier); const n = tier === 'high' ? 4096 : tier === 'medium' ? 2048 : 1024; this.sunRT = this.depthRT(n); this.charRT = this.depthRT(tier === 'low' ? 512 : 1024); U.uShadow.value = this.sunRT.depthTexture; U.uShadowTx.value = 1 / n; U.uShadowC.value = this.charRT.depthTexture;
    this.cubes = [0, 1].map(() => new THREE.WebGLCubeRenderTarget(tier === 'high' ? 256 : 128, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter })); this.cubeCam = new THREE.CubeCamera(.05, 300, this.cubes[0]); U.uEnvK.value = U.uEnvMix.value = 0;
    this.wipe(this.sunRT, this.charRT);
    this.topRT = new THREE.WebGLRenderTarget(1024, 1024, { generateMipmaps: false }); this.topRT.depthTexture = new THREE.DepthTexture(1024, 1024, THREE.UnsignedIntType); this.topRT.depthTexture.minFilter = this.topRT.depthTexture.magFilter = THREE.NearestFilter; this.wipe(this.topRT); TOP.uTop.value = this.topRT.depthTexture;
    this.fx = new Fx(tier); this.sky.bakeClouds(r, tier === 'low' ? 1024 : 2048); this.scene.add(this.sky.mesh, this.fx.root, this.hemi, this.key, this.key.target); this.resize();
  }
  private depthRT(n: number) { const t = new THREE.WebGLRenderTarget(n, n, { depthBuffer: true, generateMipmaps: false }); const d = new THREE.DepthTexture(n, n, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; t.depthTexture = d; return t; }
  private wipe(...L: THREE.WebGLRenderTarget[]) { const r = this.renderer; for (const t of L) { r.setRenderTarget(t); r.clear(); } r.setRenderTarget(null); }
  /** 显卡重置、休眠唤醒以后：只画过一次的那几张（云、影子、屋顶高度、反射、台下的观众）都空了，照原样重画。每帧都画的不用管 */
  private redraw() { const r = this.renderer, a = this.area; this.wipe(this.sunRT, this.charRT, this.topRT); this.sky.bakeClouds(r, this.tier === 'low' ? 1024 : 2048); this.fx.redraw(r); if (!a) return; if (a.json.outdoor) this.drawTop(); this.drawSun(); this.reflI = this.face = -1; U.uEnvK.value = U.uEnvMix.value = 0; }
  resize() { const w = this.host.clientWidth || innerWidth, h = this.host.clientHeight || innerHeight; const cap = this.tier === 'high' ? 2 : this.tier === 'medium' ? 1.5 : 1; const pr = Math.min(devicePixelRatio || 1, cap) * this.scale; this.renderer.setSize(w * pr, h * pr, false); this.post.setSize(w * pr, h * pr); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
  async load(id: string) { return loadArea(id, this.tier); }
  /** 换区域：布光、画太阳阴影、拍反射 */
  setArea(a: AreaScene, mode: SkyMode) { if (this.area && this.area !== a) this.scene.remove(this.area.root); this.area = a; this.veil = a.json.id === 'car' ? 0 : 1; this.scene.add(a.root); this.refl = a.json.meta.refl ?? [{ p: [0, 1.6, 0] }]; this.reflI = this.face = -1; if (a.json.outdoor) this.drawTop(); this.light(mode); this.fx.setArea(a, this.renderer); this.fx.light(mode); }
  /** 现在几点（World 每次写进来）；测试和小游戏直接调 light() */ now: Clock = clock(); private extra: Partial<Look> | undefined; private lastSun = false; private flowT = 0; private flowN = 0;
  /** 这个区域在某个时段该是什么样：区域自己的微调和曝光都算进去 */
  private get(k: LookKey): Look { const m = this.area!.json.meta, near: Partial<Record<LookKey, LookKey[]>> = { dawn: ['dawn', 'morning', 'dusk'], morning: ['morning', 'day', 'dusk'], day: ['day', 'dusk'], wet: ['wet', 'night'] }, L = { ...LOOKS[k], ...(m.look?.[k] ?? m.look?.all) } as Look; const e = m.exp ? typeof m.exp === 'number' ? m.exp : (near[k] ?? [k]).map(x => m.exp[x]).find(x => x !== undefined) ?? 1 : 1, up = this.area!.json.outdoor ? 1 : k === 'day' ? 1.16 : k === 'morning' ? 1.08 : 1; const E = e * up; return E === 1 ? L : { ...L, grade: { ...L.grade, exp: L.grade.exp * E } }; }
  /** 外面的光透进来多少：车厢在隧道里是 0，钻出地面慢慢到 1 */ private veil = 1;
  shade(k: number) { if (Math.abs(k - this.veil) < .004) return; this.veil = k; this.put(); }
  private put() {
    const a = this.area!, m = a.json.meta, L0 = { ...(SEALED.has(a.json.id) ? this.get('night') : lookAt(this.now, k => this.get(k))) } as Look; if (!a.json.outdoor) { L0.lamp = Math.max(L0.lamp, ROOM); L0.emit = Math.max(L0.emit, .8); }
    this.sky.apply({ ...L0, ...this.extra }, { sun: a.json.sun, interior: !a.json.outdoor, noSun: m.noSun, fog: m.fog, lamp: m.lampK, bow: bowK(this.now) }); this.post.setGrade(this.sky.look); this.fx.weather(rainK(this.now), this.now.w === 'fest' && this.now.t > at(19, 20) && this.now.t < at(22, 40));
    if (this.veil < 1) { U.uSunCol.value.multiplyScalar(this.veil); U.uSkyCol.value.multiplyScalar(.25 + .75 * this.veil); layerK.sun.copy(U.uSunCol.value); layerK.sky.copy(U.uSkyCol.value); lightVersion.v++; }
    const L = this.sky.look; this.hemi.color.copy(L.sky).lerp(new THREE.Color(1, .9, .8), .5); this.hemi.groundColor.copy(this.hemi.color).multiplyScalar(.7); this.hemi.intensity = 2.2; this.key.position.copy(U.uSunDir.value); this.key.intensity = 1.6;
  }
  private get sunny() { const c = this.sky.look.sun; return c.r + c.g + c.b > .01; }
  light(mode: SkyMode, extra?: Partial<Look>) {
    this.mode = mode; this.extra = extra; const a = this.area; if (!a) return; this.put(); this.sky.land(a.json.id); this.sky.mesh.visible = !a.json.meta.noSky; this.drawSun(); this.lastSun = this.sunny; this.reflI = this.face = -1; U.uEnvMix.value = 0; this.fx.light(mode); this.flowT = this.flowN = 0;
  }
  /** 时间慢慢走的时候：只把颜色往前推一点点，反射隔一会儿在后台重拍一次再淡过去，画面不会跳 */
  flow(mode: SkyMode, dt: number) {
    if (!this.area || this.hold) return; if ((this.flowT += dt) < .22) return; this.flowT = 0; const turn = this.mode !== mode; this.mode = mode; this.put(); if (this.sunny !== this.lastSun) { this.lastSun = this.sunny; this.drawSun(); }
    if (turn) this.fx.light(mode); if (++this.flowN >= 40) { this.flowN = 0; if (!turn) this.fx.regrass(); if (this.face < 0 && this.reflI >= 0) this.again = true; }
  }
  private again = false; /** 灯归别人管（Livehouse 演出）：时间照走，灯光不插手 */ hold = false;
  /** 静态阴影图：太阳方向看整个区域 */
  drawSun() {
    const a = this.area!; const on = a.json.meta.noSun !== true && this.sky.look.sun.r + this.sky.look.sun.g + this.sky.look.sun.b > .01; U.uShadowK.value = on ? 1 : 0; if (!on) return;
    const d = U.uSunDir.value as THREE.Vector3, bb = a.json.meta.shadowBox ? new THREE.Box3(new THREE.Vector3(...(a.json.meta.shadowBox[0] as [number, number, number])), new THREE.Vector3(...(a.json.meta.shadowBox[1] as [number, number, number]))) : a.box, c = bb.getCenter(new THREE.Vector3()), s = this.sun; s.position.copy(c).addScaledVector(d, 90); s.up.set(0, 1, 0); s.lookAt(c); s.updateMatrixWorld(true); const inv = s.matrixWorld.clone().invert(); const q = new THREE.Box3(); for (let i = 0; i < 8; i++) q.expandByPoint(new THREE.Vector3(i & 1 ? bb.max.x : bb.min.x, i & 2 ? bb.max.y : bb.min.y, i & 4 ? bb.max.z : bb.min.z).applyMatrix4(inv));
    s.left = q.min.x; s.right = q.max.x; s.bottom = q.min.y; s.top = q.max.y; s.near = Math.max(.1, -q.max.z - 60); s.far = -q.min.z + 5; s.updateProjectionMatrix(); U.uShadowM.value.multiplyMatrices(this.B, s.projectionMatrix).multiply(inv);
    this.depthOnly(this.sunRT, s, o => { const n = o.name.split('.')[0]; return !['glass', 'water', 'cloth_a', 'decal', 'emit', 'mirror'].includes(n); }, [a.root]);
  }
  /** 从正上方看一眼整个区域的高度（雨、花瓣不穿屋顶） */
  private drawTop() {
    const a = this.area!, b = a.json.meta.shadowBox ? new THREE.Box3(new THREE.Vector3(...(a.json.meta.shadowBox[0] as [number, number, number])), new THREE.Vector3(...(a.json.meta.shadowBox[1] as [number, number, number]))) : a.box; const w = b.max.x - b.min.x, d = b.max.z - b.min.z, y1 = 30, y0 = -6; const c = new THREE.OrthographicCamera(-w / 2, w / 2, d / 2, -d / 2, .1, y1 - y0); c.position.set((b.min.x + b.max.x) / 2, y1, (b.min.z + b.max.z) / 2); c.up.set(0, 0, -1); c.lookAt(c.position.x, 0, c.position.z); c.updateMatrixWorld(true); c.updateProjectionMatrix();
    TOP.uTopR.value.set(b.min.x, b.min.z, w, d); TOP.uTopY.value.set(y1 - .1, y1 - y0 - .1); this.depthOnly(this.topRT, c, o => !['glass', 'cloth_a', 'decal', 'emit', 'mirror', 'leaf', 'water'].includes(o.name.split('.')[0]), [a.root]);
  }
  private black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  private leafDepth: THREE.ShaderMaterial | null = null;
  private depthOnly(rt: THREE.WebGLRenderTarget, cam: THREE.Camera, ok: (o: THREE.Mesh) => boolean, roots: THREE.Object3D[], own = false) {
    const saved: [THREE.Mesh, THREE.Material | THREE.Material[], any][] = [], hid: THREE.Object3D[] = []; const vis: THREE.Object3D[] = []; for (const c of this.scene.children) { vis.push(c); (c as any).__v = c.visible; c.visible = roots.includes(c); }
    for (const r of roots) r.traverseVisible(o => { const m = o as THREE.Mesh; if (!m.isMesh) { if ((o as any).isSprite || (o as any).isPoints || (o as any).isLine) hid.push(o); return; } if (!ok(m)) { hid.push(m); return; } saved.push([m, m.material, m.onBeforeRender]); m.onBeforeRender = () => {}; const nm = m.name.split('.')[0]; m.material = nm === 'leaf' && !own ? this.leafMat(m.material as THREE.ShaderMaterial) : depthMat; });
    hid.forEach(o => { (o as any).__h = o.visible; o.visible = false; }); const old = this.renderer.getRenderTarget(); this.renderer.setRenderTarget(rt); this.renderer.clear(); this.renderer.render(this.scene, cam); this.renderer.setRenderTarget(old);
    saved.forEach(([m, x, f]) => { m.material = x; m.onBeforeRender = f; }); hid.forEach(o => o.visible = (o as any).__h); vis.forEach(c => c.visible = (c as any).__v);
  }
  private leafMat(src: THREE.ShaderMaterial) { return this.leafDepth ??= new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uMap: src.uniforms.uMap }, vertexShader: 'varying vec2 v; void main(){ v = (uv - .5) * 32.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 v; uniform sampler2D uMap; void main(){ if (texture2D(uMap, v).a < .5) discard; gl_FragColor = vec4(1.); }' }); }
  /** 人物阴影：跟着镜头附近的人走的一小块 */
  private drawChars(center: THREE.Vector3, R: number) {
    const on = this.casters.length > 0 && U.uSunCol.value.r + U.uSunCol.value.b > .02 && U.uShadowK.value > 0; U.uShadowCK.value = on ? 1 : 0; if (!on) return; const c = this.charCam, d = U.uSunDir.value as THREE.Vector3; c.left = c.bottom = -R; c.right = c.top = R; c.position.copy(center).addScaledVector(d, 14); c.lookAt(center); c.updateProjectionMatrix(); c.updateMatrixWorld(true); U.uShadowCM.value.multiplyMatrices(this.B, c.projectionMatrix).multiply(c.matrixWorld.clone().invert());
    this.depthOnly(this.charRT, c, m => (Array.isArray(m.material) ? m.material[0] : m.material).visible && m.visible, this.casters, true);
  }
  /** 离镜头最近的探头。现在这个占便宜：别的要明显更近才换，站在两个中间不会来回跳 */
  pickProbe() { const c = this.camera.position; let bi = 0, bd = 1e9; this.refl.forEach((r, i) => { const d = ((r.p[0] - c.x) ** 2 + (r.p[1] - c.y) ** 2 * 4 + (r.p[2] - c.z) ** 2) * (i === this.reflI ? .55 : 1); if (d < bd) { bd = d; bi = i; } }); return bi; }
  /** 反射探头：刚进场景一次拍完；走动中换探头时每帧拍一面，拍齐了再慢慢淡过去，画面不会跳 */
  private updateCube(dt: number) {
    if (!this.refl.length) return; const first = this.reflI < 0; if (U.uEnvMix.value > 0) { U.uEnvMix.value = Math.max(0, U.uEnvMix.value - dt * 1.8); return; }
    if (this.face < 0) { const bi = this.pickProbe(); if (bi === this.reflI && !this.again) return; this.again = false; this.reflI = bi; this.face = 0; }
    const r = this.refl[this.reflI], back = this.cubes[1 - this.front], cc = this.cubeCam; cc.position.set(r.p[0], r.p[1], r.p[2]); cc.updateMatrixWorld(true);
    const hide = this.casters.map(c => [c, c.visible] as const); hide.forEach(([c]) => c.visible = false); const ck = U.uShadowCK.value, fxV = this.fx.root.visible, bl = U.uBlob.value.map((v: THREE.Vector4) => v.w), e1 = U.uEnv.value, e2 = U.uEnv2.value, ek = U.uEnvK.value; U.uShadowCK.value = U.uEnvK.value = 0; this.fx.root.visible = false; U.uBlob.value.forEach((v: THREE.Vector4) => v.w = 0); U.uEnv.value = U.uEnv2.value = this.noCube;
    if (first) { cc.renderTarget = back; cc.update(this.renderer, this.scene); this.face = 6; } else { back.texture.generateMipmaps = this.face === 5; this.renderer.setRenderTarget(back, this.face); this.renderer.render(this.scene, cc.children[this.face] as THREE.Camera); back.texture.generateMipmaps = true; this.face++; }
    this.fx.root.visible = fxV; U.uEnv.value = e1; U.uEnv2.value = e2; U.uEnvK.value = ek; U.uShadowCK.value = ck; U.uBlob.value.forEach((v: THREE.Vector4, i: number) => v.w = bl[i]); hide.forEach(([c, v]) => c.visible = v); if (this.face < 6) return;
    this.face = -1; this.front = 1 - this.front; U.uEnv2.value = this.cubes[1 - this.front].texture; U.uBoxA2.value.copy(U.uBoxA.value); U.uBoxB2.value.copy(U.uBoxB.value); U.uBoxP2.value.copy(U.uBoxP.value); U.uBoxK2.value = U.uBoxK.value; U.uEnv.value = back.texture; U.uEnvK.value = 1; U.uEnvMix.value = first ? 0 : 1;
    if (r.a && r.b) { U.uBoxA.value.set(...r.a as [number, number, number]); U.uBoxB.value.set(...r.b as [number, number, number]); U.uBoxP.value.copy(cc.position); U.uBoxK.value = 1; } else U.uBoxK.value = 0;
  }
  private planar() {
    const m = this.area?.json.meta; const want = this.tier === 'high' && m?.planar && (m.planarAlways || U.uWet.value > 0); PL.uPlanarK.value = want ? 1 : 0; if (!want) return; const y = m.planarY ?? 0, c = this.camera; const w = Math.max(2, this.post.w >> 1), h = Math.max(2, this.post.h >> 1);
    if (!this.plRT || this.plRT.width !== w || this.plRT.height !== h) { this.plRT?.dispose(); this.plRT = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); }
    const v = this.plCam; v.copy(c); v.matrixAutoUpdate = true; const M = new THREE.Matrix4().set(1, 0, 0, 0, 0, -1, 0, 2 * y, 0, 0, 1, 0, 0, 0, 0, 1); v.matrixAutoUpdate = false; v.matrixWorldAutoUpdate = false; v.matrixWorld.multiplyMatrices(M, c.matrixWorld); v.matrixWorldInverse.copy(v.matrixWorld).invert(); v.position.set(c.position.x, 2 * y - c.position.y, c.position.z);
    // 斜裁剪面：地面以下的东西不画
    const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(y + .01)).applyMatrix4(v.matrixWorldInverse), cp = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), P = v.projectionMatrix.copy(c.projectionMatrix), e = P.elements, q = new THREE.Vector4((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cp.multiplyScalar(2 / cp.dot(q)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w;
    PL.uPlanarK.value = 0; PL.uPlanar.value = this.black; const gl = this.renderer.getContext(); this.renderer.setRenderTarget(this.plRT); this.renderer.clear(); (this.renderer.state as any).setFlipSided?.(false); this.flip(true); this.renderer.render(this.scene, v); this.flip(false); void gl;
    PL.uPlanar.value = this.plRT.texture; PL.uPlanarK.value = 1; PL.uPlanarM.value.multiplyMatrices(this.B, P).multiply(v.matrixWorldInverse); PL.uPlanarY.value = y;
  }
  /** 镜像相机会把三角形绕序翻过来：把单面材质临时换面 */
  private flip(on: boolean) { const seen = new Set<THREE.Material>(); this.scene.traverseVisible(o => { const m = (o as THREE.Mesh).material; if (!m) return; for (const x of Array.isArray(m) ? m : [m]) { if (seen.has(x)) continue; seen.add(x); if (on) { (x as any).__s = x.side; if (x.side === THREE.FrontSide) x.side = THREE.BackSide; else if (x.side === THREE.BackSide) x.side = THREE.FrontSide; } else x.side = (x as any).__s ?? x.side; } }); }
  /** 画一帧。focus：人物阴影围着谁 */
  render(dt: number, focus: THREE.Vector3, R = 3.2, scene: THREE.Scene = this.scene, cam: THREE.PerspectiveCamera = this.camera) {
    this.renderer.info.reset(); U.uTime.value += dt; this.sky.update(dt); this.fx.feet.value.copy(focus); this.fx.update(dt, cam); const main = scene === this.scene, sk = this.post.shaftK; if (!main) this.post.shaftK = 0; if (main && this.area) { this.camera.updateMatrixWorld(); this.drawChars(focus, R); this.updateCube(dt); this.planar(); }
    // 别的场景（豆沙船、赛道）不吃这个区域的太阳、雾和影子
    const keep = main ? null : [U.uSunCol.value, U.uFog.value, U.uShadowK.value, U.uShadowCK.value]; if (keep) { U.uSunCol.value = OFF_SUN; U.uFog.value = OFF_FOG; U.uShadowK.value = U.uShadowCK.value = 0; }
    this.renderer.setRenderTarget(this.post.rt); this.renderer.clear(); this.renderer.render(scene, cam); this.post.finish(cam, null, dt); this.post.shaftK = sk; if (keep) { U.uSunCol.value = keep[0]; U.uFog.value = keep[1]; U.uShadowK.value = keep[2]; U.uShadowCK.value = keep[3]; }
  }
  /** 换一套色调（小游戏自己的场景用），回来时调 light() 还原 */
  grade(g: Partial<Look['grade']>) { this.post.setGrade({ ...this.sky.look, grade: { ...this.sky.look.grade, exp: 1, con: 1, sat: 1.05, bloom: .5, vig: .25, ...g } }); }
  /** 拍照：返回 jpg dataURL */
  snap(w: number, h: number, cam = this.camera) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!, s = this.renderer.domElement; const k = Math.max(w / s.width, h / s.height); void cam; g.drawImage(s, (w - s.width * k) / 2, (h - s.height * k) / 2, s.width * k, s.height * k); return c.toDataURL('image/jpeg', .88); }
  dispose() { this.area?.dispose(); this.sky.dispose(); this.post.dispose(); this.fx.dispose(); this.topRT.depthTexture?.dispose(); this.topRT.dispose(); this.sunRT.dispose(); this.charRT.dispose(); this.cubes.forEach(c => c.dispose()); this.plRT?.dispose(); this.leafDepth?.dispose(); this.black.dispose(); freeShared(); this.renderer.dispose(); this.renderer.forceContextLoss(); /* 光 dispose 不会交还显存，浏览器同时能开的 WebGL 画面也有上限 */ this.renderer.domElement.remove(); }
}
export { layerK, lightVersion };
