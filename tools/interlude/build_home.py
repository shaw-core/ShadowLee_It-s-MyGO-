# 组装间章场景：Comicaroid 的一户建（1F 室内 + 外观）放进 Street_[town] 的一块空地
import bpy, mathutils, sys
D = '/home/claude/cm/'
LOT = (3.8, 18.5, -1.5, 12.5)          # 街道里要清空的地块（Blender 坐标 x0,x1,y0,y1）
HOUSE_OFF = mathutils.Vector((-0.4, 4.37, -0.6))

def imp(path):
    before = set(bpy.context.scene.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    new = [o for o in bpy.context.scene.objects if o not in before]
    # 把层级拍平成世界坐标
    for o in new:
        if o.type == 'MESH':
            mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
    meshes = [o for o in new if o.type == 'MESH']
    for o in new:
        if o.type != 'MESH': bpy.data.objects.remove(o, do_unlink=True)
    return meshes

def bbox(o):
    ws = [o.matrix_world @ mathutils.Vector(v) for v in o.bound_box]
    return [min(w[i] for w in ws) for i in range(3)], [max(w[i] for w in ws) for i in range(3)]

def join_by_material(objs, prefix):
    groups = {}
    for o in objs:
        m = o.data.materials[0].name if o.data.materials else 'none'
        groups.setdefault(m, []).append(o)
    out = []
    for m, os_ in groups.items():
        bpy.ops.object.select_all(action='DESELECT')
        for o in os_: o.select_set(True)
        bpy.context.view_layer.objects.active = os_[0]
        if len(os_) > 1: bpy.ops.object.join()
        j = bpy.context.view_layer.objects.active
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        j.name = f'{prefix}_{m}'; out.append(j)
    return out

bpy.ops.wm.read_factory_settings(use_empty=True)
# ---- 街道 ----
town = imp(D + 'street_town/scene.gltf')
removed = 0
for o in list(town):
    mn, mx = bbox(o); cx, cy = (mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2
    if LOT[0] < cx < LOT[1] and LOT[2] < cy < LOT[3]:
        town.remove(o); bpy.data.objects.remove(o, do_unlink=True); removed += 1
# 太细的大网格减面
for o in town:
    tri = sum(len(p.vertices) - 2 for p in o.data.polygons)
    if tri > 8000:
        m = o.modifiers.new('dec', 'DECIMATE'); m.ratio = 0.3
        bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='dec')
print('town removed', removed)
town = join_by_material(town, 'town')
# ---- 房子 ----
house_in = imp(D + 'house_1f_interior/scene.gltf')
# 厕所门的门板拿掉（豆沙坐在门口对着马桶直播）
for o in list(house_in):
    if o.name == 'Object_65': house_in.remove(o); bpy.data.objects.remove(o, do_unlink=True)
house = house_in + imp(D + 'house_exterior/scene.gltf')
for o in house:
    o.matrix_world.translation += HOUSE_OFF
    mn, mx = bbox(o)
    # 一楼地板（整块的灰色厚板）单独一个材质，网页里贴木地板
    if o.data.materials and o.data.materials[0].name.split('.')[0] == 'color-Grey' and (mx[0] - mn[0]) > 8 and (mx[1] - mn[1]) > 4 and (mx[2] - mn[2]) < 0.4 and mn[2] > 0.6:
        o.data = o.data.copy(); mat = o.data.materials[0].copy(); mat.name = 'floor-wood'; o.data.materials[0] = mat; mat.use_nodes and mat.node_tree.nodes.get('Principled BSDF') and mat.node_tree.nodes['Principled BSDF'].inputs['Base Color'].__setattr__('default_value', (0.55, 0.38, 0.22, 1)); print('FLOOR', o.name, [round(v,2) for v in mn], [round(v,2) for v in mx])
house = join_by_material(house, 'house')
tri = lambda os_: sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in os_)
print('town', len(town), tri(town), 'house', len(house), tri(house))
for name, objs in (('town', town), ('house', house)):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=D + f'out/{name}.glb', use_selection=True, export_format='GLB', export_apply=True, export_yup=True)
