// ============================================================
// 豆沙船的特效层：霓虹弹的柔光、多层激光、火花、冲击波、引擎尾焰。
// 都是叠加混合 + 超过 1 的 HDR 颜色，交给后期的高阈值辉光去出光晕（墙和皮肤不会被糊白）。
// 大量重复的东西（弹幕核心、光晕）用 InstancedMesh，一种只占一次 draw call。
// ============================================================
import * as THREE from 'three';

let glow: THREE.Texture | null = null;
/** 柔和的径向光斑（中心亮、边缘自然衰减到 0） */
export function glowTexture() {
  if (glow) return glow;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d')!, g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(255,255,255,0.75)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.22)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  glow = new THREE.CanvasTexture(c); return glow;
}

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler();
/** 一批同几何、同材质的实例；每帧 begin → add… → end */
export class Inst {
  readonly mesh: THREE.InstancedMesh; private n = 0;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, readonly max: number) {
    this.mesh = new THREE.InstancedMesh(geo, mat, max);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
    this.mesh.frustumCulled = false; this.mesh.count = 0; parent.add(this.mesh);
  }
  begin() { this.n = 0; }
  add(x: number, y: number, z: number, sx: number, sy: number, sz: number, c: THREE.Color, ry = 0, rz = 0) {
    if (this.n >= this.max) return;
    _p.set(x, y, z); _s.set(sx, sy, sz); _q.setFromEuler(_e.set(0, ry, rz));
    this.mesh.setMatrixAt(this.n, _m.compose(_p, _q, _s)); this.mesh.setColorAt(this.n, c); this.n++;
  }
  end() { this.mesh.count = this.n; this.mesh.instanceMatrix.needsUpdate = true; if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true; }
}

/** 平铺在弹幕平面上的叠加光晕（镜头基本是俯视，平面光斑比 Sprite 便宜也不会转） */
export function makeHalos(parent: THREE.Object3D, max = 1600) {
  const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({ map: glowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const h = new Inst(parent, geo, mat, max); h.mesh.renderOrder = 4; return h;
}

/** 激光的外层：横向柔和衰减 + 顺着光束流动的电弧条纹 */
export function beamMaterial(color: THREE.ColorRepresentation, arc = 0.9) {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uOpacity: { value: 1 }, uTime: { value: 0 }, uLen: { value: 40 }, uArc: { value: 0.9 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform vec3 uColor; uniform float uOpacity; uniform float uTime; uniform float uLen; uniform float uArc; varying vec2 vUv;
      float h(float n){ return fract(sin(n) * 43758.5453); }
      void main(){
        float v = vUv.y - 0.5, u = vUv.x * uLen;
        float body = exp(-v * v * 22.0);
        // 两条扭动的电弧
        float a1 = 0.5 + 0.5 * sin(u * 2.3 - uTime * 26.0 + sin(u * 0.7 + uTime * 9.0) * 2.0);
        float a2 = 0.5 + 0.5 * sin(u * 3.1 + uTime * 21.0);
        float arcs = smoothstep(0.08, 0.0, abs(v - (a1 - 0.5) * 0.55)) + smoothstep(0.06, 0.0, abs(v - (a2 - 0.5) * 0.4)) * 0.7;
        float pulse = 0.8 + 0.2 * sin(u * 0.9 - uTime * 40.0);
        float fadeEnd = smoothstep(1.0, 0.75, vUv.x);
        float a = (body * pulse + arcs * uArc) * fadeEnd * uOpacity;
        gl_FragColor = vec4(uColor * a, 1.0);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
  });
}
/** 激光用的平面：沿 +x 从 0 到 1，宽度沿 z */
export function beamGeometry() { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); g.translate(0.5, 0, 0); return g; }

/** 柔边冲击波环（爆炸、清屏、次元转移） */
export function ringMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(1, 1, 1) }, uOpacity: { value: 1 }, uThick: { value: 0.12 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform vec3 uColor; uniform float uOpacity; uniform float uThick; varying vec2 vUv;
      void main(){ float d = length(vUv - 0.5) * 2.0;
        float ring = smoothstep(uThick, 0.0, abs(d - (1.0 - uThick))) ;
        float inner = smoothstep(1.0, 0.0, d) * 0.12;
        float a = (ring + inner) * uOpacity * step(d, 1.0);
        gl_FragColor = vec4(uColor * a, 1.0); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
  });
}

