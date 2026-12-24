/**
 * The front page of the report: what a doctor can take in within a minute or
 * two. Everything is cut to a fixed number of lines so it always fits one side
 * of A4; the pages after it have the rest. Counts only, no conclusions.
 */
import { averageOf, bristolDistribution, dailyLifeSentences, headacheByMonth, headacheSides, impactStats, medicationSummary, painkillerDays, periodSummary, symptomStats, type SymptomStat } from "@/lib/analysis";
import type { Entry } from "@/lib/db";
import { addedLater, dayLabel, plural, todayKey } from "@/lib/format";
import { parseQuestions } from "@/features/appointments/next";
import { resultSeries, rangeLabel, resultText } from "@/features/results/series";

export const LIMITS = { questions: 4, symptoms: 5, impact: 4, lines: 7, medicines: 6, results: 4 };

/** Some of a list, and how many were left for the detailed pages. */
export interface Cut<T> {
  shown: T[];
  more: number;
}
const cut = <T,>(xs: T[], n: number): Cut<T> => ({ shown: xs.slice(0, n), more: Math.max(0, xs.length - n) });
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).replace(/\s+\S*$/, "")}…` : s);

export interface Summary {
  days: number;
  entries: number;
  addedLater: number;
  questions: Cut<string>;
  impact: string[];
  symptoms: Cut<SymptomStat>;
  /** One line for each diary kept. */
  lines: { title: string; text: string }[];
  medicines: Cut<{ name: string; text: string }>;
  results: Cut<{ name: string; text: string }>;
}

export function summariseForDoctor(entries: Entry[], questions: string): Summary {
  // Something booked for later isn't something that happened.
  const list = entries.filter((e) => e.day <= todayKey());
  const has = (type: string) => list.some((e) => e.type === type);
  const lines: Summary["lines"] = [];
  const add = (title: string, ...parts: (string | false | undefined)[]) => {
    const text = parts.filter(Boolean).join(". ");
    if (text) lines.push({ title, text: `${text}.` });
  };

  if (has("headache")) {
    const months = headacheByMonth(list).slice(-3);
    const s = headacheSides(list);
    const days = new Set(list.filter((e) => e.type === "headache").map((e) => e.day)).size;
    const p = painkillerDays(list);
    const sided = s.left + s.right;
    add(
      "Headaches",
      `${plural(days, "headache day")} (${months.map((m) => `${m.label}: ${m.headacheDays}`).join(", ")})`,
      `Painkillers on ${plural(p.any.size, "day")}${p.strong.size ? `, ${p.strong.size} with a triptan, opioid or combination` : ""}`,
      sided > 0 && `One-sided in ${sided} of ${sided + s.both + s.centre} with a place marked`,
    );
  }
  if (has("pain")) {
    const pain = list.filter((e) => e.type === "pain");
    add("Pain", `Logged on ${plural(new Set(pain.map((e) => e.day)).size, "day")}, average ${averageOf(list, "pain", "severity") ?? "–"}/10`);
  }
  if (has("bowel")) {
    const b = bristolDistribution(list);
    const n = (...types: number[]) => types.reduce((sum, t) => sum + b.counts[t - 1].n, 0);
    add("Bowels", `${plural(b.total, "movement")}: ${n(6, 7)} loose (type 6–7), ${n(1, 2)} hard (type 1–2)`, b.urgent > 0 && `${b.urgent} urgent`, b.blood > 0 && `${b.blood} with blood`);
  }
  if (has("period")) {
    const p = periodSummary(list);
    if (p.bleedingDays) add("Periods", `${plural(p.bleedingDays, "bleeding day")}, ${p.heavyDays} heavy or flooding`, p.cycleLengths.length > 0 && `Cycles of ${p.cycleLengths.slice(-4).join(", ")} days`, p.maxPain !== undefined && `Worst pain ${p.maxPain}/10`);
  }
  if (has("bladder")) {
    const wees = list.filter((e) => e.type === "bladder" && e.values.kind === "wee");
    const leaks = list.filter((e) => e.type === "bladder" && e.values.kind === "leak").length;
    const days = new Set(wees.map((e) => e.day)).size;
    add("Bladder", days > 0 && `About ${Math.round(wees.length / days)} wees a day over ${plural(days, "day")}`, leaks > 0 && plural(leaks, "leak"));
  }
  const sleep = averageOf(list, "sleep", "hours");
  const energy = averageOf(list, "energy", "energy");
  const crashes = list.filter((e) => e.type === "energy" && ["moderate", "severe"].includes(String(e.values.crash))).length;
  add("Sleep and energy", sleep !== undefined && `${sleep} hours a night on average`, energy !== undefined && `Energy ${energy}/10`, crashes > 0 && `${plural(crashes, "crash", "crashes")} after activity`);
  if (has("standing")) {
    const rises = list
      .filter((e) => e.type === "standing" && typeof e.values.lying === "number")
      .flatMap((e) => {
        const up = ["stand1", "stand3", "stand5", "stand10"].map((k) => e.values[k]).filter((v): v is number => typeof v === "number");
        return up.length ? [Math.max(...up) - (e.values.lying as number)] : [];
      });
    if (rises.length) add("Heart rate on standing", `Highest rise ${Math.max(...rises)} bpm, from ${plural(rises.length, "reading")}`);
  }

  const i = impactStats(list);
  const impact = dailyLifeSentences(list);
  if (i.anyStopped) impact.push(`Symptoms stopped some, most or all activities on ${i.anyStopped} of ${plural(i.recordedDays, "day")} where this was recorded.`);

  return {
    days: new Set(list.map((e) => e.day)).size,
    entries: list.length,
    addedLater: list.filter(addedLater).length,
    questions: cut(parseQuestions(questions).map((q) => clip(q, 150)), LIMITS.questions),
    impact: impact.slice(0, LIMITS.impact),
    symptoms: cut(symptomStats(list), LIMITS.symptoms),
    lines: lines.slice(0, LIMITS.lines),
    medicines: cut(
      medicationSummary(list)
        .sort((a, b) => b.times - a.times)
        .map((m) => ({ name: clip(m.name, 40), text: [m.dose && clip(m.dose, 30), `${m.times}×`, m.effects.at(-1) && `helped: ${m.effects.at(-1)!.toLowerCase()}`].filter(Boolean).join(", ") })),
      LIMITS.medicines,
    ),
    results: cut(
      resultSeries(list).map((s) => {
        const p = s.points.at(-1)!;
        const range = rangeLabel(p);
        return { name: clip(s.name, 40), text: `${clip(resultText(s, p), 50)}${range ? ` (lab's range ${range})` : ""}, ${dayLabel(p.day)}` };
      }),
      LIMITS.results,
    ),
  };
}
