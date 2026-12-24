import type { Entry, FieldValue } from "@/lib/db";
import { repeatFrom } from "@/lib/repeat";
import { getTracker } from "@/lib/trackers";
import type { RecordData } from "@/lib/records";

export interface UsualItem {
  key: string;
  type: string;
  label: string;
  values: Record<string, FieldValue>;
}

/** The kinds of thing people have the same of, day after day. */
const REPEATED = ["food", "drink", "medication"];

/** What has been logged lately that could go in a usual, most recent first, each once. */
export function usualChoices(entries: Entry[], limit = 16): UsualItem[] {
  const out = new Map<string, UsualItem>();
  for (const e of [...entries].sort((a, b) => b.at.localeCompare(a.at))) {
    const tracker = getTracker(e.type);
    if (!tracker || !REPEATED.includes(e.type) || e.values.reason === "stopped") continue;
    const same = repeatFrom(tracker, e);
    if (!same) continue;
    if (same.values.reason === "new") same.values.reason = "regular";
    const key = `${e.type}|${same.label.toLowerCase()}`;
    if (!out.has(key)) out.set(key, { key, type: e.type, label: same.label, values: same.values });
    if (out.size >= limit) break;
  }
  return [...out.values()];
}

/** The parts of a usual this version can log. */
export const loggable = (usual: RecordData["usual"]) => usual.items.filter((i) => getTracker(i.type));
