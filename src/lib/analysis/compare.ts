import type { Entry } from "@/lib/db";
import { shiftDay } from "@/lib/format";
import { painkillerDays } from "./painkillers";
import { ratingSummary } from "./ratings";
import { averageOf } from "./stats";
import { headacheDays, painScore } from "./symptoms";

export interface Comparison {
  /** Days on each side. Always the same, so counts can be put side by side. */
  length: number;
  before: { from: string; to: string; logged: number };
  after: { from: string; to: string; logged: number };
  rows: { id: string; label: string; before?: number; after?: number; unit: string }[];
}

/** Fewer logged days than this on either side says too little to show. */
export const MIN_COMPARE_DAYS = 5;

const daysOf = (entries: Entry[], test: (e: Entry) => boolean) => new Set(entries.filter(test).map((e) => e.day)).size;

const MEASURES: { id: string; label: string; unit: string; of: (entries: Entry[]) => number | undefined; /** Only when this diary was kept. */ needs: (e: Entry) => boolean }[] = [
  { id: "symptom", label: "Symptom severity, average", unit: "/10", of: (es) => averageOf(es, "symptom", "severity"), needs: (e) => e.type === "symptom" },
  { id: "headache", label: "Days with a headache", unit: "days", of: (es) => headacheDays(es).size, needs: (e) => headacheDays([e]).size > 0 },
  { id: "painkillers", label: "Days with a painkiller", unit: "days", of: (es) => painkillerDays(es).any.size, needs: (e) => painkillerDays([e]).any.size > 0 },
  { id: "pain", label: "Pain, average", unit: "/10", of: (es) => ratingSummary(es, "pain").avg, needs: (e) => painScore(e) !== undefined || ratingSummary([e], "pain").days > 0 },
  { id: "energy", label: "Energy, average (higher is better)", unit: "/10", of: (es) => ratingSummary(es, "energy").avg, needs: (e) => ratingSummary([e], "energy").days > 0 },
  { id: "mood", label: "Mood, average (higher is better)", unit: "/10", of: (es) => ratingSummary(es, "mood").avg, needs: (e) => ratingSummary([e], "mood").days > 0 },
  { id: "sleep", label: "Sleep a night, average", unit: "hours", of: (es) => averageOf(es, "sleep", "hours"), needs: (e) => e.type === "sleep" },
  { id: "loose", label: "Days with loose stools (type 6–7)", unit: "days", of: (es) => daysOf(es, (e) => e.type === "bowel" && Number(e.values.bristol) >= 6), needs: (e) => e.type === "bowel" },
  { id: "recap", label: "Day overall, average (higher is better)", unit: "/10", of: (es) => averageOf(es, "recap", "overall"), needs: (e) => e.type === "recap" },
];

/**
 * The same number of days either side of a date, side by side. Says what
 * changed, never why. The date itself counts as "after".
 */
export function compareAround(entries: Entry[], date: string, length: number, today: string): Comparison {
  // Not enough days since: look at fewer on both sides instead of comparing 28 with 10.
  let n = 0;
  while (n < length && shiftDay(date, n) <= today) n++;
  const side = (from: string, to: string) => {
    const list = entries.filter((e) => e.day >= from && e.day <= to);
    return { list, info: { from, to, logged: new Set(list.map((e) => e.day)).size } };
  };
  const a = side(shiftDay(date, -n), shiftDay(date, -1));
  const b = side(date, shiftDay(date, n - 1));
  const rows = MEASURES.filter((m) => a.list.some(m.needs) || b.list.some(m.needs)).map((m) => ({ id: m.id, label: m.label, unit: m.unit, before: m.of(a.list), after: m.of(b.list) }));
  return { length: n, before: a.info, after: b.info, rows };
}

/** Dates worth comparing around: medicines that were started or stopped, newest first. */
export function changeDates(entries: Entry[]): { day: string; label: string }[] {
  const out = new Map<string, { day: string; label: string }>();
  const seen = new Set<string>();
  for (const e of [...entries].sort((a, b) => a.at.localeCompare(b.at))) {
    if (e.type !== "medication") continue;
    const name = String(e.values.name ?? "").trim();
    if (!name) continue;
    const key = name.toLowerCase();
    const reason = e.values.reason;
    // A regular medicine may have been going long before the diary, so its first entry isn't called a start.
    if (reason === "new") out.set(`${key}+${e.day}`, { day: e.day, label: `Started ${name}` });
    else if (reason === "regular" && !seen.has(key)) out.set(`${key}+${e.day}`, { day: e.day, label: `First logged ${name}` });
    seen.add(key);
    if (reason === "stopped") out.set(`${key}-${e.day}`, { day: e.day, label: `Stopped ${name}` });
  }
  return [...out.values()].reverse();
}
