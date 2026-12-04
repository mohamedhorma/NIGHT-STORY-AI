"use server";
import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireTeam } from "@/lib/context";
import { activitySchema } from "@/lib/validation";
import { runActivityAutomation } from "@/lib/automation";
import type { Activity, ActionResult } from "@/lib/types";

const mediaRef = z.object({
  path: z.string().min(3).max(300),
  type: z.enum(["image", "video"]),
  mime: z.string().max(80),
  size: z.number().int().nonnegative(),
});

/**
 * Event pipeline step 1-2: save the event (+ media already uploaded by the browser
 * straight to Supabase Storage) and refresh the timeline. Steps 3-8 run in `after()`.
 */
export async function createActivity(input: Record<string, unknown>, media: unknown[] = []): Promise<ActionResult<{ id: string }>> {
  const { supabase, team, project, membership, user } = await requireTeam();
  const parsed = activitySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid event" };
  const mediaParsed = z.array(mediaRef).max(10).safeParse(media);
  if (!mediaParsed.success) return { ok: false, error: "Invalid media" };
  if (mediaParsed.data.some((m) => !m.path.startsWith(`${team.id}/`))) return { ok: false, error: "Media must belong to your team." };

  const d = parsed.data;
  const { data: activity, error } = await supabase
    .from("activities")
    .insert({
      team_id: team.id,
      project_id: project?.id ?? null,
      author_member_id: d.author_member_id ?? membership.id,
      created_by: user.id,
      title: d.title,
      description: d.description,
      category: d.category,
      importance: d.importance,
      occurred_at: d.occurred_at,
      is_public: d.is_public,
    })
    .select("*")
    .single<Activity>();
  if (error || !activity) return { ok: false, error: error?.message ?? "Could not save the event" };

  if (mediaParsed.data.length) {
    const { error: mErr } = await supabase.from("activity_media").insert(
      mediaParsed.data.map((m) => ({
        activity_id: activity.id,
        team_id: team.id,
        storage_path: m.path,
        media_type: m.type,
        mime_type: m.mime,
        size_bytes: m.size,
      })),
    );
    if (mErr) return { ok: false, error: `Event saved, but media failed: ${mErr.message}` };
  }

  after(() => runActivityAutomation(supabase, user.id, activity));

  revalidatePath("/dashboard", "layout");
  return { ok: true, data: { id: activity.id }, message: "Event recorded." };
}

export async function deleteActivity(id: string): Promise<ActionResult> {
  const { supabase, team } = await requireTeam();
  const { data: media } = await supabase.from("activity_media").select("storage_path").eq("activity_id", id).eq("team_id", team.id);
  const { error, count } = await supabase.from("activities").delete({ count: "exact" }).eq("id", id).eq("team_id", team.id);
  if (error) return { ok: false, error: error.message };
  if (!count) return { ok: false, error: "Only the author or an admin can delete this event." };
  if (media?.length) await supabase.storage.from("media").remove(media.map((m) => m.storage_path));
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

export async function toggleActivityVisibility(id: string, isPublic: boolean): Promise<ActionResult> {
  const { supabase, team } = await requireTeam();
  const { error } = await supabase.from("activities").update({ is_public: isPublic }).eq("id", id).eq("team_id", team.id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

/** Attach media (already uploaded by the browser to Storage) to an existing event of the caller's team. */
export async function addActivityMedia(activityId: string, media: unknown[]): Promise<ActionResult<{ added: number }>> {
  const { supabase, team } = await requireTeam();
  if (!z.string().uuid().safeParse(activityId).success) return { ok: false, error: "Unknown event" };
  const parsed = z.array(mediaRef).min(1).max(10).safeParse(media);
  if (!parsed.success) return { ok: false, error: "Invalid media" };
  if (parsed.data.some((m) => !m.path.startsWith(`${team.id}/`))) return { ok: false, error: "Media must belong to your team." };

  const { data: activity } = await supabase.from("activities").select("id").eq("id", activityId).eq("team_id", team.id).maybeSingle();
  if (!activity) return { ok: false, error: "This event is not in your team." };

  const { error } = await supabase.from("activity_media").insert(
    parsed.data.map((m) => ({ activity_id: activityId, team_id: team.id, storage_path: m.path, media_type: m.type, mime_type: m.mime, size_bytes: m.size })),
  );
  if (error) return { ok: false, error: error.message };
  revalidatePath("/dashboard", "layout");
  revalidatePath("/");
  return { ok: true, data: { added: parsed.data.length }, message: "Media added." };
}
