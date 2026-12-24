/**
 * Accuracy of the voice parser against the table of spoken cases, per diary.
 * Used by the test (which sets a floor) and by `npm run voice:eval` (which prints it).
 */
import type { FieldValue } from "@/lib/db";
import type { TrackerId } from "@/lib/trackers";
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

/** The value the fuzzy pass is waiting for a yes on, for this field ("Did you mean naproxen?"), or undefined. */
function suggested(d: Draft, field: string): FieldValue | undefined {
  if (d.hint?.suggestField !== field || d.hint.suggestValue === undefined) return undefined;
  return field === "symptoms" ? d.hint.suggestValue.split(",") : d.hint.suggestValue;
}

/**
 * Why a draft does not match what was expected, or null if it does. A value the draft only suggests
 * ("Did you mean ibuprofen?") counts as right here, because the walker confirms it with one word;
 * `runCase` records which matches needed that, and the report shows them apart.
 */
export function mismatch(d: Draft, x: Expected): string | null {
  if (d.tracker !== x.tracker) return "diary";
  for (const [k, v] of Object.entries(x.values ?? {})) {
    if (sameValue(d.values[k], v)) continue;
    const s = suggested(d, k);
    if (s === undefined || !sameValue(s, v)) return `${k}: got ${JSON.stringify(d.values[k])}, wanted ${JSON.stringify(v)}`;
  }
  if (x.suggest !== undefined && d.hint?.suggestValue !== x.suggest) return `suggest: got ${JSON.stringify(d.hint?.suggestValue)}, wanted ${JSON.stringify(x.suggest)}`;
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
  matches: { expected: Expected; ok: boolean; why?: string; /** Right only as a "Did you mean" question. */ flagged?: boolean; /** A value was filled in, and it was the wrong one. */ wrong?: boolean }[];
  /** Drafts that nothing expected. */
  extras: Draft[];
}

export function runCase(c: Case): CaseResult {
  const drafts = parseUtterance(c.say, EVAL_NOW());
  const unused = [...drafts];
  const matches = c.expect.map((expected) => {
    const idx = unused.findIndex((d) => mismatch(d, expected) === null);
    if (idx >= 0) {
      const flagged = expected.suggest !== undefined || Object.keys(expected.values ?? {}).some((k) => !sameValue(unused[idx].values[k], expected.values![k]));
      unused.splice(idx, 1);
      return { expected, ok: true, flagged };
    }
    const near = unused.find((d) => d.tracker === expected.tracker);
    const wrong = !!near && Object.entries(expected.values ?? {}).some(([k, v]) => near.values[k] !== undefined && !sameValue(near.values[k], v));
    return { expected, ok: false, why: near ? mismatch(near, expected)! : "nothing found", wrong };
  });
  return { case: c, drafts, matches, extras: unused };
}

export interface DiaryScore {
  diary: string;
  expected: number;
  correct: number;
  /** Of the correct ones, how many only as a "Did you mean" question. */
  flagged: number;
  falsePositives: number;
  /** Right diary, but a value filled in wrong without asking. The worst kind of mistake in a medical diary. */
  wrong: number;
}

export function evaluate(cases: Case[] = CASES) {
  const results = cases.map(runCase);
  const scores = new Map<string, DiaryScore>();
  const score = (diary: string) => {
    if (!scores.has(diary)) scores.set(diary, { diary, expected: 0, correct: 0, flagged: 0, falsePositives: 0, wrong: 0 });
    return scores.get(diary)!;
  };
  for (const r of results) {
    for (const m of r.matches) {
      const s = score(m.expected.tracker as TrackerId);
      s.expected++;
      if (m.ok) s.correct++;
      if (m.ok && m.flagged) s.flagged++;
      if (m.wrong) s.wrong++;
    }
    for (const x of r.extras) score(x.tracker).falsePositives++;
  }
  const negatives = results.filter((r) => r.case.expect.length === 0);
  const scoresList = [...scores.values()];
  const sum = (k: "expected" | "correct" | "falsePositives" | "wrong") => scoresList.reduce((a, s) => a + s[k], 0);
  return {
    results,
    totals: { expected: sum("expected"), correct: sum("correct"), extra: sum("falsePositives"), wrong: sum("wrong") },
    /** Whole utterances where every entry came out right and nothing was made up. */
    exact: results.filter((r) => r.matches.every((m) => m.ok) && !r.extras.length).length,
    scores: [...scores.values()].sort((a, b) => a.diary.localeCompare(b.diary)),
    negatives: { total: negatives.length, clean: negatives.filter((r) => r.extras.length === 0).length },
  };
}

