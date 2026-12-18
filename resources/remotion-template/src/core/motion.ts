/**
 * 模块六：koubocut 原创动效编排内核（motion.ts · v2 丝滑有机版）
 * - 自然阻尼物理弹簧，无硬截断生硬感
 * - 18 帧（0.60s）有机 S 曲线连续缩落 + 3 拍微观错峰
 * - 封装 2 个体感旋钮（followThrough / microActionRichness）
 */
import { Easing, interpolate, spring } from "remotion";
import { noise2D } from "@remotion/noise";

export interface MotionKnobs {
  /** 旋钮 1：物理刹停惯性 */
  followThrough: "zero-overshoot" | "subtle-settle";
  /** 旋钮 2：伴生微动作丰富度 */
  microActionRichness: "minimal" | "lively";
}

export const DEFAULT_MOTION_KNOBS: MotionKnobs = {
  followThrough: "subtle-settle",
  microActionRichness: "lively",
};

/** 3 拍微观错峰帧偏移 */
export const STAGGER = {
  BEAT_1: 0,
  BEAT_2: 4,
  BEAT_3: 8,
  STATE_CANVAS_DELAY: 4,   // 态间切换：第 2 拍画布错峰 ~0.13s 顺势托出
  STATE_STROKE_DELAY: 9,   // 态间切换：第 3 拍人像落底瞬间涂鸦描边柔和显现
} as const;

/** 主框自然舒展弹簧（柔和丝滑落位） */
export function frameSettleSpring(frame: number, fps: number, delayFrames = 0): number {
  const local = Math.max(0, frame - delayFrames);
  if (frame < delayFrames) return 0;
  return spring({
    frame: local,
    fps,
    config: { damping: 21, stiffness: 138, mass: 0.95 },
  });
}

/** 徽标/涂鸦框微惯性弹簧（受旋钮 1 控制，柔和跟落） */
export function accentSettleSpring(
  frame: number,
  fps: number,
  delayFrames = 0,
  knobs: MotionKnobs = DEFAULT_MOTION_KNOBS
): number {
  const extraDelay = knobs.followThrough === "subtle-settle" ? 2 : 0;
  const start = delayFrames + extraDelay;
  if (frame < start) return 0;
  return spring({
    frame: frame - start,
    fps,
    config:
      knobs.followThrough === "subtle-settle"
        ? { damping: 16, stiffness: 175, mass: 0.82 }
        : { damping: 24, stiffness: 165, mass: 0.9 },
  });
}

/** 优雅退场曲线（10 帧柔和上浮收敛） */
export function quickExit(frame: number, endFrame: number, durationFrames = 10): number {
  return interpolate(frame, [endFrame - durationFrames, endFrame], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.4, 0, 0.6, 1),
  });
}

/** 极轻呼吸态微漂（2~3px，防死 PPT 感） */
export function idleFloat(frame: number, seed: string, amplitudePx = 2.6) {
  const t = frame * 0.015;
  const dx = noise2D(`${seed}-x`, t, 0) * (amplitudePx * 0.6);
  const dy = noise2D(`${seed}-y`, 0, t) * amplitudePx;
  return { dx, dy };
}

/** 底层虚化背景极缓呼吸推拉视差（1.02 ↔ 1.045） */
export function backdropParallaxScale(frame: number): number {
  return 1.032 + Math.sin(frame * 0.02) * 0.013;
}

/** 聚光灯压暗系数：讲完旧节点后柔和压暗，自然交棒给新焦点 */
export function spotlightOpacity(
  frame: number,
  activeStart: number,
  activeEnd: number,
  dimmedOpacity = 0.54
): number {
  if (frame < activeStart) return 0;
  const enter = interpolate(frame, [activeStart, activeStart + 10], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });
  if (frame <= activeEnd) return enter;
  return interpolate(frame, [activeEnd, activeEnd + 14], [1, dimmedOpacity], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
}
