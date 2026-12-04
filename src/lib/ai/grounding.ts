import { createHash } from "node:crypto";
import { z } from "zod";
import type { StoryKind } from "../constants";
import type { PromptEvent } from "./prompts";

/** Stable hash of a generation request → prevents duplicate generations. */
export function inputHash(parts: Record<string, unknown>): string {
  const stable = JSON.stringify(parts, Object.keys(parts).sort());
  return createHash("sha256").update(stable).digest("hex").slice(0, 32);
}

/** Pick the events that are relevant for a story kind. Returns [] when nothing is recorded. */
export function selectEventsForKind<T extends PromptEvent>(kind: StoryKind, events: T[]): T[] {
  const sorted = [...events].sort((a, b) => a.occurred_at.localeCompare(b.occurred_at));
  switch (kind) {
    case "anecdotes":
      return sorted.filter((e) => e.category === "fun_moment");
    case "problem_solving":
      return sorted.filter((e) => ["bug_found", "bug_fixed", "difficulty", "tech_decision", "design_change"].includes(e.category));
    case "features":
      return sorted.filter((e) => ["feature", "task_done", "victory", "milestone"].includes(e.category));
    case "highlights":
      return sorted.filter((e) => e.importance >= 3).slice(-25);
    case "progress_summary":
      return sorted.slice(-40);
    default:
      return sorted.slice(-80);
  }
}

export const storyOutputSchema = z.object({
  title: z.string().min(1).max(200),
  content: z.string().min(1),
  used_event_ids: z.array(z.string()).default([]),
});

export const postOutputSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().default(""),
  body: z.string().min(1),
  hashtags: z.array(z.string()).default([]),
  cta: z.string().default(""),
  headline: z.string().default(""),
  emoji: z.string().default("✨"),
  used_event_ids: z.array(z.string()).default([]),
});

export const videoOutputSchema = z.object({
  title: z.string().min(1),
  intro: z.object({ heading: z.string(), subtitle: z.string().default("") }),
  scenes: z.array(z.object({ event_id: z.string(), heading: z.string(), caption: z.string().default("") })),
  outro: z.object({ heading: z.string(), subtitle: z.string().default("") }),
  used_event_ids: z.array(z.string()).default([]),
});

export function parseJsonOutput<T>(raw: string, schema: z.ZodType<T>): T {
  const trimmed = raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
  let data: unknown;
  try {
    data = JSON.parse(trimmed);
  } catch {
    throw new Error("The AI returned an invalid response (not JSON).");
  }
  const parsed = schema.safeParse(data);
  if (!parsed.success) throw new Error("The AI response did not match the expected format.");
  return parsed.data;
}

/**
 * Grounding check: the AI must only reference events it was given.
 * Unknown ids mean it hallucinated a source → reject the output.
 */
export function checkGrounding(usedIds: string[], allowedIds: string[]): { ok: boolean; unknown: string[]; used: string[] } {
  const allowed = new Set(allowedIds);
  const unknown = usedIds.filter((id) => !allowed.has(id));
  const used = usedIds.filter((id) => allowed.has(id));
  return { ok: unknown.length === 0 && (used.length > 0 || allowedIds.length === 0), unknown, used };
}

export function normalizeHashtags(tags: string[]): string[] {
  const out = new Set<string>();
  for (const t of tags) {
    const clean = t.replace(/^#+/, "").replace(/[^\p{L}\p{N}_]/gu, "");
    if (clean) out.add(clean);
  }
  return [...out].slice(0, 15);
}

/** Simple sliding window rate limit decision (pure). */
export function rateLimitExceeded(recentRequestTimes: string[], limitPerHour: number, now = Date.now()): boolean {
  const hourAgo = now - 3600_000;
  return recentRequestTimes.filter((t) => new Date(t).getTime() > hourAgo).length >= limitPerHour;
}
