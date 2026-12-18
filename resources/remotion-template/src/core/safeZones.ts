/**
 * 第一层：koubocut 固定骨架与全局安全区（1080×1920 抖音基准）
 * 严格遵循《koubocut 设计定稿》，永不被参考视频覆盖。
 */

export const VIDEO_WIDTH = 1080;
export const VIDEO_HEIGHT = 1920;
export const VIDEO_FPS = 30;

export const pctY = (p: number) => Math.round((p / 100) * VIDEO_HEIGHT);
export const pctX = (p: number) => Math.round((p / 100) * VIDEO_WIDTH);

/** 抖音手机端 UI 避让红线 */
export const DOUYIN_SAFE = {
  topBarBottomY: pctY(7),        // 0% ~ 7% 状态栏+导航栏
  rightRailStartY: pctY(44),     // y >= 44% 右侧出现点赞/评论/收藏/分享互动栏
  rightRailWidth: pctX(15),      // 最右 15%（162px）为互动栏禁区
  bottomRedLineY: pctY(85),      // 85% ~ 100% 账号ID+简介+原生进度条，五官严禁跌破此线
  marginX: 54,                   // 上半屏左右对称边距（5%）
  rightSafePaddingLower: 162,    // 下半屏（y >= 44%）右侧严格避让互动栏
} as const;

/** 全局可选顶部章节进度条：开启时跨态锁死 y = 7% ~ 12%，一像素不动 */
export const PROGRESS_BAR_RECT = {
  top: pctY(7),                  // 134px
  height: pctY(5),               // 96px (7% ~ 12% = 134px ~ 230px)
  left: DOUYIN_SAFE.marginX,
  right: DOUYIN_SAFE.marginX,
} as const;

export type LayoutMode = "portrait" | "canvas-default" | "canvas-large";

export interface CanvasGeometry {
  stageTop: number;
  stageHeight: number;
  subtitleTop: number;
  subtitleHeight: number;
  personTop: number;
  personHeight: number;
  /**
   * 底部贴底缩放比（锚点 50% 100%，底边锁死在 1920px，肩部永不悬空断层）：
   * - 默认画布态 scale = 0.37：五官稳居 85% 红线之上
   * - 大画布切档 scale = 0.33：五官 100% 完整且稳居 85% 红线之上
   */
  personScale: number;
}

export const CANVAS_LAYOUTS: Record<"canvas-default" | "canvas-large", CanvasGeometry> = {
  "canvas-default": {
    stageTop: pctY(13),          // 250px
    stageHeight: pctY(38.5),     // 739px (13% ~ 51.5%)
    subtitleTop: pctY(52.5),     // 1008px
    subtitleHeight: pctY(11.5),  // 221px (52.5% ~ 64%)
    personTop: pctY(65.5),       // 1258px
    personHeight: pctY(34.5),    // 662px (65.5% ~ 100%)
    personScale: 0.37,
  },
  "canvas-large": {
    stageTop: pctY(13),          // 250px
    stageHeight: pctY(44.5),     // 854px (13% ~ 57.5%)
    subtitleTop: pctY(58.5),     // 1123px
    subtitleHeight: pctY(10.5),  // 202px (58.5% ~ 69%)
    personTop: pctY(70),         // 1344px
    personHeight: pctY(30),      // 576px (70% ~ 100%)
    personScale: 0.33,
  },
};

/** 人像态安全带（胸口字幕与肩上轻浮窗） */
export const PORTRAIT_LAYOUT = {
  subtitleTop: pctY(67),         // 1286px（常规 68%~80%，亮大字时上探至 64.5%~80%）
  subtitleTopKeyword: pctY(64.5),// 1238px
  subtitleHeight: pctY(14.5),    // 278px -> 下沿 ~1516px (79.0%)，稳居 85% 之上
  shoulderChipTop: pctY(17.5),   // 336px（16%~40% 区间，严格在右侧 44% 互动栏之上）
  shoulderChipRight: 48,
  /** 默认实拍人像五官中心（可按单期视频在 timeline.ts 中覆盖） */
  defaultFaceCenterX: "50%",
  defaultFaceCenterY: "39%",
} as const;

/** L 型安全区：画布舞台右端避开抖音右侧互动栏，左侧平衡留白 */
export const CANVAS_STAGE_SAFE = {
  left: 64,
  rightUpper: DOUYIN_SAFE.marginX,
  rightLower: DOUYIN_SAFE.rightSafePaddingLower,
} as const;
