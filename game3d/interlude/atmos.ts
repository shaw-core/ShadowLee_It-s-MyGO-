import type { MeshBVH } from 'three-mesh-bvh';
import type { Actor } from './cast';
// ============================================================
// 间章的空气感：窗口斜射进来的光柱 + 光里飘的灰尘 + 角色脚下的接触阴影
// 光柱方向和烘焙/实时太阳一致（home.ts 的 SUN_OFS），只是叠加的半透明体，不参与光照计算。
// ============================================================
import * as THREE from 'three';

export interface WindowRect { x0: number; x1: number; y0: number; y1: number; z: number; }

/** 一组窗户的光柱：每扇窗沿着光线方向拉出一个棱柱，越远越淡；灰尘粒子只在光柱里飘 */
export function makeSunShafts(wins: WindowRect[], sunOfs: THREE.Vector3, floorY: number, color = 0xffc890) {
  const L = sunOfs.clone().normalize().negate();          // 光线前进的方向
  const g = new THREE.Group(); g.name = 'sunShafts';
  const pos: number[] = [], fade: number[] = [], idx: number[] = [];
  const vols: { o: THREE.Vector3; u: THREE.Vector3; v: THREE.Vector3; len: number }[] = [];
  for (const w of wins) {
    // 光柱长度：窗户最高处的光线落到地板为止
    const len = (w.y1 - floorY) / -L.y;
    const c = [[w.x0, w.y0], [w.x1, w.y0], [w.x1, w.y1], [w.x0, w.y1]].map(([x, y]) => new THREE.Vector3(x, y, w.z));
    const base = pos.length / 3;
    for (const p of c) {
      // 每个角的光线落地就截断（低处的角很快碰到地板）
      const l = Math.min(len, (p.y - floorY) / -L.y);
      pos.push(p.x, p.y, p.z); fade.push(1);
      const q = p.clone().addScaledVector(L, l); pos.push(q.x, q.y, q.z); fade.push(0);
    }
    for (let k = 0; k < 4; k++) {
      const a = base + k * 2, b = base + ((k + 1) % 4) * 2;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
    vols.push({ o: c[0], u: c[1].clone().sub(c[0]), v: c[3].clone().sub(c[0]), len });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('fade', new THREE.Float32BufferAttribute(fade, 1));
  geo.setIndex(idx); geo.computeVertexNormals();
  const mat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uStrength: { value: 0.16 } },
    vertexShader: `attribute float fade; varying float vF; varying vec3 vN; varying vec3 vV;
      void main(){ vF = fade; vec4 mv = modelViewMatrix * vec4(position,1.0); vV = -mv.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uStrength; varying float vF; varying vec3 vN; varying vec3 vV;
      void main(){ // 退化三角形的法线是 0：不能直接 normalize（NaN 会被辉光扩散成整屏黑）
        float edge = abs(dot(vN, vV)) / max(length(vN) * length(vV), 1e-4);   // 正对着看的面更亮，侧面柔和消失
        float a = pow(vF, 1.6) * smoothstep(0.0, 0.6, edge) * uStrength;
        gl_FragColor = vec4(uColor * clamp(a, 0.0, 1.0), 1.0); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
  });
  const shafts = new THREE.Mesh(geo, mat); shafts.frustumCulled = false; shafts.renderOrder = 5; g.add(shafts);

  // ---- 灰尘 ----
  const N = 260, dp = new Float32Array(N * 3), seeds = new Float32Array(N * 4);
  const dustGeo = new THREE.BufferGeometry();
  const place = (i: number) => {
    const vol = vols[Math.floor(Math.random() * vols.length)];
    for (let k = 0; k < 8; k++) {
      const t = Math.random() * vol.len * 0.85;
      const p = vol.o.clone().addScaledVector(vol.u, Math.random()).addScaledVector(vol.v, Math.random()).addScaledVector(L, t);
      if (p.y > floorY + 0.05) { dp[i * 3] = p.x; dp[i * 3 + 1] = p.y; dp[i * 3 + 2] = p.z; seeds[i * 4 + 3] = 1 - t / vol.len; return; }
    }
    dp[i * 3 + 1] = -100;
  };
  for (let i = 0; i < N; i++) { place(i); seeds[i * 4] = Math.random() * 6.28; seeds[i * 4 + 1] = 0.3 + Math.random() * 0.7; seeds[i * 4 + 2] = Math.random(); }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  dustGeo.setAttribute('seed', new THREE.BufferAttribute(seeds, 4));
  const dustMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(0xfff0d8) }, uScale: { value: 600 } },
    vertexShader: `attribute vec4 seed; uniform float uTime; uniform float uScale; varying float vA;
      void main(){ vec3 p = position + vec3(sin(uTime*0.3*seed.y + seed.x), sin(uTime*0.21 + seed.x*2.0)*0.6, cos(uTime*0.25*seed.y + seed.x)) * 0.05;
        vec4 mv = modelViewMatrix * vec4(p,1.0);
        vA = seed.w * (0.5 + 0.5 * sin(uTime * (0.8 + seed.z) + seed.x * 5.0));
        gl_PointSize = uScale * (0.006 + seed.z * 0.008) / -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uColor; varying float vA;
      void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d) * vA * 0.7; gl_FragColor = vec4(uColor * a, 1.0); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  });
  const dust = new THREE.Points(dustGeo, dustMat); dust.frustumCulled = false; dust.renderOrder = 6; g.add(dust);

  return {
    group: g,
    /** k：0~1 的整体亮度（拉上窗帘、夜里可以调暗） */
    update(dt: number, k = 1) { dustMat.uniforms.uTime.value += dt; mat.uniforms.uStrength.value = 0.16 * k; },
    setViewport(h: number) { dustMat.uniforms.uScale.value = h; },
  };
}

