import * as THREE from 'three';
import { loadDousha, loadShitsu, Clip } from '../game3d/interlude/cast';
const q = new URLSearchParams(location.search);
(globalThis as any).__nocoll = q.get('nocoll') === '1'; (globalThis as any).__nospring = q.get('nospring') === '1';
const W = innerWidth, H = innerHeight;
const r = new THREE.WebGLRenderer({ canvas: document.getElementById('c') as HTMLCanvasElement, antialias: true, preserveDrawingBuffer: true });
r.setSize(W, H); r.outputColorSpace = THREE.SRGBColorSpace; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0xe8dccb);
scene.add(new THREE.HemisphereLight(0xfff6ea, 0x8a7a6a, 1.4));
const sun = new THREE.DirectionalLight(0xffe2bf, 2.4); sun.position.set(-2, 3.5, 2.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2.5, bottom: -0.5 }); sun.shadow.bias = -0.0005; scene.add(sun);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshToonMaterial({ color: 0xc9a77f })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
const cam = new THREE.PerspectiveCamera(26, W / H, 0.05, 50);
const view = q.get('v') ?? 'full';
if (view === 'face') { cam.fov = 10; cam.updateProjectionMatrix(); cam.position.set(0, 1.42, 3.4); cam.lookAt(0, 1.4, 0); }
else { cam.position.set(0, 0.95, 5.2); cam.lookAt(0, 0.82, 0); }
(async () => {
  const [d, s] = await Promise.all([loadDousha(), loadShitsu()]);
  d.object.position.x = -0.45; s.object.position.x = 0.45;
  const yaw = +(q.get('yaw') ?? 0); d.object.rotation.y = s.object.rotation.y = yaw;
  scene.add(d.object, s.object); d.settle(); s.settle(); (window as any).D = d; (window as any).S = s;
  const a = (q.get('anim') ?? 'Idle_Loop') as Clip, b = (q.get('anim2') ?? a) as Clip;
  d.play(a, { fade: 0 }); s.play(b, { fade: 0 });
  const T = +(q.get('t') ?? 1.2), steps = Math.round(T * 60);
  for (let i = 0; i < steps; i++) { d.update(1 / 60); s.update(1 / 60); }
  r.render(scene, cam); (window as any).__ready = true;
})();
(window as any).__dbgHair = () => { const out: string[] = []; (window as any).S?.vrm; return out; };
