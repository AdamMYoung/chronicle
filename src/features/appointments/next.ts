import type { Entry } from "@/lib/db";
import { fieldOptionLabel, TRACKER_MAP } from "@/lib/trackers";
import { shiftDay } from "@/lib/format";

const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const KIND = TRACKER_MAP.appointment.fields.find((f) => f.id === "kind")!;

/** "Dr Patel, gastroenterology", or failing that "GP appointment". */
export function appointmentTitle(e: Entry) {
  const kind = text(e.values.kind);
  const label = kind ? fieldOptionLabel(KIND, kind) : "";
  return text(e.values.with) || (["gp", "nurse", "specialist"].includes(kind) ? `${label} appointment` : label) || "Appointment";
}

const isTest = (e: Entry) => e.values.kind === "test";

export interface Agenda {
  /** Soonest first. */
  upcoming: Entry[];
  /** Been and gone in the last two weeks, with nothing written about it yet. Newest first. */
  toWriteUp: Entry[];
  /** A follow-up date someone was given, with no appointment logged around or after it. Soonest first. */
  followUps: { from: Entry; day: string }[];
  /** Everything before now, newest first. */
  past: Entry[];
}

export function agendaOf(entries: Entry[], now: Date, today: string): Agenda {
  const all = entries.filter((e) => e.type === "appointment").sort((a, b) => a.at.localeCompare(b.at));
  const at = now.toISOString();
  const upcoming = all.filter((e) => e.at > at);
  const past = all.filter((e) => e.at <= at).reverse();
  const toWriteUp = past.filter((e) => e.day >= shiftDay(today, -14) && !isTest(e) && !text(e.values.outcome) && !text(e.values.tests) && !e.note);
  const followUps = all
    .flatMap((from) => (/^\d{4}-\d\d-\d\d$/.test(text(from.values.followUp)) ? [{ from, day: text(from.values.followUp) }] : []))
    // Seen or booked since, from a week or so before the date: that was the follow-up.
    .filter(({ from, day }) => day >= shiftDay(today, -60) && !all.some((e) => e.id !== from.id && e.at > from.at && e.day >= shiftDay(day, -10)))
    .sort((a, b) => a.day.localeCompare(b.day));
  return { upcoming, toWriteUp, followUps, past };
}

/** The question list is kept as text, one per line, so it can be pasted into. */
export function parseQuestions(raw: string): string[] {
  return raw
    .split("\n")
    .map((l) => l.replace(/^\s*(?:[•*–-]|\d+[.)])\s*/, "").trim())
    .filter(Boolean);
}
export const formatQuestions = (questions: string[]) => questions.map((q) => `• ${q}`).join("\n");
