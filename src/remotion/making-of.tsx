import { AbsoluteFill, Html5Audio, Html5Video, Img, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { VideoScene } from "../lib/types";

export interface MakingOfProps {
  scenes: VideoScene[];
  teamName: string;
  musicSrc?: string | null;
  voiceSrc?: string | null;
  showSubtitles?: boolean;
  [key: string]: unknown;
}

const FADE = 12;

/** Remotion composition: animated titles, event cards, subtitles, transitions, music + voice-over. */
export function MakingOf({ scenes, teamName, musicSrc, voiceSrc, showSubtitles = true }: MakingOfProps) {
  let from = 0;
  return (
    <AbsoluteFill style={{ background: "#03040b", fontFamily: '"Space Grotesk", "Segoe UI", sans-serif' }}>
      <Backdrop />
      {scenes.map((s) => {
        const start = from;
        from += s.durationInFrames;
        return (
          <Sequence key={s.id} from={start} durationInFrames={s.durationInFrames}>
            <SceneView scene={s} teamName={teamName} showSubtitles={showSubtitles} />
          </Sequence>
        );
      })}
      {musicSrc && <Html5Audio src={musicSrc} volume={voiceSrc ? 0.18 : 0.5} loop />}
      {voiceSrc && <Html5Audio src={voiceSrc} />}
    </AbsoluteFill>
  );
}

function Backdrop() {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const x = Math.sin(frame / 90) * width * 0.1;
  const y = Math.cos(frame / 120) * height * 0.06;
  return (
    <AbsoluteFill>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(${width * 0.9}px ${height * 0.6}px at ${width * 0.2 + x}px ${height * 0.1 + y}px, rgba(139,92,246,0.45), transparent 60%),
                       radial-gradient(${width * 0.7}px ${height * 0.5}px at ${width * 0.9 - x}px ${height * 0.9 - y}px, rgba(34,211,238,0.30), transparent 60%),
                       linear-gradient(180deg, #070a1a, #03040b)`,
        }}
      />
    </AbsoluteFill>
  );
}

function SceneView({ scene, teamName, showSubtitles }: { scene: VideoScene; teamName: string; showSubtitles: boolean }) {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const d = scene.durationInFrames;
  const opacity = interpolate(frame, [0, FADE, d - FADE, d], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const enter = spring({ frame, fps, config: { damping: 200 } });
  const base = Math.min(width, height);
  const portrait = height > width;

  if (scene.kind !== "event") {
    return (
      <AbsoluteFill style={{ opacity, alignItems: "center", justifyContent: "center", textAlign: "center", padding: base * 0.08 }}>
        <div style={{ transform: `scale(${0.9 + enter * 0.1})` }}>
          <div style={{ fontSize: base * 0.035, letterSpacing: base * 0.008, color: "#a5f3fc", textTransform: "uppercase", marginBottom: base * 0.03 }}>
            {scene.kind === "title" ? "The making-of" : teamName}
          </div>
          <div
            style={{
              fontSize: base * (portrait ? 0.11 : 0.09),
              fontWeight: 700,
              lineHeight: 1.05,
              background: "linear-gradient(90deg,#c4b5fd,#22d3ee,#f0abfc)",
              WebkitBackgroundClip: "text",
              backgroundClip: "text",
              color: "transparent",
            }}
          >
            {scene.heading}
          </div>
          {scene.subtitle && <div style={{ fontSize: base * 0.04, color: "#cbd5e1", marginTop: base * 0.03 }}>{scene.subtitle}</div>}
        </div>
      </AbsoluteFill>
    );
  }

  const media = scene.mediaUrl;
  const zoom = interpolate(frame, [0, d], [1.05, 1.15]);
  return (
    <AbsoluteFill style={{ opacity }}>
      {media && (
        <AbsoluteFill style={{ transform: `scale(${zoom})` }}>
          {scene.mediaType === "video" ? (
            <Html5Video src={media} muted style={{ width: "100%", height: "100%", objectFit: "cover", opacity: 0.55 }} />
          ) : (
            <Img src={media} style={{ width: "100%", height: "100%", objectFit: "cover", opacity: 0.55 }} />
          )}
          <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(3,4,11,0.2), rgba(3,4,11,0.85))" }} />
        </AbsoluteFill>
      )}
      <AbsoluteFill style={{ justifyContent: "center", padding: base * 0.08, paddingBottom: portrait ? base * 0.08 : base * 0.2 }}>
        <div style={{ transform: `translateY(${(1 - enter) * 60}px)` }}>
          <div style={{ display: "flex", alignItems: "center", gap: base * 0.02, marginBottom: base * 0.025 }}>
            <span style={{ fontSize: base * 0.07 }}>{scene.emoji}</span>
            <span style={{ fontFamily: "Consolas, monospace", fontSize: base * 0.045, color: "#fff", background: "rgba(255,255,255,0.1)", padding: `${base * 0.008}px ${base * 0.02}px`, borderRadius: base * 0.015 }}>
              {scene.time}
            </span>
            <span style={{ fontSize: base * 0.032, color: scene.color, fontWeight: 600, textTransform: "uppercase", letterSpacing: base * 0.004 }}>{scene.subtitle}</span>
          </div>
          <div style={{ fontSize: base * (portrait ? 0.085 : 0.07), fontWeight: 700, color: "#fff", lineHeight: 1.08, maxWidth: width * 0.85 }}>{scene.heading}</div>
          <div style={{ width: interpolate(enter, [0, 1], [0, base * 0.25]), height: base * 0.008, marginTop: base * 0.03, borderRadius: 99, background: scene.color }} />
        </div>
      </AbsoluteFill>
      {showSubtitles && scene.caption && (
        <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: portrait ? base * 0.3 : base * 0.05 }}>
          <div
            style={{
              opacity: interpolate(frame, [8, 18], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
              maxWidth: width * 0.86,
              textAlign: "center",
              fontFamily: '"Segoe UI", sans-serif',
              fontSize: base * 0.036,
              lineHeight: 1.35,
              color: "#fff",
              background: "rgba(0,0,0,0.6)",
              padding: `${base * 0.012}px ${base * 0.025}px`,
              borderRadius: base * 0.015,
            }}
          >
            {scene.caption}
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
}
