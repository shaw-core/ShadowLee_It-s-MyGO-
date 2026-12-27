# 交接文档：《李豆沙的次元冲刺》/ ShadowLee: It's MyGO!

> 写给接手的 Astra。这份文档是之前负责实现的 Claude 整理的。它记下了项目里所有已经定下来的设定、Kan 明确提过的要求和否决过的方向、代码结构、测试方法，还有目前已知的问题。
> 对应版本：**v0.34.2**（commit `bb23439`，2026-12-25）。
> **动手前请先通读一遍。** 尤其是第 2 节（不能碰的东西）和第 3 节（设定红线）。Kan 对这两部分查得很细，上线后很快就会发现问题。

---

## 0. 你的任务（概要）

1. **开新分支，不要碰 `main`。** 推送 `main` 会触发 GitHub Actions，立刻部署到线上，玩家马上就能看到。
   - 建议分支名：`astra/overhaul`（或者 Kan 指定的名字）。
   - 所有改动都推到这个分支。做完开一个 PR 到 `main`，由 Kan 来合并。
2. **整体优化。** 包括画面效果、玩法逻辑；有必要的话，也可以重构仓库的实现和目录结构。
3. **重点是 3D 间章**（`game3d/interlude/`）。

---

## 1. 项目概况

| | |
|---|---|
| 仓库 | `github.com/shaw-core/ShadowLee_It-s-MyGO-` |
| 线上 | https://shaw-core.github.io/ShadowLee_It-s-MyGO-/（推送 `main` 后由 GitHub Actions 自动部署到 Pages，`.github/workflows/main.yml`） |
| 技术栈 | React 19、TypeScript 5.8、Vite 6、Tailwind 4、Three.js 0.185、@pixiv/three-vrm 3、three-mesh-bvh、pinyin-pro |
| 部署路径 | `vite.config.ts` 里 `base: '/ShadowLee_It-s-MyGO-/'`；设置 `BUILD_TARGET=standalone` 时改用相对路径 |
| 版本号 | `version.ts` 里的 `GAME_VERSION`。每次改动都要升版本号，并在 `docs/CHANGELOG.md` 顶部用中文写一条记录 |
| 作者 | Kan（肖衎）负责全部设计、剧情、玩法方向，自己不写代码。实现之前都是 Claude 一人完成 |
| 定位 | 非官方、非商业的虚拟主播 **李豆沙**（psplive）粉丝同人游戏，也发布在 B 站 Toy 平台 |

### 游戏结构

```
主菜单 ─┬─ 第一章「漫画的世界」：2D 像素平台跳跃，Q 在彩色和黑白漫画层之间切换（7 关 + 漫画过场 + 对话）
        ├─ 第二章「多边形的世界」：第三人称 3D 体素平台跳跃（5 关），Q 在彩色和线框层之间切换，有晕 3D 条
        │     └─ 结尾：Kimo熊告别 →《快醒醒！》过场(UauaWakeupCutscene) → 没有存档点的地方 → 绿色终端(MatrixEnding)
        ├─ 隐藏路线：用电视头小豆通关第二章 → 入侵终端 → 3D 档案馆(Archive3D)，黑盒密码 22966160
        ├─ 真结局「她们的房间」(TrueEnding)：墙上 8 张回忆照片
        │     └─ 第 1 张 → 【间章】3D 日式一户建 + 门外的小镇（game3d/interlude）
        ├─ 豆沙的手账(Codex)、外观选择(SkinSelect)、随身听(Walkman)、粉丝留言板(FanBoard)
```

想快速了解剧情和世界观，可以读 Kan 认可过的那本小册子的内容（项目文档里有，或者看本文第 3 节）。

---

## 2. 不能碰的东西（务必遵守）

1. **不要推送 `main`，也不要 force-push。** 只往自己的分支推。
2. **不要改剧情文案。** 剧情、对白、档案、手账、密码都由 Kan 逐字确认过：
   - `story/chapter1.ts`、`story/chapter2.ts`
   - `story/codex.ts`、`story/barks.ts`、`story/interlude_barks.ts`、`story/cutscenes.ts`
   - `components/Archive3D.tsx` 里的档案文字
   - `components/MatrixEnding.tsx` 的终端文字
   - `UauaWakeupCutscene` 的台词（锁定原文）
   - `sealed_truth.enc` 的内容（LOG-SYS-A770，Kan 本人逐字写的）
   - 重构时可以把这些文字换个位置存放，但**每个字都不能变**。
   - 新加的提示或 UI 文字可以写，但要遵守第 3 节的红线。
