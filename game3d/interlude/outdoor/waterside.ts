// 三处外景内的装饰使用地点局部坐标，不参与碰撞或交互，也不消耗物品的随机序列。
import * as THREE from 'three';
import { inWind, breeze } from '../wind';
import { M, paint, decal, toon } from './kit';
import { batch, type Part } from './placeDetails';

const sample = (i: number) => THREE.MathUtils.euclideanModulo(Math.sin(14.72 * i + 8.11) * 17321.69, 1);

// 舷侧从吃水线向外张开，船头逐渐收窄上翘。甲板、舷缘和防污漆共用一个网格。
function fishingBoat() {
  const boat = new THREE.Group();
  const sections = [[-3.4, .86], [-2.6, 1.08], [.9, 1.08], [2.1, .85], [3.1, .41]];
  const contour = [...sections, [3.8, 0], ...sections.slice().reverse().map(([x, w]) => [x, -w])];
  const vertices: number[] = [], colors: number[] = [];
  const level = (y: number) => contour.map(([x, w]) =>
    [x * (.95 + .08 * y), y + .065 * Math.max(0, x - 1) ** 2, w * (.88 + .15 * y)]);
  let bottom = level(-.68);
  for (const [height, hue] of [[.19, 0xb74638], [.77, 0xf6e7cb], [.92, 0x315b70]]) {
    const row = level(height);
    const color = new THREE.Color(hue).toArray();
    for (let i = 0; i < row.length; i++) {
      const j = (i + 1) % row.length;
      vertices.push(...bottom[i], ...bottom[j], ...row[i], ...row[i], ...bottom[j], ...row[j]);
      for (let k = 0; k < 6; k++) colors.push(...color);
    }
    bottom = row;
  }
  const deck = new THREE.Color(0x99725b).toArray();
  bottom.forEach((p, i) => {
    vertices.push(0, .86, 0, ...p, ...bottom[(i + 1) % bottom.length]);
    colors.push(...deck, ...deck, ...deck);
  });
  const hull = new THREE.BufferGeometry();
  hull.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  hull.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  hull.computeVertexNormals();
  boat.add(M(hull, toon(0xffffff, null, { vertexColors: true }), 0, 0, 0, false, false));
  const parts: Part[] = [
    [2.04, 1.39, 1.6, 0xffebca, -.32, 1.56, 0],
    [2.36, .15, 1.94, 0x347887, -.32, 2.28, 0], [.09, 2, .09, 0x515466, -.79, 3.29, 0],
    [1.19, .12, .18, 0xc3d8dc, -.79, 3.07, 0], [.52, .25, .09, 0xdc5245, -1.04, 4.04, 0],
    [.06, .6, 1.34, 0x496885, .71, 1.88, 0], [1.15, .64, 1.34, 0x4a9997, -2.47, 1.19, 0],
  ];
  for (const x of [-.91, -.29, .32]) parts.push([.52, .6, 1.64, 0x40697b, x, 1.88, 0]);
  for (const z of [-.93, .93]) {
    for (const x of [-3, -2.25, -1.5]) parts.push([.05, .58, .05, 0xeadfc7, x, 1.18, z]);
    parts.push([1.56, .06, .06, 0xeadfc7, -2.25, 1.45, z]);
  }
  batch(boat, parts);
  return boat;
}

