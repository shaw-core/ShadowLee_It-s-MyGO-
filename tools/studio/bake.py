"""把一个区域（areas/<id>.py 里的 build()）合并、展开、用 Cycles 烘焙全局光照、导出。
用法：python bake.py <id> [--fast] [--mid] [--nobake]
产物（public/interlude/areas/）：
  <id>.glb           网格（POSITION NORMAL TEXCOORD_0=平铺 TEXCOORD_1=光照贴图 COLOR_0=染色）
  <id>_<pass>.webp   光照贴图：sky=白色天光（含遮蔽和反弹） sun=阳光的反弹（直射在运行时算） lamp=灯光 fest=夏日祭的灯
  <id>.json          互动点、灯、光照探针、材质表
"""
import sys, os, json, struct, time, importlib, subprocess, math, base64
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.join(HERE, 'areas'))
import numpy as np
import kit
OUT = os.path.abspath(os.path.join(HERE, '..', '..', 'public', 'interlude', 'areas'))
AVG = json.load(open(os.path.join(HERE, 'tex_avg.json')))
UV0R = 32.0
NOLM = {'glass', 'leaf', 'emit', 'decal_e', 'screen', 'water', 'cloth_a'}     # 不进光照贴图的材质
SKIPBAKE = {'glass', 'water', 'cloth_a'}                                       # 烘焙时不挡光


def assemble(parts):
    """→ dict：按材质排好的大数组"""
    P, N, T, L, K, F, C, M, D = [], [], [], [], [], [], [], [], []; o = k = 0; mats = []
    for p in parts:
        g = p['g']; m = p['mat']; b = m.split('.')[0]
        if m not in mats: mats.append(m)
        n = len(g.P); t = g.T.copy()
        if not g.uvfix:                                 # 每个展开片的平铺坐标挪回 0 附近
            for c in np.unique(g.K): s = g.K == c; t[s] -= np.floor(t[s].min(0))
        tint = np.asarray(p['tint'](g.P) if callable(p['tint']) else kit.lin(p['tint'])); tint = np.broadcast_to(tint, (n, 3))
        a = p['em'] / 16 if b in ('emit', 'decal_e', 'screen') else p['a'](g.P) if callable(p['a']) else .5 if p['a'] is None else p['a'] / 2
        C.append(np.column_stack([tint, np.broadcast_to(a, n)])); P.append(g.P); N.append(g.N); T.append(t); L.append(g.L); K.append(g.K + k); F.append(g.F + o); M.append(np.full(len(g.F), mats.index(m)))
        nl = b in NOLM or p['tag'] == 'nolm'; D.append(np.full(g.K.max() + 1, 0.0 if nl else p['dens'])); o += n; k += g.K.max() + 1
    P, N, T, L, K, F, C, M, D = map(np.concatenate, (P, N, T, L, K, F, C, M, D))
    a, b, c = P[F[:, 0]], P[F[:, 1]], P[F[:, 2]]; cr = np.cross(b - a, c - a); bad = np.einsum('ij,ij->i', cr, N[F].sum(1)) < 0; F[bad] = F[bad][:, ::-1]
    keep = np.linalg.norm(cr, axis=1) > 1e-12; F, M = F[keep], M[keep]
    return dict(P=P, N=N, T=T, L=L, K=K, F=F, C=C, M=M, D=D, mats=mats)


def pack(A, size, pad=2):
    """每个展开片按真实尺寸分配像素，书架式排布；二分找能塞满的最大密度"""
    K, L, D = A['K'], A['L'], A['D']; n = len(D)
    lo = np.full((n, 2), 1e9); hi = np.full((n, 2), -1e9)
    for i in (0, 1): np.minimum.at(lo[:, i], K, L[:, i]); np.maximum.at(hi[:, i], K, L[:, i])
    wh = np.maximum(hi - lo, 1e-6); act = np.where(D > 0)[0]; rot = wh[:, 1] > wh[:, 0]
    W = np.where(rot, wh[:, 1], wh[:, 0]); H = np.where(rot, wh[:, 0], wh[:, 1])
    small = np.minimum(1, .35 + W * 2.2)               # 小物件降低密度
    def tryp(d):
        pw = np.minimum(np.ceil(W * d * D * small).astype(int) + 1, size - pad); ph = np.minimum(np.ceil(H * d * D * small).astype(int) + 1, size - pad); pw = np.maximum(pw, 2); ph = np.maximum(ph, 2)
        order = act[np.lexsort((-pw[act], -ph[act]))]; pos = np.zeros((n, 2), int); x = y = 0; sh = 0
        for c in order:
            if x + pw[c] + pad > size: x = 0; y += sh + pad; sh = 0
            if sh == 0: sh = ph[c]
            if y + sh + pad > size: return None
            pos[c] = (x, y); x += pw[c] + pad
        return pos, pw, ph
    a, b = 1.0, 400.0; best = None
    for _ in range(22):
        m = (a + b) / 2; r = tryp(m)
        if r: a = m; best = r
        else: b = m
    pos, pw, ph = best; l = (L - lo[K]) / wh[K]; l = np.where(rot[K][:, None], l[:, ::-1], l)
    uv = (pos[K] + .5 + l * (np.stack([pw, ph], 1)[K] - 1)) / size; uv[D[K] <= 0] = 0
    A['UV1'] = uv; print(f'  lightmap {size}: {a:.1f} texel/m, charts {len(act)}'); return a


