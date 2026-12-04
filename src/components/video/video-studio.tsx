"use client";
import { CategoryIcon } from "@/components/category-icon";
import { useMemo, useRef, useState, useTransition } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Captions, Check, Clapperboard, Download, Globe2, Loader2, Mic, Save, Sparkles, Trash2, Upload, Film, Music, X } from "lucide-react";
import { createVideoAction, generateVoiceover, registerRender, updateVideo } from "@/app/actions/video";
import { deleteContent } from "@/app/actions/ai";
import { ASPECTS, CATEGORIES, MUSIC_TRACKS, STYLES, STYLE_KEYS, type Aspect, type Category, type StoryStyle } from "@/lib/constants";
import { FPS, toWebVTT, totalFrames } from "@/lib/video";
import { recordVideo } from "@/lib/canvas-video";
import { createClient } from "@/lib/supabase/client";
import { Alert, Badge, Button, Card, CardContent, CardHeader, CardTitle, EmptyState, Input, Label, Progress, Select, Switch, Textarea } from "@/components/ui";
import { StatusBadge } from "@/components/dashboard/bits";
import { useToast } from "@/components/toaster";
import { cn, formatClock, timeAgo } from "@/lib/utils";
import type { GeneratedVideo, VideoScene } from "@/lib/types";

const Preview = dynamic(() => import("./player").then((m) => m.VideoPreview), { ssr: false, loading: () => <div className="aspect-video animate-pulse rounded-xl bg-white/5" /> });

interface EventOption {
  id: string;
  title: string;
  category: Category;
  occurred_at: string;
  hasMedia: boolean;
}

export interface VideoWithUrls extends GeneratedVideo {
  voiceUrl: string | null;
  renderUrl: string | null;
}

