"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { db, isLive, type FieldValue } from "@/lib/db";
import { formatValue } from "@/lib/format";
import type { Tracker } from "@/lib/trackers";

export interface RepeatOption {
  key: string;
  label: string;
  values: Record<string, FieldValue>;
  count: number;
  lastAt: string;
}

const empty = (v: FieldValue) => v === undefined || v === null || v === "" || (Array.isArray(v) && v.length === 0);

/**
 * The things someone logs most often in a diary, built from their recent
 * entries: their medicines, usual drinks, usual meals, usual headache pattern.
 */
export function useRepeatOptions(tracker: Tracker, limit = 8): RepeatOption[] {
  const repeat = tracker.repeat;
  return (
    useLiveQuery(async () => {
      if (!repeat) return [];
      const rows = (await db.entries.where("type").equals(tracker.id).filter(isLive).toArray()).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 200);
      const byKey = new Map<string, RepeatOption>();
      for (const e of rows) {
        if (repeat.onlyWhen && !repeat.onlyWhen.in.includes(String(e.values[repeat.onlyWhen.field]))) continue;
        const labelParts: string[] = [];
        for (const id of repeat.label) {
          const field = tracker.fields.find((f) => f.id === id);
          const text = field ? formatValue(field, e.values[id]) : null;
          if (text) labelParts.push(text);
        }
        if (!labelParts.length) continue;
        const label = labelParts.join(" · ");
        const key = label.toLowerCase();
        const existing = byKey.get(key);
        if (existing) {
          existing.count++;
          continue;
        }
        const values: Record<string, FieldValue> = {};
        for (const id of repeat.fields) if (!empty(e.values[id])) values[id] = e.values[id];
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
