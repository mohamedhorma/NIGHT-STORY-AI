import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";
import type { Project, Team, TeamMember } from "./types";

export interface AppContext {
  supabase: Awaited<ReturnType<typeof createClient>>;
  user: { id: string; email?: string; display_name: string };
  membership: TeamMember | null;
  team: Team | null;
  project: Project | null;
}

/** Current user + their team (one active team per user). Cached per request. */
export const getContext = cache(async (): Promise<AppContext> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("users").select("display_name").eq("id", user.id).maybeSingle();
  const { data: membership } = await supabase
    .from("team_members")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle<TeamMember>();

  let team: Team | null = null;
  let project: Project | null = null;
  if (membership) {
    const [{ data: t }, { data: p }] = await Promise.all([
      supabase.from("teams").select("id,name,slug,description,logo_url,event_name,started_at,is_public,is_demo,owner_id,created_at").eq("id", membership.team_id).single<Team>(),
      supabase.from("projects").select("*").eq("team_id", membership.team_id).order("created_at").limit(1).maybeSingle<Project>(),
    ]);
    team = t;
    project = p;
  }

  return {
    supabase,
    user: { id: user.id, email: user.email, display_name: profile?.display_name ?? user.email?.split("@")[0] ?? "Night owl" },
    membership,
    team,
    project,
  };
});

/** Same as getContext but guarantees a team (redirects to onboarding otherwise). */
export async function requireTeam() {
  const ctx = await getContext();
  if (!ctx.team || !ctx.membership) redirect("/dashboard/team?onboarding=1");
  return ctx as AppContext & { team: Team; membership: TeamMember };
}

export const TEAM_PUBLIC_COLUMNS = "id,name,slug,description,logo_url,event_name,started_at,is_public,is_demo,owner_id,created_at";
