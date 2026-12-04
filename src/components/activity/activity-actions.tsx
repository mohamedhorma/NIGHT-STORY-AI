"use client";
import { useTransition } from "react";
import { Eye, EyeOff, Trash2 } from "lucide-react";
import { deleteActivity, toggleActivityVisibility } from "@/app/actions/activity";
import { Button } from "@/components/ui";
import { useToast } from "@/components/toaster";

export function ActivityActions({ id, isPublic }: { id: string; isPublic: boolean }) {
  const [pending, start] = useTransition();
  const toast = useToast();
  return (
    <div className="flex gap-1">
      <Button
        size="icon"
        variant="ghost"
        disabled={pending}
        aria-label={isPublic ? "Make private" : "Make public"}
        title={isPublic ? "Public — click to make private" : "Private — click to make public"}
        onClick={() =>
          start(async () => {
            const r = await toggleActivityVisibility(id, !isPublic);
            if (!r.ok) toast.error(r.error);
          })
        }
      >
        {isPublic ? <Eye /> : <EyeOff />}
      </Button>
      <Button
        size="icon"
        variant="ghost"
        disabled={pending}
        aria-label="Delete event"
        onClick={() =>
          confirm("Delete this event and its media?") &&
          start(async () => {
            const r = await deleteActivity(id);
            if (r.ok) toast.success("Event deleted");
            else toast.error(r.error);
          })
        }
      >
        <Trash2 />
      </Button>
    </div>
  );
}
