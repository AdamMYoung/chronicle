import { describe, expect, it } from "vitest";
import { makeEntry } from "@/test/entry";
import { SYMPTOMS, symptomLabel } from "@/lib/symptoms";
import { TRACKER_MAP } from "@/lib/trackers";
import { compareAround, crashDays, dailySeries, findPatterns, headacheByMonth, medicationSummary, ratingSummary, symptomStats, symptomsIn } from ".";

const on = (d: number) => ({ at: `2026-03-${String(d).padStart(2, "0")}T10:00:00.000Z` });
const ids = (...args: Parameters<typeof makeEntry>) => symptomsIn(makeEntry(...args)).map((s) => s.id);

describe("one symptom, wherever it was logged", () => {
  it("adds nausea up across diaries, counting a day once", () => {
    const nausea = symptomStats([
      makeEntry("symptom", { symptoms: ["nausea"], severity: 6 }, on(1)),
      makeEntry("food", { meal: "lunch", items: "Soup", after: ["nausea", "tired"] }, on(1)),
      makeEntry("food", { meal: "lunch", items: "Soup", after: ["nausea"] }, on(2)),
      makeEntry("headache", { severity: 9, with: ["nausea"] }, on(3)),
      makeEntry("standing", { lying: 60, symptoms: ["nausea"] }, on(4)),
      makeEntry("symptom", { symptoms: ["custom:nausea"], severity: 4 }, on(5)),
      makeEntry("medication", { name: "Metformin", sideEffects: "Nausea, tired" }, on(6)),
    ]).find((s) => s.id === "nausea");
    // The headache's 9 is for the headache, not the nausea.
    expect(nausea).toMatchObject({ days: 6, count: 7, avg: 5, max: 6 });
  });

  it("reads each diary", () => {
    expect(ids("pain", { location: ["tummy-upper", "tummy-lower", "knee-l"], severity: 5 })).toEqual(["abdominal-pain"]);
    expect(ids("period", { flow: "light", pain: 7, symptoms: ["cramps", "breast", "custom:hiccups"] })).toEqual(["cramping", "custom:Breast tenderness", "custom:Hiccups", "period-pain"]);
    expect(ids("bowel", { bristol: 7, blood: "paper", mucus: true, urgency: "urgent", pain: 3 })).toEqual(["blood-in-poo", "mucus-in-poo", "bowel-urgency", "painful-bowel-movements"]);
    expect(ids("bladder", { kind: "leak", urgency: "4" })).toEqual(["leaking", "bladder-urgency"]);
    expect(ids("sleep", { hours: 8, refreshed: "no" })).toEqual(["unrefreshing-sleep"]);
  });

  it("leaves out what nobody said they had", () => {
    expect(ids("food", { after: ["fine"] })).toEqual([]);
    expect(ids("bowel", { bristol: 7, blood: "none", pain: 0 })).toEqual([]);
    expect(ids("pain", { location: ["tummy-upper"], severity: 0 })).toEqual([]);
    expect(ids("energy", { energy: 2, brainFog: 1, crash: "mild" })).toEqual([]);
    expect(ids("medication", { name: "Iron", sideEffects: "No nausea" })).toEqual([]);
  });

  it("only ever gives a listed symptom or a named one", () => {
    const known = new Set(SYMPTOMS.map((s) => s.id));
    for (const t of Object.values(TRACKER_MAP)) {
      for (const f of t.fields) {
        if (f.type !== "multi" && f.type !== "bodymap") continue;
        const all = f.type === "multi" ? f.options.map((o) => o.value) : ["head", "chest", "pelvis", "lower-back", "all-over", "joints"];
        for (const id of ids(t.id, { [f.id]: all, severity: 5 })) expect(known.has(id) || symptomLabel(id) !== id, id).toBe(true);
      }
    }
  });
});

describe("other things logged in more than one place", () => {
  it("counts headache days from every diary", () => {
    const list = [makeEntry("headache", { severity: 5 }, on(1)), makeEntry("symptom", { symptoms: ["migraine"], severity: 8 }, on(1)), makeEntry("symptom", { symptoms: ["headache"], severity: 4 }, on(2)), makeEntry("period", { flow: "light", symptoms: ["headache"] }, on(3))];
    expect(headacheByMonth(list)).toMatchObject([{ headacheDays: 3 }]);
    expect(dailySeries(list, "2026-03-01", "2026-03-03").map((d) => d.headache)).toEqual([8, 4, undefined]);
  });

  it("counts crashes from the symptom diary", () => {
    expect(crashDays([makeEntry("energy", { crash: "severe" }, on(1)), makeEntry("symptom", { symptoms: ["post-exertional-malaise"], severity: 6 }, on(2))]).size).toBe(2);
  });

  it("uses the recap only on days without the diary itself", () => {
    const list = [makeEntry("energy", { energy: 2 }, on(1)), makeEntry("recap", { overall: 5, energy: 8, pain: 0 }, on(1)), makeEntry("recap", { overall: 5, energy: 4, pain: 6 }, on(2)), makeEntry("pain", { location: ["knee-l"], severity: 4 }, on(3))];
    expect(ratingSummary(list, "energy")).toEqual({ days: 2, avg: 3 });
    expect(ratingSummary(list, "pain")).toEqual({ days: 2, avg: 5 });
    expect(compareAround(list, "2026-03-02", 1, "2026-03-03").rows.find((r) => r.id === "energy")).toMatchObject({ before: 2, after: 4 });
  });

  it("lists medicines written on a headache, without counting the same dose twice", () => {
    const meds = medicationSummary([
      makeEntry("headache", { severity: 5, medClass: ["simple"], medName: "Paracetamol 2 × 500mg, Sumatriptan 50mg", relief: "good" }, on(1)),
      makeEntry("medication", { name: "paracetamol", dose: "1g" }, on(1)),
      makeEntry("headache", { severity: 5, medClass: ["simple"], medName: "Paracetamol 500mg" }, on(2)),
      makeEntry("medication", { name: "Vitamin B12" }, on(2)),
      makeEntry("medication", { name: "Omega 3" }, on(2)),
    ]);
    expect(meds.map((m) => [m.name, m.dose, m.times, m.effects])).toEqual([
      ["Sumatriptan", "50mg", 1, ["Mostly"]],
      ["paracetamol", "500mg", 2, []],
      ["Vitamin B12", undefined, 1, []],
      ["Omega 3", undefined, 1, []],
    ]);
  });

  it("puts a drink with the same thing in the food diary", () => {
    const quiet = [4, 5, 6, 7, 8].map((d) => makeEntry("mood", { mood: 5 }, on(d)));
    const list = [makeEntry("food", { contains: ["alcohol"], after: ["nausea"] }, on(1)), makeEntry("drink", { type: "alcohol" }, on(2)), makeEntry("bladder", { kind: "drink", drinkType: "Alcohol", volume: 300 }, on(3)), ...quiet];
    expect(findPatterns(list, "symptom:nausea", 0)).toMatchObject([{ label: "having alcohol", exposedDays: 3, hitAfter: 1 }]);
  });
});
