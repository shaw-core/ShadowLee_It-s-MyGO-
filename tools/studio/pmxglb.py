"""PMX 模型 → 游戏用 GLB（只在本地转换；原作者不许二次分发的，产物在 .gitignore 里）。
用法：python pmxglb.py <模型.pmx> <输出.glb> [lds|plain]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image
from pmxlib import Pmx
from vrmkit import Out
SRC, DST, KIND = sys.argv[1], sys.argv[2], (sys.argv[3] if len(sys.argv) > 3 else 'plain')
m = Pmx(SRC); K = .08; P = m.P * [K, K, -K]; N = m.N * [1, 1, -1]; F = m.F[:, ::-1]; names = [b[0] for b in m.bones]; par = [b[1] for b in m.bones]; pos = [b[2] * [K, K, -K] for b in m.bones]
MAP = {'下半身': 'Hips', '上半身': 'Spine', '上半身2': 'Chest', '首': 'Neck', '頭': 'Head', '両目': 'Head'}
for J, E, S in (('左', 'Left', 'L'), ('右', 'Right', 'R')):
    MAP.update({J + '肩': E + ' shoulder', J + '腕': E + ' arm', J + 'ひじ': E + ' elbow', J + '手首': E + ' wrist', J + '足': E + ' leg', J + 'ひざ': E + ' knee', J + '足首': E + ' ankle', J + 'つま先': E + ' toe', J + '足D': E + ' leg', J + 'ひざD': E + ' knee', J + '足首D': E + ' ankle', J + '足先EX': E + ' toe', J + '足先': E + ' toe', J + '目': E + ' eye', J + '親指０': f'Thumb0_{S}', J + '親指１': f'Thumb1_{S}', J + '親指２': f'Thumb2_{S}'})
    for a, b in (('人指', 'Index'), ('中指', 'Middle'), ('薬指', 'Ring'), ('小指', 'Little')):
        for i, q in enumerate('１２３'): MAP[J + a + q] = f'{b}Finger{i + 1}_{S}'
import re
def rule(n):
    """摆动骨骼：返回 (新名字, 链, 第几节, 一共几节)"""
    for pre, new, flip in (('衣摆', 'S_skirt', 1), ('长髪', 'S_hair', 1), ('左侧髪', 'S_hairL', 0), ('右侧髪', 'S_hairR', 0), ('编髪', 'S_hairB', 0)):
        q = re.fullmatch(pre + r'_(\d+)_(\d+)', n)
        if q: return new + q[2], int(q[1])
    q = re.fullmatch(r'(前髪\w|左蝴蝶结\w|右蝴蝶结\w|头饰)_0(\d)', n)
    if q and n != '头饰_01': return {'前': 'S_hairF', '左': 'S_sashL', '右': 'S_sashR', '头': 'S_charm'}[n[0]] + n[-4].replace('饰', 'A'), int(q[2])
KEEP = {'S_skirt': (0, 3, 6, 9, 11), 'S_hairL': (0, 2, 4, 6), 'S_hairR': (0, 2, 4, 6), 'S_hairB': (0, 2, 4, 6), 'S_hair': (0, 3, 7, 11, 14)}
def keepof(ch): return next((v for k, v in sorted(KEEP.items(), key=lambda x: -len(x[0])) if ch.startswith(k)), (0, 1))
rl = {i: rule(n) for i, n in enumerate(names)}; by = {}; [by.setdefault(r[0], {}).__setitem__(r[1], i) for i, r in rl.items() if r]
new = {}; order = []   # 新骨架
def anc(i):
    """最近的保留祖先（人体骨骼）"""
    while i >= 0 and names[i] not in MAP: i = par[i]
    return MAP[names[i]] if i >= 0 else 'Hips'
hum = {'Hips': None, 'Spine': 'Hips', 'Chest': 'Spine', 'Neck': 'Chest', 'Head': 'Neck'}
for E, S in (('Left', 'L'), ('Right', 'R')):
    hum.update({E + ' shoulder': 'Chest', E + ' arm': E + ' shoulder', E + ' elbow': E + ' arm', E + ' wrist': E + ' elbow', E + ' leg': 'Hips', E + ' knee': E + ' leg', E + ' ankle': E + ' knee', E + ' toe': E + ' ankle', E + ' eye': 'Head'})
    for b in ('Index', 'Middle', 'Ring', 'Little'): hum.update({f'{b}Finger1_{S}': E + ' wrist', f'{b}Finger2_{S}': f'{b}Finger1_{S}', f'{b}Finger3_{S}': f'{b}Finger2_{S}'})
    hum.update({f'Thumb0_{S}': E + ' wrist', f'Thumb1_{S}': f'Thumb0_{S}', f'Thumb2_{S}': f'Thumb1_{S}'})
at = {}
for i, n in enumerate(names):
    e = MAP.get(n)
    if e and e not in at and n != '両目': at[e] = pos[i]
hum = {k: v for k, v in hum.items() if k in at}; nodes = [('Armature', None, np.zeros(3))] + [(k, v or 'Armature', at[k]) for k, v in hum.items()]
W = {}
for ch, d in by.items():
    kp = [k for k in keepof(ch) if k in d]; prev = anc(par[d[min(d)]])
    for k in kp: nm = f'{ch}_{k}'; nodes.append((nm, prev, pos[d[k]])); prev = nm
    for r, i in d.items():
        a = max([k for k in kp if k <= r], default=kp[0]); b = min([k for k in kp if k >= r], default=kp[-1]); W[i] = [(f'{ch}_{a}', 1)] if a == b else [(f'{ch}_{a}', (b - r) / (b - a)), (f'{ch}_{b}', (r - a) / (b - a))]
for i in range(len(names)): W.setdefault(i, [(anc(i), 1)])
idx = {n: i for i, (n, _, _) in enumerate(nodes)}; D = np.zeros((len(P), len(nodes)), np.float32)
for i, l in W.items():
    for k in range(4):
        s = (m.J[:, k] == i) & (m.W[:, k] > 0)
        if s.any():
            for nm, w in l: D[s, idx[nm]] += m.W[s, k] * w
KEYS = {'まばたき': 'まばたき', 'じと目': 'じと目', 'にっこり': 'にっこり', 'びっくり': 'びっくり', 'あ': 'あ', 'い': 'い', 'う': 'う', 'え': 'え', 'お': 'お', 'ワ': 'ワ', '口角上げ': '口角上げ', '口角下げ': '口角下げ', '困る': '困る', '怒り': '怒', '笑い': '笑い目'}
SKIP = {'lds': ('check', '表情组', '髪影')}.get(KIND, ()); DEC = {'lds': {'长髪': .34, '前髪': .45, '侧髪': .42, '身体': .75, '外套': .8, '鞋子': .6, '头饰': .7}}.get(KIND, {}); TS = {'Hair': 1024, 'Cloth': 1024, 'Body': 1024}
def decimate(p, k):
    """用 Blender 的塌边减面（保 UV 和权重）"""
    import bpy
    from scipy.spatial import cKDTree
    me = bpy.data.meshes.new('d'); u, inv = np.unique(np.round(p['P'], 5), axis=0, return_inverse=True); inv = inv.ravel(); f = inv[p['F']]; ok = (f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2]); f = f[ok]; T = p['T'][p['F'][ok]].reshape(-1, 2); me.from_pydata(u.tolist(), [], f.tolist()); uv = me.uv_layers.new(name='u')
    if len(me.polygons) != len(f): raise SystemExit('faces')
    uv.data.foreach_set('uv', T.astype(np.float32).ravel()); ob = bpy.data.objects.new('d', me); bpy.context.scene.collection.objects.link(ob); md = ob.modifiers.new('m', 'DECIMATE'); md.ratio = k; md.use_collapse_triangulate = True; dg = bpy.context.evaluated_depsgraph_get(); e = ob.evaluated_get(dg).to_mesh(); e.calc_loop_triangles(); V = np.zeros(len(e.vertices) * 3, np.float32); e.vertices.foreach_get('co', V); V = V.reshape(-1, 3); L = np.zeros(len(e.loop_triangles) * 3, np.int32); e.loop_triangles.foreach_get('loops', L); li = np.zeros(len(e.loops), np.int32); e.loops.foreach_get('vertex_index', li); q = np.zeros(len(e.loops) * 2, np.float32); e.uv_layers[0].data.foreach_get('uv', q); q = q.reshape(-1, 2)
    C = np.c_[V[li[L]], q[L]]; _, a, iv = np.unique(np.round(C, 5), axis=0, return_index=True, return_inverse=True); C = C[a]; g = iv.ravel().reshape(-1, 3); w, j = cKDTree(p['P']).query(C[:, :3], 4); w = 1 / (w + 1e-4) ** 2; w /= w.sum(1, keepdims=True); bpy.data.objects.remove(ob); fl = p['two']
    n = (p['N'][j] * w[..., None]).sum(1); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9); return dict(P=C[:, :3].astype(float), N=n, T=C[:, 3:].astype(float), F=g, D=(p['D'][j] * w[..., None]).sum(1), two=fl)
if DEC: import bpy; bpy.ops.wm.read_factory_settings(use_empty=True)
out = Out(); tex = {}; merged = {}; groups = {'Face': [], 'Cloth': []}; d0 = os.path.dirname(SRC); tot = 0
for mt in m.mats:
    if any(mt['name'].startswith(k) for k in SKIP) or mt['f'][0] == mt['f'][1]: continue
    f = F[mt['f'][0]:mt['f'][1]]; u, inv = np.unique(f, return_inverse=True); f = inv.reshape(-1, 3); p = dict(P=P[u], N=N[u], T=m.T[u], F=f, D=D[u], two=mt['two']); nm = mt['name'].replace('=', ''); face = bool(re.search('脸|口腔|眼白|眉|睫|瞳|Face|Eye|顔', nm))
    k = next((v for q, v in DEC.items() if nm.startswith(q)), 1)
    if k < 1: p = decimate(p, k)
    if face:
        p['keys'] = {}; look = {int(x): i for i, x in enumerate(u)}
        for a, b in KEYS.items():
            if a in m.morphs:
                ii, oo = m.morphs[a]; q = np.zeros((len(u), 3)); s = [(look[int(x)], y) for x, y in zip(ii, oo) if int(x) in look and np.abs(y).max() > 1e-5]
                for x, y in s: q[x] = y * [K, K, -K]
                p['keys'][b] = q
    i = np.argsort(-p['D'], 1)[:, :4]; w = np.take_along_axis(p['D'], i, 1); w[w < .01] = 0; p['J'] = np.array([n for n, _, _ in nodes])[i]; p['W'] = w; t = mt['tex']; key = (t, nm if face else '')
    im = Image.open(os.path.join(d0, t.replace('\\', '/'))).convert('RGBA') if t else Image.new('RGBA', (8, 8), tuple(int(255 * c) for c in mt['dif'][:3]) + (255,)); a = np.array(im)[..., 3]; T = p['T'] % 1; al = a[(T[:, 1] * (a.shape[0] - 1)).astype(int), (T[:, 0] * (a.shape[1] - 1)).astype(int)]
    size = next((v for q, v in TS.items() if t and q in t), 1024); mode = 'blend' if '高光' in nm else 'mask' if a.min() < 200 else None
    if face:
        if (t, size) in tex: im = tex[t, size]
        else: tex[t, size] = im
        mi = out.material(nm, im, mode, size, 88, True, cache=(t, size)); groups['Face'].append((p, mi))
    else: merged.setdefault((t, mode, size), []).append((p, im, nm))
    tot += len(p['F']); print(nm, len(p['F']), size, mode, 'alpha', al.min())
for (t, mode, size), l in merged.items():
    o = np.cumsum([0] + [len(q['P']) for q, _, _ in l]); w = {k: np.concatenate([q[k] for q, _, _ in l]) for k in ('P', 'N', 'T', 'J', 'W')}; w['F'] = np.concatenate([q['F'] + o[i] for i, (q, _, _) in enumerate(l)]); groups['Cloth'].append((w, out.material(('头发' if 'Hair' in t else '衣服' if 'Cloth' in t else '身体' if 'B' in t else '件') + str(len(out.mats)), l[0][1], mode, size, 88, True, cache=(t, size))))
out.save(DST, nodes, [(k, v) for k, v in groups.items() if v]); print('tris', tot, 'bones', len(nodes), 'KB', os.path.getsize(DST) // 1024)
