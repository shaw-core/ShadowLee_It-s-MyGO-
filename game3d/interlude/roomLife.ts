import * as THREE from 'three';
import { canvasTex } from './props';
import { details, type Detail } from './roomDetails';
import { surface } from './surface';
import { inWind, breeze, windTime } from './wind';
import { skyline } from './outdoor/skyline';

// 庭院尺寸不变。木栅栏后依次是树冠、街区和山线。
function garden(root: THREE.Group, rain: THREE.IUniform<boolean>) {
  const pane = root.getObjectByName('house_color-window001');
  // 房屋的玻璃有厚度，朝向镜头的那一面就足够了。不要改到卫生间共用的玻璃。
  if (pane instanceof THREE.Mesh) {
    pane.material = surface('glass', 0x92b8d0, null, .105);
    windowRain(pane.material, rain);
  }
  const town = skyline(77, 18, .73, 0x556657);
  town.position.set(11, 0, -5);
  town.scale.y = .69;
  root.add(town);

  const sprigs: Detail[] = [], crowns: Detail[] = [];
  // 围墙之后是一排远树，遮住楼脚和远地面相交的水平线。
  for (let i = 0; i < 42; i++) {
    const a = 2 * Math.PI * i / 42, r = 16 + 1.8 * Math.sin(i * 3.8);
    const x = 11 + r * Math.cos(a), z = -5 + r * Math.sin(a);
    crowns.push([x, .61, z, 6.8, 3.85 + 1.04 * Math.sin(2.1 * i), 6.1, i % 2 ? 0x567460 : 0x496759],
      [x + 1, .90, z - 1, 4.2, 3.1 + Math.cos(4 * i), 4.7, i % 2 ? 0x728859 : 0x5d8565],
      [x - 1.2, 2.12, z, 2.7, 1.4 + .53 * Math.cos(i), 2.4, 0x769359]);
  }
  for (let i = 1; i <= 23; i++) {
    // 顺着 roomDetails 里的灌木椭球种植，叶尖朝向客厅，花序错开。
    const x = 5.15 + i * .49, h = .76 + Math.sin(i * .8) * .24;
    for (let j = 0; j < 18; j++) {
      const a = j * 2.4 + i, k = j / 17;
      const r = Math.sqrt(1 - k * k), dx = Math.cos(a) * .39 * r;
      const z = .52 - Math.abs(Math.sin(a)) * .275 * r;
      sprigs.push([x + dx, .87 + h * (.39 + .44 * k), z, .27, .26 + .11 * Math.cos(i + j), .26,
        k > .76 ? 0xabbb64 : j % 2 ? 0x71964b : 0x568765]);
    }
    if (i % 5 === 2) continue;
    const bud = [0x949ee4, 0xfac5be, 0xffebcd, 0xbeabe8][i % 4];
    for (let j = 0; j < 8; j++) {
      const a = i + j * 2.4;
      crowns.push([x + .10 * Math.cos(i * 4) + .068 * Math.sin(a),
        .87 + h * .74 + .015 * j, .315 + .062 * Math.cos(a), .115, .105, .114, bud]);
    }
  }
  const leaf = new THREE.PlaneGeometry(1, 1, 2, 2);
  const p = leaf.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), t = .5 - p.getY(i), mid = Math.sin(Math.PI * t);
    p.setXYZ(i, x * (.12 + .88 * mid) + .23 * t, .67 * t + mid * (.27 - .42 * Math.abs(x)), -t);
  }
  leaf.computeVertexNormals();
  const leaves = details(root, sprigs, leaf);
  inWind(leaves, 'leaves').castShadow = false;
  leaves.material.side = THREE.DoubleSide;
  inWind(details(root, crowns, new THREE.IcosahedronGeometry(.5)), 'leaves').castShadow = false;
}

