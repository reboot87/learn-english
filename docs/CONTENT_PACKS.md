# Little English 内容集格式 v1

内容集是独立 JSON 文件，可在家长中心导入/导出。导入只增加主题与故事，不覆盖内置课程或学习记录。

## 文件结构

- `schema`: 固定为 `little-english-content-pack`
- `version`: 当前为 `1`
- `pack`: `id`、`name`、可选 `description`
- `courses`: 主题数组；每个主题包含 `id`、`title`、可选 `en`/`emoji`/`color`、`words`
- `words`: `[英文, 中文, emoji]` 三元组
- `stories`: 故事数组；每个故事包含 `id`、`title`、`pages`
- `pages`: 每页包含 `en`、`cn`，可选 `art`

## 导入规则

- JSON 必须符合 schema/version。
- 主题必须有唯一 id，至少一个词汇；主题内英文词不能重复。
- 故事至少两页，每页必须有英文和中文。
- 同 pack id 再次导入会询问是否替换。
- 内容保存在浏览器 localStorage；清理浏览器站点数据会移除已安装内容。
- 当前导入支持主题词汇和故事文本；图片、音频、录音、动画、题型编排暂不属于 v1 内容包格式。

示例：`data/content-packs/first-phrases.json`。
