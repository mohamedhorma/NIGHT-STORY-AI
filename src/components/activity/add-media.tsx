"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Loader2 } from "lucide-react";
import { addActivityMedia } from "@/app/actions/activity";
import { createClient } from "@/lib/supabase/client";
import { validateUpload } from "@/lib/validation";
import { Button } from "@/components/ui";
import { useToast } from "@/components/toaster";

/** Upload photos or videos to Storage and link them to an existing event (rows in `activity_media`). */
export function AddMedia({ activityId, teamId }: { activityId: string; teamId: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const toast = useToast();
  const router = useRouter();

  async function onPick(list: FileList | null) {
    const files = Array.from(list ?? []).slice(0, 10);
    if (input.current) input.current.value = "";
    if (!files.length) return;
    for (const f of files) {
      const err = validateUpload(f);
      if (err) return toast.error(`${f.name}: ${err}`);
    }
    const supabase = createClient();
    const uploaded: { path: string; type: "image" | "video"; mime: string; size: number }[] = [];
    try {
      for (const [i, f] of files.entries()) {
        setProgress(`Uploading ${i + 1}/${files.length}…`);
        const ext = (f.name.split(".").pop() ?? "bin").toLowerCase().replace(/[^a-z0-9]/g, "");
        const path = `${teamId}/activities/${crypto.randomUUID()}.${ext}`;
        const { error } = await supabase.storage.from("media").upload(path, f, { contentType: f.type });
        if (error) throw new Error(`Upload failed (${f.name}): ${error.message}`);
        uploaded.push({ path, type: f.type.startsWith("video") ? "video" : "image", mime: f.type, size: f.size });
      }
      setProgress("Saving…");
      const r = await addActivityMedia(activityId, uploaded);
      if (!r.ok) throw new Error(r.error);
      toast.success(`${uploaded.length} file${uploaded.length > 1 ? "s" : ""} added to this event`);
      router.refresh();
    } catch (e) {
      // Do not leave files in Storage that no event points to.
      if (uploaded.length) await supabase.storage.from("media").remove(uploaded.map((u) => u.path));
      toast.error(e instanceof Error ? e.message : "Could not add the media");
    } finally {
      setProgress(null);
    }
  }

  return (
    <>
      <input ref={input} type="file" accept="image/*,video/*" multiple hidden onChange={(e) => void onPick(e.target.files)} />
      <Button type="button" size="sm" variant="secondary" disabled={progress !== null} onClick={() => input.current?.click()}>
        {progress ? <Loader2 className="animate-spin" /> : <ImagePlus />} {progress ?? "Add photos or videos"}
      </Button>
    </>
  );
}
