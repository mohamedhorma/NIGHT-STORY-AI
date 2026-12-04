"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireTeam } from "@/lib/context";
import { aiConfigured } from "@/lib/env";
import { AIConfigError, getAIProvider } from "@/lib/ai/provider";
import { AIUserError, generateVideoScript } from "@/lib/ai/service";
import { buildScenes, fallbackScript, FPS, totalFrames } from "@/lib/video";
import { videoRequestSchema } from "@/lib/validation";
import type { StoryStyle } from "@/lib/constants";
import type { ActionResult, VideoScene } from "@/lib/types";

export async function createVideoAction(input: unknown): Promise<ActionResult<{ id: string; usedAI: boolean }>> {
  const { supabase, team, user } = await requireTeam();
  const parsed = videoRequestSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid request" };
  const d = parsed.data;

  const { data: acts, error } = await supabase
    .from("activities")
    .select("id,title,description,category,occurred_at,media:activity_media(storage_path,media_type)")
    .eq("team_id", team.id)
    .in("id", d.activity_ids);
  if (error) return { ok: false, error: error.message };
  if (!acts?.length) return { ok: false, error: "No matching events." };
  const events = acts.map((a) => ({
    id: a.id,
    title: a.title,
    description: a.description,
    category: a.category,
    occurred_at: a.occurred_at,
    mediaPath: a.media?.[0]?.storage_path ?? null,
    mediaType: (a.media?.[0]?.media_type as "image" | "video" | undefined) ?? null,
  }));

  let script = fallbackScript(team.name, events);
  let usedAI = false;
  if (d.use_ai && aiConfigured()) {
    try {
      script = await generateVideoScript(supabase, team.id, user.id, d.style as StoryStyle, d.activity_ids);
      usedAI = true;
    } catch (e) {
      if (e instanceof AIUserError || e instanceof AIConfigError) return { ok: false, error: e.message };
      console.error("[video] AI script failed, using deterministic script", e);
    }
  }
  const scenes = buildScenes(script, events);
  const { data: video, error: vErr } = await supabase
    .from("generated_videos")
    .insert({
      team_id: team.id,
      title: d.title || script.title,
      aspect: d.aspect,
      scenes,
      activity_ids: d.activity_ids,
      music_track: d.music_track === "none" ? null : d.music_track,
      duration_seconds: totalFrames(scenes) / FPS,
      created_by: user.id,
    })
    .select("id")
    .single();
  if (vErr) return { ok: false, error: vErr.message };
  revalidatePath("/dashboard/video");
  return { ok: true, data: { id: video.id, usedAI } };
}

const sceneSchema = z.object({
  id: z.string(),
  kind: z.enum(["title", "event", "outro"]),
  heading: z.string().max(120),
  subtitle: z.string().max(200),
  caption: z.string().max(300),
  emoji: z.string().max(8).optional(),
  time: z.string().max(10).optional(),
  color: z.string().max(20).optional(),
  mediaPath: z.string().max(300).nullable().optional(),
  mediaType: z.enum(["image", "video"]).nullable().optional(),
  durationInFrames: z.number().int().min(FPS).max(FPS * 20),
});

const videoEdit = z.object({
  id: z.string().uuid(),
  title: z.string().trim().min(1).max(100).optional(),
  aspect: z.enum(["9:16", "1:1", "16:9"]).optional(),
  music_track: z.string().max(40).nullable().optional(),
  scenes: z.array(sceneSchema).max(40).optional(),
  status: z.enum(["draft", "approved", "rejected"]).optional(),
  is_public: z.boolean().optional(),
});

export async function updateVideo(input: unknown): Promise<ActionResult> {
  const { supabase, team } = await requireTeam();
  const parsed = videoEdit.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid video edit" };
  const { id, scenes, ...rest } = parsed.data;
  if (scenes?.some((s) => s.mediaPath && !s.mediaPath.startsWith(`${team.id}/`))) return { ok: false, error: "Invalid media" };
  if (rest.is_public) {
    const { data: cur } = await supabase.from("generated_videos").select("status").eq("id", id).single();
    if ((rest.status ?? cur?.status) !== "approved") return { ok: false, error: "Approve the video before making it public." };
  }
  const patch: Record<string, unknown> = { ...rest };
  if (rest.music_track === "none") patch.music_track = null;
  if (scenes) {
    patch.scenes = scenes satisfies VideoScene[];
    patch.duration_seconds = totalFrames(scenes) / FPS;
  }
  const { error } = await supabase.from("generated_videos").update(patch).eq("id", id).eq("team_id", team.id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/dashboard/video");
  return { ok: true };
}

/** Called after the browser uploaded the rendered file straight to Storage. */
export async function registerRender(id: string, storagePath: string): Promise<ActionResult> {
  const { supabase, team } = await requireTeam();
  if (!storagePath.startsWith(`${team.id}/videos/`)) return { ok: false, error: "Invalid path" };
  const { error } = await supabase.from("generated_videos").update({ storage_path: storagePath }).eq("id", id).eq("team_id", team.id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/dashboard/video");
  return { ok: true };
}

/** Optional voice-over via the configured AI provider's TTS. */
export async function generateVoiceover(id: string): Promise<ActionResult> {
  const { supabase, team } = await requireTeam();
  if (!aiConfigured() || !process.env.OPENAI_TTS_VOICE) return { ok: false, error: "Voice-over requires configuration (OPENAI_API_KEY + OPENAI_TTS_VOICE)." };
  const { data: video } = await supabase.from("generated_videos").select("scenes").eq("id", id).eq("team_id", team.id).single();
  if (!video) return { ok: false, error: "Video not found" };
  const text = (video.scenes as VideoScene[]).map((s) => s.caption || s.heading).filter(Boolean).join(". ");
  try {
    const provider = getAIProvider();
    if (!provider.speech) return { ok: false, error: "This AI provider has no voice support." };
    const audio = await provider.speech(text);
    const path = `${team.id}/voiceovers/${id}-${Date.now()}.mp3`;
    const { error } = await supabase.storage.from("media").upload(path, audio, { contentType: "audio/mpeg" });
    if (error) return { ok: false, error: error.message };
    await supabase.from("generated_videos").update({ voiceover_path: path }).eq("id", id);
    revalidatePath("/dashboard/video");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Voice-over failed" };
  }
}
