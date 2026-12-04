import "server-only";
import { supabaseConfigured } from "./env";
import { createClient } from "./supabase/server";
import { signPaths } from "./media";
import type { Category } from "./constants";

export interface PublicStats {
  teams: number;
  activities: number;
  posts: number;
  videos: number;
  bugs_fixed: number;
}

/** Real aggregated stats (demo data excluded). Null when Supabase is not configured. */
export async function getPublicStats(): Promise<PublicStats | null> {
  if (!supabaseConfigured()) return null;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("public_stats");
    if (error) return null;
    return data as PublicStats;
  } catch {
    return null;
  }
}

export async function getSessionUser() {
  if (!supabaseConfigured()) return null;
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return user;
  } catch {
    return null;
  }
}

/** A photo shown on the landing page. Always backed by an `activity_media` row and its activity. */
export interface GalleryPhoto {
  id: string;
  url: string;
  activityId: string;
  activityTitle: string;
  category: Category;
  occurredAt: string;
  teamName: string;
  href: string;
}

interface GalleryRow {
  id: string;
  storage_path: string;
  activity: { id: string; title: string; category: Category; occurred_at: string; team: { slug: string; name: string; is_demo: boolean } | null } | null;
}

/**
 * Latest images attached to public events of public teams (demo teams excluded).
 * RLS decides what an anonymous visitor may read; URLs are signed for one hour.
 * Returns [] when nothing has been uploaded yet or when Supabase is not configured.
 */
export async function getPublicGallery(limit = 12): Promise<GalleryPhoto[]> {
  if (!supabaseConfigured()) return [];
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("activity_media")
      .select("id,storage_path,activity:activities!inner(id,title,category,occurred_at,is_public,team:teams!inner(slug,name,is_public,is_demo))")
      .eq("media_type", "image")
      .eq("activity.is_public", true)
      .eq("activity.team.is_public", true)
      .order("created_at", { ascending: false })
      .limit(limit * 2);
    if (error) return [];
    const rows = ((data ?? []) as unknown as GalleryRow[]).filter((r) => r.activity?.team && !r.activity.team.is_demo).slice(0, limit);
    const urls = await signPaths(supabase, rows.map((r) => r.storage_path));
    return rows.flatMap((r) => {
      const url = urls.get(r.storage_path);
      const a = r.activity!;
      return url
        ? [{ id: r.id, url, activityId: a.id, activityTitle: a.title, category: a.category, occurredAt: a.occurred_at, teamName: a.team!.name, href: `/teams/${a.team!.slug}/events/${a.id}` }]
        : [];
    });
  } catch {
    return [];
  }
}
