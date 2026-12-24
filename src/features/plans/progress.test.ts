import { describe, expect, it } from "vitest";
import { shiftDay } from "@/lib/format";
import { TRACKER_MAP } from "@/lib/trackers";
import { makeEntry } from "@/test/entry";
import { progressOf } from "./progress";
import { PROGRAMS, getProgram } from "./programs";

const on = (day: string) => ({ at: `${day}T10:00:00.000Z` });
const headache = getProgram("headache")!;
const start = "2026-03-01";

describe("programs", () => {
  it("each have a length and diaries that exist", () => {
    for (const p of PROGRAMS) {
      expect(!!p.days !== !!p.cycles, p.id).toBe(true);
      for (const t of p.trackers) expect(TRACKER_MAP[t], `${p.id} ${t}`).toBeDefined();
    }
  });
  it("a gluten day needs two meals with gluten", () => {
    const meal = (contains: string[]) => makeEntry("food", { meal: "lunch", items: "x", contains });
    const { kept } = getProgram("gluten")!;
    expect(kept([meal(["gluten"]), meal(["dairy"])])).toBe(false);
    expect(kept([meal(["gluten"]), meal(["gluten", "dairy"])])).toBe(true);
  });
});

describe("progress through a set number of days", () => {
  it("counts headache days and days marked clear, and lists the ones missed", () => {
    const p = progressOf({ program: "headache", start, clear: ["2026-03-02"] }, headache, [makeEntry("headache", { severity: 4 }, on(start))], "2026-03-04");
    expect(p).toMatchObject({ label: "Day 4 of 56", kept: 2, soFar: 3, missed: ["2026-03-03"], todayDone: false, finished: false });
    expect(p.days).toHaveLength(56);
    expect(p.days.slice(0, 5).map((d) => d.state)).toEqual(["kept", "clear", "missed", "today", "ahead"]);
  });
  it("ignores what was logged before it started", () => {
    expect(progressOf({ program: "headache", start }, headache, [makeEntry("headache", {}, on("2026-02-20"))], start).kept).toBe(0);
  });
  it("finishes on the last day once that's logged, or the day after", () => {
    const last = shiftDay(start, 55);
    expect(progressOf({ program: "headache", start }, headache, [], last).finished).toBe(false);
    expect(progressOf({ program: "headache", start, clear: [last] }, headache, [], last).finished).toBe(true);
    const after = progressOf({ program: "headache", start }, headache, [], shiftDay(last, 9));
    expect(after).toMatchObject({ finished: true, to: last, label: "Day 56 of 56", part: 1 });
  });
  it("stops counting when it was stopped", () => {
    expect(progressOf({ program: "headache", start, ended: "2026-03-03" }, headache, [], "2026-03-20").missed).toHaveLength(3);
  });
});

describe("progress through cycles", () => {
  const period = getProgram("period")!;
  const bleed = (day: string) => makeEntry("period", { flow: "medium" }, on(day));
  it("runs from one period to the next, and never calls a day missed", () => {
    const at = (days: string[], today: string) => progressOf({ program: "period", start }, period, days.map(bleed), today);
    expect(at([], "2026-03-05").label).toBe("Waiting for your next period");
    expect(at(["2026-03-06"], "2026-03-20")).toMatchObject({ label: "Cycle 1 of 2", missed: [], finished: false });
    expect(at(["2026-03-06", "2026-04-03"], "2026-04-10")).toMatchObject({ label: "Cycle 2 of 2", part: 0.5 });
    expect(at(["2026-03-06", "2026-04-03", "2026-05-01"], "2026-05-01").finished).toBe(true);
  });
});
