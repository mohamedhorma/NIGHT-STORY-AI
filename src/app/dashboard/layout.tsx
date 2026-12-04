import { DashboardShell } from "@/components/dashboard/shell";
import { ConfigRequired } from "@/components/config-required";
import { supabaseConfigured } from "@/lib/env";
import { getContext } from "@/lib/context";
import type { NotificationRow } from "@/lib/types";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  if (!supabaseConfigured()) {
    return (
      <div className="bg-night flex min-h-dvh items-center justify-center p-6">
        <div className="max-w-xl">
          <ConfigRequired service="Supabase (database, auth, storage)" vars={["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"]} />
        </div>
      </div>
    );
  }
  const { supabase, user, team } = await getContext();
  const { data: notifications } = await supabase
    .from("notifications")
    .select("id,type,title,body,link,read_at,created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(15);

  return (
    <DashboardShell userName={user.display_name} teamName={team?.name ?? null} isDemo={!!team?.is_demo} notifications={(notifications ?? []) as NotificationRow[]}>
      {children}
    </DashboardShell>
  );
}
