import type { Category } from "./constants";
import type { Activity, AutomationSettings } from "./types";

/** Should this event trigger an automatic AI story + post draft? */
export function shouldAutoGenerate(
  activity: Pick<Activity, "category" | "importance">,
  settings: Pick<AutomationSettings, "auto_event_story" | "watched_categories" | "min_importance"> | null,
  aiReady: boolean,
): boolean {
  if (!aiReady || !settings?.auto_event_story) return false;
  return settings.watched_categories.includes(activity.category as Category) && activity.importance >= settings.min_importance;
}

/** Is a periodic progress summary due? */
export function summaryDue(
  settings: Pick<AutomationSettings, "auto_summary" | "summary_interval_minutes" | "last_summary_at"> | null,
  now = Date.now(),
): boolean {
  if (!settings?.auto_summary) return false;
  if (!settings.last_summary_at) return true;
  return now - new Date(settings.last_summary_at).getTime() >= settings.summary_interval_minutes * 60_000;
}
