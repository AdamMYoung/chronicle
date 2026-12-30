import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";
import { makeEntry } from "@/test/entry";
import { HEAD_MAP } from "@/lib/body-map";
import { buildReport } from "./pdf";
import { pathOps } from "./pdf-page";
import { summariseForDoctor } from "./summary";

const font = (style: string) => readFileSync(path.join(import.meta.dirname, `fonts/NotoSans-${style}.ttf`)).toString("base64");
const fonts = { regular: font("Regular"), bold: font("Bold") };
const on = (d: number) => ({ at: `2026-03-${String(d).padStart(2, "0")}T10:00:00.000Z` });
const range = { from: "2026-03-01", to: "2026-03-28" };

/** As much as every section can hold, in every diary. */
const full = Array.from({ length: 28 }, (_, i) => [
  makeEntry("symptom", { symptoms: [`custom:Symptom ${i}`, "fatigue"], severity: 5, impact: "all" }, on(i + 1)),
  makeEntry("medication", { name: `Medicine ${i} ${"long ".repeat(30)}`, dose: "x".repeat(90), effect: "some" }, on(i + 1)),
  makeEntry("result", { name: `Test ${i} ${"n".repeat(40)}`, value: 5, unit: "ug/L", low: 1, high: 9, words: "y ".repeat(150) }, on(i + 1)),
  makeEntry("daily-life", { missed: ["work", "plans", "housework", "caring", "exercise", "errands"], hours: 8, help: ["washing", "food", "moving", "travel", "medicines", "caring"] }, on(i + 1)),
  makeEntry("headache", { severity: 7, location: ["temple-l", "eye-l"], with: ["nausea"], medClass: ["triptan"], medName: "Sumatriptan 50mg" }, on(i + 1)),
  makeEntry("pain", { location: ["knee-l", "lower-back"], severity: 6 }, on(i + 1)),
  makeEntry("food", { meal: "lunch", items: "Toast → soup · café", after: ["nausea"] }, on(i + 1)),
  makeEntry("bowel", { bristol: (i % 7) + 1, urgency: "urgent", blood: "paper" }, on(i + 1)),
  makeEntry("period", { flow: i % 14 < 4 ? "heavy" : "none", pain: 6 }, on(i + 1)),
  makeEntry("bladder", { kind: i % 2 ? "wee" : "leak" }, on(i + 1)),
  makeEntry("energy", { energy: 3, crash: "severe" }, on(i + 1)),
  makeEntry("sleep", { hours: 6 }, on(i + 1)),
  makeEntry("nap", { minutes: 30 }, on(i + 1)),
  makeEntry("drink", { type: "water", amount: 250 }, on(i + 1)),
  makeEntry("recap", { overall: 4 }, on(i + 1)),
  makeEntry("standing", { lying: 60, stand10: 100 }, on(i + 1)),
  makeEntry("appointment", { kind: "gp", with: "Dr Patel", outcome: "Bloods" }, on(i + 1)),
]).flat().reverse();
const questions = Array.from({ length: 12 }, (_, i) => `Question ${i} ${"about this ".repeat(30)}`).join("\n");
const make = (entries: typeof full, details: boolean, diary: boolean, name = "Zoë Łukasz") => buildReport({ entries, summary: summariseForDoctor(entries, questions), name, range, details, diary }, fonts);

it("keeps the front page to one page, however much there is", () => {
  expect(make(full, false, false).doc.getNumberOfPages()).toBe(1);
});

it("makes a real PDF with everything in it", () => {
  const p = make(full, true, true);
  const bytes = Buffer.from(p.doc.output("arraybuffer"));
  if (process.env.PDF_OUT) writeFileSync(process.env.PDF_OUT, bytes);
  expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");
  expect(p.doc.getNumberOfPages()).toBeGreaterThan(5);
  expect(p.missingLetters).toBe(false);
});

it("says when it can't show some letters, and leaves emoji out", () => {
  const p = make([makeEntry("mood", { mood: 5 }, on(1))], true, true, "مريم");
  expect(p.missingLetters).toBe(true);
  expect(p.clean("Bad day 🤮 → bed")).toBe("Bad day  to bed");
});

it("can draw every shape on the maps", () => {
  const at = (x: number, y: number): [number, number] => [x, y];
  expect(pathOps("M0 0 Q3 3 6 0 Z", at)).toEqual([{ op: "m", c: [0, 0] }, { op: "c", c: [2, 2, 4, 2, 6, 0] }, { op: "h", c: [] }]);
  for (const v of HEAD_MAP.views) for (const r of v.regions) if (r.shape.kind === "path") expect(pathOps(r.shape.d, at).length).toBeGreaterThan(2);
});
