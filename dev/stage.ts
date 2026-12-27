// 开发用：单独看一个区域。?a=house&m=dusk&t=high&p=x,y,z&l=x,y,z&f=46
import * as THREE from 'three';
import { U } from '../game3d/interlude/gfx/env';
import { updateCharLight } from '../game3d/interlude/gfx/toon';
import { Stage } from '../game3d/interlude/gfx/stage';
const q = new URLSearchParams(location.search), n = (k: string, d: string) => (q.get(k) ?? d).split(',').map(Number) as [number, number, number];
const w = window as any; w.THREE = THREE;
(async () => { try {
  const s = new Stage(document.getElementById('h')!, (q.get('t') ?? 'high') as any); w.S = s; const a = await s.load(q.get('a') ?? 'house'); s.setArea(a, (q.get('m') ?? 'dusk') as any); s.camera.fov = +(q.get('f') ?? 46); s.camera.updateProjectionMatrix();
  const cast: any[] = []; w.cast = cast; if (q.get('c')) { const { loadDousha, loadShitsu, loadKaoru } = await import('../game3d/interlude/cast'); const [d, sh, ka] = await Promise.all([loadDousha(), loadShitsu(), loadKaoru()]); cast.push(d, sh); if (ka) cast.push(ka); if (q.get('x')) { const { loadAlt, STYLE } = await import('../game3d/interlude/cast'); for (const f of q.get('x')!.split(',')) cast.push(await loadAlt(f, STYLE.kaoru)); } for (const x of cast) { s.scene.add(x.object); s.casters.push(x.object); } w.cast = cast; }
  w.pose = (i: number, x: number, y: number, z: number, ry: number, clip = 'Idle_Loop', t = 1) => { const c = cast[i]; if (!c) return; c.object.position.set(x, y, z); c.object.rotation.y = ry * Math.PI / 180; c.play(clip, { fade: 0 }); for (let k = 0; k < 20; k++) c.update(t / 20); c.settle(); for (let k = 0; k < 40; k++) c.update(.016); };
  w.view = (p: number[], l: number[], m?: string, f?: number) => { s.camera.position.set(p[0], p[1], p[2]); s.camera.lookAt(l[0], l[1], l[2]); if (f) { s.camera.fov = f; s.camera.updateProjectionMatrix(); } if (m && m !== s.mode) s.light(m as any); cast.forEach((c, i) => { updateCharLight(c.light, s.area, c.object.position.clone(), .1, true); U.uBlob.value[i].set(c.object.position.x, c.object.position.y, c.object.position.z, .26); }); for (let i = 0; i < 2; i++) s.render(.016, new THREE.Vector3(l[0], l[1], l[2])); };
  w.view(n('p', '0,2,8'), n('l', '0,1,0')); w.ready = 1;
} catch (e) { w.err = String((e as any)?.stack ?? e); console.error(e); } })();
