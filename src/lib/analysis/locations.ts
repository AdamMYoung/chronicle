import type { Entry } from "@/lib/db";
import { arr } from "./stats";

/** How many entries of a type mention each body/head region. */
export function locationCounts(entries: Entry[], type: "pain" | "headache"): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const e of entries) {
    if (e.type !== type) continue;
    for (const id of arr(e.values.location)) counts[id] = (counts[id] ?? 0) + 1;
  }
  return counts;
}
