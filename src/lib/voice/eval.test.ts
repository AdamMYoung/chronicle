import { describe, expect, it } from "vitest";
import { HELD_OUT } from "./cases";
import { evaluate } from "./eval";

/**
 * `npm run voice:eval` runs just this file and prints the table.
 * The floors below are a safety net, not a target: raise them as the parser improves.
 */
describe("voice parser accuracy", () => {
  const report = evaluate();

  it("prints accuracy per diary", () => {
    const lines = ["", "Voice parser accuracy (rule-based, on device)", "diary          expected  correct  accuracy  false+"];
    let exp = 0;
    let ok = 0;
    for (const s of report.scores) {
      exp += s.expected;
      ok += s.correct;
      lines.push(`${s.diary.padEnd(14)} ${String(s.expected).padStart(8)} ${String(s.correct).padStart(8)} ${(s.expected ? `${Math.round((s.correct / s.expected) * 100)}%` : "-").padStart(9)} ${String(s.falsePositives).padStart(7)}`);
    }
    lines.push(`${"all".padEnd(14)} ${String(exp).padStart(8)} ${String(ok).padStart(8)} ${`${Math.round((ok / exp) * 100)}%`.padStart(9)}`);
    lines.push(`negative cases with nothing logged: ${report.negatives.clean}/${report.negatives.total}`);
    const misses = report.results.flatMap((r) => [
      ...r.matches.filter((m) => !m.ok).map((m) => `  MISS  "${r.case.say}" -> ${m.expected.tracker}: ${m.why}`),
      ...r.extras.map((x) => `  EXTRA "${r.case.say}" -> ${x.tracker} ${JSON.stringify(x.values)}`),
    ]);
    if (misses.length) lines.push("", "Not matched:", ...misses);
    console.log(lines.join("\n"));
    expect(exp).toBeGreaterThan(100);
  });

  it("prints accuracy on the held-out batch, written after the parser was tuned", () => {
    const held = evaluate(HELD_OUT);
    let exp = 0;
    let ok = 0;
    const lines = ["", "Held-out batch (not used for tuning)", "diary          expected  correct  accuracy  false+"];
    for (const s of held.scores) {
      exp += s.expected;
      ok += s.correct;
      lines.push(`${s.diary.padEnd(14)} ${String(s.expected).padStart(8)} ${String(s.correct).padStart(8)} ${`${Math.round((s.correct / s.expected) * 100)}%`.padStart(9)} ${String(s.falsePositives).padStart(7)}`);
    }
    lines.push(`${"all".padEnd(14)} ${String(exp).padStart(8)} ${String(ok).padStart(8)} ${`${Math.round((ok / exp) * 100)}%`.padStart(9)}`);
    lines.push(`negative cases with nothing logged: ${held.negatives.clean}/${held.negatives.total}`);
    for (const r of held.results) {
      for (const m of r.matches) if (!m.ok) lines.push(`  MISS  "${r.case.say}" -> ${m.expected.tracker}: ${m.why}`);
      for (const x of r.extras) lines.push(`  EXTRA "${r.case.say}" -> ${x.tracker} ${JSON.stringify(x.values)}`);
    }
    console.log(lines.join("\n"));
    expect(ok / exp).toBeGreaterThanOrEqual(0.75);
  });

  it("gets nearly every expected entry right overall", () => {
    const exp = report.scores.reduce((a, s) => a + s.expected, 0);
    const ok = report.scores.reduce((a, s) => a + s.correct, 0);
    expect(ok / exp).toBeGreaterThanOrEqual(0.9);
  });

  it("logs nothing for the negative cases", () => {
    expect(report.negatives.clean).toBe(report.negatives.total);
  });

  it("is solid on the core diaries", () => {
    for (const s of report.scores) {
      if (["drink", "sleep", "nap", "pain", "headache", "energy", "medication", "mood"].includes(s.diary)) {
        expect(s.correct / s.expected, s.diary).toBeGreaterThanOrEqual(0.85);
      }
    }
  });
});
