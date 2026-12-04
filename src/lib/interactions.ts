import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ReactionKind } from "./constants";

export interface InteractionData {
  counts: Partial<Record<ReactionKind, number>>;
  mine: ReactionKind[];
  comments: { id: string; body: string; created_at: string; user_id: string; author: string }[];
}

/** Real reactions and comments only — nothing simulated. */
export async function loadInteractions(
  supabase: SupabaseClient,
  targetType: "activity" | "story" | "post" | "video",
  targetIds: string[],
  userId: string | null,
): Promise<Map<string, InteractionData>> {
  const result = new Map<string, InteractionData>();
  for (const id of targetIds) result.set(id, { counts: {}, mine: [], comments: [] });
  if (!targetIds.length) return result;
  const [{ data: reactions }, { data: comments }] = await Promise.all([
    supabase.from("reactions").select("target_id,emoji,user_id").eq("target_type", targetType).in("target_id", targetIds),
    supabase.from("comments").select("id,target_id,body,created_at,user_id,author:users(display_name)").eq("target_type", targetType).in("target_id", targetIds).order("created_at"),
  ]);
  for (const r of reactions ?? []) {
    const d = result.get(r.target_id)!;
    const k = r.emoji as ReactionKind;
    d.counts[k] = (d.counts[k] ?? 0) + 1;
    if (userId && r.user_id === userId) d.mine.push(k);
  }
  for (const c of comments ?? []) {
    const author = (c.author as unknown as { display_name: string } | null)?.display_name ?? "Someone";
    result.get(c.target_id)!.comments.push({ id: c.id, body: c.body, created_at: c.created_at, user_id: c.user_id, author });
  }
  return result;
}
