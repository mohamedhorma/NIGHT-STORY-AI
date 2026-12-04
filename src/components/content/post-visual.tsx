import { cn } from "@/lib/utils";
import type { PostVisual } from "@/lib/types";

/** Live HTML preview of the visual (same composition as the Canvas export). */
export function PostVisualPreview({ visual, teamName, aspect, imageUrl, className }: { visual: PostVisual; teamName: string; aspect: string; imageUrl?: string | null; className?: string }) {
  return (
    <div
      className={cn("relative overflow-hidden rounded-xl", className)}
      style={{ aspectRatio: aspect, containerType: "inline-size", background: `linear-gradient(135deg, ${visual.from ?? "#7c3aed"}, ${visual.to ?? "#06b6d4"})` }}
    >
      {imageUrl && (
        <>
          <img src={imageUrl} alt="" className="absolute inset-0 h-full w-full object-cover opacity-45" />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/65" />
        </>
      )}
      <div className="absolute right-[-20%] top-[-20%] h-[70%] w-[70%] rounded-full bg-white/20 blur-3xl" />
      <div className="relative flex h-full flex-col justify-between p-[7%]">
        <span className="text-[min(12cqw,3rem)] leading-none">{visual.emoji ?? "✨"}</span>
        <div>
          <p className={cn("font-bold leading-[1.1]", visual.template === "Midnight" ? "font-mono" : "font-[family-name:var(--font-display)]")} style={{ color: visual.text ?? "#fff", fontSize: "clamp(14px, 4.5cqw, 34px)" }}>
            {visual.headline}
          </p>
          <p className="mt-2 text-[10px] font-semibold uppercase tracking-widest opacity-80" style={{ color: visual.text ?? "#fff" }}>
            {teamName} · Night Story AI
          </p>
        </div>
      </div>
    </div>
  );
}
