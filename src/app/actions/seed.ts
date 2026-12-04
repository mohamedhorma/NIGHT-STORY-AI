"use server";
import { revalidatePath } from "next/cache";
import { requireTeam } from "@/lib/context";
import { CATEGORIES, type Category } from "@/lib/constants";
import content from "@/lib/seed/night-content.json";
import type { ActionResult } from "@/lib/types";

/**
 * Development-only importer for the FICTIONAL night content of
 * "PHANTOM — Humanity Museum 2046" (stories, posts, videos, comments,
 * reactions, notifications). It runs with the signed-in user's own session,
 * so the usual row-level rules apply: only a team admin can use it, comments
 * and reactions are written under that user's name.
 *
 * Every row links to events inserted by `scripts/seed-night.mjs`; nothing is
 * written if one of those events is missing.
 */
const HASH_PREFIX = "seed-night-";
const NOTE = "(seed)";

async function guard() {
  const ctx = await requireTeam();
  if (process.env.NODE_ENV === "production") return { ctx, error: "Demo data can only be imported in development." };
  if (!["owner", "admin"].includes(ctx.membership.role)) return { ctx, error: "Only a team admin can import demo data." };
  return { ctx, error: null };
}

export async function seedNightContent(): Promise<ActionResult<Record<string, number>>> {
  const { ctx, error: denied } = await guard();
  if (denied) return { ok: false, error: denied };
  const { supabase, team, project, user } = ctx;
  const fail = (step: string, message: string) => ({ ok: false as const, error: `${step}: ${message}` });

  const { data: acts, error: ae } = await supabase.from("activities").select("id,title,description,category,occurred_at").eq("team_id", team.id);
  if (ae) return fail("read events", ae.message);
  const act = new Map((acts ?? []).map((a) => [a.title as string, a as { id: string; title: string; description: string | null; category: Category; occurred_at: string }]));
  const wanted = new Set([...content.stories, ...content.posts, ...content.videos].flatMap((x) => x.events).concat(content.comments.filter((c) => c.kind === "activity").map((c) => c.target), content.reactions.filter((r) => r.kind === "activity").map((r) => r.target)));
  const missing = [...wanted].filter((t) => !act.has(t));
  if (missing.length) return fail("events", `run "node scripts/seed-night.mjs" first — missing: ${missing.slice(0, 3).join(" · ")}${missing.length > 3 ? "…" : ""}`);
  const ids = (titles: string[]) => titles.map((t) => act.get(t)!.id);
  const done: Record<string, number> = {};

  // Project sheet
  if (project) {
    const { error } = await supabase.from("projects").update(content.project).eq("id", project.id);
    if (error) return fail("project", error.message);
    done.project = 1;
  }

  // First photo attached to the team-photo event, if one was uploaded: used by the Instagram post and the videos.
  const photoEventId = act.get(content.photoEvent)?.id;
  const { data: photo } = photoEventId
    ? await supabase.from("activity_media").select("storage_path").eq("activity_id", photoEventId).eq("media_type", "image").order("created_at").limit(1).maybeSingle()
    : { data: null };
  const photoPath = (photo?.storage_path as string | undefined) ?? null;

  // Stories
  {
    const rows = content.stories.map((s) => ({ team_id: team.id, kind: s.kind, style: s.style, title: s.title, content: s.content, activity_ids: ids(s.events), input_hash: HASH_PREFIX + s.key, model: null, status: s.status, is_public: s.is_public, created_by: user.id, created_at: s.created_at }));
    const { error } = await supabase.from("ai_stories").upsert(rows, { onConflict: "team_id,input_hash", ignoreDuplicates: true });
    if (error) return fail("stories", error.message);
  }
  const { data: storyRows, error: se } = await supabase.from("ai_stories").select("id,input_hash").eq("team_id", team.id).like("input_hash", `${HASH_PREFIX}%`);
  if (se) return fail("stories", se.message);
  const story = new Map((storyRows ?? []).map((s) => [(s.input_hash as string).slice(HASH_PREFIX.length), s.id as string]));
  done.stories = story.size;

  // Posts
  {
    const colors = content.templateColors as Record<string, { from: string; to: string; text: string }>;
    const rows = content.posts.map((p) => ({
      team_id: team.id, story_id: p.storyKey ? story.get(p.storyKey) ?? null : null, platform: p.platform, format: p.format, title: p.title, description: p.description, body: p.body, hashtags: p.hashtags, cta: p.cta || null,
      visual: { template: p.template, headline: p.headline, emoji: "", ...colors[p.template], ...(p.key === "ig-photo" && photoPath ? { mediaPath: photoPath } : {}) },
      activity_ids: ids(p.events), input_hash: HASH_PREFIX + p.key, status: p.status, is_public: p.is_public,
      approved_by: p.status === "draft" ? null : user.id, approved_at: p.status === "draft" ? null : p.created_at, created_by: user.id, created_at: p.created_at,
    }));
    const { error } = await supabase.from("generated_posts").upsert(rows, { onConflict: "team_id,input_hash", ignoreDuplicates: true });
    if (error) return fail("posts", error.message);
  }
  const { data: postRows, error: pe } = await supabase.from("generated_posts").select("id,input_hash").eq("team_id", team.id).like("input_hash", `${HASH_PREFIX}%`);
  if (pe) return fail("posts", pe.message);
  const post = new Map((postRows ?? []).map((p) => [(p.input_hash as string).slice(HASH_PREFIX.length), p.id as string]));
  done.posts = post.size;

  // Videos: scripts only (same scene shape as buildScenes). No file is rendered, so they stay private drafts.
  {
    const { data: haveV } = await supabase.from("generated_videos").select("title").eq("team_id", team.id);
    const have = new Set((haveV ?? []).map((v) => v.title as string));
    const rows = content.videos.filter((v) => !have.has(v.title)).map((v) => {
      const scenes = [
        { id: "intro", kind: "title", heading: team.name, subtitle: content.project.name, caption: "", durationInFrames: 90 },
        ...v.events.map((t) => {
          const a = act.get(t)!;
          const withPhoto = t === content.photoEvent && photoPath;
          return { id: a.id, kind: "event", heading: a.title, subtitle: CATEGORIES[a.category].label, caption: (a.description ?? "").slice(0, 140), emoji: "", color: CATEGORIES[a.category].color, time: a.occurred_at.slice(11, 16), mediaPath: withPhoto ? photoPath : null, mediaType: withPhoto ? "image" : null, durationInFrames: 120 };
        }),
        { id: "outro", kind: "outro", heading: "Rendez-vous en 2046", subtitle: "Made with NIGHT STORY AI", caption: "", durationInFrames: 90 },
      ];
      return { team_id: team.id, title: v.title, aspect: v.aspect, scenes, activity_ids: ids(v.events), music_track: "night-drive", duration_seconds: scenes.reduce((n, s) => n + s.durationInFrames, 0) / 30, status: "draft", is_public: false, created_by: user.id, created_at: v.created_at };
    });
    if (rows.length) {
      const { error } = await supabase.from("generated_videos").insert(rows);
      if (error) return fail("videos", error.message);
    }
    done.videos = rows.length;
  }

  // Comments and reactions, under the signed-in user's name
  const target = (kind: string, key: string) => (kind === "activity" ? act.get(key)?.id : kind === "story" ? story.get(key) : post.get(key));
  {
    const { data: haveC } = await supabase.from("comments").select("body").eq("team_id", team.id).eq("user_id", user.id);
    const have = new Set((haveC ?? []).map((c) => c.body as string));
    const rows = content.comments.filter((c) => !have.has(c.body) && target(c.kind, c.target)).map((c) => ({ team_id: team.id, target_type: c.kind, target_id: target(c.kind, c.target)!, user_id: user.id, body: c.body, created_at: c.created_at }));
    if (rows.length) {
      const { error } = await supabase.from("comments").insert(rows);
      if (error) return fail("comments", error.message);
    }
    done.comments = rows.length;
    const rRows = content.reactions.filter((r) => target(r.kind, r.target)).map((r) => ({ team_id: team.id, target_type: r.kind, target_id: target(r.kind, r.target)!, user_id: user.id, emoji: r.emoji }));
    const { error } = await supabase.from("reactions").upsert(rRows, { onConflict: "target_type,target_id,user_id,emoji", ignoreDuplicates: true });
    if (error) return fail("reactions", error.message);
    done.reactions = rRows.length;
  }

  // "Story ready" notifications for every member who has an account
  {
    const { data: accounts } = await supabase.from("team_members").select("user_id").eq("team_id", team.id).not("user_id", "is", null);
    const { data: haveN } = await supabase.from("notifications").select("title").eq("team_id", team.id).eq("user_id", user.id).eq("type", "ai_ready");
    const have = new Set((haveN ?? []).map((n) => n.title as string));
    const rows = (accounts ?? []).flatMap((m) => content.stories.map((s) => ({ user_id: m.user_id as string, team_id: team.id, type: "ai_ready", title: `Story draft ready: ${s.title}`, body: `Review it before publishing ${NOTE}`, link: "/dashboard/storyteller", created_at: s.created_at }))).filter((n) => !have.has(n.title));
    if (rows.length) {
      const { error } = await supabase.from("notifications").insert(rows);
      if (error) return fail("notifications", error.message);
    }
    done.notifications = rows.length;
  }

  revalidatePath("/", "layout");
  return { ok: true, data: done, message: `Imported: ${done.stories} stories, ${done.posts} posts, ${done.videos} new videos, ${done.comments} new comments, ${done.reactions} reactions.` };
}

