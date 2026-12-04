import Link from "next/link";
import { Logo } from "./logo";
import { buttonVariants } from "./ui";
import { ThemeToggle } from "./theme-toggle";

export function SiteNav({ signedIn }: { signedIn: boolean }) {
  return (
    <header className="sticky top-0 z-40 border-b border-white/5 bg-night-950/60 backdrop-blur-xl">
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6" aria-label="Main">
        <Link href="/" aria-label="NIGHT STORY AI home">
          <Logo />
        </Link>
        <div className="flex items-center gap-1 sm:gap-2">
          <Link href="/explore" className={buttonVariants({ variant: "ghost", size: "sm" })}>
            Explore
          </Link>
          <ThemeToggle />
          {signedIn ? (
            <Link href="/dashboard" className={buttonVariants({ size: "sm" })}>
              Dashboard
            </Link>
          ) : (
            <>
              <Link href="/login" className={buttonVariants({ variant: "ghost", size: "sm" }) + " hidden sm:inline-flex"}>
                Sign in
              </Link>
              <Link href="/signup" className={buttonVariants({ size: "sm" })}>
                Start your story
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-white/5 py-10 text-sm text-slate-500">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 sm:flex-row">
        <Logo />
        <p>Built for the CAPCOD “Making-of automatisé” challenge · Nuit de l’Info</p>
      </div>
    </footer>
  );
}
