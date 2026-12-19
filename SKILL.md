---
name: koubocut
description: >-
  9:16 竖屏口播短视频标准化剪辑工作流（纯 Remotion 单引擎）。采用「三层防抄袭防火墙架构」：
  第一层锁死抖音安全区双态骨架（人像态 + 画布态连续缩落）与上行大重点词规律；
  第二层锁死涂鸦风自有原创基底（v2 加粗手绘描边 + 双笔涂鸦框 + 免费商用猫啃珠圆体/霞鹜文楷 + 5 大动效编排 + 3 级克制微音效）；
  第三层通过「反向点菜」从参考视频降维取气并换色脱敏。
  当用户要求用 koubocut 剪辑竖屏口播/知识分享/观点输出/个人 IP 短视频，或按标准化涂鸦双态骨架包装口播素材时启用。
---

# `koubocut` — 9:16 竖屏口播标准化剪辑工作流

> 完整设计细则见 [references/design-spec.md](./references/design-spec.md)。本文件为执行 SOP 入口，所有规则与红线必须严格遵守。

## 核心架构与硬红线（不可违背）

1. **三层防抄袭防火墙**
   - **🔒 锁死骨架**：9:16（`1080×1920`）双态布局、安全区、Z-Index（字幕永远最顶层 `Z=50`）、连续缩落切换、上行大重点词规律，**永不被参考视频覆盖**。
   - **🛡️ 自有原创基底**：涂鸦风人物加粗描边（v2 参数锁死）+ 双笔手绘框（`DoodleFrame`）+ 默认免费商用字体（`猫啃珠圆体` + `霞鹜文楷`）+ 原生 5 大动效编排 + 3 级本地微音效。跨视频**形态与厚度锁死，只随 `theme.json` 更换配色**。
   - **🎨 降维取气皮肤**：参考视频仅通过「反向点菜」提取色彩与宏观氛围，默认保留涂鸦底盘与常驻字体；**绝对禁抄**对方动效曲线、具象 IP 招牌元件（如走路小人/贴纸/固定 Emoji 口癖）与排版。
2. **两条一票否决硬红线**
   - **绝不挡五官**：眉、眼、鼻、嘴 100% 无遮挡（允许顶部章节进度条在 `y = 7%–12%` 压头发/额头，且全片零跳动）；严格避让抖音右侧 `y ≥ 44%`（右 `15%` 宽）互动栏与底部 `85%–100%` 文案区。
   - **真实截图必须像素级隐私脱敏**：凡含聊天记录、招聘软件、后台界面等真实截图，必先使用 [scripts/blur_privacy.py](./scripts/blur_privacy.py) 对公司名/Logo、对方与本人真实姓名、联系方式、薪资及窗口/路径文件名执行**像素级二次高斯模糊**生成脱敏图，再喂入 Remotion。
3. **字体策略（默认常驻 + 按需覆盖）**
   - 默认常驻（已内置于 `./resources/fonts/`）：大重点词 / 常规字幕 / 要点框标题用 **`猫啃珠圆体（MaokenZhuyuanTi）`**；顶部进度条 / 卡片题头用 **`霞鹜文楷（LXGWWenKai-Medium）`**。
   - 仅当用户明确要求「这次字体跟参考片走」时，才按免费商用字库按需映射替换。
4. **单引擎原则**：全程使用纯 **`Remotion`**（内置模板位于 `./resources/remotion-template/`），不混接其他渲染引擎。

---

## 端到端标准执行 SOP（5 步走）

### 第 1 步：素材读取与前处理准备
1. **气口约定**：默认接收用户已自行粗剪好气口的口播视频，不擅自重切原片节奏（仅口头要求时才紧气口）。
2. **整句收口铁律**：若用户指定固定时长（如“只剪 30 秒”），整秒落在半词/半句时，自动顺延至**最近的完整语义句尾并留 `0.2s` 呼吸尾**，严禁半字硬切。
3. **字级转写**：运行 [scripts/transcribe_words.py](./scripts/transcribe_words.py)（基于 `faster-whisper`）提取毫秒级 `transcript.json` 与 `.srt`，用于咬死重音前 `1 帧` 与切态点。
4. **隐私脱敏预处理**：识别所有真实截图里的敏感区域，运行 [scripts/blur_privacy.py](./scripts/blur_privacy.py) 生成脱敏图。

### 第 2 步：Step 1 剪前确认流（防误判 + 防撞脸）
> 若用户明确要求“直接剪不用问”，则跳过人工等待，但仍须遵守全部红线并在交付时附上《借与舍》说明。

1. **参考视频反向点菜**（当用户提供 1–2 条参考视频时）：
   - 先将参考片拆成 **5–7 条人话氛围菜单**，标注 `🟢安全可借` / `🟡借感觉换壳` / `🔴招牌禁区不碰`；
   - 默认提醒保留涂鸦基底与常驻双字体，并提供「同氛围微换主色」脱敏选项；
   - 等用户点菜后，在确认表里写清两行 **《借与舍》防撞脸声明**。
