"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { db, isLive, type FieldValue } from "@/lib/db";
import { readableAll } from "@/lib/entry-shape";
import { repeatFrom } from "@/lib/repeat";
import type { Tracker } from "@/lib/trackers";

export interface RepeatOption {
  key: string;
  label: string;
  values: Record<string, FieldValue>;
  count: number;
  lastAt: string;
}

/**
 * The things someone logs most often in a diary, built from their recent
 * entries: their medicines, usual drinks, usual meals, usual headache pattern.
 */
export function useRepeatOptions(tracker: Tracker, limit = 8): RepeatOption[] {
  const repeat = tracker.repeat;
  return (
    useLiveQuery(async () => {
      if (!repeat) return [];
      const rows = readableAll(await db.entries.where("type").equals(tracker.id).filter(isLive).toArray()).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 200);
      const byKey = new Map<string, RepeatOption>();
      for (const e of rows) {
        const same = repeatFrom(tracker, e);
        if (!same) continue;
        const { label, values } = same;
        const key = label.toLowerCase();
        const existing = byKey.get(key);
        if (existing) {
          existing.count++;
          continue;
        }
        byKey.set(key, { key, label, values, count: 1, lastAt: e.at });
      }
      let options = [...byKey.values()];
      if (tracker.id === "medication") {
        // A medicine whose latest entry says it was stopped isn't offered again,
        // and "started today" becomes a regular dose when repeated.
        options = options.filter((o) => o.values.reason !== "stopped");
        for (const o of options) if (o.values.reason === "new") o.values.reason = "regular";
      }
      return options.sort((a, b) => b.count - a.count || b.lastAt.localeCompare(a.lastAt)).slice(0, limit);
    }, [tracker.id]) ?? []
  );
}