/** Remove what seedNightContent() created. Events, photos and the project sheet are left alone. */
export async function removeNightContent(): Promise<ActionResult> {
  const { ctx, error: denied } = await guard();
  if (denied) return { ok: false, error: denied };
  const { supabase, team, user } = ctx;
  const errors: string[] = [];
  const run = async (label: string, q: PromiseLike<{ error: { message: string } | null }>) => {
    const { error } = await q;
    if (error) errors.push(`${label}: ${error.message}`);
  };
  await run("comments", supabase.from("comments").delete().eq("team_id", team.id).eq("user_id", user.id).in("body", content.comments.map((c) => c.body)));
  const { data: st } = await supabase.from("ai_stories").select("id").eq("team_id", team.id).like("input_hash", `${HASH_PREFIX}%`);
  const { data: po } = await supabase.from("generated_posts").select("id").eq("team_id", team.id).like("input_hash", `${HASH_PREFIX}%`);
  const { data: ac } = await supabase.from("activities").select("id").eq("team_id", team.id).in("title", content.reactions.filter((r) => r.kind === "activity").map((r) => r.target));
  const targets = [...(st ?? []), ...(po ?? []), ...(ac ?? [])].map((r) => r.id as string);
  if (targets.length) await run("reactions", supabase.from("reactions").delete().eq("team_id", team.id).eq("user_id", user.id).in("target_id", targets));
  await run("posts", supabase.from("generated_posts").delete().eq("team_id", team.id).like("input_hash", `${HASH_PREFIX}%`));
  await run("stories", supabase.from("ai_stories").delete().eq("team_id", team.id).like("input_hash", `${HASH_PREFIX}%`));
  await run("videos", supabase.from("generated_videos").delete().eq("team_id", team.id).in("title", content.videos.map((v) => v.title)));
  revalidatePath("/", "layout");
  return errors.length ? { ok: false, error: errors.join(" · ") } : { ok: true, message: "Demo content removed." };
}
