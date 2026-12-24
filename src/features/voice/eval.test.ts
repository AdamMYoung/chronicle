import { describe, expect, it } from "vitest";
import { BRAINDUMP, BRAINDUMP_2, BRAINDUMP_3 } from "./cases.braindump.all";
import { BRAINDUMP_HOLDOUT } from "./cases.braindump.holdout";
import { HOLDOUT } from "./cases.holdout";
import { evaluate, formatReport } from "./eval";
import { generated, generatedHeldOut } from "./generate";

/**
 * `npm run voice:eval` runs just this file, prints every table and uses more generated cases.
 * The floors below are a safety net, not a target: raise them as the parser improves.
 * The held-out floors are lower on purpose, and a small slip below the recorded score does not fail CI.
 */
const PER_MESS = Number(process.env.VOICE_CASES ?? 60);
const VERBOSE = !!process.env.VOICE_CASES;
const say = (text: string) => VERBOSE && console.log(text);
const share = (a: number, b: number) => a / b;
/** The first few misses are enough to work from. */
const short = (text: string) => text.split("\n").slice(0, 60).join("\n");

describe("voice parser accuracy", () => {
  const report = evaluate();

  it("prints accuracy per diary, and every case that did not come out as expected", () => {
    const out = formatReport("Voice parser accuracy: main cases (rule-based, on device)", report);
    say(out.text);
    expect(out.expected).toBeGreaterThan(100);
  });

  it("gets every hand-written brain dump right", { timeout: 60_000 }, () => {
    const dumps = evaluate([...BRAINDUMP, ...BRAINDUMP_2, ...BRAINDUMP_3]);
    say(formatReport("Brain dumps (several diaries at once, messy English)", dumps).text);
    expect(dumps.exact).toBe(dumps.results.length);
  });

  it("prints accuracy on the held-out sets, which the parser is never tuned against", { timeout: 60_000 }, () => {
    const held = evaluate(HOLDOUT);
    const dumps = evaluate(BRAINDUMP_HOLDOUT);
    say(formatReport("Held-out set (cases.holdout.ts, not used for tuning)", held).text);
    say(formatReport("Held-out brain dumps (cases.braindump.holdout.ts, not used for tuning)", dumps).text);
    expect(share(held.totals.correct, held.totals.expected)).toBeGreaterThanOrEqual(0.85);
    expect(share(dumps.totals.correct, dumps.totals.expected)).toBeGreaterThanOrEqual(0.84);
  });

  it("logs nothing for the negative cases", () => {
    expect(report.negatives.clean).toBe(report.negatives.total);
  });

  it("is solid on the core diaries", () => {
    for (const s of report.scores) expect(s.correct / s.expected, s.diary).toBeGreaterThanOrEqual(0.95);
  });

  it("has at least 8 main cases for every diary", () => {
    for (const s of report.scores) expect(s.expected, s.diary).toBeGreaterThanOrEqual(8);
  });
});

describe("generated brain dumps", () => {
  for (const { mess, cases } of generated(PER_MESS)) {
    it(`${mess}: nearly every entry is found, and almost nothing is made up`, { timeout: 600_000 }, () => {
      const r = evaluate(cases);
      say(short(formatReport(`Generated: ${mess}`, r).text));
      expect(share(r.totals.correct, r.totals.expected)).toBeGreaterThanOrEqual(mess === "typos" ? 0.97 : 0.99);
      expect(share(r.totals.wrong, r.totals.expected)).toBeLessThanOrEqual(0.005);
      expect(share(r.totals.extra, r.totals.expected)).toBeLessThanOrEqual(0.005);
    });
  }
  for (const { mess, cases } of generatedHeldOut(PER_MESS)) {
    it(`${mess}, in wording the parser was not tuned on`, { timeout: 600_000 }, () => {
      const r = evaluate(cases);
      say(short(formatReport(`Generated from held-out wording: ${mess}`, r).text));
      expect(share(r.totals.correct, r.totals.expected)).toBeGreaterThanOrEqual(mess === "typos" ? 0.9 : 0.95);
      expect(share(r.totals.wrong, r.totals.expected)).toBeLessThanOrEqual(0.02);
    });
  }
});