/** 火花 / 尾焰粒子：CPU 更新，一个 Points 一次 draw call */
export class Sparks {
  readonly points: THREE.Points;
  private pos: Float32Array; private col: Float32Array; private size: Float32Array; private alpha: Float32Array;
  private vel: Float32Array; private life: Float32Array; private max0: Float32Array; private drag: Float32Array; private base: Float32Array;
  private head = 0;
  constructor(parent: THREE.Object3D, readonly cap = 900) {
    const N = cap;
    this.pos = new Float32Array(N * 3); this.col = new Float32Array(N * 3); this.size = new Float32Array(N); this.alpha = new Float32Array(N);
    this.vel = new Float32Array(N * 3); this.life = new Float32Array(N); this.max0 = new Float32Array(N).fill(1); this.drag = new Float32Array(N); this.base = new Float32Array(N);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('size', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('alpha', new THREE.BufferAttribute(this.alpha, 1).setUsage(THREE.DynamicDrawUsage));
    const m = new THREE.ShaderMaterial({
      uniforms: { uScale: { value: 700 }, uMap: { value: glowTexture() } },
      vertexShader: `attribute float size; attribute float alpha; attribute vec3 color; uniform float uScale; varying vec3 vC; varying float vA;
        void main(){ vC = color; vA = alpha; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = uScale * size / -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform sampler2D uMap; varying vec3 vC; varying float vA;
        void main(){ float a = texture2D(uMap, gl_PointCoord).a * vA; if (a < 0.004) discard; gl_FragColor = vec4(vC * a, 1.0); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    });
    this.points = new THREE.Points(g, m); this.points.frustumCulled = false; this.points.renderOrder = 6; parent.add(this.points);
  }
  setViewport(h: number) { (this.points.material as THREE.ShaderMaterial).uniforms.uScale.value = h; }
  /** 一次喷 n 颗：从 (x,y,z) 往平面四周飞，speed 米/秒，life 秒 */
  burst(x: number, y: number, z: number, color: THREE.Color, n: number, speed = 6, life = 0.45, size = 0.12, up = 0.6, drag = 3) {
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2, s = speed * (0.35 + Math.random() * 0.65);
      this.emit(x, y, z, Math.cos(a) * s, (Math.random() - 0.3) * up * s, Math.sin(a) * s, color, life * (0.6 + Math.random() * 0.6), size * (0.6 + Math.random() * 0.8), drag);
    }
  }
  emit(x: number, y: number, z: number, vx: number, vy: number, vz: number, c: THREE.Color, life: number, size: number, drag = 0) {
    const i = this.head; this.head = (this.head + 1) % this.cap;
    this.pos.set([x, y, z], i * 3); this.vel.set([vx, vy, vz], i * 3); this.col.set([c.r, c.g, c.b], i * 3);
    this.life[i] = life; this.max0[i] = life; this.base[i] = size; this.drag[i] = drag;
  }
  update(dt: number) {
    for (let i = 0; i < this.cap; i++) {
      if (this.life[i] <= 0) { this.alpha[i] = 0; continue; }
      this.life[i] -= dt;
      const k = Math.max(0, this.life[i] / this.max0[i]), d = Math.exp(-this.drag[i] * dt);
      this.vel[i * 3] *= d; this.vel[i * 3 + 1] = this.vel[i * 3 + 1] * d - 4 * dt; this.vel[i * 3 + 2] *= d;
      this.pos[i * 3] += this.vel[i * 3] * dt; this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt; this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
      this.alpha[i] = k; this.size[i] = this.base[i] * (0.4 + 0.6 * k);
    }
    const a = this.points.geometry.attributes;
    a.position.needsUpdate = a.alpha.needsUpdate = a.size.needsUpdate = a.color.needsUpdate = true;
  }
  clear() { this.life.fill(0); this.alpha.fill(0); }
}

/** 一个 HDR 颜色：把颜色往白色拉 white，再乘 k（超过 1 才会被高阈值辉光点亮） */
export function hdr(c: THREE.ColorRepresentation, k: number, white = 0) {
  return new THREE.Color(c).lerp(new THREE.Color(1, 1, 1), white).multiplyScalar(k);
}
