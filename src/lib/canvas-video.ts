import { FPS } from "./video";
import type { VideoScene } from "./types";

interface RecordOptions {
  scenes: VideoScene[];
  width: number;
  height: number;
  teamName: string;
  musicUrl?: string | null;
  voiceUrl?: string | null;
  subtitles?: boolean;
  onProgress?: (p: number) => void;
  signal?: AbortSignal;
}

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t: number) => 1 - Math.pow(1 - clamp(t), 3);

function pickMime(): string {
  const candidates = ["video/mp4;codecs=avc1,mp4a", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];
  return candidates.find((m) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(m)) ?? "video/webm";
}

async function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((res) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => res(img);
    img.onerror = () => res(null);
    img.src = src;
  });
}

async function loadVideo(src: string): Promise<HTMLVideoElement | null> {
  return new Promise((res) => {
    const v = document.createElement("video");
    v.crossOrigin = "anonymous";
    v.muted = true;
    v.playsInline = true;
    v.loop = true;
    v.preload = "auto";
    v.oncanplay = () => res(v);
    v.onerror = () => res(null);
    v.src = src;
  });
}

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number): string[] {
  const out: string[] = [];
  let line = "";
  for (const w of text.split(/\s+/)) {
    const t = line ? `${line} ${w}` : w;
    if (ctx.measureText(t).width > max && line) {
      out.push(line);
      line = w;
    } else line = t;
  }
  if (line) out.push(line);
  return out;
}

/**
 * Records the making-of video in the browser: Canvas composition (same layout as the
 * Remotion composition) + Web Audio mix → MediaRecorder. Works on any static host (Vercel).
 */
