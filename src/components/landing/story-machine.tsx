"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Sparkles, Heart, MessageCircle, Send, Bug, Wrench, Trophy } from "lucide-react";

/**
 * Illustrative animation (clearly labelled as such) showing how a logged
 * event becomes a social post. It is NOT real data.
 */
const SAMPLES = [
  {
    time: "23:12",
    icon: Bug,
    category: "Bug found",
    color: "#f43f5e",
    event: "Login page crashes on mobile",
    headline: "The bug that tried to stop us",
    post: "23:12. The login page crashes on mobile. Coffee in hand, the team dives in. Every great story needs a villain.",
    tags: "#NuitDeLInfo #debugging",
  },
  {
    time: "01:47",
    icon: Wrench,
    category: "Bug fixed",
    color: "#10b981",
    event: "Mobile crash fixed (viewport bug)",
    headline: "Villain defeated at 01:47",
    post: "01:47 — the mobile crash is gone. A single viewport line. Two hours of hunting, one second of joy.",
    tags: "#hackathon #teamwork",
  },
  {
    time: "04:30",
    icon: Trophy,
    category: "Victory",
    color: "#eab308",
    event: "Final version deployed",
    headline: "Shipped before sunrise",
    post: "04:30. It's live. Tired eyes, proud hearts. This is what a night of teamwork looks like.",
    tags: "#NuitDeLInfo #shipped",
  },
];

export function StoryMachine() {
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<0 | 1 | 2>(0);

  useEffect(() => {
    const t = setTimeout(() => {
      if (phase < 2) setPhase((p) => (p + 1) as 0 | 1 | 2);
      else {
        setPhase(0);
        setI((x) => (x + 1) % SAMPLES.length);
      }
    }, phase === 2 ? 3400 : 1300);
    return () => clearTimeout(t);
  }, [phase]);

  const s = SAMPLES[i]!;

  return (
    <div className="relative mx-auto w-full max-w-md" aria-label="Illustration: an event becomes a post through AI">
      <div className="absolute -inset-8 rounded-[2rem] bg-gradient-to-br from-violet-600/25 via-cyan-500/10 to-fuchsia-500/20 blur-3xl" />
      <div className="relative space-y-4">
        {/* Event card */}
        <AnimatePresence mode="wait">
          <motion.div
            key={`e-${i}`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="glass rounded-2xl p-4"
          >
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-medium" style={{ background: `${s.color}22`, color: s.color }}>
                <s.icon className="h-3.5 w-3.5" aria-hidden /> {s.category}
              </span>
              <span className="font-mono">{s.time}</span>
              <span className="ml-auto inline-flex items-center gap-1 text-emerald-300">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" /> logged
              </span>
            </div>
            <p className="mt-2 font-medium text-white">{s.event}</p>
          </motion.div>
        </AnimatePresence>

        {/* AI bridge */}
        <div className="flex items-center justify-center gap-3 py-1">
          <div className="h-px flex-1 bg-gradient-to-r from-transparent to-violet-400/50" />
          <motion.div
            animate={phase === 1 ? { scale: [1, 1.15, 1], rotate: [0, 8, -8, 0] } : { scale: 1 }}
            transition={{ duration: 1.1, repeat: phase === 1 ? Infinity : 0 }}
            className="glow-ring flex items-center gap-2 rounded-full bg-night-800 px-3 py-1.5 text-xs font-medium text-violet-200"
          >
            <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
            {phase === 0 ? "AI Storyteller" : phase === 1 ? "Writing the story…" : "Draft ready · awaiting validation"}
          </motion.div>
          <div className="h-px flex-1 bg-gradient-to-l from-transparent to-cyan-400/50" />
        </div>

        {/* Generated post */}
        <div className="glass min-h-[260px] overflow-hidden rounded-2xl">
          <AnimatePresence mode="wait">
            {phase === 2 ? (
              <motion.div key={`p-${i}`} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
                <div className="relative flex aspect-[16/8] items-end bg-gradient-to-br from-violet-600 via-indigo-700 to-cyan-600 p-4">
                  <s.icon className="absolute right-4 top-4 h-9 w-9 text-snow/85" aria-hidden />
                  <p className="font-[family-name:var(--font-display)] text-xl font-bold leading-tight text-snow drop-shadow">{s.headline}</p>
                </div>
                <div className="space-y-2 p-4 text-sm">
                  <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="text-slate-200">
                    {s.post}
                  </motion.p>
                  <p className="text-cyan-300">{s.tags}</p>
                  <div className="flex gap-4 pt-1 text-slate-500">
                    <Heart className="h-4 w-4" />
                    <MessageCircle className="h-4 w-4" />
                    <Send className="h-4 w-4" />
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div key="wait" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-3 p-4">
                <div className="aspect-[16/8] animate-pulse rounded-xl bg-white/5" />
                <div className="h-3 w-5/6 animate-pulse rounded bg-white/5" />
                <div className="h-3 w-3/5 animate-pulse rounded bg-white/5" />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <p className="text-center text-[11px] uppercase tracking-widest text-slate-500">Illustration — sample content</p>
      </div>
    </div>
  );
}
