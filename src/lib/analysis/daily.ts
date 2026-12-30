import type { Entry } from "@/lib/db";
import { shiftDay } from "@/lib/format";
import { avg, num, round1 } from "./stats";
import { headacheScore, painScore } from "./symptoms";

export function daysBetween(from: string, to: string) {
  const out: string[] = [];
  for (let d = from; d <= to; d = shiftDay(d, 1)) out.push(d);
  return out;
}

export interface DayPoint {
  day: string;
  label: string;
  symptom?: number;
  pain?: number;
  headache?: number;
  energy?: number;
  sleep?: number;
  mood?: number;
  /** Minutes napped, added up over the day. */
  napMins?: number;
  naps?: number;
  /** The end-of-day recap's overall rating (0-10, higher is better). */
  recap?: number;
}

export function dailySeries(entries: Entry[], from: string, to: string): DayPoint[] {
  const byDay = new Map<string, Entry[]>();
  for (const e of entries) byDay.set(e.day, [...(byDay.get(e.day) ?? []), e]);
  return daysBetween(from, to).map((day) => {
    const list = byDay.get(day) ?? [];
    // The end-of-day recap feeds the same lines as the diary it overlaps with.
    const pick = (type: string, field: string, recapField?: string) =>
      list
        .filter((e) => e.type === type || (recapField && e.type === "recap"))
        .map((e) => num(e.values[e.type === type ? field : recapField!]))
        .filter((x): x is number => x !== undefined);
    const max = (score: (e: Entry) => number | undefined) => {
      const xs = list.map(score).filter((x): x is number => x !== undefined);
      return xs.length ? Math.max(...xs) : undefined;
    };
    const mean = (type: string, field: string, recapField?: string) => round1(avg(pick(type, field, recapField)));
    const naps = list.filter((e) => e.type === "nap");
    return {
      day,
      label: new Date(`${day}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
      symptom: max((e) => (e.type === "symptom" ? num(e.values.severity) : undefined)),
      pain: max((e) => (e.type === "recap" ? num(e.values.pain) : painScore(e))),
      headache: max(headacheScore),
      energy: mean("energy", "energy", "energy"),
      sleep: mean("sleep", "hours"),
      mood: mean("mood", "mood", "mood"),
      napMins: naps.length ? naps.reduce((a, e) => a + (num(e.values.minutes) ?? 0), 0) : undefined,
      naps: naps.length || undefined,
      recap: mean("recap", "overall"),
    };
  });
}

/** Naps: how many, on how many days, and how long. */
export function napSummary(entries: Entry[]) {
  const naps = entries.filter((e) => e.type === "nap");
  const mins = naps.map((e) => num(e.values.minutes)).filter((x): x is number => x !== undefined);
  const days = new Set(naps.map((e) => e.day));
  return {
    count: naps.length,
    days: days.size,
    totalMins: mins.reduce((a, b) => a + b, 0),
    avgMins: mins.length ? Math.round(mins.reduce((a, b) => a + b, 0) / mins.length) : undefined,
    perDay: days.size ? round1(naps.length / days.size) : undefined,
  };
}
