import type { Entry } from "@/lib/db";
import { num, round1 } from "./stats";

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
