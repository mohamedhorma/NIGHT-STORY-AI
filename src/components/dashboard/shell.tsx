"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useTransition } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  LayoutDashboard,
  Users,
  Activity,
  Bot,
  Megaphone,
  Clapperboard,
  Clock3,
  Globe2,
  BarChart3,
  Settings,
  Menu,
  X,
  Bell,
  Plus,
  LogOut,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Avatar, Badge, buttonVariants } from "@/components/ui";
import { cn, timeAgo } from "@/lib/utils";
import { signOut } from "@/app/actions/auth";
import { markNotificationsRead } from "@/app/actions/settings";
import type { NotificationRow } from "@/lib/types";

const NAV = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/team", label: "My Team", icon: Users },
  { href: "/dashboard/activity", label: "Live Activity", icon: Activity },
  { href: "/dashboard/storyteller", label: "AI Storyteller", icon: Bot },
  { href: "/dashboard/content", label: "Content Studio", icon: Megaphone },
  { href: "/dashboard/video", label: "Video Studio", icon: Clapperboard },
  { href: "/dashboard/timeline", label: "Timeline", icon: Clock3 },
  { href: "/dashboard/community", label: "Community", icon: Globe2 },
  { href: "/dashboard/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

interface ShellProps {
  children: React.ReactNode;
  userName: string;
  teamName: string | null;
  isDemo: boolean;
  notifications: NotificationRow[];
}

export function DashboardShell({ children, userName, teamName, isDemo, notifications }: ShellProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [, startTransition] = useTransition();
  const unread = notifications.filter((n) => !n.read_at).length;

  const isActive = (href: string) => (href === "/dashboard" ? pathname === href : pathname.startsWith(href));

  const nav = (
    <nav aria-label="Dashboard" className="flex flex-1 flex-col gap-1">
      {NAV.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          onClick={() => setOpen(false)}
          aria-current={isActive(item.href) ? "page" : undefined}
          className={cn(
            "group relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition",
            isActive(item.href) ? "bg-white/[0.07] text-white" : "text-slate-400 hover:bg-white/[0.04] hover:text-white",
          )}
        >
          {isActive(item.href) && <motion.span layoutId="nav-pill" className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-gradient-to-b from-violet-400 to-cyan-400" />}
          <item.icon className={cn("h-4 w-4", isActive(item.href) ? "text-cyan-300" : "text-slate-500 group-hover:text-slate-300")} />
          {item.label}
        </Link>
      ))}
    </nav>
  );

  const footer = (
    <div className="mt-4 border-t border-white/5 pt-4">
      <div className="flex items-center gap-3 px-1">
        <Avatar name={userName} className="h-8 w-8" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-white">{userName}</p>
          <p className="truncate text-xs text-slate-500">{teamName ?? "No team yet"}</p>
        </div>
        <form action={signOut}>
          <button type="submit" aria-label="Sign out" className="rounded-lg p-2 text-slate-500 hover:bg-white/5 hover:text-white">
            <LogOut className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="bg-night min-h-dvh">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-white/5 bg-night-950/70 p-4 backdrop-blur-xl lg:flex">
        <Link href="/" className="mb-6 px-2 pt-1">
          <Logo />
        </Link>
        {nav}
        {footer}
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div className="fixed inset-0 z-40 bg-black/60 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
            <motion.aside
              className="fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-white/10 bg-night-900 p-4 lg:hidden"
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
            >
              <div className="mb-6 flex items-center justify-between">
                <Logo />
                <button aria-label="Close menu" onClick={() => setOpen(false)} className="rounded-lg p-2 text-slate-400 hover:text-white">
                  <X className="h-5 w-5" />
                </button>
              </div>
              {nav}
              {footer}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-white/5 bg-night-950/60 px-4 backdrop-blur-xl sm:px-6">
          <button aria-label="Open menu" onClick={() => setOpen(true)} className="rounded-lg p-2 text-slate-300 hover:bg-white/5 lg:hidden">
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex min-w-0 items-center gap-2">
            <span className="truncate text-sm font-medium text-white">{teamName ?? "Welcome"}</span>
            {isDemo && <Badge variant="warning">DEMO DATA</Badge>}
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Link href="/dashboard/activity/quick" className={cn(buttonVariants({ size: "sm" }), "sm:hidden")} aria-label="Quick add event">
              <Plus />
            </Link>
            <Link href="/dashboard/activity#new" className={cn(buttonVariants({ size: "sm" }), "hidden sm:inline-flex")}>
              <Plus /> Log event
            </Link>
            <ThemeToggle />
            <div className="relative">
              <button
                aria-label={`Notifications${unread ? ` (${unread} unread)` : ""}`}
                aria-expanded={bellOpen}
                onClick={() => {
                  setBellOpen((v) => !v);
                  if (!bellOpen && unread) startTransition(() => void markNotificationsRead());
                }}
                className="relative rounded-lg p-2 text-slate-300 hover:bg-white/5 hover:text-white"
              >
                <Bell className="h-5 w-5" />
                {unread > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-fuchsia-500 px-1 text-[10px] font-bold text-white">{unread}</span>}
              </button>
              <AnimatePresence>
                {bellOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl border border-white/10 bg-night-900/95 shadow-2xl backdrop-blur-xl"
                  >
                    <p className="border-b border-white/5 px-4 py-3 text-sm font-semibold text-white">Notifications</p>
                    <ul className="max-h-96 overflow-y-auto">
                      {notifications.length === 0 && <li className="px-4 py-6 text-center text-sm text-slate-500">Nothing yet.</li>}
                      {notifications.map((n) => (
                        <li key={n.id}>
                          <Link href={n.link ?? "/dashboard"} onClick={() => setBellOpen(false)} className="block px-4 py-3 hover:bg-white/5">
                            <p className="text-sm text-white">{n.title}</p>
                            <p className="text-xs text-slate-500">{timeAgo(n.created_at)}</p>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>
        <main id="main" className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
