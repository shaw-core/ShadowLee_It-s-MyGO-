// 量化 + meshopt 压缩：node pack.mjs in.glb out.glb
// 依赖（不进项目 package.json）：npm i -g @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer，或设 STUDIO_NODE=装了它们的目录
import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const dir = process.env.STUDIO_NODE || process.cwd();
const req = createRequire(path.join(dir, 'x.js'));
const imp = n => import(pathToFileURL(req.resolve(n)).href);
const { NodeIO } = await imp('@gltf-transform/core');
const { ALL_EXTENSIONS, EXTMeshoptCompression } = await imp('@gltf-transform/extensions');
const { weld, quantize, reorder } = await imp('@gltf-transform/functions');
const { MeshoptEncoder, MeshoptDecoder } = await imp('meshoptimizer');
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const [, , a, b] = process.argv;
const doc = await io.read(a);
await doc.transform(weld(), reorder({ encoder: MeshoptEncoder }), quantize({ quantizePosition: 16, quantizeNormal: 10, quantizeTexcoord: 16, quantizeColor: 8, quantizationVolume: 'mesh' }));
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
await io.write(b, doc);
