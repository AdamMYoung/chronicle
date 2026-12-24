import { expect, it } from "vitest";
import { TRACKERS, TRACKER_MAP } from "@/lib/trackers";
import { elapsed, stopTimer } from "./duration";

const MIN = 60_000;

it("says how long in words", () => {
  expect([0, 45, 60, 130, 60 * 50].map((m) => elapsed(m * MIN))).toEqual(["just started", "45 min", "1 h", "2 h 10 min", "2 days"]);
});

it("fills in the diary's length, rounded to what the form allows", () => {
  const stop = (type: "headache" | "nap", mins: number) => stopTimer(TRACKER_MAP[type], { type, startedAt: 0 }, mins * MIN)!;
  expect(stop("headache", 130)).toEqual({ at: "1970-01-01T00:00:00.000Z", values: { durationHours: 2.25 } });
  expect(stop("headache", 2).values.durationHours).toBe(0.25);
  expect(stop("nap", 23.4).values.minutes).toBe(23);
  expect(stop("headache", 60 * 24 * 30).values.durationHours).toBe(168);
  expect(stopTimer(TRACKER_MAP.mood, { type: "mood", startedAt: 0 }, 1)).toBeNull();
});

it("every timer points at a number field", () => {
  for (const t of TRACKERS) if (t.timer) expect(t.fields.find((f) => f.id === t.timer!.field)?.type, t.id).toBe("number");
});
