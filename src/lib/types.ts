import type { Aspect, Category, Platform, StoryKind } from "./constants";

export type ContentStatus = "draft" | "approved" | "published" | "rejected";

export interface Team {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logo_url: string | null;
  event_name: string | null;
  started_at: string;
  is_public: boolean;
  is_demo: boolean;
  owner_id: string | null;
  created_at: string;
}

export interface TeamMember {
  id: string;
  team_id: string;
  user_id: string | null;
  display_name: string;
  role: "owner" | "admin" | "member";
  job_title: string | null;
  responsibilities: string | null;
  avatar_url: string | null;
  created_at: string;
}

export interface Project {
  id: string;
  team_id: string;
  name: string;
  description: string | null;
  objectives: string[];
  repo_url: string | null;
  demo_url: string | null;
  progress: number;
}

export interface Activity {
  id: string;
  team_id: string;
  project_id: string | null;
  author_member_id: string | null;
  created_by: string | null;
  title: string;
  description: string | null;
  category: Category;
  importance: 1 | 2 | 3 | 4;
  occurred_at: string;
  is_public: boolean;
  created_at: string;
}

export interface ActivityMedia {
  id: string;
  activity_id: string;
  team_id: string;
  storage_path: string;
  media_type: "image" | "video";
  mime_type: string | null;
  size_bytes: number | null;
  url?: string; // signed URL, filled server-side
}

export interface ActivityWithRelations extends Activity {
  author: Pick<TeamMember, "id" | "display_name"> | null;
  media: ActivityMedia[];
}

export interface AiStory {
  id: string;
  team_id: string;
  kind: StoryKind;
  style: string;
  title: string;
  content: string;
  activity_ids: string[];
  model: string | null;
  status: ContentStatus;
  is_public: boolean;
  created_at: string;
}

export interface PostVisual {
  template: string;
  headline: string;
  emoji?: string;
  from?: string;
  to?: string;
  text?: string;
  mediaPath?: string;
}

export interface GeneratedPost {
  id: string;
  team_id: string;
  story_id: string | null;
  platform: Platform;
  format: string;
  title: string;
  description: string | null;
  body: string;
  hashtags: string[];
  cta: string | null;
  visual: PostVisual;
  activity_ids: string[];
  status: ContentStatus;
  is_public: boolean;
  approved_at: string | null;
  created_at: string;
}

export interface VideoScene {
  id: string;
  kind: "title" | "event" | "outro";
  heading: string;
  subtitle: string;
  caption: string;
  emoji?: string;
  time?: string;
  color?: string;
  mediaPath?: string | null;
  mediaUrl?: string | null;
  mediaType?: "image" | "video" | null;
  durationInFrames: number;
}

export interface GeneratedVideo {
  id: string;
  team_id: string;
  title: string;
  aspect: Aspect;
  scenes: VideoScene[];
  activity_ids: string[];
  music_track: string | null;
  voiceover_path: string | null;
  storage_path: string | null;
  duration_seconds: number | null;
  status: ContentStatus;
  is_public: boolean;
  created_at: string;
}

export interface AutomationSettings {
  team_id: string;
  auto_event_story: boolean;
  auto_summary: boolean;
  summary_interval_minutes: number;
  watched_categories: Category[];
  min_importance: number;
  default_style: string;
  formats: Platform[];
  notify_new_activity: boolean;
  notify_ai_ready: boolean;
  notify_comments: boolean;
  last_summary_at: string | null;
}

export interface NotificationRow {
  id: string;
  type: string;
  title: string;
  body: string | null;
  link: string | null;
  read_at: string | null;
  created_at: string;
}

export interface Template {
  id: string;
  team_id: string | null;
  name: string;
  kind: "post" | "video";
  config: { from?: string; to?: string; text?: string; accent?: string; font?: string };
}

export type ActionResult<T = undefined> = { ok: true; data?: T; message?: string } | { ok: false; error: string };
