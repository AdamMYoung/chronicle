import { describe, expect, it } from "vitest";
import { migrateSleepNaps, resolveRemote, splitLegacyNaps, upgradeEntries } from "./migrations";
import { makeEntry } from "@/test/entry";

describe("splitLegacyNaps", () => {
  it("moves a legacy naps total into its own nap entry and keeps the rest of the sleep entry", () => {
    const sleep = makeEntry("sleep", { hours: 6.5, quality: 4, bedtime: "23:00", naps: 45 }, { id: "s1", updatedAt: 100 });
    const out = splitLegacyNaps(sleep)!;
    expect(out.sleep.values).toEqual({ hours: 6.5, quality: 4, bedtime: "23:00" });
    expect(out.sleep.updatedAt).toBe(100);
    expect(out.nap).toMatchObject({ id: "nap-s1", type: "nap", values: { minutes: 45 }, day: sleep.day, at: sleep.at, updatedAt: 100 });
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

describe("migrations never look newer than real edits", () => {
  it("the on-device upgrade keeps the original updatedAt on sleep and nap", () => {
    const sleep = makeEntry("sleep", { hours: 7, naps: 30 }, { id: "s9", updatedAt: 1000 });
    const out = migrateSleepNaps([sleep], [undefined]);
    expect(out.map((e) => e.updatedAt)).toEqual([1000, 1000]);
  });

  it("does not recreate a nap that already exists (edited or deleted since)", () => {
    const sleep = makeEntry("sleep", { hours: 7, naps: 30 }, { id: "s9", updatedAt: 1000 });
    const deletedNap = makeEntry("nap", {}, { id: "nap-s9", deletedAt: 2000, updatedAt: 2000 });
    expect(migrateSleepNaps([sleep], [deletedNap]).map((e) => e.type)).toEqual(["sleep"]);
  });
});

describe("resolveRemote (merging a backup)", () => {
  it("a legacy sleep entry over a local tombstone brings nothing back", () => {
    const remote = makeEntry("sleep", { hours: 7, naps: 30 }, { id: "s1", updatedAt: 100 });
    const tombstone = makeEntry("sleep", {}, { id: "s1", deletedAt: 200, updatedAt: 200 });
    expect(resolveRemote(remote, tombstone)).toEqual([]);
    // Equal timestamps: the tombstone still wins.
    expect(resolveRemote({ ...remote, updatedAt: 200 }, tombstone)).toEqual([]);
  });

  it("a newer legacy entry wins and brings its nap", () => {
    const remote = makeEntry("sleep", { hours: 7, naps: 30 }, { id: "s1", updatedAt: 300 });
    const tombstone = makeEntry("sleep", {}, { id: "s1", deletedAt: 200, updatedAt: 200 });
    expect(resolveRemote(remote, tombstone).map((e) => e.id)).toEqual(["s1", "nap-s1"]);
  });

  it("a new entry with no local copy is added with its nap, and a local nap tombstone is respected", () => {
    const remote = makeEntry("sleep", { hours: 7, naps: 30 }, { id: "s2", updatedAt: 100 });
    expect(resolveRemote(remote, undefined).map((e) => e.id)).toEqual(["s2", "nap-s2"]);
    const napTomb = makeEntry("nap", {}, { id: "nap-s2", deletedAt: 500, updatedAt: 500 });
    expect(resolveRemote(remote, undefined, napTomb).map((e) => e.id)).toEqual(["s2"]);
  });

  it("ordinary entries follow plain last-write-wins", () => {
    const remote = makeEntry("pain", { severity: 5 }, { id: "p", updatedAt: 10 });
    expect(resolveRemote(remote, makeEntry("pain", {}, { id: "p", updatedAt: 10 }))).toEqual([]);
    expect(resolveRemote(remote, makeEntry("pain", {}, { id: "p", updatedAt: 9 }))).toEqual([remote]);
  });
});
