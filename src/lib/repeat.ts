import type { Entry, FieldValue } from "./db";
import { formatValue } from "./format";
import type { Tracker } from "./trackers";

const empty = (v: FieldValue) => v === undefined || v === null || v === "" || (Array.isArray(v) && v.length === 0);

/** What logging this entry again would copy, and what to call it. Null if it isn't something to repeat. */
export function repeatFrom(tracker: Tracker, e: Entry): { label: string; values: Record<string, FieldValue> } | null {
  const repeat = tracker.repeat;
  if (!repeat) return null;
  if (repeat.onlyWhen && !repeat.onlyWhen.in.includes(String(e.values[repeat.onlyWhen.field]))) return null;
  const parts: string[] = [];
  for (const id of repeat.label) {
    const field = tracker.fields.find((f) => f.id === id);
    const text = field ? formatValue(field, e.values[id]) : null;
    if (text) parts.push(text);
  }
  if (!parts.length) return null;
  const values: Record<string, FieldValue> = {};
  for (const id of repeat.fields) if (!empty(e.values[id])) values[id] = e.values[id];
  return { label: parts.join(" · "), values };
}
