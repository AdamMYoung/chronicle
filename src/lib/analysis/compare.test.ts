import { describe, expect, it } from "vitest";
import { makeEntry } from "@/test/entry";
import { changeDates, compareAround, dailyLifeSentences } from ".";

const on = (day: number) => ({ at: `2026-03-${String(day).padStart(2, "0")}T10:00:00.000Z` });

describe("before and after", () => {
  const entries = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((d) => makeEntry("symptom", { symptoms: ["nausea"], severity: d < 6 ? 8 : 4 }, on(d)));

  it("puts the same number of days on each side, the date itself in the second", () => {
    const c = compareAround(entries, "2026-03-06", 28, "2026-03-10");
    expect(c).toMatchObject({ length: 5, before: { from: "2026-03-01", to: "2026-03-05", logged: 5 }, after: { from: "2026-03-06", to: "2026-03-10", logged: 5 } });
    expect(c.rows).toEqual([{ id: "symptom", label: "Symptom severity, average", unit: "/10", before: 8, after: 4 }]);
  });
  it("counts a headache-free side as 0, not as nothing", () => {
    const c = compareAround([...entries, makeEntry("headache", { severity: 5 }, on(2))], "2026-03-06", 5, "2026-03-10");
    expect(c.rows.find((r) => r.id === "headache")).toMatchObject({ before: 1, after: 0 });
  });
  it("has nothing to say about a date in the future", () => {
    expect(compareAround(entries, "2026-04-01", 28, "2026-03-10").length).toBe(0);
  });
  it("offers medicines that started or stopped, newest first", () => {
    const med = (d: number, name: string, reason?: string) => makeEntry("medication", { name, reason }, on(d));
    expect(changeDates([med(1, "Mebeverine", "new"), med(2, "Mebeverine", "regular"), med(3, "Vitamin D", "regular"), med(4, "Paracetamol", "as-needed"), med(9, "Mebeverine", "stopped")]).map((c) => c.label)).toEqual(["Stopped Mebeverine", "First logged Vitamin D", "Started Mebeverine"]);
  });
});

it("turns daily life into plain sentences", () => {
  const life = (d: number, values: object) => makeEntry("daily-life", values as never, on(d));
  expect(dailyLifeSentences([life(1, { missed: ["work", "plans"], hours: 8 }), life(2, { missed: ["work"], hours: 4, help: ["washing"] }), life(3, { missed: ["custom:Choir"] })])).toEqual([
    "Missed or cut short work or study on 2 days (about 12 hours).",
    "Also missed: plans with people (1 day) and choir (1 day).",
    "Needed help with washing or dressing (1 day).",
  ]);
  expect(dailyLifeSentences([])).toEqual([]);
});
