import { describe, expect, it } from "vitest";
import { HISTORY_KEY, readHistoryView, writeHistoryView } from "./history-view";

function fakeStore(initial: Record<string, string> = {}) {
  const m = new Map(Object.entries(initial));
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
    m,
  };
}

describe("history view", () => {
  it("reads the address first", () => {
    const store = fakeStore({ [HISTORY_KEY]: JSON.stringify({ types: ["pain"], query: "old" }) });
    expect(readHistoryView("?types=headache,sleep&q=left", store)).toEqual({ types: ["headache", "sleep"], query: "left" });
  });

  it("falls back to what was saved, so coming back later shows the same tab", () => {
    const store = fakeStore();
    const qs = writeHistoryView({ types: ["pain", "nap"], query: "" }, store);
    expect(qs).toBe("?types=pain%2Cnap");
    expect(readHistoryView("", store)).toEqual({ types: ["pain", "nap"], query: "" });
  });

  it("ignores unknown diaries and damaged saved values", () => {
    expect(readHistoryView("?types=pain,bogus", fakeStore()).types).toEqual(["pain"]);
    expect(readHistoryView("", fakeStore({ [HISTORY_KEY]: "{not json" }))).toEqual({ types: [], query: "" });
  });

  it("clears the saved view when back on All with no search", () => {
    const store = fakeStore();
    writeHistoryView({ types: ["pain"], query: "" }, store);
    expect(writeHistoryView({ types: [], query: "  " }, store)).toBe("");
    expect(store.m.has(HISTORY_KEY)).toBe(false);
  });

  it("works with no storage at all", () => {
    expect(readHistoryView("", undefined)).toEqual({ types: [], query: "" });
    expect(writeHistoryView({ types: ["pain"], query: "x" }, undefined)).toBe("?types=pain&q=x");
  });
});
