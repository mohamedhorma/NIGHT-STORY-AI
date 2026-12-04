"use client";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Dark / light switch. The current theme lives on <html data-theme> (set before
 * paint by the inline script in the root layout), so the icon is chosen in CSS
 * and this component needs no state — nothing to mismatch during hydration.
 */
export function ThemeToggle({ className }: { className?: string }) {
  function toggle() {
    const root = document.documentElement;
    const next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
    root.setAttribute("data-theme", next);
    try {
      localStorage.setItem("theme", next);
    } catch {
      /* storage unavailable: the choice lasts for this page only */
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Switch between dark and light mode"
      title="Switch theme"
      className={cn("rounded-lg p-2 text-slate-300 transition hover:bg-white/5 hover:text-white", className)}
    >
      <Sun className="h-5 w-5 light:hidden" />
      <Moon className="hidden h-5 w-5 light:block" />
    </button>
  );
}
