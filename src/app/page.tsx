import Link from "next/link";
import {
  Activity,
  BarChart3,
  Bot,
  Clapperboard,
  Clock3,
  Megaphone,
  ShieldCheck,
  Sparkles,
  Users,
  Workflow,
  Globe2,
  PenLine,
  CheckCheck,
  Share2,
  Camera,
} from "lucide-react";
import { Gallery } from "@/components/landing/gallery";
import { SiteFooter, SiteNav } from "@/components/site-nav";
import { StoryMachine } from "@/components/landing/story-machine";
import { buttonVariants } from "@/components/ui";
import { getPublicGallery, getPublicStats, getSessionUser } from "@/lib/public-data";
import { Reveal } from "@/components/landing/reveal";

export const revalidate = 60;

const FEATURES = [
  { icon: Activity, title: "Live Activity Tracker", text: "Ideas, bugs, fixes, victories, fun moments — logged in seconds, from a laptop or a phone, with photos and videos." },
  { icon: Bot, title: "AI Storyteller", text: "Summaries, chronicles, problem-solving stories and the full narrative of your night, in 6 writing styles." },
  { icon: Megaphone, title: "Content Generator", text: "Instagram posts, stories & reels, TikTok scripts, LinkedIn updates, X threads — with hashtags and visuals." },
  { icon: Clapperboard, title: "AI Video Studio", text: "Pick events, get a script, preview with Remotion, export 9:16, 1:1 or 16:9 recap videos with titles and subtitles." },
  { icon: Clock3, title: "Live Timeline", text: "An interactive, real-time chronology of your adventure. Every event has its own page." },
  { icon: Users, title: "Community", text: "Public team pages, reactions and comments. Only real interactions — nothing simulated." },
  { icon: BarChart3, title: "Analytics", text: "Events, bugs fixed, member activity, time elapsed and project progress, live." },
  { icon: Workflow, title: "Automation Center", text: "Watch categories, auto-draft stories, periodic summaries — always with human validation before publishing." },
];

const STEPS = [
  { icon: PenLine, title: "Log", text: "A teammate records an event: “Bug fixed at 01:47”." },
  { icon: Sparkles, title: "AI writes", text: "The storyteller drafts a story and a post — only from recorded facts." },
  { icon: CheckCheck, title: "You validate", text: "Edit, approve or reject. Nothing is published without a human." },
  { icon: Share2, title: "Share", text: "Copy, download visuals, export videos — or show it on your public page." },
];

