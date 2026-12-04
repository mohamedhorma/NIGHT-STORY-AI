import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { aiConfigured } from "./env";
import { generatePost, generateStory } from "./ai/service";
import type { Platform, StoryStyle } from "./constants";
import type { Activity, AutomationSettings } from "./types";
import { shouldAutoGenerate, summaryDue } from "./automation-rules";

async function notifyTeam(supabase: SupabaseClient, teamId: string, title: string, body: string, link: string) {
  const { data: members } = await supabase.from("team_members").select("user_id").eq("team_id", teamId).not("user_id", "is", null);
  const rows = (members ?? []).map((m) => ({ user_id: m.user_id, team_id: teamId, type: "ai_ready", title, body, link }));
  if (rows.length) await supabase.from("notifications").insert(rows);
}

/**
 * Event pipeline, run after the activity is saved (steps 3-8 of the spec):
 * analyse → story proposal → adapted post draft → saved as DRAFT awaiting human validation → notify.
 * Errors are swallowed and logged: automation must never break event logging.
 */
export async function runActivityAutomation(supabase: SupabaseClient, userId: string, activity: Activity) {
  try {
    const { data: settings } = await supabase.from("automation_settings").select("*").eq("team_id", activity.team_id).maybeSingle<AutomationSettings>();
    const ready = aiConfigured();

    if (shouldAutoGenerate(activity, settings, ready)) {
      const style = (settings!.default_style || "cinematic") as StoryStyle;
      const { story } = await generateStory(supabase, activity.team_id, userId, "event_story", style, [activity.id]);
      const platform: Platform = settings!.formats[0] ?? "instagram";
      await generatePost(supabase, activity.team_id, userId, {
        platform,
        format: "post",
        style,
        activityIds: [activity.id],
        template: "Aurora",
        storyId: story.id,
      });
      if (settings!.notify_ai_ready) {
        await notifyTeam(supabase, activity.team_id, `AI draft ready: ${activity.title}`, "A story and a post draft await your validation.", "/dashboard/content");
      }
    }

    if (ready && summaryDue(settings)) {
      await supabase.from("automation_settings").update({ last_summary_at: new Date().toISOString() }).eq("team_id", activity.team_id);
      await generateStory(supabase, activity.team_id, userId, "progress_summary", (settings!.default_style || "professional") as StoryStyle);
      if (settings!.notify_ai_ready) await notifyTeam(supabase, activity.team_id, "New progress summary", "The periodic AI summary is ready.", "/dashboard/storyteller");
    }
  } catch (e) {
    console.error("[automation] failed:", e instanceof Error ? e.message : e);
  }
}
