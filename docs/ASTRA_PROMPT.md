你好 Astra。请接手我的开源浏览器同人游戏《李豆沙的次元冲刺》（ShadowLee: It's MyGO!）。

仓库：https://github.com/shaw-core/ShadowLee_It-s-MyGO-
线上：https://shaw-core.github.io/ShadowLee_It-s-MyGO-/

## 开始之前
1. clone 仓库，**先完整读一遍 `docs/HANDOFF_ASTRA.md`**。里面有项目结构、所有设定红线、我否决过的方向、测试方法，以及目前已知的问题。尤其是「不能碰的东西」和「设定红线」两节，必须严格遵守。
2. 从 `main` 新建一个分支 `astra/overhaul`。**所有改动都提交、推送到这个分支。绝对不要推送 `main`，也不要 force-push。** 推送 main 会立刻部署到线上。全部做完后开一个 PR 到 main，我自己来合并。

## 任务
请把整个项目往上提升一个档次，重点是 **3D 间章**（`game3d/interlude/`）：
- **画面：** 提升 3D 的整体画面质量，包括光影、材质、后期、天色模式。尤其是室外那些程序化拼出来的地点，要和房子、街道的模型质感统一起来；二楼和一楼的光影风格也要统一。画面只能变好，不能变差。我不喜欢黑色描边，也不喜欢又灰又杂、对比度低的画面，发光体不能过曝。
- **逻辑和体验：** 检查并修好交互点和模型对不上、流程卡住、手感别扭的地方；不同地点之间的切换要更顺。
- **实现和结构：** 如果你觉得有必要，可以重构。比如拆开 `home.ts`、`outdoor/game.ts`、`danmaku.ts`、`GameEngine3D.tsx` 这些超大文件；把手写的 DOM 和行内样式整理一下；间章和档案馆改成按需加载；在不降低画质的前提下压缩 `public/` 里的模型和贴图。
- 第一章、第二章也可以做画面和性能优化，但**关卡布局、手感参数、全部剧情文案（story/、档案、终端、过场台词）一个字都不能改**。

## 要求
- 只能用 CC0 / CC BY 的公开素材，并在 README 里补上署名。现有授权素材的署名都要保留（psplive / MoyerWind、Comicaroid 等）。
- 老玩家的存档（localStorage 的 `shadowlee.*`）必须兼容。
- 每完成一个阶段就提交一次，commit message 用中文。每次提交都要升 `version.ts`，并在 `docs/CHANGELOG.md` 顶部写一条中文记录。
- 每一步都要保证 `npm run build` 和 `npx tsc --noEmit -p .` 通过。用 `dev/villa.html` 等测试页，加上 Playwright（swiftshader）把主流程走一遍并截图，截图放在 `docs/qa/` 下，确认没有报错，并且画面比改动前更好。
- 最后在 PR 描述里用中文列出：改了什么、改动前后的对比截图、还有哪些没做完或者需要我决定的事。

先读文档、过一遍现有代码，然后给我一份分阶段的计划（一段话就行），接着直接开始做。