let blobTex: THREE.Texture | null = null;
/** 角色脚下的接触阴影：一张径向渐变的圆片，贴着地面（场景是烘焙的，不接收实时阴影） */
export function makeContactShadow(radius = 0.42, opacity = 0.55) {
  if (!blobTex) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d')!, gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(40,24,48,1)'); gr.addColorStop(0.45, 'rgba(40,24,48,0.55)'); gr.addColorStop(1, 'rgba(40,24,48,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    blobTex = new THREE.CanvasTexture(c); blobTex.colorSpace = THREE.SRGBColorSpace;
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.012; m.renderOrder = 2; m.name = 'contactShadow';
  return m;
}

/** 分别取脚踝与前掌的中点，阴影贴在实际踏面上；抬脚或悬空时减淡。 */
export function footShadows(scene: THREE.Scene, actor: Actor) {
  const find = (name: string) => actor.body.getObjectByName(name);
  const soles = ['Left', 'Right'].map(side => {
    const ankle = find(side + '_ankle') ?? find('J_Bip_' + side[0] + '_Foot');
    const toe = find(side + '_toe') ?? find('J_Bip_' + side[0] + '_ToeBase');
    const shadow = makeContactShadow(.19);
    shadow.visible = false;
    shadow.scale.x = .64;
    scene.add(shadow);
    return { ankle, toe, shadow };
  });
  const ray = new THREE.Ray(undefined, new THREE.Vector3(0, -1, 0));
  const front = new THREE.Vector3(), axis = new THREE.Vector3(0, 0, 1);
  return (world: MeshBVH) => {
    for (const { ankle, toe, shadow } of soles) {
      shadow.visible = false;
      if (!actor.object.visible || !ankle || !toe) continue;
      ankle.getWorldPosition(ray.origin); toe.getWorldPosition(front);
      ray.origin.lerp(front, .55); ray.origin.y += .13;
      const hit = world.raycastFirst(ray, THREE.DoubleSide, 0, .57);
      if (!hit?.face || Math.abs(hit.face.normal.y) < .55) continue;
      const normal = hit.face.normal;
      if (normal.y < 0) normal.negate();
      shadow.position.copy(hit.point).addScaledVector(normal, .008);
      shadow.quaternion.setFromUnitVectors(axis, normal);
      front.sub(ray.origin);
      shadow.rotateZ(-Math.atan2(front.x, front.z));
      shadow.material.opacity = .57 * (1 - THREE.MathUtils.smoothstep(hit.distance, .21, .55));
      shadow.visible = true;
    }
  };
}
