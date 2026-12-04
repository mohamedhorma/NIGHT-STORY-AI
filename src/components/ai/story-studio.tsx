"use client";
import { useState, useTransition } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BookOpen, Check, Copy, Download, Globe2, Loader2, Pencil, Sparkles, Trash2, X, Lock } from "lucide-react";
import { deleteContent, generateStoryAction, updateStory } from "@/app/actions/ai";
import { STORY_KINDS, STORY_KIND_KEYS, STYLES, STYLE_KEYS, type StoryKind, type StoryStyle } from "@/lib/constants";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, EmptyState, Input, Textarea } from "@/components/ui";
import { StatusBadge } from "@/components/dashboard/bits";
import { useToast } from "@/components/toaster";
import { Markdown } from "./markdown";
import { cn, timeAgo } from "@/lib/utils";
import type { AiStory } from "@/lib/types";

export function StoryStudio({ stories, aiReady, eventCount }: { stories: AiStory[]; aiReady: boolean; eventCount: number }) {
  const [kind, setKind] = useState<StoryKind>("full_narrative");
  const [style, setStyle] = useState<StoryStyle>("cinematic");
  const [pending, start] = useTransition();
  const [selected, setSelected] = useState<string | null>(stories[0]?.id ?? null);
  const toast = useToast();
  const current = stories.find((s) => s.id === selected) ?? stories[0];

  function generate() {
    start(async () => {
      const r = await generateStoryAction({ kind, style });
      if (!r.ok) return toast.error(r.error);
      if (r.message) toast.info(r.message);
      else toast.success("Story generated — review it before sharing.");
      setSelected(r.data!.story.id);
    });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>What story?</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {STORY_KIND_KEYS.map((k) => (
              <button
                key={k}
                onClick={() => setKind(k)}
                aria-pressed={kind === k}
                className={cn("w-full rounded-xl border p-3 text-left transition", kind === k ? "border-violet-400/50 bg-violet-500/10" : "border-white/10 hover:border-white/20")}
              >
                <p className="text-sm font-medium text-white">{STORY_KINDS[k].label}</p>
                <p className="text-xs text-slate-400">{STORY_KINDS[k].hint}</p>
              </button>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Writing style</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-2">
              {STYLE_KEYS.map((s) => (
                <button
                  key={s}
                  onClick={() => setStyle(s)}
                  aria-pressed={style === s}
                  className={cn("rounded-xl border px-3 py-2 text-sm transition", style === s ? "border-cyan-400/50 bg-cyan-500/10 text-white" : "border-white/10 text-slate-300 hover:border-white/20")}
                >
                  {STYLES[s]}
                </button>
              ))}
            </div>
            <Button className="mt-4 w-full" size="lg" onClick={generate} disabled={pending || !aiReady || eventCount === 0}>
              {pending ? <Loader2 className="animate-spin" /> : <Sparkles />}
              {pending ? "The AI is writing…" : "Generate story"}
            </Button>
            <p className="mt-2 text-center text-xs text-slate-500">
              Based on {eventCount} recorded event{eventCount === 1 ? "" : "s"} · facts only, never invented
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        {pending && (
          <Card className="p-6">
            <div className="flex items-center gap-3 text-violet-200">
              <Sparkles className="h-5 w-5 animate-pulse" />
              <p>Reading your timeline and writing a {STYLES[style].toLowerCase()} {STORY_KINDS[kind].label.toLowerCase()}…</p>
            </div>
            <div className="mt-4 space-y-2">
              {[90, 75, 85, 60].map((w, i) => (
                <div key={i} className="h-3 animate-pulse rounded bg-white/5" style={{ width: `${w}%` }} />
              ))}
            </div>
          </Card>
        )}
        {!current ? (
          <EmptyState icon={<BookOpen />} title="No stories yet">
            Choose a story type and a style, then generate. Every story is saved as a draft for your review.
          </EmptyState>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div key={current.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <StoryView story={current} />
            </motion.div>
          </AnimatePresence>
        )}
        {stories.length > 1 && (
          <Card>
            <CardHeader>
              <CardTitle>History ({stories.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1">
              {stories.map((s) => (
                <button key={s.id} onClick={() => setSelected(s.id)} className={cn("flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-white/5", s.id === current?.id && "bg-white/5")}>
                  <span className="truncate text-white">{s.title}</span>
                  <span className="shrink-0 text-xs text-slate-500">
                    {STORY_KINDS[s.kind]?.label} · {timeAgo(s.created_at)}
                  </span>
                </button>
              ))}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

function StoryView({ story }: { story: AiStory }) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(story.title);
  const [content, setContent] = useState(story.content);
  const [pending, start] = useTransition();
  const toast = useToast();

  const run = (patch: Record<string, unknown>, ok: string) =>
    start(async () => {
      const r = await updateStory({ id: story.id, ...patch });
      if (r.ok) toast.success(ok);
      else toast.error(r.error);
    });

  return (
    <Card>
      <CardHeader className="gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={story.status} />
          <Badge variant="muted">{STORY_KINDS[story.kind]?.label}</Badge>
          <Badge variant="cyan">{STYLES[story.style as StoryStyle] ?? story.style}</Badge>
          <Badge variant="muted">{story.activity_ids.length} source events</Badge>
          {story.is_public ? (
            <Badge variant="success">
              <Globe2 className="h-3 w-3" /> Public
            </Badge>
          ) : (
            <Badge variant="muted">
              <Lock className="h-3 w-3" /> Private
            </Badge>
          )}
        </div>
        {editing ? <Input value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Title" /> : <CardTitle className="text-xl">{story.title}</CardTitle>}
      </CardHeader>
      <CardContent className="space-y-4">
        {editing ? <Textarea value={content} onChange={(e) => setContent(e.target.value)} className="min-h-80 font-mono text-sm" aria-label="Story content" /> : <Markdown text={story.content} />}
        <div className="flex flex-wrap gap-2 border-t border-white/5 pt-4">
          {editing ? (
            <>
              <Button size="sm" disabled={pending} onClick={() => run({ title, content, status: "draft" }, "Saved")}>
                <Check /> Save
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
                <X /> Cancel
              </Button>
            </>
          ) : (
            <>
              {story.status !== "approved" && (
                <Button size="sm" disabled={pending} onClick={() => run({ status: "approved" }, "Story approved")}>
                  <Check /> Approve
                </Button>
              )}
              {story.status === "approved" && (
                <Button size="sm" variant="secondary" disabled={pending} onClick={() => run({ is_public: !story.is_public }, story.is_public ? "Now private" : "Now on your public page")}>
                  <Globe2 /> {story.is_public ? "Make private" : "Publish on public page"}
                </Button>
              )}
              <Button size="sm" variant="secondary" onClick={() => setEditing(true)}>
                <Pencil /> Edit
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  navigator.clipboard.writeText(`${story.title}\n\n${story.content}`);
                  toast.success("Copied");
                }}
              >
                <Copy /> Copy
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  const blob = new Blob([`# ${story.title}\n\n${story.content}\n`], { type: "text/markdown" });
                  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: `${story.title.replace(/[^\w-]+/g, "_")}.md` });
                  a.click();
                }}
              >
                <Download /> .md
              </Button>
              {story.status !== "rejected" && (
                <Button size="sm" variant="ghost" disabled={pending} onClick={() => run({ status: "rejected", is_public: false }, "Rejected")}>
                  <X /> Reject
                </Button>
              )}
              <Button
                size="sm"
                variant="ghost"
                disabled={pending}
                aria-label="Delete story"
                onClick={() =>
                  confirm("Delete this story?") &&
                  start(async () => {
                    const r = await deleteContent("story", story.id);
                    if (!r.ok) toast.error(r.error);
                  })
                }
              >
                <Trash2 />
              </Button>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
