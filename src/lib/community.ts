import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { TEAM_PUBLIC_COLUMNS } from "./context";
import { signPaths } from "./media";
import type { ActivityWithRelations, GeneratedPost, Team } from "./types";

export interface TeamCard extends Team {
  activityCount: number;
  memberCount: number;
  lastActivityAt: string | null;
}

/** Public teams with real counts. RLS guarantees only public data is returned. */
export async function loadPublicTeams(supabase: SupabaseClient, limit = 50): Promise<TeamCard[]> {
  const { data: teams } = await supabase.from("teams").select(TEAM_PUBLIC_COLUMNS).eq("is_public", true).order("created_at", { ascending: false }).limit(limit);
  const list = (teams ?? []) as unknown as Team[];
  if (!list.length) return [];
  const ids = list.map((t) => t.id);
  const [{ data: acts }, { data: members }] = await Promise.all([
    supabase.from("activities").select("team_id,occurred_at").in("team_id", ids).eq("is_public", true),
    supabase.from("team_members").select("team_id").in("team_id", ids),
  ]);
  return list
    .map((t) => {
      const a = (acts ?? []).filter((x) => x.team_id === t.id);
      return {
        ...t,
        activityCount: a.length,
        memberCount: (members ?? []).filter((m) => m.team_id === t.id).length,
        lastActivityAt: a.map((x) => x.occurred_at).sort().at(-1) ?? null,
      };
    })
    .sort((a, b) => (b.lastActivityAt ?? "").localeCompare(a.lastActivityAt ?? ""));
}

export async function loadPublicPosts(supabase: SupabaseClient, limit = 20, teamId?: string) {
  let q = supabase
    .from("generated_posts")
    .select("*, team:teams(name,slug,is_demo)")
    .eq("is_public", true)
    .in("status", ["approved", "published"])
    .order("created_at", { ascending: false })
    .limit(limit);
  if (teamId) q = q.eq("team_id", teamId);
  const { data } = await q;
  return (data ?? []) as (GeneratedPost & { team: { name: string; slug: string; is_demo: boolean } })[];
}

export type KeyMoment = ActivityWithRelations & { team: { name: string; slug: string; is_demo: boolean } };

/**
 * The night's key moments: public events marked "Critical" (importance 4) in public teams,
 * newest first, with their author and every attached media file (signed URLs).
 */
export async function loadKeyMoments(supabase: SupabaseClient, limit = 12): Promise<KeyMoment[]> {
  const { data, error } = await supabase
    .from("activities")
    .select("*, author:team_members!activities_author_member_id_fkey(id,display_name), media:activity_media(*), team:teams!inner(name,slug,is_public,is_demo)")
    .eq("is_public", true)
    .eq("team.is_public", true)
    .gte("importance", 4)
    .order("occurred_at", { ascending: false })
    .limit(limit);
  if (error) return [];
  const rows = (data ?? []) as unknown as KeyMoment[];
  const urls = await signPaths(supabase, rows.flatMap((r) => r.media.map((m) => m.storage_path)));
  return rows.map((r) => ({ ...r, media: r.media.map((m) => ({ ...m, url: urls.get(m.storage_path) })) }));
}
