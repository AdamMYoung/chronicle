"use client";

import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, isLive, setMeta, type Entry } from "@/lib/db";
import type { TrackerId } from "@/lib/trackers";
import { readable, readableAll } from "@/lib/entry-shape";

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

export function useMeta<T>(key: string, fallback: T): [T, (v: T) => Promise<void>, boolean] {
  const row = useLiveQuery(async () => (await db.meta.get(key)) ?? null, [key]);
  const loaded = row !== undefined;
  const value = (row?.value as T | undefined) ?? fallback;
  return [value, (v: T) => setMeta(key, v), loaded];
}

/** Like useMeta, but keeps a local copy so text inputs don't lag while typing. */
export function usePersistentState<T>(key: string, fallback: T): [T, (v: T) => void] {
  const [stored, setStored] = useMeta<T>(key, fallback);
  const [local, setLocal] = useState<{ v: T } | null>(null);
  return [
    local ? local.v : stored,
    (v: T) => {
      setLocal({ v });
      void setStored(v);
    },
  ];
}

/** Entries changed on this device since the last successful Google Drive sync. */
export function usePendingChanges() {
  return useLiveQuery(async () => {
    const last = ((await db.meta.get("driveLastSync"))?.value as number | undefined) ?? 0;
    return db.entries.where("updatedAt").above(last).count();
  }, []);
}