function coast(root: THREE.Group) {
  // 值守屋的基座埋入航标下的岩层。瞭望台的救生圈挂在朝海面的栏板上。
  const parts: Part[] = [
    [3, 2.6, 3.3, 0x777887, 28.15, 1.21, 44], [2.8, 1.92, 3.1, 0xffeac3, 28.15, 3.45, 44],
    [1.96, .83, .06, 0x3e6374, 28.15, 3.54, 42.44], [.12, .94, .09, 0xffe5c9, 28.15, 3.54, 42.4],
    [.36, 1.23, .39, 0xb5a696, 27.48, 4.9, 44.6],
  ];
  for (const s of [-1, 1]) {
    parts.push([1.92, .2, 3.78, 0xb84e42, 28.15 + s * .82, 4.62, 44, 0, 0, -s * .48],
      [.072, .23, .13, 0x516679, -8 + s * .12, 2.975, 2.78]);
  }
  batch(root, parts).castShadow = true;
  const gable = new THREE.Shape();
  gable.moveTo(-1.4, 0); gable.lineTo(0, .74); gable.lineTo(1.4, 0);
  root.add(M(new THREE.ExtrudeGeometry(gable, { depth: 3.1, bevelEnabled: false }),
    toon(0xf9dfb1), 28.15, 4.39, 42.45, false));
  const ring: Part[] = [];
  for (let i = 0; i < 16; i++) ring.push([1, 1, 1, i % 4 ? 0xe24732 : 0xffedc9, -8, 2.73, 2.82, 0, 0, i * Math.PI / 8]);
  batch(root, ring, new THREE.TorusGeometry(.251, .065, 7, 4, Math.PI / 8)).castShadow = true;

  const water = root.children.find(c => c.userData.setSky);
  const boat = fishingBoat(); root.add(boat);
  // 三只海鸟共用弯曲翼面，在船外侧盘旋。翅膀根部始终相接，振翅间穿插滑翔。
  const wing = new THREE.BufferGeometry();
  wing.setAttribute('position', new THREE.Float32BufferAttribute([
    0, 0, -.16, .42, .14, -.105, .88, .05, 0, .42, .14, .105, 0, 0, .16,
  ], 3));
  wing.setIndex([0, 1, 3, 1, 2, 3, 0, 3, 4]); wing.computeVertexNormals();
  const gulls = batch(root, Array.from({ length: 6 }, (): Part => [1, 1, 1, 0xfff3de, 0, 0, 0]),
    wing, toon(0xffffff, null, { side: THREE.DoubleSide }));
  gulls.frustumCulled = false;
  const pose = new THREE.Object3D();
  const animate = (t: number) => {
    boat.position.set(-13 + 2 * Math.sin(t * .1), (water?.position.y ?? 0) + .055 * Math.sin(t * 2), 41 + Math.cos(t * .21));
    boat.rotation.set(.033 * Math.sin(t * 1.12), .22 + .15 * Math.sin(t * .3), .023 * Math.cos(t * 1.6));
    for (let i = 0; i < 3; i++) {
      const a = t * .26 - i * .35, beat = .32 * Math.sin(t * 10 + i) * Math.max(0, Math.sin(t * 1.6 + i));
      pose.position.set(-8 + (11 + i) * Math.cos(a), 6 + 1.4 * Math.cos(2 * a) + i * .71, 35 + 8 * Math.sin(a));
      pose.scale.setScalar(.84 + .08 * i);
      for (let j = 0; j < 2; j++) {
        pose.rotation.set(0, -a + j * Math.PI, beat + (j ? -.16 : .16), 'YXZ');
        pose.updateMatrix(); gulls.setMatrixAt(2 * i + j, pose.matrix);
      }
    }
    gulls.instanceMatrix.needsUpdate = true;
  };
  animate(0); return animate;
}

function river(root: THREE.Group) {
  const parts: Part[] = [];
  // 与 riverbank 的拱腹使用同一条三次曲线，按弧长分块，拱顶加厚一块锁石。
  const V = THREE.Vector2;
  const arch = new THREE.CubicBezierCurve(new V(2.5, .5), new V(4.3, 6.1), new V(25.7, 6.1), new V(27.5, .5));
  const points = arch.getSpacedPoints(25);
  for (const side of [-1, 1]) {
    for (let i = 0; i + 1 < points.length; i++) {
      const a = points[i], b = points[i + 1], angle = Math.atan2(b.y - a.y, b.x - a.x);
      const key = i === 12, color = key ? 0xe6ca94 : i % 2 ? 0xd1bfa4 : 0xc8b69f;
      parts.push([key ? .36 : .21, key ? .59 : .38, a.distanceTo(b) - .022, color, 14 + side * 1.62,
        (a.y + b.y) / 2 + .115 * Math.cos(angle), (a.x + b.x) / 2 - .115 * Math.sin(angle), -angle]);
    }
    const x = 14 + 1.98 * side;
    parts.push([.22, .11, 63, 0x33525f, x, 5.03, 8], [.24, .075, 63, 0x6b969b, x, 5.125, 8]);
    for (let z = -23; z <= 39; z += 2) parts.push([.24, .45, .082, 0x557f83, x, 5.37, z]);
    for (const z of [2.5, 27.5]) {
      parts.push([.24, .17, 1.69, 0x877c72, x, 4.65, z], [.21, .23, 1.63, 0xc7b194, x, .91, z]);
      for (const d of [-.58, .58]) parts.push([.18, 3.61, .18, 0xc7b9a7, x, 2.81, z + d]);
    }
  }
  // 远岸压顶、退后一级的湿石和排水口。近处只在已有草带中点缀芦花。
  for (let x = -40; x < 40; x += 2) {
    if (Math.abs(x - 14) < 2.5) continue;
    parts.push([1.98, .24, .38, 0xb8b399, x, .66, 27.43], [1.98, .47, .26, 0x646f74, x, -.21, 27.47]);
    if (x % 6 === 0) parts.push([.48, .23, .08, 0x565762, x, .24, 27.48]);
  }
  batch(root, parts).castShadow = true;
  const reeds: Part[] = [];
  for (let x = -27; x < 29; x += 3) {
    if (Math.abs(x + 1) < 3 || Math.abs(x - 14) < 3) continue;
    for (let k = 0; k < 7; k++) {
      const n = x * 9 + k, h = .73 + .6 * sample(n), lean = .29 * sample(3 + n) - .11;
      reeds.push([1, h, 1, k % 2 ? 0xffe4a3 : 0xe5c870, x + 1.6 * sample(n + 31) - .78,
        h * .49 * Math.cos(lean) - .01, 1.64 + sample(n + .5) * .26, 0, 0, lean]);
    }
  }
  const stem = new THREE.LatheGeometry([new V(.012, -.5), new V(.009, .21), new V(.051, .33), new V(0, .5)], 5);
  const positions = stem.attributes.position, tints: number[] = [];
  for (let i = 0; i < positions.count; i++) {
    if (positions.getY(i) < .22) tints.push(.36, .51, .27);
    else tints.push(1, 1, 1);
  }
  stem.setAttribute('color', new THREE.Float32BufferAttribute(tints, 3));
  inWind(batch(root, reeds, stem, toon(0xffffff, null, { vertexColors: true })), 'stems').receiveShadow = true;
}

