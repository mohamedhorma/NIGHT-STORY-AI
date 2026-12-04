import type { Metadata } from "next";
import { Activity, Bug, CheckCircle2, Clapperboard, Clock3, Megaphone, Rocket, Sparkles } from "lucide-react";
import { requireTeam } from "@/lib/context";
import { computeStats } from "@/lib/stats";
import { formatDuration } from "@/lib/utils";
import { StatCard } from "@/components/dashboard/bits";
import { ActivityOverTime, HorizontalBars } from "@/components/analytics/charts";
import { LiveRefresher } from "@/components/dashboard/live-refresher";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState, PageHeader, Progress } from "@/components/ui";

export const metadata: Metadata = { title: "Analytics" };

export default async function AnalyticsPage() {
  const { supabase, team, project } = await requireTeam();
  const [{ data: acts }, { data: members }, { data: posts }, { count: videos }, { count: stories }] = await Promise.all([
    supabase.from("activities").select("category,occurred_at,author_member_id,importance").eq("team_id", team.id),
    supabase.from("team_members").select("id,display_name").eq("team_id", team.id),
    supabase.from("generated_posts").select("status").eq("team_id", team.id),
    supabase.from("generated_videos").select("id", { count: "exact", head: true }).eq("team_id", team.id),
    supabase.from("ai_stories").select("id", { count: "exact", head: true }).eq("team_id", team.id),
  ]);
  const s = computeStats(acts ?? [], members ?? [], team.started_at);
  const postCount = posts?.length ?? 0;
  const approved = (posts ?? []).filter((p) => p.status === "approved" || p.status === "published").length;
  const published = (posts ?? []).filter((p) => p.status === "published").length;

  return (
    <>
      <LiveRefresher teamId={team.id} />
      <PageHeader title="Analytics" description="Real numbers from your recorded activity. Nothing estimated, nothing simulated." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Events recorded" value={s.events} icon={Activity} />
        <StatCard label="Tasks completed" value={s.tasksDone} icon={CheckCircle2} accent="green" />
        <StatCard label="Features built" value={s.featuresBuilt} icon={Rocket} accent="cyan" />
        <StatCard label="Bugs fixed" value={`${s.bugsFixed}/${s.bugsFound}`} icon={Bug} accent="pink" hint="fixed / found" />
        <StatCard label="Publications generated" value={postCount} icon={Megaphone} hint={`${approved} human-approved · ${published} published`} />
        <StatCard label="AI stories" value={stories ?? 0} icon={Sparkles} accent="cyan" />
        <StatCard label="Videos created" value={videos ?? 0} icon={Clapperboard} accent="pink" />
        <StatCard label="Time elapsed" value={formatDuration(s.elapsedMs)} icon={Clock3} accent="green" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Activity over time</CardTitle>
            <CardDescription>Events recorded per hour</CardDescription>
          </CardHeader>
          <CardContent>{s.byHour.length ? <ActivityOverTime data={s.byHour} /> : <EmptyState title="No events yet" />}</CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Events by category</CardTitle>
          </CardHeader>
          <CardContent>
            {s.byCategory.length ? (
              <HorizontalBars label="Events by category" unit="events" data={s.byCategory.sort((a, b) => b.count - a.count).map((c) => ({ name: c.label, count: c.count }))} />
            ) : (
              <EmptyState title="No events yet" />
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Member activity</CardTitle>
            <CardDescription>Events authored per member</CardDescription>
          </CardHeader>
          <CardContent>
            <HorizontalBars label="Events per member" unit="events" data={s.byMember.map((m) => ({ name: m.name, count: m.count }))} />
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Overall progress</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-6 sm:grid-cols-3">
            <div>
              <p className="mb-2 text-sm text-slate-400">Project (declared by team)</p>
              <Progress value={project?.progress ?? 0} label="Project progress" />
              <p className="mt-1 text-sm text-white">{project?.progress ?? 0}%</p>
            </div>
            <div>
              <p className="mb-2 text-sm text-slate-400">Bugs resolved</p>
              <Progress value={s.bugsFound ? (s.bugsFixed / s.bugsFound) * 100 : 0} label="Bugs resolved" />
              <p className="mt-1 text-sm text-white">{s.bugsFound ? Math.round((s.bugsFixed / s.bugsFound) * 100) : 0}% ({s.openBugs} open)</p>
            </div>
            <div>
              <p className="mb-2 text-sm text-slate-400">Content validated by humans</p>
              <Progress value={postCount ? (approved / postCount) * 100 : 0} label="Content approved" />
              <p className="mt-1 text-sm text-white">
                {approved}/{postCount}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
