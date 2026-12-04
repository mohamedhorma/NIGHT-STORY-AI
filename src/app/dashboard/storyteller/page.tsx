import type { Metadata } from "next";
import { requireTeam } from "@/lib/context";
import { aiConfigured } from "@/lib/env";
import { PageHeader } from "@/components/ui";
import { ConfigRequired } from "@/components/config-required";
import { StoryStudio } from "@/components/ai/story-studio";
import type { AiStory } from "@/lib/types";

export const metadata: Metadata = { title: "AI Storyteller" };

export default async function StorytellerPage() {
  const { supabase, team } = await requireTeam();
  const [{ data: stories }, { count }] = await Promise.all([
    supabase.from("ai_stories").select("*").eq("team_id", team.id).order("created_at", { ascending: false }).limit(50),
    supabase.from("activities").select("id", { count: "exact", head: true }).eq("team_id", team.id),
  ]);
  const ready = aiConfigured();
  return (
    <>
      <PageHeader title="AI Storyteller" description="Turn your recorded events into summaries, chronicles and the full narrative of your night." />
      {!ready && (
        <div className="mb-6">
          <ConfigRequired service="AI provider (OpenAI)" vars={["OPENAI_API_KEY"]} />
        </div>
      )}
      <StoryStudio stories={(stories ?? []) as AiStory[]} aiReady={ready} eventCount={count ?? 0} />
    </>
  );
}
