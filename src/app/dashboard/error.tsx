"use client";
import { Alert, Button } from "@/components/ui";

export default function DashboardError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto max-w-lg space-y-4 py-16">
      <Alert variant="error" title="Something went wrong">
        {error.message.includes("relation") || error.message.includes("schema")
          ? "The database schema seems missing. Run supabase/migrations/0001_schema.sql in your Supabase project."
          : "An unexpected error occurred while loading this page."}
        {error.digest && <span className="mt-1 block font-mono text-xs opacity-70">ref: {error.digest}</span>}
      </Alert>
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}
