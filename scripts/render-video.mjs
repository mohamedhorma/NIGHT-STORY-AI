#!/usr/bin/env node
/**
 * Server-side MP4 render of a video project with Remotion (+ its bundled FFmpeg).
 *
 *   npm run render:video -- <video-id> [--upload]
 *
 * Requires .env.local with NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.
 * Output: renders/<video-id>.mp4 (and, with --upload, Storage + generated_videos.storage_path).
 * The service-role key never leaves this machine; do not run this in the browser.
 */
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { createClient } from "@supabase/supabase-js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// Minimal .env.local loader (no dependency).
for (const file of [".env.local", ".env"]) {
  const p = path.join(root, file);
  if (!fs.existsSync(p)) continue;
  for (const line of fs.readFileSync(p, "utf8").split(/\r?\n/)) {
    const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

const [videoId, ...flags] = process.argv.slice(2);
if (!videoId) {
  console.error("Usage: npm run render:video -- <video-id> [--upload]");
  process.exit(1);
}
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Configuration required: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}
const supabase = createClient(url, key, { auth: { persistSession: false } });

const { data: video, error } = await supabase.from("generated_videos").select("*, team:teams(name)").eq("id", videoId).single();
if (error || !video) {
  console.error("Video not found:", error?.message);
  process.exit(1);
}

async function sign(p) {
  if (!p) return null;
  const { data } = await supabase.storage.from("media").createSignedUrl(p, 3600);
  return data?.signedUrl ?? null;
}

const scenes = await Promise.all(video.scenes.map(async (s) => ({ ...s, mediaUrl: await sign(s.mediaPath) })));
const musicPath = video.music_track ? path.join(root, "public", "music", `${video.music_track}.wav`) : null;

console.log(`Bundling Remotion composition…`);
const serveUrl = await bundle({ entryPoint: path.join(root, "src", "remotion", "index.ts"), publicDir: path.join(root, "public") });
const inputProps = {
  scenes,
  teamName: video.team?.name ?? "Team",
  aspect: video.aspect,
  musicSrc: musicPath && fs.existsSync(musicPath) ? `${serveUrl.replace(/\/$/, "")}/music/${video.music_track}.wav` : null,
  voiceSrc: await sign(video.voiceover_path),
  showSubtitles: true,
};
const composition = await selectComposition({ serveUrl, id: "MakingOf", inputProps });

fs.mkdirSync(path.join(root, "renders"), { recursive: true });
const out = path.join(root, "renders", `${videoId}.mp4`);
console.log(`Rendering ${composition.width}x${composition.height}, ${composition.durationInFrames} frames → ${out}`);
await renderMedia({
  composition,
  serveUrl,
  codec: "h264",
  outputLocation: out,
  inputProps,
  onProgress: ({ progress }) => process.stdout.write(`\r  ${Math.round(progress * 100)}%`),
});
console.log("\nDone.");

if (flags.includes("--upload")) {
  const storagePath = `${video.team_id}/videos/${videoId}-${Date.now()}.mp4`;
  const { error: upErr } = await supabase.storage.from("media").upload(storagePath, fs.readFileSync(out), { contentType: "video/mp4" });
  if (upErr) {
    console.error("Upload failed:", upErr.message);
    process.exit(1);
  }
  await supabase.from("generated_videos").update({ storage_path: storagePath }).eq("id", videoId);
  console.log("Uploaded to", storagePath);
}
