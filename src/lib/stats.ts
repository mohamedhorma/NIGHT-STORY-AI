import { CATEGORIES, type Category } from "./constants";

interface StatActivity {
  category: Category;
  occurred_at: string;
  author_member_id: string | null;
  importance: number;
}

export interface TeamStats {
  events: number;
  tasksDone: number;
  featuresBuilt: number;
  bugsFound: number;
  bugsFixed: number;
  openBugs: number;
  victories: number;
  elapsedMs: number;
  byCategory: { category: Category; label: string; count: number; color: string }[];
  byHour: { hour: string; count: number }[];
  byMember: { memberId: string; name: string; count: number }[];
}

export function computeStats(
  activities: StatActivity[],
  members: { id: string; display_name: string }[],
  startedAt: string,
  now = Date.now(),
): TeamStats {
  const count = (c: Category) => activities.filter((a) => a.category === c).length;
  const bugsFound = count("bug_found");
  const bugsFixed = count("bug_fixed");

  const byCategory = (Object.keys(CATEGORIES) as Category[])
    .map((c) => ({ category: c, label: CATEGORIES[c].label, count: count(c), color: CATEGORIES[c].color }))
    .filter((c) => c.count > 0);

  const hourMap = new Map<string, number>();
  const sorted = [...activities].sort((a, b) => a.occurred_at.localeCompare(b.occurred_at));
  for (const a of sorted) {
    const d = new Date(a.occurred_at);
    const key = `${d.toISOString().slice(0, 13)}:00`;
    hourMap.set(key, (hourMap.get(key) ?? 0) + 1);
  }
  const byHour = [...hourMap.entries()].map(([iso, n]) => ({
    hour: new Date(iso + ":00Z").toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }),
    count: n,
  }));

  const memberCount = new Map<string, number>();
  for (const a of activities) if (a.author_member_id) memberCount.set(a.author_member_id, (memberCount.get(a.author_member_id) ?? 0) + 1);
  const byMember = members.map((m) => ({ memberId: m.id, name: m.display_name, count: memberCount.get(m.id) ?? 0 })).sort((a, b) => b.count - a.count);

  return {
    events: activities.length,
    tasksDone: count("task_done"),
    featuresBuilt: count("feature"),
    bugsFound,
    bugsFixed,
    openBugs: Math.max(0, bugsFound - bugsFixed),
    victories: count("victory"),
    elapsedMs: Math.max(0, now - new Date(startedAt).getTime()),
    byCategory,
    byHour,
    byMember,
  };
}

/** Group a chronologically sorted list by calendar day for the timeline. */
export function groupByDay<T extends { occurred_at: string }>(items: T[]): { day: string; items: T[] }[] {
  const groups: { day: string; items: T[] }[] = [];
  for (const item of [...items].sort((a, b) => a.occurred_at.localeCompare(b.occurred_at))) {
    const day = new Date(item.occurred_at).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
    const last = groups[groups.length - 1];
    if (last && last.day === day) last.items.push(item);
    else groups.push({ day, items: [item] });
  }
  return groups;
}