function shrine(root: THREE.Group) {
  const stone: Part[] = [], moss: Part[] = [];
  for (const side of [-1, 1]) {
    // 压顶石沿原石阶外沿逐级收口，不侵入可走的 3.4m 宽度。
    for (let i = 0; i < 10; i++) {
      const x = 1.82 * side, y = (1 + i) * .2, z = 8 - i * .5;
      stone.push([.24, y + .02, .5, 0x8a8279, x, y / 2, z],
        [.24, .155, .528, 0xd0bfa7, x, y + .075, z, Math.atan(.4)]);
    }
    stone.push([13.05, .15, .28, 0xc3b399, 8.46 * side, 1.997, 2.99],
      [13.05, .11, .18, 0x766865, 8.46 * side, 1.87, 3.01]);
    for (let i = 0; i < 18; i++) {
      const x = side * (2.38 + i * .70), h = .17 + sample(i * side) * .55;
      moss.push([1.24, h, .54, 0x546c47, x, 2 - h * .27, 3.05, 0, 0, .23 * Math.cos(i)]);
      for (let j = -1; j <= 1; j++) {
        const drop = sample(x + j) * h;
        moss.push([.44, drop + .23, .32, j ? 0x749149 : 0x89a254, x + .32 * j, 2.08 - drop * .48, 3.21, 0, 0, j * .25]);
      }
    }
    // 手水舍的瓦坡坐在既有檐板上，柱梁按原开间做木托。
    stone.push([2.59, .092, 1.02, 0x62677a, -5, 4.46, -3 + side * .448, side * .39],
      [2.47, .11, .14, 0x9c6841, -5, 4.22, -3 + side * .79],
      [2.19, .14, .17, 0x865137, -5, 4.1, -3 + side * .5]);
    for (const dx of [-.9, .9]) stone.push([.27, .13, .29, 0xc3965d, -5 + dx, 4.01, -3 + side * .5]);
    for (let i = -6; i <= 6; i++) stone.push([.047, .045, 1.03, 0x82889a, -5 + .2 * i, 4.51, -3 + side * .448, side * .39]);
  }
  stone.push([2.73, .15, .2, 0x52586b, -5, 4.689, -3]);
  batch(root, stone).castShadow = true;
  batch(root, moss, new THREE.IcosahedronGeometry(.5, 0)).castShadow = true;

  // 两侧的树影向参道伸展，中线留亮；随场景风缓慢漂动，不另加灯光。
  const map = paint(512, 512, c => {
    for (let i = 0; i < 46; i++) {
      const x = 256 + (i % 2 ? -1 : 1) * (81 + 95 * sample(i + 4));
      const y = 76 + sample(i) * 360;
      c.fillStyle = '#4235584c';
      c.beginPath(); c.ellipse(x, y, 41, 18, -.51, 0, Math.PI * 2); c.fill();
      for (let j = 0; j < 51; j++) {
        const n = i * 53 + j;
        const dx = 114 * sample(n) - 57, dy = 66 * sample(n + 93) - 33;
        c.fillStyle = j % 3 ? '#3a2a56a0' : '#49396361';
        c.beginPath(); c.ellipse(x + dx, y + dy - dx * .43, 5 + sample(n * 7) * 8, 4, -sample(n + 7), 0, Math.PI * 2); c.fill();
      }
    }
  });
  const shade = decal(12, 12, new THREE.MeshBasicMaterial({
    map, transparent: true, opacity: .24, depthWrite: false, polygonOffset: true, polygonOffsetUnits: -1,
  }), 0, 2.02, -5);
  root.add(shade);
  return () => { shade.position.x = .063 * breeze(0, -5); };
}

export function buildWaterside(id: 'beach' | 'river' | 'shrine', root: THREE.Group): ((t: number) => void) | undefined {
  if (id === 'beach') return coast(root);
  if (id === 'shrine') return shrine(root);
  river(root);
}
