import type { Entry } from "@/lib/db";
import { sideOf } from "@/lib/body-map";
import { arr } from "./stats";
import { painkillerDays } from "./painkillers";
import { headacheDays } from "./symptoms";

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
 * aspirin or NSAIDs on 15+ days a month, for 3 months or more. Painkillers from
 * the medicines diary count too, and headaches from any diary. Empty if no headaches were logged.
 */
export function headacheByMonth(entries: Entry[]): MonthHeadache[] {
  const headaches = headacheDays(entries);
  if (!headaches.size) return [];
  const { simple, strong } = painkillerDays(entries);
  const months = new Set([...headaches, ...simple, ...strong].map((d) => d.slice(0, 7)));
  const inMonth = (days: Set<string>, month: string) => [...days].filter((d) => d.startsWith(month)).length;
  return [...months].sort().map((month) => ({
    month,
    label: new Date(`${month}-15T12:00:00`).toLocaleDateString("en-GB", { month: "short", year: "numeric" }),
    headacheDays: inMonth(headaches, month),
    simpleDays: inMonth(simple, month),
    strongDays: inMonth(strong, month),
  }));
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
