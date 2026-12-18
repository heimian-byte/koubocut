import React from "react";
import {
  AbsoluteFill,
  Easing,
  OffthreadVideo,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import theme from "../theme.json";
import {
  PORTRAIT_ZOOMS,
  STATE_SEGMENTS,
  TIMELINE_META,
  secToFrame,
} from "../config/timeline";
import {
  CANVAS_LAYOUTS,
  VIDEO_HEIGHT,
  VIDEO_WIDTH,
} from "../core/safeZones";
import { backdropParallaxScale } from "../core/motion";

export interface ActiveMatteSeg {
  segId: string;
  startFrame: number;
}

interface PersonStageProps {
  canvasBlend: number;
  largeBlend: number;
  strokeOpacity: number;
  activeMatteSeg: ActiveMatteSeg | null;
}

/**
 * 全局骨架组件 #1：人像连续缩落与 v2 加粗涂鸦描边抠像器
 * - 18 帧（0.60s）有机 S 曲线连续缩落，彻底消除生硬跳切感
 * - 微推强调加入持续极缓呼吸推镜（+0.022），像真实运镜而非静态放大
 * - 双层独立蒙版：v2 加粗手绘涂鸦轮廓（stroke_<id>.webm）+ RVM 柔和卷发主体（fg_<id>.webm）
 */
export const PersonStage: React.FC<PersonStageProps> = ({
  canvasBlend,
  largeBlend,
  strokeOpacity,
  activeMatteSeg,
}) => {
  const frame = useCurrentFrame();

  let portraitZoom = 1;
  for (const z of PORTRAIT_ZOOMS) {
    const sf = secToFrame(z.startSec);
    const ef = secToFrame(z.endSec);
    if (frame >= sf && frame <= ef + 14) {
      const zIn = interpolate(frame, [sf, sf + 14], [1, z.scale], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: Easing.bezier(0.25, 1, 0.35, 1),
      });
      const creep = interpolate(frame, [sf + 14, ef - 10], [0, 0.022], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      const peakScale = z.scale + creep;
      const zOut = interpolate(frame, [ef - 10, ef + 6], [z.scale + 0.022, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: Easing.bezier(0.4, 0, 0.2, 1),
      });
      portraitZoom =
        frame < ef - 10 ? (frame < sf + 14 ? zIn : peakScale) : zOut;
    }
  }

  const targetScale = interpolate(
    largeBlend,
    [0, 1],
    [
      CANVAS_LAYOUTS["canvas-default"].personScale,
      CANVAS_LAYOUTS["canvas-large"].personScale,
    ],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const currentScale = interpolate(canvasBlend, [0, 1], [1, targetScale], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const shrinkTransform = `scale(${currentScale})`;
  const fullPortraitTransform = `scale(${portraitZoom})`;
  const bgScale = backdropParallaxScale(frame);
  const useMatte = canvasBlend > 0.01 && activeMatteSeg !== null;

  return (
    <AbsoluteFill style={{ zIndex: 10 }}>
      {/* Z=10 底层：原画暖调高斯虚化背景 或 全屏纯色底板 */}
      {canvasBlend > 0.005 && (
        <AbsoluteFill
          style={{
            opacity: interpolate(canvasBlend, [0, 0.82], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            overflow: "hidden",
            backgroundColor: theme.colors.solidBackdrop,
          }}
        >
          {theme.options.canvasBackdropMode === "blur" &&
            TIMELINE_META.blurVideoSrc && (
              <>
                <div
                  style={{
                    width: VIDEO_WIDTH,
                    height: VIDEO_HEIGHT,
                    transform: `scale(${bgScale})`,
                    transformOrigin: "50% 50%",
                  }}
                >
                  <OffthreadVideo
                    src={staticFile(TIMELINE_META.blurVideoSrc)}
                    muted
                    style={{
                      width: VIDEO_WIDTH,
                      height: VIDEO_HEIGHT,
                      objectFit: "cover",
                    }}
                  />
                </div>
                <AbsoluteFill
                  style={{
                    background: `radial-gradient(ellipse at 50% 34%, rgba(28,20,16,0.10) 0%, ${theme.colors.backdropTint} 70%, rgba(20,14,11,0.42) 100%)`,
                  }}
                />
              </>
            )}
        </AbsoluteFill>
      )}

      {/* Z=12 原音轨主视频（人像态直出，缩落前期利落交棒给 RVM 抠像层消除重影） */}
      {TIMELINE_META.sourceVideoSrc && (
        <AbsoluteFill
          style={{
            opacity: useMatte
              ? interpolate(canvasBlend, [0.06, 0.42], [1, 0], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                })
              : 1,
            transform:
              canvasBlend > 0.005 ? shrinkTransform : fullPortraitTransform,
            transformOrigin:
              canvasBlend > 0.005
                ? "50% 100%"
                : `${TIMELINE_META.faceCenterX} ${TIMELINE_META.faceCenterY}`,
          }}
        >
          <OffthreadVideo
            src={staticFile(TIMELINE_META.sourceVideoSrc)}
            style={{
              width: VIDEO_WIDTH,
              height: VIDEO_HEIGHT,
              objectFit: "cover",
            }}
          />
        </AbsoluteFill>
      )}

      {/* Z=15 画布态底部居中 RVM 双层独立涂鸦描边人像 */}
      {useMatte && activeMatteSeg && (
        <AbsoluteFill
          style={{
            transform: shrinkTransform,
            transformOrigin: "50% 100%",
            opacity: interpolate(canvasBlend, [0, 0.22], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            WebkitMaskImage:
              "linear-gradient(to right, transparent 0%, black 5%, black 95%, transparent 100%)",
            maskImage:
              "linear-gradient(to right, transparent 0%, black 5%, black 95%, transparent 100%)",
            pointerEvents: "none",
          }}
        >
          <Sequence from={activeMatteSeg.startFrame} layout="none">
            {/* Layer A（底）：v2 加粗有机涂鸦风外轮廓 + 轻复笔手绘外线 */}
            <AbsoluteFill style={{ opacity: strokeOpacity * 0.98 }}>
              <OffthreadVideo
                src={staticFile(
                  `media/mattes/stroke_${activeMatteSeg.segId}.webm`
                )}
                transparent
                muted
                style={{
                  width: VIDEO_WIDTH,
                  height: VIDEO_HEIGHT,
                  objectFit: "cover",
                }}
              />
            </AbsoluteFill>

            {/* Layer B（顶）：精细柔和的卷发 RVM 抠像主体 */}
            <AbsoluteFill>
              <OffthreadVideo
                src={staticFile(`media/mattes/fg_${activeMatteSeg.segId}.webm`)}
                transparent
                muted
                style={{
                  width: VIDEO_WIDTH,
                  height: VIDEO_HEIGHT,
                  objectFit: "cover",
                }}
              />
            </AbsoluteFill>
          </Sequence>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

/** 18 帧（0.60s）丝滑有机 S 曲线态间混合 */
export function useCameraStateBlend(frame: number) {
  const TRANS = 18;
  let canvasBlend = 0;
  let largeBlend = 0;
  let strokeOpacity = 0;
  let activeMatteSeg: ActiveMatteSeg | null = null;

  for (const seg of STATE_SEGMENTS) {
    if (seg.mode === "portrait") continue;
    const sf = secToFrame(seg.startSec);
    const ef = secToFrame(seg.endSec);
    const isLast = seg.id === STATE_SEGMENTS[STATE_SEGMENTS.length - 1].id;

    if (frame >= sf - 2 && frame <= ef + 2) {
      const enterB = interpolate(frame, [sf, sf + TRANS], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: Easing.bezier(0.32, 0.04, 0.18, 1),
      });
      const exitB = isLast
        ? 1
        : interpolate(frame, [ef - TRANS, ef], [1, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.38, 0.02, 0.22, 1),
          });
      const b = Math.min(enterB, exitB);
      if (b > canvasBlend) {
        canvasBlend = b;
        largeBlend = seg.mode === "canvas-large" ? 1 : 0;
        const strokeIn = interpolate(frame, [sf + 8, sf + TRANS + 4], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.out(Easing.cubic),
        });
        const strokeOut = isLast
          ? 1
          : interpolate(frame, [ef - TRANS, ef - TRANS + 8], [1, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            });
        strokeOpacity = Math.min(strokeIn, strokeOut);
        if (seg.matteSegId && seg.matteStartFrame !== undefined) {
          activeMatteSeg = {
            segId: seg.matteSegId,
            startFrame: seg.matteStartFrame,
          };
        }
      }
    }
  }

  return { canvasBlend, largeBlend, strokeOpacity, activeMatteSeg };
}
