import type { Metadata } from "next";
import { requireTeam } from "@/lib/context";
import { aiConfigured, voiceConfigured } from "@/lib/env";
import { loadActivities, signPaths } from "@/lib/media";
import { PageHeader } from "@/components/ui";
import { VideoStudio, type VideoWithUrls } from "@/components/video/video-studio";
import type { GeneratedVideo } from "@/lib/types";

export const metadata: Metadata = { title: "Video Studio" };

export default async function VideoPage() {
  const { supabase, team } = await requireTeam();
  const [{ data: rows }, activities] = await Promise.all([
    supabase.from("generated_videos").select("*").eq("team_id", team.id).order("created_at", { ascending: false }).limit(30),
    loadActivities(supabase, team.id, { ascending: true }),
  ]);
  const videos = (rows ?? []) as GeneratedVideo[];
  const urls = await signPaths(
    supabase,
    videos.flatMap((v) => [v.voiceover_path ?? "", v.storage_path ?? "", ...v.scenes.map((s) => s.mediaPath ?? "")]),
  );
  const withUrls: VideoWithUrls[] = videos.map((v) => ({
    ...v,
    scenes: v.scenes.map((s) => ({ ...s, mediaUrl: s.mediaPath ? (urls.get(s.mediaPath) ?? null) : null })),
    voiceUrl: v.voiceover_path ? (urls.get(v.voiceover_path) ?? null) : null,
    renderUrl: v.storage_path ? (urls.get(v.storage_path) ?? null) : null,
  }));

  return (
    <>
      <PageHeader title="AI Video Studio" description="Select events, generate a scenario, preview with Remotion, export 9:16, 1:1 or 16:9 recap videos." />
      <VideoStudio
        videos={withUrls}
        events={activities.map((a) => ({ id: a.id, title: a.title, category: a.category, occurred_at: a.occurred_at, hasMedia: a.media.length > 0 }))}
        teamId={team.id}
        teamName={team.name}
        aiReady={aiConfigured()}
        voiceReady={voiceConfigured()}
      />
    </>
  );
}