3. **不要改关卡布局。** 第一章和第二章的关卡是调好的手感。v0.18 改过一版第二章关卡，Kan 说「根本过不去」，已经回退了。只做画面或性能优化时，平台的位置、尺寸、间距一律不动。
4. **不要动授权素材，署名要保留。** README 末尾有完整署名：
   - 豆沙 3D 模型：psplive 官方「熊猫大墨镜」李豆沙（模之屋，模型制作 MoyerWind）。署名要写「版权 psplive，模型制作 MoyerWind」，不得单独分发。
   - （v0.35 起间章场景改为自己生成，不再使用 Comicaroid 和 Poly Haven 的模型。）
   - 沙按钮粉丝站的图片和语音：已获二创授权。
   - 新加的素材只能用 **CC0 或 CC BY** 的公开素材，并在 README 里补上署名。
5. **存档兼容。** localStorage 的键（`shadowlee.*`，比如 `shadowlee.interlude.outdoor`，以及 `core/save.ts`、`core/progress.ts` 里的那些）不要改名，也不要改结构。如果非改不可，写好迁移代码，保证老玩家的进度（通关记录、皮肤、薄荷糖、战绩、钱包）不丢。
6. **「系统异常警告」只在当前会话出现一次，不能写进 localStorage。** 这个 bug Kan 抓到过。
7. **每次交付都附一条可以直接复制的中文 commit message。** 和 Kan 沟通一律用中文。

---

## 3. 设定红线（Kan 反复强调过）

### 3.1 叙事纪律
- **主线对白和间章里不能出现任何系统用语。** 回档、锚点、数据、存档、延续体、载体这类词，只允许出现在隐藏档案馆和终端里。角色不知道自己是虚拟化身。
- **只演不说。** 真相靠玩家自己拼出来，不要加直接解释世界观的旁白或教程。
- 李豆沙**没有固定的开播时间**。不要暗示有（比如「七点开播」），也不要刻意强调没有。
- 豆沙直播时，小室**就在房间里**，不在门外等。
- **间章里除了道具调查的短句和小气泡，不出现任何文字。** 不用对话框讲剧情，两人的关系靠动作表现（递东西、靠肩、牵手）。
- 「橘子皮」那句台词已经按 Kan 的要求删了，不要加回来。
- 「Kimo熊」有两个意思：直播间的粉丝自称，以及第二章那只会说话的熊猫（也就是毛绒熊猫玩偶）。Kimo熊 管电视头叫「小豆」。

### 3.2 角色外观（做模型和立绘时必须对上）
- **李豆沙：** 银白长发、熊猫耳、大墨镜推在头顶、左眼下方有一颗星。各种形态的参考图在 `docs/reference/forms/`（索引 `docs/reference/FORMS.md`）。所有皮肤都是**光腿，不穿长裤**。大墨镜小李**不穿连衣裙**。
- **室友姐（小室，Novus）：**
  - 头发：**橙红色长直发**（不是齐下巴的短发）。
  - 耳朵：**猫耳**（不是狐耳）。
  - 衣着：**JK 百褶短裙、光腿，不穿黑丝**；学生气质，不露蕾丝内衣或吊带。
  - 指甲：不涂指甲油。
- **悠亚（uaua）：** 银白头发、圆框眼镜、水手服、企鹅胸针、星星发夹。
- **Kimo熊：** 右脸贴蓝星的熊猫，矮胖的馒头身子，大眼圈里一条短眼睛。间章里不戴红围巾（v0.35 起，按 Kan 的意见）。
- 第二章角色是**像素体（细体素 Q 版）**，不是圆润的黏土风。参考 github.com/Douglath/arknights-character-console；场景参考 B 站 Toy《V圈大乱斗》的建模精度。

