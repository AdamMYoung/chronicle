import type { Entry } from "@/lib/db";

export function impactStats(entries: Entry[]) {
  const days = new Map<string, number>();
  const rank: Record<string, number> = { none: 0, slowed: 1, some: 2, most: 3, all: 4 };
  for (const e of entries) {
    const v = e.values.impact;
    if (typeof v !== "string") continue;
    days.set(e.day, Math.max(days.get(e.day) ?? 0, rank[v] ?? 0));
  }
  const counts = [0, 0, 0, 0, 0];
  for (const r of days.values()) counts[r]++;
  return {
    slowed: counts[1],
    some: counts[2],
    most: counts[3],
    all: counts[4],
    anyStopped: counts[2] + counts[3] + counts[4],
    recordedDays: days.size,
  };
}
