import { expect, it } from "vitest";
import { makeEntry } from "@/test/entry";
import { LIMITS, summariseForDoctor } from "./summary";

const on = (d: number) => ({ at: `2026-03-${String(d).padStart(2, "0")}T10:00:00.000Z` });

it("says the main things in one line each", () => {
  const s = summariseForDoctor(
    [
      makeEntry("headache", { severity: 6, medClass: ["simple"], location: [] }, on(1)),
      makeEntry("headache", { severity: 6, medClass: ["none"] }, on(2)),
      makeEntry("medication", { name: "Co-codamol" }, on(3)),
      makeEntry("bowel", { bristol: 7, urgency: "urgent" }, on(3)),
      makeEntry("bowel", { bristol: 1 }, on(4)),
      makeEntry("sleep", { hours: 5 }, on(4)),
    ],
    "1. Can I be referred?",
  );
  expect(s.lines).toEqual([
    { title: "Headaches", text: "2 headache days (Mar 2026: 2). Painkillers on 2 days, 1 with a triptan, opioid or combination." },
    { title: "Bowels", text: "2 movements: 1 loose (type 6–7), 1 hard (type 1–2). 1 urgent." },
    { title: "Sleep and energy", text: "5 hours a night on average." },
  ]);
  expect(s.questions).toEqual({ shown: ["Can I be referred?"], more: 0 });
});

it("never outgrows a page, and says what was left out", () => {
  const many = Array.from({ length: 28 }, (_, i) => [
    makeEntry("symptom", { symptoms: [`custom:s${i}`], severity: 5, impact: "all" }, on(i + 1)),
    makeEntry("medication", { name: `Medicine ${i} ${"long ".repeat(30)}`, dose: "x".repeat(90) }, on(i + 1)),
    makeEntry("result", { name: `Test ${i}`, words: "y".repeat(300) }, on(i + 1)),
    makeEntry("daily-life", { missed: ["work", "plans"], help: ["washing"] }, on(i + 1)),
  ]).flat();
  const s = summariseForDoctor(many, Array.from({ length: 12 }, (_, i) => `Question ${i} ${"z ".repeat(300)}`).join("\n"));
  expect(s.questions.shown).toHaveLength(LIMITS.questions);
  expect(s.questions.more).toBe(12 - LIMITS.questions);
  expect(s.symptoms).toMatchObject({ more: 28 - LIMITS.symptoms });
  expect(s.medicines).toMatchObject({ more: 28 - LIMITS.medicines });
  expect(s.impact.length).toBeLessThanOrEqual(LIMITS.impact);
  for (const m of [...s.medicines.shown, ...s.results.shown]) expect(m.name.length + m.text.length).toBeLessThan(170);
});
