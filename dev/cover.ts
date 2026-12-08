// Toy 封面 / 图标：全部用游戏里的像素小人和体素模型现场画，不用外部图片。
import * as THREE from 'three';
import { getSprites, novusWave } from '../game2d/sprites';
import { buildCharacter } from '../game3d/characters3d';

const isIcon = new URLSearchParams(location.search).get('icon') === '1';
if (isIcon) document.body.classList.add('icon');

// ---------- 2D：一格分镜，斜线左上是现实图层（彩色），右下是漫画图层（黑白网点） ----------
const draw2D = () => {
  const c = document.getElementById('c2d') as HTMLCanvasElement, g = c.getContext('2d')!;
  const W = c.width, H = c.height;
  g.imageSmoothingEnabled = false;
  const split = (ctx: CanvasRenderingContext2D, side: 0 | 1) => {
    ctx.beginPath();
    if (side === 0) { ctx.moveTo(0, 0); ctx.lineTo(W * 0.66, 0); ctx.lineTo(W * 0.40, H); ctx.lineTo(0, H); }
    else { ctx.moveTo(W * 0.66, 0); ctx.lineTo(W, 0); ctx.lineTo(W, H); ctx.lineTo(W * 0.40, H); }
    ctx.closePath();
  };
  const groundY = H - 150;
  // 彩色半边
  g.save(); split(g, 0); g.clip();
  const sky = g.createLinearGradient(0, 0, 0, groundY); sky.addColorStop(0, '#dbeafe'); sky.addColorStop(1, '#fce7f3');
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 40; i++) { g.fillStyle = ['#f9a8d4', '#93c5fd', '#fde68a'][i % 3]; g.fillRect((i * 137) % W, (i * 71) % (groundY - 60), 8, 8); }
  g.fillStyle = '#c99a6b'; g.fillRect(0, groundY, W, H); g.fillStyle = '#a97a4e'; g.fillRect(0, groundY, W, 14);
  g.fillStyle = '#fff'; g.strokeStyle = '#1c1f3b'; g.lineWidth = 6;   // 浮空平台
  g.fillRect(60, 430, 260, 34); g.strokeRect(60, 430, 260, 34);
  g.restore();
  // 黑白半边
  g.save(); split(g, 1); g.clip();
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#16182a';
  for (let y = 0; y < groundY; y += 14) for (let x = 0; x < W; x += 14) { const r = 2.6 * (1 - y / groundY) + 0.6; g.beginPath(); g.arc(x + ((y / 14) % 2) * 7, y, r, 0, Math.PI * 2); g.fill(); }
  g.strokeStyle = '#16182a'; g.lineWidth = 3;   // 速度线
  for (let i = 0; i < 26; i++) { const a = -Math.PI / 2 + (i - 13) * 0.11; g.beginPath(); g.moveTo(W * 0.82 + Math.cos(a) * 900, 200 + Math.sin(a) * 900); g.lineTo(W * 0.82 + Math.cos(a) * 330, 200 + Math.sin(a) * 330); g.stroke(); }
  g.fillStyle = '#16182a'; g.fillRect(0, groundY, W, H); g.fillStyle = '#fff'; g.fillRect(0, groundY + 10, W, 4);
  g.fillStyle = '#fff'; g.strokeStyle = '#16182a'; g.lineWidth = 6; g.fillRect(700, 360, 240, 34); g.strokeRect(700, 360, 240, 34);
  g.restore();
  // 分界：一道墨水边
  g.strokeStyle = '#16182a'; g.lineWidth = 12; g.beginPath(); g.moveTo(W * 0.66, 0); g.lineTo(W * 0.40, H); g.stroke();
  g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.moveTo(W * 0.66 + 10, 0); g.lineTo(W * 0.40 + 10, H); g.stroke();

  const S = 9;   // 像素放大倍数
  const dJump = getSprites('dousha', false).frames.jump[0][0];
  g.drawImage(dJump, 250, groundY - 38 * S - 150, 26 * S, 38 * S);          // 李豆沙跳过分界线
  const nInk = novusWave(true, 1);
  g.save(); g.translate(820 + nInk.width * S, groundY - nInk.height * S); g.scale(-1, 1);
  g.drawImage(nInk, 0, 0, nInk.width * S, nInk.height * S); g.restore();   // 漫画图层里的室友姐在挥手
  // 一个对话泡泡
  g.fillStyle = '#fff'; g.strokeStyle = '#16182a'; g.lineWidth = 6;
  g.beginPath(); g.ellipse(820, 150, 120, 62, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(830, 210); g.lineTo(870, 262); g.lineTo(870, 206); g.fill(); g.stroke();
  g.fillStyle = '#fff'; g.fillRect(826, 196, 40, 16);
  g.fillStyle = '#16182a'; g.font = '56px "ZCOOL KuaiLe"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('这边！', 820, 152);
};

