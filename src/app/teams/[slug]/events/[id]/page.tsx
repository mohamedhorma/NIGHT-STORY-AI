import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { SiteFooter, SiteNav } from "@/components/site-nav";
import { EventDetail } from "@/components/timeline/event-detail";
import { Interactions } from "@/components/community/interactions";
import { buttonVariants } from "@/components/ui";
import { supabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { loadActivities } from "@/lib/media";
import { loadInteractions } from "@/lib/interactions";

export const dynamic = "force-dynamic";

export default async function PublicEventPage({ params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params;
  if (!supabaseConfigured()) notFound();
  const supabase = await createClient();
  const { data: team } = await supabase.from("teams").select("id,name,slug").eq("slug", slug).maybeSingle();
  if (!team) notFound();
  const user = (await supabase.auth.getUser()).data.user;
  const all = await loadActivities(supabase, team.id, { ascending: true, publicOnly: true });
  const activity = all.find((a) => a.id === id);
  if (!activity) notFound();
  const i = (await loadInteractions(supabase, "activity", [id], user?.id ?? null)).get(id)!;

  return (
    <div className="bg-night min-h-dvh">
      <SiteNav signedIn={!!user} />
      <main id="main" className="mx-auto max-w-3xl space-y-6 px-4 py-10 sm:px-6">
        <Link href={`/teams/${team.slug}`} className={buttonVariants({ variant: "ghost", size: "sm" })}>
          <ArrowLeft /> {team.name}
        </Link>
        <EventDetail activity={activity}>
          <Interactions teamId={team.id} targetType="activity" targetId={id} {...i} userId={user?.id ?? null} />
        </EventDetail>
      </main>
      <SiteFooter />
    </div>
  );
}
