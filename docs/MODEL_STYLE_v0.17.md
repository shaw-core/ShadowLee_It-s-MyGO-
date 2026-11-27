# 人物体素模型画法说明（v0.17.0）

参考：[@Douglath / voxel-chibi-character](https://github.com/Douglath/voxel-chibi-character)（代码与文档 Apache-2.0）。
本项目只借鉴画法规则；该仓库及 arknights-character-console 模型包里的角色资产均未使用。

## 优先级
1. Kan 已确认的立绘设计、配色和比例（腿长、头身比、服装结构）
2. skill 的通用规则
3. 原有实现

## 采用的规则（`game3d/voxelChars.ts`）
| 项目 | 做法 |
| --- | --- |
| 嘴 | 不画（skill 硬规则）；腮红默认不画 |
| 眼睛 | v5 模板 4×4：外侧眼白列、上眼线、虹膜上暗 / 原色 / 下亮、单个白高光；`EYE_X0=[-6,2]`、`EYE_TOP=32` |
| 眨眼 | 3–5 s 随机间隔，半闭 55 ms → 闭 80 ms → 半闭 80 ms；三套眼睛网格挂在头上，由头部网格的 `onBeforeRender` 驱动 |
| 脸部颜色 | 平涂、硬边，没有跨格渐变 |
| 头发 | 宽发束；少量宽亮面 / 暗面块，起止错开；禁止等宽等距竖条和逐列锯齿 |
| 衣服 | 整块底色；背面 ×0.94、两侧 ×0.97 的低对比明暗（`tonal()`）；花边连续 |
| 四肢 | 直、方、粗细一致 |
| 光照 | `flatShading: true`，`AO_K = 0` |

## 不改的部分
- 电视头（skin2）屏幕扫描线是角色设定的一部分，保留
- 熊猫 / 企鹅 / 魔法熊猫等吉祥物保留原有五官（不是 Q 版人形）

## 检查
- `dev/charviews.html?id=<skin1|skin2|skin3|skin4|skinNovus|yua|witch|panda|penguin>&blink=<open|half|shut>`
- 照片墙：`dev/photos.html?shot=0..7`，画布 960×720，导出到 `assets/room-photos/memory-N.jpg`