### 3.3 美术口味
- **不喜欢 3D 角色带黑色描边。** Kan 觉得看起来脏。
- **不喜欢又杂又灰、对比度低的 3D 场景。** 看着累。
- 发光源（贩卖机、路灯）不能泛光过曝。之前贩卖机就因为太亮被压暗过。
- 「**要保持现在的画面质量或更高**」：任何改动都不能让画面变差。
- 交互点（门、楼梯、开关）必须和模型的几何对得上，不能随便放一个按 E 的点。

### 3.4 BGM 的叫法
原来标成 "magnet" 的那首其实是 "rolling girl"。随身听 10 首：春日影、rolling girl、花之塔、若能化作星座、magnet、不为人知的鹅妈妈童谣、拼凑的断音、深海少女、炉心融解、蜘蛛糸モノポリー（全部 8bit）。遇见悠亚后另外解锁《かなしばりに遭ったら》。

---

## 4. 代码地图

```
App.tsx                 页面路由和状态机（主菜单 / 章节 / 结局 / 间章……）
version.ts              GAME_VERSION
constants.ts types.ts music.ts
components/
  GameEngine.tsx        第一章 2D 引擎外壳（逻辑在 game2d/）
  GameEngine3D.tsx      第二章 3D 引擎（1669 行：物理、相机、关卡运行、UI 全挤在一起）
  Archive3D.tsx         隐藏档案馆（1208 行）
  MatrixEnding.tsx      绿色终端结局（WebAudio 合成，不能点击跳过）
  TrueEnding.tsx        她们的房间（照片墙 → 间章入口）
  Interlude.tsx         间章的 React 外壳（挂载 game3d/interlude/home.ts 的 Villa）
  DialogueSystem.tsx MangaCutscene.tsx UauaWakeupCutscene.tsx SkinSelect.tsx Codex.tsx Walkman.tsx MainMenu.tsx …
  *.mp3                 随身听曲目
core/
  audio.ts synth.ts     synthTone / synthNoise 等音效
  score.ts tracks.ts    程序合成的 BGM（TrackDefs；间章各场景的曲子也在这里，响度对齐到 RMS 约 0.05–0.06）
  save.ts progress.ts   存档（localStorage）
  voice.ts              Web Speech 语音识别（拼音模糊匹配，喊「我要和悠亚悠亚结婚」三次；SkinSelect 共用）
  fanAssets.ts          沙按钮素材
game2d/                 第一章：levels / physics / world / sprites / art / portraits / pixel / props
game3d/
  levels3d.ts world3d.ts voxworld.ts voxel.ts voxelChars.ts characters3d.ts style.ts dioramas.ts mangaShots.ts
  archiveLayout.ts archiveWorld.ts archiveZones.ts
  interlude/            ★ 间章（重点，见第 5 节）
story/                  全部剧情文字（不要改，见第 2 节）
public/
  interlude/            dousha.glb、shitsu_*.vrm、skin_legs.vrm、anim*.glb、home/house.glb(+house_lm.webp 光照贴图)、town.glb、sky_sunset.webp、props/*.glb、tex/*.webp
  portraits_hd/ wakeup/ bg_ch1/ audio/
tools/interlude/        离线工具：烘焙房子光照贴图（bake_home.py / .sh, Blender）、build_home.py、build_upstairs.py、encode_lightmap.py、strip_baked.mjs
dev/                    各模块单独的测试页（见第 6 节）
docs/                   CHANGELOG、INTERLUDE_DESIGN（间章策划）、reference/（角色形态参考）、qa/（截图）、implementation-pack/（文案规范）
```

---

## 5. 3D 间章（重点）

> **v0.35 起间章已经整个重建**，本节 5.1、5.2 描述的是重建之前的代码，留作历史参考。现在的结构见 `docs/INTERLUDE_DESIGN.md` 的「v0.35 重建」。

