import { CATEGORIES, type Category } from "./constants";
import type { VideoScene } from "./types";

export const FPS = 30;
export const TITLE_FRAMES = 3 * FPS;
export const EVENT_FRAMES = 4 * FPS;
export const OUTRO_FRAMES = 3 * FPS;

interface SceneEvent {
  id: string;
  title: string;
  description: string | null;
  category: Category;
  occurred_at: string;
  mediaPath?: string | null;
  mediaType?: "image" | "video" | null;
}

export interface ScriptInput {
  title: string;
  intro: { heading: string; subtitle: string };
  scenes: { event_id: string; heading: string; caption: string }[];
  outro: { heading: string; subtitle: string };
}

function clock(iso: string) {
  const d = new Date(iso);
  return `${d.getHours().toString().padStart(2, "0")}:${d.getMinutes().toString().padStart(2, "0")}`;
}

/** Deterministic (non-AI) script built only from the event fields. */
export function fallbackScript(teamName: string, events: SceneEvent[]): ScriptInput {
  const sorted = [...events].sort((a, b) => a.occurred_at.localeCompare(b.occurred_at));
  return {
    title: `${teamName} — making-of`,
    intro: { heading: teamName, subtitle: "Every challenge has a story" },
    scenes: sorted.map((e) => ({ event_id: e.id, heading: e.title, caption: e.description?.slice(0, 140) ?? CATEGORIES[e.category].label })),
    outro: { heading: "To be continued…", subtitle: "Made with NIGHT STORY AI" },
  };
}

/** Turn a script into timed scenes. Event data (time, category, media) always comes from the DB, not the AI. */
export function buildScenes(script: ScriptInput, events: SceneEvent[]): VideoScene[] {
  const byId = new Map(events.map((e) => [e.id, e]));
  const scenes: VideoScene[] = [
    { id: "intro", kind: "title", heading: script.intro.heading, subtitle: script.intro.subtitle, caption: "", durationInFrames: TITLE_FRAMES },
  ];
  const ordered = script.scenes
    .filter((s) => byId.has(s.event_id))
    .sort((a, b) => byId.get(a.event_id)!.occurred_at.localeCompare(byId.get(b.event_id)!.occurred_at));
  for (const s of ordered) {
    const e = byId.get(s.event_id)!;
    const cat = CATEGORIES[e.category];
    scenes.push({
      id: e.id,
      kind: "event",
      heading: s.heading,
      subtitle: cat.label,
      caption: s.caption,
      emoji: cat.emoji,
      color: cat.color,
      time: clock(e.occurred_at),
      mediaPath: e.mediaPath ?? null,
      mediaType: e.mediaType ?? null,
      durationInFrames: EVENT_FRAMES,
    });
  }
  scenes.push({ id: "outro", kind: "outro", heading: script.outro.heading, subtitle: script.outro.subtitle, caption: "", durationInFrames: OUTRO_FRAMES });
  return scenes;
}

export function totalFrames(scenes: VideoScene[]): number {
  return scenes.reduce((n, s) => n + s.durationInFrames, 0);
}

/** Subtitles as WebVTT, generated from scene captions. */
export function toWebVTT(scenes: VideoScene[]): string {
  let t = 0;
  const fmt = (frames: number) => {
    const ms = Math.round((frames / FPS) * 1000);
    const h = Math.floor(ms / 3600000).toString().padStart(2, "0");
    const m = Math.floor((ms % 3600000) / 60000).toString().padStart(2, "0");
    const s = Math.floor((ms % 60000) / 1000).toString().padStart(2, "0");
    return `${h}:${m}:${s}.${(ms % 1000).toString().padStart(3, "0")}`;
  };
  const cues: string[] = ["WEBVTT", ""];
  scenes.forEach((s, i) => {
    const text = s.caption || s.subtitle || s.heading;
    if (text) cues.push(`${i + 1}`, `${fmt(t)} --> ${fmt(t + s.durationInFrames)}`, text, "");
    t += s.durationInFrames;
  });
  return cues.join("\n");
}
