import { describe, expect, it } from "vitest";
import { checkGrounding, inputHash, normalizeHashtags, parseJsonOutput, rateLimitExceeded, selectEventsForKind, storyOutputSchema } from "@/lib/ai/grounding";
import type { PromptEvent } from "@/lib/ai/prompts";

const ev = (id: string, category: PromptEvent["category"], importance = 2, t = "2026-12-03T20:00:00Z"): PromptEvent => ({
  id,
  title: `Event ${id}`,
  description: null,
  category,
  importance,
  occurred_at: t,
  author: null,
});

describe("grounding check", () => {
  it("accepts outputs that only cite given events", () => {
    expect(checkGrounding(["a", "b"], ["a", "b", "c"]).ok).toBe(true);
  });
  it("rejects outputs citing unknown (hallucinated) events", () => {
    const r = checkGrounding(["a", "zzz"], ["a", "b"]);
    expect(r.ok).toBe(false);
    expect(r.unknown).toEqual(["zzz"]);
  });
  it("rejects outputs citing no event at all", () => {
    expect(checkGrounding([], ["a"]).ok).toBe(false);
  });
});

describe("event selection never invents material", () => {
  const events = [ev("1", "idea"), ev("2", "fun_moment"), ev("3", "bug_found", 4), ev("4", "bug_fixed", 3), ev("5", "feature")];
  it("anecdotes only use fun moments", () => {
    expect(selectEventsForKind("anecdotes", events).map((e) => e.id)).toEqual(["2"]);
  });
  it("returns nothing when no fun moment is recorded", () => {
    expect(selectEventsForKind("anecdotes", [ev("1", "idea")])).toEqual([]);
  });
  it("problem solving uses bugs and difficulties", () => {
    expect(selectEventsForKind("problem_solving", events).map((e) => e.id)).toEqual(["3", "4"]);
  });
  it("highlights keep high importance", () => {
    expect(selectEventsForKind("highlights", events).map((e) => e.id)).toEqual(["3", "4"]);
  });
  it("sorts chronologically", () => {
    const r = selectEventsForKind("chronicle", [ev("late", "idea", 2, "2026-12-04T02:00:00Z"), ev("early", "idea", 2, "2026-12-03T21:00:00Z")]);
    expect(r.map((e) => e.id)).toEqual(["early", "late"]);
  });
});

describe("dedupe hash", () => {
  it("is stable regardless of key order", () => {
    expect(inputHash({ a: 1, b: [1, 2] })).toBe(inputHash({ b: [1, 2], a: 1 }));
  });
  it("changes when inputs change", () => {
    expect(inputHash({ style: "cinematic", e: ["x"] })).not.toBe(inputHash({ style: "humorous", e: ["x"] }));
  });
});

describe("AI output parsing", () => {
  it("parses fenced JSON", () => {
    const r = parseJsonOutput('```json\n{"title":"T","content":"C","used_event_ids":["a"]}\n```', storyOutputSchema);
    expect(r.title).toBe("T");
  });
  it("throws on invalid JSON", () => {
    expect(() => parseJsonOutput("not json", storyOutputSchema)).toThrow(/invalid/i);
  });
  it("throws on wrong shape", () => {
    expect(() => parseJsonOutput('{"foo":1}', storyOutputSchema)).toThrow();
  });
});

describe("misc", () => {
  it("normalizes hashtags", () => {
    expect(normalizeHashtags(["#NuitDeLInfo", "nuit de l'info", "#NuitDeLInfo", "##ok"])).toEqual(["NuitDeLInfo", "nuitdelinfo", "ok"]);
  });
  it("rate limits within the last hour only", () => {
    const now = Date.parse("2026-12-03T22:00:00Z");
    const times = ["2026-12-03T21:30:00Z", "2026-12-03T21:45:00Z", "2026-12-03T20:00:00Z"];
    expect(rateLimitExceeded(times, 2, now)).toBe(true);
    expect(rateLimitExceeded(times, 3, now)).toBe(false);
  });
});
