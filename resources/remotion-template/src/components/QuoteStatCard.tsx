import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import theme from "../theme.json";
import { CANVAS_LAYOUTS, CANVAS_STAGE_SAFE } from "../core/safeZones";
import {
  DEFAULT_MOTION_KNOBS,
  STAGGER,
  accentSettleSpring,
  frameSettleSpring,
  idleFloat,
  quickExit,
} from "../core/motion";
import { secToFrame } from "../config/timeline";
import { DoodleFrame } from "./DoodleFrame";

export interface QuoteStatCardProps {
  mode: "canvas-default" | "canvas-large";
  startSec: number;
  endSec: number;
  badge: string;
  /** 核心金句或超大数字强调（纯口播无素材时的视觉支点） */
  heroText: string;
  footnote?: string;
  noExit?: boolean;
}

/**
 * 乐高组件 #5：金句 / 大数字涂鸦强调卡（纯口播无截图时的视觉支点）
 */
export const QuoteStatCard: React.FC<QuoteStatCardProps> = ({
  mode,
  startSec,
  endSec,
  badge,
  heroText,
  footnote,
  noExit = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const startF = secToFrame(startSec);
  const endF = secToFrame(endSec);
  if (frame < startF || frame > endF) return null;

  const geo = CANVAS_LAYOUTS[mode];
  const beat1 = frameSettleSpring(frame, fps, startF + STAGGER.STATE_CANVAS_DELAY);
  const beat2 = frameSettleSpring(
    frame,
    fps,
    startF + STAGGER.STATE_CANVAS_DELAY + STAGGER.BEAT_2
  );
  const beat3 = accentSettleSpring(
    frame,
    fps,
    startF + STAGGER.STATE_CANVAS_DELAY + STAGGER.BEAT_3,
    DEFAULT_MOTION_KNOBS
  );
  const exit = noExit ? 1 : quickExit(frame, endF, 10);
  const vis = Math.min(beat1, exit);
  const fl = idleFloat(frame, `quote-${badge}`, 2.5);

  const stageW = 1080 - CANVAS_STAGE_SAFE.left - CANVAS_STAGE_SAFE.rightLower;

  return (
    <div
      style={{
        position: "absolute",
        top: geo.stageTop,
        left: CANVAS_STAGE_SAFE.left,
        width: stageW,
        height: geo.stageHeight,
        zIndex: 25,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          position: "relative",
          width: "100%",
          minHeight: Math.round(geo.stageHeight * 0.62),
          opacity: vis,
          transform: `translate(${fl.dx}px, ${interpolate(beat1, [0, 1], [32, 0]) + interpolate(exit, [0, 1], [-14, 0]) + fl.dy}px) scale(${interpolate(beat1, [0, 1], [0.94, 1])})`,
          background: theme.colors.surfaceCard,
          borderRadius: theme.radii.card,
          boxShadow: `${theme.shadows.card}, ${theme.shadows.highlightGlow}`,
          padding: "46px 44px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          gap: 24,
        }}
      >
        <DoodleFrame
          progress={beat1}
          color={theme.colors.accent}
          strokeWidth={11}
          seed={4}
        />

        <span
          style={{
            background: theme.colors.accentSoft,
            color: theme.colors.accent,
            border: `2px solid ${theme.colors.accentSoftBorder}`,
            fontFamily: theme.typography.wenkaiFamily,
            fontSize: 26,
            fontWeight: theme.typography.cardTitleWeight,
            padding: "6px 20px",
            borderRadius: theme.radii.pill,
            opacity: beat2,
            transform: `translateY(${interpolate(beat2, [0, 1], [10, 0])}px)`,
          }}
        >
          {badge}
        </span>

        <div
          style={{
            fontFamily: theme.typography.roundedFamily,
            fontSize: 64,
            lineHeight: 1.24,
            letterSpacing: "0.02em",
            color: theme.colors.inkPrimary,
            opacity: beat2,
            transform: `scale(${interpolate(beat2, [0, 1], [0.94, 1])})`,
          }}
        >
          {heroText}
        </div>

        {footnote && (
          <div
            style={{
              fontFamily: theme.typography.wenkaiFamily,
              fontSize: 28,
              color: theme.colors.inkSecondary,
              opacity: beat3,
              transform: `translateY(${interpolate(beat3, [0, 1], [8, 0])}px)`,
            }}
          >
            {footnote}
          </div>
        )}
      </div>
    </div>
  );
};
