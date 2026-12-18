/**
 * koubocut 声明式分镜配置模板（timeline.ts）
 * 新项目只需替换此文件内的数据与媒体路径，即可驱动全部骨架与乐高组件。
 */
import { PORTRAIT_LAYOUT, VIDEO_FPS } from "../core/safeZones";

export const secToFrame = (s: number) => Math.round(s * VIDEO_FPS);

export interface TimelineMeta {
  /** 总时长（秒），遵循整句收口 + 0.2s 呼吸尾原则 */
  durationSec: number;
  /** 原口播视频相对 public/ 路径（留空则走纯占位演示模式） */
  sourceVideoSrc: string;
  /** 预生成的高斯模糊背景视频相对 public/ 路径 */
  blurVideoSrc: string;
  /** 可选 BGM 相对 public/ 路径（音量默认压在 0.08 ~ 0.14） */
  bgmSrc?: string;
  bgmVolume?: number;
  /** 实拍人像五官中心（用于 108%~115% 微推锁焦不漂移） */
  faceCenterX: string;
  faceCenterY: string;
}

export interface ChapterItem {
  id: string;
  label: string;
  startSec: number;
  endSec: number;
}

export interface SubtitleLine {
  startSec: number;
  endSec: number;
  text: string;
}

export interface KeywordCue {
  id: string;
  startSec: number;
  endSec: number;
  /** 严格单行 ≤ 9 字，80% 原话去虚词 */
  text: string;
  /** 核心金句开启手绘弧线轻扫下划线 */
  underlineSweep?: boolean;
}

export interface CameraStateSegment {
  id: string;
  mode: "portrait" | "canvas-default" | "canvas-large";
  startSec: number;
  endSec: number;
  /** 若为画布态，对应 scripts/matte_rvm.py 生成的抠像片段 ID（如 "seg1"） */
  matteSegId?: string;
  /** 该抠像片段对应的源视频起始帧 */
  matteStartFrame?: number;
}

export interface PortraitZoomCue {
  startSec: number;
  endSec: number;
  scale: number; // 1.08 ~ 1.15
}

export interface SfxCue {
  id: string;
  type: "whoosh" | "click" | "accent";
  atSec: number;
  /** 严格压在 0.18 ~ 0.26（低于人声不抢戏） */
  volume: number;
}

export interface ShoulderChipCue {
  id: string;
  startSec: number;
  endSec: number;
  /** 一框一事原则：只放核心短标签 */
  title: string;
}

export type CanvasStageBlock =
  | {
      kind: "surgical-focus";
      id: string;
      mode: "canvas-default" | "canvas-large";
      startSec: number;
      endSec: number;
      imageSrc: string;
      cropPositionY: string;
      captionHeader: string;
      zoomEnd?: number;
      noExit?: boolean;
      highlight: {
        xPct: number;
        yPct: number;
        wPct: number;
        hPct: number;
        drawStartSec: number;
        label: string;
      };
    }
  | {
      kind: "vertical-plus-points";
      id: string;
      startSec: number;
      endSec: number;
      imageSrc: string;
      panStartSec?: number;
      panEndSec?: number;
      panFromPct?: number;
      panToPct?: number;
      points: Array<{
        num: string;
        title: string;
        activeStartSec: number;
        activeEndSec: number;
      }>;
    }
  | {
      kind: "dual-compare";
      id: string;
      mode: "canvas-default" | "canvas-large";
      startSec: number;
      endSec: number;
      leftCard: { tag: string; title: string; imageSrc?: string; caption?: string };
      rightCard: { tag: string; title: string; imageSrc?: string; caption?: string };
      rightEnterSec?: number;
      noExit?: boolean;
    }
  | {
      kind: "step-flow";
      id: string;
      mode: "canvas-default" | "canvas-large";
      startSec: number;
      endSec: number;
      header?: string;
      steps: Array<{
        num: string;
        title: string;
        activeStartSec: number;
        activeEndSec: number;
      }>;
      noExit?: boolean;
    }
  | {
      kind: "quote-stat";
      id: string;
      mode: "canvas-default" | "canvas-large";
      startSec: number;
      endSec: number;
      badge: string;
      heroText: string;
      footnote?: string;
      noExit?: boolean;
    };

export const TIMELINE_META: TimelineMeta = {
  durationSec: 15,
  sourceVideoSrc: "media/source.mp4",
  blurVideoSrc: "media/source_blur.mp4",
  bgmVolume: 0.11,
  faceCenterX: PORTRAIT_LAYOUT.defaultFaceCenterX,
  faceCenterY: PORTRAIT_LAYOUT.defaultFaceCenterY,
};

export const TOTAL_FRAMES = secToFrame(TIMELINE_META.durationSec);

export const CHAPTERS: ChapterItem[] = [
  { id: "ch1", label: "01 开场定题", startSec: 0, endSec: 5 },
  { id: "ch2", label: "02 核心拆解", startSec: 5, endSec: 11 },
  { id: "ch3", label: "03 总结收口", startSec: 11, endSec: 15 },
];

export const STATE_SEGMENTS: CameraStateSegment[] = [
  { id: "s1", mode: "portrait", startSec: 0, endSec: 5 },
  {
    id: "s2",
    mode: "canvas-default",
    startSec: 5,
    endSec: 11,
    matteSegId: "seg1",
    matteStartFrame: secToFrame(4.4),
  },
  { id: "s3", mode: "portrait", startSec: 11, endSec: 15 },
];

export const PORTRAIT_ZOOMS: PortraitZoomCue[] = [
  { startSec: 2.2, endSec: 4.5, scale: 1.1 },
];

export const SHOULDER_CHIPS: ShoulderChipCue[] = [
  { id: "chip1", startSec: 1.8, endSec: 4.4, title: "一框一事轻浮窗" },
];

export const CANVAS_BLOCKS: CanvasStageBlock[] = [
  {
    kind: "step-flow",
    id: "demo-flow",
    mode: "canvas-default",
    startSec: 5,
    endSec: 11,
    header: "三步标准流程示例",
    steps: [
      { num: "01", title: "粗剪定节奏", activeStartSec: 5.3, activeEndSec: 7.2 },
      { num: "02", title: "抠像加涂鸦框", activeStartSec: 7.2, activeEndSec: 9.1 },
      { num: "03", title: "4+N帧质检", activeStartSec: 9.1, activeEndSec: 11.0 },
    ],
  },
];

export const KEYWORDS: KeywordCue[] = [
  { id: "kw1", startSec: 0.6, endSec: 3.4, text: "骨架锁死皮肤可换", underlineSweep: true },
  { id: "kw2", startSec: 5.4, endSec: 8.8, text: "三步跑通标准口播" },
  { id: "kw3", startSec: 11.5, endSec: 14.5, text: "绝不挡五官红线", underlineSweep: true },
];

export const SUBTITLES: SubtitleLine[] = [
  { startSec: 0.2, endSec: 4.8, text: "这是一份可替换的 koubocut 声明式分镜模板" },
  { startSec: 5.0, endSec: 10.8, text: "画布态支持六大涂鸦乐高组件与聚光灯逐层聚焦" },
  { startSec: 11.0, endSec: 14.8, text: "新项目只需替换 timeline.ts 和 theme.json 即可渲染" },
];

export const SFX_CUES: SfxCue[] = [
  { id: "sfx1", type: "click", atSec: 1.8, volume: 0.22 },
  { id: "sfx2", type: "whoosh", atSec: 5.0, volume: 0.24 },
  { id: "sfx3", type: "accent", atSec: 11.5, volume: 0.2 },
];
