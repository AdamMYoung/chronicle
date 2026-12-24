import type { Entry, FieldValue } from "./db";
import { BRISTOL, CARE_TRACKERS, fieldOptionLabel, getTracker, type Field } from "./trackers";
import { symptomLabel } from "./symptoms";
import { BODY_MAP, HEAD_MAP, regionLabel } from "./body-map";

/** Human readable value for a field. Returns null when empty. */
export function formatValue(field: Field, value: FieldValue): string | null {
  if (value === undefined || value === null || value === "") return null;
  if (Array.isArray(value)) {
    if (value.length === 0) return null;
    if (field.type === "symptoms") return value.map(symptomLabel).join(", ");
    if (field.type === "bodymap") return value.map((v) => regionLabel(BODY_MAP, v)).join(", ");
    if (field.type === "headmap") return value.map((v) => regionLabel(HEAD_MAP, v)).join(", ");
    return value.map((v) => fieldOptionLabel(field, v)).join(", ");
  }
  switch (field.type) {
    case "scale":
      return `${value}/${field.max ?? 10}`;
    case "boolean":
      return value === true || value === "yes" ? "Yes" : "No";
    case "bristol": {
      const b = BRISTOL.find((x) => x.type === Number(value));
      return b ? `Type ${b.type} – ${b.label}` : `Type ${value}`;
    }
    case "number":
      return `${value}${field.unit ? ` ${field.unit}` : ""}`;
    case "single":
      return fieldOptionLabel(field, String(value));
    default:
      return String(value);
  }
}

/** Labels shown in one-line summaries where the value alone would be ambiguous. */
const SHORT: Record<string, string> = {
  "symptom.severity": "Severity",
  "headache.severity": "Severity",
  "headache.durationHours": "Lasted",
  "headache.medClass": "Painkillers",
  "pain.severity": "Severity",
  "bowel.blood": "Blood",
  "bowel.pain": "Pain",
  "bowel.fingers": "Fingers to help",
  "energy.energy": "Energy",
  "energy.crash": "Crash",
  "recap.overall": "Overall",
  "recap.energy": "Energy",
  "recap.mood": "Mood",
  "recap.pain": "Pain",
  "nap.refreshed": "Helped",
  "sleep.quality": "Quality",
  "sleep.refreshed": "Refreshed",
  "period.pain": "Pain",
  "mood.mood": "Mood",
  "mood.stress": "Stress",
  "standing.lying": "Lying",
  "standing.stand10": "Standing 10 min",
  "medication.takenFor": "For",
  "daily-life.missed": "Missed",
  "daily-life.help": "Needed help with",
  "medication.effect": "Helped",
};

/** Short one-line summary of an entry using the tracker's summary fields. */
export function summarise(entry: Entry): string {
  const tracker = getTracker(entry.type);
  if (!tracker) return "";
  const parts: string[] = [];
  for (const id of tracker.summary) {
    const field = tracker.fields.find((f) => f.id === id);
    if (!field) continue;
    // Yes/no questions only appear in the one-line summary when the answer is yes.
    if (field.type === "boolean" && entry.values[id] !== true) continue;
    if (tracker.id === "drink" && id === "count") {
      const n = entry.values.count;
      if (typeof n === "number" && n > 1) parts.push(`×${n}`);
      continue;
    }
    const text = formatValue(field, entry.values[id]);
    if (!text) continue;
    const short = SHORT[`${tracker.id}.${id}`];
    if (short) parts.push(`${short}: ${text}`);
    else if (field.type === "scale") parts.push(`${field.label.replace(/\?$/, "")}: ${text}`);
    else parts.push(text);
  }
  return parts.join(" · ");
}

/** Every filled-in field as label/value pairs (for detail views and reports). */
export function entryRows(entry: Entry): { label: string; value: string }[] {
  const tracker = getTracker(entry.type);
  if (!tracker) return [];
  const rows: { label: string; value: string }[] = [];
  for (const field of tracker.fields) {
    const text = formatValue(field, entry.values[field.id]);
    if (text) rows.push({ label: field.label.replace(/\?$/, ""), value: text });
  }
  if (entry.note) rows.push({ label: "Notes", value: entry.note });
  return rows;
}

export function severityOf(entry: Entry): number | null {
  const t = getTracker(entry.type);
  if (!t?.severityField) return null;
  const v = entry.values[t.severityField];
  return typeof v === "number" ? v : null;
}

export function timeLabel(iso: string, allDay?: boolean) {
  if (allDay) return "All day";
  return new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

export function dayLabel(day: string) {
  const d = new Date(`${day}T12:00:00`);
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
}

export function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function shiftDay(day: string, delta: number) {
  const d = new Date(`${day}T12:00:00`);
  d.setDate(d.getDate() + delta);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Whole days from one day to another. Negative if `to` is earlier. */
export function dayGap(from: string, to: string) {
  return Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86_400_000);
}

/** "today", "tomorrow", "in 5 days", "3 days ago". */
export function relativeDay(day: string, today = todayKey()) {
  const n = dayGap(today, day);
  if (n === 0) return "today";
  if (n === 1) return "tomorrow";
  if (n === -1) return "yesterday";
  return n > 0 ? `in ${n} days` : `${-n} days ago`;
}

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/**
 * Written down on a later day than it describes. Something from late last night
 * logged before 4am still counts as the same day. Appointments and results are
 * often added long after, which says nothing about memory.
 */
export function addedLater(e: Entry) {
  if (!e.createdAt || CARE_TRACKERS.includes(e.type)) return false;
  const written = new Date(e.createdAt - 4 * 3_600_000);
  const day = `${written.getFullYear()}-${String(written.getMonth() + 1).padStart(2, "0")}-${String(written.getDate()).padStart(2, "0")}`;
  return day > e.day;
}

/** yyyy-MM-ddTHH:mm in local time, for <input type="datetime-local">. */
export function toLocalInput(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** "24 Dec 2026, 18:05", or "never". For the last backup or sync. */
export function whenSaved(ts: number | null) {
  return ts ? new Date(ts).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }) : "never";
}
