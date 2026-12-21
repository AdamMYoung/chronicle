/**
 * Accuracy of the voice parser against the table of spoken cases, per diary.
 * Used by the test (which sets a floor) and by `npm run voice:eval` (which prints it).
 */
import type { FieldValue } from "../db";
import type { TrackerId } from "../trackers";
import { CASES, type Case, type Expected } from "./cases";
import { parseUtterance, questionsFor, type Draft } from "./parse";

/** A fixed "now" so times like "this morning" resolve the same way every run: Tuesday 10 March 2026, 3:30pm. */
export const EVAL_NOW = () => new Date(2026, 2, 10, 15, 30, 0);

const sameValue = (a: FieldValue, b: FieldValue) =>
  Array.isArray(a) && Array.isArray(b) ? a.length === b.length && [...a].sort().join("|") === [...b].sort().join("|") : a === b;

const hhmm = (iso: string) => {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

/** Why a draft does not match what was expected, or null if it does. */
export function mismatch(d: Draft, x: Expected): string | null {
  if (d.tracker !== x.tracker) return "diary";
  for (const [k, v] of Object.entries(x.values ?? {})) if (!sameValue(d.values[k], v)) return `${k}: got ${JSON.stringify(d.values[k])}, wanted ${JSON.stringify(v)}`;
  if (x.allDay !== undefined && !!d.allDay !== x.allDay) return `allDay: got ${!!d.allDay}`;
  if (x.at !== undefined && (!d.at || hhmm(d.at) !== x.at)) return `at: got ${d.at ? hhmm(d.at) : "none"}, wanted ${x.at}`;
  if (x.missing !== undefined) {
    const got = questionsFor(d).map((q) => q.field).sort().join(",");
    if (got !== [...x.missing].sort().join(",")) return `missing: got [${got}], wanted [${x.missing.join(",")}]`;
  }
  return null;
}

export interface CaseResult {
  case: Case;
  drafts: Draft[];
  /** Per expected entry: matched or why not. */
  matches: { expected: Expected; ok: boolean; why?: string }[];
  /** Drafts that nothing expected. */
  extras: Draft[];
}

export function runCase(c: Case): CaseResult {
  const drafts = parseUtterance(c.say, EVAL_NOW());
  const unused = [...drafts];
  const matches = c.expect.map((expected) => {
    const idx = unused.findIndex((d) => mismatch(d, expected) === null);
    if (idx >= 0) {
      unused.splice(idx, 1);
      return { expected, ok: true };
    }
    const near = unused.find((d) => d.tracker === expected.tracker);
    return { expected, ok: false, why: near ? mismatch(near, expected)! : "nothing found" };
  });
  return { case: c, drafts, matches, extras: unused };
}

export interface DiaryScore {
  diary: string;
  expected: number;
  correct: number;
  falsePositives: number;
}

export function evaluate(cases: Case[] = CASES) {
  const results = cases.map(runCase);
  const scores = new Map<string, DiaryScore>();
  const score = (diary: string) => {
    if (!scores.has(diary)) scores.set(diary, { diary, expected: 0, correct: 0, falsePositives: 0 });
    return scores.get(diary)!;
  };
  for (const r of results) {
    for (const m of r.matches) {
      const s = score(m.expected.tracker as TrackerId);
      s.expected++;
      if (m.ok) s.correct++;
    }
    for (const x of r.extras) score(x.tracker).falsePositives++;
  }
  const negatives = results.filter((r) => r.case.expect.length === 0);
  return {
    results,
    scores: [...scores.values()].sort((a, b) => a.diary.localeCompare(b.diary)),
    negatives: { total: negatives.length, clean: negatives.filter((r) => r.extras.length === 0).length },
  };
}
