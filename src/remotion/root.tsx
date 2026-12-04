import { Composition } from "remotion";
import { MakingOf, type MakingOfProps } from "./making-of";

const SIZES = { "9:16": [1080, 1920], "1:1": [1080, 1080], "16:9": [1920, 1080] } as const;

/** Root used by the server-side renderer (scripts/render-video.mjs → Remotion + FFmpeg). */
export function RemotionRoot() {
  return (
    <Composition
      id="MakingOf"
      component={MakingOf}
      fps={30}
      width={1080}
      height={1920}
      durationInFrames={300}
      defaultProps={{ scenes: [], teamName: "Team", aspect: "9:16" } as MakingOfProps}
      calculateMetadata={({ props }) => {
        const aspect = (props.aspect as keyof typeof SIZES) ?? "9:16";
        const [width, height] = SIZES[aspect] ?? SIZES["9:16"];
        const durationInFrames = Math.max(30, props.scenes.reduce((n, s) => n + s.durationInFrames, 0));
        return { width, height, durationInFrames };
      }}
    />
  );
}
