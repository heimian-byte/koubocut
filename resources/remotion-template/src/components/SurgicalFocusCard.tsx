import React from "react";
import {
  Easing,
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

export interface HighlightRect {
  xPct: number;
  yPct: number;
  wPct: number;
  hPct: number;
  drawStartSec: number;
  label: string;
}

export interface SurgicalFocusCardProps {
  mode: "canvas-default" | "canvas-large";
  startSec: number;
  endSec: number;
  imageSrc: string;
  cropPositionY: string;
  captionHeader: string;
  highlight: HighlightRect;
  zoomEnd?: number;
  noExit?: boolean;
}

/**
 * 乐高组件 #1：单卡涂鸦风手术刀聚焦框（v2 丝滑手绘版）
 * - 卡片外框 + 截图内高亮框均采用涂鸦风双笔手绘框（DoodleFrame），配色全由 theme.json 注入
 */
export const SurgicalFocusCard: React.FC<SurgicalFocusCardProps> = ({
  mode,
  startSec,
  endSec,
  imageSrc,
  cropPositionY,
  captionHeader,
  highlight,
  zoomEnd = 1.045,
  noExit = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const startF = secToFrame(startSec);
  const endF = secToFrame(endSec);
  if (frame < startF || frame > endF) return null;

  const geo = CANVAS_LAYOUTS[mode];
  const cardEnter = frameSettleSpring(
    frame,
    fps,
    startF + STAGGER.STATE_CANVAS_DELAY
  );
  const headerEnter = frameSettleSpring(
    frame,
    fps,
    startF + STAGGER.STATE_CANVAS_DELAY + STAGGER.BEAT_2
  );
  const exit = noExit ? 1 : quickExit(frame, endF, 10);
  const vis = Math.min(cardEnter, exit);

  const ty =
    interpolate(cardEnter, [0, 1], [34, 0]) +
    interpolate(exit, [0, 1], [-14, 0]);
  const sc =
    interpolate(cardEnter, [0, 1], [0.94, 1]) *
    interpolate(exit, [0, 1], [0.96, 1]);
  const float = idleFloat(frame, `surgical-${captionHeader}`, 2.3);

  const kbScale = interpolate(frame, [startF, endF], [1.0, zoomEnd], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.quad),
  });

  const drawF = secToFrame(highlight.drawStartSec);
  const drawProg = interpolate(frame, [drawF, drawF + 18], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.25, 1, 0.35, 1),
  });
  const tagEnter = accentSettleSpring(
    frame,
    fps,
    drawF + 7,
    DEFAULT_MOTION_KNOBS
  );

  const cardLeft = CANVAS_STAGE_SAFE.left;
  const cardRight = CANVAS_STAGE_SAFE.rightLower;
  const cardW = 1080 - cardLeft - cardRight; // 854px
  const viewportH = geo.stageHeight - 84;

  return (
    <div
      style={{
        position: "absolute",
        top: geo.stageTop,
        left: cardLeft,
        width: cardW,
        height: geo.stageHeight,
        zIndex: 25,
        opacity: vis,
        transform: `translate(${float.dx}px, ${ty + float.dy}px) scale(${sc})`,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          background: theme.colors.surfaceCard,
          borderRadius: theme.radii.card,
          boxShadow: theme.shadows.card,
          padding: "16px 18px 18px 18px",
          display: "flex",
          flexDirection: "column",
          gap: 12,
        }}
      >
        <DoodleFrame
          progress={cardEnter}
          color={theme.colors.accentSoftBorder}
          strokeWidth={6}
          seed={1}
        />

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            paddingLeft: 4,
            opacity: headerEnter,
            transform: `translateY(${interpolate(headerEnter, [0, 1], [8, 0])}px)`,
          }}
        >
          <span
            style={{
              width: 10,
              height: 10,
              borderRadius: 99,
              background: theme.colors.accent,
              flexShrink: 0,
            }}
          />
          <span
            style={{
              fontFamily: theme.typography.wenkaiFamily,
              fontSize: 28,
              fontWeight: theme.typography.cardTitleWeight,
              color: theme.colors.inkPrimary,
              letterSpacing: "0.02em",
            }}
          >
            {captionHeader}
          </span>
        </div>

        <div
          style={{
            position: "relative",
            width: "100%",
            height: viewportH,
            borderRadius: theme.radii.innerFrame,
            overflow: "hidden",
            background: theme.colors.surfaceDark,
            border: "1px solid rgba(38, 30, 28, 0.14)",
          }}
        >
          <Img
            src={staticFile(imageSrc)}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: `50% ${cropPositionY}`,
              transform: `scale(${kbScale})`,
              transformOrigin: "50% 45%",
            }}
          />

          {drawProg > 0.01 && (
            <div
              style={{
                position: "absolute",
                left: `${highlight.xPct}%`,
                top: `${highlight.yPct}%`,
                width: `${highlight.wPct}%`,
                height: `${highlight.hPct}%`,
                pointerEvents: "none",
              }}
            >
              <DoodleFrame
                progress={drawProg}
                color={theme.colors.accent}
                haloColor={theme.colors.haloLight}
                fillColor={theme.colors.accentTint}
                strokeWidth={11}
                seed={5}
              />
            </div>
          )}

          {tagEnter > 0.01 && (
            <div
              style={{
                position: "absolute",
                right: 18,
                bottom: 18,
                opacity: tagEnter,
                transform: `translateY(${interpolate(tagEnter, [0, 1], [12, 0])}px) scale(${interpolate(tagEnter, [0, 1], [0.9, 1])})`,
                background: theme.colors.accent,
                color: theme.colors.surfaceCard,
                fontFamily: theme.typography.roundedFamily,
                fontSize: 26,
                padding: "9px 20px",
                borderRadius: 14,
                boxShadow: "0 8px 20px rgba(24, 12, 8, 0.42)",
                border: `2px solid ${theme.colors.haloLight}`,
              }}
            >
              {highlight.label}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
