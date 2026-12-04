"use client";
import { CategoryIcon } from "@/components/category-icon";
import { useMemo, useState, useTransition } from "react";
import { Megaphone, Check, Copy, Download, Globe2, Loader2, Pencil, Send, Sparkles, Trash2, X, Palette } from "lucide-react";
import { deleteContent, generatePostAction, updatePost } from "@/app/actions/ai";
import { CATEGORIES, PLATFORMS, PLATFORM_KEYS, STYLES, STYLE_KEYS, type Category, type Platform, type StoryStyle } from "@/lib/constants";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, EmptyState, Input, Label, Select, Textarea } from "@/components/ui";
import { StatusBadge } from "@/components/dashboard/bits";
import { useToast } from "@/components/toaster";
import { PostVisualPreview } from "./post-visual";
import { renderVisual, visualSize } from "@/lib/canvas-visual";
import { cn, formatClock, timeAgo } from "@/lib/utils";
import type { ContentStatus, GeneratedPost, PostVisual, Template } from "@/lib/types";

interface EventOption {
  id: string;
  title: string;
  category: Category;
  occurred_at: string;
  imageUrl?: string | null;
}

interface Props {
  posts: GeneratedPost[];
  events: EventOption[];
  templates: Template[];
  teamName: string;
  aiReady: boolean;
  preselectedEvent?: string;
}

const FILTERS: (ContentStatus | "all")[] = ["all", "draft", "approved", "published", "rejected"];

