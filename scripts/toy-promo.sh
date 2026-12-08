#!/usr/bin/env bash
# 重新生成 Toy 封面和图标（需要先 npx vite --port 5199 --host 127.0.0.1，并在 8766 端口起一个延迟 6 秒返回的图片服务，
# 让 Firefox 截图前等字体和 WebGL 画完；见 dev/cover.html 里的 ?wait 参数）。
set -e
P=~/snap/firefox/common/toypromo; mkdir -p "$P"
U="http://127.0.0.1:5199/ShadowLee_It-s-MyGO-/dev/cover.html"
firefox --headless --no-remote --profile "$P" --window-size 1200,900 --screenshot "$P/cover.png" "$U?wait=1" >/dev/null 2>&1
firefox --headless --no-remote --profile "$P" --window-size 500,500  --screenshot "$P/icon.png"  "$U?icon=1&wait=1" >/dev/null 2>&1
mkdir -p toy/promo; cp "$P/cover.png" toy/promo/cover-1200x900.png; cp "$P/icon.png" toy/promo/icon-500x500.png; rm -rf "$P"
