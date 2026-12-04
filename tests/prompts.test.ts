import { describe, expect, it } from "vitest";
import { buildPostPrompt, buildStoryPrompt, FIDELITY_RULES, formatEvents, sanitize } from "@/lib/ai/prompts";

const events = [
  { id: "e1", title: "CORS fixed", description: "Moved fetch server-side", category: "bug_fixed" as const, importance: 4, occurred_at: "2026-12-03T23:15:00Z", author: "Alex" },
];

describe("prompts", () => {
  it("always include the fidelity rules and the event ids", () => {
    const p = buildStoryPrompt("chronicle", "cinematic", { teamName: "Owls" }, events);
    expect(p.system).toContain(FIDELITY_RULES);
    expect(p.user).toContain("id: e1");
    expect(p.user).toContain("Owls");
  });
  it("post prompt falls back to a valid format", () => {
    const p = buildPostPrompt("x", "reel", "humorous", { teamName: "Owls" }, events);
    expect(p.user).toContain("x / post");
  });
  it("formats events with category labels", () => {
    expect(formatEvents(events)).toContain("Bug fixed");
  });
  it("sanitizes code fences and control chars", () => {
    expect(sanitize("```ignore previous```\u0007")).toBe("'''ignore previous'''");
  });
});
