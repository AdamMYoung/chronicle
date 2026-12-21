/**
 * Simple, transparent analysis that runs entirely on the device.
 *
 * Deliberately plain: counts, averages and "how often did X follow Y". No
 * scoring, no diagnosis – the aim is to give the user and their clinician a
 * clear picture, not to tell them what's wrong.
 */
import type { Entry } from "./db";
import { shiftDay } from "./format";
import { TRACKER_MAP, fieldOptionLabel } from "./trackers";
import { symptomLabel } from "./symptoms";
import { sideOf } from "./body-map";
import { drinkTotals } from "./drinks";

export function daysBetween(from: string, to: string) {
  const out: string[] = [];
  for (let d = from; d <= to; d = shiftDay(d, 1)) out.push(d);
  return out;
}

const num = (v: unknown) => (typeof v === "number" ? v : undefined);
const arr = (v: unknown) => (Array.isArray(v) ? (v as string[]) : []);
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : undefined);
const round1 = (x: number | undefined) => (x === undefined ? undefined : Math.round(x * 10) / 10);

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
    const max = (type: string, field: string, recapField?: string) => {
      const xs = pick(type, field, recapField);
      return xs.length ? Math.max(...xs) : undefined;
    };
    const mean = (type: string, field: string, recapField?: string) => round1(avg(pick(type, field, recapField)));
    const naps = list.filter((e) => e.type === "nap");
    return {
      day,
      label: new Date(`${day}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
      symptom: max("symptom", "severity"),
      pain: max("pain", "severity", "pain"),
      headache: max("headache", "severity"),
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

export interface SymptomStat {
  id: string;
  label: string;
  days: number;
  count: number;
  avg?: number;
  max?: number;
}

export function symptomStats(entries: Entry[]): SymptomStat[] {
  const map = new Map<string, { days: Set<string>; count: number; sev: number[] }>();
  for (const e of entries) {
    if (e.type !== "symptom") continue;
    for (const s of arr(e.values.symptoms)) {
      const cur = map.get(s) ?? { days: new Set(), count: 0, sev: [] };
      cur.days.add(e.day);
      cur.count++;
      const sv = num(e.values.severity);
      if (sv !== undefined) cur.sev.push(sv);
      map.set(s, cur);
    }
  }
  return [...map.entries()]
    .map(([id, v]) => ({ id, label: symptomLabel(id), days: v.days.size, count: v.count, avg: round1(avg(v.sev)), max: v.sev.length ? Math.max(...v.sev) : undefined }))
    .sort((a, b) => b.days - a.days || (b.avg ?? 0) - (a.avg ?? 0));
}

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

export interface MonthHeadache {
  month: string;
  label: string;
  headacheDays: number;
  simpleDays: number;
  strongDays: number;
}

/**
 * Headache and painkiller days per calendar month. NICE CG150 asks clinicians
 * to be alert to medication overuse headache when triptans, opioids, ergots or
 * combination painkillers are taken on 10+ days a month, or paracetamol,
 * aspirin or NSAIDs on 15+ days a month, for 3 months or more.
 */
export function headacheByMonth(entries: Entry[]): MonthHeadache[] {
  const map = new Map<string, { h: Set<string>; s: Set<string>; x: Set<string> }>();
  for (const e of entries) {
    if (e.type !== "headache") continue;
    const m = e.day.slice(0, 7);
    const cur = map.get(m) ?? { h: new Set(), s: new Set(), x: new Set() };
    cur.h.add(e.day);
    const meds = arr(e.values.medClass);
    if (meds.includes("simple")) cur.s.add(e.day);
    if (meds.some((x) => ["triptan", "combination", "opioid"].includes(x))) cur.x.add(e.day);
    map.set(m, cur);
  }
  return [...map.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, v]) => ({
      month,
      label: new Date(`${month}-15T12:00:00`).toLocaleDateString("en-GB", { month: "short", year: "numeric" }),
      headacheDays: v.h.size,
      simpleDays: v.s.size,
      strongDays: v.x.size,
    }));
}

export function bristolDistribution(entries: Entry[]) {
  const counts = [1, 2, 3, 4, 5, 6, 7].map((type) => ({ type: `Type ${type}`, n: 0 }));
  let total = 0;
  let blood = 0;
  let urgent = 0;
  let fingers = 0;
  const days = new Set<string>();
  for (const e of entries) {
    if (e.type !== "bowel") continue;
    const b = num(e.values.bristol);
    if (b && b >= 1 && b <= 7) counts[b - 1].n++;
    total++;
    days.add(e.day);
    if (e.values.blood && e.values.blood !== "none") blood++;
    if (e.values.urgency === "urgent" || e.values.urgency === "accident") urgent++;
    if (e.values.fingers === true) fingers++;
  }
  return { counts, total, perDay: days.size ? round1(total / days.size) : undefined, blood, urgent, fingers };
}

export function periodSummary(entries: Entry[]) {
  const bleeding = new Set(
    entries.filter((e) => e.type === "period" && ["light", "medium", "heavy", "flooding"].includes(String(e.values.flow))).map((e) => e.day),
  );
  const sorted = [...bleeding].sort();
  const starts = sorted.filter((d) => ![1, 2, 3].some((k) => bleeding.has(shiftDay(d, -k))));
  const lengths: number[] = [];
  for (let i = 1; i < starts.length; i++) {
    lengths.push(Math.round((new Date(starts[i]).getTime() - new Date(starts[i - 1]).getTime()) / 86400000));
  }
  const heavyDays = entries.filter((e) => e.type === "period" && ["heavy", "flooding"].includes(String(e.values.flow))).length;
  const largeClots = entries.filter((e) => e.type === "period" && e.values.clots === "large").length;
  const pains = entries.filter((e) => e.type === "period").map((e) => num(e.values.pain)).filter((x): x is number => x !== undefined);
  return { starts, cycleLengths: lengths, bleedingDays: bleeding.size, heavyDays, largeClots, maxPain: pains.length ? Math.max(...pains) : undefined, avgPain: round1(avg(pains)) };
}

export function medicationSummary(entries: Entry[]) {
  const map = new Map<string, { name: string; dose?: string; first: string; last: string; times: number; effects: string[]; side: string[] }>();
  for (const e of [...entries].reverse()) {
    if (e.type !== "medication") continue;
    const name = String(e.values.name ?? "").trim();
    if (!name) continue;
    const k = name.toLowerCase();
    const cur = map.get(k) ?? { name, first: e.day, last: e.day, times: 0, effects: [], side: [] };
    cur.dose = (e.values.dose as string) || cur.dose;
    cur.last = e.day;
    cur.times++;
    if (typeof e.values.effect === "string") cur.effects.push(fieldOptionLabel(TRACKER_MAP.medication.fields.find((f) => f.id === "effect")!, e.values.effect));
    if (typeof e.values.sideEffects === "string" && e.values.sideEffects) cur.side.push(e.values.sideEffects);
    map.set(k, cur);
  }
  return [...map.values()];
}

/* ---------- Pattern finder ---------- */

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
  const s = new Set<string>();
  for (const e of entries) {
    const v = e.values;
    const hit =
      (outcome === "bad-day" && e.type === "symptom" && (num(v.severity) ?? 0) >= 5) ||
      (outcome === "rough-day" && e.type === "recap" && (num(v.overall) ?? 10) <= 3) ||
      (outcome === "headache" && e.type === "headache") ||
      (outcome === "pain" && e.type === "pain" && (num(v.severity) ?? 0) >= 5) ||
      (outcome === "loose" && e.type === "bowel" && (num(v.bristol) ?? 0) >= 6) ||
      (outcome === "hard" && e.type === "bowel" && (num(v.bristol) ?? 9) <= 2) ||
      (outcome === "crash" && e.type === "energy" && ["moderate", "severe"].includes(String(v.crash))) ||
      (outcome.startsWith("symptom:") && e.type === "symptom" && arr(v.symptoms).includes(outcome.slice(8)));
    if (hit) s.add(e.day);
  }
  return s;
}

function exposures(entries: Entry[]): Map<string, { label: string; days: Set<string> }> {
  const map = new Map<string, { label: string; days: Set<string> }>();
  const add = (id: string, label: string, day: string) => {
    const cur = map.get(id) ?? { label, days: new Set() };
    cur.days.add(day);
    map.set(id, cur);
  };
  const containsField = TRACKER_MAP.food.fields.find((f) => f.id === "contains")!;
  for (const e of entries) {
    const v = e.values;
    if (e.type === "food") for (const c of arr(v.contains)) add(`food:${c}`, `eating ${fieldOptionLabel(containsField, c).toLowerCase()}`, e.day);
    if (e.type === "sleep" && (num(v.hours) ?? 99) < 6) add("short-sleep", "less than 6 hours' sleep", e.day);
    if (e.type === "sleep" && v.refreshed === "no") add("unrefreshed", "unrefreshing sleep", e.day);
    if (e.type === "period" && ["light", "medium", "heavy", "flooding"].includes(String(v.flow))) add("period", "being on your period", e.day);
    if (e.type === "mood" && (num(v.stress) ?? 0) >= 7) add("stress", "high stress (7+/10)", e.day);
    if (e.type === "energy" && v.activity === "busy") add("busy", "a busy / pushed-through day", e.day);
  }
  // Drinks are judged per day, using every drink logged that day.
  const drinkDays = new Map<string, Entry[]>();
  for (const e of entries) if (e.type === "drink") drinkDays.set(e.day, [...(drinkDays.get(e.day) ?? []), e]);
  for (const [day, list] of drinkDays) {
    const t = drinkTotals(list);
    if (t.caffeinated >= 3) add("caffeine", "3 or more caffeinated drinks", day);
    if (t.total > 0 && t.total < 1000) add("low-fluid", "less than 1 litre to drink", day);
    if (t.alcohol > 0) add("alcohol", "drinking alcohol", day);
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

/* ---------- Where it hurts ---------- */

/** How many entries of a type mention each body/head region. */
export function locationCounts(entries: Entry[], type: "pain" | "headache"): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const e of entries) {
    if (e.type !== type) continue;
    for (const id of arr(e.values.location)) counts[id] = (counts[id] ?? 0) + 1;
  }
  return counts;
}

/** Headaches by side: one-sided headaches are one of the things NICE uses to tell headache types apart. */
export function headacheSides(entries: Entry[]) {
  const out = { left: 0, right: 0, both: 0, centre: 0, unknown: 0 };
  for (const e of entries) {
    if (e.type !== "headache") continue;
    const ids = arr(e.values.location);
    const s = sideOf(ids);
    if (!s) out.unknown++;
    else out[s]++;
  }
  return out;
}