const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "-");

/** A printable report: per-diary accuracy, then every case that did not come out as expected. */
export function formatReport(title: string, report: ReturnType<typeof evaluate>) {
  const lines = ["", title, "diary          expected  correct  accuracy  false+  asked first"];
  let exp = 0;
  let ok = 0;
  let asked = 0;
  for (const s of report.scores) {
    exp += s.expected;
    ok += s.correct;
    asked += s.flagged;
    lines.push(`${s.diary.padEnd(14)} ${String(s.expected).padStart(8)} ${String(s.correct).padStart(8)} ${pct(s.correct, s.expected).padStart(9)} ${String(s.falsePositives).padStart(7)} ${String(s.flagged).padStart(13)}`);
  }
  lines.push(`${"all".padEnd(14)} ${String(exp).padStart(8)} ${String(ok).padStart(8)} ${pct(ok, exp).padStart(9)} ${"".padStart(7)} ${String(asked).padStart(13)}`);
  lines.push(`without the ones that were asked first: ${ok - asked}/${exp} (${pct(ok - asked, exp)})`);
  lines.push(`whole utterances exactly right: ${report.exact}/${report.results.length} (${pct(report.exact, report.results.length)})`);
  lines.push(`a wrong value filled in without asking: ${report.totals.wrong}/${exp} (${pct(report.totals.wrong, exp)})`);
  lines.push(`negative cases with nothing logged: ${report.negatives.clean}/${report.negatives.total}`);
  const misses = report.results.flatMap((r) => [
    ...r.matches.filter((m) => !m.ok).map((m) => `  MISS  "${r.case.say}" -> ${m.expected.tracker}: ${m.why}`),
    ...r.extras.map((x) => `  EXTRA "${r.case.say}" -> ${x.tracker} ${JSON.stringify(x.values)}`),
  ]);
  lines.push(misses.length ? "" : "All cases came out as expected.", ...(misses.length ? ["Not as expected:", ...misses] : []));
  return { text: lines.join("\n"), expected: exp, correct: ok, asked };
}

/* ---------- Snapshot of every parse ---------- */

const dayLabel = (d: Date, now: Date) => {
  const days = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) / 86_400_000);
  return days === 0 ? "" : `${days > 0 ? "+" : ""}${days}d `;
};

/**
 * Every case's full parse as one JSON line per case, so a parser change shows
 * in the git diff as exactly the utterances it changed. Times are local
 * "HH:MM" (with a day offset from the fixed EVAL_NOW when not today).
 */
export function snapshotOf(cases: Case[]): string {
  const now = EVAL_NOW();
  const rows = cases.map((c) => {
    const drafts = parseUtterance(c.say, now).map((d) => ({
      tracker: d.tracker,
      values: Object.fromEntries(Object.entries(d.values).sort(([a], [b]) => a.localeCompare(b))),
      ...(d.at ? { at: `${dayLabel(new Date(d.at), now)}${hhmm(d.at)}` } : {}),
      ...(d.allDay ? { allDay: true } : {}),
      ...(d.hint ? { hint: d.hint } : {}),
      asks: questionsFor(d).map((q) => q.field),
    }));
    return `  ${JSON.stringify({ say: c.say, drafts })}`;
  });
  return `[\n${rows.join(",\n")}\n]\n`;
}
