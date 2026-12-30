import type { Entry } from "@/lib/db";
import { CAFFEINATED, drinkTotals } from "@/lib/drinks";
import { shiftDay } from "@/lib/format";
import { TRACKER_MAP, fieldOptionLabel } from "@/lib/trackers";
import { arr, num } from "./stats";
import { crashDays, headacheDays, painScore, symptomDays, worstScore } from "./symptoms";

export type OutcomeId = "bad-day" | "rough-day" | "headache" | "loose" | "hard" | "pain" | "crash" | `symptom:${string}`;

export const OUTCOMES: { id: OutcomeId; label: string }[] = [
  { id: "bad-day", label: "A bad symptom day (5+/10)" },
  { id: "rough-day", label: "A rough day overall (rated 3 or less in your recap)" },
  { id: "headache", label: "A headache" },
  { id: "pain", label: "Pain 5+/10" },
  { id: "loose", label: "Loose stools (type 6–7)" },
  { id: "hard", label: "Hard stools (type 1–2)" },
  { id: "crash", label: "A crash after activity" },
];

function outcomeDays(entries: Entry[], outcome: OutcomeId): Set<string> {
  if (outcome === "headache") return headacheDays(entries);
  if (outcome === "crash") return crashDays(entries);
  if (outcome.startsWith("symptom:")) return symptomDays(entries, (id) => id === outcome.slice(8));
  const s = new Set<string>();
  for (const e of entries) {
    const v = e.values;
    const hit =
      (outcome === "bad-day" && (worstScore(e) ?? 0) >= 5) ||
      (outcome === "rough-day" && e.type === "recap" && (num(v.overall) ?? 10) <= 3) ||
      (outcome === "pain" && (painScore(e) ?? (e.type === "recap" ? num(v.pain) : 0) ?? 0) >= 5) ||
      (outcome === "loose" && e.type === "bowel" && (num(v.bristol) ?? 0) >= 6) ||
      (outcome === "hard" && e.type === "bowel" && (num(v.bristol) ?? 9) <= 2);
    if (hit) s.add(e.day);
  }
  return s;
}

/** Drinks that are also a food diary tick box, so either place counts. */
const DRINK_CONTAINS: Record<string, string> = { alcohol: "alcohol", milk: "dairy", fizzy: "fizzy", ...Object.fromEntries(CAFFEINATED.map((d) => [d, "caffeine"])) };

function exposures(entries: Entry[]): Map<string, { label: string; days: Set<string> }> {
  const map = new Map<string, { label: string; days: Set<string> }>();
  const add = (id: string, label: string, day: string) => {
    const cur = map.get(id) ?? { label, days: new Set() };
    cur.days.add(day);
    map.set(id, cur);
  };
  const containsField = TRACKER_MAP.food.fields.find((f) => f.id === "contains")!;
  const had = (c: string, day: string) => add(`food:${c}`, `having ${fieldOptionLabel(containsField, c).toLowerCase()}`, day);
  for (const e of entries) {
    const v = e.values;
    if (e.type === "food") for (const c of arr(v.contains)) had(c, e.day);
    if (e.type === "sleep" && (num(v.hours) ?? 99) < 6) add("short-sleep", "less than 6 hours' sleep", e.day);
    if (e.type === "period" && ["light", "medium", "heavy", "flooding"].includes(String(v.flow))) add("period", "being on your period", e.day);
    if (e.type === "mood" && (num(v.stress) ?? 0) >= 7) add("stress", "high stress (7+/10)", e.day);
    if (e.type === "energy" && v.activity === "busy") add("busy", "a busy / pushed-through day", e.day);
  }
  for (const day of symptomDays(entries, (id) => id === "unrefreshing-sleep")) add("unrefreshed", "unrefreshing sleep", day);
  // Drinks are judged per day, using every drink logged that day.
  const drinkDays = new Map<string, Entry[]>();
  for (const e of entries) if (e.type === "drink" || (e.type === "bladder" && e.values.kind === "drink")) drinkDays.set(e.day, [...(drinkDays.get(e.day) ?? []), e]);
  for (const [day, list] of drinkDays) {
    const t = drinkTotals(list);
    if (t.caffeinated >= 3) add("caffeine", "3 or more caffeinated drinks", day);
    if (t.total > 0 && t.total < 1000) add("low-fluid", "less than 1 litre to drink", day);
    for (const type of Object.keys(t.counts)) if (Object.hasOwn(DRINK_CONTAINS, type)) had(DRINK_CONTAINS[type], day);
  }
  return map;
}

export interface Pattern {
  id: string;
  label: string;
  exposedDays: number;
  hitAfter: number;
  rateExposed: number;
  rateOther: number;
}

/**
 * For each possible factor, how often did the outcome happen on the same day
 * or within `lagDays` after, compared with other logged days?
 */
export function findPatterns(entries: Entry[], outcome: OutcomeId, lagDays = 1, minDays = 3): Pattern[] {
  const out = outcomeDays(entries, outcome);
  const active = [...new Set(entries.map((e) => e.day))].sort();
  if (active.length < 7) return [];
  const followed = (day: string) => Array.from({ length: lagDays + 1 }, (_, k) => shiftDay(day, k)).some((d) => out.has(d));
  const results: Pattern[] = [];
  for (const [id, { label, days }] of exposures(entries)) {
    if (days.size < minDays) continue;
    const others = active.filter((d) => !days.has(d));
    if (others.length < minDays) continue;
    const hitAfter = [...days].filter(followed).length;
    const rateExposed = hitAfter / days.size;
    const rateOther = others.filter(followed).length / others.length;
    results.push({ id, label, exposedDays: days.size, hitAfter, rateExposed, rateOther });
  }
  return results.sort((a, b) => b.rateExposed - b.rateOther - (a.rateExposed - a.rateOther));
}