### 5.1 现状
- **入口：** 真结局房间 → 点第 1 张照片「搬进来的第一天，箱子比家具多。」→ `components/Interlude.tsx` → `game3d/interlude/home.ts` 的 `Villa` 类（1230 行，是整个间章的总控）。
- **场景：** `homeScene.ts` 负责加载区域（`loadArea`）。
  - 碰撞：用 three-mesh-bvh 做 BVH。
  - `userData.keepMat` / `noCollide` 是两个标记，控制材质要不要保留、物体参不参与碰撞。
  - 房子是 Comicaroid 的 house.glb，配一张 Blender 烘焙的光照贴图。
  - `openHallDoor()`：把客厅到玄关那扇关着的门的三角面拆出来，绕轴转开，这样两边才连得通。
  - `PlaceId` / `PLACE_ORIGIN`：室外每个地点放在 x 轴上相隔很远的位置（地铁 140、商店街 220、海边 300、电玩城 380、后台 460、终点站 540、便利店 620、公园 700、河堤 780、神社 860、屋顶 940）。
- **角色：** `vrmchars.ts` / `cast.ts` / `retarget.ts`。豆沙用官方 glb，动画是重定向过来的；小室是 VRM 拼起来的（base + hair + skirt + skin_legs）。`doushaAcc.ts` 是豆沙的配饰。
- **一楼：** 客厅、餐桌、厨房、厕所直播间。
  - 厕所里坐上粉色电竞椅 → 进入 `stream.ts` / `danmaku.ts` / `cockpit.ts` / `shipfx.ts`，变成「厕所大战」弹幕射击：三幕地图、三种主武器、四个难度，第三幕 Boss 是 Kimo熊 本熊；第一人称时只有碰到马桶才算中弹。
- **二楼卧室：** `bedroom.ts`，从楼梯口按 E 切换到独立的二楼空间。房间里有床、书桌、挂历（切换天色模式）、床头柜上的随身听，从窗户能爬上屋顶。
- **桌游（和小室打牌）：** `cardMenu.ts` 选游戏，`cardTable.ts` 是共用的桌面和镜头。
  - 情书对决：`cards.ts`，16 张牌。
  - 熊猫铭刻：`carve.ts`，仿《邪恶铭刻》。小室出牌按固定 `PLAN`；室外解锁的牌会加进牌组。
  - 熊猫小路：`hanami.ts`。
  - 黑白10点半：`tenhalf.ts`。v0.34.2 刚改成抛硬币定先手、两人轮流要牌或停牌。
- **室外：** `game3d/interlude/outdoor/`
  - `state.ts`：存档（`shadowlee.interlude.outdoor`，内容有模式、钱包、易拉罐、猫、地铁卡、照片……）。
  - `kit.ts`：程序化搭建的工具函数和贴图。
  - `placesNear.ts`：便利店、公园、河堤、神社、屋顶、海边，天际线和地面圆盘也在这里。
  - `placesFar.ts`：地铁（列车、屏蔽门）、商店街、电玩城、Livehouse 后台、终点站（电视头人影）。
  - `streetExtras.ts`：街道上的入口、猫、脚印、路灯、公交、自行车等。
  - `game.ts`：`OutdoorGame`，管所有交互、天色模式（傍晚 / 夜晚 / 雨天 / 夏日祭）、每种模式的曝光值、星星、雨、烟花、列车和公交时刻、各种小游戏。
- **音乐：** 每帧根据场景选曲（`Villa.musicTick`，室外用 `outdoor.bgmFor`）。随身听放歌时，间章配乐会自动让路。

### 5.2 已知问题和建议优先改的地方（Claude 自己的判断，供参考）
**画面**
- 室外 11 个地点全是程序化拼出来的（盒子 + 画布贴图）。和用模型做的房子、街道放在一起，质感差距明显，这是最值得提升的部分。可以考虑：
  - 换成 CC0 / CC BY 模型（Kenney、Poly Haven、Quaternius 等）。
  - 或者统一成卡通材质，再加上合适的光照烘焙、环境光遮蔽和后期。
- 夜晚模式靠调低曝光来压暗，因为房子的光照是烘焙死的。可以考虑给每种天色模式各烘一张光照贴图，或者给烘焙结果做色调映射。
- 目前没有统一的后期管线（色调映射、Bloom、调色、SSAO）。加的时候注意：不能描边，不能变灰，发光体不能过曝。
- 二楼卧室和一楼的光影风格还不够统一。

**逻辑和体验**
- 交互点（按 E）在一些地方离模型的几何有偏差，需要逐个核对。
- 室外各地点之间是瞬移切换，可以加转场。

