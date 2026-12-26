"""海月薰模型（模型制作：婷_TiNg-）→ 游戏用 GLB。只在本地转换和使用：没有二次分发授权，产物在 .gitignore 里。
用法：python -I kaoru.py <解压目录> <输出.glb>"""
import bpy, sys, os, glob
import numpy as np
SRC, OUT = sys.argv[-2:]
REN = {'体': '身体', '面': '脸', '口内': '口腔', '目': '瞳', 'Hi': '瞳Highlight', '眼线': '睫线', '发底': 'hair底', '后发': 'hair后', '前发.001': 'hair前1', '前发': 'hair前2', '前发.002': 'hair前3', '帽子T': '帽子透', '衣褶T': '衣褶透'}
FACE = ['眼白', '脸', '口腔', '瞳', '瞳Highlight', '眉', '睫线', '睫']
KEYS = ['怒', '喜', '哀', '楽', '驚', '困る', 'にっこり', 'まばたき', 'ウィンク', '笑い目', 'じと目', '瞳小', 'びっくり', '口角上げ', '口角下げ', 'ワ', '∧', 'あ', 'い', 'う', 'え', 'お', '頬を膨', 'ぺろっ', '上', '下']
SIZE = {'N00_000_00_Body': 1024, 'zhuangshi': 1024, 'bantoum': 1024, 'N00_007_01': 1024, 'N00_007_02_Tops': 1024, 'N00_001_01_Tops': 1024, '衣服褶皱': 512, 'maozi2': 512, 'toufa': 1024}
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=glob.glob(os.path.join(SRC, '*.fbx'))[0])
arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]; body = [o for o in bpy.data.objects if o.type == 'MESH'][0]
imgs = {}
for m in body.data.materials:
    f = [n.image.name for n in m.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image][0].split('.png')[0]
    if f not in imgs:
        im = bpy.data.images.load(os.path.join(SRC, 'Tex', f + '.png')); s = next((v for k, v in SIZE.items() if f.startswith(k)), 512)
        w, h = im.size; k = min(1, s / max(w, h))
        # 透明像素的颜色往外扩一圈，缩小以后边上不会出白边
        a = np.array(im.pixels[:], np.float32).reshape(h, w, 4); c = a[..., :3] * a[..., 3:]; al = a[..., 3:].copy()
        for _ in range(6):
            c = sum(np.roll(np.roll(c, i, 0), j, 1) for i in (-1, 0, 1) for j in (-1, 0, 1)); al = sum(np.roll(np.roll(al, i, 0), j, 1) for i in (-1, 0, 1) for j in (-1, 0, 1)); mx = np.maximum(al.max(), 1e-6); c /= mx; al /= mx
        fill = np.where(al > 1e-5, c / np.maximum(al, 1e-5), 1); a[..., :3] = np.where(a[..., 3:] > .5, a[..., :3], fill); im.pixels[:] = a.ravel()
        if k < 1: im.scale(int(w * k), int(h * k))
        im.pack(); im.name = f; imgs[f] = im
    nt = m.node_tree; nt.nodes.clear(); o = nt.nodes.new('ShaderNodeOutputMaterial'); b = nt.nodes.new('ShaderNodeBsdfPrincipled'); t = nt.nodes.new('ShaderNodeTexImage'); t.image = imgs[f]
    nt.links.new(t.outputs[0], b.inputs['Base Color']); nt.links.new(t.outputs[1], b.inputs['Alpha']); nt.links.new(b.outputs[0], o.inputs[0]); m.use_backface_culling = False; m.name = REN.get(m.name, m.name)
# 脸和身体分开：只有脸带表情形态键
bpy.context.view_layer.objects.active = body; body.select_set(True)
names = [m.name for m in body.data.materials]; fi = {names.index(n) for n in FACE}
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='DESELECT'); bpy.ops.object.mode_set(mode='OBJECT')
for p in body.data.polygons: p.select = p.material_index in fi
bpy.context.tool_settings.mesh_select_mode = (False, False, True)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.separate(type='SELECTED'); bpy.ops.object.mode_set(mode='OBJECT')
face = [o for o in bpy.data.objects if o.type == 'MESH' and o != body][0]; face.name = 'Face'; body.name = 'Cloth'
body.shape_key_clear()
for k in list(face.data.shape_keys.key_blocks)[1:]:
    if k.name not in KEYS: face.shape_key_remove(k)
    else: k.value = 0
for o in (body, face):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.material_slot_remove_unused(); bpy.ops.object.vertex_group_limit_total(limit=4); bpy.ops.object.vertex_group_normalize_all(lock_active=False)
if '装饰2' in bpy.data.materials:
    for i, m in enumerate(body.data.materials):
        if m.name == '装饰2': body.data.materials[i] = bpy.data.materials['装饰']
print('tris', {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in (body, face)}, 'keys', [k.name for k in face.data.shape_keys.key_blocks])
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_image_format='WEBP', export_image_quality=88, export_animations=False, export_morph_normal=False, export_skins=True, export_yup=True)
print('OUT', os.path.getsize(OUT))
