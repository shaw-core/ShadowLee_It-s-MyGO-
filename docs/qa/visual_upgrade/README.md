# 视觉升级 · 基准（改前）

`baseline/` 是 v0.29.0 时的截图（同机位脚本见 `face_cam.json`；其余机位写在 Phase 1 的对比脚本里）：

| 文件 | 内容 |
|---|---|
| living_room.png | 客厅全景（机位 13.6, 2.9, -2.3 → 9.5, 1.3, -5.6，fov 60） |
| toilet_studio.png | 厕所直播间近景（13.25, 2.25, -4.2 → 13.25, 1.4, -7.3） |
| face_closeup.png | 豆沙脸部特写（fov 35） |
| ship_danmaku.png | 豆沙船弹幕（第一幕战斗，音波） |
| chapter2_island.png | 第二章浮空岛（dev/island.html） |
| dialogue.png | 对话界面（dev/dialogue.html） |

## 基准指标（v0.29.0，`npx vite build`）
- 首屏 JS：单个 `index-*.js` 2.18 MB（Three.js / three-vrm / three-mesh-bvh 全部打在首包里）
- `dist/` 68 MB（大头是 8-bit BGM mp3 与 CG 图）；`public/interlude/` 28 MB
- 间章家里的灯：HemisphereLight 1.35 + AmbientLight 0.45 + 1 盏 DirectionalLight + 5 盏无阴影 PointLight + 厕所 1 盏
- 建筑：全部 MeshToonMaterial 三阶硬切；home.ts 里约 13 处 BoxGeometry 拼的道具
