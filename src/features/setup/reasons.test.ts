import { describe, expect, it } from "vitest";
import { TRACKERS, TRACKER_MAP } from "@/lib/trackers";
import { getProgram } from "@/features/plans/programs";
import { REASONS, layoutFor, suggestPrograms, suggestTrackers } from "./reasons";

describe("setup suggestions", () => {
  it("only point at diaries and plans that exist", () => {
    for (const r of REASONS) {
      for (const t of r.trackers) expect(TRACKER_MAP[t], r.id).toBeDefined();
      if (r.program) expect(getProgram(r.program), r.id).toBeDefined();
    }
  });
  it("start with a handful, taking each reason in turn", () => {
    expect(suggestTrackers(["headaches", "tummy"])).toEqual(["headache", "food", "medication", "bowel", "symptom", "recap"]);
    for (const r of REASONS) expect(suggestTrackers([r.id]).length).toBeLessThanOrEqual(4);
    expect(suggestTrackers([])).toEqual([]);
  });
  it("suggest each plan once", () => {
    expect(suggestPrograms(["tired", "sleep", "mood"])).toEqual(["sleep"]);
  });
  it("show what was chosen first and hide the rest, losing none", () => {
    const l = layoutFor(["headache", "sleep"]);
    expect(l.trackerOrder.slice(0, 2)).toEqual(["headache", "sleep"]);
    expect(l.trackerOrder).toHaveLength(TRACKERS.length);
    expect(l.hiddenTrackers).toHaveLength(TRACKERS.length - 2);
  });
});
