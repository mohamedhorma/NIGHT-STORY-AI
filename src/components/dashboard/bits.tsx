import { CategoryIcon } from "@/components/category-icon";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { CATEGORIES, IMPORTANCE, type Category } from "@/lib/constants";
import { cn, formatClock } from "@/lib/utils";
import type { ActivityWithRelations, ContentStatus } from "@/lib/types";
import { Badge } from "@/components/ui";
import { MediaThumbs } from "@/components/activity/media-thumbs";

export function CategoryBadge({ category, className }: { category: Category; className?: string }) {
  const c = CATEGORIES[category];
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium", className)} style={{ background: `${c.color}1f`, color: c.color }}>
      <CategoryIcon category={category} /> {c.label}
    </span>
  );
}

export function ImportanceDots({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`Importance: ${IMPORTANCE[value as 1] ?? value}`} title={IMPORTANCE[value as 1]}>
      {[1, 2, 3, 4].map((i) => (
        <span key={i} className={cn("h-1.5 w-1.5 rounded-full", i <= value ? "bg-fuchsia-400" : "bg-white/10")} />
      ))}
    </span>
  );
}

export function StatCard({ label, value, icon: Icon, hint, accent = "violet" }: { label: string; value: React.ReactNode; icon: LucideIcon; hint?: string; accent?: "violet" | "cyan" | "pink" | "green" }) {
  const accents = {
    violet: "from-violet-500/25 text-violet-200",
    cyan: "from-cyan-500/25 text-cyan-200",
    pink: "from-fuchsia-500/25 text-fuchsia-200",
    green: "from-emerald-500/25 text-emerald-200",
  };
  return (
    <div className="glass rounded-2xl p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-400">{label}</p>
        <span className={cn("rounded-lg bg-gradient-to-br to-transparent p-2", accents[accent])}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-3 font-[family-name:var(--font-display)] text-3xl font-bold text-white">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

export function StatusBadge({ status }: { status: ContentStatus }) {
  const map = {
    draft: { v: "muted" as const, t: "Draft · needs review" },
    approved: { v: "success" as const, t: "Approved" },
    published: { v: "cyan" as const, t: "Published" },
    rejected: { v: "danger" as const, t: "Rejected" },
  };
  return <Badge variant={map[status].v}>{map[status].t}</Badge>;
}

export function ActivityRow({ activity, href }: { activity: ActivityWithRelations; href?: string }) {
  const body = (
    <div className="flex gap-3 rounded-xl p-3 transition hover:bg-white/[0.04]">
      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ background: `${CATEGORIES[activity.category].color}1a` }} aria-hidden>
        <CategoryIcon category={activity.category} tinted className="h-[18px] w-[18px]" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate font-medium text-white">{activity.title}</p>
          <ImportanceDots value={activity.importance} />
        </div>
        <p className="text-xs text-slate-500">
          <span className="font-mono">{formatClock(activity.occurred_at)}</span> · {activity.author?.display_name ?? "Team"} · {CATEGORIES[activity.category].label}
          {activity.media.length > 0 && ` · ${activity.media.length} media`}
        </p>
        <MediaThumbs media={activity.media} title={activity.title} size="sm" className="mt-2" />
      </div>
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}
