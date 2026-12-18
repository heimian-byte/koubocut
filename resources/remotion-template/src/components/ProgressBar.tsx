import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import theme from "../theme.json";
import { CHAPTERS, secToFrame } from "../config/timeline";
import { PROGRESS_BAR_RECT } from "../core/safeZones";

/**
 * 全局骨架组件 #2：顶部极简原生分段章节进度条（默认霞鹜文楷温润字形）
 * 跨人像态 / 默认画布态 / 大画布切档锁死 y = 7% ~ 12% 一像素不动
 */
export const ProgressBar: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  if (!theme.options.progressBarEnabled || CHAPTERS.length === 0) {
    return null;
  }

  const totalSec = CHAPTERS[CHAPTERS.length - 1].endSec;

  return (
    <div
      style={{
        position: "absolute",
        top: PROGRESS_BAR_RECT.top,
        left: PROGRESS_BAR_RECT.left,
        right: PROGRESS_BAR_RECT.right,
        height: PROGRESS_BAR_RECT.height,
        zIndex: 40,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          background: "rgba(26, 20, 17, 0.56)",
          borderRadius: 18,
          padding: "12px 18px 14px 18px",
          border: "1px solid rgba(250, 246, 240, 0.22)",
          boxShadow: "0 8px 20px rgba(16, 12, 10, 0.24)",
          display: "flex",
          gap: 12,
        }}
      >
        {CHAPTERS.map((ch) => {
          const startF = secToFrame(ch.startSec);
          const endF = secToFrame(ch.endSec);
          const durationRatio = (ch.endSec - ch.startSec) / totalSec;
          const progress = interpolate(frame, [startF, endF], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
          const isActive = frame >= startF && frame < endF;
          const isPast = frame >= endF;

          const labelOpacity = isActive ? 1 : isPast ? 0.8 : 0.58;
          const activePulse = isActive
            ? 1 + Math.sin((frame / fps) * 4.2) * 0.08
            : 1;

          return (
            <div
              key={ch.id}
              style={{
                flex: Math.max(0.22, durationRatio),
                display: "flex",
                flexDirection: "column",
                gap: 8,
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 7,
                }}
              >
                <span
                  style={{
                    width: 7,
                    height: 7,
                    borderRadius: 99,
                    background: isActive
                      ? theme.colors.accent
                      : isPast
                      ? theme.colors.strokeCream
                      : "rgba(250, 246, 240, 0.35)",
                    boxShadow: isActive
                      ? `0 0 0 3px ${theme.colors.accentPulseShadow}`
                      : "none",
                    transform: `scale(${activePulse})`,
                    flexShrink: 0,
                  }}
                />
                <span
                  style={{
                    fontFamily: theme.typography.wenkaiFamily,
                    fontSize: 24,
                    fontWeight: isActive ? theme.typography.cardTitleWeight : 400,
                    letterSpacing: "0.02em",
                    color: theme.colors.trackTextActive,
                    opacity: labelOpacity,
                    whiteSpace: "nowrap",
                    textShadow: "0 1px 4px rgba(0,0,0,0.45)",
                  }}
                >
                  {ch.label}
                </span>
              </div>

              <div
                style={{
                  height: 6,
                  borderRadius: 99,
                  background: theme.colors.trackBg,
                  overflow: "hidden",
                  position: "relative",
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    left: 0,
                    top: 0,
                    bottom: 0,
                    width: `${progress * 100}%`,
                    borderRadius: 99,
                    background: isActive
                      ? `linear-gradient(90deg, ${theme.colors.accentDeep}, ${theme.colors.accent})`
                      : theme.colors.strokeCream,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
