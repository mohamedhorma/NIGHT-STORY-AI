import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Megaphone } from "lucide-react";
import { requireTeam } from "@/lib/context";
import { loadActivities } from "@/lib/media";
import { loadInteractions } from "@/lib/interactions";
import { EventDetail } from "@/components/timeline/event-detail";
import { AddMedia } from "@/components/activity/add-media";
import { Interactions } from "@/components/community/interactions";
import { StatusBadge } from "@/components/dashboard/bits";
import { Card, CardContent, CardHeader, CardTitle, buttonVariants } from "@/components/ui";
import type { ContentStatus } from "@/lib/types";

export default async function EventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, team, user } = await requireTeam();
  const all = await loadActivities(supabase, team.id, { ascending: true });
  const index = all.findIndex((a) => a.id === id);
  if (index === -1) notFound();
  const activity = all[index]!;
  const [interactions, { data: stories }, { data: posts }] = await Promise.all([
    loadInteractions(supabase, "activity", [id], user.id),
    supabase.from("ai_stories").select("id,title,content,status,kind").eq("team_id", team.id).contains("activity_ids", [id]).order("created_at", { ascending: false }),
    supabase.from("generated_posts").select("id,title,platform,status").eq("team_id", team.id).contains("activity_ids", [id]).order("created_at", { ascending: false }),
  ]);
  const i = interactions.get(id)!;
  const prev = all[index - 1];
  const next = all[index + 1];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link href="/dashboard/timeline" className={buttonVariants({ variant: "ghost", size: "sm" })}>
          <ArrowLeft /> Timeline
        </Link>
        <AddMedia activityId={id} teamId={team.id} />
      </div>
      <EventDetail activity={activity}>
        <Interactions teamId={team.id} targetType="activity" targetId={id} {...i} userId={user.id} shareUrl={team.is_public && activity.is_public ? `/teams/${team.slug}/events/${id}` : undefined} />
      </EventDetail>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Stories & posts from this event</CardTitle>
          <Link href={`/dashboard/content?event=${id}`} className={buttonVariants({ size: "sm", variant: "secondary" })}>
            <Megaphone /> Create a post
          </Link>
        </CardHeader>
        <CardContent className="space-y-3">
          {(stories ?? []).length + (posts ?? []).length === 0 && <p className="text-sm text-slate-500">No AI content uses this event yet.</p>}
          {(stories ?? []).map((s) => (
            <div key={s.id} className="rounded-xl border border-white/10 p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-white">{s.title}</p>
                <StatusBadge status={s.status as ContentStatus} />
              </div>
              <p className="mt-1 line-clamp-3 text-sm text-slate-400">{s.content}</p>
            </div>
          ))}
          {(posts ?? []).map((p) => (
            <Link key={p.id} href="/dashboard/content" className="flex items-center justify-between rounded-xl border border-white/10 p-3 hover:bg-white/5">
              <span className="text-sm text-white">
                <span className="capitalize text-slate-400">{p.platform}</span> · {p.title}
              </span>
              <StatusBadge status={p.status as ContentStatus} />
            </Link>
          ))}
        </CardContent>
      </Card>

      <nav className="flex justify-between gap-4" aria-label="Adjacent events">
        {prev ? (
          <Link href={`/dashboard/timeline/${prev.id}`} className="glass max-w-[48%] rounded-xl p-3 text-sm hover:bg-white/5">
            <span className="text-xs text-slate-500">← Previous</span>
            <p className="truncate text-white">{prev.title}</p>
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link href={`/dashboard/timeline/${next.id}`} className="glass max-w-[48%] rounded-xl p-3 text-right text-sm hover:bg-white/5">
            <span className="text-xs text-slate-500">Next →</span>
            <p className="truncate text-white">{next.title}</p>
          </Link>
        )}
      </nav>
    </div>
  );
}