export function VideoStudio({ videos, events, teamId, teamName, aiReady, voiceReady }: { videos: VideoWithUrls[]; events: EventOption[]; teamId: string; teamName: string; aiReady: boolean; voiceReady: boolean }) {
  const [selected, setSelected] = useState<string | null>(videos[0]?.id ?? null);
  const current = videos.find((v) => v.id === selected) ?? videos[0];
  return (
    <div className="grid gap-6 xl:grid-cols-[360px_1fr]">
      <div className="space-y-6">
        <NewVideoForm events={events} aiReady={aiReady} onCreated={setSelected} />
        {videos.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Your videos ({videos.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1">
              {videos.map((v) => (
                <button key={v.id} onClick={() => setSelected(v.id)} className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-white/5", v.id === current?.id && "bg-white/5")}>
                  <Film className="h-4 w-4 shrink-0 text-cyan-300" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-white">{v.title}</span>
                    <span className="text-xs text-slate-500">
                      {v.aspect} · {Math.round(v.duration_seconds ?? 0)}s · {timeAgo(v.created_at)}
                    </span>
                  </span>
                  {v.storage_path && <Badge variant="success">exported</Badge>}
                </button>
              ))}
            </CardContent>
          </Card>
        )}
      </div>
      {current ? (
        <VideoEditor key={current.id} video={current} teamId={teamId} teamName={teamName} voiceReady={voiceReady} />
      ) : (
        <EmptyState icon={<Clapperboard />} title="No video yet">
          Select events on the left and generate your first recap video.
        </EmptyState>
      )}
    </div>
  );
}

function NewVideoForm({ events, aiReady, onCreated }: { events: EventOption[]; aiReady: boolean; onCreated: (id: string) => void }) {
  const [picked, setPicked] = useState<string[]>([]);
  const [aspect, setAspect] = useState<Aspect>("9:16");
  const [style, setStyle] = useState<StoryStyle>("cinematic");
  const [music, setMusic] = useState("night-drive");
  const [useAI, setUseAI] = useState(aiReady);
  const [title, setTitle] = useState("");
  const [pending, start] = useTransition();
  const toast = useToast();

  return (
    <Card>
      <CardHeader>
        <CardTitle>New recap video</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <Label htmlFor="v-title">Title (optional)</Label>
          <Input id="v-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} placeholder="Our night in 60 seconds" />
        </div>
        <div>
          <Label>Format</Label>
          <div className="grid grid-cols-3 gap-1.5">
            {(Object.keys(ASPECTS) as Aspect[]).map((a) => (
              <button key={a} onClick={() => setAspect(a)} aria-pressed={aspect === a} title={ASPECTS[a].label} className={cn("flex flex-col items-center gap-1 rounded-xl border py-2 text-xs", aspect === a ? "border-violet-400/50 bg-violet-500/15 text-white" : "border-white/10 text-slate-400")}>
                <span className="block rounded-sm border border-current" style={{ width: a === "16:9" ? 28 : a === "1:1" ? 18 : 12, height: a === "9:16" ? 22 : a === "1:1" ? 18 : 16 }} />
                {a}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="v-style">Style</Label>
            <Select id="v-style" value={style} onChange={(e) => setStyle(e.target.value as StoryStyle)}>
              {STYLE_KEYS.map((s) => (
                <option key={s} value={s}>
                  {STYLES[s]}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="v-music">Music</Label>
            <Select id="v-music" value={music} onChange={(e) => setMusic(e.target.value)}>
              {MUSIC_TRACKS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </Select>
          </div>
        </div>
        <label className="flex items-center justify-between gap-3 text-sm text-slate-300">
          <span>
            AI-written script
            {!aiReady && <span className="block text-xs text-amber-300">AI not configured — a script is built from your event titles.</span>}
          </span>
          <Switch checked={useAI && aiReady} onCheckedChange={setUseAI} disabled={!aiReady} label="AI-written script" />
        </label>
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <Label className="mb-0">Events ({picked.length}/20)</Label>
            <button className="text-xs text-cyan-300 hover:underline" onClick={() => setPicked(events.filter((e) => e.hasMedia || true).slice(-12).map((e) => e.id))}>
              Last 12
            </button>
          </div>
          <div className="max-h-56 space-y-0.5 overflow-y-auto rounded-xl border border-white/10 p-1.5">
            {events.map((e) => (
              <label key={e.id} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-white/5">
                <input type="checkbox" className="accent-violet-500" checked={picked.includes(e.id)} onChange={(ev) => setPicked((c) => (ev.target.checked ? [...c, e.id].slice(0, 20) : c.filter((x) => x !== e.id)))} />
                <CategoryIcon category={e.category} tinted />
                <span className="truncate text-slate-200">{e.title}</span>
                {e.hasMedia && <Film className="h-3 w-3 shrink-0 text-cyan-400" aria-label="has media" />}
                <span className="ml-auto font-mono text-xs text-slate-500">{formatClock(e.occurred_at)}</span>
              </label>
            ))}
            {events.length === 0 && <p className="p-3 text-sm text-slate-500">Log events first.</p>}
          </div>
        </div>
        <Button
          className="w-full"
          size="lg"
          disabled={pending || picked.length === 0}
          onClick={() =>
            start(async () => {
              const r = await createVideoAction({ title: title || undefined, aspect, style, activity_ids: picked, music_track: music, use_ai: useAI && aiReady });
              if (!r.ok) return toast.error(r.error);
              toast.success(r.data!.usedAI ? "AI script & timeline ready. Preview it!" : "Timeline ready. Preview it!");
              onCreated(r.data!.id);
            })
          }
        >
          {pending ? <Loader2 className="animate-spin" /> : <Sparkles />} Generate scenario & timeline
        </Button>
      </CardContent>
    </Card>
  );
}

function VideoEditor({ video, teamId, teamName, voiceReady }: { video: VideoWithUrls; teamId: string; teamName: string; voiceReady: boolean }) {
  const [scenes, setScenes] = useState<VideoScene[]>(video.scenes);
  const [aspect, setAspect] = useState<Aspect>(video.aspect);
  const [music, setMusic] = useState(video.music_track ?? "none");
  const [subtitles, setSubtitles] = useState(true);
  const [dirty, setDirty] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [pending, start] = useTransition();
  const abortRef = useRef<AbortController | null>(null);
  const toast = useToast();
  const router = useRouter();

  const musicUrl = music && music !== "none" ? `/music/${music}.wav` : null;
  const frames = useMemo(() => totalFrames(scenes), [scenes]);
  const size = ASPECTS[aspect];

  const patchScene = (i: number, p: Partial<VideoScene>) => {
    setScenes((s) => s.map((x, j) => (j === i ? { ...x, ...p } : x)));
    setDirty(true);
  };
  const move = (i: number, dir: -1 | 1) => {
    setScenes((s) => {
      const n = [...s];
      const j = i + dir;
      if (j < 1 || j > n.length - 2) return s;
      [n[i], n[j]] = [n[j]!, n[i]!];
      return n;
    });
    setDirty(true);
  };

  function save(extra: Record<string, unknown> = {}, msg = "Saved") {
    start(async () => {
      const r = await updateVideo({ id: video.id, scenes: scenes.map(({ mediaUrl: _u, ...s }) => s), aspect, music_track: music, ...extra });
      if (r.ok) {
        setDirty(false);
        toast.success(msg);
      } else toast.error(r.error);
    });
  }

  async function exportVideo() {
    if (typeof MediaRecorder === "undefined") return toast.error("Your browser cannot record video. Use Chrome/Edge/Firefox, or the server renderer (README).");
    const ac = new AbortController();
    abortRef.current = ac;
    setProgress(0);
    try {
      const { blob, mime } = await recordVideo({ scenes, width: size.width, height: size.height, teamName, musicUrl, voiceUrl: video.voiceUrl, subtitles, onProgress: setProgress, signal: ac.signal });
      const ext = mime.includes("mp4") ? "mp4" : "webm";
      const name = `${video.title.replace(/[^\w-]+/g, "_")}-${aspect.replace(":", "x")}.${ext}`;
      Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: name }).click();
      toast.info("Downloaded. Uploading a copy to your team storage…");
      const path = `${teamId}/videos/${video.id}-${Date.now()}.${ext}`;
      const { error } = await createClient().storage.from("media").upload(path, blob, { contentType: mime });
      if (error) toast.error(`Upload failed: ${error.message}`);
      else {
        const r = await registerRender(video.id, path);
        if (r.ok) toast.success("Video exported and saved.");
        router.refresh();
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") toast.error(e instanceof Error ? e.message : "Export failed");
    } finally {
      setProgress(null);
      abortRef.current = null;
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="text-lg">{video.title}</CardTitle>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <StatusBadge status={video.status} />
              <Badge variant="muted">
                {(frames / FPS).toFixed(0)}s · {scenes.length} scenes
              </Badge>
              {video.is_public && <Badge variant="success">On public page</Badge>}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(ASPECTS) as Aspect[]).map((a) => (
              <Button key={a} size="sm" variant={aspect === a ? "default" : "secondary"} onClick={() => (setAspect(a), setDirty(true))}>
                {a}
              </Button>
            ))}
          </div>
        </CardHeader>
        <CardContent>
          <div className={cn("mx-auto", aspect === "9:16" ? "max-w-[320px]" : aspect === "1:1" ? "max-w-[480px]" : "max-w-full")}>
            <Preview scenes={scenes} width={size.width} height={size.height} teamName={teamName} musicSrc={musicUrl} voiceSrc={video.voiceUrl} showSubtitles={subtitles} durationInFrames={Math.max(frames, 1)} />
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Select value={music} onChange={(e) => (setMusic(e.target.value), setDirty(true))} aria-label="Music" className="h-9 w-auto">
              {MUSIC_TRACKS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </Select>
            <label className="flex items-center gap-2 text-sm text-slate-300">
              <Switch checked={subtitles} onCheckedChange={setSubtitles} label="Subtitles" /> <Captions className="h-4 w-4" /> Subtitles
            </label>
            <Button
              size="sm"
              variant="secondary"
              disabled={!voiceReady || pending}
              title={voiceReady ? "Generate an AI voice-over from captions" : "Voice service not configured (OPENAI_TTS_VOICE)"}
              onClick={() =>
                start(async () => {
                  if (dirty) await updateVideo({ id: video.id, scenes: scenes.map(({ mediaUrl: _u, ...s }) => s) });
                  const r = await generateVoiceover(video.id);
                  if (r.ok) {
                    toast.success("Voice-over ready");
                    router.refresh();
                  } else toast.error(r.error);
                })
              }
            >
              <Mic /> {video.voiceUrl ? "Regenerate voice-over" : "Voice-over"}
              {!voiceReady && <span className="text-[10px] text-amber-300">(config required)</span>}
            </Button>
            <Button size="sm" variant="secondary" onClick={() => Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([toWebVTT(scenes)], { type: "text/vtt" })), download: "subtitles.vtt" }).click()}>
              <Download /> .vtt
            </Button>
          </div>

          {progress !== null ? (
            <div className="mt-4 space-y-2">
              <Progress value={progress * 100} label="Export progress" />
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Recording in real time… keep this tab visible ({Math.round(progress * 100)}%)</span>
                <Button size="sm" variant="ghost" onClick={() => abortRef.current?.abort()}>
                  <X /> Cancel
                </Button>
              </div>
            </div>
          ) : (
            <div className="mt-4 flex flex-wrap gap-2 border-t border-white/5 pt-4">
              <Button onClick={exportVideo} disabled={pending}>
                <Clapperboard /> Export {aspect} video
              </Button>
              <Button variant="secondary" disabled={!dirty || pending} onClick={() => save()}>
                <Save /> Save edits
              </Button>
              {video.status !== "approved" ? (
                <Button variant="secondary" disabled={pending} onClick={() => save({ status: "approved" }, "Video approved")}>
                  <Check /> Approve
                </Button>
              ) : (
                <Button variant="secondary" disabled={pending || !video.storage_path} title={video.storage_path ? "" : "Export the video first"} onClick={() => save({ is_public: !video.is_public }, video.is_public ? "Hidden" : "Shown on public page")}>
                  <Globe2 /> {video.is_public ? "Hide from public page" : "Show on public page"}
                </Button>
              )}
              {video.renderUrl && (
                <a href={video.renderUrl} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm text-cyan-300 hover:bg-white/5">
                  <Upload className="h-4 w-4" /> Last export
                </a>
              )}
              <Button
                variant="ghost"
                aria-label="Delete video"
                className="ml-auto"
                onClick={() =>
                  confirm("Delete this video project?") &&
                  start(async () => {
                    const r = await deleteContent("video", video.id);
                    if (r.ok) router.refresh();
                    else toast.error(r.error);
                  })
                }
              >
                <Trash2 />
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Scenario & timeline</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="space-y-2">
            {scenes.map((s, i) => (
              <li key={s.id + i} className="rounded-xl border border-white/10 p-3">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                  <span className="font-mono">#{i + 1}</span>
                  <Badge variant={s.kind === "event" ? "cyan" : "default"}>{s.kind === "event" ? s.time : s.kind}</Badge>
                  {s.mediaPath && <Badge variant="muted">media</Badge>}
                  <label className="ml-auto flex items-center gap-1">
                    <span className="sr-only">Duration (seconds)</span>
                    <Input type="number" min={1} max={20} value={s.durationInFrames / FPS} onChange={(e) => patchScene(i, { durationInFrames: Math.max(1, Math.min(20, Number(e.target.value) || 1)) * FPS })} className="h-7 w-16 text-xs" />s
                  </label>
                  {s.kind === "event" && (
                    <>
                      <button aria-label="Move up" onClick={() => move(i, -1)} className="rounded p-1 hover:bg-white/10">
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button aria-label="Move down" onClick={() => move(i, 1)} className="rounded p-1 hover:bg-white/10">
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button aria-label="Remove scene" onClick={() => (setScenes((x) => x.filter((_, j) => j !== i)), setDirty(true))} className="rounded p-1 hover:bg-white/10 hover:text-rose-300">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                </div>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  <Input value={s.heading} onChange={(e) => patchScene(i, { heading: e.target.value })} aria-label={`Scene ${i + 1} title`} />
                  {s.kind === "event" ? (
                    <Textarea value={s.caption} onChange={(e) => patchScene(i, { caption: e.target.value })} aria-label={`Scene ${i + 1} subtitle`} className="min-h-10" />
                  ) : (
                    <Input value={s.subtitle} onChange={(e) => patchScene(i, { subtitle: e.target.value })} aria-label={`Scene ${i + 1} subtitle`} />
                  )}
                </div>
              </li>
            ))}
          </ol>
          {dirty && (
            <Alert variant="info">
              Unsaved edits — the preview already reflects them. <button className="underline" onClick={() => save()}>Save now</button>
            </Alert>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
