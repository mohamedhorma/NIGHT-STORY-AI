import Link from "next/link";
import { Logo } from "./logo";
import { Card } from "./ui";
import { ConfigRequired } from "./config-required";
import { ThemeToggle } from "./theme-toggle";
import { supabaseConfigured } from "@/lib/env";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="bg-night relative flex min-h-dvh items-center justify-center px-4 py-12">
      <div className="stars pointer-events-none absolute inset-0 opacity-50" />
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>
      <main id="main" className="relative w-full max-w-md">
        <Link href="/" className="mb-8 flex justify-center">
          <Logo />
        </Link>
        <Card className="p-6 sm:p-8">
          <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold text-white">{title}</h1>
          <p className="mb-6 mt-1 text-sm text-slate-400">{subtitle}</p>
          {supabaseConfigured() ? children : <ConfigRequired service="Supabase Auth" vars={["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"]} />}
        </Card>
      </main>
    </div>
  );
}
