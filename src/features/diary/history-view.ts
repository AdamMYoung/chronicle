/**
 * The History page remembers which diaries were selected, on this device only.
 * It is deliberately never put in the address: query strings can end up in
 * server logs and caches, and what someone looks at in a health diary is
 * private. The search text is not remembered at all.
 */
import { TRACKERS, type TrackerId } from "@/lib/trackers";

export const HISTORY_KEY = "chronicle.history-view";

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const KNOWN = new Set<string>(TRACKERS.map((t) => t.id));

export function readHistoryTypes(store?: Store): TrackerId[] {
  try {
    const saved = JSON.parse(store?.getItem(HISTORY_KEY) ?? "null");
    if (Array.isArray(saved)) return saved.filter((t): t is TrackerId => typeof t === "string" && KNOWN.has(t));
  } catch {
    // A damaged saved value just means starting from "All".
  }
  return [];
}

export function writeHistoryTypes(types: TrackerId[], store?: Store) {
  try {
    if (types.length) store?.setItem(HISTORY_KEY, JSON.stringify(types));
    else store?.removeItem(HISTORY_KEY);
  } catch {
    // Storage can be blocked (private browsing). Nothing is lost but the memory.
  }
}
