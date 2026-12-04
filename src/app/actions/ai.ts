"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireTeam } from "@/lib/context";
import { AIConfigError } from "@/lib/ai/provider";
import { AIUserError, generatePost, generateStory } from "@/lib/ai/service";
import { postRequestSchema, storyRequestSchema } from "@/lib/validation";
import type { Platform, StoryKind, StoryStyle } from "@/lib/constants";
import type { ActionResult, AiStory, GeneratedPost } from "@/lib/types";

function aiError(e: unknown): { ok: false; error: string } {
  if (e instanceof AIConfigError || e instanceof AIUserError) return { ok: false, error: e.message };
  console.error("[ai]", e);
  const msg = e instanceof Error ? e.message : "Unknown error";
  if (/429|rate/i.test(msg)) return { ok: false, error: "The AI provider is rate-limiting requests. Wait a minute and retry." };
  if (/401|api key/i.test(msg)) return { ok: false, error: "The AI provider rejected the API key. Check OPENAI_API_KEY." };
  return { ok: false, error: "AI generation failed. Please retry." };
}

export async function generateStoryAction(input: { kind: string; style: string }): Promise<ActionResult<{ story: AiStory; reused: boolean }>> {
  const { supabase, team, user } = await requireTeam();
  const parsed = storyRequestSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid request" };
  try {
    const res = await generateStory(supabase, team.id, user.id, parsed.data.kind as StoryKind, parsed.data.style as StoryStyle);
    revalidatePath("/dashboard", "layout");
    return { ok: true, data: res, message: res.reused ? "Same events, same style: existing story reused (no duplicate generation)." : undefined };
  } catch (e) {
    return aiError(e);
  }
}

export async function generatePostAction(input: unknown): Promise<ActionResult<{ post: GeneratedPost; reused: boolean }>> {
  const { supabase, team, user } = await requireTeam();
  const parsed = postRequestSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid request" };
  const d = parsed.data;
  const { data: tpl } = await supabase.from("templates").select("config").eq("name", d.template).limit(1).maybeSingle();
  try {
    const res = await generatePost(supabase, team.id, user.id, {
      platform: d.platform as Platform,
      format: d.format,
      style: d.style as StoryStyle,
      activityIds: d.activity_ids,
      template: d.template,
      templateConfig: tpl?.config ?? undefined,
    });
    revalidatePath("/dashboard", "layout");
    return { ok: true, data: res, message: res.reused ? "Existing post reused (no duplicate generation)." : undefined };
  } catch (e) {
    return aiError(e);
  }
}

const postEdit = z.object({
  id: z.string().uuid(),
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().max(1000).optional(),
  body: z.string().min(1).max(10000).optional(),
  hashtags: z.array(z.string().max(60)).max(20).optional(),
  cta: z.string().max(300).optional(),
  visual: z.record(z.string(), z.unknown()).optional(),
  status: z.enum(["draft", "approved", "published", "rejected"]).optional(),
  is_public: z.boolean().optional(),
});

/** Human validation: edit, approve, reject, mark as published (after a manual export). */
export async function updatePost(input: unknown): Promise<ActionResult> {
  const { supabase, team, user } = await requireTeam();
  const parsed = postEdit.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid edit" };
  const { id, ...fields } = parsed.data;
  const { data: current } = await supabase.from("generated_posts").select("status").eq("id", id).eq("team_id", team.id).single();
  if (!current) return { ok: false, error: "Post not found" };
  if (fields.status === "published" && current.status !== "approved" && current.status !== "published") {
    return { ok: false, error: "A post must be approved by a human before being marked as published." };
  }
  if (fields.is_public && !["approved", "published"].includes(fields.status ?? current.status)) {
    return { ok: false, error: "Only approved content can be made public." };
  }
  const patch: Record<string, unknown> = { ...fields };
  if (fields.status === "approved") {
    patch.approved_by = user.id;
    patch.approved_at = new Date().toISOString();
  }
  // Any content edit sends an approved post back to review.
  if ((fields.body || fields.title) && !fields.status && current.status !== "draft") patch.status = "draft";
  const { error } = await supabase.from("generated_posts").update(patch).eq("id", id).eq("team_id", team.id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

const storyEdit = z.object({
  id: z.string().uuid(),
  title: z.string().trim().min(1).max(200).optional(),
  content: z.string().min(1).max(20000).optional(),
  status: z.enum(["draft", "approved", "rejected"]).optional(),
  is_public: z.boolean().optional(),
});

export async function updateStory(input: unknown): Promise<ActionResult> {
  const { supabase, team } = await requireTeam();
  const parsed = storyEdit.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid edit" };
  const { id, ...fields } = parsed.data;
  if (fields.is_public && fields.status !== "approved") {
    const { data: cur } = await supabase.from("ai_stories").select("status").eq("id", id).single();
    if (cur?.status !== "approved") return { ok: false, error: "Approve the story before making it public." };
  }
  const { error } = await supabase.from("ai_stories").update(fields).eq("id", id).eq("team_id", team.id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

export async function deleteContent(kind: "story" | "post" | "video", id: string): Promise<ActionResult> {
  const { supabase, team } = await requireTeam();
  const table = kind === "story" ? "ai_stories" : kind === "post" ? "generated_posts" : "generated_videos";
  const { error } = await supabase.from(table).delete().eq("id", id).eq("team_id", team.id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}
