import React from "react";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { evolvePath } from "@remotion/paths";
import theme from "../theme.json";
import { KEYWORDS, SUBTITLES, secToFrame } from "../config/timeline";
import {
  CANVAS_LAYOUTS,
  DOUYIN_SAFE,
  PORTRAIT_LAYOUT,
} from "../core/safeZones";
import {
  DEFAULT_MOTION_KNOBS,
  frameSettleSpring,
  quickExit,
} from "../core/motion";

interface DualLayerSubtitlesProps {
  canvasBlend: number;
  largeBlend: number;
}

/**
 * 全局骨架组件 #3：双层一动一静字幕器（永远最顶层 Z-Index: 50）
 * - 默认常驻免费商用「猫啃珠圆体（MaokenZhuyuanTi）」
 * - 核心金句配手绘弧线轻扫下划线（@remotion/paths）
 */
export const DualLayerSubtitles: React.FC<DualLayerSubtitlesProps> = ({
  canvasBlend,
  largeBlend,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const activeKw = KEYWORDS.find(
    (k) => frame >= secToFrame(k.startSec) && frame <= secToFrame(k.endSec)
  );
  const activeSub = SUBTITLES.find(
    (s) => frame >= secToFrame(s.startSec) && frame <= secToFrame(s.endSec)
  );

  const portraitY = activeKw
    ? PORTRAIT_LAYOUT.subtitleTopKeyword
    : PORTRAIT_LAYOUT.subtitleTop;
  const canvasY = interpolate(
    largeBlend,
    [0, 1],
    [
      CANVAS_LAYOUTS["canvas-default"].subtitleTop,
      CANVAS_LAYOUTS["canvas-large"].subtitleTop,
    ],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );
  const boxTop = interpolate(canvasBlend, [0, 1], [portraitY, canvasY], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const canvasH = interpolate(
    largeBlend,
    [0, 1],
    [
      CANVAS_LAYOUTS["canvas-default"].subtitleHeight,
      CANVAS_LAYOUTS["canvas-large"].subtitleHeight,
    ],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );
  const boxHeight = interpolate(
    canvasBlend,
    [0, 1],
    [PORTRAIT_LAYOUT.subtitleHeight, canvasH],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  let kwNode: React.ReactNode = null;
  if (activeKw) {
    const startF = secToFrame(activeKw.startSec);
    const endF = secToFrame(activeKw.endSec);
    const enter = frameSettleSpring(frame, fps, startF);
    const exit = quickExit(frame, endF, 9);
    const vis = Math.min(enter, exit);

    const enterY = interpolate(enter, [0, 1], [20, 0]);
    const exitY = interpolate(exit, [0, 1], [-10, 0]);
    const sc =
      interpolate(enter, [0, 1], [0.92, 1]) *
      interpolate(exit, [0, 1], [0.96, 1]);

    const showSweep =
      activeKw.underlineSweep &&
      DEFAULT_MOTION_KNOBS.microActionRichness === "lively";
    const sweepProg = showSweep
      ? interpolate(frame, [startF + 4, startF + 20], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.bezier(0.22, 1, 0.36, 1),
        })
      : 0;
    const brushPath = "M 14 14 Q 160 5 310 12 T 586 10";
    const brushEv = evolvePath(sweepProg, brushPath);

    kwNode = (
      <div
        style={{
          position: "relative",
          display: "inline-flex",
          flexDirection: "column",
          alignItems: "center",
          opacity: vis,
          transform: `translateY(${enterY + exitY}px) scale(${sc})`,
          marginBottom: 14,
        }}
      >
        <div
          style={{
            fontFamily: theme.typography.roundedFamily,
            fontSize: 66,
            fontWeight: theme.typography.keywordWeight,
            lineHeight: 1.15,
            letterSpacing: "0.03em",
            whiteSpace: "nowrap",
            color: theme.colors.keywordFill,
            WebkitTextStroke: `9px ${theme.colors.surfaceCard}`,
            paintOrder: "stroke fill",
            textShadow: "0 8px 20px rgba(24, 14, 10, 0.44)",
          }}
        >
          {activeKw.text}
        </div>

        {/* 手绘马克笔轻扫弧线 */}
        {showSweep && sweepProg > 0.01 && (
          <svg
            viewBox="0 0 600 24"
            preserveAspectRatio="none"
            style={{
              width: "86%",
              height: 14,
              marginTop: 2,
              overflow: "visible",
            }}
          >
            <path
              d={brushPath}
              fill="none"
              stroke={theme.colors.haloLight}
              strokeWidth={10}
              strokeDasharray={brushEv.strokeDasharray}
              strokeDashoffset={brushEv.strokeDashoffset}
              strokeLinecap="round"
            />
            <path
              d={brushPath}
              fill="none"
              stroke={theme.colors.accent}
              strokeWidth={6}
              strokeDasharray={brushEv.strokeDasharray}
              strokeDashoffset={brushEv.strokeDashoffset}
              strokeLinecap="round"
            />
          </svg>
        )}
      </div>
    );
  }

  let subNode: React.ReactNode = null;
  if (activeSub) {
    const startF = secToFrame(activeSub.startSec);
    const endF = secToFrame(activeSub.endSec);
    const fadeIn = interpolate(frame, [startF, startF + 5], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.out(Easing.cubic),
    });
    const fadeOut = interpolate(frame, [endF - 4, endF], [1, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.in(Easing.quad),
    });
    const slideY = interpolate(fadeIn, [0, 1], [6, 0]);

    subNode = (
      <div
        style={{
          opacity: Math.min(fadeIn, fadeOut),
          transform: `translateY(${slideY}px)`,
          fontFamily: theme.typography.roundedFamily,
          fontSize: 40,
          fontWeight: theme.typography.subtitleWeight,
          lineHeight: 1.32,
          letterSpacing: "0.025em",
          color: theme.colors.subtitleLight,
          textAlign: "center",
          WebkitTextStroke: `5.5px ${theme.colors.subtitleShadow}`,
          paintOrder: "stroke fill",
          textShadow: "0 4px 12px rgba(0, 0, 0, 0.55)",
          maxWidth: "100%",
        }}
      >
        {activeSub.text}
      </div>
    );
  }

  return (
    <div
      style={{
        position: "absolute",
        top: boxTop,
        left: 94,
        right: DOUYIN_SAFE.rightSafePaddingLower,
        height: boxHeight,
        zIndex: 50,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        pointerEvents: "none",
      }}
    >
      {kwNode}
      {subNode}
    </div>
  );
};