2. **输出极简「本期分镜确认表」**，包含：
   - 判定内容类型与预计人像/画布占比（观点 `50–65%` 人像 / 均衡默认 `35–45%` / 教程 `20–35%`）；
   - 顶部进度条开关（开/关）与章节划分；
   - 逐段切态（人像态 / 默认画布档 / 特殊大画布切档）与选用的乐高组件；
   - 拟标「上行大重点词」清单（校验：`~60%` 亮起 / `~40%` 留白，单条稳留 `2–4s` 跨 `2–3` 句，单行封顶 `9 字`，静音扫完 = 全片大纲，Emoji 默认关）；
   - 隐私截图脱敏区域清单 + 全文逐字稿（供用户扫一眼纠同音错字）。

### 第 3 步：创建独立工作工程 & 卷发 4 重防闪烁抠像
1. 从 `./resources/remotion-template/` 复制一份独立工作工程到目标工作目录，将 `./resources/fonts/` 与 `./resources/sfx/` 复制（或软链）进该工程的 `public/` 目录。
2. 将目标皮肤写入工程 `src/theme.json`，将确认后的时间轴/字幕/大字/分镜写入 `src/config/timeline.ts` 与 `src/KouboCutVideo.tsx`。
3. 仅针对**画布态区间（+前后 `0.6s` 缓冲）**运行 [scripts/matte_rvm.py](./scripts/matte_rvm.py)：
   - RVM 时序推理 + 3 帧 Alpha 平滑 + v2 双层独立加粗涂鸦描边（颜色自动同步 `theme.json` 的 `colors.strokeCream`）；
   - 若后续仅换皮肤描边色，追加 `--regen-strokes-only` 秒级重出描边，无需重跑 RVM。
4. 同步生成高斯模糊背景视频（`source_blur.mp4`），除非本片开启全屏纯色底板模式。

### 第 4 步：成片前「4 + N 帧」静态视觉质检（必过）
正式渲染整片前，使用 `npx remotion still` 至少导出 **4 张版式验收帧**（人像常规 `100%` / 人像微推 `112%` + 肩上轻浮窗 / 默认画布态 / 大画布切档）+ **N 张隐私截图卡片验收帧**，逐张视觉复核并同步给用户确认：
- 五官 100% 零遮挡；
- 真实截图隐私信息（公司名/Logo、姓名、联系方式、薪资、文件名）全部二次高斯模糊彻底；
- 抖音右侧 `y ≥ 44%` 与底部 `85%–100%` 安全区零越界；
- 上行大字严格单行 `≤ 9 字` 不折行；
- 顶部进度条在 4 态中 Y 坐标零跳动；
- 卷发抠像边缘与 v2 加粗涂鸦描边圆润无毛刺。

### 第 5 步：渲染成片与音频响度终混
1. 质检通过后，用 `Remotion` 渲染高清 `1080×1920` 成片（微音效音量严格压在 `0.18 ~ 0.26`，铺 BGM 时默认压在 `0.08 ~ 0.14`）。
2. 运行 [scripts/loudnorm.py](./scripts/loudnorm.py) 对成片执行标准响度终混：`ffmpeg loudnorm=I=-14:TP=-1.5:LRA=11`。
3. 若用户对某皮肤组合非常满意，可将该 `theme.json` 另存至 `./resources/themes/` 沉淀为常驻个人 IP 皮肤。

---

## 便携资产与脚本速查

| 路径 | 用途 |
| :--- | :--- |
| [references/design-spec.md](./references/design-spec.md) | 完整设计定稿（所有比例表、大字规律、红绿灯边界、5 大动效剧本） |
| `./resources/remotion-template/` | 纯 Remotion 乐高组件库（3 全局骨架 + 6 画布组件 + `DoodleFrame` + `motion.ts`） |
| `./resources/fonts/` | 内置免费商用字体：`MaokenZhuyuanTi` + `LXGWWenKai-Medium.ttf` |
| `./resources/sfx/` | 内置 3 级本地微音效 `.wav`（亦可用 [scripts/generate_sfx.py](./scripts/generate_sfx.py) 重建） |
| `./resources/themes/` | 预置皮肤配置（默认 `warm-terracotta-doodle.json`） |
| [scripts/setup.ps1](./scripts/setup.ps1) / [scripts/setup.sh](./scripts/setup.sh) | 新电脑一键初始化依赖与 RVM 模型 |
| [scripts/transcribe_words.py](./scripts/transcribe_words.py) | `faster-whisper` 本地词级语音转写（输出 `transcript.json` + `.srt`） |
| [scripts/matte_rvm.py](./scripts/matte_rvm.py) | 卷发 4 重防闪烁 RVM 抠像 + v2 加粗涂鸦双层描边 |
| [scripts/blur_privacy.py](./scripts/blur_privacy.py) | 真实截图像素级二次高斯模糊隐私脱敏 |
| [scripts/loudnorm.py](./scripts/loudnorm.py) | `ffmpeg loudnorm=I=-14:TP=-1.5:LRA=11` 成片响度终混 |
