import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ActivityMedia, ActivityWithRelations } from "./types";

export const MEDIA_BUCKET = "media";

/** Sign private storage paths (1h). RLS on storage decides who may sign what. */
export async function signPaths(supabase: SupabaseClient, paths: string[]): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  const unique = [...new Set(paths.filter(Boolean))];
  if (!unique.length) return map;
  const { data } = await supabase.storage.from(MEDIA_BUCKET).createSignedUrls(unique, 3600);
  for (const item of data ?? []) if (item.signedUrl && item.path) map.set(item.path, item.signedUrl);
  return map;
}

/** Load activities with author + signed media URLs. */
export async function loadActivities(
  supabase: SupabaseClient,
  teamId: string,
  opts: { limit?: number; publicOnly?: boolean; ascending?: boolean } = {},
): Promise<ActivityWithRelations[]> {
  let q = supabase
    .from("activities")
    .select("*, author:team_members!activities_author_member_id_fkey(id,display_name), media:activity_media(*)")
    .eq("team_id", teamId)
    .order("occurred_at", { ascending: opts.ascending ?? false });
  if (opts.publicOnly) q = q.eq("is_public", true);
  if (opts.limit) q = q.limit(opts.limit);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as ActivityWithRelations[];
  const urls = await signPaths(supabase, rows.flatMap((r) => r.media.map((m: ActivityMedia) => m.storage_path)));
  return rows.map((r) => ({ ...r, media: r.media.map((m) => ({ ...m, url: urls.get(m.storage_path) })) }));
}
