#!/bin/bash
# 环境：python3.13 的 venv（bpy numpy scipy pillow pyoidn）+ STUDIO_NODE（装了 gltf-transform 的目录）
cd "$(dirname "$0")"; exec "${STUDIO_PY:-python3}" bake.py "$@"
