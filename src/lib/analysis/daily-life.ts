import type { Entry } from "@/lib/db";
import { TRACKER_MAP, fieldOptionLabel } from "@/lib/trackers";
import { arr, num } from "./stats";

const field = (id: string) => TRACKER_MAP["daily-life"].fields.find((f) => f.id === id)!;
const list = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;

/** On how many days each option of a field was ticked, most first. */
function dayCounts(entries: Entry[], id: string) {
  const map = new Map<string, Set<string>>();
  for (const e of entries) {
    if (e.type !== "daily-life") continue;
    for (const v of arr(e.values[id])) map.set(v, (map.get(v) ?? new Set()).add(e.day));
  }
  return [...map].map(([value, on]) => ({ value, label: fieldOptionLabel(field(id), value).toLowerCase(), days: on.size })).sort((a, b) => b.days - a.days);
}

/** The effect on daily life as plain sentences, ready to read out or print. */
export function dailyLifeSentences(entries: Entry[]): string[] {
  const missed = dayCounts(entries, "missed");
  const help = dayCounts(entries, "help");
  const hours = entries.reduce((sum, e) => sum + (e.type === "daily-life" ? (num(e.values.hours) ?? 0) : 0), 0);
  const out: string[] = [];
  const work = missed.find((m) => m.value === "work");
  if (work) out.push(`Missed or cut short work or study on ${days(work.days)}${hours ? ` (about ${hours} ${hours === 1 ? "hour" : "hours"})` : ""}.`);
  const other = missed.filter((m) => m !== work);
  if (other.length) out.push(`Also missed: ${list(other.slice(0, 5).map((m) => `${m.label} (${days(m.days)})`))}.`.replace("Also missed", work ? "Also missed" : "Missed"));
  if (help.length) out.push(`Needed help with ${list(help.map((h) => `${h.label} (${days(h.days)})`))}.`);
  return out;
}
