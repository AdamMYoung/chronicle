import { daysBetween, periodSummary } from "@/lib/analysis";
import type { Entry } from "@/lib/db";
import { dayGap, shiftDay } from "@/lib/format";
import type { RecordData } from "@/lib/records";
import type { Program } from "./programs";

export type DayState = "kept" | "clear" | "missed" | "today" | "ahead";

export interface Progress {
  /** "Day 23 of 56" or "Cycle 1 of 2". */
  label: string;
  /** 0 to 1. */
  part: number;
  /** Days with something recorded, out of the days so far. */
  kept: number;
  soFar: number;
  missed: string[];
  days: { day: string; state: DayState }[];
  /** Today is already recorded, one way or the other. */
  todayDone: boolean;
  finished: boolean;
  /** The last day it covers, for the report. */
  to: string;
}

export function progressOf(plan: RecordData["plan"], program: Program, entries: Entry[], today: string): Progress {
  const byDay = new Map<string, Entry[]>();
  for (const e of entries) if (e.day >= plan.start) byDay.set(e.day, [...(byDay.get(e.day) ?? []), e]);
  const clear = new Set(plan.clear);
  const state = (day: string): DayState => {
    if (program.kept(byDay.get(day) ?? [])) return "kept";
    if (clear.has(day)) return "clear";
    return day === today ? "today" : day > today ? "ahead" : "missed";
  };

  const last = program.days ? shiftDay(plan.start, program.days - 1) : undefined;
  const until = plan.ended && plan.ended < today ? plan.ended : today;
  const to = last && last < until ? last : until;
  const days = daysBetween(plan.start, last ?? until).map((day) => ({ day, state: state(day) }));
  const past = days.filter((d) => d.day <= to);
  const kept = past.filter((d) => d.state === "kept" || d.state === "clear").length;
  const todayState = state(today);
  const todayDone = todayState === "kept" || todayState === "clear";

  let label: string;
  let part: number;
  let finished: boolean;
  if (last) {
    const n = dayGap(plan.start, today) + 1;
    finished = n > program.days! || (n === program.days && todayDone);
    label = n < 1 ? `Starts in ${1 - n} ${n === 0 ? "day" : "days"}` : `Day ${Math.min(n, program.days!)} of ${program.days}`;
    part = Math.max(0, Math.min(1, (n - (todayDone ? 0 : 1)) / program.days!));
  } else {
    // A cycle runs from the first day of one period to the first day of the next.
    const starts = periodSummary(entries.filter((e) => e.day >= plan.start && e.day <= until)).starts.length;
    const complete = Math.max(0, starts - 1);
    finished = complete >= program.cycles!;
    label = starts === 0 ? "Waiting for your next period" : `Cycle ${Math.min(complete + 1, program.cycles!)} of ${program.cycles}`;
    part = Math.min(1, complete / program.cycles!);
  }

  return {
    label,
    part: finished ? 1 : part,
    kept,
    soFar: past.filter((d) => d.day < today || todayDone).length,
    // With cycles, a day with nothing to log is normal, so nothing is "missed".
    missed: last ? past.filter((d) => d.state === "missed").map((d) => d.day) : [],
    days,
    todayDone,
    finished,
    to,
  };
}
