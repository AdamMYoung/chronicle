import type { Entry } from "@/lib/db";
import { TRACKER_MAP, fieldOptionLabel } from "@/lib/trackers";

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
