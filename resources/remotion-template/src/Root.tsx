import React from "react";
import { Composition } from "remotion";
import { KouboCutVideo } from "./KouboCutVideo";
import { TOTAL_FRAMES } from "./config/timeline";
import { VIDEO_FPS, VIDEO_HEIGHT, VIDEO_WIDTH } from "./core/safeZones";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="KouboCutMain"
      component={KouboCutVideo}
      durationInFrames={TOTAL_FRAMES}
      fps={VIDEO_FPS}
      width={VIDEO_WIDTH}
      height={VIDEO_HEIGHT}
    />
  );
};