export function ContentStudio({ posts, events, templates, teamName, aiReady, preselectedEvent }: Props) {
  const [platform, setPlatform] = useState<Platform>("instagram");
  const [format, setFormat] = useState<string>("post");
  const [style, setStyle] = useState<StoryStyle>("cinematic");
  const [template, setTemplate] = useState(templates.find((t) => t.kind === "post")?.name ?? "Aurora");
  const [picked, setPicked] = useState<string[]>(preselectedEvent ? [preselectedEvent] : []);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");
  const [pending, start] = useTransition();
  const toast = useToast();
  const eventImages = useMemo(() => new Map(events.map((e) => [e.id, e.imageUrl])), [events]);

  function generate() {
    start(async () => {
      const r = await generatePostAction({ platform, format, style, activity_ids: picked, template });
      if (!r.ok) return toast.error(r.error);
      toast.success(r.message ?? "Draft generated. Review, edit, then approve.");
    });
  }

  const shown = posts.filter((p) => filter === "all" || p.status === filter);

  return (
    <div className="grid gap-6 xl:grid-cols-[400px_1fr]">
      <Card className="h-fit xl:sticky xl:top-20">
        <CardHeader>
          <CardTitle>Generate a publication</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Platform</Label>
            <div className="grid grid-cols-4 gap-1.5">
              {PLATFORM_KEYS.map((p) => (
                <button
                  key={p}
                  onClick={() => {
                    setPlatform(p);
                    setFormat(PLATFORMS[p].formats[0]);
                  }}
                  aria-pressed={platform === p}
                  className={cn("rounded-xl border px-2 py-2 text-xs font-medium", platform === p ? "border-violet-400/50 bg-violet-500/15 text-white" : "border-white/10 text-slate-400")}
                >
                  {PLATFORMS[p].label}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="format">Format</Label>
              <Select id="format" value={format} onChange={(e) => setFormat(e.target.value)}>
                {PLATFORMS[platform].formats.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="style">Style</Label>
              <Select id="style" value={style} onChange={(e) => setStyle(e.target.value as StoryStyle)}>
                {STYLE_KEYS.map((s) => (
                  <option key={s} value={s}>
                    {STYLES[s]}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <div>
            <Label htmlFor="template">Visual template</Label>
            <Select id="template" value={template} onChange={(e) => setTemplate(e.target.value)}>
              {templates
                .filter((t) => t.kind === "post")
                .map((t) => (
                  <option key={t.id} value={t.name}>
                    {t.name}
                  </option>
                ))}
            </Select>
          </div>
          <div>
            <Label>Events to tell ({picked.length} selected)</Label>
            <div className="max-h-64 space-y-1 overflow-y-auto rounded-xl border border-white/10 p-1.5">
              {events.length === 0 && <p className="p-3 text-sm text-slate-500">Log events first.</p>}
              {events.map((e) => (
                <label key={e.id} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-white/5">
                  <input
                    type="checkbox"
                    className="accent-violet-500"
                    checked={picked.includes(e.id)}
                    onChange={(ev) => setPicked((cur) => (ev.target.checked ? [...cur, e.id] : cur.filter((x) => x !== e.id)))}
                  />
                  <CategoryIcon category={e.category} tinted />
                  <span className="truncate text-slate-200">{e.title}</span>
                  <span className="ml-auto font-mono text-xs text-slate-500">{formatClock(e.occurred_at)}</span>
                </label>
              ))}
            </div>
          </div>
          <Button className="w-full" size="lg" disabled={pending || !aiReady || picked.length === 0} onClick={generate}>
            {pending ? <Loader2 className="animate-spin" /> : <Sparkles />} {pending ? "Writing…" : "Generate draft"}
          </Button>
          <p className="text-center text-xs text-slate-500">Drafts are never published automatically. Export works without any social network connection.</p>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter by status">
          {FILTERS.map((f) => (
            <button key={f} role="tab" aria-selected={filter === f} onClick={() => setFilter(f)} className={cn("rounded-full px-3 py-1 text-sm capitalize", filter === f ? "bg-white/10 text-white" : "text-slate-400 hover:text-white")}>
              {f} {f !== "all" && <span className="text-xs text-slate-500">({posts.filter((p) => p.status === f).length})</span>}
            </button>
          ))}
        </div>
        {shown.length === 0 ? (
          <EmptyState icon={<Megaphone />} title="No publications here">
            Pick events and a platform to generate your first draft.
          </EmptyState>
        ) : (
          shown.map((p) => <PostCard key={p.id} post={p} teamName={teamName} templates={templates} imageUrl={p.activity_ids.map((id) => eventImages.get(id)).find(Boolean) ?? null} />)
        )}
      </div>
    </div>
  );
}

function PostCard({ post, teamName, templates, imageUrl }: { post: GeneratedPost; teamName: string; templates: Template[]; imageUrl: string | null }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({ title: post.title, body: post.body, hashtags: post.hashtags.join(" "), cta: post.cta ?? "" });
  const [visual, setVisual] = useState<PostVisual>(post.visual);
  const [useImage, setUseImage] = useState(Boolean(imageUrl));
  const [pending, start] = useTransition();
  const toast = useToast();
  const size = visualSize(post.platform, post.format);
  const fullText = `${post.body}\n\n${post.cta ? post.cta + "\n\n" : ""}${post.hashtags.map((h) => `#${h}`).join(" ")}`;

  const run = (patch: Record<string, unknown>, ok: string) =>
    start(async () => {
      const r = await updatePost({ id: post.id, ...patch });
      if (r.ok) {
        toast.success(ok);
        setEditing(false);
      } else toast.error(r.error);
    });

  async function downloadVisual() {
    const canvas = await renderVisual(visual, size, teamName, useImage ? imageUrl : null);
    canvas.toBlob((blob) => {
      if (!blob) return toast.error("Export failed (image blocked by CORS?)");
      const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: `${post.platform}-${post.format}-${post.id.slice(0, 6)}.png` });
      a.click();
    }, "image/png");
  }

  function applyTemplate(name: string) {
    const t = templates.find((x) => x.name === name);
    setVisual((v) => ({ ...v, template: name, from: t?.config.from, to: t?.config.to, text: t?.config.text }));
  }

  return (
    <Card>
      <div className="grid gap-5 p-5 md:grid-cols-[220px_1fr]">
        <div className="space-y-2">
          <PostVisualPreview visual={visual} teamName={teamName} aspect={`${size.w}/${size.h}`} imageUrl={useImage ? imageUrl : null} className="mx-auto max-h-80" />
          {editing && (
            <div className="space-y-2 rounded-xl border border-white/10 p-2 text-xs">
              <p className="flex items-center gap-1 text-slate-400">
                <Palette className="h-3 w-3" /> Customize visual
              </p>
              <Select value={visual.template} onChange={(e) => applyTemplate(e.target.value)} aria-label="Template" className="h-8 text-xs">
                {templates.filter((t) => t.kind === "post").map((t) => (
                  <option key={t.id}>{t.name}</option>
                ))}
              </Select>
              <Input value={visual.headline} onChange={(e) => setVisual({ ...visual, headline: e.target.value })} aria-label="Headline" className="h-8 text-xs" />
              <div className="flex items-center gap-2">
                <input type="color" aria-label="Gradient start" value={visual.from ?? "#7c3aed"} onChange={(e) => setVisual({ ...visual, from: e.target.value })} />
                <input type="color" aria-label="Gradient end" value={visual.to ?? "#06b6d4"} onChange={(e) => setVisual({ ...visual, to: e.target.value })} />
                <Input value={visual.emoji ?? ""} maxLength={4} onChange={(e) => setVisual({ ...visual, emoji: e.target.value })} aria-label="Emoji" className="h-8 w-14 text-center" />
              </div>
              {imageUrl && (
                <label className="flex items-center gap-2 text-slate-300">
                  <input type="checkbox" checked={useImage} onChange={(e) => setUseImage(e.target.checked)} className="accent-violet-500" /> Use event photo
                </label>
              )}
            </div>
          )}
          <Button size="sm" variant="secondary" className="w-full" onClick={downloadVisual}>
            <Download /> PNG {size.w}×{size.h}
          </Button>
        </div>

        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="cyan">{PLATFORMS[post.platform].label}</Badge>
            <Badge variant="muted">{post.format}</Badge>
            <StatusBadge status={post.status} />
            {post.is_public && (
              <Badge variant="success">
                <Globe2 className="h-3 w-3" /> On public page
              </Badge>
            )}
            <span className="ml-auto text-xs text-slate-500">{timeAgo(post.created_at)}</span>
          </div>
          {editing ? (
            <div className="space-y-2">
              <Input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} aria-label="Title" />
              <Textarea value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} className="min-h-48" aria-label="Body" />
              <Input value={draft.cta} onChange={(e) => setDraft({ ...draft, cta: e.target.value })} placeholder="Call to action" aria-label="Call to action" />
              <Input value={draft.hashtags} onChange={(e) => setDraft({ ...draft, hashtags: e.target.value })} placeholder="hashtags separated by spaces" aria-label="Hashtags" />
            </div>
          ) : (
            <>
              <p className="font-[family-name:var(--font-display)] text-lg font-semibold text-white">{post.title}</p>
              {post.description && <p className="text-sm text-slate-400">{post.description}</p>}
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-200">{post.body}</p>
              {post.cta && <p className="text-sm font-medium text-violet-200">→ {post.cta}</p>}
              <p className="text-sm text-cyan-300">{post.hashtags.map((h) => `#${h}`).join(" ")}</p>
            </>
          )}
          <div className="flex flex-wrap gap-2 border-t border-white/5 pt-3">
            {editing ? (
              <>
                <Button
                  size="sm"
                  disabled={pending}
                  onClick={() =>
                    run(
                      {
                        title: draft.title,
                        body: draft.body,
                        cta: draft.cta,
                        hashtags: draft.hashtags.split(/[\s,]+/).map((h) => h.replace(/^#/, "")).filter(Boolean),
                        visual,
                      },
                      "Saved (back to draft for review)",
                    )
                  }
                >
                  <Check /> Save
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
                  <X /> Cancel
                </Button>
              </>
            ) : (
              <>
                {post.status === "draft" && (
                  <Button size="sm" disabled={pending} onClick={() => run({ status: "approved" }, "Approved by a human")}>
                    <Check /> Approve
                  </Button>
                )}
                {post.status === "approved" && (
                  <Button size="sm" variant="secondary" disabled={pending} onClick={() => run({ status: "published" }, "Marked as published")}>
                    <Send /> Mark as published
                  </Button>
                )}
                {(post.status === "approved" || post.status === "published") && (
                  <Button size="sm" variant="secondary" disabled={pending} onClick={() => run({ is_public: !post.is_public }, post.is_public ? "Removed from public page" : "Shown on public page")}>
                    <Globe2 /> {post.is_public ? "Hide from public page" : "Show on public page"}
                  </Button>
                )}
                <Button size="sm" variant="secondary" onClick={() => setEditing(true)}>
                  <Pencil /> Edit
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    navigator.clipboard.writeText(fullText);
                    toast.success("Text + hashtags copied");
                  }}
                >
                  <Copy /> Copy
                </Button>
                {post.status !== "rejected" && (
                  <Button size="sm" variant="ghost" disabled={pending} onClick={() => run({ status: "rejected", is_public: false }, "Rejected")}>
                    <X /> Reject
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label="Delete"
                  disabled={pending}
                  onClick={() =>
                    confirm("Delete this publication?") &&
                    start(async () => {
                      const r = await deleteContent("post", post.id);
                      if (!r.ok) toast.error(r.error);
                    })
                  }
                >
                  <Trash2 />
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}
