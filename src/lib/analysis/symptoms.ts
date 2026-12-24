import type { Entry } from "@/lib/db";
import { symptomLabel } from "@/lib/symptoms";
import { arr, avg, num, round1 } from "./stats";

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
