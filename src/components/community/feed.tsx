import Link from "next/link";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Activity, Flag, Newspaper, Users } from "lucide-react";
import { loadKeyMoments, loadPublicPosts, loadPublicTeams } from "@/lib/community";
import { loadInteractions } from "@/lib/interactions";
import { signPaths } from "@/lib/media";
import { PLATFORMS } from "@/lib/constants";
import { formatDateTime, timeAgo } from "@/lib/utils";
import { CATEGORIES } from "@/lib/constants";
import { CategoryBadge } from "@/components/dashboard/bits";
import { CategoryIcon } from "@/components/category-icon";
import { MediaThumbs } from "@/components/activity/media-thumbs";
import { Avatar, Badge, Card, EmptyState } from "@/components/ui";
import { Interactions } from "./interactions";
import { PostVisualPreview } from "@/components/content/post-visual";

export async function CommunityFeed({ supabase, userId, myTeamId }: { supabase: SupabaseClient; userId: string | null; myTeamId?: string }) {
  const [teams, posts, moments] = await Promise.all([loadPublicTeams(supabase), loadPublicPosts(supabase, 24), loadKeyMoments(supabase, 12)]);
  const [interactions, momentInteractions, logos] = await Promise.all([
    loadInteractions(supabase, "post", posts.map((p) => p.id), userId),
    loadInteractions(supabase, "activity", moments.map((m) => m.id), userId),
    signPaths(supabase, teams.map((t) => t.logo_url ?? "")),
  ]);

  return (
    <div className="grid gap-8 xl:grid-cols-[1fr_360px]">
      <div className="space-y-10">
      <section aria-labelledby="highlights">
        <h2 id="highlights" className="mb-1 font-[family-name:var(--font-display)] text-xl font-semibold text-white">
          Highlights from the night
        </h2>
        <p className="mb-4 text-sm text-slate-400">Events the teams marked as critical, with the photos they attached.</p>
        {moments.length === 0 ? (
          <EmptyState icon={<Flag />} title="No key moments yet">
            Public events logged with “Critical” importance appear here.
          </EmptyState>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {moments.map((m) => {
              const i = momentInteractions.get(m.id)!;
              const href = `/teams/${m.team.slug}/events/${m.id}`;
              const cover = m.media.find((x) => x.media_type === "image" && x.url);
              const rest = m.media.filter((x) => x.id !== cover?.id);
              return (
                <Card key={m.id} className="overflow-hidden">
                  <Link href={href} className="block" aria-label={`Open event: ${m.title}`}>
                    {cover ? (
                      <img src={cover.url} alt={`${m.title} — photo`} loading="lazy" className="aspect-video w-full object-cover" />
                    ) : (
                      <span className="flex aspect-[16/6] w-full items-center justify-center" style={{ background: `${CATEGORIES[m.category].color}14` }} title="No photo attached" aria-hidden>
                        <CategoryIcon category={m.category} tinted className="h-8 w-8 opacity-70" />
                      </span>
                    )}
                  </Link>
                  <div className="space-y-3 p-4">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <Link href={`/teams/${m.team.slug}`} className="font-medium text-white hover:underline">
                        {m.team.name}
                      </Link>
                      {m.team.is_demo && <Badge variant="warning">DEMO</Badge>}
                      <CategoryBadge category={m.category} />
                      <span>{formatDateTime(m.occurred_at)}</span>
                    </div>
                    <Link href={href} className="block font-semibold text-white hover:underline">
                      {m.title}
                    </Link>
                    {m.description && <p className="line-clamp-3 text-sm text-slate-300">{m.description}</p>}
                    {m.author && <p className="text-xs text-slate-500">Logged by {m.author.display_name}</p>}
                    <MediaThumbs media={rest} title={m.title} size="sm" />
                    <Interactions teamId={m.team_id} targetType="activity" targetId={m.id} {...i} userId={userId} shareUrl={href} />
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <section aria-labelledby="publications">
        <h2 id="publications" className="mb-4 font-[family-name:var(--font-display)] text-xl font-semibold text-white">
          Publications
        </h2>
        {posts.length === 0 ? (
          <EmptyState icon={<Newspaper />} title="No public publications yet">
            Teams choose what to share: only human-approved posts appear here.
          </EmptyState>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {posts.map((p) => {
              const i = interactions.get(p.id)!;
              return (
                <Card key={p.id} className="overflow-hidden">
                  <PostVisualPreview visual={p.visual} teamName={p.team.name} aspect="16/9" className="rounded-none" />
                  <div className="space-y-3 p-4">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <Link href={`/teams/${p.team.slug}`} className="font-medium text-white hover:underline">
                        {p.team.name}
                      </Link>
                      {p.team.is_demo && <Badge variant="warning">DEMO</Badge>}
                      <Badge variant="cyan">{PLATFORMS[p.platform].label}</Badge>
                      <span>{timeAgo(p.created_at)}</span>
                    </div>
                    <p className="font-semibold text-white">{p.title}</p>
                    <p className="line-clamp-4 whitespace-pre-wrap text-sm text-slate-300">{p.body}</p>
                    <Interactions teamId={p.team_id} targetType="post" targetId={p.id} {...i} userId={userId} shareUrl={`/teams/${p.team.slug}`} />
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>
      </div>

      <aside aria-labelledby="teams">
        <h2 id="teams" className="mb-4 font-[family-name:var(--font-display)] text-xl font-semibold text-white">
          Teams telling their story
        </h2>
        {teams.length === 0 ? (
          <EmptyState icon={<Users />} title="No public teams yet" />
        ) : (
          <ul className="space-y-2">
            {teams.map((t) => (
              <li key={t.id}>
                <Link href={`/teams/${t.slug}`} className="glass flex items-center gap-3 rounded-2xl p-3 transition hover:border-white/20">
                  <Avatar name={t.name} src={t.logo_url ? logos.get(t.logo_url) : null} className="h-11 w-11" />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 truncate font-medium text-white">
                      {t.name} {t.is_demo && <Badge variant="warning">DEMO</Badge>}
                      {t.id === myTeamId && <Badge variant="success">you</Badge>}
                    </p>
                    <p className="flex gap-3 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Activity className="h-3 w-3" /> {t.activityCount} events
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3 w-3" /> {t.memberCount}
                      </span>
                      {t.lastActivityAt && <span>{timeAgo(t.lastActivityAt)}</span>}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </aside>
    </div>
  );
}
