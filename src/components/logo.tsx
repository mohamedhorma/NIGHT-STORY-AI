import { cn } from "@/lib/utils";

/** NIGHT STORY AI mark: a crescent moon cradling a "play" spark — the night becomes a story. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={cn("h-8 w-8", className)} aria-hidden="true">
      <defs>
        <linearGradient id="ns-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#a78bfa" />
          <stop offset="0.55" stopColor="#22d3ee" />
          <stop offset="1" stopColor="#f0abfc" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="46" height="46" rx="13" fill="#0b0f2a" stroke="url(#ns-g)" strokeOpacity="0.6" />
      <path d="M30.5 9.5a15 15 0 1 0 8 26.6A12.5 12.5 0 0 1 30.5 9.5Z" fill="url(#ns-g)" />
      <path d="M20 19.5v9.2a.8.8 0 0 0 1.2.7l7.6-4.6a.8.8 0 0 0 0-1.4l-7.6-4.6a.8.8 0 0 0-1.2.7Z" fill="#0b0f2a" />
      <circle cx="37" cy="12" r="1.6" fill="#fff" />
      <circle cx="41" cy="19" r="0.9" fill="#fff" opacity="0.7" />
    </svg>
  );
}

export function Logo({ className, compact }: { className?: string; compact?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      {!compact && (
        <span className="font-[family-name:var(--font-display)] text-[15px] font-bold tracking-[0.18em] text-white">
          NIGHT STORY <span className="text-gradient">AI</span>
        </span>
      )}
    </span>
  );
}
