import { describe, expect, it } from "vitest";
import { drinkTotals } from "./drinks";
import { dailySeries, findPatterns, napSummary } from "./insights";
import { summarise, timeLabel } from "./format";
import { TRACKERS, TRACKER_MAP } from "./trackers";
import { makeEntry } from "@/test/entry";

describe("tracker definitions", () => {
  it("has unique ids, and required fields are never tucked under More details", () => {
    expect(new Set(TRACKERS.map((t) => t.id)).size).toBe(TRACKERS.length);
    for (const t of TRACKERS) {
      for (const f of t.fields) if (f.required) expect(f.more, `${t.id}.${f.id}`).toBeFalsy();
      for (const id of t.summary) expect(t.fields.some((f) => f.id === id), `${t.id} summary ${id}`).toBe(true);
    }
  });

  it("keeps sleep and naps separate", () => {
    expect(TRACKER_MAP.sleep.fields.some((f) => f.id === "naps")).toBe(false);
    expect(TRACKER_MAP.nap.fields.find((f) => f.id === "minutes")?.required).toBe(true);
    expect(TRACKER_MAP.recap.allDay).toBe("always");
    expect(TRACKER_MAP.drink.allDay).toBe("optional");
  });
});

describe("drinks, including all-day totals", () => {
  it("counts several drinks in one entry, and treats a missing count as one", () => {
    const t = drinkTotals([
      makeEntry("drink", { type: "coffee", amount: 600, count: 2 }, { allDay: true }),
      makeEntry("drink", { type: "coffee", amount: 300 }),
      makeEntry("drink", { type: "water", amount: 1500, count: 6 }, { allDay: true }),
    ]);
    expect(t.counts).toEqual({ coffee: 3, water: 6 });
    expect(t.caffeinated).toBe(3);
    expect(t.total).toBe(2400);
    expect(t.water).toBe(1500);
  });

  it("shows the count and 'All day' in the history row", () => {
    const e = makeEntry("drink", { type: "coffee", amount: 600, count: 2 }, { allDay: true });
    expect(summarise(e)).toBe("Coffee · ×2 · 600 ml");
    expect(timeLabel(e.at, e.allDay)).toBe("All day");
    expect(summarise(makeEntry("drink", { type: "tea", amount: 300, count: 1 }))).toBe("Tea · 300 ml");
  });
});

describe("naps and the end-of-day recap in insights", () => {
  it("counts naps and totals their minutes per day", () => {
    const naps = [makeEntry("nap", { minutes: 20 }), makeEntry("nap", { minutes: 40 }), makeEntry("nap", { minutes: 30 }, { at: "2026-03-11T14:00:00.000Z" })];
    expect(napSummary(naps)).toMatchObject({ count: 3, days: 2, totalMins: 90, avgMins: 30, perDay: 1.5 });
    const series = dailySeries(naps, "2026-03-10", "2026-03-11");
    expect(series.map((d) => [d.naps, d.napMins])).toEqual([[2, 60], [1, 30]]);
  });

  it("night sleep hours ignore naps", () => {
    const list = [makeEntry("sleep", { hours: 7 }), makeEntry("nap", { minutes: 45 })];
    expect(dailySeries(list, "2026-03-10", "2026-03-10")[0].sleep).toBe(7);
  });

  it("recap ratings feed the energy, mood and pain lines alongside the diaries", () => {
    const list = [
      makeEntry("energy", { energy: 4 }),
      makeEntry("recap", { overall: 3, energy: 2, mood: 6, pain: 8 }, { allDay: true }),
    ];
    const [d] = dailySeries(list, "2026-03-10", "2026-03-10");
    expect(d).toMatchObject({ energy: 3, mood: 6, pain: 8, recap: 3 });
  });

  it("a rough recap day can be the outcome patterns look for", () => {
    const entries = [];
    for (let i = 1; i <= 10; i++) {
      const day = `2026-03-${String(i).padStart(2, "0")}`;
      const at = `${day}T10:00:00.000Z`;
      const short = i % 2 === 0;
      entries.push(makeEntry("sleep", { hours: short ? 4 : 8 }, { at }));
      entries.push(makeEntry("recap", { overall: short ? 2 : 8 }, { at, allDay: true }));
    }
    const patterns = findPatterns(entries, "rough-day", 0, 3);
    expect(patterns.find((p) => p.id === "short-sleep")?.rateExposed).toBe(1);
  });
});
