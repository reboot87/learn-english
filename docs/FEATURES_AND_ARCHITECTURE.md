# Little English v1.6 功能与架构

## 页面与功能

| 页面 | 功能 | 状态 |
|---|---|---|
| Home | Little Island 导航、Benny 欢迎、每日任务 | 可用 |
| Animal Forest | Rabbit / Duck / Bird 听音、跟读、找动物 | 可用 |
| Speak | 浏览器语音识别尝试、鼓励反馈 | 依赖浏览器和麦克风授权 |
| Find it | 听音找动物小游戏 | 可用 |
| Story Castle | 分句故事、TTS、前后切换 | 可用 |
| Rewards | 星星与徽章 | 可用 |
| Parent | 学习统计、语速、目标、导出/重置 | 可用 |
| 3D Character Studio | 角色旋转缩放、Benny 六段动画预览 | 可用 |

## 角色资产与渲染

- 首页欢迎头像仍使用本地 PNG。
- Animal Forest 的 Benny 教师角色使用 `assets/models/benny_rigged.glb`，WebGL canvas 与 3D Character Studio 共用并在页面间移动。
- Benny GLB 包含 18 根骨骼、`JOINTS_0`、`WEIGHTS_0`、`COLOR_0`、inverse bind matrices，以及 Idle/Wave/Point/Jump/Clap/Talk 六段动画。
- WebGL1 顶点着色器执行 GPU skinning；运行时解析动画 sampler，按时间采样 TRS，并计算 joint matrices。
- SVG rig 保留在 3D canvas 下方，作为 WebGL 不可用时的回退；课堂小尺寸视图另有面部叠层以确保五官可辨认。
- Rabbit、Duck、Bird 使用静态 GLB mesh。

## 当前边界

- Benny 是程序化几何原型，不是最终高精度雕刻模型。
- 尚未制作 Blender 精修工程、毛发 groom、production facial blend shapes、动作 crossfade 和 motion graph。
- 动物角色还没有骨骼动画。
- 语音合成与识别仍依赖浏览器能力。
- 所有学习数据保存在本机 localStorage。
- iPad Safari 的最终画质、触控、方向切换与性能仍需真机验收。

## 下一阶段

1. 在 Blender 中精修 Benny 拓扑、UV、绒毛材质、蒙皮权重和面部 Blend Shapes，同时保持现有骨骼/clip 名称兼容。
2. 完成 Wave/Point/Jump/Clap/Talk 的动作曲线与过渡，加入 crossfade 和表情控制。
3. 为 Rabbit、Duck、Bird 建立统一拓扑与基础骨骼动画。
4. 在 iPad Safari 真机上验证 WebGL shader、触控、屏幕旋转、资源加载与性能。
5. 扩展词汇录音与课程内容，继续保持核心资源离线可用。
