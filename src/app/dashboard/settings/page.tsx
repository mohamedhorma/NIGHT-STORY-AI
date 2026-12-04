import type { Metadata } from "next";
import { CheckCircle2, CircleDashed } from "lucide-react";
import { requireTeam } from "@/lib/context";
import { integrationStatus } from "@/lib/env";
import { AutomationForm, ProfileForm } from "@/components/settings/automation-form";
import { SeedPanel } from "@/components/settings/seed-panel";
import { Card, CardContent, CardHeader, CardTitle, PageHeader } from "@/components/ui";
import type { AutomationSettings } from "@/lib/types";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { supabase, team, user, membership } = await requireTeam();
  const { data } = await supabase.from("automation_settings").select("*").eq("team_id", team.id).single();
  const st = integrationStatus();
  const showSeed = process.env.NODE_ENV !== "production" && ["owner", "admin"].includes(membership.role);
  const rows = [
    { name: "Supabase (DB, Auth, Storage, Realtime)", ok: st.supabase, detail: "NEXT_PUBLIC_SUPABASE_URL / ANON_KEY" },
    { name: `AI provider: ${st.aiProvider}`, ok: st.ai, detail: st.ai ? `model ${st.aiModel}` : "OPENAI_API_KEY missing" },
    { name: "Voice-over (TTS)", ok: st.voice, detail: st.voice ? "enabled" : "OPENAI_TTS_VOICE + OPENAI_API_KEY" },
    { name: "Video export", ok: true, detail: "Browser export (Canvas + MediaRecorder); MP4 via `npm run render:video` (Remotion + FFmpeg)" },
    { name: "Social networks", ok: false, detail: "Not connected by design — export & copy, human-validated" },
  ];
  return (
    <>
      <PageHeader title="Settings" description="Automation rules, integrations and profile." />
      {showSeed && (
        <div className="mb-6">
          <SeedPanel />
        </div>
      )}
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        {data ? <AutomationForm initial={data as AutomationSettings} aiReady={st.ai} /> : <p className="text-slate-400">Automation settings unavailable.</p>}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Integrations status</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3">
                {rows.map((r) => (
                  <li key={r.name} className="flex items-start gap-3">
                    {r.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-400" aria-label="configured" /> : <CircleDashed className="mt-0.5 h-4 w-4 text-amber-400" aria-label="not configured" />}
                    <div>
                      <p className="text-sm text-white">{r.name}</p>
                      <p className="text-xs text-slate-500">{r.detail}</p>
                    </div>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs text-slate-500">Secret keys live only on the server and are never sent to the browser.</p>
            </CardContent>
          </Card>
          <ProfileForm name={user.display_name} />
        </div>
      </div>
    </>
  );
}
