// 电玩城里的音游猫：站在右边那台圆屏机前的小木凳上打歌。屏幕上跑的是真谱面，身子跟着按下去的按钮左右探、往上蹦；一首打完转过来得意一下，再换一首。
import * as THREE from 'three';
import type { Mai } from '../arcade/mai';
import type { World } from './main';
import { CAT } from './texts';
const AT = { x: -2.75, y: .44, z: -6.42 }, SCR = { x: -2.75, y: 1.32, z: -7.13, r: .578 };

export function setupSongCat(w: World) {
  let m: Mai | null = null, t = 0, end = 0, rest = 0, gen = 0, acc = 0, seen = false, last = '', lx = 0, ly = 0, sq = 0, turn = 0; let cv: HTMLCanvasElement | null = null, tex: THREE.CanvasTexture | null = null; let idle = false; const own = new THREE.Group(), btn: THREE.Mesh[] = [];
  async function next() {
    const my = ++gen, [M, S, C] = await Promise.all([import('../arcade/mai'), import('../arcade/songs'), import('../arcade/charts')]); const L = S.songs().filter(s => s.id !== last), s = L[Math.floor(Math.random() * L.length)]; if (!s) return; const c = await S.chartOf(s.id); if (my !== gen || w.area !== 'arcade') return;
    last = s.id; if (!idle) { idle = true; const o = L[(L.indexOf(s) + 1) % L.length], d = await S.chartOf(o.id).catch(() => null); if (d && cv && my === gen) { const q = new M.Mai(o, d, 1), g = document.createElement('canvas'); g.width = g.height = 400; const y = g.getContext('2d')!; y.fillStyle = '#0c0a18'; y.fillRect(0, 0, 400, 400); y.scale(.4, .4); q.standby(y); const k = new THREE.CanvasTexture(g); k.colorSpace = THREE.SRGBColorSpace; const h = new THREE.Mesh(new THREE.CircleGeometry(SCR.r, 48), new THREE.MeshBasicMaterial({ map: k })); h.position.set(-4.5, SCR.y, SCR.z); own.add(h); } if (my !== gen) return; }
    m = new M.Mai(s, c, 2); m.auto = m.mute = true; t = -1.5; end = Math.min(C.playEnd(c), 75) + 1;
  }
  function screen() {
    const g = document.createElement('canvas'); g.width = g.height = w.tier === 'low' ? 256 : 400; cv = g; tex = new THREE.CanvasTexture(g); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter; const q = new THREE.Mesh(new THREE.CircleGeometry(SCR.r, 48), new THREE.MeshBasicMaterial({ map: tex })); q.position.set(SCR.x, SCR.y, SCR.z); q.onBeforeRender = () => { seen = true; }; own.add(q);
    const d = document.createElement('canvas'); d.width = d.height = 64; const y = d.getContext('2d')!, gr = y.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, '#fff'); gr.addColorStop(.35, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); y.fillStyle = gr; y.fillRect(0, 0, 64, 64); const dt = new THREE.CanvasTexture(d), pg = new THREE.PlaneGeometry(.46, .24);
    btn.length = 0; for (let i = 0; i < 6; i++) { const a = (60 - i * 60) * Math.PI / 180, b = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({ map: dt, color: i % 2 ? '#4ac8ff' : '#ff6ab8', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); b.position.set(SCR.x + Math.cos(a) * .69, SCR.y + Math.sin(a) * .69, SCR.z + .055); b.rotation.z = a - Math.PI / 2; b.visible = false; btn.push(b); own.add(b); }
  }
  const clear = () => { gen++; m = null; idle = false; own.traverse(o => { const q = o as THREE.Mesh; if (q.isMesh) { q.geometry.dispose(); const k = q.material as THREE.MeshBasicMaterial; k.map?.dispose(); k.dispose(); } }); own.clear(); own.removeFromParent(); cv = null; tex = null; };
  w.onEnter(id => { if (id !== 'arcade') { if (cv) clear(); return; } if (!w.dyn('catstep')) return; clear(); w.npcs.held.add('npc4'); screen(); w.A!.root.add(own); rest = 0; void next().catch(() => {}); });
  let said = 0; const near = new THREE.Vector3(AT.x + .1, 0, AT.z + .75); w.inter('arcade', () => cv ? near : null, .95, 'heart', () => { w.face(new THREE.Vector3(AT.x, 0, AT.z)); w.card(CAT.watch[said++ % CAT.watch.length]); }, undefined, 1.7, CAT.name);
  w.tick('arcade', dt => {
    const g = w.dyn('npc4'); if (!g || !cv) return; w.player.pushers.push({ x: AT.x, y: 0, z: AT.z, r: .3 }); let ax = 0, ay = 0, hit = 0;
    if (m && rest <= 0) { t += dt; m.tick(t); for (const [i, b] of m.buttons(t).entries()) { ax += b.on * (b.x - 500) / 600; ay += b.on * (500 - b.y) / 600; hit = Math.max(hit, b.on); btn[i].visible = b.on > .03; (btn[i].material as THREE.MeshBasicMaterial).opacity = b.on; } if (t > end) { rest = 5; m = null; btn.forEach(b => { b.visible = false; }); void next().catch(() => {}); } }
    if (rest > 0) rest -= dt; const k = Math.min(1, dt * 16); lx += (Math.max(-1, Math.min(1, ax)) - lx) * k; ly += (Math.max(0, Math.min(1, ay)) - ly) * k; sq += (hit - sq) * k; const me = w.me, look = rest > 0 ? Math.max(-2.6, Math.min(2.6, Math.atan2(Math.sin(Math.atan2(me.x - AT.x, me.z - AT.z) - Math.PI), Math.cos(Math.atan2(me.x - AT.x, me.z - AT.z) - Math.PI)))) : 0; turn += (look - turn) * Math.min(1, dt * 5); const joy = rest > 0 ? Math.abs(Math.sin(rest * 6.5)) * .13 : 0;
    g.position.set(AT.x + lx * .1, AT.y + ly * .15 + joy, AT.z - sq * .03); g.rotation.set(-sq * .06, Math.PI + turn, lx * .16, 'YXZ'); g.scale.set(1 + sq * .03 - joy * .2, 1 - sq * .05 + joy * .4, 1 + sq * .03 - joy * .2);
    acc += dt; if (m && seen && tex && acc > (w.tier === 'low' ? 1 / 10 : 1 / 24)) { const x = cv.getContext('2d')!; x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#0c0a18'; x.fillRect(0, 0, cv.width, cv.height); x.setTransform(cv.width / 1000, 0, 0, cv.width / 1000, 0, 0); m.draw(x, t, acc); tex.needsUpdate = true; acc = 0; seen = false; }
  });
}
