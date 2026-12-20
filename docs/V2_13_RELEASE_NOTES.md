# Little English v2.13.1 修复说明

## 修复
- 修复版本历史打不开的根因：应用的 `screen()` 路由函数定义在首个脚本的 IIFE 局部作用域中，后续脚本却把 `screen` 当作全局应用路由使用，实际引用到浏览器原生 `window.screen` 对象。
- 在应用初始化时将路由显式导出为 `window.LEScreen`。
- 将每日学习、四大世界、A0学习地图、家长报告和版本历史等跨脚本导航调用统一改为 `window.LEScreen(...)`。

## 验证
- `node --check assets/js/product-completion.js` 通过。
- `python -m py_compile tools/server.py tools/verify_release.py` 通过。
- `python tools/verify_release.py` 通过。
- 已增加发布验证断言，防止未来再次使用浏览器原生 `window.screen` 作为应用路由。
- 当前环境未能完成Chromium真实点击验收；iPad Safari真机验收未完成。

---

# Little English v2.13 Release Notes

## 新增
- 应用内「版本历史」页面，收录 v1.6 至 v2.12 的版本说明。
- A0 学习地图八个单元进入独立目标课。
- 每个A0目标提供英文播放、选择题、即时反馈和学习记录。
- 首页顶栏提供版本历史入口，页脚显示当前版本。

## 修复
- 修复A0颜色、数字、礼貌表达、短句和故事单元只跳转到泛化世界目录的问题。

## 已知限制
- 图片仍有emoji占位，尚未完成逐词独立插画。
- 英文示范仍依赖系统SpeechSynthesis，不是专业录音。
- Azure发音评分需要家长配置服务端密钥。
- 本版本尚未完成iPad Safari真机验收。

## 验证
- `python tools/verify_release.py`
- `node --check` 对内联脚本和产品运行时脚本执行语法检查。
- 本地HTTP和浏览器交互测试记录见本次交付说明。
