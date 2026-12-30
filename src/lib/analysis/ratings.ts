/**
 * Energy, mood and pain are scored in their own diaries and in the end-of-day
 * recap. The recap fills in days with nothing else, so a day isn't counted twice.
 */
import type { Entry } from "@/lib/db";
import { avg, num, round1 } from "./stats";
import { painScore } from "./symptoms";

export type RatingId = "energy" | "mood" | "pain";

/** How many days something was scored on, and the average score. A pain score of 0 is a day without pain. */
export function ratingSummary(entries: Entry[], id: RatingId): { days: number; avg?: number } {
  const own: { day: string; value: number }[] = [];
  const recap: typeof own = [];
  for (const e of entries) {
    const value = e.type === "recap" ? num(e.values[id]) : id === "pain" ? painScore(e) : e.type === id ? num(e.values[id]) : undefined;
    if (value === undefined || (id === "pain" && value === 0)) continue;
    (e.type === "recap" ? recap : own).push({ day: e.day, value });
  }
  const days = new Set(own.map((x) => x.day));
  const all = [...own, ...recap.filter((x) => !days.has(x.day))];
  return { days: new Set(all.map((x) => x.day)).size, avg: round1(avg(all.map((x) => x.value))) };
}
