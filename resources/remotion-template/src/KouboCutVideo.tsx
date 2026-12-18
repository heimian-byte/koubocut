import React from "react";
import {
  AbsoluteFill,
  Audio,
  Sequence,
  staticFile,
  useCurrentFrame,
} from "remotion";
import {
  CANVAS_BLOCKS,
  SFX_CUES,
  SHOULDER_CHIPS,
  TIMELINE_META,
  secToFrame,
} from "./config/timeline";
import { PersonStage, useCameraStateBlend } from "./components/PersonStage";
import { ProgressBar } from "./components/ProgressBar";
import { DualLayerSubtitles } from "./components/DualLayerSubtitles";
import { ShoulderChip } from "./components/ShoulderChip";
import { SurgicalFocusCard } from "./components/SurgicalFocusCard";
import { VerticalPlusPoints } from "./components/VerticalPlusPoints";
import { DualCompareCards } from "./components/DualCompareCards";
import { StepFlowCanvas } from "./components/StepFlowCanvas";
import { QuoteStatCard } from "./components/QuoteStatCard";

const SFX_FILES = {
  whoosh: "sfx/whoosh_transition.wav",
  click: "sfx/click_card.wav",
  accent: "sfx/tone_accent.wav",
} as const;

/**
 * koubocut 主合成编排器（纯数据驱动，由 timeline.ts + theme.json 驱动全部骨架与乐高组件）
 */
export const KouboCutVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { canvasBlend, largeBlend, strokeOpacity, activeMatteSeg } =
    useCameraStateBlend(frame);

  return (
    <AbsoluteFill style={{ backgroundColor: "#141110", overflow: "hidden" }}>
      {/* 内置默认免费商用字体：猫啃珠圆体（大重点词/字幕/要点框）+ 霞鹜文楷（进度条/卡片题头） */}
      <link rel="stylesheet" href={staticFile("fonts/maoken/font.css")} />
      <style>{`
        @font-face {
          font-family: 'KouboCutWenKai';
          src: url('${staticFile("fonts/LXGWWenKai-Medium.ttf")}') format('truetype');
          font-weight: 400 700;
          font-display: block;
        }
      `}</style>

      {/* Z=10~15：底层虚化视差背景 + 18 帧丝滑连续缩落 + v2 加粗涂鸦风 RVM 卷发双层抠像器 */}
      <PersonStage
        canvasBlend={canvasBlend}
        largeBlend={largeBlend}
        strokeOpacity={strokeOpacity}
        activeMatteSeg={activeMatteSeg}
      />

      {/* Z=25：画布舞台乐高组件（由 timeline.ts 中的 CANVAS_BLOCKS 驱动） */}
      {CANVAS_BLOCKS.map((block) => {
        switch (block.kind) {
          case "surgical-focus":
            return (
              <SurgicalFocusCard
                key={block.id}
                mode={block.mode}
                startSec={block.startSec}
                endSec={block.endSec}
                imageSrc={block.imageSrc}
                cropPositionY={block.cropPositionY}
                captionHeader={block.captionHeader}
                zoomEnd={block.zoomEnd}
                noExit={block.noExit}
                highlight={block.highlight}
              />
            );
          case "vertical-plus-points":
            return (
              <VerticalPlusPoints
                key={block.id}
                startSec={block.startSec}
                endSec={block.endSec}
                imageSrc={block.imageSrc}
                panStartSec={block.panStartSec}
                panEndSec={block.panEndSec}
                panFromPct={block.panFromPct}
                panToPct={block.panToPct}
                points={block.points}
              />
            );
          case "dual-compare":
            return (
              <DualCompareCards
                key={block.id}
                mode={block.mode}
                startSec={block.startSec}
                endSec={block.endSec}
                leftCard={block.leftCard}
                rightCard={block.rightCard}
                rightEnterSec={block.rightEnterSec}
                noExit={block.noExit}
              />
            );
          case "step-flow":
            return (
              <StepFlowCanvas
                key={block.id}
                mode={block.mode}
                startSec={block.startSec}
                endSec={block.endSec}
                header={block.header}
                steps={block.steps}
                noExit={block.noExit}
              />
            );
          case "quote-stat":
            return (
              <QuoteStatCard
                key={block.id}
                mode={block.mode}
                startSec={block.startSec}
                endSec={block.endSec}
                badge={block.badge}
                heroText={block.heroText}
                footnote={block.footnote}
                noExit={block.noExit}
              />
            );
        }
      })}

      {/* Z=32：人像态肩上涂鸦风轻浮窗（一框一事） */}
      {SHOULDER_CHIPS.map((chip) => (
        <ShoulderChip
          key={chip.id}
          startSec={chip.startSec}
          endSec={chip.endSec}
          title={chip.title}
        />
      ))}

      {/* Z=40：顶部原生极简分段进度条（跨态锁死 y=7%~12% 零跳动） */}
      <ProgressBar />

      {/* Z=50：双层一动一静字幕（永远最顶层） */}
      <DualLayerSubtitles canvasBlend={canvasBlend} largeBlend={largeBlend} />

      {/* 可选 BGM（默认音量压于 0.08 ~ 0.14） */}
      {TIMELINE_META.bgmSrc && (
        <Audio
          src={staticFile(TIMELINE_META.bgmSrc)}
          volume={TIMELINE_META.bgmVolume ?? 0.11}
          loop
        />
      )}

      {/* 3 级克制微音效胶水（音量压于 0.18 ~ 0.26） */}
      {SFX_CUES.map((cue) => (
        <Sequence
          key={cue.id}
          from={secToFrame(cue.atSec)}
          durationInFrames={30}
        >
          <Audio src={staticFile(SFX_FILES[cue.type])} volume={cue.volume} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
