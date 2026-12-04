"use client";
import { CategoryIcon } from "@/components/category-icon";
import { useState, useTransition } from "react";
import { Loader2, Save, ShieldCheck } from "lucide-react";
import { updateAutomation, updateProfile } from "@/app/actions/settings";
import { CATEGORIES, CATEGORY_KEYS, IMPORTANCE, PLATFORMS, PLATFORM_KEYS, STYLES, STYLE_KEYS, type Category, type Platform } from "@/lib/constants";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Label, Select, Switch } from "@/components/ui";
import { useToast } from "@/components/toaster";
import { cn } from "@/lib/utils";
import type { AutomationSettings } from "@/lib/types";

function Row({ title, desc, children }: { title: string; desc: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-white/10 p-4">
      <div>
        <p className="text-sm font-medium text-white">{title}</p>
        <p className="text-xs text-slate-400">{desc}</p>
      </div>
      {children}
    </div>
  );
}

export function AutomationForm({ initial, aiReady }: { initial: AutomationSettings; aiReady: boolean }) {
  const [s, setS] = useState(initial);
  const [pending, start] = useTransition();
  const toast = useToast();
  const set = <K extends keyof AutomationSettings>(k: K, v: AutomationSettings[K]) => setS((x) => ({ ...x, [k]: v }));
  const toggleIn = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Automation Center</CardTitle>
        <CardDescription>What the AI does on its own when events are logged. {!aiReady && <span className="text-amber-300">AI not configured: rules are saved but inactive.</span>}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Row title="Auto-draft from important events" desc="Story + social post drafted automatically for watched events.">
          <Switch checked={s.auto_event_story} onCheckedChange={(v) => set("auto_event_story", v)} label="Auto-draft from events" />
        </Row>
        <Row title="Periodic progress summary" desc="A progress summary is generated when an event is logged and the interval has passed.">
          <div className="flex items-center gap-3">
            <Select value={s.summary_interval_minutes} onChange={(e) => set("summary_interval_minutes", Number(e.target.value))} className="h-9 w-28" aria-label="Summary frequency" disabled={!s.auto_summary}>
              {[30, 60, 120, 240, 480].map((m) => (
                <option key={m} value={m}>
                  every {m >= 60 ? `${m / 60}h` : `${m}min`}
                </option>
              ))}
            </Select>
            <Switch checked={s.auto_summary} onCheckedChange={(v) => set("auto_summary", v)} label="Periodic summary" />
          </div>
        </Row>

        <div>
          <Label>Watched event categories</Label>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORY_KEYS.map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={s.watched_categories.includes(c)}
                onClick={() => set("watched_categories", toggleIn<Category>(s.watched_categories, c))}
                className={cn("inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs", s.watched_categories.includes(c) ? "border-violet-400/50 bg-violet-500/15 text-white" : "border-white/10 text-slate-400")}
              >
                <CategoryIcon category={c} /> {CATEGORIES[c].label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="min-imp">Minimum importance</Label>
            <Select id="min-imp" value={s.min_importance} onChange={(e) => set("min_importance", Number(e.target.value))}>
              {[1, 2, 3, 4].map((i) => (
                <option key={i} value={i}>
                  {IMPORTANCE[i as 1]} and above
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="def-style">Default writing style</Label>
            <Select id="def-style" value={s.default_style} onChange={(e) => set("default_style", e.target.value)}>
              {STYLE_KEYS.map((k) => (
                <option key={k} value={k}>
                  {STYLES[k]}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div>
          <Label>Content formats (first one is used for auto-drafts)</Label>
          <div className="flex flex-wrap gap-1.5">
            {PLATFORM_KEYS.map((p) => (
              <button
                key={p}
                type="button"
                aria-pressed={s.formats.includes(p)}
                onClick={() => set("formats", toggleIn<Platform>(s.formats, p))}
                className={cn("rounded-full border px-3 py-1 text-xs", s.formats.includes(p) ? "border-cyan-400/50 bg-cyan-500/15 text-white" : "border-white/10 text-slate-400")}
              >
                {PLATFORMS[p].label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <Label>Notifications</Label>
          <Row title="New events" desc="When a teammate logs an event.">
            <Switch checked={s.notify_new_activity} onCheckedChange={(v) => set("notify_new_activity", v)} label="Notify new events" />
          </Row>
          <Row title="AI drafts ready" desc="When an automatic draft awaits validation.">
            <Switch checked={s.notify_ai_ready} onCheckedChange={(v) => set("notify_ai_ready", v)} label="Notify AI drafts" />
          </Row>
          <Row title="Community comments" desc="When someone comments on your story.">
            <Switch checked={s.notify_comments} onCheckedChange={(v) => set("notify_comments", v)} label="Notify comments" />
          </Row>
        </div>

        <div className="flex items-start gap-3 rounded-xl border border-emerald-400/20 bg-emerald-500/5 p-4 text-sm text-emerald-100">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" />
          Human validation is always required: automations only create <strong>drafts</strong>. Nothing is published or made public without an explicit approval. Export (copy, PNG, video) works without any social network connection.
        </div>

        <Button
          disabled={pending}
          onClick={() =>
            start(async () => {
              const { team_id: _t, last_summary_at: _l, ...payload } = s;
              const r = await updateAutomation(payload);
              if (r.ok) toast.success(r.message ?? "Saved");
              else toast.error(r.error);
            })
          }
        >
          {pending ? <Loader2 className="animate-spin" /> : <Save />} Save automation
        </Button>
      </CardContent>
    </Card>
  );
}

export function ProfileForm({ name }: { name: string }) {
  const [value, setValue] = useState(name);
  const [pending, start] = useTransition();
  const toast = useToast();
  return (
    <Card>
      <CardHeader>
        <CardTitle>Profile</CardTitle>
      </CardHeader>
      <CardContent className="flex gap-2">
        <Input value={value} onChange={(e) => setValue(e.target.value)} aria-label="Display name" />
        <Button
          variant="secondary"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const r = await updateProfile({ display_name: value });
              if (r.ok) toast.success(r.message ?? "Saved");
              else toast.error(r.error);
            })
          }
        >
          Save
        </Button>
      </CardContent>
    </Card>
  );
}
