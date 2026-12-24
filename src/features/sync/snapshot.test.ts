import { beforeEach, describe, expect, it, vi } from "vitest";
import { checkEntry, readable } from "@/lib/entry-shape";
import { summarise } from "@/lib/format";
import { headacheSides, symptomStats } from "@/lib/analysis";
import { makeEntry } from "@/test/entry";
import type { Entry } from "@/lib/db";
import type { StoredRecord } from "@/lib/records";

const entries = new Map<string, Entry>();
const meta = new Map<string, unknown>();
const records = new Map<string, StoredRecord>();
vi.mock("@/lib/db", () => ({
  db: {
    entries: {
      get: async (id: string) => entries.get(id),
      bulkPut: async (list: Entry[]) => list.forEach((e) => entries.set(e.id, e)),
      toArray: async () => [...entries.values()],
    },
    records: { get: async (id: string) => records.get(id), put: async (r: StoredRecord) => void records.set(r.id, r), toArray: async () => [...records.values()] },
    meta: { get: async (k: string) => (meta.has(k) ? { value: meta.get(k) } : undefined), put: async (r: { key: string; value: unknown }) => void meta.set(r.key, r.value) },
    transaction: async (...args: unknown[]) => (args.at(-1) as () => Promise<void>)(),
  },
}));
const { mergeSnapshot, parse, skippedNote } = await import("./snapshot");

beforeEach(() => {
  entries.clear();
  meta.clear();
  records.clear();
});

const good = makeEntry("symptom", { symptoms: ["nausea"], severity: 4 }, { id: "ok" });
const snapshot = (list: unknown[], m: object = {}) => parse(JSON.stringify({ format: "chronicle", version: 1, exportedAt: "", entries: list, meta: m }));

const BAD: [string, unknown][] = [
  ["not an object", "hello"],
  ["nothing", null],
  ["no id", { ...good, id: 3 }],
  ["no type", { ...good, type: "" }],
  ["a type that isn't a name", { ...good, type: "<b>" }],
  ["a date that isn't one", { ...good, at: "yesterday" }],
  ["a number for a date", { ...good, at: 5 }],
  ["values as a list", { ...good, values: ["a"] }],
  ["no values", { ...good, values: undefined }],
  ["an object inside values", { ...good, values: { a: { b: 1 } } }],
  ["a list of objects", { ...good, values: { symptoms: [{}] } }],
  ["a time that isn't a number", { ...good, updatedAt: "soon" }],
  ["a negative time", { ...good, updatedAt: -1 }],
  ["a note that isn't words", { ...good, note: { a: 1 } }],
  ["far too big", { ...good, note: "x".repeat(200_000) }],
  ["a __proto__ key", JSON.parse(`{"id":"p","type":"symptom","at":"2026-03-10T09:00:00.000Z","values":{"__proto__":1}}`)],
];

describe("importing", () => {
  it.each(BAD)("skips an entry with %s, and keeps the rest", async (_, bad) => {
    const r = await mergeSnapshot(await snapshot([bad, good]));
    expect(r.added).toBe(1);
    expect(r.skipped).toHaveLength(1);
    expect([...entries.keys()]).toEqual(["ok"]);
  });

  it("says how many were skipped", async () => {
    const r = await mergeSnapshot(await snapshot([1, 2]));
    expect(skippedNote(r)).toBe(" 2 entries couldn't be read, so they were skipped.");
  });

  it("takes a backup from an older version: naps inside sleep, no day", async () => {
    const old = makeEntry("sleep", { hours: 6, naps: 30 }, { id: "s1" });
    const r = await mergeSnapshot(await snapshot([{ ...old, day: undefined }, { ...good, id: "gone", values: undefined, deletedAt: 2 }]));
    expect(r.skipped).toEqual([]);
    expect([...entries.keys()].sort()).toEqual(["gone", "nap-s1", "s1"]);
    expect(entries.get("s1")!.day).toBe("2026-03-10");
  });

  it("takes a backup from a newer version: new diaries, fields and properties", async () => {
    const newer = { ...good, id: "n", type: "breathing", values: { peakFlow: 400, tags: ["a"], x: null }, photo: "abc" };
    expect((await mergeSnapshot(await snapshot([newer]))).skipped).toEqual([]);
    expect(entries.get("n")).toMatchObject({ type: "breathing", photo: "abc" });
  });

  it("doesn't let a time in the far future win for ever", () => {
    expect(checkEntry({ ...good, updatedAt: 9e15 }, 1000)!.updatedAt).toBe(1000);
  });

  it("ignores settings of the wrong shape", async () => {
    await mergeSnapshot(await snapshot([], { hiddenTrackers: "all", welcomeDone: true }));
    expect([...meta.keys()]).toEqual(["welcomeDone"]);
  });
});

describe("a bad entry already on the device", () => {
  it("is tidied for showing, so the screens still work", () => {
    const bad = { ...good, values: { symptoms: "nausea", severity: { a: 1 } }, note: { a: 1 }, day: undefined } as unknown as Entry;
    const e = readable(bad)!;
    expect(e.values).toEqual({ symptoms: ["nausea"] });
    expect(e.note).toBeUndefined();
    expect(() => [summarise(e), symptomStats([e]), headacheSides([e])]).not.toThrow();
    // What is stored is left as it was.
    expect(bad.values.symptoms).toBe("nausea");
  });

  it("is left out when it has no time", () => {
    expect(readable({ ...good, at: undefined } as unknown as Entry)).toBeNull();
  });

  it("leaves a good entry's values alone", () => {
    expect(readable(good)).toEqual(good);
  });
});

describe("records in a backup", () => {
  const plan = { id: "p1", kind: "plan", data: { program: "headache", start: "2026-03-01" }, createdAt: 1, updatedAt: 5 };
  const withRecords = async (list: unknown[]) => mergeSnapshot({ ...(await snapshot([])), records: list as StoredRecord[] });

  it("are added, and only replaced by newer ones", async () => {
    expect((await withRecords([plan])).added).toBe(1);
    expect((await withRecords([{ ...plan, data: { ...plan.data, start: "2026-01-01" }, updatedAt: 4 }])).unchanged).toBe(1);
    expect(records.get("p1")?.data).toMatchObject({ start: "2026-03-01" });
    expect((await withRecords([{ ...plan, data: {}, deletedAt: 9, updatedAt: 9 }])).updated).toBe(1);
    expect(records.get("p1")?.deletedAt).toBe(9);
  });

  it("are kept when their kind is newer than this version, and set aside when broken", async () => {
    const r = await withRecords([{ ...plan, id: "n", kind: "hologram", data: { any: 1 } }, { ...plan, id: "b", data: { start: 3 } }, "nonsense"]);
    expect(records.has("n")).toBe(true);
    expect(r.skippedRecords).toHaveLength(2);
    expect(skippedNote(r)).toContain("2 entries");
  });

  it("don't have to be there: older backups have none", async () => {
    expect((await mergeSnapshot(await snapshot([good]))).added).toBe(1);
  });
});
