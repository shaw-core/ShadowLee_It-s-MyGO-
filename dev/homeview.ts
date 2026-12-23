import * as THREE from 'three';
import { loadHome } from '../game3d/interlude/homeScene';
const q = new URLSearchParams(location.search);
const r = new THREE.WebGLRenderer({ canvas: document.getElementById('c') as HTMLCanvasElement, antialias: true, preserveDrawingBuffer: true });
r.setSize(innerWidth, innerHeight); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.NeutralToneMapping; r.shadowMap.enabled = true;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x9ab0d8);
scene.add(new THREE.HemisphereLight(0xffeedd, 0x6a5a62, 1.3));
const sun = new THREE.DirectionalLight(0xffd0a0, 2.2); sun.position.set(-20, 25, 10); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, far: 100 }); scene.add(sun);
const cam = new THREE.PerspectiveCamera(+(q.get('fov') ?? 60), innerWidth / innerHeight, 0.05, 300);
const p = (q.get('p') ?? '0,30,30').split(',').map(Number), t = (q.get('t') ?? '10,0,-5').split(',').map(Number);
cam.position.set(p[0], p[1], p[2]); cam.lookAt(t[0], t[1], t[2]);
(async () => {
  const h = await loadHome(); scene.add(h.root);
  (window as any).H = h;
  r.render(scene, cam); (window as any).__ready = true;
})();
