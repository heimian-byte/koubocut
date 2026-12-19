# `koubocut` — 9:16 竖屏口播标准化剪辑 Skill（便携自包含版）

一套面向**口播 / 知识分享 / 观点输出 / 个人 IP** 的竖屏 9:16 标准化剪辑 Skill 与 `Remotion` 乐高资产库。
采用 **「锁死骨架 + 涂鸦自有原创基底 + 参考片降维取气」** 三层防抄袭架构，零绝对路径依赖，可直接通过 GitHub 同步或 `.zip` 离线打包带到任意 Windows / macOS 电脑开箱即用。

---

## 核心特性

- **双态固定骨架**：大屏人像态（`100% ↔ 108%–115%` 呼吸微推 + 肩上轻浮窗）↔ 口播画布态（L 型抖音安全区开放舞台 + 默认锁定/大画布切档 + 18 帧有机连续缩落）。
- **涂鸦自有原创基底（v2 实测锁死）**：
  - 涂鸦风人物加粗双层描边（RVM 时序防卷发闪烁 + 6 帧柔和手绘 boil + 复笔外线）
  - 双笔手绘框 `DoodleFrame`（`non-scaling-stroke` + `@remotion/paths` 实时勾出）
  - 内置免费商用常驻双字体：**猫啃珠圆体（`MaokenZhuyuanTi`）** + **霞鹜文楷（`LXGWWenKai-Medium`）**
- **6 个高频画布乐高组件 + 3 个全局骨架组件**：单卡手术刀聚焦框、左竖屏+右一框一事要点框、双卡对比分屏、笔尖生长流程图、金句/大数字强调卡、人像肩上轻浮窗；全部纯由 `theme.json` 一键换肤。
- **开箱即用工程脚本**：本地词级语音转写（`transcribe_words.py`）、卷发 RVM 抠像与涂鸦描边（`matte_rvm.py`）、真实截图二次高斯模糊隐私脱敏（`blur_privacy.py`）、3 级克制微音效合成（`generate_sfx.py`）、平台标准 `-14 LUFS` 响度终混（`loudnorm.py`）。

---

## 换新电脑一键安装（Windows / macOS 通用）

### 方式 A：通过 GitHub 克隆（推荐，支持 `git pull` 随时同步更新）

**Windows (PowerShell)：**
```powershell
git clone https://github.com/heimian-byte/koubocut.git "$env:USERPROFILE\.gemini\config\skills\koubocut"
cd "$env:USERPROFILE\.gemini\config\skills\koubocut"
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\setup.ps1
```

**macOS / Linux：**
```bash
git clone https://github.com/heimian-byte/koubocut.git ~/.gemini/config/skills/koubocut
cd ~/.gemini/config/skills/koubocut
bash ./scripts/setup.sh
```

### 方式 B：使用离线打包 `.zip`（与 GitHub 仓库 100% 同结构）
1. 将 `koubocut-v1.0.zip` 解压为 `koubocut` 文件夹，放到全局 Skill 目录 `~/.gemini/config/skills/koubocut`（或任意项目根目录的 `.agents/skills/koubocut`）。
2. 在 `koubocut` 目录运行 `.\scripts\setup.ps1`（Windows）或 `bash ./scripts/setup.sh`（macOS/Linux）自动安装依赖并按需下载 `RVM` 模型权重。

### 环境前提
- **Node.js ≥ 18**（用于 `Remotion` 渲染）
- **FFmpeg**（已加入系统 `PATH`，用于视频解码、模糊背景、VP9 透明通道与响度终混）
- **Python ≥ 3.10**（用于词级转写、RVM 抠像、隐私脱敏与音效脚本；`setup` 脚本会自动检查并提示安装 `numpy / scipy / pillow / onnxruntime / faster-whisper`）

---

## 目录结构

```text
koubocut/
├── SKILL.md                         # Antigravity 标准 Skill 入口
├── README.md                        # 本安装与使用指南
├── references/
│   └── design-spec.md               # 完整设计定稿规范
├── resources/
│   ├── fonts/                       # 内置免费商用字体（猫啃珠圆体 + 霞鹜文楷）
│   ├── sfx/                         # 内置 3 级本地干净微音效 .wav
│   ├── themes/                      # 默认皮肤与个人 IP 常驻皮肤库
│   └── remotion-template/           # 纯 Remotion 乐高组件工程模板（不含 node_modules）
└── scripts/
    ├── setup.ps1 / setup.sh         # 跨平台一键初始化脚本
    ├── transcribe_words.py          # faster-whisper 本地词级语音转写（JSON + SRT）
    ├── matte_rvm.py                 # 卷发 4 重防闪烁 RVM 抠像 + v2 加粗涂鸦双层描边
    ├── blur_privacy.py              # 真实截图像素级二次高斯模糊脱敏工具
    ├── generate_sfx.py              # 3 级本地微音效程序化重建脚本
    └── loudnorm.py                  # ffmpeg loudnorm=I=-14:TP=-1.5:LRA=11 响度终混
```

---

## 常用脚本示例

```bash
# 0. 本地词级语音转写（输出 transcript.json 与同目录 .srt）
python scripts/transcribe_words.py \
  --video ./work/public/media/source.mp4 \
  --out ./work/src/config/transcript.json \
  --model small

# 1. 卷发 RVM 抠像 + 生成 v2 加粗涂鸦描边（仅处理画布态区间）
python scripts/matte_rvm.py \
  --video ./work/public/media/source.mp4 \
  --out-dir ./work/public/media/mattes \
  --segments "seg1:198:366,seg2:540:790" \
  --stroke-color "#FAF6F0"

# 若仅换了 theme.json 描边色，秒级重出涂鸦描边（无需重跑 RVM）：
python scripts/matte_rvm.py \
  --out-dir ./work/public/media/mattes \
  --segments "seg1,seg2" \
  --stroke-color "#FFF5E6" \
  --regen-strokes-only

# 2. 真实截图像素级二次高斯模糊隐私脱敏
python scripts/blur_privacy.py \
  --input ./raw/chat.png \
  --output ./work/public/media/shots/shot01_clean.png \
  --boxes "0.32,0.055,0.68,0.105;0.13,0.812,0.56,0.842"

# 3. 成片响度终混（-14 LUFS / -1.5 dBTP / LRA 11）
python scripts/loudnorm.py --input ./out/raw.mp4 --output ./out/final.mp4
```
