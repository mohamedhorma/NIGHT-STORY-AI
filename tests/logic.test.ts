import { describe, expect, it } from "vitest";
import { computeStats, groupByDay } from "@/lib/stats";
import { shouldAutoGenerate, summaryDue } from "@/lib/automation-rules";
import { activitySchema, validateUpload } from "@/lib/validation";
import { buildScenes, fallbackScript, toWebVTT, totalFrames, FPS } from "@/lib/video";
import { slugify } from "@/lib/utils";

const acts = [
  { category: "bug_found" as const, occurred_at: "2026-12-03T22:10:00Z", author_member_id: "m1", importance: 4 },
  { category: "bug_fixed" as const, occurred_at: "2026-12-03T23:40:00Z", author_member_id: "m1", importance: 3 },
  { category: "bug_found" as const, occurred_at: "2026-12-03T23:50:00Z", author_member_id: "m2", importance: 2 },
  { category: "feature" as const, occurred_at: "2026-12-04T01:00:00Z", author_member_id: "m2", importance: 3 },
];

describe("stats", () => {
  const s = computeStats(acts, [{ id: "m1", display_name: "A" }, { id: "m2", display_name: "B" }, { id: "m3", display_name: "C" }], "2026-12-03T20:00:00Z", Date.parse("2026-12-04T02:00:00Z"));
  it("counts real events only", () => {
    expect(s.events).toBe(4);
    expect(s.bugsFound).toBe(2);
    expect(s.bugsFixed).toBe(1);
    expect(s.openBugs).toBe(1);
    expect(s.featuresBuilt).toBe(1);
  });
  it("computes elapsed time", () => expect(s.elapsedMs).toBe(6 * 3600_000));
  it("includes members with zero activity", () => expect(s.byMember.find((m) => m.memberId === "m3")?.count).toBe(0));
  it("groups by hour", () => expect(s.byHour.reduce((n, h) => n + h.count, 0)).toBe(4));
  it("groups timeline by day", () => expect(groupByDay(acts).length).toBeGreaterThanOrEqual(1));
});

describe("automation rules", () => {
  const settings = { auto_event_story: true, watched_categories: ["bug_fixed" as const], min_importance: 3 };
  it("triggers on watched important events", () => expect(shouldAutoGenerate({ category: "bug_fixed", importance: 3 }, settings, true)).toBe(true));
  it("ignores unwatched categories", () => expect(shouldAutoGenerate({ category: "idea", importance: 4 }, settings, true)).toBe(false));
  it("ignores low importance", () => expect(shouldAutoGenerate({ category: "bug_fixed", importance: 2 }, settings, true)).toBe(false));
  it("never triggers without AI configured", () => expect(shouldAutoGenerate({ category: "bug_fixed", importance: 4 }, settings, false)).toBe(false));
  it("summary due after interval", () => {
    const now = Date.parse("2026-12-03T22:00:00Z");
    expect(summaryDue({ auto_summary: true, summary_interval_minutes: 60, last_summary_at: "2026-12-03T20:30:00Z" }, now)).toBe(true);
    expect(summaryDue({ auto_summary: true, summary_interval_minutes: 120, last_summary_at: "2026-12-03T20:30:00Z" }, now)).toBe(false);
    expect(summaryDue({ auto_summary: false, summary_interval_minutes: 60, last_summary_at: null }, now)).toBe(false);
  });
});

describe("validation", () => {
  it("accepts a valid event", () => {
    const r = activitySchema.safeParse({ title: "Bug fixed", category: "bug_fixed", importance: "3", is_public: true });
    expect(r.success).toBe(true);
  });
  it("rejects unknown categories", () => {
    expect(activitySchema.safeParse({ title: "x y", category: "hack", importance: 2 }).success).toBe(false);
  });
  it("validates uploads", () => {
    expect(validateUpload({ type: "image/png", size: 1000 })).toBeNull();
    expect(validateUpload({ type: "application/x-msdownload", size: 1000 })).toMatch(/Unsupported/);
    expect(validateUpload({ type: "video/mp4", size: 200 * 1024 * 1024 })).toMatch(/too large/);
  });
  it("slugifies accents", () => expect(slugify("Équipe Nuit d'Été!")).toBe("equipe-nuit-d-ete"));
});

describe("video scenes", () => {
  const events = [
    { id: "b", title: "Fixed", description: "Done", category: "bug_fixed" as const, occurred_at: "2026-12-03T23:00:00Z", mediaPath: "t/a.png", mediaType: "image" as const },
    { id: "a", title: "Idea", description: null, category: "idea" as const, occurred_at: "2026-12-03T21:00:00Z" },
  ];
  it("builds intro + ordered events + outro from real events only", () => {
    const script = fallbackScript("Owls", events);
    script.scenes.push({ event_id: "ghost", heading: "Invented", caption: "" });
    const scenes = buildScenes(script, events);
    expect(scenes.map((s) => s.id)).toEqual(["intro", "a", "b", "outro"]);
    expect(scenes[2]!.mediaPath).toBe("t/a.png");
    expect(scenes[1]!.time).toMatch(/^\d{2}:\d{2}$/);
  });
  it("produces WebVTT subtitles", () => {
    const scenes = buildScenes(fallbackScript("Owls", events), events);
    const vtt = toWebVTT(scenes);
    expect(vtt.startsWith("WEBVTT")).toBe(true);
    expect(vtt).toContain("-->");
    expect(totalFrames(scenes)).toBe(3 * FPS + 2 * 4 * FPS + 3 * FPS);
  });
});
