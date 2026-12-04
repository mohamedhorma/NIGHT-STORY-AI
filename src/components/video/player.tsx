"use client";
import { Player } from "@remotion/player";
import { MakingOf } from "@/remotion/making-of";
import { FPS } from "@/lib/video";
import type { VideoScene } from "@/lib/types";

/** Remotion Player preview — exactly the composition rendered server-side. */
export function VideoPreview(props: {
  scenes: VideoScene[];
  width: number;
  height: number;
  teamName: string;
  musicSrc: string | null;
  voiceSrc: string | null;
  showSubtitles: boolean;
  durationInFrames: number;
}) {
  return (
    <Player
      component={MakingOf}
      inputProps={{ scenes: props.scenes, teamName: props.teamName, musicSrc: props.musicSrc, voiceSrc: props.voiceSrc, showSubtitles: props.showSubtitles }}
      durationInFrames={props.durationInFrames}
      compositionWidth={props.width}
      compositionHeight={props.height}
      fps={FPS}
      controls
      loop
      acknowledgeRemotionLicense
      style={{ width: "100%", aspectRatio: `${props.width} / ${props.height}`, borderRadius: 14, overflow: "hidden" }}
    />
  );
}
