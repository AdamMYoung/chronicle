/**
 * Entries from a backup or Drive come from outside, so their shape is checked
 * before they are stored. Entries already stored are tidied only for showing:
 * what is on the device is never rewritten here.
 */
import type { Entry, FieldValue } from "./db";
import { getTracker } from "./trackers";

const MAX_ENTRY = 100_000;
const DATE = /^\d{4}-\d\d-\d\d/;
const DAY = /^\d{4}-\d\d-\d\d$/;

const isObject = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
const isDate = (x: unknown): x is string => typeof x === "string" && x.length <= 40 && DATE.test(x) && !Number.isNaN(Date.parse(x));
const isTime = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x) && x >= 0;
const isPrimitive = (x: unknown) => x === null || typeof x === "string" || typeof x === "boolean" || Number.isFinite(x);
const isValue = (x: unknown) => isPrimitive(x) || (Array.isArray(x) && x.every(isPrimitive));
const hasProto = (x: unknown): boolean => typeof x === "object" && x !== null && (Object.hasOwn(x, "__proto__") || Object.values(x).some(hasProto));

function localDay(at: string) {
  const d = new Date(at);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/**
 * An entry from outside, ready to store, or null if it can't be read. Diaries
 * and fields added by newer versions are kept, and what older versions left out
 * is filled in.
 */
export function checkEntry(raw: unknown, now = Date.now()): Entry | null {
  if (!isObject(raw)) return null;
  // Size first: it also stops anything nested deep enough to trouble the checks below.
  try {
    if (JSON.stringify(raw).length > MAX_ENTRY || hasProto(raw)) return null;
  } catch {
    return null;
  }
  const { id, type, at, day, note, allDay, deletedAt } = raw;
  if (typeof id !== "string" || !id || id.length > 200) return null;
  if (typeof type !== "string" || !/^[a-z][\w-]{0,39}$/i.test(type)) return null;
  if (!isDate(at)) return null;
  const values = raw.values ?? (deletedAt ? {} : undefined);
  if (!isObject(values) || !Object.values(values).every(isValue)) return null;
  if ((note ?? "") !== "" && typeof note !== "string") return null;
  if (allDay != null && typeof allDay !== "boolean") return null;
  if (deletedAt != null && !isTime(deletedAt)) return null;
  const createdAt = raw.createdAt ?? 0;
  const updatedAt = raw.updatedAt ?? createdAt;
  if (!isTime(createdAt) || !isTime(updatedAt)) return null;
  return {
    ...(raw as unknown as Entry),
    values: values as Entry["values"],
    day: typeof day === "string" && DAY.test(day) ? day : localDay(at),
    createdAt,
    // A time far in the future would beat every later change.
    updatedAt: updatedAt > now + 86_400_000 ? now : updatedAt,
  };
}

const LISTS = new Set(["multi", "symptoms", "bodymap", "headmap"]);

/** A stored entry made safe to show, or null if there is nothing to show it by. */
export function readable(e: Entry): Entry | null {
  if (!isObject(e) || typeof e.at !== "string" || Number.isNaN(Date.parse(e.at))) return null;
  const fields = getTracker(e.type)?.fields ?? [];
  const values: Record<string, FieldValue> = {};
  for (const [key, v] of Object.entries(isObject(e.values) ? e.values : {})) {
    if (!isValue(v)) continue;
    const kind = fields.find((f) => f.id === key)?.type;
    if (kind && LISTS.has(kind)) {
      const list = Array.isArray(v) ? v : typeof v === "string" && v ? [v] : [];
      values[key] = list.filter((x): x is string => typeof x === "string");
    } else if (!kind || !Array.isArray(v)) values[key] = v as FieldValue;
  }
  return {
    ...e,
    values,
    day: typeof e.day === "string" && DAY.test(e.day) ? e.day : localDay(e.at),
    note: typeof e.note === "string" ? e.note : undefined,
  };
}

export const readableAll = (entries: Entry[]) => entries.map(readable).filter((e): e is Entry => e !== null);
