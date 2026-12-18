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
  spotlightOpacity,
} from "../core/motion";
import { secToFrame } from "../config/timeline";
import { DoodleFrame } from "./DoodleFrame";

export interface BulletPoint {
  num: string;
  /** 一框一事铁律：仅放一个核心短标题，绝不写解释句 */
  title: string;
  activeStartSec: number;
  activeEndSec: number;
}

export interface VerticalPlusPointsProps {
  startSec: number;
  endSec: number;
  imageSrc: string;
  points: BulletPoint[];
  /** 可选左侧竖屏素材平滑滚动参数（默认 35% -> 65%） */
  panStartSec?: number;
  panEndSec?: number;
  panFromPct?: number;
  panToPct?: number;
}

/**
 * 乐高组件 #2：左竖屏素材 + 右侧涂鸦风要点框（严格遵守「一框一事」铁律）
 */
export const VerticalPlusPoints: React.FC<VerticalPlusPointsProps> = ({
  startSec,
  endSec,
  imageSrc,
  points,
  panStartSec,
  panEndSec,
  panFromPct = 24,
  panToPct = 72,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const startF = secToFrame(startSec);
  const endF = secToFrame(endSec);
  if (frame < startF || frame > endF) return null;

  const geo = CANVAS_LAYOUTS["canvas-default"];
  const enter = frameSettleSpring(
    frame,
    fps,
    startF + STAGGER.STATE_CANVAS_DELAY
  );
  const exit = quickExit(frame, endF, 10);
  const vis = Math.min(enter, exit);

  const ty =
    interpolate(enter, [0, 1], [32, 0]) +
    interpolate(exit, [0, 1], [-14, 0]);
  const sc = interpolate(exit, [0, 1], [0.96, 1]);
  const floatL = idleFloat(frame, "vpp-left", 2.2);

  const pStartF = secToFrame(panStartSec ?? startSec + (endSec - startSec) * 0.35);
  const pEndF = secToFrame(panEndSec ?? startSec + (endSec - startSec) * 0.65);
  const panY =
    pEndF > pStartF
      ? interpolate(frame, [pStartF, pEndF], [panFromPct, panToPct], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.bezier(0.32, 0.04, 0.18, 1),
        })
      : panFromPct;

  const stageW = 1080 - CANVAS_STAGE_SAFE.left - CANVAS_STAGE_SAFE.rightLower; // 854px
  const leftW = 398;
  const gap = 24;
  const rightW = stageW - leftW - gap; // 432px

  return (
    <div
      style={{
        position: "absolute",
        top: geo.stageTop,
        left: CANVAS_STAGE_SAFE.left,
        width: stageW,
        height: geo.stageHeight,
        zIndex: 25,
        opacity: vis,
        transform: `translateY(${ty}px) scale(${sc})`,
        display: "flex",
        gap,
        pointerEvents: "none",
      }}
    >
      {/* 左侧：竖屏手机实录卡片 */}
      <div
        style={{
          position: "relative",
          width: leftW,
          height: "100%",
          background: theme.colors.surfaceCard,
          borderRadius: theme.radii.card,
          padding: 12,
          boxShadow: theme.shadows.card,
          transform: `translate(${floatL.dx}px, ${floatL.dy}px)`,
          display: "flex",
          flexDirection: "column",
        }}
      >
        <DoodleFrame
          progress={enter}
          color={theme.colors.accentSoftBorder}
          strokeWidth={7}
          seed={2}
        />
        <div
          style={{
            position: "relative",
            width: "100%",
            flex: 1,
            borderRadius: theme.radii.innerFrame,
            overflow: "hidden",
            background: theme.colors.surfaceDark,
          }}
        >
          <Img
            src={staticFile(imageSrc)}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: `50% ${panY}%`,
              transform: "scale(1.03)",
            }}
          />
        </div>
      </div>

      {/* 右侧：一框一事 · 涂鸦风大字焦点框 */}
      <div
        style={{
          width: rightW,
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: 28,
        }}
      >
        {points.map((pt, idx) => {
          const pStart = secToFrame(pt.activeStartSec);
          const pEnd = secToFrame(pt.activeEndSec);
          const sp = spotlightOpacity(frame, pStart, pEnd, 0.54);
          const isCurrent = frame >= pStart && frame <= pEnd;
          const cardPop = frameSettleSpring(frame, fps, pStart);
          const badgePop = accentSettleSpring(
            frame,
            fps,
            pStart + STAGGER.BEAT_2,
            DEFAULT_MOTION_KNOBS
          );
          const drawProg = interpolate(frame, [pStart, pStart + 18], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.22, 1, 0.36, 1),
          });
          const floatR = idleFloat(frame, `vpp-pt-${idx}`, 2.0);

          return (
            <div
              key={pt.num}
              style={{
                position: "relative",
                opacity: sp,
                transform: `translate(${floatR.dx}px, ${interpolate(cardPop, [0, 1], [24, 0]) + floatR.dy}px) scale(${isCurrent ? 1 : 0.97})`,
                background: isCurrent
                  ? theme.colors.surfaceCard
                  : theme.colors.surfaceCardMuted,
                borderRadius: 22,
                minHeight: 168,
                padding: "24px 26px",
                boxShadow: isCurrent
                  ? `${theme.shadows.card}, ${theme.shadows.highlightGlow}`
                  : "0 8px 18px rgba(24,16,12,0.16)",
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-start",
                justifyContent: "center",
                gap: 14,
              }}
            >
              <DoodleFrame
                progress={drawProg}
                color={isCurrent ? theme.colors.accent : theme.colors.inkMuted}
                strokeWidth={11}
                seed={idx + 4}
              />

              <span
                style={{
                  background: isCurrent
                    ? theme.colors.accent
                    : theme.colors.inkMuted,
                  color: theme.colors.surfaceCard,
                  fontFamily: theme.typography.roundedFamily,
                  fontSize: 22,
                  padding: "4px 14px",
                  borderRadius: 10,
                  transform: `scale(${interpolate(badgePop, [0, 1], [0.84, 1])})`,
                  transformOrigin: "left center",
                }}
              >
                {pt.num}
              </span>

              <div
                style={{
                  fontFamily: theme.typography.roundedFamily,
                  fontSize: 38,
                  lineHeight: 1.2,
                  letterSpacing: "0.02em",
                  color: theme.colors.inkPrimary,
                }}
              >
                {pt.title}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
