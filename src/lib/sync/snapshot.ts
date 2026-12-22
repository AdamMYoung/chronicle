"use client";

/**
 * Snapshots are the unit of backup and sync: every entry (including
 * deletion tombstones) plus the few settings that should follow the user
 * between devices. Merging is last-write-wins per entry, using updatedAt.
 */
import { db, getMeta, setMeta, type Entry } from "@/lib/db";
import { resolveRemote } from "@/lib/migrations";
import { decryptText, encryptText, isEncrypted } from "./crypto";

/** Settings that travel with the data. Secrets and device state never do. */
const SYNCED_META = ["hiddenTrackers", "trackerOrder", "welcomeDone"] as const;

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
  for (const key of SYNCED_META) {
    const row = await db.meta.get(key);
    if (row) meta[key] = row.value;
  }
  return { format: "chronicle", version: 1, exportedAt: new Date().toISOString(), entries, meta };
}

export interface MergeResult {
  added: number;
  updated: number;
  unchanged: number;
}

export async function mergeSnapshot(snap: Snapshot): Promise<MergeResult> {
  if (snap.format !== "chronicle" || !Array.isArray(snap.entries)) {
    throw new Error("This file isn't a Chronicle backup.");
  }
  const result: MergeResult = { added: 0, updated: 0, unchanged: 0 };
  await db.transaction("rw", db.entries, db.meta, async () => {
    for (const remote of snap.entries) {
      if (!remote?.id || !remote.type || !remote.at) continue;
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
    for (const key of SYNCED_META) {
      if (key in (snap.meta ?? {})) {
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
