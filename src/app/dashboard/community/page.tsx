import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { getContext } from "@/lib/context";
import { CommunityFeed } from "@/components/community/feed";
import { Alert, PageHeader, buttonVariants } from "@/components/ui";

export const metadata: Metadata = { title: "Community" };

export default async function CommunityPage() {
  const { supabase, user, team } = await getContext();
  return (
    <>
      <PageHeader title="Community" description="Discover other teams' stories. React, comment, share — every interaction shown here is real.">
        {team?.is_public && (
          <Link href={`/teams/${team.slug}`} className={buttonVariants({ variant: "secondary" })}>
            <ExternalLink /> My public page
          </Link>
        )}
      </PageHeader>
      {team && !team.is_public && (
        <div className="mb-6">
          <Alert variant="info">Your team is private. Make it public in My Team to appear in the community.</Alert>
        </div>
      )}
      <CommunityFeed supabase={supabase} userId={user.id} myTeamId={team?.id} />
    </>
  );
}
