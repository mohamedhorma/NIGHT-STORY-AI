"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { DatabaseZap, Loader2, Trash2 } from "lucide-react";
import { removeNightContent, seedNightContent } from "@/app/actions/seed";
import { Alert, Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui";
import { useToast } from "@/components/toaster";

/** Development-only: import or remove the fictional night content linked to the seeded events. */
export function SeedPanel() {
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const run = (fn: () => Promise<{ ok: true; message?: string } | { ok: false; error: string }>) =>
    start(async () => {
      const r = await fn();
      if (r.ok) toast.success(r.message ?? "Done");
      else toast.error(r.error);
      router.refresh();
    });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Demo data</CardTitle>
        <CardDescription>Development only. Fictional stories, posts, video scripts, comments and reactions for the seeded night log.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <Alert variant="warning">This content is invented. Four stories and four posts are imported as public, and comments and reactions are written under your name.</Alert>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" disabled={pending} onClick={() => run(seedNightContent)}>
            {pending ? <Loader2 className="animate-spin" /> : <DatabaseZap />} Import night content
          </Button>
          <Button size="sm" variant="outline" disabled={pending} onClick={() => confirm("Remove the imported stories, posts, videos, comments and reactions?") && run(removeNightContent)}>
            <Trash2 /> Remove it
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
