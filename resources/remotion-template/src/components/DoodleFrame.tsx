import React from "react";
import { evolvePath } from "@remotion/paths";
import { useCurrentFrame } from "remotion";

export interface DoodleFrameProps {
  /** 线条绘制进度 0..1（可用 spring 或 interpolate 驱动实时手绘勾出） */
  progress?: number;
  color: string;
  secondaryColor?: string;
  strokeWidth?: number;
  /** 可选柔和半透明衬底（用于高亮框） */
  fillColor?: string;
  /** 涂鸦风轻微手绘跳动周期（帧数），默认 6 帧柔和手绘感 */
  boilInterval?: number;
  /** 唯一随机种子偏移 */
  seed?: number;
  /** 是否在边缘叠加一层浅色衬边（深色截图上更清晰） */
  haloColor?: string;
}

/**
 * 第二层自有原创基底：涂鸦风手绘感 SVG 双笔框组件（DoodleFrame · v2 锁死形态）
 * - 第一笔：略带弧度与端点微过冲的有机手绘圆角框（模拟马克笔一气呵成）
 * - 第二笔：轻薄偏移的复笔涂鸦回勾，告别呆板电脑直角框
 * - 6 帧一跳的极轻 stop-motion 手绘呼吸感，灵动但不闪烁
 * - 跨视频形态与厚度锁死，仅随 theme.json 更换配色
 */
export const DoodleFrame: React.FC<DoodleFrameProps> = ({
  progress = 1,
  color,
  secondaryColor,
  strokeWidth = 5.5,
  fillColor = "none",
  boilInterval = 6,
  seed = 1,
  haloColor,
}) => {
  const frame = useCurrentFrame();
  const boilIdx = Math.floor(frame / boilInterval) % 2;

  const s = (seed % 5) * 1.4;
  const b = boilIdx === 0 ? 1 : -1;

  // 第一笔：主手绘马克笔框（带自然手绘弧度与收尾微搭接）
  const p1 = [
    `M ${24 + b * 3} ${22 - b * 2}`,
    `Q ${500 + s * 14} ${6 + b * 9} ${976 - b * 3} ${24 + b * 3}`,
    `Q ${994 + b * 4} ${500 - s * 10} ${975 + b * 2} ${976 - b * 3}`,
    `Q ${500 - s * 14} ${994 - b * 9} ${22 + b * 3} ${974 + b * 3}`,
    `Q ${6 - b * 4} ${500 + s * 10} ${25 - b * 2} ${19 + b * 3}`,
    `L ${56} ${16 + b * 2}`,
  ].join(" ");

  // 第二笔：轻复笔涂鸦回勾（松弛手绘叠加感）
  const p2 = [
    `M ${14 - b * 3} ${38 + b * 3}`,
    `Q ${515 - s * 12} ${28 - b * 7} ${986 + b * 3} ${14 - b * 3}`,
    `Q ${978 - b * 4} ${525 + s * 10} ${986 - b * 3} ${966 + b * 4}`,
    `Q ${485 + s * 12} ${978 + b * 7} ${12 - b * 3} ${986 - b * 3}`,
    `Q ${22 + b * 4} ${475 - s * 10} ${16 + b * 2} ${32 - b * 3}`,
  ].join(" ");

  const clamped = Math.max(0, Math.min(1, progress));
  const ev1 = evolvePath(clamped, p1);
  const ev2 = evolvePath(Math.max(0, Math.min(1, (clamped - 0.14) / 0.86)), p2);
  // non-scaling-stroke 以真实像素绘制，保证横竖四边手绘笔触粗细完全均匀
  const pxStroke = Math.max(2.6, Math.min(5.2, strokeWidth * 0.38));

  return (
    <svg
      viewBox="0 0 1000 1000"
      preserveAspectRatio="none"
      style={{
        position: "absolute",
        inset: -5,
        width: "calc(100% + 10px)",
        height: "calc(100% + 10px)",
        pointerEvents: "none",
        overflow: "visible",
      }}
    >
      {fillColor !== "none" && (
        <path d={`${p1} Z`} fill={fillColor} opacity={clamped} />
      )}

      {haloColor && (
        <path
          d={p1}
          fill="none"
          stroke={haloColor}
          strokeWidth={pxStroke + 3.2}
          vectorEffect="non-scaling-stroke"
          strokeDasharray={ev1.strokeDasharray}
          strokeDashoffset={ev1.strokeDashoffset}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {/* 主涂鸦笔触 */}
      <path
        d={p1}
        fill="none"
        stroke={color}
        strokeWidth={pxStroke}
        vectorEffect="non-scaling-stroke"
        strokeDasharray={ev1.strokeDasharray}
        strokeDashoffset={ev1.strokeDashoffset}
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* 第二遍轻复笔涂鸦感 */}
      {clamped > 0.14 && (
        <path
          d={p2}
          fill="none"
          stroke={secondaryColor ?? color}
          strokeWidth={pxStroke * 0.58}
          vectorEffect="non-scaling-stroke"
          strokeOpacity={0.62}
          strokeDasharray={ev2.strokeDasharray}
          strokeDashoffset={ev2.strokeDashoffset}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
};
