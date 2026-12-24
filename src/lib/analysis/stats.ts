import type { Entry } from "@/lib/db";
import type { TrackerId } from "@/lib/trackers";

/** Small number helpers shared by every analysis. */
export const num = (v: unknown) => (typeof v === "number" ? v : undefined);
export const arr = (v: unknown) => (Array.isArray(v) ? (v as string[]) : []);
export const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : undefined);
export const round1 = (x: number | undefined) => (x === undefined ? undefined : Math.round(x * 10) / 10);

/** The average of one number field across a diary's entries, to one decimal place. */
export function averageOf(entries: Entry[], type: TrackerId, field: string) {
  return round1(avg(entries.filter((e) => e.type === type).flatMap((e) => num(e.values[field]) ?? [])));
}
