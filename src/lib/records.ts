/**
 * Things people make that aren't diary entries: a diary plan, a usual, a
 * milestone. They share one table, one shape and one way of syncing, so a new
 * feature needs no database change: add its data to `RecordData`, then use
 * `useRecords("kind")`, `saveRecord` and `removeRecord`.
 *
 * Like entries, a deleted record leaves a marker so the deletion syncs.
 */
import { db, newId } from "./db";
import { diaryChanged } from "./changes";
import type { FieldValue } from "./db";
import { hasProto, isObject, isTime } from "./shape";

export interface RecordData {
  /** A diary kept for a set time. `clear` lists days with nothing to log. */
  plan: { program: string; start: string; ended?: string; clear?: string[] };
  /** Several things logged together with one tap. */
  usual: { name: string; items: { type: string; values: Record<string, FieldValue> }[] };
  /** Something for the story that isn't a diary entry. `when` is a year, a month or a day. */
  milestone: { when: string; title: string; detail?: string };
}
export type RecordKind = keyof RecordData;

export interface StoredRecord<K extends RecordKind = RecordKind> {
  id: string;
  kind: K;
  data: RecordData[K];
  createdAt: number;
  updatedAt: number;
  deletedAt?: number;
}

export async function saveRecord<K extends RecordKind>(kind: K, data: RecordData[K], id?: string): Promise<StoredRecord<K>> {
  const now = Date.now();
  const was = id ? await db.records.get(id) : undefined;
  const record: StoredRecord<K> = { id: id ?? newId(), kind, data, createdAt: was?.createdAt ?? now, updatedAt: now };
  await db.records.put(record);
  diaryChanged();
  return record;
}

export async function removeRecord(id: string) {
  const now = Date.now();
  await db.records.update(id, { deletedAt: now, updatedAt: now, data: {} as never });
  diaryChanged();
}

/** Put a removed record back. Newer than the removal, so sync keeps it. */
export async function restoreRecord(record: StoredRecord) {
  await db.records.put({ ...record, deletedAt: undefined, updatedAt: Date.now() });
  diaryChanged();
}

const isText = (x: unknown) => typeof x === "string" && x.length > 0;
const isStrings = (x: unknown) => Array.isArray(x) && x.every((v) => typeof v === "string");
const DAY = /^\d{4}-\d\d-\d\d$/;

/** What each kind must hold to be shown. Kinds from newer versions are kept but never read. */
const READABLE: { [K in RecordKind]: (d: Record<string, unknown>) => boolean } = {
  plan: (d) => isText(d.program) && DAY.test(String(d.start)) && (d.ended === undefined || DAY.test(String(d.ended))) && (d.clear === undefined || isStrings(d.clear)),
  usual: (d) => isText(d.name) && Array.isArray(d.items) && d.items.every((i) => isObject(i) && isText(i.type) && isObject(i.values)),
  milestone: (d) => isText(d.title) && /^\d{4}(-\d\d(-\d\d)?)?$/.test(String(d.when)) && (d.detail === undefined || typeof d.detail === "string"),
};

export const readableRecord = (r: StoredRecord) => !r.deletedAt && isObject(r.data) && !!READABLE[r.kind]?.(r.data);

/** A record from a backup or Drive, ready to store, or null if it can't be read. */
export function checkRecord(raw: unknown, now = Date.now()): StoredRecord | null {
  if (!isObject(raw)) return null;
  try {
    if (JSON.stringify(raw).length > 100_000 || hasProto(raw)) return null;
  } catch {
    return null;
  }
  const { id, kind, data, createdAt, updatedAt, deletedAt } = raw;
  if (!isText(id) || (id as string).length > 200 || typeof kind !== "string" || !/^[a-z][\w-]{0,39}$/i.test(kind) || !isObject(data)) return null;
  if (!isTime(createdAt) || !isTime(updatedAt) || (deletedAt != null && !isTime(deletedAt))) return null;
  const known = READABLE[kind as RecordKind];
  if (known && !deletedAt && !known(data)) return null;
  return { ...(raw as unknown as StoredRecord), updatedAt: updatedAt > now + 86_400_000 ? now : updatedAt };
}
