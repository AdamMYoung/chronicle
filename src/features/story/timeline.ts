import { changeDates } from "@/lib/analysis";
import type { Entry } from "@/lib/db";
import type { StoredRecord } from "@/lib/records";
import { symptomLabel } from "@/lib/symptoms";
import { appointmentTitle } from "@/features/appointments/next";
import { getProgram } from "@/features/plans/programs";
import { rangeLabel, resultSeries, resultText } from "@/features/results/series";

export type EventKind = "milestone" | "symptom" | "appointment" | "result" | "medicine" | "plan";

export interface StoryEvent {
  id: string;
  /** A year, a month or a day. */
  when: string;
  kind: EventKind;
  title: string;
  detail?: string;
  /** The milestone it came from, for editing. */
  record?: StoredRecord<"milestone">;
}

/** Symptoms logged on fewer days than this aren't part of the story yet. */
const MIN_DAYS = 3;

/** Everything that happened, oldest first: what was added by hand and what the diary already knows. */
export function buildStory({ entries, milestones, plans, today }: { entries: Entry[]; milestones: StoredRecord<"milestone">[]; plans: StoredRecord<"plan">[]; today: string }): StoryEvent[] {
  const past = entries.filter((e) => e.day <= today);
  const out: StoryEvent[] = milestones.map((m) => ({ id: m.id, when: m.data.when, kind: "milestone", title: m.data.title, detail: m.data.detail, record: m }));

  const symptomDays = new Map<string, Set<string>>();
  for (const e of past) if (e.type === "symptom" && Array.isArray(e.values.symptoms)) for (const s of e.values.symptoms) symptomDays.set(s, (symptomDays.get(s) ?? new Set()).add(e.day));
  for (const [s, days] of symptomDays) {
    if (days.size < MIN_DAYS) continue;
    out.push({ id: `symptom-${s}`, when: [...days].sort()[0], kind: "symptom", title: `First logged: ${symptomLabel(s)}`, detail: `Logged on ${days.size} days since` });
  }

  const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  for (const e of past) {
    if (e.type !== "appointment") continue;
    const detail = [text(e.values.reason), text(e.values.outcome), text(e.values.tests) && `Tests: ${text(e.values.tests)}`, e.note].filter(Boolean).join("\n");
    out.push({ id: e.id, when: e.day, kind: "appointment", title: appointmentTitle(e), detail: detail || undefined });
  }
  for (const s of resultSeries(past)) {
    for (const p of s.points) {
      const range = rangeLabel(p);
      out.push({ id: p.id, when: p.day, kind: "result", title: `${s.name}: ${resultText(s, p)}`, detail: range ? `Lab's range: ${range}` : undefined });
    }
  }
  for (const c of changeDates(past)) out.push({ id: `${c.day}-${c.label}`, when: c.day, kind: "medicine", title: c.label });
  for (const p of plans) {
    const title = getProgram(p.data.program)?.title;
    if (title && p.data.ended) out.push({ id: p.id, when: p.data.ended, kind: "plan", title: `Finished: ${title}` });
  }
  // "2021" comes before "2021-03", which comes before "2021-03-04".
  return out.sort((a, b) => a.when.localeCompare(b.when) || a.title.localeCompare(b.title));
}

/** "2021", "March 2021" or "4 March 2021". */
export function whenLabel(when: string) {
  const [y, m, d] = when.split("-");
  if (!m) return y;
  return new Date(`${y}-${m}-${d ?? "15"}T12:00:00`).toLocaleDateString("en-GB", { month: "long", year: "numeric", ...(d ? { day: "numeric" } : {}) });
}
