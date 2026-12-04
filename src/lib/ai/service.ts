import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { PLATFORMS, type Platform, type StoryKind, type StoryStyle } from "../constants";
import type { AiStory, GeneratedPost, PostVisual } from "../types";
import { getAIProvider } from "./provider";
import { buildPostPrompt, buildStoryPrompt, buildVideoScriptPrompt, type PromptContext, type PromptEvent } from "./prompts";
import {
  checkGrounding,
  inputHash,
  normalizeHashtags,
  parseJsonOutput,
  postOutputSchema,
  rateLimitExceeded,
  selectEventsForKind,
  storyOutputSchema,
  videoOutputSchema,
} from "./grounding";

const RATE_LIMIT = Number(process.env.AI_RATE_LIMIT_PER_HOUR ?? 30);

export class AIUserError extends Error {}

export async function loadPromptData(supabase: SupabaseClient, teamId: string) {
  const [{ data: team }, { data: project }, { data: members }, { data: acts }] = await Promise.all([
    supabase.from("teams").select("name,started_at").eq("id", teamId).single(),
    supabase.from("projects").select("name,description,objectives").eq("team_id", teamId).order("created_at").limit(1).maybeSingle(),
    supabase.from("team_members").select("id,display_name,job_title").eq("team_id", teamId),
    supabase.from("activities").select("id,title,description,category,importance,occurred_at,author_member_id").eq("team_id", teamId).order("occurred_at"),
  ]);
  const memberName = new Map((members ?? []).map((m) => [m.id, m.display_name as string]));
  const events: PromptEvent[] = (acts ?? []).map((a) => ({
    id: a.id,
    title: a.title,
    description: a.description,
    category: a.category,
    importance: a.importance,
    occurred_at: a.occurred_at,
    author: a.author_member_id ? (memberName.get(a.author_member_id) ?? null) : null,
  }));
  const ctx: PromptContext = {
    teamName: team?.name ?? "Team",
    projectName: project?.name,
    projectDescription: project?.description,
    objectives: project?.objectives ?? [],
    members: (members ?? []).map((m) => ({ name: m.display_name, role: m.job_title })),
    startedAt: team?.started_at,
  };
  return { events, ctx };
}

/** Rate limit + in-flight dedupe around an AI call. */
async function guarded<T>(supabase: SupabaseClient, teamId: string, userId: string, kind: string, hash: string, run: () => Promise<T>): Promise<T> {
  const since = new Date(Date.now() - 3600_000).toISOString();
  const { data: recent } = await supabase.from("ai_requests").select("created_at").eq("team_id", teamId).gte("created_at", since);
  if (rateLimitExceeded((recent ?? []).map((r) => r.created_at), RATE_LIMIT)) {
    throw new AIUserError(`AI limit reached (${RATE_LIMIT} generations per hour per team). Try again later.`);
  }
  const { data: req, error } = await supabase
    .from("ai_requests")
    .insert({ team_id: teamId, kind, input_hash: hash, created_by: userId })
    .select("id")
    .single();
  if (error) {
    if (error.code === "23505") throw new AIUserError("This exact generation is already running. Please wait a moment.");
    throw new Error(error.message);
  }
  try {
    const result = await run();
    await supabase.from("ai_requests").update({ status: "done" }).eq("id", req.id);
    return result;
  } catch (e) {
    await supabase.from("ai_requests").update({ status: "error", error: e instanceof Error ? e.message.slice(0, 500) : "error" }).eq("id", req.id);
    throw e;
  }
}

export async function generateStory(
  supabase: SupabaseClient,
  teamId: string,
  userId: string,
  kind: StoryKind,
  style: StoryStyle,
  onlyActivityIds?: string[],
): Promise<{ story: AiStory; reused: boolean }> {
  const { events, ctx } = await loadPromptData(supabase, teamId);
  const pool = onlyActivityIds ? events.filter((e) => onlyActivityIds.includes(e.id)) : events;
  const selected = kind === "event_story" ? pool : selectEventsForKind(kind, pool);
  if (selected.length === 0) {
    throw new AIUserError("No recorded events match this story type yet. NIGHT STORY AI never invents events — log some first.");
  }

  const hash = inputHash({ type: "story", kind, style, events: selected.map((e) => `${e.id}:${e.title}:${e.description ?? ""}`) });
  const { data: existing } = await supabase.from("ai_stories").select("*").eq("team_id", teamId).eq("input_hash", hash).maybeSingle<AiStory>();
  if (existing) return { story: existing, reused: true };

  const provider = getAIProvider();
  const prompt = buildStoryPrompt(kind, style, ctx, selected);
  const out = await guarded(supabase, teamId, userId, `story:${kind}`, hash, async () => {
    const raw = await provider.generateText({ ...prompt, json: true });
    return parseJsonOutput(raw, storyOutputSchema);
  });
  const grounding = checkGrounding(out.used_event_ids, selected.map((e) => e.id));
  if (!grounding.ok) throw new AIUserError("The AI referenced events that do not exist; output rejected for fidelity. Please retry.");

  const { data: story, error } = await supabase
    .from("ai_stories")
    .insert({
      team_id: teamId,
      kind,
      style,
      title: out.title,
      content: out.content,
      activity_ids: grounding.used,
      input_hash: hash,
      model: `${provider.name}:${provider.model}`,
      created_by: userId,
    })
    .select("*")
    .single<AiStory>();
  if (error) throw new Error(error.message);
  return { story: story!, reused: false };
}

