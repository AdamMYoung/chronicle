import { expect, it } from "vitest";
import { makeEntry } from "@/test/entry";
import type { StoredRecord } from "@/lib/records";
import { rangeLabel, resultSeries } from "@/features/results/series";
import { buildStory, whenLabel } from "./timeline";

const on = (day: string) => ({ at: `${day}T10:00:00.000Z` });
const milestone = (when: string, title: string) => ({ id: when, kind: "milestone", data: { when, title }, createdAt: 1, updatedAt: 1 }) as StoredRecord<"milestone">;

it("puts everything in order, rough dates first", () => {
  const story = buildStory({
    today: "2026-04-01",
    milestones: [milestone("2024-06", "Saw a physio"), milestone("2024", "It began")],
    plans: [{ id: "p", kind: "plan", data: { program: "headache", start: "2026-01-01", ended: "2026-02-26" }, createdAt: 1, updatedAt: 1 }],
    entries: [
      makeEntry("appointment", { kind: "gp", with: "Dr Patel", outcome: "Bloods" }, on("2026-03-05")),
      makeEntry("appointment", { kind: "gp" }, on("2026-09-05")),
      makeEntry("result", { name: "Ferritin", value: 9, unit: "ug/L", low: 13, high: 150 }, on("2026-03-07")),
      ...["2026-03-01", "2026-03-02", "2026-03-03"].map((d) => makeEntry("symptom", { symptoms: ["nausea"] }, on(d))),
      makeEntry("symptom", { symptoms: ["bloating"] }, on("2026-03-01")),
      makeEntry("medication", { name: "Mebeverine", reason: "new" }, on("2026-03-06")),
    ],
  });
  expect(story.map((e) => e.title)).toEqual(["It began", "Saw a physio", "Finished: 8-week headache diary", "First logged: Nausea", "Dr Patel", "Started Mebeverine", "Ferritin: 9 ug/L"]);
  expect(story.at(-1)?.detail).toBe("Lab's range: 13–150");
  expect([whenLabel("2024"), whenLabel("2024-06"), whenLabel("2026-03-05")]).toEqual(["2024", "June 2024", "5 March 2026"]);
});

it("keeps one line per test and unit", () => {
  const r = (day: string, name: string, unit: string, value: number) => makeEntry("result", { name, unit, value }, on(day));
  const s = resultSeries([r("2026-03-02", "ferritin", "ug/L", 20), r("2026-01-02", "Ferritin", "ug/L", 9), r("2026-02-02", "Ferritin", "ng/mL", 12)]);
  expect(s.map((x) => [x.unit, x.points.map((p) => p.value)])).toEqual([["ug/L", [9, 20]], ["ng/mL", [12]]]);
  expect([rangeLabel({ low: 1, high: 2 }), rangeLabel({ high: 5 }), rangeLabel({ low: 30 }), rangeLabel({})]).toEqual(["1–2", "up to 5", "30 or more", ""]);
});
