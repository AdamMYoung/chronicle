import { describe, expect, it } from "vitest";
import { makeEntry } from "@/test/entry";
import { headacheByMonth, painkillerClass, painkillerDays } from ".";

const on = (day: string) => ({ at: `${day}T10:00:00.000Z` });

describe("painkillerClass", () => {
  it.each([
    ["Paracetamol", "simple"],
    ["Nurofen", "simple"],
    ["Nurofen Plus", "combination"],
    ["Co-codamol 30/500", "combination"],
    ["cocodamol", "combination"],
    ["paracetamol and codeine", "combination"],
    ["Codeine phosphate", "opioid"],
    ["sumatriptan 50mg", "triptan"],
    ["Voltarol gel", null],
    ["Mebeverine", null],
    ["Vitamin D", null],
  ])("%s is %s", (name, expected) => expect(painkillerClass(name)).toBe(expected));

  it("leaves out the small daily aspirin", () => {
    expect(painkillerClass("Aspirin", "75mg")).toBeNull();
    expect(painkillerClass("Aspirin", "300mg")).toBe("simple");
  });
});

describe("painkiller days", () => {
  const headache = (day: string, medClass: string[]) => makeEntry("headache", { severity: 5, medClass }, on(day));
  const took = (day: string, name: string, more = {}) => makeEntry("medication", { name, ...more }, on(day));

  it("counts the medicines diary as well as headache entries, and a day once", () => {
    const list = [headache("2026-03-02", ["simple"]), took("2026-03-02", "Paracetamol"), took("2026-03-02", "Paracetamol"), took("2026-03-05", "Ibuprofen"), took("2026-03-06", "Sumatriptan")];
    const d = painkillerDays(list);
    expect([d.any.size, d.simple.size, d.strong.size]).toEqual([3, 2, 1]);
    expect(headacheByMonth(list)).toMatchObject([{ month: "2026-03", headacheDays: 1, simpleDays: 2, strongDays: 1 }]);
  });

  it("doesn't count a medicine that was stopped, or show headaches to someone who has none", () => {
    expect(painkillerDays([took("2026-03-02", "Codeine", { reason: "stopped" })]).any.size).toBe(0);
    expect(headacheByMonth([took("2026-03-02", "Codeine")])).toEqual([]);
  });

  it("includes a month with painkillers but no headaches, so none go missing", () => {
    expect(headacheByMonth([headache("2026-03-02", []), took("2026-04-02", "Codeine")]).map((m) => [m.month, m.headacheDays, m.strongDays])).toEqual([
      ["2026-03", 1, 0],
      ["2026-04", 0, 1],
    ]);
  });
});
