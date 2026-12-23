// 没烘的网格去掉 UV；烘焙过的网格只需要 位置 + lightmap UV：去掉法线和第一套 UV，把 lightmap UV 挪到 TEXCOORD_0
// 用法：node strip_baked.mjs in.glb out.glb   （需要 @gltf-transform/core，路径见 GT_DIR）
const GT = process.env.GT_DIR;
const { NodeIO } = await import(GT + '/@gltf-transform/core/dist/index.js');
const { ALL_EXTENSIONS } = await import(GT + '/@gltf-transform/extensions/dist/index.js');
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(process.argv[2]);
let n = 0;
for (const mesh of doc.getRoot().listMeshes()) for (const p of mesh.listPrimitives()) {
  const lm = p.getAttribute('TEXCOORD_1');
  if (!lm) { p.setAttribute('TEXCOORD_0', null); continue; }   // 没烘的网格不用贴图
  p.setAttribute('NORMAL', null); p.setAttribute('TEXCOORD_1', null); p.setAttribute('TEXCOORD_0', lm); n++;
}
await io.write(process.argv[3], doc);
console.log('baked primitives', n);