export default async function LandingPage() {
  const [stats, user, photos] = await Promise.all([getPublicStats(), getSessionUser(), getPublicGallery(12)]);

  const statItems = [
    { label: "Teams telling their story", value: stats?.teams },
    { label: "Events recorded", value: stats?.activities },
    { label: "Posts generated", value: stats?.posts },
    { label: "Bugs defeated", value: stats?.bugs_fixed },
  ];

  return (
    <div className="bg-night min-h-dvh">
      <SiteNav signedIn={!!user} />
      <main id="main">
        {/* HERO */}
        <section className="relative overflow-hidden">
          <div className="stars pointer-events-none absolute inset-0 opacity-60" />
          <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-4 pb-20 pt-16 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:pt-24">
            <Reveal>
              <span className="inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-violet-500/10 px-3 py-1 text-xs font-medium text-violet-200">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-cyan-400" />
                CAPCOD challenge · Automated making-of
              </span>
              <h1 className="mt-6 font-[family-name:var(--font-display)] text-5xl font-bold leading-[1.02] tracking-tight text-white sm:text-6xl lg:text-7xl">
                Every challenge
                <br />
                has a <span className="text-gradient">story.</span>
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-300">
                NIGHT STORY AI turns your hackathon into a digital story — in real time. Log what happens, and AI writes the making-of: posts, stories,
                reels, threads, recap videos and a live timeline your community wants to follow.
              </p>
              <p className="mt-3 text-sm text-slate-400">Let AI tell yours. Faithfully — it never invents what didn’t happen.</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href={user ? "/dashboard" : "/signup"} className={buttonVariants({ size: "lg" })}>
                  <Sparkles /> Start your story
                </Link>
                <Link href="/explore" className={buttonVariants({ size: "lg", variant: "secondary" })}>
                  <Globe2 /> Explore the live story
                </Link>
              </div>
            </Reveal>
            <Reveal delay={0.15}>
              <StoryMachine />
            </Reveal>
          </div>
        </section>

        {/* STATS — real data only */}
        <section aria-labelledby="stats-title" className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 id="stats-title" className="sr-only">
            Adventure statistics
          </h2>
          <div className="glass grid grid-cols-2 divide-white/5 rounded-3xl lg:grid-cols-4 lg:divide-x">
            {statItems.map((s) => (
              <div key={s.label} className="p-6 text-center sm:p-8">
                <p className="font-[family-name:var(--font-display)] text-4xl font-bold text-white">{s.value ?? "—"}</p>
                <p className="mt-1 text-sm text-slate-400">{s.label}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-center text-xs text-slate-500">
            {stats ? "Live figures from the platform database (demo data excluded)." : "Live statistics appear once the database is configured."}
          </p>
        </section>

        {/* BEHIND THE SCENES — photos attached to public events, loaded from the database */}
        <section aria-labelledby="bts-title" className="mx-auto max-w-7xl px-4 pt-24 sm:px-6">
          <Reveal className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-200">
                <Camera className="h-3.5 w-3.5" /> Behind the scenes
              </span>
              <h2 id="bts-title" className="mt-4 font-[family-name:var(--font-display)] text-3xl font-bold text-white sm:text-4xl">
                Our own making-of, <span className="text-gradient">for real.</span>
              </h2>
              <p className="mt-3 text-slate-400">
                The latest photos teams attached to their public events. Each one opens the event it belongs to.
              </p>
            </div>
          </Reveal>
          <Gallery photos={photos} />
        </section>

        {/* HOW */}
        <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
          <Reveal className="mx-auto max-w-2xl text-center">
            <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold text-white sm:text-4xl">From a log line to a story</h2>
            <p className="mt-3 text-slate-400">The event-driven pipeline behind every post.</p>
          </Reveal>
          <div className="mt-12 grid gap-4 md:grid-cols-4">
            {STEPS.map((s, i) => (
              <Reveal key={s.title} delay={i * 0.08}>
                <div className="glass relative h-full rounded-2xl p-6">
                  <span className="absolute right-5 top-4 font-mono text-xs text-slate-600">0{i + 1}</span>
                  <s.icon className="h-6 w-6 text-cyan-300" />
                  <p className="mt-4 font-semibold text-white">{s.title}</p>
                  <p className="mt-1 text-sm text-slate-400">{s.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* FEATURES */}
        <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6">
          <Reveal className="mx-auto max-w-2xl text-center">
            <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold text-white sm:text-4xl">Your whole making-of, automated</h2>
          </Reveal>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f, i) => (
              <Reveal key={f.title} delay={(i % 4) * 0.06}>
                <div className="glass group h-full rounded-2xl p-6 transition hover:-translate-y-1 hover:border-violet-400/30">
                  <span className="inline-flex rounded-xl bg-gradient-to-br from-violet-500/20 to-cyan-500/20 p-2.5 ring-1 ring-white/10">
                    <f.icon className="h-5 w-5 text-violet-200" />
                  </span>
                  <p className="mt-4 font-semibold text-white">{f.title}</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{f.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* FIDELITY */}
        <section className="mx-auto max-w-5xl px-4 pb-24 sm:px-6">
          <Reveal>
            <div className="glass glow-ring flex flex-col items-start gap-6 rounded-3xl p-8 sm:flex-row sm:items-center sm:p-10">
              <ShieldCheck className="h-12 w-12 shrink-0 text-emerald-300" />
              <div>
                <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-white">Dramatic tone. Zero invented facts.</h2>
                <p className="mt-2 text-slate-300">
                  Every AI output must cite the recorded events it uses. Outputs that reference unknown events are rejected. No fake wins, no
                  fake bugs, no fake likes — and nothing leaves the platform without a human approval.
                </p>
              </div>
            </div>
          </Reveal>
        </section>

        {/* CTA */}
        <section className="mx-auto max-w-7xl px-4 pb-24 text-center sm:px-6">
          <Reveal>
            <h2 className="font-[family-name:var(--font-display)] text-4xl font-bold text-white sm:text-5xl">
              Tonight, your team <span className="text-gradient">writes history.</span>
            </h2>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href={user ? "/dashboard" : "/signup"} className={buttonVariants({ size: "lg" })}>
                Start your story
              </Link>
              <Link href="/explore" className={buttonVariants({ size: "lg", variant: "outline" })}>
                Explore the live story
              </Link>
            </div>
          </Reveal>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
