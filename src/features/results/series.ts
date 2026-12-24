import type { Entry } from "@/lib/db";

export interface ResultPoint {
  id: string;
  day: string;
  value?: number;
  words?: string;
  low?: number;
  high?: number;
}
export interface ResultSeries {
  key: string;
  name: string;
  unit: string;
  /** Oldest first. */
  points: ResultPoint[];
}

const num = (v: unknown) => (typeof v === "number" ? v : undefined);
const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/** One series per test. The same test in another unit is kept apart: the numbers can't share a line. */
export function resultSeries(entries: Entry[]): ResultSeries[] {
  const map = new Map<string, ResultSeries>();
  for (const e of [...entries].sort((a, b) => a.at.localeCompare(b.at))) {
    if (e.type !== "result") continue;
    const name = text(e.values.name);
    if (!name) continue;
    const unit = text(e.values.unit);
    const key = `${name}|${unit}`.toLowerCase();
    const s = map.get(key) ?? { key, name, unit, points: [] };
    s.points.push({ id: e.id, day: e.day, value: num(e.values.value), words: text(e.values.words) || undefined, low: num(e.values.low), high: num(e.values.high) });
    map.set(key, s);
  }
  return [...map.values()].sort((a, b) => b.points.at(-1)!.day.localeCompare(a.points.at(-1)!.day) || a.name.localeCompare(b.name));
}

/** The lab's range as printed: "13–150", "up to 5" or "over 30". */
export function rangeLabel({ low, high }: Pick<ResultPoint, "low" | "high">) {
  if (low !== undefined && high !== undefined) return `${low}–${high}`;
  if (high !== undefined) return `up to ${high}`;
  return low !== undefined ? `${low} or more` : "";
}

export const resultText = (s: Pick<ResultSeries, "unit">, p: ResultPoint) => [p.value !== undefined ? `${p.value}${s.unit ? ` ${s.unit}` : ""}` : "", p.words].filter(Boolean).join(", ") || "No result yet";
