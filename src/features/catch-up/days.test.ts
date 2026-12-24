import { describe, expect, it } from "vitest";
import { addedLater } from "@/lib/format";
import { makeEntry } from "@/test/entry";
import { missedDays, sameAgain } from "./days";

const at = (day: string, time = "10:00") => ({ at: new Date(`${day}T${time}`).toISOString(), day });

describe("missed days", () => {
  it("are recent days with nothing, newest first, and never before the diary began", () => {
    expect(missedDays([makeEntry("mood", {}, at("2026-03-06")), makeEntry("mood", {}, at("2026-03-08"))], "2026-03-10")).toEqual(["2026-03-09", "2026-03-07"]);
    expect(missedDays([makeEntry("mood", {}, at("2026-01-01"))], "2026-03-10")).toHaveLength(7);
    expect(missedDays([], "2026-03-10")).toEqual([]);
    expect(missedDays([makeEntry("mood", {}, at("2026-03-10"))], "2026-03-10")).toEqual([]);
  });
});

describe("same as yesterday", () => {
  const now = new Date("2026-03-10T12:00");
  const y = (type: Parameters<typeof makeEntry>[0], values: object, time?: string, over = {}) => makeEntry(type, values as never, { ...at("2026-03-09", time), ...over });

  it("moves each entry to today, leaving later ones unticked", () => {
    const copies = sameAgain([y("sleep", { hours: 7 }, "08:00"), y("mood", { mood: 5 }, "20:00"), y("recap", { overall: 6 }, "12:00", { allDay: true })], [], now);
    expect(copies.map((c) => [c.entry.type, c.on])).toEqual([["sleep", true], ["recap", true], ["mood", false]]);
    expect(new Date(copies[0].at).getHours()).toBe(8);
    expect(copies[2].at).toBe(now.toISOString());
  });
  it("leaves out what's already logged, counting repeats", () => {
    const tea = { type: "tea", amount: 300 };
    const copies = sameAgain([y("drink", tea, "08:00"), y("drink", tea, "09:00")], [makeEntry("drink", tea, at("2026-03-10", "08:00"))], now);
    expect(copies.map((c) => c.on)).toEqual([false, true]);
  });
  it("never repeats appointments, or starting and stopping a medicine", () => {
    expect(sameAgain([y("appointment", { kind: "gp" }), y("medication", { name: "A", reason: "stopped" }), y("medication", { name: "B", reason: "new" })], [], now)).toEqual([]);
  });
});

describe("added later", () => {
  const made = (day: string, createdAt: string, type: "mood" | "appointment" = "mood") => addedLater(makeEntry(type, {}, { ...at(day), createdAt: new Date(createdAt).getTime() }));
  it("means a later day, allowing for late nights", () => {
    expect(made("2026-03-09", "2026-03-09T23:00")).toBe(false);
    expect(made("2026-03-09", "2026-03-10T02:00")).toBe(false);
    expect(made("2026-03-09", "2026-03-10T09:00")).toBe(true);
    expect(made("2026-03-12", "2026-03-10T09:00")).toBe(false);
  });
  it("isn't said of appointments, or when it isn't known", () => {
    expect(made("2025-03-09", "2026-03-10T09:00", "appointment")).toBe(false);
    expect(addedLater(makeEntry("mood", {}, { createdAt: 0 }))).toBe(false);
  });
});
