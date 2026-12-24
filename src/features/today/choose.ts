/** What Today shows, worked out apart from how it looks, so it can be tested. */
import type { Entry } from "@/lib/db";
import { shiftDay } from "@/lib/format";
import { CARE_TRACKERS, type TrackerId } from "@/lib/trackers";
import type { Agenda } from "@/features/appointments/next";

export type Prompt =
  | { id: string; kind: "appointment-soon"; entry: Entry }
  | { id: string; kind: "appointment-after"; entry: Entry }
  | { id: string; kind: "follow-up"; day: string; entry: Entry }
  | { id: "sleep"; kind: "sleep" }
  | { id: "recap"; kind: "recap" }
  | { id: "missed"; kind: "missed"; days: string[] }
  | { id: "backup"; kind: "backup" };

export interface TodayFacts {
  hour: number;
  today: string;
  now: number;
  visible: string[];
  loggedToday: string[];
  agenda: Agenda;
  missed: string[];
  backupDue: boolean;
  snoozed: Record<string, number>;
}

/** One at a time, however much there is to say. Dealing with it, or putting it off, brings up the next. */
export const MAX_PROMPTS = 1;

/** What is worth asking about right now, most pressing first. */
export function choosePrompts(f: TodayFacts): Prompt[] {
  const out: Prompt[] = [];
  const due = (type: string) => f.visible.includes(type) && !f.loggedToday.includes(type);

  const [next] = f.agenda.upcoming;
  const soon: Prompt[] = next ? [{ id: `soon-${next.id}`, kind: "appointment-soon", entry: next }] : [];
  if (next?.day <= shiftDay(f.today, 1)) out.push(...soon);
  const [after] = f.agenda.toWriteUp;
  if (after) out.push({ id: `after-${after.id}`, kind: "appointment-after", entry: after });
  if (next?.day > shiftDay(f.today, 1) && next.day <= shiftDay(f.today, 3)) out.push(...soon);
  if (f.hour >= 4 && f.hour < 12 && due("sleep")) out.push({ id: "sleep", kind: "sleep" });
  if (f.hour >= 17 && due("recap")) out.push({ id: "recap", kind: "recap" });
  const [follow] = f.agenda.followUps;
  if (follow && follow.day <= shiftDay(f.today, 7)) out.push({ id: `follow-${follow.from.id}`, kind: "follow-up", day: follow.day, entry: follow.from });
  if (f.missed.length) out.push({ id: "missed", kind: "missed", days: f.missed });
  if (f.backupDue) out.push({ id: "backup", kind: "backup" });

  return out.filter((p) => !((f.snoozed[p.id] ?? 0) > f.now)).slice(0, MAX_PROMPTS);
}

const partOfDay = (hour: number) => (hour < 4 ? 3 : hour < 12 ? 0 : hour < 17 ? 1 : hour < 22 ? 2 : 3);

/**
 * Diaries in the order they're most likely wanted now: how many recent days
 * each was used, and used at this time of day. Today's own entries are left
 * out, so buttons don't move about while someone is logging.
 */
export function rankByUse<T extends { id: TrackerId }>(trackers: T[], entries: Entry[], today: string, hour: number): T[] {
  const from = shiftDay(today, -28);
  const used = new Map<string, Set<string>>();
  for (const e of entries) {
    if (e.day < from || e.day >= today) continue;
    const seen = used.get(e.type) ?? new Set();
    seen.add(e.day);
    if (!e.allDay && partOfDay(new Date(e.at).getHours()) === partOfDay(hour)) seen.add(`${e.day} now`);
    used.set(e.type, seen);
  }
  const score = (t: T) => (used.get(t.id)?.size ?? 0) - (CARE_TRACKERS.includes(t.id) ? 1000 : 0);
  return trackers.map((t, i) => ({ t, i })).sort((a, b) => score(b.t) - score(a.t) || a.i - b.i).map(({ t }) => t);
}
