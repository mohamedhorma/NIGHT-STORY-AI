import type { Metadata } from "next";
import { requireTeam } from "@/lib/context";
import { ActivityForm } from "@/components/activity/activity-form";
import { Card, CardContent } from "@/components/ui";

export const metadata: Metadata = { title: "Quick log" };

/** Mobile-first quick entry: big touch targets, camera capture, one screen. */
export default async function QuickLogPage() {
  const { supabase, team, membership } = await requireTeam();
  const { data: members } = await supabase.from("team_members").select("id,display_name").eq("team_id", team.id).order("created_at");
  return (
    <div className="mx-auto max-w-md">
      <h1 className="mb-1 font-[family-name:var(--font-display)] text-2xl font-bold text-white">Quick log</h1>
      <p className="mb-4 text-sm text-slate-400">Snap it, title it, send it. Add this page to your home screen.</p>
      <Card>
        <CardContent className="pt-5">
          <ActivityForm compact teamId={team.id} members={members ?? []} currentMemberId={membership.id} />
        </CardContent>
      </Card>
    </div>
  );
}
