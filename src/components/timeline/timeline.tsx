import { CategoryIcon } from "@/components/category-icon";
import Link from "next/link";
import { CATEGORIES } from "@/lib/constants";
import { groupByDay } from "@/lib/stats";
import { cn, formatClock } from "@/lib/utils";
import type { ActivityWithRelations } from "@/lib/types";
import { Reveal } from "@/components/landing/reveal";
import { ImportanceDots } from "@/components/dashboard/bits";
import { MediaPlaceholder, MediaThumbs } from "@/components/activity/media-thumbs";

export function Timeline({ activities, hrefFor }: { activities: ActivityWithRelations[]; hrefFor: (id: string) => string }) {
  const groups = groupByDay(activities);
  return (
    <div className="relative">
      {groups.map((g) => (
        <section key={g.day} aria-label={g.day} className="mb-10">
          <h2 className="sticky top-14 z-10 mb-4 inline-block rounded-full bg-night-900/90 px-3 py-1 text-xs font-medium uppercase tracking-widest text-slate-400 backdrop-blur">
            {g.day}
          </h2>
          <ol className="relative ml-[4.5rem] border-l border-white/10 sm:ml-24">
            {g.items.map((a, i) => {
              const c = CATEGORIES[a.category];
              const hasMedia = a.media.some((m) => m.url);
              return (
                <li key={a.id} className="relative pb-6 pl-6 sm:pl-8">
                  <span className="absolute -left-[4.5rem] top-3 w-14 text-right font-mono text-sm text-slate-400 sm:-left-24 sm:w-20">{formatClock(a.occurred_at)}</span>
                  <span
                    className={cn("absolute -left-[9px] top-3.5 h-[17px] w-[17px] rounded-full border-2 border-night-950", a.importance >= 4 && "animate-pulse")}
                    style={{ background: c.color, boxShadow: `0 0 16px ${c.color}` }}
                    aria-hidden
                  />
                  <Reveal delay={Math.min(i, 6) * 0.04}>
                    <Link href={hrefFor(a.id)} className="glass group block overflow-hidden rounded-2xl transition hover:-translate-y-0.5 hover:border-white/20">
                      <div className="flex gap-4 p-4">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-medium" style={{ background: `${c.color}1f`, color: c.color }}>
                              <CategoryIcon category={a.category} /> {c.label}
                            </span>
                            <ImportanceDots value={a.importance} />
                            <span className="text-slate-500">{a.author?.display_name}</span>
                          </div>
                          <p className="mt-2 font-semibold text-white group-hover:text-cyan-100">{a.title}</p>
                          {a.description && <p className="mt-1 line-clamp-2 text-sm text-slate-400">{a.description}</p>}
                          <MediaThumbs media={a.media} title={a.title} className="mt-3" />
                        </div>
                        {!hasMedia && <MediaPlaceholder category={a.category} className="hidden sm:flex" />}
                      </div>
                    </Link>
                  </Reveal>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