// 两层共用胡桃木窗轨和磨砂黄铜吊环。卧室已有窗轨，客厅开窗时只吹起布帘下摆。
function hangCurtains(root: THREE.Group, upstairs: boolean) {
  const rings: Detail[] = [], y = upstairs ? 2.397 : 3.293, z = upstairs ? -3.96 : -2.05;
  const rod: Detail[] = [], supports: Detail[] = [];
  for (const side of [-1, 1]) {
    const x = upstairs ? -.4 + 1.04 * side : 11.45 + 2.1 * side;
    for (let i = -2; i <= 2; i++) rings.push([x + .116 * i, y - .01, z, 1, 1, 1, 0xdebb80]);
    const end = x + side * .307;
    rod.push([end, y, z, .047, .062, .062, 0xb28253]);
    supports.push([end, y, z + .086, .023, .023, .174, 0x9a6849]);
  }
  details(root, supports).castShadow = false;
  details(root, rings, new THREE.TorusGeometry(.033, .006, 5, 12).rotateY(Math.PI / 2)).castShadow = false;
  if (!upstairs) rod.push([11.45, y, z, 4.82, .036, .036, 0xb7865b]);
  details(root, rod, new THREE.CylinderGeometry(.5, .5, 1, 12).rotateZ(Math.PI / 2)).castShadow = false;
}

// 沙发独占一份烘焙材质。电视柜、书架与墙体共用白色，按原模型顶点着色，保留光照贴图和 UV。
function upholstery(root: THREE.Group) {
  const couch = root.getObjectByName('Object_0001_3');
  if (couch instanceof THREE.Mesh) couch.material.color.multiply(new THREE.Color(0x42a0bc));
  const shell = root.getObjectByName('Object_0001');
  if (!(shell instanceof THREE.Mesh)) return;
  const src = shell.material;
  const local = shell.material = src.clone();
  local.customProgramCacheKey = src.customProgramCacheKey;
  local.onBeforeCompile = src.onBeforeCompile;
  local.vertexColors = true;
  const p = shell.geometry.attributes.position, v = new THREE.Vector3();
  const colors = new THREE.BufferAttribute(new Float32Array(p.count * 3).fill(1), 3);
  // 第二套 UV 只给木面铺纹理，墙面共用贴图角落保留的白色小块。
  const uv = new THREE.BufferAttribute(new Float32Array(p.count * 2), 2);
  const oak = new THREE.Color(0xc7a484), cherry = new THREE.Color(0xc89776);
  for (let i = 0; i < p.count; i++) {
    const { x, y, z } = v.fromBufferAttribute(p, i).applyMatrix4(shell.matrixWorld);
    uv.setXY(i, .025, .95);
    const cabinet = x > 7.35 && x < 7.81 && y > 1.12 && y < 1.65 && z > -5.08 && z < -3.07;
    const shelves = x > 7.35 && x < 9.23 && y > 1.12 && y < 3.02 && z > -2.19 && z < -1.89;
    if (cabinet || shelves) {
      const col = cabinet ? cherry : oak;
      colors.setXYZ(i, col.r, col.g, col.b);
      uv.setXY(i, .06 + .44 * (cabinet ? z + 5.08 : x - 7.35), .04 + .40 * (y - 1.12) + .27 * (cabinet ? x - 7.35 : z + 2.19));
    }
  }
  shell.geometry.setAttribute('color', colors);
  shell.geometry.setAttribute('uv1', uv);
  local.map = canvasTex(512, 384, c => {
    c.fillStyle = '#fff'; c.fillRect(0, 0, 512, 384);
    for (let y = -4; y < 390; y++) {
      c.strokeStyle = 'rgba(107,55,31,' + (.11 + .07 * Math.sin(y * .67) + .04 * Math.cos(y * 1.54)) + ')';
      c.beginPath();
      for (let x = 30; x < 512; x += 4) {
        c.lineTo(x, y + 1.8 * Math.sin(.022 * x + .081 * y) + .76 * Math.cos(.067 * x + y * .147));
      }
      c.stroke();
    }
  });
  local.map.channel = 1;
}

