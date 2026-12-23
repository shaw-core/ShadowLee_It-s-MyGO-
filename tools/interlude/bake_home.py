# 间章一楼光照烘焙：Cycles 把傍晚的太阳 + 天光 + 屋里暖灯烘成一张 lightmap（第二套 UV）
# 用法：blender -b -P bake_home.py -- <分辨率> <采样>   （输出 /tmp/bake/house_baked.glb + lightmap.exr）
# 太阳方向必须和 home.ts 里实时太阳一致：three 坐标 SUN_DIR = (-14, 10, 10)
import bpy, mathutils, math, sys, os
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
RES = int(args[0]) if args else 1024
SAMP = int(args[1]) if len(args) > 1 else 32
SRC = '/home/claude/cm/out/house.glb'
OUT = '/tmp/bake/'
os.makedirs(OUT, exist_ok=True)
F = 1.12
PALETTE = {
  'color-white': 0xf4efe6, 'plastic-white': 0xfafafa, 'color-lightGrey': 0xe6e0d6, 'color-Grey': 0xbdb5aa,
  'color-darkGrey': 0x5c5866, 'color-black': 0x3a3640, 'color-brown': 0x8f5f3e, 'color-green': 0x7fae5e,
  'metal-Grey': 0xb8bdc4, 'metal-DarkGrey': 0x6a6e76, 'metal-mirror': 0xdce8f2, 'material': 0xe2d4bc, 'floor-wood': 0xb07a4a,
}
GLASS = ('glass', 'window', 'mirror')
HEAVY = ('metal-Grey', 'plastic-white', 'color-green')   # 面数太多 / 屋外草地：不烘，但参与遮挡

def lin(h):
    c = [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c] + [1]
def t2b(x, y, z): return mathutils.Vector((x, -z, y))   # three → blender

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
sc = bpy.context.scene
# 室内和外观两个模型各有一块一楼地板，顶面完全重合：烘出来是黑的。留外观那块（更大），删室内那块
for o in list(sc.objects):
    if o.type == 'MESH' and o.name == 'house_floor-wood': bpy.data.objects.remove(o, do_unlink=True)
objs = [o for o in sc.objects if o.type == 'MESH']
targets = []
for o in objs:
    mname = o.data.materials[0].name if o.data.materials else 'none'
    base = mname.split('.')[0]
    mat = bpy.data.materials.new(mname + '_bk'); mat.use_nodes = True
    nt = mat.node_tree; bsdf = nt.nodes['Principled BSDF']
    if any(g in base for g in GLASS):
        nt.nodes.remove(bsdf); tr = nt.nodes.new('ShaderNodeBsdfTransparent')
        nt.links.new(tr.outputs[0], nt.nodes['Material Output'].inputs[0])
    else:
        bsdf.inputs['Base Color'].default_value = lin(PALETTE.get(base, 0xcfc8be)); bsdf.inputs['Roughness'].default_value = 0.85
        if base not in HEAVY: targets.append(o)
    mat['src_name'] = mname
    o.data.materials[0] = mat
print('targets', [o.name for o in targets])

# 合成一个物体，统一展 UV
bpy.ops.object.select_all(action='DESELECT')
for o in targets: o.select_set(True)
bpy.context.view_layer.objects.active = targets[0]
bpy.ops.object.join()
bk = bpy.context.view_layer.objects.active; bk.name = 'house_baked'
me = bk.data
# 室内模型和外观模型有不少重合的面（同一面墙两份）：烘焙光线从面上出发就被另一份挡住，烘出纯黑。
# 找出朝向相同、贴在一起的面，删掉外观模型那份（材质名带 .002 的那份；分不出来就删面积小的）
import bmesh
from mathutils.bvhtree import BVHTree
bm = bmesh.new(); bm.from_mesh(me)
bmesh.ops.triangulate(bm, faces=bm.faces[:]); bm.faces.ensure_lookup_table()
tree = BVHTree.FromBMesh(bm)
def ext(f): return me.materials[f.material_index].get('src_name', '').endswith('.002')
kill = set()
for f in bm.faces:
    if f.index in kill: continue
    # 面内均匀撒 10 个点：任何一个点落在另一张同向的面上就算重合（两份网格的三角剖分不一样，常常只是部分重叠）
    vs = [v.co for v in f.verts[:3]]
    pts = [(vs[0] * a + vs[1] * b + vs[2] * (6 - a - b)) / 6 for a in range(1, 5) for b in range(1, 6 - a)]
    done = False
    for q in pts:
        for (loc, nrm, idx, dist) in tree.find_nearest_range(q, 0.006):
            if idx == f.index or idx in kill or dist > 0.005: continue
            g = bm.faces[idx]
            if set(g.verts) & set(f.verts): continue
            if g.normal.dot(f.normal) < 0.98 or abs((q - g.verts[0].co).dot(g.normal)) > 0.005: continue
            drop = g if ext(g) and not ext(f) else f if ext(f) and not ext(g) else (g if g.calc_area() <= f.calc_area() else f)
            kill.add(drop.index)
            if drop is f: done = True; break
        if done: break
