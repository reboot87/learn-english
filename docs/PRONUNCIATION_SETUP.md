# Little English — 儿童发音评分配置

## 目前能力

- 录制当前课程单词的英语发音。
- 将浏览器录音转换为 16 kHz、16-bit、mono PCM WAV。
- 由本地 Python 服务端代理 Azure Speech Pronunciation Assessment。
- 获取单词准确度、完整度、流畅度和音素级准确度。
- 对低分音素给出简单、鼓励式的口腔动作提示。
- 本地仅保存评分摘要，不保存原始录音。
- 未配置服务或网络失败时显示明确错误，不生成模拟分数。

## 配置 Azure Speech

1. 在 Azure Portal 创建 Speech resource，并确认资源区域。
2. 复制 `config-azure-speech.example.ps1` 为 `config-azure-speech.ps1`。
3. 在副本中填写 Speech resource key 和 region。不要把真实密钥提交到 Git 或放进网页 JavaScript。
4. 在同一个 PowerShell 窗口执行：`. .\config-azure-speech.ps1`
5. 再启动 `Start.bat`。
6. 按启动窗口打印的完整地址访问（默认 HTTP 为 `http://localhost:8765`；启用证书后为 HTTPS，端口也可能自动切换），允许麦克风权限。

Azure Speech 计费与可用区域以 Azure 账户和官方服务条款为准。评估音频会发送到所选 Azure Speech 区域处理。

## iPad Safari

iPad Safari 的麦克风录音要求安全上下文（HTTPS）。本地启动器现在支持可选 HTTPS：在项目 certs/ 目录放入 little-english-cert.pem 和 little-english-key.pem 后，Start.bat 会自动启用；生成和信任证书的步骤见下文。没有证书时仍使用 HTTP，电脑 localhost 可录音，但 iPad 通过局域网 IP 访问不能保证麦克风权限。

## 评分解释

评分是自动语音评估服务对英语参考文本的估计，不是儿童语言能力诊断，也不是母语者标准认证。五岁儿童的发音仍在发展，家长应把结果作为练习提示，而非考试成绩。噪声、麦克风距离、口音、说话速度和儿童语音特征都会影响结果。单次低分不应作为掌握度惩罚。

## 数据与隐私

- 原始音频只在内存中处理并发送到配置的 Azure Speech 服务。
- 服务端不写入音频文件；本地浏览器只保存单词、日期和评分摘要。
- 如需正式面向儿童发布，应补充家长同意、隐私政策、数据保留策略和地区法规审查。


## 每日15分钟课程集成（v2.9.1）

- 每日学习第4步“跟读”直接复用发音评分面板。
- 页面列出本课前三个目标单词，可分别选择、播放示范并录音评分。
- 每个目标单词的评分成功后才计入完成；单纯点击按钮或浏览器语音转文字不会绕过评分。
- 每日课程必须完成三个目标词的有效评分，才能进入故事步骤。
- 评分记录仅保存目标词、日期、准确度等摘要，按日期和课程分别统计。
- 若 Azure 未配置、网络失败、麦克风不可用或服务没有返回有效分数，孩子可重试，但不会被记为完成。

> 当前每日课程评分要求三个目标词均获得一次有效评分。为避免虚构评分，不提供“我已尝试”或手动完成按钮；麦克风或服务不可用时可以重试，未获得有效评分不会推进到下一步。


## iPad Safari 受信任 HTTPS（启用麦克风）

iPad 通过局域网 IP 访问 HTTP 页面时，Safari 通常不会开放麦克风。电脑上的 localhost 可以用于开发，但 iPad 应使用受信任的 HTTPS 证书。

### 使用 mkcert 生成本地证书

1. 在 Windows 安装 mkcert，并在 PowerShell 执行 `mkcert -install`，创建本机开发 CA。
2. 查出电脑当前 Wi-Fi IPv4 地址（例如 `192.168.1.20`）。
3. 在项目根目录执行：

```powershell
New-Item -ItemType Directory -Force .\certs | Out-Null
mkcert -cert-file .\certs\little-english-cert.pem -key-file .\certs\little-english-key.pem localhost 127.0.0.1 192.168.1.20
mkcert -CAROOT
```

将上面命令中的示例 IP 替换为电脑实际局域网 IP。证书和私钥保存在被 Git 忽略的 `certs/` 目录。

4. 从 `mkcert -CAROOT` 输出目录中取出 `rootCA.pem`，通过 AirDrop 等方式传到 iPad。
5. 在 iPad 打开证书并安装描述文件，然后进入“设置 → 通用 → 关于本机 → 证书信任设置”，为该根证书启用完全信任。
6. 重新运行 `Start.bat`。启动器检测到 `certs/little-english-cert.pem` 和 `certs/little-english-key.pem` 后自动启用 HTTPS。
7. iPad Safari 打开控制台显示的 `https://电脑局域网IP:8765/`，允许麦克风。

也可以不使用固定文件名，通过环境变量指定证书和私钥：

```powershell
$env:LE_HTTPS_CERT=(Resolve-Path .\certs\little-english-cert.pem).Path
$env:LE_HTTPS_KEY=(Resolve-Path .\certs\little-english-key.pem).Path
py -3 .\tools\server.py
```

不要把根 CA 私钥、服务器私钥或 PFX 文件提交到 Git。证书过期或电脑局域网 IP 改变时，需要重新生成包含新 IP SAN 的证书，并在 iPad 重新信任根证书。


### 一键生成证书

安装 mkcert 后，在项目根目录的 PowerShell 执行：

```powershell
.\tools\setup-ipad-https.ps1
```

脚本会优先检测当前电脑的私有 Wi-Fi IPv4 地址，生成 Start.bat 可自动识别的服务器证书和私钥，并把可公开分发的 rootCA.pem 复制到 certs/ 目录。若电脑有多个网卡，请明确指定：

```powershell
.\tools\setup-ipad-https.ps1 -LanIp 192.168.1.20
```

只需把 certs/rootCA.pem 安装并完全信任到 iPad；不要把 little-english-key.pem 或 mkcert 的 rootCA-key.pem 发给 iPad，也不要提交到 Git。
