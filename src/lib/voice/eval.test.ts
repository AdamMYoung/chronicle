import { describe, expect, it } from "vitest";
import { HOLDOUT } from "./cases.holdout";
import { evaluate, formatReport } from "./eval";

/**
 * `npm run voice:eval` runs just this file and prints both tables.
 * The floors below are a safety net, not a target: raise them as the parser improves.
 * The held-out floor is lower on purpose, and a small slip below the recorded score does not fail CI.
 */
describe("voice parser accuracy", () => {
  const report = evaluate();

  it("prints accuracy per diary, and every case that did not come out as expected", () => {
    const out = formatReport("Voice parser accuracy: main cases (rule-based, on device)", report);
    console.log(out.text);
    expect(out.expected).toBeGreaterThan(100);
  });

  it("prints accuracy on the held-out set, which the parser is never tuned against", () => {
    const held = evaluate(HOLDOUT);
    const out = formatReport("Held-out set (cases.holdout.ts, not used for tuning)", held);
    console.log(out.text);
    expect(out.correct / out.expected).toBeGreaterThanOrEqual(HOLDOUT_FLOOR);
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

  it("has at least 8 main cases for every diary", () => {
    for (const s of report.scores) expect(s.expected, s.diary).toBeGreaterThanOrEqual(8);
  });
});

/** Set a little below the recorded held-out score (see the report in the commit that last changed it). */
const HOLDOUT_FLOOR = 0.7;