export async function generatePost(
  supabase: SupabaseClient,
  teamId: string,
  userId: string,
  opts: { platform: Platform; format: string; style: StoryStyle; activityIds: string[]; template: string; templateConfig?: Partial<PostVisual>; storyId?: string | null },
): Promise<{ post: GeneratedPost; reused: boolean }> {
  const { events, ctx } = await loadPromptData(supabase, teamId);
  const selected = events.filter((e) => opts.activityIds.includes(e.id));
  if (selected.length === 0) throw new AIUserError("Select at least one recorded event.");
  const formats = PLATFORMS[opts.platform].formats as readonly string[];
  const format = formats.includes(opts.format) ? opts.format : formats[0];

  const hash = inputHash({ type: "post", platform: opts.platform, format, style: opts.style, events: selected.map((e) => `${e.id}:${e.title}:${e.description ?? ""}`) });
  const { data: existing } = await supabase.from("generated_posts").select("*").eq("team_id", teamId).eq("input_hash", hash).maybeSingle<GeneratedPost>();
  if (existing) return { post: existing, reused: true };

  const provider = getAIProvider();
  const prompt = buildPostPrompt(opts.platform, format, opts.style, ctx, selected);
  const out = await guarded(supabase, teamId, userId, `post:${opts.platform}`, hash, async () => {
    const raw = await provider.generateText({ ...prompt, json: true });
    return parseJsonOutput(raw, postOutputSchema);
  });
  const grounding = checkGrounding(out.used_event_ids, selected.map((e) => e.id));
  if (!grounding.ok) throw new AIUserError("The AI referenced events that do not exist; output rejected for fidelity. Please retry.");

  const visual: PostVisual = { template: opts.template, headline: out.headline || out.title, emoji: out.emoji, ...opts.templateConfig };
  const { data: post, error } = await supabase
    .from("generated_posts")
    .insert({
      team_id: teamId,
      story_id: opts.storyId ?? null,
      platform: opts.platform,
      format,
      title: out.title,
      description: out.description,
      body: out.body,
      hashtags: normalizeHashtags(out.hashtags),
      cta: out.cta,
      visual,
      activity_ids: grounding.used.length ? grounding.used : selected.map((e) => e.id),
      input_hash: hash,
      created_by: userId,
    })
    .select("*")
    .single<GeneratedPost>();
  if (error) throw new Error(error.message);
  return { post: post!, reused: false };
}

export async function generateVideoScript(supabase: SupabaseClient, teamId: string, userId: string, style: StoryStyle, activityIds: string[]) {
  const { events, ctx } = await loadPromptData(supabase, teamId);
  const selected = events.filter((e) => activityIds.includes(e.id));
  if (selected.length === 0) throw new AIUserError("Select at least one recorded event.");
  const hash = inputHash({ type: "video", style, events: selected.map((e) => `${e.id}:${e.title}`), t: Date.now() });
  const provider = getAIProvider();
  const prompt = buildVideoScriptPrompt(style, ctx, selected, Math.min(90, 6 + selected.length * 4));
  const out = await guarded(supabase, teamId, userId, "video_script", hash, async () => {
    const raw = await provider.generateText({ ...prompt, json: true, temperature: 0.6 });
    return parseJsonOutput(raw, videoOutputSchema);
  });
  const allowed = new Set(selected.map((e) => e.id));
  const scenes = out.scenes.filter((s) => allowed.has(s.event_id));
  if (scenes.length === 0) throw new AIUserError("The AI script did not match the selected events; please retry.");
  return { ...out, scenes, model: `${provider.name}:${provider.model}` };
}
