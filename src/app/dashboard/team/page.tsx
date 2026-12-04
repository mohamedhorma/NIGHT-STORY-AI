import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { getContext } from "@/lib/context";
import { signPaths } from "@/lib/media";
import { PageHeader, buttonVariants } from "@/components/ui";
import { Onboarding } from "@/components/team/onboarding";
import { MembersPanel, ProjectForm, TeamForm } from "@/components/team/team-forms";
import type { TeamMember } from "@/lib/types";

export const metadata: Metadata = { title: "My Team" };

export default async function TeamPage() {
  const { supabase, team, project, membership, user } = await getContext();
  if (!team || !membership) {
    return (
      <>
        <PageHeader title="Welcome to NIGHT STORY AI" description="Create your team or join one to start telling your story." />
        <Onboarding />
      </>
    );
  }
  const { data: members } = await supabase.from("team_members").select("*").eq("team_id", team.id).order("created_at");
  const canEdit = membership.role === "owner" || membership.role === "admin";
  const logo = team.logo_url ? (await signPaths(supabase, [team.logo_url])).get(team.logo_url) ?? null : null;

  return (
    <>
      <PageHeader title="My Team" description="Who's writing this story — and what they're building.">
        {team.is_public && (
          <Link href={`/teams/${team.slug}`} className={buttonVariants({ variant: "secondary" })}>
            <ExternalLink /> Public page
          </Link>
        )}
      </PageHeader>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <TeamForm team={team} logoUrl={logo} canEdit={canEdit} />
          {project && <ProjectForm project={project} />}
        </div>
        <MembersPanel members={(members ?? []) as TeamMember[]} canEdit={canEdit} currentUserId={user.id} />
      </div>
    </>
  );
}
