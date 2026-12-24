import { describe, expect, it } from "vitest";
import { HISTORY_KEY, readHistoryTypes, writeHistoryTypes } from "./history-view";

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
  it("remembers the selected diaries, so coming back later shows the same tab", () => {
    const store = fakeStore();
    writeHistoryTypes(["pain", "nap"], store);
    expect(readHistoryTypes(store)).toEqual(["pain", "nap"]);
  });

  it("stores only the diary ids: no search text", () => {
    const store = fakeStore();
    writeHistoryTypes(["pain"], store);
    expect(store.m.get(HISTORY_KEY)).toBe('["pain"]');
  });

  it("ignores unknown diaries and damaged saved values", () => {
    expect(readHistoryTypes(fakeStore({ [HISTORY_KEY]: '["pain","bogus"]' }))).toEqual(["pain"]);
    expect(readHistoryTypes(fakeStore({ [HISTORY_KEY]: "{not json" }))).toEqual([]);
  });

  it("clears the saved value when back on All", () => {
    const store = fakeStore();
    writeHistoryTypes(["pain"], store);
    writeHistoryTypes([], store);
    expect(store.m.has(HISTORY_KEY)).toBe(false);
  });

  it("works with no storage at all", () => {
    expect(readHistoryTypes(undefined)).toEqual([]);
    expect(() => writeHistoryTypes(["pain"], undefined)).not.toThrow();
  });
});