export async function recordVideo(opts: RecordOptions): Promise<{ blob: Blob; mime: string }> {
  const { scenes, width: W, height: H, teamName } = opts;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const base = Math.min(W, H);
  const portrait = H > W;

  // Preload media
  const media = new Map<string, HTMLImageElement | HTMLVideoElement>();
  await Promise.all(
    scenes.map(async (s) => {
      if (!s.mediaUrl) return;
      const el = s.mediaType === "video" ? await loadVideo(s.mediaUrl) : await loadImage(s.mediaUrl);
      if (el) media.set(s.id, el);
    }),
  );

  // Audio mix
  const audioCtx = new AudioContext();
  const dest = audioCtx.createMediaStreamDestination();
  const audios: HTMLAudioElement[] = [];
  const addAudio = (url: string, volume: number, loop: boolean) => {
    const a = new Audio();
    a.crossOrigin = "anonymous";
    a.src = url;
    a.loop = loop;
    const src = audioCtx.createMediaElementSource(a);
    const gain = audioCtx.createGain();
    gain.gain.value = volume;
    src.connect(gain).connect(dest);
    audios.push(a);
  };
  if (opts.musicUrl) addAudio(opts.musicUrl, opts.voiceUrl ? 0.18 : 0.5, true);
  if (opts.voiceUrl) addAudio(opts.voiceUrl, 1, false);

  const stream = canvas.captureStream(FPS);
  for (const t of dest.stream.getAudioTracks()) stream.addTrack(t);
  const mime = pickMime();
  const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6_000_000 });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);

  const total = scenes.reduce((n, s) => n + s.durationInFrames, 0);
  const starts: number[] = [];
  scenes.reduce((acc, s, i) => ((starts[i] = acc), acc + s.durationInFrames), 0);

  function drawBackdrop(frame: number) {
    ctx.fillStyle = "#03040b";
    ctx.fillRect(0, 0, W, H);
    const x = Math.sin(frame / 90) * W * 0.1;
    const y = Math.cos(frame / 120) * H * 0.06;
    const g1 = ctx.createRadialGradient(W * 0.2 + x, H * 0.1 + y, 0, W * 0.2 + x, H * 0.1 + y, base * 0.9);
    g1.addColorStop(0, "rgba(139,92,246,0.45)");
    g1.addColorStop(1, "rgba(139,92,246,0)");
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, H);
    const g2 = ctx.createRadialGradient(W * 0.9 - x, H * 0.9 - y, 0, W * 0.9 - x, H * 0.9 - y, base * 0.7);
    g2.addColorStop(0, "rgba(34,211,238,0.30)");
    g2.addColorStop(1, "rgba(34,211,238,0)");
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, W, H);
  }

  function drawScene(s: VideoScene, f: number) {
    const d = s.durationInFrames;
    const alpha = clamp(Math.min(f / 12, (d - f) / 12));
    const enter = ease(f / 20);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textBaseline = "top";
    if (s.kind !== "event") {
      ctx.textAlign = "center";
      ctx.fillStyle = "#a5f3fc";
      ctx.font = `500 ${base * 0.035}px "Segoe UI", sans-serif`;
      ctx.fillText((s.kind === "title" ? "THE MAKING-OF" : teamName.toUpperCase()), W / 2, H * 0.36);
      const size = base * (portrait ? 0.11 : 0.09) * (0.9 + enter * 0.1);
      ctx.font = `700 ${size}px "Space Grotesk", "Segoe UI", sans-serif`;
      const grad = ctx.createLinearGradient(W * 0.2, 0, W * 0.8, 0);
      grad.addColorStop(0, "#c4b5fd");
      grad.addColorStop(0.5, "#22d3ee");
      grad.addColorStop(1, "#f0abfc");
      ctx.fillStyle = grad;
      const lines = wrap(ctx, s.heading, W * 0.84);
      lines.forEach((l, i) => ctx.fillText(l, W / 2, H * 0.42 + i * size * 1.05));
      if (s.subtitle) {
        ctx.fillStyle = "#cbd5e1";
        ctx.font = `400 ${base * 0.04}px "Segoe UI", sans-serif`;
        ctx.fillText(s.subtitle, W / 2, H * 0.42 + lines.length * size * 1.05 + base * 0.03);
      }
      ctx.restore();
      return;
    }

    const el = media.get(s.id);
    if (el) {
      const iw = el instanceof HTMLVideoElement ? el.videoWidth : el.width;
      const ih = el instanceof HTMLVideoElement ? el.videoHeight : el.height;
      if (iw && ih) {
        const zoom = 1.05 + (f / d) * 0.1;
        const sc = Math.max(W / iw, H / ih) * zoom;
        ctx.globalAlpha = alpha * 0.55;
        ctx.drawImage(el, (W - iw * sc) / 2, (H - ih * sc) / 2, iw * sc, ih * sc);
        ctx.globalAlpha = alpha;
        const shade = ctx.createLinearGradient(0, 0, 0, H);
        shade.addColorStop(0, "rgba(3,4,11,0.2)");
        shade.addColorStop(1, "rgba(3,4,11,0.85)");
        ctx.fillStyle = shade;
        ctx.fillRect(0, 0, W, H);
      }
    }

    const pad = base * 0.08;
    const dy = (1 - enter) * 60;
    ctx.textAlign = "left";
    const headSize = base * (portrait ? 0.085 : 0.07);
    ctx.font = `700 ${headSize}px "Space Grotesk", "Segoe UI", sans-serif`;
    const lines = wrap(ctx, s.heading, W * 0.84).slice(0, 4);
    const blockH = base * 0.1 + lines.length * headSize * 1.08 + base * 0.04;
    let y = (portrait ? H / 2 : H * 0.42) - blockH / 2 + dy;

    ctx.font = `${base * 0.07}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
    ctx.fillText(s.emoji ?? "", pad, y);
    ctx.font = `600 ${base * 0.045}px Consolas, monospace`;
    ctx.fillStyle = "#fff";
    ctx.fillText(s.time ?? "", pad + base * 0.11, y + base * 0.012);
    ctx.fillStyle = s.color ?? "#22d3ee";
    ctx.font = `600 ${base * 0.032}px "Segoe UI", sans-serif`;
    ctx.fillText((s.subtitle ?? "").toUpperCase(), pad + base * 0.28, y + base * 0.02);
    y += base * 0.1;

    ctx.fillStyle = "#fff";
    ctx.font = `700 ${headSize}px "Space Grotesk", "Segoe UI", sans-serif`;
    for (const l of lines) {
      ctx.fillText(l, pad, y);
      y += headSize * 1.08;
    }
    ctx.fillStyle = s.color ?? "#22d3ee";
    ctx.beginPath();
    ctx.roundRect(pad, y + base * 0.02, base * 0.25 * enter, base * 0.008, 99);
    ctx.fill();

    if (opts.subtitles !== false && s.caption) {
      ctx.globalAlpha = alpha * clamp((f - 8) / 10);
      ctx.font = `400 ${base * 0.036}px "Segoe UI", sans-serif`;
      const capLines = wrap(ctx, s.caption, W * 0.8).slice(0, 3);
      const lh = base * 0.036 * 1.35;
      const boxH = capLines.length * lh + base * 0.024;
      const boxW = Math.max(...capLines.map((l) => ctx.measureText(l).width)) + base * 0.05;
      const by = H - (portrait ? base * 0.3 : base * 0.05) - boxH;
      ctx.fillStyle = "rgba(0,0,0,0.6)";
      ctx.beginPath();
      ctx.roundRect((W - boxW) / 2, by, boxW, boxH, base * 0.015);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.textAlign = "center";
      capLines.forEach((l, i) => ctx.fillText(l, W / 2, by + base * 0.012 + i * lh));
    }
    ctx.restore();
  }

  function drawFrame(frame: number) {
    drawBackdrop(frame);
    const i = starts.findLastIndex((st) => st <= frame);
    const s = scenes[Math.max(0, i)]!;
    drawScene(s, frame - starts[Math.max(0, i)]!);
  }

  drawFrame(0);
  await audioCtx.resume();
  recorder.start(250);
  for (const a of audios) a.play().catch(() => {});
  for (const el of media.values()) if (el instanceof HTMLVideoElement) el.play().catch(() => {});

  await new Promise<void>((resolve, reject) => {
    const t0 = performance.now();
    const tick = () => {
      if (opts.signal?.aborted) return reject(new DOMException("Aborted", "AbortError"));
      const frame = Math.floor(((performance.now() - t0) / 1000) * FPS);
      if (frame >= total) return resolve();
      drawFrame(frame);
      opts.onProgress?.(frame / total);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }).finally(() => {
    for (const a of audios) a.pause();
    for (const el of media.values()) if (el instanceof HTMLVideoElement) el.pause();
  });

  const stopped = new Promise<void>((r) => (recorder.onstop = () => r()));
  recorder.stop();
  await stopped;
  await audioCtx.close();
  opts.onProgress?.(1);
  return { blob: new Blob(chunks, { type: mime.split(";")[0] }), mime: mime.split(";")[0]! };
}
