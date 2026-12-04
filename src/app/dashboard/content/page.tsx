import type { Metadata } from "next";
import { requireTeam } from "@/lib/context";
import { aiConfigured } from "@/lib/env";
import { loadActivities } from "@/lib/media";
import { PageHeader } from "@/components/ui";
import { ConfigRequired } from "@/components/config-required";
import { ContentStudio } from "@/components/content/content-studio";
import type { GeneratedPost, Template } from "@/lib/types";

export const metadata: Metadata = { title: "Content Studio" };

export default async function ContentPage({ searchParams }: { searchParams: Promise<{ event?: string }> }) {
  const { event } = await searchParams;
  const { supabase, team } = await requireTeam();
  const [{ data: posts }, activities, { data: templates }] = await Promise.all([
    supabase.from("generated_posts").select("*").eq("team_id", team.id).order("created_at", { ascending: false }).limit(100),
    loadActivities(supabase, team.id, { limit: 200 }),
    supabase.from("templates").select("*").order("created_at"),
  ]);
  const ready = aiConfigured();
  return (
    <>
      <PageHeader title="Content Studio" description="Instagram, TikTok, LinkedIn and X content from your real events — with human validation before anything goes out." />
      {!ready && (
        <div className="mb-6">
          <ConfigRequired service="AI provider (OpenAI)" vars={["OPENAI_API_KEY"]}>
            Existing drafts stay editable and exportable.
          </ConfigRequired>
        </div>
      )}
      <ContentStudio
        posts={(posts ?? []) as GeneratedPost[]}
        events={activities.map((a) => ({ id: a.id, title: a.title, category: a.category, occurred_at: a.occurred_at, imageUrl: a.media.find((m) => m.media_type === "image")?.url ?? null }))}
        templates={(templates ?? []) as Template[]}
        teamName={team.name}
        aiReady={ready}
        preselectedEvent={event}
      />
    </>
  );
}
