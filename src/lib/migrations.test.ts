import { describe, expect, it } from "vitest";
import { splitLegacyNaps, upgradeEntries } from "./migrations";
import { makeEntry } from "@/test/entry";

describe("splitLegacyNaps", () => {
  it("moves a legacy naps total into its own nap entry and keeps the rest of the sleep entry", () => {
    const sleep = makeEntry("sleep", { hours: 6.5, quality: 4, bedtime: "23:00", naps: 45 }, { id: "s1", updatedAt: 100 });
    const out = splitLegacyNaps(sleep, 500)!;
    expect(out.sleep.values).toEqual({ hours: 6.5, quality: 4, bedtime: "23:00" });
    expect(out.sleep.updatedAt).toBe(500);
    expect(out.nap).toMatchObject({ id: "nap-s1", type: "nap", values: { minutes: 45 }, day: sleep.day, at: sleep.at, updatedAt: 100 });
  });

  it("keeps the sleep entry's own timestamp when merging someone else's copy", () => {
    const sleep = makeEntry("sleep", { hours: 7, naps: 20 }, { updatedAt: 100 });
    expect(splitLegacyNaps(sleep)!.sleep.updatedAt).toBe(100);
  });

  it("drops a zero or empty nap total without making a nap", () => {
    const out = splitLegacyNaps(makeEntry("sleep", { hours: 7, naps: 0 }))!;
    expect(out.nap).toBeUndefined();
    expect(out.sleep.values).toEqual({ hours: 7 });
  });

  it("does nothing to entries that are already current, other diaries, or deleted ones", () => {
    expect(splitLegacyNaps(makeEntry("sleep", { hours: 7 }))).toBeNull();
    expect(splitLegacyNaps(makeEntry("mood", { naps: 30 }))).toBeNull();
    expect(splitLegacyNaps(makeEntry("sleep", {}, { deletedAt: 5 }))).toBeNull();
  });

  it("is idempotent: the same old entry always gives the same nap id", () => {
    const sleep = makeEntry("sleep", { hours: 7, naps: 30 }, { id: "abc" });
    expect(splitLegacyNaps(sleep)!.nap!.id).toBe(splitLegacyNaps(sleep)!.nap!.id);
    const once = upgradeEntries([sleep]);
    expect(upgradeEntries(once)).toEqual(once);
  });

  it("never changes any other value", () => {
    const sleep = makeEntry("sleep", { hours: 8, refreshed: "yes", wakings: 2, naps: 90 }, { note: "restless" });
    const [s] = upgradeEntries([sleep]);
    expect(s.note).toBe("restless");
    expect(s.values).toMatchObject({ hours: 8, refreshed: "yes", wakings: 2 });
  });
});

describe("upgradeEntries", () => {
  it("passes other entries through untouched and adds naps after their sleep", () => {
    const a = makeEntry("pain", { severity: 4 });
    const s = makeEntry("sleep", { hours: 6, naps: 25 });
    const out = upgradeEntries([a, s]);
    expect(out.map((e) => e.type)).toEqual(["pain", "sleep", "nap"]);
    expect(out[0]).toBe(a);
  });
});
