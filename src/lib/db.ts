"use client";

/**
 * Local-first storage. All diary data lives in the browser's IndexedDB via
 * Dexie. Nothing here ever talks to a server.
 *
 * Deletes are soft (deletedAt) so they can be synced to the user's own cloud
 * storage and merged across devices without resurrecting deleted entries.
 */
import Dexie, { type EntityTable } from "dexie";
import type { TrackerId } from "./trackers";
import { migrateSleepNaps } from "./migrations";
import { HISTORY_KEY } from "./history-view";
import { clearSpeechConsent } from "./voice/consent";

export type FieldValue = string | number | boolean | string[] | null | undefined;

export interface Entry {
  id: string;
  type: TrackerId;
  /** ISO timestamp of when the event happened (user editable). */
  at: string;
  /** Local calendar day (yyyy-MM-dd) derived from `at`, for fast day queries. */
  day: string;
  values: Record<string, FieldValue>;
  /** Applies to the whole day rather than a time. `at` is then just a point inside that day. */
  allDay?: boolean;
  note?: string;
  createdAt: number;
  updatedAt: number;
  deletedAt?: number;
}

export interface Meta {
  key: string;
  value: unknown;
}

class ChronicleDB extends Dexie {
  entries!: EntityTable<Entry, "id">;
  meta!: EntityTable<Meta, "key">;

  constructor() {
    super("chronicle");
    this.version(1).stores({
      entries: "id, type, day, at, updatedAt, [type+day]",
      meta: "key",
    });
    // v2: naps moved out of the sleep diary into their own entries.
    this.version(2)
      .stores({
        entries: "id, type, day, at, updatedAt, [type+day]",
        meta: "key",
      })
      .upgrade(async (tx) => {
        const table = tx.table<Entry, string>("entries");
        const sleeps = await table.where("type").equals("sleep").toArray();
        for (const e of migrateSleepNaps(sleeps, await table.bulkGet(sleeps.map((x) => `nap-${x.id}`)))) await table.put(e);
      });
  }
}

export const db = new ChronicleDB();

export function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function dayOf(iso: string): string {
  const d = new Date(iso);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export async function saveEntry(
  input: Omit<Entry, "id" | "day" | "createdAt" | "updatedAt"> & { id?: string },
): Promise<Entry> {
  const now = Date.now();
  const existing = input.id ? await db.entries.get(input.id) : undefined;
  const entry: Entry = {
    id: input.id ?? newId(),
    type: input.type,
    at: input.at,
    day: dayOf(input.at),
    values: input.values,
    allDay: input.allDay || undefined,
    note: input.note?.trim() || undefined,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  await db.entries.put(entry);
  return entry;
}

export async function deleteEntry(id: string) {
  const now = Date.now();
  await db.entries.update(id, { deletedAt: now, updatedAt: now, values: {}, note: undefined });
}

/** Put a deleted entry back, as it was. Newer than the deletion, so sync keeps it. */
export async function restoreEntry(entry: Entry) {
  await db.entries.put({ ...entry, deletedAt: undefined, updatedAt: Date.now() });
}

export async function getMeta<T>(key: string, fallback: T): Promise<T> {
  const row = await db.meta.get(key);
  return (row?.value as T) ?? fallback;
}

export async function setMeta(key: string, value: unknown) {
  await db.meta.put({ key, value });
}

/** Remove everything from this device. Cloud copies are handled separately. */
export async function wipeAllData() {
  await db.transaction("rw", db.entries, db.meta, async () => {
    await db.entries.clear();
    await db.meta.clear();
  });
  // Remembered choices live outside the database, so a wipe has to clear them too.
  clearSpeechConsent();
  try {
    window.localStorage.removeItem(HISTORY_KEY);
  } catch {
    // Storage blocked: nothing was saved there.
  }
}

export const isLive = (e: Entry) => !e.deletedAt;
