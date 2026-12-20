## 当前版本

当前工程版本：**v2.13.3**。应用内可通过顶部「版本历史」查看 v1.6 至 v2.13.3 的版本说明、修复和已知限制。详细记录见 `docs/V2_13_3_RELEASE_NOTES.md` 和 `data/release-history.json`。

## V2.3 内容集导入与课程扩展

- **家长中心新增内容集管理**：可导入 JSON、导出已安装扩展内容、下载示例内容集。
- **标准内容包格式**：`little-english-content-pack` v1/v2，支持主题、词汇、双语互动故事和v2内嵌图片/音频资源；每门课程至少三个词汇，确保每日学习流程可完成。
- **安全合并**：导入只增加扩展内容，不覆盖内置课程和学习记录；相同内容集 ID 再导入会询问是否替换；支持逐包移除，课程和故事目录会同步刷新。
- **示例内容包**：`data/content-packs/first-phrases.json` 和 `data/content-packs/starter-worlds.lepack.json`。导入故事会进入故事城堡，支持逐页朗读、进度保存和完成奖励。
- **边界说明**：v2内容包可内嵌 PNG/JPEG/WebP 图片和 MP3/WAV/OGG 音频；暂不支持视频、题目流程、语音评分和动画资源。旧版 V1 内容包升级时会自动迁移到统一注册表。

## V2.2 每日学习与课程内容扩展

- **每日15分钟学习中心**：2分钟欢迎复习、4分钟新词、3分钟听力、3分钟跟读、3分钟故事，五段式流程带步骤进度。
- **六大主题扩充至60个词汇**：动物、水果、颜色、数字、家庭、食物，每个主题10词。
- **课程可选**：每日学习可以选择六大主题，每次抽取该主题前三个目标词。
- **真实交互**：新词需逐个播放后才能进入听力；听力选择会反馈正误并记录学习；跟读接入真实发音评估；三个目标词均需获得评分才可继续（需要麦克风和服务端 Azure Speech 配置）；故事理解需答对两道不同题目。
- **学习状态保存**：当前主题、步骤、已听词汇和练习状态保存在本机；每日完成奖励3颗星星。
- **设备能力说明**：英语语音使用浏览器 SpeechSynthesis；部分设备或浏览器可能没有可用英语语音。

# Little English — Benny's Learning Island (v2.2 每日学习与内容扩展版)

离线优先的儿童英语启蒙 App。面向 5 岁左右零基础儿童，当前课程以 Rabbit、Duck、Bird 为主，每日学习目标默认 15 分钟。



## V2.1 首页重构

- 首页不再使用 `island_and_character_design_board.png` 作为整页背景，改为真实 HTML/CSS 组件构建。
- 新首页包含每日学习主视觉、四个学习世界入口、Benny 欢迎区、每日任务进度、快捷游戏/复习/奖励/家长报告入口。
- 所有入口直接连接现有课程、故事、练习、复习、奖励、家长中心和角色工坊页面，不以静态设计稿代替交互。
- 首页适配桌面、iPad 横屏/竖屏和窄屏手机；使用随包 Benny 图片与 CSS 插画，不依赖外部 CDN。
- 页面标题和品牌标识统一为 Benny's Learning Island。

## V2.0 功能优先更新

本版本优先完善可实际使用的学习产品功能，而不是继续扩展 3D 美术。主界面以轻量卡片和图形提示呈现；3D 角色工坊作为独立体验保留。

- **课程中心**：动物、水果、颜色、数字、家庭、食物六个主题，共 60 个首批词汇。
- **词汇学习**：英文、中文、图形提示、英语语音播放、认识标记。
- **三种练习**：听音找图、英文单词选择、记忆翻牌。
- **复习花园**：按 0/1/2/4/7/14 天掌握阶梯安排到期复习；每个词可记录“我会了”或“再练习”。
- **家长报告**：增加新课程学习数、掌握数（至少三次答题正确）和闯关正确率。
- **本地保存**：新增课程进度使用独立的 `little_english_product_v2` localStorage 键，旧版数据不覆盖。

详细边界见 `docs/V2_0_PRODUCT_RELEASE.md`，课程清单见 `data/v2/curriculum.json`。

## Windows 运行

1. 将 ZIP 解压到普通文件夹。
2. 双击 `Start.bat`。
3. 启动窗口会自动打开正确的本机地址（默认端口 8765）。如果旧版本服务仍占用 8765，新版本会自动切换到 8766 等可用端口，并明确打印新地址；请使用新打开的页面，不要继续访问旧书签。
4. 使用期间不要关闭启动窗口；按 `Ctrl+C` 停止服务。

需要安装 Python 3（Windows 的 Python Launcher `py` 可用）；不需要安装 Node.js 或 npm，也不依赖 CDN。服务绑定本机网络接口，以便同一 Wi-Fi 下的 iPad 访问。

## iPad Safari 使用

