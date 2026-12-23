#!/bin/bash
# 一楼烘焙流水线：Cycles 烘 lightmap → 降噪编码 WebP → 精简网格属性 → meshopt 压缩 → 拷进 public
# 用法：tools/interlude/bake_home.sh [分辨率=2048] [采样=128]
set -e
cd "$(dirname "$0")/../.."
BLENDER=${BLENDER:-/home/claude/bvenv/bin/python}       # bpy 4.2 的 python（或 blender -b -P）
GT_DIR=${GT_DIR:-/home/claude/.npm/_npx/425967af1abfabd4/node_modules}
$BLENDER tools/interlude/bake_home.py -- ${1:-2048} ${2:-128} 2>&1 | grep -E "BAKE_SECONDS|Error" || true
python3 tools/interlude/encode_lightmap.py /tmp/bake/lightmap.npy public/interlude/home/house_lm.webp
GT_DIR=$GT_DIR node tools/interlude/strip_baked.mjs /tmp/bake/house_baked.glb /tmp/bake/house_s.glb
$GT_DIR/.bin/gltf-transform optimize /tmp/bake/house_s.glb public/interlude/home/house.glb --compress meshopt --texture-compress false \
  --simplify false --palette false --join false --instance false --prune-attributes false > /dev/null
ls -la public/interlude/home/house.glb public/interlude/home/house_lm.webp
