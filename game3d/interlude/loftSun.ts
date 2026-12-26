import * as THREE from 'three';
import type { SkyMode } from './outdoor/state';

// 所有漫反射和高光都在接收光的真实表面计算。窗外的天空、玻璃、人物和道具不参与。
const paper = `
  // 墙角、踢脚线附近的遮蔽；床头壁灯与地板的反光留在墙纸上。
  float corner = max(roomEdge.x, roomEdge.y);
  float low = min(p.y, 2.5 - p.y);
  outgoingLight *= .78 + .22 * smoothstep(.02, .52, min(low, corner));
  float bed = length((p - vec3(2.4, .9, -6.25)) * vec3(2., .86, 1.2));
  float cove = 1. - smoothstep(.11, 1.0, bed);
  float bounce = (1. - smoothstep(.0, 1.85, p.y)) * smoothstep(.0, .38, p.y);
  outgoingLight += diffuseColor.rgb * (vec3(.125, .057, .019) * cove + loftTint * (.16 * bounce + .29 * sky));
`;

const boards = `
  // 半哑光木蜡反光。沿镜面方向找窗洞，在窗框边缘逐渐消退。
  vec3 rayToWindow = inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix);
  vec2 frame = abs(p.xy + rayToWindow.xy * (-3.8 - p.z) / max(.04, rayToWindow.z) - vec2(-.4, 1.35));
  float gleam = (1. - smoothstep(.38, 1.57, frame.x)) * (1. - smoothstep(.44, 1.12, frame.y));
  gleam *= smoothstep(.05, .46, rayToWindow.z) * (.34 + diffuseColor.r);
  outgoingLight *= .76 + .24 * smoothstep(.02, .5, min(roomEdge.x, roomEdge.y));
  outgoingLight += loftTint * (.34 * gleam + .26 * sky * diffuseColor.rgb);
`;

const oak = `
  // 木器已有实木纹，斜视时让透明漆把窗光保留在倒角上。
  float facing = clamp(dot(eye, normal), 0., 1.);
  float lip = 4. * facing * (1. - facing);
  float coat = pow(max(0., dot(reflection, normalize(port))), 11.);
  outgoingLight *= vec3(1., .87, .77) * (.945 + .08 * lip);
  outgoingLight += loftTint * (.37 * sky * diffuseColor.rgb + .36 * coat + .065 * lip);
`;

const cotton = `
  // 只在被面留下绗缝和松软的压痕。下垂的格布有独立的顶点褶皱。
  if (vLocalNormal.y > .2) {
    vec2 q = vSurface.xz;
    vec2 quilt = q * vec2(5.2, 4.8) + .045 * sin(16. * q.yx);
    vec2 toThread = abs(fract(quilt) - .5);
    float seam = min(toThread.x, toThread.y);
    float loft = cos(21. * q.x + sin(11. * q.y)) * sin(7. * q.y);
    outgoingLight *= .97 + .038 * loft - .085 * (1. - smoothstep(0., .074, seam));
    outgoingLight += .032 * (1. - smoothstep(.006, .013, abs(abs(q.y) - .698)));
  }
`;

type Mat = THREE.MeshToonMaterial;