1. iPad 与 Windows 电脑连接同一个 Wi-Fi。
2. 在电脑上运行 `Start.bat`。
3. 查看启动窗口打印的局域网地址，请使用启动窗口实际打印的 IP 地址和端口（端口可能自动切换）。
4. 在 iPad Safari 打开启动窗口打印的局域网地址及实际端口；若 Windows 防火墙询问，允许专用网络访问。
5. 电脑上的服务窗口需保持运行。若只学习词汇和播放语音，可先用 HTTP；如需 iPad 麦克风录音评分，必须按发音配置文档生成并信任本地 HTTPS 证书，Start.bat 会自动检测 certs/ 下的证书。此方式是局域网 Web App，不是独立安装到 iPad 的原生 App。

## v1.6 Benny 3D 动画运行时

- `assets/models/benny_rigged.glb` 是 glTF 2.0 skinned GLB，包含 18 根骨骼、`JOINTS_0`、`WEIGHTS_0`、`COLOR_0`、inverse bind matrices。
- 包含六段动画：`Idle`、`Wave`、`Point`、`Jump`、`Clap`、`Talk`。
- 本地 WebGL1 渲染器已读取 skin、joint hierarchy、inverse bind matrices 和 animation samplers；在 GPU 顶点着色器中进行骨骼蒙皮，并按动画时间采样 TRS。
- 3D 角色工坊可手动预览六段动画。Animal Forest 课堂将同一 3D canvas 移入 Benny 头像位置，课堂事件会触发相应动画；切换到其他页面或工坊时 canvas 会移回工坊。
- 课堂视图保留 SVG 和面部 DOM 叠层作为 WebGL 不可用时的可见回退。Studio 中展示的是 GLB 本体。
- Rabbit、Duck、Bird 仍作为静态 GLB 展示，不受 Benny 的骨骼系统影响。

## 当前资产边界

Benny 是程序化几何和骨骼的第一版可动画原型，不是最终商业级角色。衣服、围巾、五官通过顶点色和独立几何区分；面部表情目前由 Jaw/Brow/Ear 骨骼和课堂视图的轻量叠层实现，尚未制作完整 Blend Shapes、毛发 groom、细致拓扑或高品质雕刻。六段动画是基础动作片段，尚未加入动作间 crossfade、动作图和复杂手指控制。后续可在 Blender 中精修模型和权重，同时保留现有骨骼名称与 GLB 运行时接口。

## 本地资源与能力

- 图片、背景、角色 GLB、课程 JSON 均随包提供。
- 不从 CDN 加载运行时或模型资源。
- 语音播放使用浏览器/设备 Speech Synthesis；可用英语语音由设备决定。
- 跟读识别取决于浏览器支持和麦克风授权；不支持时仍可进行听力练习。
- 学习进度保存在当前浏览器的 `localStorage`。

## 项目结构

- `index.html`：课程 App、WebGL 渲染器和动画控制器
- `assets/models/`：角色 GLB 与 Benny rig manifest
- `assets/characters/`：课堂角色缩略图
- `assets/backgrounds/`：本地场景背景
- `data/`：课程数据
- `tools/build_benny_rig.py`：重新生成程序化 Benny skinned GLB
- `tools/verify_release.py`：跨平台资源、GLB 结构和运行时验证
- `tools/test_runtime.js`：无需第三方依赖的模拟 WebGL 运行时测试
- `tools/verify-release.ps1`：Windows 发布前检查
- `tools/serve.ps1`：本地 HTTP 服务
- `Start.bat`：Windows 一键启动

## 发布前验证

在项目根目录运行：

```bash
python tools/verify_release.py
```

如果单独运行运行时测试（需 Node.js）：

```bash
node tools/test_runtime.js
```

若安装了 Node.js，脚本也会运行 `node --check` 检查页面脚本。Windows 可额外运行 `tools/verify-release.ps1`。

## 常见问题

- 页面打不开：确认启动窗口仍在运行，并使用启动窗口打印的实际端口；若旧版占用默认端口，新版会自动切换到后续可用端口。
- 3D 角色不可见：更新 Chrome/Edge/Safari，启用 WebGL/硬件加速；课堂页保留 SVG 回退。
- iPad 无法访问：确认同一 Wi-Fi、Windows 防火墙专用网络许可，以及使用启动窗口显示的 IP 地址。


## v2.4–v2.7 功能整合

- 内容包 v2：课程、词汇、故事和内嵌图片/音频资源。示例：`data/content-packs/starter-worlds.lepack.json`。
- 家长中心增加课程制作工坊，可创建课程词汇与逐页故事。
- 导入的故事会出现在故事城堡；导入的课程会进入课程库和每日学习主题。
- 词汇掌握度记录和间隔复习：0/1/2/4/7/14天。
- 故事城堡、美味小镇、海洋乐园使用独立场景页。
- 详细格式与限制见 `docs/V2_4_TO_V2_7_RELEASE.md`。

## Product completion update — Stages 1–5 (non-animation)

See `docs/V2_8_STAGES_1_TO_5.md` for the scope and limitations. This update adds six game modes, retryable daily quiz interactions, built-in vocabulary for all four worlds, world mission checks, daily elapsed-time history, and richer spaced-repetition records. Benny animation work is intentionally unchanged.
