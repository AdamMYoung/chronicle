import type { Entry } from "@/lib/db";
import {
  averageOf,
  bristolDistribution,
  crashDays,
  dailyLifeSentences,
  headacheByMonth,
  headacheSides,
  impactStats,
  locationCounts,
  medicationSummary,
  napSummary,
  periodSummary,
  ratingSummary,
  symptomStats,
} from "@/lib/analysis";
import { dailyDrinks } from "@/lib/drinks";
import { resultSeries } from "@/features/results/series";

export const SYMPTOM_SOURCES = "Counted from every diary, such as how you felt after eating or alongside a headache. Severity uses only the entries that gave a score.";

/** What the detailed pages say, on screen and in the PDF. */
export function reportDetails(list: Entry[], from: string, to: string) {
  return {
    days: new Set(list.map((e) => e.day)).size,
    life: dailyLifeSentences(list),
    results: resultSeries(list),
    impact: impactStats(list),
    symptoms: symptomStats(list),
    headache: headacheByMonth(list),
    painAt: locationCounts(list, "pain"),
    headAt: locationCounts(list, "headache"),
    sides: headacheSides(list),
    drinks: dailyDrinks(list, from, to),
    bowel: bristolDistribution(list),
    period: periodSummary(list),
    meds: medicationSummary(list),
    appts: list.filter((e) => e.type === "appointment").reverse(),
    sleep: averageOf(list, "sleep", "hours"),
    naps: napSummary(list),
    recapDays: list.filter((e) => e.type === "recap").length,
    recapOverall: averageOf(list, "recap", "overall"),
    energy: ratingSummary(list, "energy").avg,
    crashes: crashDays(list).size,
  };
}
