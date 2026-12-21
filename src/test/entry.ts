import type { Entry } from "@/lib/db";
import type { TrackerId } from "@/lib/trackers";

/** A complete Entry for tests. */
export function makeEntry(type: TrackerId, values: Entry["values"], over: Partial<Entry> = {}): Entry {
  const at = over.at ?? "2026-03-10T09:00:00.000Z";
  return { id: `${type}-${Math.random().toString(36).slice(2, 8)}`, type, at, day: at.slice(0, 10), values, createdAt: 1, updatedAt: 1, ...over };
}
