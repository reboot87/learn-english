# Little English 内容集格式 v1/v2

内容集是独立 JSON 文件，可在家长中心导入、导出和逐包移除。导入扩展课程与故事不会覆盖内置课程或学习掌握记录。

## v1 格式

- `schema`: 固定为 `little-english-content-pack`
- `version`: `1`
- `pack`: `id`、`name`、可选 `description`
- `courses`: 主题数组；每个主题包含 `id`、`title`、可选 `en`/`emoji`/`color`、`words`
- `words`: `[英文, 中文, emoji]` 三元组
- `stories`: 故事数组；每个故事包含 `id`、`title`、`pages`
- `pages`: 每页包含 `en`、`cn`，可选 `art`

## v2 格式

- 使用相同 schema，`version` 为 `2`。
- 每个词汇为对象：`{en, cn, emoji}`，可选 `image` 和 `audio` 资源ID。
- `assets` 是资源ID到 base64 Data URL 的映射，支持 PNG/JPEG/WebP 图片及 MP3/WAV/OGG 音频。
- 故事仍使用双语分页结构。

## 导入、替换和移除规则

- 每个课程至少包含三个词汇，才能进入每日15分钟流程；v1/v2导入校验和本地课程制作均执行该要求。
- 课程主题ID在同一个包内必须唯一；课程内英文词汇不能重复。
- 故事必须有2至60页，每页必须包含英文和中文。
- 同 pack ID 再次导入会询问是否替换；替换后会重建课程目录，刷新同ID课程内容并移除旧包中不再存在的课程。
- 家长中心可逐包移除已安装内容集；移除后课程目录、每日学习选择器和故事城堡同步刷新，已有学习掌握记录保留。
- 旧版本遗留的少于三个词汇的课程仍可留在课程库，但不会出现在每日学习选择器中。
- 导入故事会出现在故事城堡的“我的故事”，支持双语逐页阅读、英文朗读、进度保存和完成奖励。
- 导出合集时按课程/故事ID去重；v1三元组词汇会转换为v2对象格式，保留v2媒体引用，导出的合集可重新导入。

## 本地存储与资源限制

- 内容包保存在浏览器 localStorage；清理浏览器站点数据会移除已安装内容。
- 单个媒体资源最大约1.5MB；只接受白名单图片/音频MIME类型和有效base64 Data URL。
- 内容包不包含录音、动画、题型编排或远程脚本。
- 迁移设备前请先导出内容包并备份学习记录。

示例：`data/content-packs/first-phrases.json` 和 `data/content-packs/starter-worlds.lepack.json`。
