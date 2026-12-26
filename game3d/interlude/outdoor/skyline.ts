import * as THREE from 'three';
import { windTime } from '../wind';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { M, paint, groundShadows } from './kit';

// 远楼共用一张八行八列的立面图。暖色玻璃单独提取作夜间亮窗，不把整块墙面一起提亮。
let sheet: THREE.Texture;
function windows() {
  if (sheet) return sheet;
  let seed = 531;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  sheet = paint(512, 512, c => {
    c.fillStyle = '#b4a5a6'; c.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 64) {
      const shade = c.createLinearGradient(0, y, 0, y + 64);
      shade.addColorStop(0, '#6c627d'); shade.addColorStop(.21, '#a4909e'); shade.addColorStop(1, '#bfaca4');
      c.fillStyle = shade; c.fillRect(0, y, 512, 62);
      for (let x = 0; x < 512; x += 64) {
        const w = random() < .27 ? 24 : 41;
        const l = x + (64 - w) / 2;
        const lit = random() < .34;
        c.fillStyle = '#514d65'; c.fillRect(l - 2, y + 10, w + 4, 37);
        c.fillStyle = lit ? '#ffb068' : '#5b607d'; c.fillRect(l, y + 13, w, 31);
        c.fillStyle = lit ? '#ffdf98' : '#8588a7'; c.fillRect(l, y + 13, w, 13);
        c.fillStyle = lit ? '#d78850' : '#72728a';
        if (random() < .6) c.fillRect(l, y + 13, 7 + random() * 9, 31);
        c.fillStyle = '#63586d'; c.fillRect(x + 31, y + 12, 2, 32);
        c.fillStyle = '#d3beb5'; c.fillRect(l - 3, y + 45, w + 6, 3);
        if (random() < .24) {
          c.fillStyle = '#746f84'; c.fillRect(x + 34, y + 50, 20, 11);
          c.fillStyle = '#c2b4b4'; c.fillRect(x + 35, y + 49, 18, 10);
          c.fillStyle = '#7e7485'; c.beginPath(); c.arc(x + 41, y + 54, 4, 0, 2 * Math.PI); c.fill();
        }
      }
    }
  });
  sheet.wrapS = sheet.wrapT = THREE.RepeatWrapping;
  return sheet;
}

