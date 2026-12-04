import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Activity, Bug, Clock3, History, Rocket } from "lucide-react";
import { SiteFooter, SiteNav } from "@/components/site-nav";
import { Timeline } from "@/components/timeline/timeline";
import { Interactions } from "@/components/community/interactions";
import { Markdown } from "@/components/ai/markdown";
import { PostVisualPreview } from "@/components/content/post-visual";
import { StatCard } from "@/components/dashboard/bits";
import { Avatar, Badge, Card, CardContent, CardHeader, CardTitle, EmptyState, Progress } from "@/components/ui";
import { supabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { TEAM_PUBLIC_COLUMNS } from "@/lib/context";
import { loadActivities, signPaths } from "@/lib/media";
import { loadInteractions } from "@/lib/interactions";
import { loadPublicPosts } from "@/lib/community";
import { computeStats } from "@/lib/stats";
import { PLATFORMS, STORY_KINDS } from "@/lib/constants";
import { formatDuration } from "@/lib/utils";
import type { AiStory, GeneratedVideo, Project, Team, TeamMember } from "@/lib/types";

export const dynamic = "force-dynamic";

async function loadTeam(slug: string) {
  if (!supabaseConfigured()) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("teams").select(TEAM_PUBLIC_COLUMNS).eq("slug", slug).maybeSingle();
  return data ? { supabase, team: data as unknown as Team } : null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const r = await loadTeam(slug);
  return r ? { title: `${r.team.name} — live story`, description: r.team.description ?? undefined } : { title: "Team not found" };
}

export default async function PublicTeamPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const r = await loadTeam(slug);
  if (!r) notFound();
  const { supabase, team } = r;
  const user = (await supabase.auth.getUser()).data.user;

  // RLS returns only public rows to non-members.
  const [activities, { data: members }, { data: project }, { data: stories }, posts, { data: videos }] = await Promise.all([
    loadActivities(supabase, team.id, { ascending: true, publicOnly: true }),
    supabase.from("team_members").select("id,display_name,job_title,role,avatar_url").eq("team_id", team.id).order("created_at"),
    supabase.from("projects").select("*").eq("team_id", team.id).order("created_at").limit(1).maybeSingle(),
    supabase.from("ai_stories").select("*").eq("team_id", team.id).eq("is_public", true).eq("status", "approved").order("created_at", { ascending: false }).limit(5),
    loadPublicPosts(supabase, 12, team.id),
    supabase.from("generated_videos").select("*").eq("team_id", team.id).eq("is_public", true).eq("status", "approved").not("storage_path", "is", null).order("created_at", { ascending: false }).limit(4),
  ]);
  const stats = computeStats(activities, (members ?? []) as TeamMember[], team.started_at);
  const [postInteractions, storyInteractions, urls] = await Promise.all([
    loadInteractions(supabase, "post", posts.map((p) => p.id), user?.id ?? null),
    loadInteractions(supabase, "story", (stories ?? []).map((s) => s.id), user?.id ?? null),
    signPaths(supabase, [team.logo_url ?? "", ...((videos ?? []) as GeneratedVideo[]).map((v) => v.storage_path ?? "")]),
  ]);
  const p = project as Project | null;

  return (
    <div className="bg-night min-h-dvh">
      <SiteNav signedIn={!!user} />
      <main id="main" className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <header className="mb-10 flex flex-col gap-6 sm:flex-row sm:items-center">
          <Avatar name={team.name} src={team.logo_url ? urls.get(team.logo_url) : null} className="h-20 w-20 text-2xl" />
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold text-white sm:text-4xl">{team.name}</h1>
              {team.is_demo && <Badge variant="warning">DEMO DATA</Badge>}
              <Badge variant="cyan">{team.event_name}</Badge>
            </div>
            {team.description && <p className="mt-2 max-w-2xl text-slate-300">{team.description}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              {(members ?? []).map((m) => (
                <span key={m.id} className="inline-flex items-center gap-2 rounded-full bg-white/5 py-1 pl-1 pr-3 text-xs text-slate-300">
                  <Avatar name={m.display_name} className="h-6 w-6 text-[9px]" /> {m.display_name}
                  {m.job_title && <span className="text-slate-500">· {m.job_title}</span>}
                </span>
              ))}
            </div>
          </div>
        </header>

        <div className="mb-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Public events" value={stats.events} icon={Activity} />
          <StatCard label="Features built" value={stats.featuresBuilt} icon={Rocket} accent="cyan" />
          <StatCard label="Bugs fixed" value={stats.bugsFixed} icon={Bug} accent="pink" />
          <StatCard label="Adventure time" value={formatDuration(stats.elapsedMs)} icon={Clock3} accent="green" />
        </div>

        {p && (
          <Card className="mb-10">
            <CardHeader>
              <CardTitle>The project: {p.name}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {p.description && <p className="text-slate-300">{p.description}</p>}
              <Progress value={p.progress} label="Project progress" />
              <p className="text-xs text-slate-500">{p.progress}% complete (declared by the team)</p>
            </CardContent>
          </Card>
        )}

        {((videos ?? []) as GeneratedVideo[]).length > 0 && (
          <section className="mb-10">
            <h2 className="mb-4 font-[family-name:var(--font-display)] text-2xl font-bold text-white">Recap videos</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {((videos ?? []) as GeneratedVideo[]).map((v) => (
                <Card key={v.id} className="overflow-hidden">
                  <video src={urls.get(v.storage_path!)} controls preload="metadata" className="max-h-[520px] w-full bg-black" />
                  <p className="p-3 text-sm text-white">{v.title}</p>
                </Card>
              ))}
            </div>
          </section>
        )}

        {(stories ?? []).length > 0 && (
          <section className="mb-10 space-y-4">
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-white">The story so far</h2>
            {((stories ?? []) as AiStory[]).map((s) => (
              <Card key={s.id}>
                <CardHeader>
                  <Badge variant="muted" className="w-fit">
                    {STORY_KINDS[s.kind]?.label}
                  </Badge>
                  <CardTitle className="text-xl">{s.title}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Markdown text={s.content} />
                  <Interactions teamId={team.id} targetType="story" targetId={s.id} {...storyInteractions.get(s.id)!} userId={user?.id ?? null} />
                </CardContent>
              </Card>
            ))}
          </section>
        )}

        {posts.length > 0 && (
          <section className="mb-10">
            <h2 className="mb-4 font-[family-name:var(--font-display)] text-2xl font-bold text-white">Publications</h2>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {posts.map((post) => (
                <Card key={post.id} className="overflow-hidden">
                  <PostVisualPreview visual={post.visual} teamName={team.name} aspect="16/9" className="rounded-none" />
                  <div className="space-y-2 p-4">
                    <Badge variant="cyan">{PLATFORMS[post.platform].label}</Badge>
                    <p className="font-semibold text-white">{post.title}</p>
                    <p className="line-clamp-5 whitespace-pre-wrap text-sm text-slate-300">{post.body}</p>
                    <p className="text-xs text-cyan-300">{post.hashtags.map((h) => `#${h}`).join(" ")}</p>
                    <Interactions teamId={team.id} targetType="post" targetId={post.id} {...postInteractions.get(post.id)!} userId={user?.id ?? null} />
                  </div>
                </Card>
              ))}
            </div>
          </section>
        )}

        <section>
          <h2 className="mb-6 font-[family-name:var(--font-display)] text-2xl font-bold text-white">Live timeline</h2>
          {activities.length === 0 ? <EmptyState icon={<History />} title="No public events yet" /> : <Timeline activities={activities} hrefFor={(id) => `/teams/${team.slug}/events/${id}`} />}
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
