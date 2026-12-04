"use client";
import { CategoryIcon } from "@/components/category-icon";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Camera, ImagePlus, Loader2, Send, X, Film } from "lucide-react";
import { createActivity } from "@/app/actions/activity";
import { Button, Input, Label, Select, Switch, Textarea } from "@/components/ui";
import { useToast } from "@/components/toaster";
import { createClient } from "@/lib/supabase/client";
import { CATEGORIES, CATEGORY_KEYS, IMPORTANCE, type Category } from "@/lib/constants";
import { validateUpload } from "@/lib/validation";
import { cn } from "@/lib/utils";

interface Props {
  teamId: string;
  members: { id: string; display_name: string }[];
  currentMemberId: string;
  compact?: boolean;
  onDone?: () => void;
}

function localNow() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

export function ActivityForm({ teamId, members, currentMemberId, compact, onDone }: Props) {
  const [category, setCategory] = useState<Category>("task_done");
  const [importance, setImportance] = useState(2);
  const [isPublic, setIsPublic] = useState(true);
  const [files, setFiles] = useState<File[]>([]);
  const [progress, setProgress] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const router = useRouter();

  function addFiles(list: FileList | null) {
    if (!list) return;
    const next: File[] = [];
    for (const f of Array.from(list)) {
      const err = validateUpload(f);
      if (err) toast.error(`${f.name}: ${err}`);
      else next.push(f);
    }
    setFiles((cur) => [...cur, ...next].slice(0, 10));
  }

  async function uploadAll() {
    const supabase = createClient();
    const out: { path: string; type: "image" | "video"; mime: string; size: number }[] = [];
    for (const [i, f] of files.entries()) {
      setProgress(`Uploading ${i + 1}/${files.length}…`);
      const ext = (f.name.split(".").pop() ?? "bin").toLowerCase().replace(/[^a-z0-9]/g, "");
      const path = `${teamId}/activities/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from("media").upload(path, f, { contentType: f.type });
      if (error) throw new Error(`Upload failed (${f.name}): ${error.message}`);
      out.push({ path, type: f.type.startsWith("video") ? "video" : "image", mime: f.type, size: f.size });
    }
    return out;
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(async () => {
      try {
        const media = files.length ? await uploadAll() : [];
        setProgress("Saving…");
        const res = await createActivity(
          {
            title: fd.get("title"),
            description: fd.get("description") ?? undefined,
            category,
            importance,
            author_member_id: fd.get("author_member_id") ?? undefined,
            occurred_at: fd.get("occurred_at") ? new Date(String(fd.get("occurred_at"))).toISOString() : undefined,
            is_public: isPublic,
          },
          media,
        );
        if (!res.ok) {
          toast.error(res.error);
          return;
        }
        toast.success("Event recorded — timeline updated. AI drafts will appear in Content Studio if automation applies.");
        formRef.current?.reset();
        setFiles([]);
        setImportance(2);
        router.refresh();
        onDone?.();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Could not save the event");
      } finally {
        setProgress(null);
      }
    });
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-4">
      <fieldset>
        <legend className="mb-2 text-xs font-medium uppercase tracking-wider text-slate-400">What happened?</legend>
        <div className={cn("grid gap-2", compact ? "grid-cols-3" : "grid-cols-3 sm:grid-cols-4 lg:grid-cols-6")}>
          {CATEGORY_KEYS.map((c) => (
            <button
              type="button"
              key={c}
              onClick={() => setCategory(c)}
              aria-pressed={category === c}
              className={cn(
                "flex flex-col items-center gap-1 rounded-xl border px-2 py-2.5 text-[11px] font-medium transition",
                category === c ? "border-transparent text-white" : "border-white/10 text-slate-400 hover:border-white/20 hover:text-white",
              )}
              style={category === c ? { background: `${CATEGORIES[c].color}2a`, boxShadow: `inset 0 0 0 1px ${CATEGORIES[c].color}80` } : undefined}
            >
              <CategoryIcon category={c} tinted className="h-5 w-5" />
              {CATEGORIES[c].label}
            </button>
          ))}
        </div>
      </fieldset>

      <div>
        <Label htmlFor="title">Title *</Label>
        <Input id="title" name="title" required minLength={2} maxLength={140} placeholder="e.g. Login bug fixed after 2 hours" />
      </div>
      <div>
        <Label htmlFor="description">Description</Label>
        <Textarea id="description" name="description" maxLength={4000} className={compact ? "min-h-16" : undefined} placeholder="What, why, how — the AI only uses what you write here." />
      </div>

      <div className={cn("grid gap-4", compact ? "grid-cols-1" : "sm:grid-cols-3")}>
        <div>
          <Label htmlFor="author_member_id">Author</Label>
          <Select id="author_member_id" name="author_member_id" defaultValue={currentMemberId}>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.display_name}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="occurred_at">Date & time</Label>
          <Input id="occurred_at" name="occurred_at" type="datetime-local" defaultValue={localNow()} />
        </div>
        <div>
          <span className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400" id="imp-label">
            Importance: {IMPORTANCE[importance as 1]}
          </span>
          <div className="flex gap-1.5" role="radiogroup" aria-labelledby="imp-label">
            {[1, 2, 3, 4].map((i) => (
              <button
                type="button"
                key={i}
                role="radio"
                aria-checked={importance === i}
                aria-label={IMPORTANCE[i as 1]}
                onClick={() => setImportance(i)}
                className={cn("h-10 flex-1 rounded-xl border text-xs transition", i <= importance ? "border-fuchsia-400/50 bg-fuchsia-500/20 text-white" : "border-white/10 text-slate-500")}
              >
                {i}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap gap-2">
          <input ref={fileRef} type="file" accept="image/*,video/mp4,video/webm,video/quicktime" multiple hidden onChange={(e) => addFiles(e.target.files)} />
          <input ref={cameraRef} type="file" accept="image/*,video/*" capture="environment" hidden onChange={(e) => addFiles(e.target.files)} />
          <Button type="button" variant="secondary" size="sm" onClick={() => fileRef.current?.click()}>
            <ImagePlus /> Screenshots, photos, videos
          </Button>
          <Button type="button" variant="secondary" size="sm" onClick={() => cameraRef.current?.click()}>
            <Camera /> Camera
          </Button>
        </div>
        {files.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {files.map((f, i) => (
              <li key={i} className="relative h-20 w-20 overflow-hidden rounded-xl border border-white/10 bg-white/5">
                {f.type.startsWith("image") ? (
                  <img src={URL.createObjectURL(f)} alt={f.name} className="h-full w-full object-cover" />
                ) : (
                  <span className="flex h-full w-full flex-col items-center justify-center gap-1 text-[10px] text-slate-400">
                    <Film className="h-5 w-5" /> video
                  </span>
                )}
                <button type="button" aria-label={`Remove ${f.name}`} onClick={() => setFiles((x) => x.filter((_, j) => j !== i))} className="absolute right-1 top-1 rounded-full bg-black/70 p-0.5 text-snow">
                  <X className="h-3 w-3" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/5 pt-4">
        <label className="flex items-center gap-3 text-sm text-slate-300">
          <Switch checked={isPublic} onCheckedChange={setIsPublic} label="Visible on public story" />
          Visible on public story
        </label>
        <Button type="submit" disabled={pending} className={compact ? "w-full" : undefined}>
          {pending ? <Loader2 className="animate-spin" /> : <Send />}
          {progress ?? "Record event"}
        </Button>
      </div>
    </form>
  );
}
