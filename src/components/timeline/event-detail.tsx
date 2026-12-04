import { CalendarClock, ImageOff, User } from "lucide-react";
import { IMPORTANCE } from "@/lib/constants";
import { formatDateTime } from "@/lib/utils";
import type { ActivityWithRelations } from "@/lib/types";
import { CategoryBadge } from "@/components/dashboard/bits";
import { Badge, Card, CardContent } from "@/components/ui";

export function EventDetail({ activity, children }: { activity: ActivityWithRelations; children?: React.ReactNode }) {
  return (
    <Card className="overflow-hidden">
      {activity.media.length === 0 && (
        <div className="flex items-center justify-center gap-2 border-b border-white/5 bg-white/[0.03] py-6 text-sm text-slate-500">
          <ImageOff className="h-4 w-4" aria-hidden /> No photo or video attached to this event
        </div>
      )}
      {activity.media.length > 0 && (
        <div className={activity.media.length > 1 ? "grid grid-cols-2 gap-1 bg-black/30" : "bg-black/30"}>
          {activity.media.map((m) =>
            !m.url ? null : m.media_type === "image" ? (
              <a key={m.id} href={m.url} target="_blank" rel="noreferrer">
                <img src={m.url} alt={`${activity.title} — attached photo`} className="max-h-[480px] w-full object-contain" />
              </a>
            ) : (
              <video key={m.id} src={m.url} controls className="max-h-[480px] w-full" preload="metadata" />
            ),
          )}
        </div>
      )}
      <CardContent className="space-y-4 pt-5">
        <div className="flex flex-wrap items-center gap-2">
          <CategoryBadge category={activity.category} />
          <Badge variant="muted">Importance: {IMPORTANCE[activity.importance]}</Badge>
          {!activity.is_public && <Badge variant="warning">Private</Badge>}
        </div>
        <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold text-white sm:text-3xl">{activity.title}</h1>
        <div className="flex flex-wrap gap-4 text-sm text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <CalendarClock className="h-4 w-4" /> {formatDateTime(activity.occurred_at)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <User className="h-4 w-4" /> {activity.author?.display_name ?? "Team"}
          </span>
        </div>
        {activity.description && <p className="whitespace-pre-wrap leading-relaxed text-slate-200">{activity.description}</p>}
        {children}
      </CardContent>
    </Card>
  );
}