bmesh.ops.delete(bm, geom=[bm.faces[i] for i in kill], context='FACES')
bm.to_mesh(me); bm.free()
print('coplanar duplicates removed', len(kill))
if len(me.uv_layers) == 0: me.uv_layers.new(name='UVMap')
lm = me.uv_layers.new(name='lm'); me.uv_layers.active = lm
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.0015, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
bpy.ops.uv.pack_islands(margin=0.0015, rotate=True)
bpy.ops.object.mode_set(mode='OBJECT')

img = bpy.data.images.new('lightmap', RES, RES, float_buffer=True, alpha=False)
for m in me.materials:
    nt = m.node_tree; n = nt.nodes.new('ShaderNodeTexImage'); n.image = img
    uvn = nt.nodes.new('ShaderNodeUVMap'); uvn.uv_map = 'lm'; nt.links.new(uvn.outputs[0], n.inputs[0])
    nt.nodes.active = n; n.select = True

# ---- 灯 ----
d = t2b(-14, 10, 10).normalized()
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sc.collection.objects.link(sun)
sun.data.energy = 4.2; sun.data.color = (1.0, 0.74, 0.5); sun.data.angle = math.radians(2.5)
sun.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = (0.42, 0.5, 0.78, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 2.0
# 吸顶灯：圆形面光源，贴着天花板往下照（软阴影）
for (x, z, p) in [(9.4, -4.2, 90), (11.8, -6.4, 70), (13.3, -6.2, 36), (6.8, -7.0, 55), (11.6, -3.2, 66)]:
    L = bpy.data.objects.new('al', bpy.data.lights.new('al', 'AREA')); L.data.shape = 'DISK'; L.data.size = 0.7
    L.data.energy = p; L.data.color = (1.0, 0.82, 0.62); L.location = t2b(x, 3.45, z); sc.collection.objects.link(L)
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = SAMP
sc.cycles.sample_clamp_indirect = 2.5; sc.cycles.max_bounces = 4; sc.cycles.diffuse_bounces = 3; sc.cycles.glossy_bounces = 0; sc.cycles.transparent_max_bounces = 4
sc.render.threads_mode = 'AUTO'
bpy.ops.object.select_all(action='DESELECT'); bk.select_set(True); bpy.context.view_layer.objects.active = bk
import time; t = time.time()
bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=6, margin_type='EXTEND', use_clear=True)
print('BAKE_SECONDS', round(time.time() - t, 1))
import numpy as np
px = np.empty(RES * RES * 4, np.float32); img.pixels.foreach_get(px)
np.save(OUT + 'lightmap.npy', px.reshape(RES, RES, 4)[::-1, :, :3])   # 上下翻成图片坐标

# 还原材质名（游戏按材质名配色），去掉烘焙节点
for o in sc.objects:
    if o.type != 'MESH': continue
    for i, m in enumerate(o.data.materials):
        nm = bpy.data.materials.new(m['src_name']); o.data.materials[i] = nm
        # 颜色各不相同，免得 gltf-transform 的 dedup 把同样默认值的材质合并、丢掉名字
        nm.diffuse_color = lin(PALETTE.get(m['src_name'].split('.')[0], 0xcfc8be + i))
bpy.ops.object.select_all(action='SELECT')
for o in sc.objects:
    if o.type != 'MESH': o.select_set(False)
bpy.ops.export_scene.gltf(filepath=OUT + 'house_baked.glb', use_selection=True, export_format='GLB', export_texcoords=True, export_normals=True, export_yup=True)
print('DONE')