function livingTrim(root: THREE.Group) {
  const wood: Detail[] = [];
  // 电视墙的竖格只占两道竖窗与柜边之间的空位，中央的墙面留给窗光。
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      wood.push([7.368, 2.349, -4.075 + s * (1.03 + .039 * i), .036, 2.30, .026, 0xb07750]);
    }
    const z = -4.075 + s * .65;
    for (const y of [1.344, 1.552]) {
      wood.push([7.809, y, z, .019, .019, .145, 0x774a37]);
    }
  }
  wood.push([7.371, 3.46, -4.075, .042, .078, 2.35, 0xac704b]);
  // 层板压口与落地窗的木框。滑窗的竖档和把手随各自轨道错开。
  for (const y of [1.178, 1.466, 1.786, 2.106, 2.426, 2.746, 3.003]) {
    wood.push([8.288, y, -2.181, 1.84, .024, .018, 0xcb9061]);
  }
  for (const x of [9.25, 11.79, 11.962, 13.595]) {
    wood.push([x, 2.235, -1.892, .043, 2.23, .022, 0xc28d63]);
  }
  for (const [x, w] of [[10.52, 2.59], [12.78, 1.67]]) {
    wood.push([x, 3.338, -1.895, w, .064, .029, 0xba7e53],
      [x, 1.14, -1.89, w, .032, .023, 0xb57b55]);
  }
  for (const [x, z] of [[10.864, -1.815], [12.781, -1.851]]) {
    wood.push([x, 2.224, z, .027, 2.135, .026, 0xab7453],
      [x, 2.115, z - .02, .034, .19, .028, 0xa27658]);
  }
  for (const z of [-2.357, -4.012]) wood.push([13.607, 2.495, z, .017, 1.17, .038, 0xc28d63]);
  for (const y of [1.928, 3.062]) wood.push([13.606, y, -3.185, .018, .039, 1.689, 0xb8794c]);
  // 白布壁灯固定在电视柜上方，避开桌面摆件。
  wood.push([7.365, 2.64, -4.86, .033, .143, .088, 0x925635],
    [7.464, 2.668, -4.86, .22, .021, .023, 0xaa7449],
    [7.566, 2.616, -4.86, .021, .092, .021, 0x916341]);
  const trim = details(root, wood);
  trim.material = surface('wood', 0xffffff); trim.castShadow = false;
  const linen = canvasTex(128, 128, c => {
    const g = c.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, '#c78d64'); g.addColorStop(.15, '#ffe3bc');
    g.addColorStop(.60, '#fff4da'); g.addColorStop(1, '#ffddaa');
    c.fillStyle = g; c.fillRect(0, 0, 128, 128);
    c.fillStyle = '#ab6e4228';
    for (let i = 0; i < 128; i += 4) c.fillRect(i, 0, 1, 128);
    c.fillStyle = '#b37a51'; c.fillRect(0, 123, 128, 4);
  });
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(.086, .142, .212, 24), new THREE.MeshBasicMaterial({ map: linen }));
  shade.position.set(7.566, 2.472, -4.86);
  shade.userData.keepMat = shade.userData.noCollide = true; root.add(shade);
}

// 靠窗的扶手余量比另一侧大，留出两人的膝、肘和合照空间。
function cornerPillow(root: THREE.Group) {
  const g = new THREE.SphereGeometry(1, 28, 18), p = g.attributes.position;
  const round = (n: number) => Math.sign(n) * Math.pow(Math.abs(n), .57);
  for (let i = 0; i < p.count; i++) {
    const y = round(p.getY(i)), z = round(p.getZ(i));
    const seam = .07 * Math.cos(y * 7) * Math.sin(z * 11);
    p.setXYZ(i, .074 * round(p.getX(i)) * (1 + seam), .148 * y, .112 * z);
  }
  g.computeVertexNormals();
  const pillow = new THREE.Mesh(g, surface('fabric', 0xffb851));
  pillow.position.set(9.47, 1.606, -3.442); pillow.rotation.set(.12, -.1, -.27);
  pillow.userData.noCollide = pillow.userData.keepMat = pillow.receiveShadow = true;
  root.add(pillow);
}

