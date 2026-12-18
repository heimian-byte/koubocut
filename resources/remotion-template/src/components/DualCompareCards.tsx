import React from "react";
import {
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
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

export interface CompareCardItem {
  tag: string;
  title: string;
  imageSrc?: string;
  caption?: string;
}

export interface DualCompareCardsProps {
  mode: "canvas-default" | "canvas-large";
  startSec: number;
  endSec: number;
  leftCard: CompareCardItem;
  rightCard: CompareCardItem;
  rightEnterSec?: number;
  noExit?: boolean;
}

/**
 * 乐高组件 #3：双卡对比分屏（A vs B 错峰出场 + 涂鸦双笔手绘框）
 */
export const DualCompareCards: React.FC<DualCompareCardsProps> = ({
  mode,
  startSec,
  endSec,
  leftCard,
  rightCard,
  rightEnterSec,
  noExit = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const startF = secToFrame(startSec);
  const endF = secToFrame(endSec);
  if (frame < startF || frame > endF) return null;

  const geo = CANVAS_LAYOUTS[mode];
  const exit = noExit ? 1 : quickExit(frame, endF, 10);
  const leftEnter = frameSettleSpring(
    frame,
    fps,
    startF + STAGGER.STATE_CANVAS_DELAY
  );
  const rightDelayF = rightEnterSec
    ? secToFrame(rightEnterSec)
    : startF + STAGGER.STATE_CANVAS_DELAY + STAGGER.BEAT_3;
  const rightEnter = frameSettleSpring(frame, fps, rightDelayF);

  const stageW = 1080 - CANVAS_STAGE_SAFE.left - CANVAS_STAGE_SAFE.rightLower;
  const gap = 22;
  const colW = Math.floor((stageW - gap) / 2);

  const renderCard = (
    card: CompareCardItem,
    enter: number,
    isAccent: boolean,
    seed: number
  ) => {
    const vis = Math.min(enter, exit);
    const badgePop = accentSettleSpring(
      frame,
      fps,
      (isAccent ? rightDelayF : startF + STAGGER.STATE_CANVAS_DELAY) + STAGGER.BEAT_2,
      DEFAULT_MOTION_KNOBS
    );
    const fl = idleFloat(frame, `dual-${seed}`, 2.1);

    return (
      <div
        style={{
          position: "relative",
          width: colW,
          height: "100%",
          opacity: vis,
          transform: `translate(${fl.dx}px, ${interpolate(enter, [0, 1], [30, 0]) + interpolate(exit, [0, 1], [-12, 0]) + fl.dy}px) scale(${interpolate(enter, [0, 1], [0.94, 1])})`,
          background: isAccent
            ? theme.colors.surfaceCard
            : theme.colors.surfaceCardMuted,
          borderRadius: theme.radii.card,
          boxShadow: isAccent
            ? `${theme.shadows.card}, ${theme.shadows.highlightGlow}`
            : theme.shadows.card,
          padding: "20px 20px 22px 20px",
          display: "flex",
          flexDirection: "column",
          gap: 14,
        }}
      >
        <DoodleFrame
          progress={enter}
          color={isAccent ? theme.colors.accent : theme.colors.accentSoftBorder}
          strokeWidth={isAccent ? 11 : 7}
          seed={seed}
        />

        <span
          style={{
            alignSelf: "flex-start",
            background: isAccent ? theme.colors.accent : theme.colors.inkSecondary,
            color: theme.colors.surfaceCard,
            fontFamily: theme.typography.wenkaiFamily,
            fontSize: 22,
            fontWeight: theme.typography.cardTitleWeight,
            padding: "5px 14px",
            borderRadius: 10,
            transform: `scale(${interpolate(badgePop, [0, 1], [0.86, 1])})`,
            transformOrigin: "left center",
          }}
        >
          {card.tag}
        </span>

        <div
          style={{
            fontFamily: theme.typography.roundedFamily,
            fontSize: 34,
            lineHeight: 1.25,
            color: theme.colors.inkPrimary,
          }}
        >
          {card.title}
        </div>

        {card.imageSrc ? (
          <div
            style={{
              flex: 1,
              width: "100%",
              borderRadius: theme.radii.innerFrame,
              overflow: "hidden",
              background: theme.colors.surfaceDark,
            }}
          >
            <Img
              src={staticFile(card.imageSrc)}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          </div>
        ) : card.caption ? (
          <div
            style={{
              marginTop: "auto",
              fontFamily: theme.typography.wenkaiFamily,
              fontSize: 26,
              lineHeight: 1.45,
              color: theme.colors.inkSecondary,
            }}
          >
            {card.caption}
          </div>
        ) : null}
      </div>
    );
  };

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
        gap,
        pointerEvents: "none",
      }}
    >
      {renderCard(leftCard, leftEnter, false, 2)}
      {renderCard(rightCard, rightEnter, true, 5)}
    </div>
  );
};
