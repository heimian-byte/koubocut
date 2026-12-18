import React from "react";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { evolvePath } from "@remotion/paths";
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

export interface FlowStepItem {
  num: string;
  title: string;
  activeStartSec: number;
  activeEndSec: number;
}

export interface StepFlowCanvasProps {
  mode: "canvas-default" | "canvas-large";
  startSec: number;
  endSec: number;
  header?: string;
  steps: FlowStepItem[];
  noExit?: boolean;
}

/**
 * 乐高组件 #4：笔尖生长流程图（箭头 @remotion/paths 实时生长 + 聚光灯压暗旧节点）
 */
export const StepFlowCanvas: React.FC<StepFlowCanvasProps> = ({
  mode,
  startSec,
  endSec,
  header,
  steps,
  noExit = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const startF = secToFrame(startSec);
  const endF = secToFrame(endSec);
  if (frame < startF || frame > endF) return null;

  const geo = CANVAS_LAYOUTS[mode];
  const stageEnter = frameSettleSpring(
    frame,
    fps,
    startF + STAGGER.STATE_CANVAS_DELAY
  );
  const exit = noExit ? 1 : quickExit(frame, endF, 10);
  const stageW = 1080 - CANVAS_STAGE_SAFE.left - CANVAS_STAGE_SAFE.rightLower;

  const arrowPath = "M 24 4 Q 26 26 24 48 M 14 38 L 24 50 L 34 38";

  return (
    <div
      style={{
        position: "absolute",
        top: geo.stageTop,
        left: CANVAS_STAGE_SAFE.left,
        width: stageW,
        height: geo.stageHeight,
        zIndex: 25,
        opacity: Math.min(stageEnter, exit),
        transform: `translateY(${interpolate(exit, [0, 1], [-14, 0])}px)`,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        gap: 14,
        pointerEvents: "none",
      }}
    >
      {header && (
        <div
          style={{
            alignSelf: "center",
            background: "rgba(26, 20, 17, 0.62)",
            border: `1px solid ${theme.colors.haloLight}`,
            borderRadius: theme.radii.pill,
            padding: "8px 24px",
            fontFamily: theme.typography.wenkaiFamily,
            fontSize: 26,
            fontWeight: theme.typography.cardTitleWeight,
            color: theme.colors.trackTextActive,
            marginBottom: 6,
          }}
        >
          {header}
        </div>
      )}

      {steps.map((st, idx) => {
        const sStart = secToFrame(st.activeStartSec);
        const sEnd = secToFrame(st.activeEndSec);
        const sp = spotlightOpacity(frame, sStart, sEnd, 0.54);
        const isCurrent = frame >= sStart && frame <= sEnd;
        const pop = frameSettleSpring(frame, fps, sStart);
        const badgePop = accentSettleSpring(
          frame,
          fps,
          sStart + STAGGER.BEAT_2,
          DEFAULT_MOTION_KNOBS
        );
        const drawProg = interpolate(frame, [sStart, sStart + 16], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.bezier(0.22, 1, 0.36, 1),
        });
        const fl = idleFloat(frame, `flow-${idx}`, 2.0);

        // 下一个节点到来前 10 帧，笔尖画出连接箭头（Eye Trace 视线接力）
        const nextStep = steps[idx + 1];
        const arrowProg = nextStep
          ? interpolate(
              frame,
              [secToFrame(nextStep.activeStartSec) - 10, secToFrame(nextStep.activeStartSec) + 2],
              [0, 1],
              { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
            )
          : 0;
        const arrowEv = evolvePath(arrowProg, arrowPath);

        return (
          <React.Fragment key={st.num}>
            <div
              style={{
                position: "relative",
                opacity: sp,
                transform: `translate(${fl.dx}px, ${interpolate(pop, [0, 1], [22, 0]) + fl.dy}px) scale(${isCurrent ? 1 : 0.97})`,
                background: isCurrent
                  ? theme.colors.surfaceCard
                  : theme.colors.surfaceCardMuted,
                borderRadius: 22,
                padding: "22px 28px",
                boxShadow: isCurrent
                  ? `${theme.shadows.card}, ${theme.shadows.highlightGlow}`
                  : "0 8px 18px rgba(24,16,12,0.16)",
                display: "flex",
                alignItems: "center",
                gap: 20,
              }}
            >
              <DoodleFrame
                progress={drawProg}
                color={isCurrent ? theme.colors.accent : theme.colors.inkMuted}
                strokeWidth={10}
                seed={idx + 1}
              />
              <span
                style={{
                  background: isCurrent
                    ? theme.colors.accent
                    : theme.colors.inkMuted,
                  color: theme.colors.surfaceCard,
                  fontFamily: theme.typography.roundedFamily,
                  fontSize: 24,
                  padding: "6px 16px",
                  borderRadius: 12,
                  transform: `scale(${interpolate(badgePop, [0, 1], [0.84, 1])})`,
                  flexShrink: 0,
                }}
              >
                {st.num}
              </span>
              <span
                style={{
                  fontFamily: theme.typography.roundedFamily,
                  fontSize: 38,
                  color: theme.colors.inkPrimary,
                  letterSpacing: "0.02em",
                }}
              >
                {st.title}
              </span>
            </div>

            {nextStep && (
              <div
                style={{
                  height: 36,
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                  opacity: arrowProg > 0.01 ? 1 : 0,
                }}
              >
                <svg width={48} height={54} viewBox="0 0 48 54">
                  <path
                    d={arrowPath}
                    fill="none"
                    stroke={theme.colors.strokeCream}
                    strokeWidth={4.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray={arrowEv.strokeDasharray}
                    strokeDashoffset={arrowEv.strokeDashoffset}
                  />
                </svg>
              </div>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};