function downlights(root: THREE.Group) {
  // 对准房屋原模型的 3×3 个筒灯。贴顶结构留出跟随相机的 11cm 余量。
  const trim: Detail[] = [], bulbs: Detail[] = [];
  for (const x of [8.687, 10.959, 13.23]) for (const z of [-2.773, -4.075, -5.376]) {
    trim.push([x, 3.51, z, 1, 1, 1, 0xc9a688]);
    bulbs.push([x, 3.50, z, .103, .011, .103, 0xffdfa8]);
  }
  const profile = [[.052, .008], [.050, -.017], [.062, -.018], [.072, -.015], [.084, .014]];
  details(root, trim, new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 20)).castShadow = false;
  const lamps = details(root, bulbs, new THREE.CylinderGeometry(.5, .5, 1, 20));
  lamps.material = lamps.material.clone();
  lamps.material.emissive.setHex(0xffdca2);
  lamps.castShadow = false;
}

function bedroomLamps(root: THREE.Group) {
  const shade = root.getObjectByName('bedside-shade');
  if (shade instanceof THREE.Mesh) {
    const linen = canvasTex(256, 128, c => {
      const tone = c.createLinearGradient(0, 0, 0, 128);
      tone.addColorStop(0, '#d19165'); tone.addColorStop(.44, '#ffe8b5'); tone.addColorStop(1, '#f8c780');
      c.fillStyle = tone; c.fillRect(0, 0, 256, 128);
      c.fillStyle = '#85534232';
      for (let x = 0; x < 256; x += 8) c.fillRect(x, 0, 2, 128);
      c.fillStyle = '#955a47'; c.fillRect(0, 4, 256, 3); c.fillRect(0, 120, 256, 3);
    });
    shade.material = new THREE.MeshBasicMaterial({ map: linen, side: THREE.DoubleSide });
  }
  const trim: Detail[] = [
    [2.12, .513, -6.25, .17, .026, .17, 0xac704b],
    [2.12, .548, -6.25, .137, .012, .137, 0xdeae6c],
    [2.12, .683, -6.25, .117, .025, .117, 0xe3bb81],
    [2.12, .724, -6.25, .067, .05, .067, 0xc58e52],
    [-2.126, .768, -6.6, .152, .016, .152, 0x754334],
    [-2.126, .780, -6.6, .143, .017, .143, 0xe27e42],
    [-2.126, .793, -6.6, .044, .023, .044, 0xcc986c],
    [-2.078, .792, -6.60, .021, .013, .021, 0xffe9b4],
  ];
  details(root, trim, new THREE.CylinderGeometry(.48, .50, 1, 24)).castShadow = false;
  details(root, [
    [2.12, .721, -6.25, .28, .28, .28, 0xb27246],
    [2.12, .880, -6.25, .20, .20, .20, 0xad7045],
  ], new THREE.TorusGeometry(.5, .018, 6, 24).rotateX(Math.PI / 2)).castShadow = false;
  // 灯臂的灯口朝向靠墙一侧，光斑收在桌板内，避开屏幕。
  const pool = canvasTex(96, 96, c => {
    const g = c.createRadialGradient(48, 48, 0, 48, 48, 48);
    g.addColorStop(0, '#ffcd838f'); g.addColorStop(.62, '#ffb65055'); g.addColorStop(1, '#ffc98000');
    c.fillStyle = g; c.fillRect(0, 0, 96, 96);
  });
  const spot = new THREE.Mesh(new THREE.PlaneGeometry(.344, .34), new THREE.MeshBasicMaterial({
    map: pool, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .69,
  }));
  spot.position.set(-2.2, .761, -6.577); spot.rotation.x = -Math.PI / 2;
  spot.userData.keepMat = spot.userData.noCollide = true;
  root.add(spot);
}

