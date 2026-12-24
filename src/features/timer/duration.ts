import type { FieldValue } from "@/lib/db";
import type { RunningTimer } from "@/lib/settings";
import type { Tracker } from "@/lib/trackers";

/** "45 min", "2 h 10 min", "3 days". */
export function elapsed(ms: number) {
  const mins = Math.max(0, Math.floor(ms / 60_000));
  if (mins < 1) return "just started";
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  if (h >= 48) return `${Math.floor(h / 24)} days`;
  return mins % 60 ? `${h} h ${mins % 60} min` : `${h} h`;
}

/** What the form starts with when a timer stops: when it began, and how long it was. */
export function stopTimer(tracker: Tracker, timer: RunningTimer, now: number): { at: string; values: Record<string, FieldValue> } | null {
  if (!tracker.timer) return null;
  const { field: id, unit } = tracker.timer;
  const field = tracker.fields.find((f) => f.id === id);
  if (field?.type !== "number") return null;
  const step = field.step ?? 1;
  const raw = (now - timer.startedAt) / (unit === "hours" ? 3_600_000 : 60_000);
  const n = Math.min(field.max ?? Infinity, Math.max(step, Math.round(raw / step) * step));
  return { at: new Date(timer.startedAt).toISOString(), values: { [id]: n } };
}
