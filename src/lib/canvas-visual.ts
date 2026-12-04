import type { PostVisual } from "./types";

export function visualSize(platform: string, format: string): { w: number; h: number } {
  if (format === "story" || format === "reel" || format === "script") return { w: 1080, h: 1920 };
  if (platform === "linkedin") return { w: 1200, h: 627 };
  if (platform === "x") return { w: 1600, h: 900 };
  return { w: 1080, h: 1080 };
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

/** Compose the post visual on a Canvas (gradient template + headline + emoji + optional photo). */
export async function renderVisual(visual: PostVisual, size: { w: number; h: number }, teamName: string, imageUrl?: string | null): Promise<HTMLCanvasElement> {
  const { w, h } = size;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, visual.from ?? "#7c3aed");
  g.addColorStop(1, visual.to ?? "#06b6d4");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  if (imageUrl) {
    try {
      const img = await new Promise<HTMLImageElement>((res, rej) => {
        const i = new Image();
        i.crossOrigin = "anonymous";
        i.onload = () => res(i);
        i.onerror = rej;
        i.src = imageUrl;
      });
      const scale = Math.max(w / img.width, h / img.height);
      ctx.globalAlpha = 0.45;
      ctx.drawImage(img, (w - img.width * scale) / 2, (h - img.height * scale) / 2, img.width * scale, img.height * scale);
      ctx.globalAlpha = 1;
      const shade = ctx.createLinearGradient(0, h * 0.3, 0, h);
      shade.addColorStop(0, "rgba(0,0,0,0)");
      shade.addColorStop(1, "rgba(0,0,0,0.65)");
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, w, h);
    } catch {
      /* image is optional */
    }
  }

  // glow orbs
  const orb = ctx.createRadialGradient(w * 0.85, h * 0.15, 0, w * 0.85, h * 0.15, Math.max(w, h) * 0.5);
  orb.addColorStop(0, "rgba(255,255,255,0.25)");
  orb.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = orb;
  ctx.fillRect(0, 0, w, h);

  const pad = Math.round(w * 0.08);
  const base = Math.min(w, h);
  ctx.textBaseline = "top";

  ctx.font = `${Math.round(base * 0.16)}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
  ctx.fillText(visual.emoji ?? "✨", pad, pad);

  ctx.fillStyle = visual.text ?? "#ffffff";
  const fontSize = Math.round(base * (h > w ? 0.1 : 0.085));
  ctx.font = `700 ${fontSize}px ${visual.template === "Midnight" ? "Consolas, monospace" : '"Space Grotesk", "Segoe UI", sans-serif'}`;
  const lines = wrap(ctx, visual.headline, w - pad * 2).slice(0, 5);
  const lineH = fontSize * 1.12;
  let y = h - pad - lines.length * lineH - base * 0.08;
  for (const l of lines) {
    ctx.fillText(l, pad, y);
    y += lineH;
  }

  ctx.globalAlpha = 0.85;
  ctx.font = `600 ${Math.round(base * 0.032)}px "Segoe UI", sans-serif`;
  ctx.fillText(`${teamName.toUpperCase()}  ·  NIGHT STORY AI`, pad, h - pad - base * 0.04);
  ctx.globalAlpha = 1;
  return canvas;
}