// 原布料贴上缝边。下摆用相对形变目标轻摆，杆、腰带与窗台摆件保持不动。
function bedroomCurtains(root: THREE.Group) {
  const hem = canvasTex(128, 512, c => {
    c.fillStyle = '#fff'; c.fillRect(0, 0, 128, 512);
    c.fillStyle = '#b5c7e2'; c.fillRect(0, 0, 128, 22); c.fillRect(0, 470, 128, 42);
    c.fillStyle = '#ffebbe';
    for (const y of [16, 468, 476, 502]) c.fillRect(0, y, 128, 3);
    for (let x = 8; x < 128; x += 16) {
      c.save(); c.translate(x, 490); c.rotate(Math.PI / 4); c.fillRect(-3, -3, 6, 6); c.restore();
    }
  });
  const curtains: THREE.Mesh[] = [];
  for (const m of root.getObjectsByProperty('name', 'curtain')) {
    if (!(m instanceof THREE.Mesh)) continue;
    m.material.map = hem; m.material.needsUpdate = true;
    const geo = m.geometry, p = geo.attributes.position, delta = [];
    for (let i = 0; i < p.count; ++i) {
      const free = 1 - THREE.MathUtils.smoothstep(p.getY(i), .19, .97);
      delta.push(.025 * free, .004 * free, -.042 * free * (.8 + .2 * Math.sin(29 * p.getX(i))));
    }
    geo.morphTargetsRelative = true;
    geo.morphAttributes.position = [new THREE.Float32BufferAttribute(delta, 3)];
    m.updateMorphTargets(); curtains.push(m);
  }
  return (t: number) => {
    for (let i = 0; i < curtains.length; i++) {
      curtains[i].morphTargetInfluences![0] = .45 + .26 * breeze(root.position.x - 1.44 + i * 2.08, -3.96) + .10 * Math.sin(t * 2.7 + i);
    }
  };
}

// 雨珠只画在原有玻璃上。使用世界坐标，移动镜头时不会跟着屏幕滑动。
export function windowRain(mat: THREE.MeshToonMaterial, rain: THREE.IUniform<boolean>) {
  const apply = mat.onBeforeCompile;
  mat.customProgramCacheKey = () => 'home-glass';
  mat.onBeforeCompile = (shader, renderer) => {
    apply.call(mat, shader, renderer);
    shader.uniforms.uRain = rain;
    shader.uniforms.uTime = windTime;
    shader.vertexShader = 'varying vec2 paneUV;\n' + shader.vertexShader.replace('#include <project_vertex>', `
      #include <project_vertex>
      paneUV = (modelMatrix * vec4(transformed, 1.)).xy;
    `);
    shader.fragmentShader = 'uniform bool uRain; uniform float uTime; varying vec2 paneUV;\n' +
      shader.fragmentShader.replace('#include <opaque_fragment>', `
        if (uRain) {
          vec2 tile = paneUV * vec2(14., 6.);
          float lane = fract(sin(floor(tile.x) * 85.37) * 315.13);
          tile.y += lane * 9. + pow(lane, 5.) * uTime * 1.7;
          float offset = fract(sin(dot(floor(tile), vec2(18.73,27.51))) * 121.26);
          vec2 d = fract(tile) - vec2(.21 + offset * .58, .24 + .52 * fract(offset * 6.1));
          float drop = 1. - smoothstep(.036, .073 + .073 * offset, length(d * vec2(1.02, 1.18 - .42 * lane)));
          outgoingLight += vec3(.39,.48,.57) * drop * smoothstep(-.04, .04, -d.y);
          diffuseColor.a += drop * .31;
        }
        #include <opaque_fragment>
      `);
  };
}

/** 在碰撞网格生成之后调用。只对当前楼层更新布料。 */
export function buildRoomLife(id: 'house' | 'up', root: THREE.Group, rain: THREE.IUniform<boolean>) {
  hangCurtains(root, id === 'up');
  if (id === 'house') {
    garden(root, rain);
    upholstery(root);
    livingTrim(root);
    cornerPillow(root);
    downlights(root);
    return;
  }
  bedroomLamps(root);
  return bedroomCurtains(root);
}
