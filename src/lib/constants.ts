export const CATEGORIES = {
  idea: { label: "New idea", emoji: "💡", color: "#facc15" },
  task_done: { label: "Task done", emoji: "✅", color: "#22c55e" },
  feature: { label: "Feature built", emoji: "🚀", color: "#06b6d4" },
  bug_found: { label: "Bug found", emoji: "🐛", color: "#f43f5e" },
  bug_fixed: { label: "Bug fixed", emoji: "🛠️", color: "#10b981" },
  difficulty: { label: "Difficulty", emoji: "🧗", color: "#f97316" },
  tech_decision: { label: "Tech decision", emoji: "🧠", color: "#8b5cf6" },
  design_change: { label: "Design change", emoji: "🎨", color: "#ec4899" },
  victory: { label: "Victory", emoji: "🏆", color: "#eab308" },
  fun_moment: { label: "Fun moment", emoji: "😂", color: "#a3e635" },
  milestone: { label: "Milestone", emoji: "📍", color: "#60a5fa" },
} as const;

export type Category = keyof typeof CATEGORIES;
export const CATEGORY_KEYS = Object.keys(CATEGORIES) as Category[];

export const IMPORTANCE = {
  1: "Low",
  2: "Normal",
  3: "High",
  4: "Critical",
} as const;

export const STYLES = {
  professional: "Professional",
  cinematic: "Cinematic",
  humorous: "Humorous",
  inspiring: "Inspiring",
  tech: "Technological",
  documentary: "Documentary",
} as const;
export type StoryStyle = keyof typeof STYLES;
export const STYLE_KEYS = Object.keys(STYLES) as StoryStyle[];

export const STORY_KINDS = {
  progress_summary: { label: "Progress summary", hint: "Where the team stands right now." },
  chronicle: { label: "Chronological story", hint: "The night, hour by hour." },
  anecdotes: { label: "Fun anecdotes", hint: "Only from recorded fun moments." },
  problem_solving: { label: "Problem-solving stories", hint: "Bugs and difficulties, and how they were solved." },
  features: { label: "Features showcase", hint: "What was built." },
  highlights: { label: "Key moments recap", hint: "The most important events." },
  full_narrative: { label: "Full adventure narrative", hint: "The complete story of the night." },
  event_story: { label: "Single event story", hint: "Auto-generated for one event." },
} as const;
export type StoryKind = keyof typeof STORY_KINDS;
export const STORY_KIND_KEYS = (Object.keys(STORY_KINDS) as StoryKind[]).filter((k) => k !== "event_story");

export const PLATFORMS = {
  instagram: { label: "Instagram", formats: ["post", "story", "reel"] },
  tiktok: { label: "TikTok", formats: ["script"] },
  linkedin: { label: "LinkedIn", formats: ["post", "progress", "achievements"] },
  x: { label: "X", formats: ["post", "thread"] },
} as const;
export type Platform = keyof typeof PLATFORMS;
export const PLATFORM_KEYS = Object.keys(PLATFORMS) as Platform[];

export const ASPECTS = {
  "9:16": { label: "Vertical 9:16 — Reels / TikTok", width: 1080, height: 1920 },
  "1:1": { label: "Square 1:1 — Posts", width: 1080, height: 1080 },
  "16:9": { label: "Horizontal 16:9 — Presentations", width: 1920, height: 1080 },
} as const;
export type Aspect = keyof typeof ASPECTS;

/** Royalty-free tracks shipped in /public/music (generated procedurally, CC0). */
export const MUSIC_TRACKS = [
  { id: "none", label: "No music" },
  { id: "night-drive", label: "Night drive (synth pulse)" },
  { id: "deep-focus", label: "Deep focus (ambient pad)" },
] as const;

export const REACTIONS = {
  like: "❤️",
  fire: "🔥",
  clap: "👏",
  rocket: "🚀",
  laugh: "😂",
} as const;
export type ReactionKind = keyof typeof REACTIONS;
