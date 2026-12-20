# v2.9.2 发布说明

- 在每日课程第4步增加音素教学卡片，覆盖 Rabbit、Duck、Bird。
- 增加音素例词播放、完整单词播放、简短口型/发音动作提示。
- 发音评分返回较弱音素时尝试高亮对应教学卡片。
- 保留 v2.9.1 的真实评分门槛：三个目标词都必须完成真实评分才能继续。
- 不新增动画，不保存录音，不生成虚假分数。

验证：`python tools/verify_release.py`、`node --check assets/js/pronunciation-coach.js`、Python编译检查通过；本地首页 HTTP 200；未配置 Azure 时评分API正确返回 503。未完成 Azure 实际评分及 iPad Safari 真机验收。


## v2.10 后续增量
发音评分摘要接入现有单词掌握度与间隔复习，详见 `V2_10_PRONUNCIATION_MASTERY.md`。
