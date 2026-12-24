"use client";

import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, isLive, setSetting, type Entry } from "@/lib/db";
import type { TrackerId } from "@/lib/trackers";
import { readable, readableAll } from "@/lib/entry-shape";
import { readableRecord, type RecordKind, type StoredRecord } from "@/lib/records";
import { SETTINGS, type SettingKey, type SettingValue } from "@/lib/settings";

/** Live list of non-deleted entries, newest first, optionally filtered. */
export function useEntries(opts: { from?: string; to?: string; types?: TrackerId[] } = {}) {
  const { from, to, types } = opts;
  const key = `${from}|${to}|${types?.join(",")}`;
  return useLiveQuery(
    async () => {
      let coll =
        from || to
          ? db.entries.where("day").between(from ?? "0000-00-00", to ?? "9999-99-99", true, true)
          : db.entries.toCollection();
      coll = coll.filter((e) => isLive(e) && (!types || types.length === 0 || types.includes(e.type)));
      const rows = readableAll(await coll.toArray());
      return rows.sort((a, b) => b.at.localeCompare(a.at));
    },
    [key],
  ) as Entry[] | undefined;
}

/** undefined while loading, null if it isn't there (or was deleted). */
export function useEntry(id: string | null | undefined) {
  return useLiveQuery(async () => {
    const e = id ? await db.entries.get(id) : undefined;
    return e && isLive(e) ? readable(e) : null;
  }, [id]);
}

export function useEntryCount() {
  return useLiveQuery(async () => db.entries.filter(isLive).count(), []);
}

/** A setting, a way to change it, and whether it has been read yet. */
export function useSetting<K extends SettingKey>(key: K): [SettingValue<K>, (v: SettingValue<K>) => Promise<void>, boolean] {
  const row = useLiveQuery(async () => (await db.meta.get(key)) ?? null, [key]);
  const value = (row?.value as SettingValue<K> | undefined) ?? SETTINGS[key].fallback;
  return [value, (v) => setSetting(key, v), row !== undefined];
}

/** Like useSetting, but keeps a local copy so text inputs don't lag while typing. */
export function useSettingInput<K extends SettingKey>(key: K): [SettingValue<K>, (v: SettingValue<K>) => void] {
  const [stored, setStored] = useSetting(key);
  const [local, setLocal] = useState<{ v: SettingValue<K> } | null>(null);
  return [
    local ? local.v : stored,
    (v) => {
      setLocal({ v });
      void setStored(v);
    },
  ];
}

/** Live list of one kind of record, oldest first. Undefined while loading. */
export function useRecords<K extends RecordKind>(kind: K) {
  return useLiveQuery(async () => {
    const rows = await db.records.where("kind").equals(kind).toArray();
    return rows.filter(readableRecord).sort((a, b) => a.createdAt - b.createdAt) as StoredRecord<K>[];
  }, [kind]);
}

/** Entries and records changed on this device since the last Google Drive sync, or the last backup file. */
export function usePendingChanges(since: "driveLastSync" | "lastBackupAt" = "driveLastSync") {
  return useLiveQuery(async () => {
    const last = ((await db.meta.get(since))?.value as number | undefined) ?? 0;
    return (await db.entries.where("updatedAt").above(last).count()) + (await db.records.where("updatedAt").above(last).count());
  }, [since]);
}
