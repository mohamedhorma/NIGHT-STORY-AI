"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getContext, requireTeam } from "@/lib/context";
import { CATEGORY_KEYS, PLATFORM_KEYS, STYLE_KEYS } from "@/lib/constants";
import type { ActionResult } from "@/lib/types";

const automationSchema = z.object({
  auto_event_story: z.boolean(),
  auto_summary: z.boolean(),
  summary_interval_minutes: z.number().int().min(30).max(1440),
  watched_categories: z.array(z.enum(CATEGORY_KEYS as [string, ...string[]])),
  min_importance: z.number().int().min(1).max(4),
  default_style: z.enum(STYLE_KEYS as [string, ...string[]]),
  formats: z.array(z.enum(PLATFORM_KEYS as [string, ...string[]])).min(1, "Pick at least one format"),
  notify_new_activity: z.boolean(),
  notify_ai_ready: z.boolean(),
  notify_comments: z.boolean(),
});

export async function updateAutomation(input: unknown): Promise<ActionResult> {
  const { supabase, team } = await requireTeam();
  const parsed = automationSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid settings" };
  const { error } = await supabase
    .from("automation_settings")
    .update({ ...parsed.data, updated_at: new Date().toISOString() })
    .eq("team_id", team.id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/dashboard/settings");
  return { ok: true, message: "Automation settings saved." };
}

export async function markNotificationsRead(): Promise<ActionResult> {
  const { supabase, user } = await getContext();
  await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", user.id).is("read_at", null);
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

export async function updateProfile(input: unknown): Promise<ActionResult> {
  const { supabase, user } = await getContext();
  const parsed = z.object({ display_name: z.string().trim().min(2).max(60) }).safeParse(input);
  if (!parsed.success) return { ok: false, error: "Name must be 2–60 characters." };
  const { error } = await supabase.from("users").update(parsed.data).eq("id", user.id);
  if (error) return { ok: false, error: error.message };
  await supabase.from("team_members").update(parsed.data).eq("user_id", user.id);
  revalidatePath("/dashboard", "layout");
  return { ok: true, message: "Profile updated." };
}
