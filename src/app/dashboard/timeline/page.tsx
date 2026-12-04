import type { Metadata } from "next";
import Link from "next/link";
import { History, Plus } from "lucide-react";
import { requireTeam } from "@/lib/context";
import { loadActivities } from "@/lib/media";
import { Timeline } from "@/components/timeline/timeline";
import { LiveRefresher } from "@/components/dashboard/live-refresher";
import { EmptyState, PageHeader, buttonVariants } from "@/components/ui";

export const metadata: Metadata = { title: "Timeline" };

export default async function TimelinePage() {
  const { supabase, team } = await requireTeam();
  const activities = await loadActivities(supabase, team.id, { ascending: true });
  return (
    <>
      <LiveRefresher teamId={team.id} />
      <PageHeader title="Live Timeline" description="Your adventure, in order. Updates in real time as teammates log events.">
        <Link href="/dashboard/activity#new" className={buttonVariants()}>
          <Plus /> Add event
        </Link>
      </PageHeader>
      {activities.length === 0 ? <EmptyState icon={<History />} title="The timeline is empty" /> : <Timeline activities={activities} hrefFor={(id) => `/dashboard/timeline/${id}`} />}
    </>
  );
}