**代码和结构**
- `home.ts`（1230 行）、`outdoor/game.ts`（968 行）、`danmaku.ts`（1140 行）、`GameEngine3D.tsx`（1669 行）、`Archive3D.tsx`（1208 行）都太大，职责混在一起。
- 间章的 UI 大量用手写的 `div` 加行内样式（`div(host, 'position:absolute;…')`），没有走 React 或 Tailwind，难以维护。
- 主包 2.4 MB（gzip 后 787 KB），有 chunk 过大警告。间章和档案馆可以拆成按需加载（懒加载 / 动态 import）。
- `public/` 36 MB，大部分是 glb、vrm、webp。可以做 meshopt / Draco / KTX2 压缩，注意不能降低画质。
- README 里写的「当前版本」还停在 v0.18.2。

**第一章 / 第二章**
- 可以做画面和性能优化。但关卡布局、手感参数、剧情不能动（见第 2 节）。

### 5.3 间章未来的规划（还没做，不要当成已有内容）
`docs/INTERLUDE_DESIGN.md` 里写了 8 天的回忆。目前**只有第 1 天能玩**，其他 7 张照片还只是照片。这次的任务是优化现有内容，除非 Kan 另外提出要求，否则不用新做第 2–8 天。

---

## 6. 开发和测试

```bash
npm install
npm run dev            # http://localhost:5173/ShadowLee_It-s-MyGO-/
npm run build          # 必须能通过（现在只有一条 chunk 过大的警告）
npx tsc --noEmit -p .  # 类型检查
```

**单独测试页**（`dev/*.html`，路径 `http://127.0.0.1:5174/ShadowLee_It-s-MyGO-/dev/xxx.html`）：
- `villa.html`：间章。页面上暴露了 `window.__villa`（Villa 实例）、`window.__THREE`，加载完成后 `window.__ready = true`。可以直接调用比如 `__villa.startCards()`。
- `score.html`：BGM 渲染，`window.__render(id, 秒数)` 返回 wav、峰值和 RMS。
- `engine3d.html?lv=N`：第二章单关。
- `dialogue.html`、`manga.html`、`wakeup.html`、`matrix.html`、`trueend.html`、`cast.html`、`chars.html`……

**无 GPU 环境下的自动测试**（Claude 一直这么做）：
- 用 Playwright + Chromium，启动参数 `--use-gl=swiftshader --enable-unsafe-swiftshader`。
- vite 要和脚本在同一条命令里启动：`(npx vite --host 127.0.0.1 --port 5174 > /tmp/vite.log 2>&1 &) ; sleep 5; python3 test.py`
- 低帧率下 `__villa.busy` 递减得很慢。测试里调用 `press()` 之前，先设 `window.__villa.busy = 0`。
- 判断能不能走到某个地方，不要用 BFS 算可达性（容差会造成误判），直接调用 `movePlayer` 模拟走过去。
- 每次改完都要截图检查，并确认没有 `pageerror`。截图放在 `docs/qa/<主题>/`。

**发布前的检查清单**
- `npm run build` 通过，类型检查通过。
- 主流程完整走一遍：
  - 第一章任选一关。
  - 第二章第 1 关。
  - 间章：一楼、二楼、厕所大战开一局、四种桌游各开一局、出门走到地铁 → 商店街 → 回家。
  - 真结局房间、档案馆入口。
- 改动前后在相同机位截图对比，画面只能更好，不能更差。
- 新素材的授权已经写进 README。
- 升 `version.ts`，写好 `docs/CHANGELOG.md`。

---

## 7. 和 Kan 合作的方式

- Kan 说要什么，就直接做出来，再附上截图和说明。不要只给方案等他确认（除非改动非常大、很难回头）。
- Kan 会很快试玩，指出的修改都很具体。他明确否决过的东西不要再做回去：
  - 第二章新关卡、v0.18 那次的剧情文案重写（都已回退）。
  - 主武器带自动追踪。
  - 弹幕游戏难度按东方 Project 的 Easy / Normal / Hard / Lunatic 来对齐，最高难度叫「豆沙船」。
  - 切换武器形态用 E，Shift 只是慢速移动。
- 交付格式：中文说明 + 可复制的 commit message。
