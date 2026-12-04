"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { commentSchema } from "@/lib/validation";
import type { ActionResult } from "@/lib/types";

const reactionSchema = z.object({
  team_id: z.string().uuid(),
  target_type: z.enum(["activity", "story", "post", "video"]),
  target_id: z.string().uuid(),
  emoji: z.enum(["like", "fire", "clap", "rocket", "laugh"]),
});

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, user };
}

export async function toggleReaction(input: unknown, path?: string): Promise<ActionResult<{ active: boolean }>> {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, error: "Sign in to react." };
  const parsed = reactionSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid reaction" };
  const r = parsed.data;
  const { data: existing } = await supabase
    .from("reactions")
    .select("id")
    .match({ target_type: r.target_type, target_id: r.target_id, emoji: r.emoji, user_id: user.id })
    .maybeSingle();
  if (existing) {
    await supabase.from("reactions").delete().eq("id", existing.id);
  } else {
    const { error } = await supabase.from("reactions").insert({ ...r, user_id: user.id });
    if (error) return { ok: false, error: error.message };
  }
  if (path) revalidatePath(path);
  return { ok: true, data: { active: !existing } };
}

export async function addComment(input: unknown, path?: string): Promise<ActionResult> {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, error: "Sign in to comment." };
  const parsed = commentSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid comment" };
  const { error } = await supabase.from("comments").insert({ ...parsed.data, user_id: user.id });
  if (error) return { ok: false, error: error.message };
  if (path) revalidatePath(path);
  return { ok: true };
}

export async function deleteComment(id: string, path?: string): Promise<ActionResult> {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, error: "Sign in first." };
  const { error } = await supabase.from("comments").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  if (path) revalidatePath(path);
  return { ok: true };
}
