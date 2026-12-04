import Link from "next/link";
import { LogoMark } from "@/components/logo";
import { buttonVariants } from "@/components/ui";

export default function NotFound() {
  return (
    <main id="main" className="bg-night flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
      <LogoMark className="h-14 w-14" />
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold text-white">This chapter doesn't exist</h1>
      <p className="text-slate-400">The page may be private, deleted, or never written.</p>
      <Link href="/" className={buttonVariants()}>
        Back home
      </Link>
    </main>
  );
}
