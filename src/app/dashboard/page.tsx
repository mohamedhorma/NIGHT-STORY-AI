import Link from "next/link";
import { Activity, Bug, CheckCircle2, Clapperboard, Clock3, Megaphone, Sparkles, Bot, Plus, NotebookPen } from "lucide-react";
import { requireTeam } from "@/lib/context";
import { loadActivities } from "@/lib/media";
import { computeStats } from "@/lib/stats";
import { formatDuration, timeAgo } from "@/lib/utils";
import { aiConfigured } from "@/lib/env";
import { ActivityRow, StatCard, StatusBadge } from "@/components/dashboard/bits";
import { Card, CardContent, CardHeader, CardTitle, EmptyState, PageHeader, Progress, buttonVariants } from "@/components/ui";
import { ConfigRequired } from "@/components/config-required";
import { LiveRefresher } from "@/components/dashboard/live-refresher";
import type { ContentStatus } from "@/lib/types";

export default async function OverviewPage() {
  const { supabase, team, project, user } = await requireTeam();
  const [activities, { data: members }, { data: posts }, { count: videoCount }, { count: postCount }, { data: allActs }] = await Promise.all([
    loadActivities(supabase, team.id, { limit: 6 }),
    supabase.from("team_members").select("id,display_name").eq("team_id", team.id),
    supabase.from("generated_posts").select("id,title,platform,status,created_at").eq("team_id", team.id).order("created_at", { ascending: false }).limit(5),
    supabase.from("generated_videos").select("id", { count: "exact", head: true }).eq("team_id", team.id),
    supabase.from("generated_posts").select("id", { count: "exact", head: true }).eq("team_id", team.id),
    supabase.from("activities").select("category,occurred_at,author_member_id,importance").eq("team_id", team.id),
  ]);
  const stats = computeStats(allActs ?? [], members ?? [], team.started_at);
  const hour = new Date().getHours();
  const greeting = hour < 5 || hour >= 22 ? "Good night" : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <>
      <LiveRefresher teamId={team.id} />
      <PageHeader title={`${greeting}, ${user.display_name.split(" ")[0]}`} description={`${team.name} · ${team.event_name ?? "Hackathon"} · started ${formatDuration(stats.elapsedMs)} ago`}>
        <Link href="/dashboard/activity#new" className={buttonVariants()}>
          <Plus /> Log an event
        </Link>
        <Link href="/dashboard/storyteller" className={buttonVariants({ variant: "secondary" })}>
          <Sparkles /> Generate with AI
        </Link>
      </PageHeader>

      {!aiConfigured() && (
        <div className="mb-6">
          <ConfigRequired service="AI provider" vars={["OPENAI_API_KEY"]}>
            Event logging, timeline, video studio (deterministic script) and exports work without it.
          </ConfigRequired>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Events recorded" value={stats.events} icon={Activity} />
        <StatCard label="Tasks completed" value={stats.tasksDone + stats.featuresBuilt} icon={CheckCircle2} accent="green" hint={`${stats.featuresBuilt} features built`} />
        <StatCard label="Bugs fixed" value={stats.bugsFixed} icon={Bug} accent="pink" hint={`${stats.openBugs} still open`} />
        <StatCard label="Time elapsed" value={formatDuration(stats.elapsedMs)} icon={Clock3} accent="cyan" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Latest activity</CardTitle>
            <Link href="/dashboard/timeline" className="text-sm text-cyan-300 hover:underline">
              Full timeline →
            </Link>
          </CardHeader>
          <CardContent>
            {activities.length === 0 ? (
              <EmptyState icon={<NotebookPen />} title="Your story starts with a first event">
                Log an idea, a task or a bug — the AI turns it into content.
              </EmptyState>
            ) : (
              <div className="-mx-3">
                {activities.map((a) => (
                  <ActivityRow key={a.id} activity={a} href={`/dashboard/timeline/${a.id}`} />
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Project progress</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-end justify-between">
                <p className="text-sm text-slate-300">{project?.name ?? "Project"}</p>
                <p className="font-[family-name:var(--font-display)] text-2xl font-bold text-white">{project?.progress ?? 0}%</p>
              </div>
              <Progress value={project?.progress ?? 0} label="Project progress" />
              {project?.objectives?.length ? (
                <ul className="space-y-1 pt-1 text-sm text-slate-400">
                  {project.objectives.map((o) => (
                    <li key={o}>• {o}</li>
                  ))}
                </ul>
              ) : null}
              <Link href="/dashboard/team#project" className="text-xs text-cyan-300 hover:underline">
                Update progress
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Latest content</CardTitle>
              <span className="text-xs text-slate-500">
                {postCount ?? 0} posts · {videoCount ?? 0} videos
              </span>
            </CardHeader>
            <CardContent className="space-y-2">
              {(posts ?? []).length === 0 && <p className="text-sm text-slate-500">No content generated yet.</p>}
              {(posts ?? []).map((p) => (
                <Link key={p.id} href="/dashboard/content" className="block rounded-xl p-2 hover:bg-white/5">
                  <p className="truncate text-sm text-white">{p.title}</p>
                  <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                    <span className="capitalize">{p.platform}</span> · {timeAgo(p.created_at)} <StatusBadge status={p.status as ContentStatus} />
                  </div>
                </Link>
              ))}
              <div className="grid grid-cols-3 gap-2 pt-2">
                <Link href="/dashboard/storyteller" className={buttonVariants({ variant: "secondary", size: "sm" })}>
                  <Bot /> Story
                </Link>
                <Link href="/dashboard/content" className={buttonVariants({ variant: "secondary", size: "sm" })}>
                  <Megaphone /> Post
                </Link>
                <Link href="/dashboard/video" className={buttonVariants({ variant: "secondary", size: "sm" })}>
                  <Clapperboard /> Video
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
