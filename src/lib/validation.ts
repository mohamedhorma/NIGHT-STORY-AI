import { z } from "zod";
import { CATEGORY_KEYS, PLATFORM_KEYS, STORY_KIND_KEYS, STYLE_KEYS } from "./constants";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : null));

export const activitySchema = z.object({
  title: z.string().trim().min(2, "Title too short").max(140, "Title too long"),
  description: optionalText(4000),
  category: z.enum(CATEGORY_KEYS as [string, ...string[]]),
  importance: z.coerce.number().int().min(1).max(4),
  author_member_id: z.string().uuid().optional().or(z.literal("").transform(() => undefined)),
  occurred_at: z
    .string()
    .optional()
    .transform((v, ctx) => {
      if (!v) return new Date().toISOString();
      const d = new Date(v);
      if (Number.isNaN(d.getTime())) {
        ctx.addIssue({ code: "custom", message: "Invalid date" });
        return z.NEVER;
      }
      return d.toISOString();
    }),
  is_public: z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean()),
});
export type ActivityInput = z.infer<typeof activitySchema>;

export const teamSchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: optionalText(1000),
  project_name: z.string().trim().max(80).optional().default(""),
  project_description: optionalText(2000),
  objectives: z
    .string()
    .optional()
    .transform((v) =>
      (v ?? "")
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 10),
    ),
  job_title: optionalText(80),
});

export const memberSchema = z.object({
  display_name: z.string().trim().min(1).max(60),
  job_title: optionalText(80),
  responsibilities: optionalText(300),
  role: z.enum(["admin", "member"]).default("member"),
});

export const storyRequestSchema = z.object({
  kind: z.enum(STORY_KIND_KEYS as [string, ...string[]]),
  style: z.enum(STYLE_KEYS as [string, ...string[]]),
});

export const postRequestSchema = z.object({
  platform: z.enum(PLATFORM_KEYS as [string, ...string[]]),
  format: z.string().min(1).max(30),
  style: z.enum(STYLE_KEYS as [string, ...string[]]),
  activity_ids: z.array(z.string().uuid()).min(1, "Select at least one event").max(40),
  template: z.string().max(40).default("Aurora"),
});

export const videoRequestSchema = z.object({
  title: z.string().trim().max(100).optional(),
  aspect: z.enum(["9:16", "1:1", "16:9"]),
  style: z.enum(STYLE_KEYS as [string, ...string[]]),
  activity_ids: z.array(z.string().uuid()).min(1, "Select at least one event").max(20),
  music_track: z.string().max(40).default("none"),
  use_ai: z.boolean().default(true),
});

export const commentSchema = z.object({
  team_id: z.string().uuid(),
  target_type: z.enum(["activity", "story", "post", "video"]),
  target_id: z.string().uuid(),
  body: z.string().trim().min(1).max(1000),
});

export const MAX_UPLOAD_BYTES = 100 * 1024 * 1024;
export const ALLOWED_MIME = /^(image\/(png|jpe?g|gif|webp)|video\/(mp4|webm|quicktime))$/;

export function validateUpload(file: { type: string; size: number }): string | null {
  if (!ALLOWED_MIME.test(file.type)) return `Unsupported file type: ${file.type || "unknown"}`;
  if (file.size > MAX_UPLOAD_BYTES) return "File too large (max 100 MB)";
  if (file.size === 0) return "Empty file";
  return null;
}
