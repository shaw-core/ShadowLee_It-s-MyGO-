#!/bin/bash
cd "$(dirname "$0")" || exit 1
if ! command -v node >/dev/null; then
  echo "还没有装 Node.js。去 https://nodejs.org 下载 LTS 版，装好后再双击一次这个文件。"
  read -r -p "按回车关闭"; exit 1
fi
if [ ! -d node_modules ]; then
  echo "第一次打开，正在准备，只需要等这一次……"
  npm install || { echo "准备没有成功，检查一下网络，再双击一次。"; read -r -p "按回车关闭"; exit 1; }
fi
echo "游戏会在浏览器里打开。玩的时候不要关这个窗口。"
npm run dev -- --open