def probes(area):
    pts = []; grids = []
    for x0, x1, z0, z1, y, st in area.probes:
        nx = max(2, int(round((x1 - x0) / st)) + 1); nz = max(2, int(round((z1 - z0) / st)) + 1); grids.append(dict(x0=x0, z0=z0, dx=(x1 - x0) / (nx - 1), dz=(z1 - z0) / (nz - 1), nx=nx, nz=nz, y=y, off=len(pts)))
        for j in range(nz):
            for i in range(nx): pts.append((x0 + (x1 - x0) * i / (nx - 1), y + 1.05, z0 + (z1 - z0) * j / (nz - 1)))
    return np.array(pts).reshape(-1, 3), grids


MID = .36 if '--mid' in sys.argv else 1.0   # 有 OIDN 降噪，三分之一采样就够干净
def bake(area, A, fast=False):
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'
    sc.cycles.max_bounces = 6; sc.cycles.diffuse_bounces = 5; sc.cycles.transparent_max_bounces = 12; sc.cycles.caustics_reflective = sc.cycles.caustics_refractive = False; sc.cycles.sample_clamp_indirect = 6
    sc.cycles.use_adaptive_sampling = False; sc.render.bake.margin = 3; sc.render.bake.margin_type = 'EXTEND'
    B = lambda v: np.stack([v[..., 0], -v[..., 2], v[..., 1]], -1)
    col_avg = np.array([AVG.get(m.split('.')[0], [.7, .7, .7]) for m in A['mats']])
    size = area.lm // 2 if fast else area.lm

    def mesh_from(P, N, F, name):
        me = bpy.data.meshes.new(name); me.vertices.add(len(P)); me.vertices.foreach_set('co', B(P).astype('f').ravel()); me.loops.add(len(F) * 3); me.loops.foreach_set('vertex_index', F.astype('i').ravel())
        me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, len(F) * 3, 3, dtype='i')); me.update(calc_edges=True); me.polygons.foreach_set('use_smooth', np.ones(len(F), bool))
        me.normals_split_custom_set_from_vertices(B(N).astype('f').tolist()); return me

    def material(kind):
        m = bpy.data.materials.new(kind); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); out = nt.nodes.new('ShaderNodeOutputMaterial'); at = nt.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'tint'
        if kind == 'emit':
            e = nt.nodes.new('ShaderNodeEmission'); nt.links.new(at.outputs['Color'], e.inputs['Color']); mu = nt.nodes.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; mu.inputs[1].default_value = 0; mu.name = 'S'; nt.links.new(at.outputs['Alpha'], mu.inputs[0]); nt.links.new(mu.outputs[0], e.inputs['Strength']); nt.links.new(e.outputs[0], out.inputs['Surface'])
        else:
            d = nt.nodes.new('ShaderNodeBsdfDiffuse'); nt.links.new(at.outputs['Color'], d.inputs['Color'])
            if kind == 'leaf':
                im = nt.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(os.path.join(OUT, '..', 'mat', 'leaf_c.webp')); uv = nt.nodes.new('ShaderNodeUVMap'); uv.uv_map = 'uv0'; nt.links.new(uv.outputs[0], im.inputs[0])
                t = nt.nodes.new('ShaderNodeBsdfTransparent'); mx = nt.nodes.new('ShaderNodeMixShader'); gt = nt.nodes.new('ShaderNodeMath'); gt.operation = 'GREATER_THAN'; gt.inputs[1].default_value = .5; nt.links.new(im.outputs['Alpha'], gt.inputs[0])
                nt.links.new(gt.outputs[0], mx.inputs[0]); nt.links.new(t.outputs[0], mx.inputs[1]); nt.links.new(d.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], out.inputs['Surface'])
            else: nt.links.new(d.outputs[0], out.inputs['Surface'])
        img = nt.nodes.new('ShaderNodeTexImage'); img.name = 'BAKE'; nt.nodes.active = img; img.select = True; return m

    base = [m.split('.')[0] for m in A['mats']]
    # 按类别拆成几个物体：需要烘焙的 / 只挡光的 / 发光的 / 树叶
    kinds = np.array(['skip' if b in SKIPBAKE else 'emit' if b in ('emit', 'decal_e', 'screen') else 'leaf' if b == 'leaf' else 'solid' for b in base])[A['M']]
    lmF = A['D'][A['K'][A['F'][:, 0]]] > 0
    mats = {}; objs = {}
    for name, sel in (('main', (kinds == 'solid') & lmF), ('occ', (kinds == 'solid') & ~lmF), ('emit', kinds == 'emit'), ('leaf', kinds == 'leaf')):
        F = A['F'][sel]
        if not len(F): continue
        u, inv = np.unique(F, return_inverse=True); F2 = inv.reshape(-1, 3); me = mesh_from(A['P'][u], A['N'][u], F2, name)
        vm = np.zeros(len(A['P']), int); vm[A['F'].ravel()] = np.repeat(A['M'], 3); c = A['C'][u].copy()
        if name != 'emit': c[:, :3] = np.minimum(c[:, :3] * col_avg[vm[u]], .92)
        at = me.color_attributes.new('tint', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', c.astype('f').ravel())
        for nm, uv in (('uv1', A['UV1']), ('uv0', A['T'])):
            l = me.uv_layers.new(name=nm); q = uv[u][F2.ravel()]; l.data.foreach_set('uv', np.stack([q[:, 0], 1 - q[:, 1]], 1).astype('f').ravel())
        me.uv_layers.active = me.uv_layers['uv1']
        kd = 'emit' if name == 'emit' else 'leaf' if name == 'leaf' else 'solid'; key = name
        mats[key] = material(kd); me.materials.append(mats[key]); ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob); objs[name] = ob
    # 探针：每个点 6 个朝向的小面片
    pp, grids = probes(area); npb = len(pp); pw = 64; pob = None
    if npb:
        DIR = np.array([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], float); cells = npb * 6; ph = math.ceil(cells / pw); PS = 3
        P, N, F, U = [], [], [], []
        for i, p in enumerate(pp):
            for k, d in enumerate(DIR):
                a = np.array([0, 0, 1.]) if abs(d[1]) > .5 else np.array([0, 1., 0]); u = np.cross(a, d); v = np.cross(d, u); o = len(P); e = .004; c = p + d * .02; j = i * 6 + k; cx, cy = j % pw, j // pw
                for a1, b1 in ((-1, -1), (1, -1), (1, 1), (-1, 1)): P.append(c + (u * a1 + v * b1) * e); N.append(d); U.append(((cx + (a1 + 1) / 2) / pw, (cy + (b1 + 1) / 2) / ph))
                F += [[o, o + 1, o + 2], [o, o + 2, o + 3]]
        me = mesh_from(np.array(P), np.array(N), np.array(F), 'probe'); l = me.uv_layers.new(name='uv1'); q = np.array(U)[np.array(F).ravel()]; l.data.foreach_set('uv', np.stack([q[:, 0], 1 - q[:, 1]], 1).astype('f').ravel())
        at = me.color_attributes.new('tint', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.full(len(P) * 4, .5, 'f')); mats['probe'] = material('solid'); me.materials.append(mats['probe']); pob = bpy.data.objects.new('probe', me); sc.collection.objects.link(pob)
        for a in ('visible_camera', 'visible_diffuse', 'visible_glossy', 'visible_transmission', 'visible_shadow', 'visible_volume_scatter'): setattr(pob, a, False)
    # 灯
    world = bpy.data.worlds.new('w'); sc.world = world; world.use_nodes = True; bg = world.node_tree.nodes['Background'] if 'Background' in world.node_tree.nodes else world.node_tree.nodes.new('ShaderNodeBackground')
    if not bg.outputs[0].links: wo = world.node_tree.nodes.new('ShaderNodeOutputWorld'); world.node_tree.links.new(bg.outputs[0], wo.inputs[0])
    from mathutils import Vector
    lobs = []
    sd = bpy.data.lights.new('sun', 'SUN'); sd.energy = math.pi; sd.angle = math.radians(1.2); so = bpy.data.objects.new('sun', sd); d = Vector(B(np.array(area.sun, float)).tolist()); so.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); sc.collection.objects.link(so)
    for l in area.lights:
        c = kit.lin(l['c']); c = c / max(c.max(), 1e-6)
        if 'area' in l: ld = bpy.data.lights.new('l', 'AREA'); ld.shape = 'RECTANGLE'; ld.size, ld.size_y = l['area']
        elif l['spot']: ld = bpy.data.lights.new('l', 'SPOT'); ld.spot_size = math.radians(l['spot']); ld.spot_blend = .5; ld.shadow_soft_size = l['r']
        else: ld = bpy.data.lights.new('l', 'POINT'); ld.shadow_soft_size = l['r']
        ld.color = c; ld.energy = l['w']; ob = bpy.data.objects.new('l', ld); ob.location = B(np.array(l['p'], float)).tolist()
        if 'area' in l: ob.rotation_euler = Vector(B(kit.rotm(l['rx'], l['ry']) @ np.array([0, 0, -1.])).tolist()).to_track_quat('Z', 'Y').to_euler()
        if l.get('spot'): to = np.array(l['to'] if l['to'] is not None else (l['p'][0], l['p'][1] - 1, l['p'][2]), float); ob.rotation_euler = Vector(B(np.array(l['p'], float) - to).tolist()).to_track_quat('Z', 'Y').to_euler()
        sc.collection.objects.link(ob); lobs.append((ob, l['layer']))
    res = {}; pres = {}
    for pi, ps in enumerate(area.passes):
        t0 = time.time(); bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = 1.0 if ps == 'sky' else 0.0; so.hide_render = ps != 'sun'
        for ob, ly in lobs: ob.hide_render = ly != ps
        if 'emit' in mats: mats['emit'].node_tree.nodes['S'].inputs[1].default_value = 16.0 if ps == 'lamp' else 0.0
        spp = area.spp[min(pi, len(area.spp) - 1)]; sc.cycles.samples = max(8, spp // 6) if fast else max(24, int(spp * MID))
        flt = {'INDIRECT'} if ps == 'sun' else {'DIRECT', 'INDIRECT'}
        for nm, w, h in (('main', size, size), ('probe', None, None)):
            if nm == 'probe' and pob is None: continue
            if nm == 'probe': w, h = pw * PS, ph * PS; sc.cycles.samples = 64 if fast else 256
            ob = objs['main'] if nm == 'main' else pob; img = bpy.data.images.new(f'{nm}_{ps}', w, h, float_buffer=True, alpha=True); img.colorspace_settings.name = 'Non-Color'
            for m in mats.values(): m.node_tree.nodes['BAKE'].image = img
            for o2 in sc.collection.objects: o2.select_set(False)
            ob.select_set(True); bpy.context.view_layer.objects.active = ob
            sc.render.bake.margin = 3 if nm == 'main' else 0
            bpy.ops.object.bake(type='DIFFUSE', pass_filter=flt, use_clear=True)
            a = np.empty(w * h * 4, 'f'); img.pixels.foreach_get(a); a = a.reshape(h, w, 4)[::-1]
            if nm == 'main': res[ps] = a.copy()
            else: pres[ps] = a[1::PS, 1::PS, :3].reshape(-1, 3)[:npb * 6].reshape(npb, 6, 3).copy()
        print(f'  bake {ps}: {time.time() - t0:.0f}s', flush=True)
    return res, pres, grids, pp


def denoise(a):
    """OIDN 的光照贴图滤镜"""
    import oidnlib; return oidnlib.lightmap(a)


def write(area, A, res, pres, grids, pp):
    from PIL import Image
    os.makedirs(OUT, exist_ok=True); info = dict(id=area.id, outdoor=area.outdoor, sun=area.sun, uv0=UV0R, passes={}, spots=area.spots, meta=area.meta, trees=area.trees, grass=area.grass,
        lights=[dict(p=l['p'], c=l['c'], w=l['w'], layer=l['layer'], halo=l.get('halo', 0), spot=l.get('spot'), to=l.get('to')) for l in area.lights], probes=[], mats=A['mats'])
    for ps, a in res.items():
        rgb = denoise(a[..., :3]); m = a[..., 3] > .5; rng = float(np.clip(np.percentile(rgb[m].max(1), 99.85) if m.any() else 1, .05, 24))
        e = np.sqrt(np.clip(rgb / rng, 0, 1)); im = Image.fromarray((e * 255 + .5).astype(np.uint8)); f = f'{area.id}_{ps}.webp'; im.save(os.path.join(OUT, f), quality=90, method=6)
        info['passes'][ps] = round(rng, 4); print(f'  {f} range {rng:.2f} {os.path.getsize(os.path.join(OUT, f)) // 1024}KB mean {rgb[m].mean():.3f}')
    if pres:
        bad = sum(p.sum((1, 2)) for p in pres.values()) < 1e-3
        for g in grids:
            q = dict(g); q['data'] = {}; n = g['nx'] * g['nz']; s = slice(g['off'], g['off'] + n); bd = bad[s].copy()
            for ps, v in pres.items():
                w = v[s].reshape(g['nz'], g['nx'], 18).copy(); b = bd.reshape(g['nz'], g['nx']).copy()
                for _ in range(12):               # 落在墙里的探针用邻居填上
                    if not b.any() or b.all(): break
                    pw = np.pad(w * ~b[..., None], ((1, 1), (1, 1), (0, 0))); pb = np.pad((~b).astype(float), 1); sm = sum(np.roll(pw, d, (0, 1)) for d in ((0, 1), (0, -1), (1, 0), (-1, 0)))[1:-1, 1:-1]; ct = sum(np.roll(pb, d, (0, 1)) for d in ((0, 1), (0, -1), (1, 0), (-1, 0)))[1:-1, 1:-1]
                    f = b & (ct > 0); w[f] = sm[f] / ct[f][:, None]; b = b & ~f
                r = float(max(w.max(), 1e-3)); r = min(r, 24.0); q['data'][ps] = dict(r=round(r, 4), b=base64.b64encode((np.sqrt(np.clip(w / r, 0, 1)) * 255 + .5).astype(np.uint8).tobytes()).decode())
            del q['off']; info['probes'].append(q)
    info['dyn'] = {k: dict(at=v['at'], ry=v['ry'], visible=v['visible'], **{x: v[x] for x in v if x not in ('g', 'at', 'ry', 'visible')}) for k, v in area.dyns.items()}
    json.dump(info, open(os.path.join(OUT, area.id + '.json'), 'w'), separators=(',', ':'), ensure_ascii=False)


def glb(area, A):
    os.makedirs(OUT, exist_ok=True)
    """自己写 GLB（量化和 meshopt 压缩交给 pack.mjs）"""
    buf = bytearray(); views = []; acc = []; meshes = []; nodes = []
    def put(a, tgt, ct, ty, norm=False, mm=False):
        while len(buf) % 4: buf.append(0)
        views.append(dict(buffer=0, byteOffset=len(buf), byteLength=a.nbytes, target=tgt)); buf.extend(a.tobytes()); d = dict(bufferView=len(views) - 1, componentType=ct, count=len(a) if ty != 'SCALAR' else a.size, type=ty)
        if norm: d['normalized'] = True
        if mm: d['min'] = a.min(0).tolist(); d['max'] = a.max(0).tolist()
        acc.append(d); return len(acc) - 1
    mats = []
    def prims(A, lm):
        out = []
        for i, m in enumerate(A['mats']):
            F = A['F'][A['M'] == i]
            if not len(F): continue
            if m not in mats: mats.append(m)
            u, inv = np.unique(F, return_inverse=True); at = dict(POSITION=put(A['P'][u].astype('f'), 34962, 5126, 'VEC3', mm=True), NORMAL=put(A['N'][u].astype('f'), 34962, 5126, 'VEC3'),
                TEXCOORD_0=put(np.clip(A['T'][u] / UV0R + .5, 0, 1).astype('f'), 34962, 5126, 'VEC2'), COLOR_0=put((np.clip(np.column_stack([np.sqrt(np.clip(A['C'][u][:, :3], 0, 1)), A['C'][u][:, 3]]), 0, 1) * 255 + .5).astype(np.uint8), 34962, 5121, 'VEC4', True))
            if lm: at['TEXCOORD_1'] = put(A['UV1'][u].astype('f'), 34962, 5126, 'VEC2')
            out.append(dict(attributes=at, indices=put(inv.astype(np.uint32), 34963, 5125, 'SCALAR'), material=mats.index(m)))
        return out
    ch = getattr(area, 'chunk', 0)
    if ch:      # 大地图按格子拆开，方便剔除
        cen = A['P'][A['F']].mean(1); key = np.floor(cen[:, [0, 2]] / ch).astype(int); u, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.ravel()
        for i, (cx, cz) in enumerate(u): B = dict(A); s_ = inv == i; B['F'] = A['F'][s_]; B['M'] = A['M'][s_]; meshes.append(dict(name=f'static_{cx}_{cz}', primitives=prims(B, 'UV1' in A))); nodes.append(dict(name=f'static_{cx}_{cz}', mesh=len(meshes) - 1))
    else: meshes.append(dict(name='static', primitives=prims(A, 'UV1' in A))); nodes.append(dict(name='static', mesh=0))
    cp, cf = list(area.cols and [c[0] for c in area.cols]), list(area.cols and [c[1] for c in area.cols])
    for p in area.parts:
        if p['g'].col is not None and p['mat'].split('.')[0] not in ('leaf',): cp.append(p['g'].col[0]); cf.append(p['g'].col[1])
    if cp:
        o = 0; ff = []
        for a, b in zip(cp, cf): ff.append(b + o); o += len(a)
        meshes.append(dict(name='col', primitives=[dict(attributes=dict(POSITION=put(np.concatenate(cp).astype('f'), 34962, 5126, 'VEC3', mm=True)), indices=put(np.concatenate(ff).astype(np.uint32).ravel(), 34963, 5125, 'SCALAR'))])); nodes.append(dict(name='col', mesh=len(meshes) - 1))
    for k, v in area.dyns.items():
        D = assemble(v['g'].parts); meshes.append(dict(name='dyn_' + k, primitives=prims(D, False))); r = v['ry'] * kit.D2R / 2; nodes.append(dict(name='dyn_' + k, mesh=len(meshes) - 1, translation=list(map(float, v['at'])), rotation=[0, math.sin(r), 0, math.cos(r)]))
    while len(buf) % 4: buf.append(0)
    j = dict(asset=dict(version='2.0'), scene=0, scenes=[dict(nodes=list(range(len(nodes))))], nodes=nodes, meshes=meshes, materials=[dict(name=m) for m in mats], accessors=acc, bufferViews=views, buffers=[dict(byteLength=len(buf))])
    s = json.dumps(j, separators=(',', ':')).encode(); s += b' ' * (-len(s) % 4); f = os.path.join(OUT, area.id + '.raw.glb')
    with open(f, 'wb') as h: h.write(struct.pack('<III', 0x46546C67, 2, 28 + len(s) + len(buf)) + struct.pack('<II', len(s), 0x4E4F534A) + s + struct.pack('<II', len(buf), 0x004E4942) + bytes(buf))
    subprocess.check_call(['node', os.path.join(HERE, 'pack.mjs'), f, os.path.join(OUT, area.id + '.glb')]); os.remove(f)
    print(f'  {area.id}.glb {os.path.getsize(os.path.join(OUT, area.id + ".glb")) // 1024}KB tris {len(A["F"])} mats {len(A["mats"])}')


def run(id, fast=False, nobake=False):
    t = time.time(); m = importlib.import_module(id); a = m.build(); A = assemble(a.parts); print(f'[{id}] verts {len(A["P"])} tris {len(A["F"])} mats {A["mats"]}')
    pack(A, a.lm); glb(a, A)
    if nobake:      # 只改了不进光照贴图的东西：光照贴图和探针照旧，互动点、灯、可动部件表更新
        f = os.path.join(OUT, id + '.json')
        if os.path.exists(f):
            j = json.load(open(f)); write(a, A, {}, None, [], None); n = json.load(open(f)); n['passes'] = j['passes']; n['probes'] = j['probes']; json.dump(n, open(f, 'w'), separators=(',', ':'), ensure_ascii=False)
        return
    res, pres, grids, pp = bake(a, A, fast); write(a, A, res, pres, grids, pp); print(f'[{id}] done {time.time() - t:.0f}s', flush=True)


if __name__ == '__main__':
    fl = [x for x in sys.argv[1:] if x.startswith('--')]
    for i in [x for x in sys.argv[1:] if not x.startswith('--')]: run(i, '--fast' in fl, '--nobake' in fl)
