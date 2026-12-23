# 二楼：Comicaroid 的「家具齐全的公寓房间」当作豆沙和小室的二楼房间（单独一个场景，上楼时才加载）
import bpy, mathutils, sys
sys.path.insert(0, '/home/claude/shadowlee_it-s-mygo-/tools/interlude')
D = '/home/claude/cm/'
bpy.ops.wm.read_factory_settings(use_empty=True)
before = set(bpy.context.scene.objects)
bpy.ops.import_scene.gltf(filepath=D + 'room_apartment_furniture/scene.gltf')
new = [o for o in bpy.context.scene.objects if o not in before]
for o in new:
    if o.type == 'MESH':
        mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
for o in new:
    if o.type != 'MESH': bpy.data.objects.remove(o, do_unlink=True)
objs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
# 房间放到原点附近：x 居中，y（进深）从 0 开始，地面 z=0
mn = [min((o.matrix_world @ mathutils.Vector(v))[i] for o in objs for v in o.bound_box) for i in range(3)]
mx = [max((o.matrix_world @ mathutils.Vector(v))[i] for o in objs for v in o.bound_box) for i in range(3)]
off = mathutils.Vector((-(mn[0] + mx[0]) / 2, -mn[1], 0))
for o in objs: o.matrix_world.translation += off
print('SIZE', [round(mx[i] - mn[i], 2) for i in range(3)])
for o in objs:
    o.data = o.data.copy()
    tri = sum(len(p.vertices) - 2 for p in o.data.polygons)
    if tri > 2500:
        m = o.modifiers.new('dec', 'DECIMATE'); m.ratio = 0.3
        bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='dec')
groups = {}
for o in objs: groups.setdefault(o.data.materials[0].name if o.data.materials else 'none', []).append(o)
out = []
for m, os_ in groups.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in os_: o.select_set(True)
    bpy.context.view_layer.objects.active = os_[0]
    if len(os_) > 1: bpy.ops.object.join()
    j = bpy.context.view_layer.objects.active; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); j.name = 'up_' + m; out.append(j)
print('TRIS', sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in out))
bpy.ops.object.select_all(action='DESELECT')
for o in out: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=D + 'out/upstairs.glb', use_selection=True, export_format='GLB', export_apply=True, export_yup=True)
