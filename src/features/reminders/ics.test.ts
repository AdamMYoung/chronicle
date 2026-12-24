import { expect, it } from "vitest";
import { reminderFile } from "./ics";

const now = new Date(2026, 2, 10, 21, 0); // A Tuesday evening
const file = (over = {}) => reminderFile({ title: "Check in", time: "20:00", days: [], now, uid: "u1", ...over });

it("starts at the next time it can, and repeats every day", () => {
  expect(file()).toContain("DTSTART:20260311T200000\r\n");
  expect(file({ time: "22:00" })).toContain("DTSTART:20260310T220000\r\n");
  expect(file()).toContain("RRULE:FREQ=DAILY\r\n");
});

it("starts on one of the chosen days", () => {
  const f = file({ days: ["SU", "FR"] });
  expect(f).toContain("DTSTART:20260313T200000");
  expect(f).toContain("RRULE:FREQ=WEEKLY;BYDAY=FR,SU");
});

it("gives nothing away", () => {
  expect(file()).not.toMatch(/chronicle|symptom|diary|health|https?:/i);
});

it("keeps odd titles valid", () => {
  const f = file({ title: `Tea; biscuits, and\n${"é".repeat(80)}` });
  expect(f).toContain("SUMMARY:Tea\\; biscuits\\, and\\n");
  for (const line of f.split("\r\n")) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
});