// ---------- 3D：体素小人站在线框地面上 ----------
const draw3D = (canvas: HTMLCanvasElement, opts: { icon?: boolean }) => {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, alpha: false });
  r.setPixelRatio(1); r.setSize(canvas.width, canvas.height, false);
  r.toneMapping = THREE.NeutralToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const bg = opts.icon ? 0xfef7cd : 0xf3d6e4;
  scene.background = new THREE.Color(bg); scene.fog = new THREE.Fog(bg, 7, 16);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7aa0, 2));
  const sun = new THREE.DirectionalLight(0xffeed8, 2.6); sun.position.set(-3, 6, 4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); scene.add(sun);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: opts.icon ? 0xfde9b0 : 0xf6c9dc, roughness: 1 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  if (!opts.icon) {
    const grid = new THREE.GridHelper(40, 80, 0x9d174d, 0xc0729a); (grid.material as THREE.Material).transparent = true; (grid.material as THREE.Material).opacity = .45; grid.position.y = .002; scene.add(grid);
    const m = (geo: THREE.BufferGeometry, c: number, x: number, y: number, z: number) => { const o = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: c, roughness: .85, flatShading: true })); o.position.set(x, y, z); o.castShadow = true; scene.add(o); return o; };
    for (const s of [-1, 1]) { m(new THREE.CylinderGeometry(.07, .1, 2, 6), 0x8d715f, s * 1.55, .9, -1.4); for (let i = 0; i < 5; i++) m(new THREE.IcosahedronGeometry(.55, 0), 0xeab8ce, s * 1.55 + Math.sin(i * 2) * .35, 1.95 + Math.cos(i) * .2, -1.4 + Math.cos(i * 2) * .25); }
    const wire = new THREE.Mesh(new THREE.IcosahedronGeometry(.32, 0), new THREE.MeshBasicMaterial({ color: 0x2563eb, wireframe: true })); wire.position.set(.95, 1.75, -.2); wire.rotation.set(.4, .6, 0); scene.add(wire);
    const wire2 = new THREE.Mesh(new THREE.OctahedronGeometry(.2, 0), new THREE.MeshBasicMaterial({ color: 0xec4899, wireframe: true })); wire2.position.set(-1.05, 1.55, .1); scene.add(wire2);
  }
  const a = buildCharacter('skin3'), b = buildCharacter('skinNovus');
  for (const c of [a, b]) c.group.traverse(o => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
  a.group.position.x = -.3; b.group.position.x = .3; a.group.rotation.y = .14; b.group.rotation.y = -.2;
  a.armL.rotation.x = -2.4; a.armL.rotation.z = -.3;   // 豆沙挥手
  a.head.rotation.z = -.07; b.head.rotation.z = .1;
  scene.add(a.group, b.group);
  const cam = new THREE.PerspectiveCamera(opts.icon ? 26 : 32, canvas.width / canvas.height, .05, 60);
  if (opts.icon) { cam.position.set(-.05, 1.0, 3.25); cam.lookAt(0, .74, 0); }
  else { cam.position.set(-.35, 1.25, 3.2); cam.lookAt(0, .65, 0); }
  r.render(scene, cam);
};

document.fonts.ready.then(() => {
  if (isIcon) {
    // 图标：体素两人的大头特写，外面一圈漫画风描边
    const tmp = document.createElement('canvas'); tmp.width = 1000; tmp.height = 1000;
    draw3D(tmp, { icon: true });
    const c = document.getElementById('cicon') as HTMLCanvasElement, g = c.getContext('2d')!;
    g.fillStyle = '#FEF7CD'; g.fillRect(0, 0, 1000, 1000);
    g.drawImage(tmp, 0, 0);
    g.strokeStyle = '#1e3a8a'; g.lineWidth = 36; g.strokeRect(18, 18, 964, 964);
    g.strokeStyle = '#fff'; g.lineWidth = 12; g.strokeRect(42, 42, 916, 916);
  } else {
    draw2D();
    // 无头截图拍不到 WebGL 画布：先画到离屏画布，再拷进 2D 画布
    const c = document.getElementById('c3d') as HTMLCanvasElement;
    const tmp = document.createElement('canvas'); tmp.width = c.width; tmp.height = c.height;
    draw3D(tmp, {}); c.getContext('2d')!.drawImage(tmp, 0, 0);
  }
  (window as any).__ready = true;
  document.title = 'ready';
});