/** 仅铺在格被圆角内的平顶上。被面起伏随绗缝止于折角，不参与角色碰撞。 */
function quiltFace(duvet: THREE.Mesh, cloth: Mat) {
  const { width, depth, height } = (duvet.geometry as THREE.BoxGeometry).parameters;
  const radius = height / 2;
  const w = width - 2 * radius, d = depth - 2 * radius;
  const top = new THREE.PlaneGeometry(w, d, 42, 54).rotateX(-Math.PI / 2);
  const { position, uv } = top.attributes, colors: number[] = [];
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), z = position.getZ(i);
    const edge = THREE.MathUtils.smoothstep(Math.min(w / 2 - Math.abs(x), d / 2 - Math.abs(z)), 0, .115);
    const tuck = Math.cos(29 * z + .4 * Math.sin(12 * x)) * Math.cos(25 * x + .9 * Math.sin(8 * z));
    const ridge = Math.sin(13 * z + 7 * x + 2 * Math.cos(8 * x)) + .42 * Math.sin(39 * x - 9 * z);
    position.setY(i, radius + .001 + edge * (.026 + .011 * ridge + .006 * tuck));
    const shade = .951 + edge * (.035 + .098 * ridge + .042 * tuck);
    colors.push(shade, shade, shade);
    // 平面与原 RoundedBoxGeometry 的顶面使用同一段 UV，绕过两边的圆角弧长。
    uv.setXY(i, .5 + x / (w + Math.PI * radius / 2), .5 - z / (d + Math.PI * radius / 2));
  }
  top.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  top.computeVertexNormals();
  const mesh = new THREE.Mesh(top, cloth);
  mesh.userData.noCollide = mesh.userData.keepMat = mesh.receiveShadow = true;
  duvet.add(mesh);
}

/** 延用窗框真实投影。远一点的灯位缩小光束在房间里的发散角，窗棂阴影不随镜头移动。 */
export function buildLoftSun(root: THREE.Group, floor: Mat, wall: Mat, wood: Mat[], duvet: THREE.Mesh, quilt: Mat) {
  const win = new THREE.SpotLight(0xffc28d, 68, 18, .295, .35, 1.45);
  win.position.set(-3.8, 4.46, 1.7);
  win.target.position.set(1.31, 0, -7.02);
  win.castShadow = true;
  win.shadow.mapSize.set(1024, 1024);
  win.shadow.bias = -.00018;
  win.shadow.normalBias = .008;
  win.shadow.radius = 2;
  root.add(win, win.target);

  const origin = { value: new THREE.Vector3() };
  const tint = { value: new THREE.Color() };
  function finish(mat: Mat, name: string, effect: string) {
    const apply = mat.onBeforeCompile, key = mat.customProgramCacheKey();
    mat.customProgramCacheKey = () => key + '-loft-' + name;
    mat.onBeforeCompile = (shader, renderer) => {
      apply.call(mat, shader, renderer);
      shader.uniforms.loftOrigin = origin;
      shader.uniforms.loftTint = tint;
      shader.vertexShader = 'uniform vec3 loftOrigin; varying vec3 vLoftPos;\n' + shader.vertexShader.replace('#include <project_vertex>', `
        #include <project_vertex>
        vLoftPos = (modelMatrix * vec4(transformed, 1.)).xyz - loftOrigin;
      `);
      shader.fragmentShader = 'uniform vec3 loftTint; varying vec3 vLoftPos;\n' + shader.fragmentShader.replace('#include <opaque_fragment>', `
        vec3 p = vLoftPos;
        vec3 port = vec3(-.4, 1.35, -3.8) - p;
        vec2 roomEdge = vec2(2.4) - abs(p.xz + vec2(0., 6.2));
        float sky = 1. / (1. + .53 * dot(port, port));
        ${effect}
        #include <opaque_fragment>
      `);
    };
  }
  finish(floor, 'floor', boards);
  finish(wall, 'walls', paper);
  for (const mat of wood) finish(mat, 'wood', oak);
  quiltFace(duvet, quilt);
  finish(quilt, 'quilt', cotton);
  return (mode: SkyMode) => {
    root.getWorldPosition(origin.value);
    const dusk = mode === 'dusk', rain = mode === 'rain';
    const color = dusk ? 0xffbc80 : rain ? 0xc5e4ff : mode === 'festival' ? 0xb8abff : 0x8eafff;
    win.color.set(color);
    win.intensity = dusk ? 68 : rain ? 9 : 8;
    tint.value.set(color).multiplyScalar(dusk ? .49 : rain ? .19 : .097);
  };
}
