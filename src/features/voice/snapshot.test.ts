import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CASES } from "./cases";
import { BRAINDUMP, BRAINDUMP_2, BRAINDUMP_3 } from "./cases.braindump.all";
import { HOLDOUT } from "./cases.holdout";
import { snapshotOf } from "./eval";

/**
 * A committed record of how every case parses, so a parser change shows in the
 * git diff as exactly which utterances changed. `npm run voice:snapshot` rewrites
 * the files deliberately. The main snapshot is checked: it fails on any drift.
 * The held-out one is rewritten and shown in the diff too, but never fails a run,
 * because the held-out set must not block CI on small regressions.
 */
const update = !!process.env.VOICE_SNAPSHOT;
const dir = new URL("./__snapshots__/", import.meta.url);

describe("parse snapshot", () => {
  it("brain dumps parse exactly as the committed snapshot says", () => {
    const file = new URL("parse-results.braindump.json", dir);
    const now = snapshotOf([...BRAINDUMP, ...BRAINDUMP_2, ...BRAINDUMP_3]);
    if (update || !existsSync(file)) writeFileSync(file, now);
    else expect(now, "run `npm run voice:snapshot` to accept this change on purpose").toBe(readFileSync(file, "utf8"));
  });

  it("main cases parse exactly as the committed snapshot says", () => {
    const file = new URL("parse-results.json", dir);
    const now = snapshotOf(CASES);
    if (update || !existsSync(file)) writeFileSync(file, now);
    else expect(now, "run `npm run voice:snapshot` to accept this change on purpose").toBe(readFileSync(file, "utf8"));
  });

  it("held-out cases: snapshot kept for the diff, never fails", () => {
    const file = new URL("parse-results.holdout.json", dir);
    const now = snapshotOf(HOLDOUT);
    if (update || !existsSync(file)) writeFileSync(file, now);
    else if (readFileSync(file, "utf8") !== now) console.warn("Held-out parse results changed: run `npm run voice:snapshot` to record them.");
  });
});
