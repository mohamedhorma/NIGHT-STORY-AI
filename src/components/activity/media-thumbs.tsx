import { Film, ImageOff } from "lucide-react";
import { CategoryIcon } from "@/components/category-icon";
import { CATEGORIES, type Category } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { ActivityMedia } from "@/lib/types";

const SIZES = { sm: "h-12 w-16 rounded-lg", md: "h-20 w-28 rounded-xl" } as const;

/**
 * Every media file attached to one activity, from `activity_media` (URLs are
 * signed server-side). Images render as thumbnails, videos as a film tile.
 * Renders nothing when the activity has no media: use <MediaPlaceholder /> there.
 */
export function MediaThumbs({ media, title, size = "md", className }: { media: ActivityMedia[]; title: string; size?: keyof typeof SIZES; className?: string }) {
  const shown = media.filter((m) => m.url);
  if (!shown.length) return null;
  return (
    <ul className={cn("flex flex-wrap gap-2", className)} aria-label={`Media for ${title}`}>
      {shown.map((m, i) => (
        <li key={m.id} className={cn("shrink-0 overflow-hidden bg-white/5 ring-1 ring-white/10", SIZES[size])}>
          {m.media_type === "image" ? (
            <img src={m.url} alt={`${title} — photo ${i + 1} of ${shown.length}`} className="h-full w-full object-cover" loading="lazy" />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-slate-400" title="Video">
              <Film className="h-5 w-5" aria-label="Video" />
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

/** Shown where an image would go when the activity has none: the category icon, not a stock picture. */
export function MediaPlaceholder({ category, size = "md", className }: { category: Category; size?: keyof typeof SIZES; className?: string }) {
  return (
    <span
      className={cn("flex shrink-0 items-center justify-center ring-1 ring-white/10", SIZES[size], className)}
      style={{ background: `${CATEGORIES[category].color}14` }}
      title="No photo attached"
      aria-hidden
    >
      <CategoryIcon category={category} tinted className="h-6 w-6 opacity-70" />
    </span>
  );
}

/** Larger empty state for sections that only show photos. */
export function NoPhotos({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-white/10 px-6 py-14 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/5 text-slate-400 ring-1 ring-white/10">
        <ImageOff className="h-6 w-6" aria-hidden />
      </span>
      <div className="max-w-md text-sm text-slate-400">{children}</div>
    </div>
  );
}
