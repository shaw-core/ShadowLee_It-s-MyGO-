"""替身人物用的小工具：读 VRoid 官方样例（VRM/GLB）、按 UV 把 3D 位置铺成图、写带骨骼和表情的 GLB。"""
import json, struct, io
import numpy as np
from PIL import Image
CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; NC = dict(SCALAR=1, VEC2=2, VEC3=3, VEC4=4, MAT4=16)
class Glb:
    def __init__(s, path):
        b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; s.j = json.loads(b[20:20 + n]); s.bin = b[20 + n + 8:]; j = s.j; s.nodes = j['nodes']; par = {}
        for i, q in enumerate(s.nodes):
            for c in q.get('children', []): par[c] = i
        s.par = par; s.W = {}
        for i in range(len(s.nodes)): s.world(i)
        s.name = {q.get('name', ''): i for i, q in enumerate(s.nodes)}
    def world(s, i):
        if i in s.W: return s.W[i]
        q = s.nodes[i]; M = np.eye(4)
        if 'matrix' in q: M = np.array(q['matrix'], float).reshape(4, 4).T
        else:
            x, y, z, w = q.get('rotation', (0, 0, 0, 1)); R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]); M[:3, :3] = R * np.array(q.get('scale', (1, 1, 1))); M[:3, 3] = q.get('translation', (0, 0, 0))
        s.W[i] = s.world(s.par[i]) @ M if i in s.par else M; return s.W[i]
    def acc(s, i):
        a = s.j['accessors'][i]; n = NC[a['type']]; t = CT[a['componentType']]; out = np.zeros((a['count'], n), t)
        if 'bufferView' in a:
            v = s.j['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride', 0) or n * t().itemsize; raw = np.frombuffer(s.bin, np.uint8, count=st * (a['count'] - 1) + n * t().itemsize, offset=o); idx = (np.arange(a['count'])[:, None] * st + np.arange(n * t().itemsize)[None]); out = raw[idx].copy().view(t).reshape(a['count'], n)
        if 'sparse' in a:
            sp = a['sparse']; iv = s.j['bufferViews'][sp['indices']['bufferView']]; it = CT[sp['indices']['componentType']]; ii = np.frombuffer(s.bin, it, sp['count'], iv.get('byteOffset', 0) + sp['indices'].get('byteOffset', 0)); vv = s.j['bufferViews'][sp['values']['bufferView']]; out[ii] = np.frombuffer(s.bin, t, sp['count'] * n, vv.get('byteOffset', 0) + sp['values'].get('byteOffset', 0)).reshape(-1, n)
        return out.astype(np.float32) / 65535 if a.get('normalized') and t == np.uint16 else out
    def image(s, mat):
        m = s.j['materials'][mat]; t = m['pbrMetallicRoughness'].get('baseColorTexture')
        if not t: return None
        im = s.j['images'][s.j['textures'][t['index']]['source']]; v = s.j['bufferViews'][im['bufferView']]; return Image.open(io.BytesIO(s.bin[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']])).convert('RGBA')
    def prims(s, pat):
        """按材质名取三角形，每块自己一套顶点：dict(P,N,T,J(骨骼名),W,F,keys)"""
        import re; out = []
        for ni, nd in enumerate(s.nodes):
            if 'mesh' not in nd: continue
            me = s.j['meshes'][nd['mesh']]; sk = s.j['skins'][nd['skin']]; jn = np.array([s.nodes[k]['name'] for k in sk['joints']]); names = me.get('extras', {}).get('targetNames') or me['primitives'][0].get('extras', {}).get('targetNames') or []
            for p in me['primitives']:
                mn = s.j['materials'][p['material']]['name'].replace(' (Instance)', '')
                if not re.search(pat, mn): continue
                A = p['attributes']; F = s.acc(p['indices']).reshape(-1, 3).astype(np.int64); u, inv = np.unique(F, return_inverse=True); g = dict(name=mn, mat=p['material'], P=s.acc(A['POSITION'])[u].astype(np.float64), N=s.acc(A['NORMAL'])[u].astype(np.float64), T=s.acc(A['TEXCOORD_0'])[u].astype(np.float64), J=jn[s.acc(A['JOINTS_0'])[u].astype(int)], W=s.acc(A['WEIGHTS_0'])[u].astype(np.float64), F=inv.reshape(-1, 3), keys={})
                for k, t in enumerate(p.get('targets', [])): g['keys'][names[k] if k < len(names) else str(k)] = s.acc(t['POSITION'])[u].astype(np.float64)
                out.append(g)
        return out
def posmap(g, size, A=None):
    """把逐顶点属性铺到贴图上（同一个 UV 上取第一块）；返回 (h,w,c) 和掩码"""
    A = g['P'] if A is None else A; h = w = size; out = np.zeros((h, w, A.shape[1]), np.float32); m = np.zeros((h, w), bool); uv = g['T'] * [w, h] - .5
    for f in g['F']:
        a, b, c = uv[f]; x0, y0 = np.floor(np.minimum(np.minimum(a, b), c)).astype(int) - 1; x1, y1 = np.ceil(np.maximum(np.maximum(a, b), c)).astype(int) + 1; x0 = max(x0, 0); y0 = max(y0, 0); x1 = min(x1, w - 1); y1 = min(y1, h - 1)
        if x1 < x0 or y1 < y0: continue
        X, Y = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(d) < 1e-9: continue
        l1 = ((X - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (Y - a[1])) / d; l2 = ((b[0] - a[0]) * (Y - a[1]) - (X - a[0]) * (b[1] - a[1])) / d; l0 = 1 - l1 - l2; e = -1.2 / max(1, np.sqrt(abs(d))); k = (l0 >= e) & (l1 >= e) & (l2 >= e) & ~m[y0:y1 + 1, x0:x1 + 1]
        if not k.any(): continue
        v = l0[..., None] * A[f[0]] + l1[..., None] * A[f[1]] + l2[..., None] * A[f[2]]; out[y0:y1 + 1, x0:x1 + 1][k] = v[k]; m[y0:y1 + 1, x0:x1 + 1] |= k
    return out, m
class Out:
    """写 GLB：nodes=[(名字, 父, 世界坐标)]，prims 用骨骼名"""
    def __init__(s): s.b = bytearray(); s.v = []; s.a = []; s.img = []; s.tex = []; s.mats = []
    def put(s, d, target=None):
        while len(s.b) % 4: s.b.append(0)
        s.v.append(dict(buffer=0, byteOffset=len(s.b), byteLength=len(d), **({'target': target} if target else {}))); s.b += d; return len(s.v) - 1
    def accs(s, A, ty, ct, target=None, mm=False): A = np.ascontiguousarray(A); s.a.append(dict(bufferView=s.put(A.tobytes(), target), componentType=ct, count=len(A), type=ty, **(dict(min=[float(x) for x in A.min(0)], max=[float(x) for x in A.max(0)]) if mm else {}))); return len(s.a) - 1
    def material(s, name, im, alpha=None, size=None, q=88, double=True, cache=None):
        hit = getattr(s, 'cached', {}).get(cache) if cache else None
        if size and hit is None and max(im.size) != size: im = im.resize((size, size * im.size[1] // im.size[0]), Image.LANCZOS)
        if hit is None:
            f = io.BytesIO(); im.save(f, 'WEBP', quality=q, method=6, exact=True); s.img.append(dict(bufferView=s.put(f.getvalue()), mimeType='image/webp')); s.tex.append(dict(extensions=dict(EXT_texture_webp=dict(source=len(s.img) - 1)), sampler=0)); hit = len(s.tex) - 1
            if cache: s.cached = {**getattr(s, 'cached', {}), cache: hit}
        m = dict(name=name, pbrMetallicRoughness=dict(baseColorTexture=dict(index=hit), metallicFactor=0, roughnessFactor=1), doubleSided=double)
        if alpha == 'mask': m.update(alphaMode='MASK', alphaCutoff=.5)
        if alpha == 'blend': m.update(alphaMode='BLEND')
        s.mats.append(m); return len(s.mats) - 1
    def save(s, path, nodes, groups):
        """groups: [(网格名, [(prim, 材质号)])]；同一网格的块共用形态键名"""
        idx = {n: i for i, (n, _, _) in enumerate(nodes)}; pos = {n: np.array(p, float) for n, _, p in nodes}; N = [dict(name=n, translation=[float(x) for x in (np.array(p) - (pos[q] if q else 0))]) for n, q, p in nodes]
        for i, (n, q, _) in enumerate(nodes):
            if q: N[idx[q]].setdefault('children', []).append(i)
        ibm = np.tile(np.eye(4, dtype=np.float32), (len(nodes), 1, 1)); ibm[:, 3, :3] = -np.array([p for _, _, p in nodes], np.float32); ib = s.accs(ibm.reshape(-1, 16), 'MAT4', 5126); meshes = []; top = [0]
        for gn, ps in groups:
            pr = []; keys = sorted({k for p, _ in ps for k in p.get('keys', {})})
            for p, mt in ps:
                J = np.vectorize(lambda n: idx.get(n, 0))(p['J']); W = p['W'] / np.maximum(p['W'].sum(1, keepdims=True), 1e-9); J = np.where(W > 0, J, 0); at = dict(POSITION=s.accs(p['P'].astype(np.float32), 'VEC3', 5126, 34962, True), NORMAL=s.accs((p['N'] / np.maximum(np.linalg.norm(p['N'], axis=1, keepdims=True), 1e-9)).astype(np.float32), 'VEC3', 5126, 34962), TEXCOORD_0=s.accs(p['T'].astype(np.float32), 'VEC2', 5126, 34962), JOINTS_0=s.accs(J.astype(np.uint16), 'VEC4', 5123, 34962), WEIGHTS_0=s.accs(W.astype(np.float32), 'VEC4', 5126, 34962)); q = dict(attributes=at, indices=s.accs(p['F'].reshape(-1, 1).astype(np.uint32), 'SCALAR', 5125, 34963), material=mt)
                if keys: q['targets'] = [dict(POSITION=s.accs(p.get('keys', {}).get(k, np.zeros_like(p['P'])).astype(np.float32), 'VEC3', 5126, None, True)) for k in keys]
                pr.append(q)
            meshes.append(dict(name=gn, primitives=pr, **(dict(extras=dict(targetNames=keys), weights=[0] * len(keys)) if keys else {}))); N.append(dict(name=gn, mesh=len(meshes) - 1, skin=0)); top.append(len(N) - 1)
        j = dict(asset=dict(version='2.0', generator='people.py'), scene=0, scenes=[dict(nodes=top)], nodes=N, meshes=meshes, skins=[dict(joints=list(range(len(nodes))), inverseBindMatrices=ib)], accessors=s.a, bufferViews=s.v, buffers=[dict(byteLength=len(s.b))], materials=s.mats, images=s.img, textures=s.tex, samplers=[dict(magFilter=9729, minFilter=9987, wrapS=10497, wrapT=10497)], extensionsUsed=['EXT_texture_webp'], extensionsRequired=['EXT_texture_webp']); js = json.dumps(j, separators=(',', ':'), ensure_ascii=False).encode(); js += b' ' * (-len(js) % 4); bb = bytes(s.b) + b'\0' * (-len(s.b) % 4); open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(bb)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(bb), b'BIN\0') + bb)
