import type { Metadata } from "next";
import { SiteFooter, SiteNav } from "@/components/site-nav";
import { CommunityFeed } from "@/components/community/feed";
import { ConfigRequired } from "@/components/config-required";
import { supabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Explore the live stories" };
export const dynamic = "force-dynamic";

export default async function ExplorePage() {
  const configured = supabaseConfigured();
  const supabase = configured ? await createClient() : null;
  const user = supabase ? (await supabase.auth.getUser()).data.user : null;
  return (
    <div className="bg-night min-h-dvh">
      <SiteNav signedIn={!!user} />
      <main id="main" className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <h1 className="font-[family-name:var(--font-display)] text-4xl font-bold text-white">
          Explore the <span className="text-gradient">live stories</span>
        </h1>
        <p className="mb-8 mt-2 text-slate-400">What's happening right now in teams' hackathon nights.</p>
        {supabase ? <CommunityFeed supabase={supabase} userId={user?.id ?? null} /> : <ConfigRequired service="Supabase" vars={["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"]} />}
      </main>
      <SiteFooter />
    </div>
  );
}
