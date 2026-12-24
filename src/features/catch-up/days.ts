import { daysBetween } from "@/lib/analysis";
import type { Entry } from "@/lib/db";
import { shiftDay, summarise } from "@/lib/format";
import { CARE_TRACKERS } from "@/lib/trackers";

/** Recent days with nothing logged, newest first. Days before the diary began aren't gaps. */
export function missedDays(entries: Entry[], today: string, lookBack = 7): string[] {
  const kept = new Set(entries.filter((e) => !CARE_TRACKERS.includes(e.type)).map((e) => e.day));
  const first = [...kept].sort()[0];
  if (!first || first >= today) return [];
  const from = [first, shiftDay(today, -lookBack)].sort()[1];
  return daysBetween(from, shiftDay(today, -1)).filter((d) => !kept.has(d)).reverse();
}

export interface Copy {
  entry: Entry;
  /** When the copy would be: the same time of day, today. */
  at: string;
  /** Ticked to start with. */
  on: boolean;
}

/**
 * Yesterday's entries, ready to log again today. Ones already logged today, or
 * whose time hasn't come yet, start unticked.
 */
export function sameAgain(yesterday: Entry[], today: Entry[], now: Date): Copy[] {
  const key = (e: Entry) => `${e.type}|${summarise(e)}`;
  // Counted, not just looked up: two coffees yesterday and one so far leaves one to add.
  const have = new Map<string, number>();
  for (const e of today) have.set(key(e), (have.get(key(e)) ?? 0) + 1);
  return yesterday
    .filter((e) => !CARE_TRACKERS.includes(e.type) && !(e.type === "medication" && ["new", "stopped"].includes(String(e.values.reason))))
    .sort((a, b) => a.at.localeCompare(b.at))
    .map((entry) => {
      const at = new Date(entry.at);
      at.setFullYear(now.getFullYear(), now.getMonth(), now.getDate());
      const left = have.get(key(entry)) ?? 0;
      if (left) have.set(key(entry), left - 1);
      const later = !entry.allDay && at > now;
      return { entry, at: (later ? now : at).toISOString(), on: !left && !later };
    });
}
