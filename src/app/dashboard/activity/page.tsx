import { CategoryIcon } from "@/components/category-icon";
import type { Metadata } from "next";
import Link from "next/link";
import { Inbox, Smartphone } from "lucide-react";
import { requireTeam } from "@/lib/context";
import { loadActivities } from "@/lib/media";
import { CATEGORIES, CATEGORY_KEYS, type Category } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { ActivityForm } from "@/components/activity/activity-form";
import { ActivityActions } from "@/components/activity/activity-actions";
import { ActivityRow } from "@/components/dashboard/bits";
import { LiveRefresher } from "@/components/dashboard/live-refresher";
import { Card, CardContent, CardHeader, CardTitle, EmptyState, PageHeader, buttonVariants } from "@/components/ui";

export const metadata: Metadata = { title: "Live Activity" };

export default async function ActivityPage({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const { c } = await searchParams;
  const filter = CATEGORY_KEYS.includes(c as Category) ? (c as Category) : null;
  const { supabase, team, membership } = await requireTeam();
  const [{ data: members }, activities] = await Promise.all([
    supabase.from("team_members").select("id,display_name").eq("team_id", team.id).order("created_at"),
    loadActivities(supabase, team.id, { limit: 200 }),
  ]);
  const shown = filter ? activities.filter((a) => a.category === filter) : activities;

  return (
    <>
      <LiveRefresher teamId={team.id} />
      <PageHeader title="Live Activity" description="The heart of your story. Log everything — the AI only tells what's recorded here.">
        <Link href="/dashboard/activity/quick" className={buttonVariants({ variant: "secondary" })}>
          <Smartphone /> Mobile quick log
        </Link>
      </PageHeader>

      <div className="grid gap-6 xl:grid-cols-[1.25fr_1fr]">
        <Card id="new" className="scroll-mt-20">
          <CardHeader>
            <CardTitle>Record an event</CardTitle>
          </CardHeader>
          <CardContent>
            <ActivityForm teamId={team.id} members={members ?? []} currentMemberId={membership.id} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Journal ({activities.length})</CardTitle>
            <nav aria-label="Filter by category" className="mt-2 flex flex-wrap gap-1.5">
              <Link href="/dashboard/activity" className={cn("rounded-full px-2.5 py-1 text-xs", !filter ? "bg-white/10 text-white" : "text-slate-400 hover:text-white")}>
                All
              </Link>
              {CATEGORY_KEYS.map((k) => (
                <Link key={k} href={`/dashboard/activity?c=${k}`} className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs", filter === k ? "bg-white/10 text-white" : "text-slate-400 hover:text-white")}>
                  <CategoryIcon category={k} /> {CATEGORIES[k].label}
                </Link>
              ))}
            </nav>
          </CardHeader>
          <CardContent className="max-h-[70vh] overflow-y-auto">
            {shown.length === 0 ? (
              <EmptyState icon={<Inbox />} title="Nothing logged here yet" />
            ) : (
              <ul className="-mx-3">
                {shown.map((a) => (
                  <li key={a.id} className="flex items-center">
                    <div className="min-w-0 flex-1">
                      <ActivityRow activity={a} href={`/dashboard/timeline/${a.id}`} />
                    </div>
                    <ActivityActions id={a.id} isPublic={a.is_public} />
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
