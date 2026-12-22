"use client";

/**
 * Snapshots are the unit of backup and sync: every entry (including
 * deletion tombstones) plus the few settings that should follow the user
 * between devices. Merging is last-write-wins per entry, using updatedAt.
 */
import { db, getMeta, setMeta, type Entry } from "@/lib/db";
import { resolveRemote } from "@/lib/migrations";
import { checkEntry } from "@/lib/entry-shape";
import { decryptText, encryptText, isEncrypted } from "./crypto";

const isIds = (x: unknown) => Array.isArray(x) && x.every((v) => typeof v === "string");

/** Settings that travel with the data, and what each must look like. Secrets and device state never do. */
const SYNCED_META = {
  hiddenTrackers: isIds,
  trackerOrder: isIds,
  welcomeDone: (x: unknown) => typeof x === "boolean",
};

export interface Snapshot {
  format: "chronicle";
  version: 1;
  exportedAt: string;
  entries: Entry[];
  meta: Record<string, unknown>;
}

export async function buildSnapshot(): Promise<Snapshot> {
  const entries = await db.entries.toArray();
  const meta: Record<string, unknown> = {};
  for (const key of Object.keys(SYNCED_META)) {
    const row = await db.meta.get(key);
    if (row) meta[key] = row.value;
  }
  return { format: "chronicle", version: 1, exportedAt: new Date().toISOString(), entries, meta };
}

export interface MergeResult {
  added: number;
  updated: number;
  unchanged: number;
  /** Entries left out because they couldn't be read, as they were. */
  skipped: unknown[];
}

/** To add to a message about a restore or sync. Empty when nothing was left out. */
export function skippedNote({ skipped: { length: n } }: MergeResult) {
  if (!n) return "";
  return n === 1 ? " 1 entry couldn't be read, so it was skipped." : ` ${n} entries couldn't be read, so they were skipped.`;
}

export async function mergeSnapshot(snap: Snapshot): Promise<MergeResult> {
  if (snap?.format !== "chronicle" || !Array.isArray(snap.entries)) {
    throw new Error("This file isn't a Chronicle backup.");
  }
  const result: MergeResult = { added: 0, updated: 0, unchanged: 0, skipped: [] };
  await db.transaction("rw", db.entries, db.meta, async () => {
    for (const raw of snap.entries as unknown[]) {
      const remote = checkEntry(raw);
      if (!remote) {
        result.skipped.push(raw);
        continue;
      }
      const local = await db.entries.get(remote.id);
      const localNap = remote.type === "sleep" ? await db.entries.get(`nap-${remote.id}`) : undefined;
      const writes = resolveRemote(remote, local, localNap);
      if (!writes.length) {
        result.unchanged++;
        continue;
      }
      await db.entries.bulkPut(writes);
      if (local) result.updated++;
      else result.added++;
    }
    for (const [key, ok] of Object.entries(SYNCED_META)) {
      if (ok(snap.meta?.[key])) {
        const localVal = await getMeta<unknown>(key, undefined);
        if (localVal === undefined) await setMeta(key, snap.meta[key]);
      }
    }
  });
  return result;
}

/** Serialise a snapshot, encrypting it if a passphrase is given. */
export async function serialise(snap: Snapshot, passphrase?: string): Promise<string> {
  const json = JSON.stringify(snap);
  if (!passphrase) return json;
  return JSON.stringify(await encryptText(json, passphrase));
}

export class PassphraseRequiredError extends Error {
  constructor() {
    super("This backup is encrypted. Enter its passphrase to open it.");
  }
}

export async function parse(text: string, passphrase?: string): Promise<Snapshot> {
  let obj: unknown;
  try {
    obj = JSON.parse(text);
  } catch {
    throw new Error("This file isn't a Chronicle backup.");
  }
  if (isEncrypted(obj)) {
    if (!passphrase) throw new PassphraseRequiredError();
    obj = JSON.parse(await decryptText(obj, passphrase));
  }
  return obj as Snapshot;
}
