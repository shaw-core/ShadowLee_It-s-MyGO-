# 视觉升级 · 基准（改前）

`baseline/` 是 v0.29.0 时的截图，`phase1/` 是 Phase 1 之后的。家里三张用同一个脚本 `shots_home.json` 拍（机位直接定死，不等镜头插值），`compare.jpg` 是左右对比：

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

## Phase 1（v0.30.0）：烘焙光影 + 人景分离

做了什么：
- 一楼烘焙：`tools/interlude/bake_home.sh`（Blender 4.2 Cycles，CPU）。傍晚的太阳（和实时太阳同一方向 `SUN_OFS = (-14, 10, 10)`）+ 天光 + 5 盏圆形吸顶面光，2048² / 128 采样，约 10 分钟。
  - 室内、外观两份模型重合的面（同一面墙两份）会烘成纯黑，脚本里先删掉外观那份（顺带去掉了游戏里的 z-fighting）
  - 输出 `public/interlude/home/house_lm.webp`（sRGB 编码的「光照÷2」，网页端 `lightMapIntensity = 2π × 曝光`）
- 场景：烘过的网格换成 MeshBasicMaterial + lightMap（不再吃实时灯光）；面数太多的家电、街道、二楼还是卡通材质
- 灯：删掉 AmbientLight 和 5 盏点光；半球光 1.35 → 0.6；暖色低角度太阳（软阴影）；跟镜头走的正面补光（只为角色）
- 角色：64 级线性色阶（暗部偏冷紫，明暗交界一条暖色透光带）；脸不接收阴影；边缘光只亮迎光一侧；脚下接触阴影
- 南窗光柱 + 光里的灰尘（`atmos.ts`）
- 道具：所有程序生成的盒子改圆角；锅、绿植、台灯、手柄、小黄鸭换成 Poly Haven CC0 模型（`public/interlude/props/`）；去掉了橘子皮

指标（`npx vite build`，客厅机位）：

| | v0.29.0 | Phase 1 |
|---|---|---|
| 首屏 JS（index-*.js） | 2.18 MB | 2.19 MB（+RoundedBoxGeometry、atmos） |
| 进家里要下载的场景 | house.glb 838 KB | house.glb 832 KB + house_lm.webp 343 KB |
| 道具模型（进家之后才懒加载） | — | 1.1 MB（5 个 GLB，WebP 贴图 + meshopt） |
| draw calls（含阴影 pass） | 312 | 328 |
| 三角形（含阴影 pass） | 66 万 | 84 万（主要是绿植和圆角盒子） |

## Phase 2（v0.31.0）：后期管线 + 豆沙船弹幕特效

后期（`home.ts` setupPost、`mangaPass.ts` makeGradePass）：
- 没有换 pmndrs `postprocessing`：要重写 mangaPass、多一个依赖；按方案里的退路做——`EffectComposer` 用自建的 **HalfFloat + WebGL2 4× MSAA** 离屏缓冲（第二章 `GameEngine3D` 同样处理，高画质 4×、中画质 2×，色差/眩晕 pass 原样保留）
- 辉光：UnrealBloomPass（本身就是逐级降采样的 mip 链模糊），阈值改到 **线性亮度 1.25**：只有超过 1 的 HDR 颜色（灯带 ×2.4、补光环 ×2.2、弹幕核心、激光、窗边阳光）会发光，皮肤和白墙不发光
- 新增调色 pass：轻微暖调 + 暗角 + 屏幕空间冲击波扭曲；漫画网点 pass 仍在最后
- 没做 SSAO：一楼已经烘了 AO，角色有接触阴影，再加屏幕空间 AO 收益小、低端机掉帧

豆沙船（`shipfx.ts` 新增，`cockpit.ts`、`danmaku.ts`）：
- 弹幕：亮白偏色的核心 + 平铺柔光晕，全部改成 InstancedMesh（核心 / 半透明幽灵弹 / 长条弹 / 光晕各 1 次 draw call）
- 激光（豆沙的和敌人的）：流动电弧外层（shader）+ 高亮白芯 + 发射口辉光 + 火星
- 顿帧：破卡 / 开麦清屏 45ms、极限次元转移 40ms、中弹 35ms（`StreamRun.hitstop`）
- 敌人受击闪白 + 火花；爆炸、清屏改成柔边冲击波环 + 火花；引擎两道往后流的尾焰
- 次元转移 / 清屏 / 破卡：从船的位置扩散一圈屏幕扭曲

指标：

| | Phase 1 | Phase 2 |
|---|---|---|
| 首屏 JS | 2.19 MB | 2.20 MB |
| 豆沙船战斗 draw calls（含后期） | 241（23 发弹幕时） | 215（56 发弹幕时，弹幕数量不再影响 draw call） |
| 客厅 draw calls | 328 | 317 |