/** 远景：一圈低矮的城市剪影（窗户在夜里会亮），挡住世界尽头 */
export function skyline(radius: number, n: number, seed = 1, groundCol = 0x8a8f7a, groundY = -0.18, baseY = 0, site?: 'roof' | 'river' | 'street') {
  const g = new THREE.Group();
  let state = Math.round(1000 * seed);
  const rnd = () => (state = state * 16807 % 2147483647) / 2147483647;
  const mat = new THREE.MeshBasicMaterial({ map: windows(), vertexColors: true });
  const lights = mat.userData.windowLights = { value: 0 };
  mat.onBeforeCompile = shader => {
    shader.uniforms.uWindowLight = lights;
    shader.uniforms.townTime = windTime;
    shader.fragmentShader = 'uniform float uWindowLight, townTime;\n' + shader.fragmentShader.replace('#include <map_fragment>', `
      vec3 facade = texture2D(map, vMapUv).rgb;
      float lit = smoothstep(.24, .52, facade.r - facade.b);
      diffuseColor.rgb *= facade;
      // 只在夜里改变少量房间的灯光。变化按房间成组，过渡约两秒。
      vec2 cell = floor(vMapUv * 8.);
      float seed = fract(sin(dot(cell, vec2(11.37, 73.62))) * 4621.);
      float occupied = smoothstep(-.98, -.89, sin(townTime * (.09 + .037 * seed) + seed * 93.));
      vec3 room = mix(vec3(.18, .15, .21), vec3(1., .58, .24), .23 + .77 * occupied);
      diffuseColor.rgb = mix(diffuseColor.rgb, room, lit * uWindowLight);
    `);
  };
  const towers: THREE.BufferGeometry[] = [];
  const bases: [number, number, number, number][] = [];
  const block = (a: number, r: number, y: number, w: number, h: number, tint: number, variant: number) => {
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    // 天台与河堤的两条铁路需要把整栋楼和屋顶一起避开。
    if (site === 'river' && Math.abs(x - 14) < w * .71 + 2.3) return;
    if (site === 'roof' && Math.abs(z + 22) < w * .71 + .9) return;
    if (site === 'roof') bases.push([x, z, w, w]);
    const angle = .18 + seed + (variant % 3 - 1) * .17;
    const finish = (part: THREE.BufferGeometry) => towers.push(part.rotateY(angle).translate(x, y, z));
    const geo = new THREE.BoxGeometry(w, h, w);
    const { uv, position, normal } = geo.attributes;
    const colors: number[] = [];
    const plaster = new THREE.Color([0xffefe2, 0xc1cadf, 0xffddbf, 0xd5c3cd, 0xc8cfce][variant % 5]);
    const sun = new THREE.Vector3(-14, 10, 10).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), -angle);
    for (let k = 0; k < uv.count; k++) {
      // 顶面只取檐口下方的素色墙漆，避免把整排窗格平铺到屋顶。
      if (normal.getY(k) > 0.5) uv.setXY(k, 0.007, 0.018);
      else uv.setXY(k, (uv.getX(k) * Math.round(w / 2) + variant * 3) / 8, (uv.getY(k) * Math.round(h / 2.6) + variant) / 8);
      const key = Math.max(0, sun.dot(new THREE.Vector3().fromBufferAttribute(normal, k)));
      const light = tint * (position.getY(k) > 0 ? .96 : .54);
      colors.push(light * plaster.r * (.52 + key), light * plaster.g * (.59 + key * .72), light * plaster.b * (.83 + key * .24));
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    finish(geo.translate(0, h / 2, 0));
    // 折板屋顶、阳台、压顶和水箱共用立面图的素色区，与所有窗格合成一个网格。
    function trim(part: THREE.BufferGeometry, shade: number) {
      const { position, normal, uv } = part.attributes, tints = [];
      for (let i = 0; i < position.count; i++) {
        uv.setXY(i, .007, .018);
        const value = shade * (.87 + .21 * normal.getY(i) - .27 * normal.getX(i));
        tints.push(value, value * .97, value * 1.06);
      }
      part.setAttribute('color', new THREE.Float32BufferAttribute(tints, 3));
      finish(part);
    }
    if (h < 9 && variant % 3) {
      const slope = .42, span = w * .5 + .38;
      for (const side of [-1, 1]) {
        const roof = new THREE.BoxGeometry(w + .65, .23, span / Math.cos(slope) + .06);
        trim(roof.rotateX(side * slope).translate(0, h + span * .5 * Math.tan(slope), side * span * .5), variant % 2 ? .47 : .63);
      }
      const gable = new THREE.CylinderGeometry(.5, .5, w, 3).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2);
      trim(gable.scale(1, span * Math.tan(slope) / .75, w / .866).translate(0, h + span * Math.tan(slope) / 3, 0), .85);
    } else {
      trim(new THREE.BoxGeometry(w + .4, .27, w + .4).translate(0, h, 0), 1.12);
      if (variant % 2) trim(new THREE.BoxGeometry(w * .48, 1.62, w * .42).translate(-.13 * w, h + .86, .16 * w), .93);
      if (variant % 4 === 2) {
        trim(new THREE.CylinderGeometry(.94, .94, 2.25, 10).translate(1, h + 1.2, 0), 1.35);
        trim(new THREE.CylinderGeometry(.07, .08, 4.5, 5).translate(-1, h + 2.26, 0), .53);
      }
      if (variant % 3 === 1) {
        const floors = Math.round(h / 2.6);
        for (let j = 1; j < floors; ++j)
          trim(new THREE.BoxGeometry(w + .75, .22, w + .75).translate(0, j * h / floors, 0), 1.14);
      }
    }
  };
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + seed, w = 6 + rnd() * 6, h = 6 + rnd() * 16;
    const r = radius * (0.75 + rnd() * 0.5), y = baseY - 0.5;
    block(a, r, y, w, h, 0.76 + rnd() * 0.4, i);
    block(a + 0.13, radius * (0.48 + rnd() * 0.17), y, 6 + rnd() * 4, 4 + rnd() * 4, 0.87, i + 1);
  }
  // 从晾衣台俯视时能看到相邻街坊的低矮坡顶，和远处的站前公寓错层。
  if (site === 'roof') {
    for (let i = 0; i < 9; i++) {
      const a = i * Math.PI * 2 / 9 + .12;
      block(a, 13 + rnd() * 1.6, baseY - .4, 5.4 + rnd() * 1.1, 4.2 + rnd() * .95, .91, 1 + (i % 2));
    }
    groundShadows(g, groundY, bases);
  }
  g.add(M(mergeGeometries(towers), mat, 0, 0, 0, false, false));
  if (site === 'street') return g; // 街道已有延伸至远处的柏油地面
  // 远处的地面（不然地平线下面会露出背景色）
  const gr = new THREE.Mesh(new THREE.CircleGeometry(260, 48), new THREE.MeshToonMaterial({ color: groundCol }));
  gr.rotation.x = -Math.PI / 2; gr.position.y = groundY; gr.receiveShadow = true; gr.userData.keepMat = true; gr.userData.noCollide = true; g.add(gr);
  return g;
}
