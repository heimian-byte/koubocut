import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import theme from "../theme.json";
import { PORTRAIT_LAYOUT } from "../core/safeZones";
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

export interface ShoulderChipProps {
  startSec: number;
  endSec: number;
  /** 一框一事原则：只说一件事，绝不加额外解释小字 */
  title: string;
}

/**
 * 乐高组件 #6：人像态肩上涂鸦风轻浮窗（一框一事版）
 */
export const ShoulderChip: React.FC<ShoulderChipProps> = ({
  startSec,
  endSec,
  title,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const startF = secToFrame(startSec);
  const endF = secToFrame(endSec);
  if (frame < startF || frame > endF) return null;

  const beat1 = frameSettleSpring(frame, fps, startF + STAGGER.BEAT_1);
  const beat2 = accentSettleSpring(
    frame,
    fps,
    startF + STAGGER.BEAT_2,
    DEFAULT_MOTION_KNOBS
  );
  const exit = quickExit(frame, endF, 10);
  const vis = Math.min(beat1, exit);
  const float = idleFloat(frame, `chip-${title}`, 2.4);

  const tx = interpolate(beat1, [0, 1], [38, 0]);
  const exitY = interpolate(exit, [0, 1], [-12, 0]);
  const sc =
    interpolate(beat1, [0, 1], [0.9, 1]) *
    interpolate(exit, [0, 1], [0.95, 1]);

  return (
    <div
      style={{
        position: "absolute",
        top: PORTRAIT_LAYOUT.shoulderChipTop,
        right: PORTRAIT_LAYOUT.shoulderChipRight,
        zIndex: 32,
        opacity: vis,
        transform: `translate(${tx + float.dx}px, ${exitY + float.dy}px) scale(${sc})`,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          position: "relative",
          background: theme.colors.surfaceCard,
          borderRadius: theme.radii.chip,
          boxShadow: theme.shadows.chip,
          padding: "22px 30px",
          minWidth: 278,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 12,
        }}
      >
        <DoodleFrame
          progress={beat1}
          color={theme.colors.accent}
          strokeWidth={14}
          seed={3}
        />

        <span
          style={{
            width: 12,
            height: 12,
            borderRadius: 99,
            background: theme.colors.accent,
            transform: `scale(${beat2})`,
            flexShrink: 0,
          }}
        />
        <span
          style={{
            fontFamily: theme.typography.roundedFamily,
            fontSize: 34,
            fontWeight: 400,
            letterSpacing: "0.02em",
            color: theme.colors.inkPrimary,
            opacity: beat2,
            transform: `translateY(${interpolate(beat2, [0, 1], [6, 0])}px)`,
            whiteSpace: "nowrap",
          }}
        >
          {title}
        </span>
      </div>
    </div>
  );
};
