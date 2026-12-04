"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ChevronLeft, ChevronRight, X } from "lucide-react";
import { CategoryIcon } from "@/components/category-icon";
import { NoPhotos } from "@/components/activity/media-thumbs";
import { CATEGORIES } from "@/lib/constants";
import { cn, formatClock } from "@/lib/utils";
import type { GalleryPhoto } from "@/lib/public-data";

/** Tile shapes repeat so any number of photos fills the grid. */
const SPANS = ["row-span-2", "sm:col-span-2", "row-span-2", "", "row-span-2", ""];

/** Photos attached to public events, loaded from the database. Each one links back to its event. */
export function Gallery({ photos }: { photos: GalleryPhoto[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const close = useCallback(() => setOpen(null), []);
  const step = useCallback((d: number) => setOpen((i) => (i === null ? i : (i + d + photos.length) % photos.length)), [photos.length]);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, close, step]);

  if (!photos.length) {
    return <NoPhotos>No photos yet. Pictures attached to public events appear here as soon as a team uploads one.</NoPhotos>;
  }

  const current = open === null ? null : (photos[open] ?? null);

  return (
    <>
      <div className="grid grid-flow-dense auto-rows-[180px] grid-cols-2 gap-3 sm:auto-rows-[200px] sm:grid-cols-3 lg:grid-cols-4">
        {photos.map((p, i) => (
          <motion.button
            key={p.id}
            type="button"
            onClick={() => setOpen(i)}
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.6, delay: (i % 4) * 0.08, ease: [0.22, 1, 0.36, 1] }}
            className={cn("group relative overflow-hidden rounded-2xl ring-1 ring-white/10 focus-visible:ring-2 focus-visible:ring-cyan-400", SPANS[i % SPANS.length])}
            aria-label={`Open photo: ${p.activityTitle}`}
          >
            <img src={p.url} alt={p.activityTitle} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent opacity-80 transition group-hover:opacity-100" />
            <p className="absolute inset-x-3 bottom-3 text-left text-xs text-snow/90">
              <span className="block truncate font-medium">{p.activityTitle}</span>
              <span className="block truncate text-snow/70">
                {p.teamName} · {formatClock(p.occurredAt)}
              </span>
            </p>
          </motion.button>
        ))}
      </div>

      <AnimatePresence>
        {current && (
          <motion.div
            className="fixed inset-0 z-[150] flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={close}
            role="dialog"
            aria-modal="true"
            aria-label="Photo viewer"
          >
            <motion.div key={current.id} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="relative max-h-full" onClick={(e) => e.stopPropagation()}>
              <img src={current.url} alt={current.activityTitle} className="max-h-[78vh] w-auto rounded-2xl object-contain" />
              <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm text-snow/80">
                <span className="inline-flex items-center gap-1.5">
                  <CategoryIcon category={current.category} /> {CATEGORIES[current.category].label}
                </span>
                <span className="font-medium text-snow">{current.activityTitle}</span>
                <span>
                  {current.teamName} · {formatClock(current.occurredAt)}
                </span>
                <Link href={current.href} className="inline-flex items-center gap-1 underline underline-offset-4 hover:text-snow">
                  View event <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </motion.div>
            {photos.length > 1 && (
              <>
                <button onClick={(e) => (e.stopPropagation(), step(-1))} aria-label="Previous photo" className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-snow/10 p-3 text-snow hover:bg-snow/20">
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button onClick={(e) => (e.stopPropagation(), step(1))} aria-label="Next photo" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-snow/10 p-3 text-snow hover:bg-snow/20">
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}
            <button onClick={close} aria-label="Close" className="absolute right-4 top-4 rounded-full bg-snow/10 p-2 text-snow hover:bg-snow/20">
              <X className="h-5 w-5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
