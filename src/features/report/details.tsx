"use client";

import { useMemo } from "react";
import type { Entry } from "@/lib/db";
import { dayLabel, entryRows } from "@/lib/format";
import {
  averageOf,
  bristolDistribution,
  dailyLifeSentences,
  headacheByMonth,
  headacheSides,
  impactStats,
  locationCounts,
  medicationSummary,
  napSummary,
  periodSummary,
  symptomStats,
} from "@/lib/analysis";
import { RegionHeatMap } from "@/components/region-map";
import { dailyDrinks, formatMl } from "@/lib/drinks";
import { BODY_MAP, HEAD_MAP } from "@/lib/body-map";
import { rangeLabel, resultSeries, resultText } from "@/features/results/series";

export function H2({ children }: { children: React.ReactNode }) {
  return <h2 className="mt-8 mb-2 break-after-avoid border-b pb-1 text-lg font-semibold">{children}</h2>;
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="print-avoid rounded-lg border p-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="text-xl font-semibold tabular-nums">{value}</div>
    </div>
  );
}

/** The detail behind the front page, a section for each diary that was kept. */
export function ReportDetails({ entries: list, range }: { entries: Entry[]; range: { from: string; to: string } }) {
  const r = useMemo(() => {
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
      drinks: dailyDrinks(list, range.from, range.to),
      bowel: bristolDistribution(list),
      period: periodSummary(list),
      meds: medicationSummary(list),
      appts: list.filter((e) => e.type === "appointment").reverse(),
      sleep: averageOf(list, "sleep", "hours"),
      naps: napSummary(list),
      recapDays: list.filter((e) => e.type === "recap").length,
      recapOverall: averageOf(list, "recap", "overall"),
      energy: averageOf(list, "energy", "energy"),
      crashes: list.filter((e) => e.type === "energy" && ["moderate", "severe"].includes(String(e.values.crash))).length,
    };
  }, [list, range.from, range.to]);
  return (
    <>
          {r.impact.recordedDays > 0 && (
            <>
              <H2>Impact on daily life</H2>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <Stat label="Days slowed down" value={r.impact.slowed} />
                <Stat label="Days stopped some things" value={r.impact.some} />
                <Stat label="Days stopped most things" value={r.impact.most} />
                <Stat label="Days unable to do anything" value={r.impact.all} />
              </div>
            </>
          )}

          {r.life.length > 0 && (
            <>
              <H2>What I couldn&apos;t do</H2>
              <ul className="ml-5 list-disc text-sm">
                {r.life.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </>
          )}

          {r.symptoms.length > 0 && (
            <>
              <H2>Symptoms</H2>
              <div className="overflow-x-auto"><table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-muted-foreground">
                    <th className="py-1.5 font-medium">Symptom</th>
                    <th className="py-1.5 pl-3 text-right font-medium">Days</th>
                    <th className="py-1.5 pl-3 text-right font-medium">Avg severity</th>
                    <th className="py-1.5 pl-3 text-right font-medium">Worst</th>
                  </tr>
                </thead>
                <tbody>
                  {r.symptoms.map((s) => (
                    <tr key={s.id} className="border-t">
                      <td className="py-1.5">{s.label}</td>
                      <td className="py-1.5 pl-3 text-right whitespace-nowrap tabular-nums">
                        {s.days} of {r.days}
                      </td>
                      <td className="py-1.5 pl-3 text-right whitespace-nowrap tabular-nums">{s.avg ?? "–"}/10</td>
                      <td className="py-1.5 pl-3 text-right whitespace-nowrap tabular-nums">{s.max ?? "–"}/10</td>
                    </tr>
                  ))}
                </tbody>
              </table></div>
            </>
          )}

          {r.headache.length > 0 && (
            <>
              <H2>Headaches</H2>
              <div className="overflow-x-auto"><table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-muted-foreground">
                    <th className="py-1.5 font-medium">Month</th>
                    <th className="py-1.5 pl-3 text-right font-medium">Headache days</th>
                    <th className="py-1.5 pl-3 text-right font-medium">Paracetamol / aspirin / NSAID days</th>
                    <th className="py-1.5 pl-3 text-right font-medium">Triptan / combination / opioid days</th>
                  </tr>
                </thead>
                <tbody>
                  {r.headache.map((m) => (
                    <tr key={m.month} className="border-t">
                      <td className="py-1.5">{m.label}</td>
                      <td className="py-1.5 pl-3 text-right whitespace-nowrap tabular-nums">{m.headacheDays}</td>
                      <td className="py-1.5 pl-3 text-right whitespace-nowrap tabular-nums">{m.simpleDays}</td>
                      <td className="py-1.5 pl-3 text-right whitespace-nowrap tabular-nums">{m.strongDays}</td>
                    </tr>
                  ))}
                </tbody>
              </table></div>
              <p className="mt-1 text-xs text-muted-foreground">Partial months are counted only for the days inside the selected period.</p>
              {Object.keys(r.headAt).length > 0 && (
                <div className="print-avoid mt-4">
                  <h3 className="mb-2 text-sm font-semibold">Where the headaches were</h3>
                  <RegionHeatMap map={HEAD_MAP} counts={r.headAt} className="sm:grid-cols-[minmax(0,16rem)_1fr]" />
                  <p className="mt-2 text-sm">
                    Left side only: {r.sides.left} · Right side only: {r.sides.right} · Both sides: {r.sides.both} · Middle: {r.sides.centre}
                  </p>
                </div>
              )}
            </>
          )}

          {Object.keys(r.painAt).length > 0 && (
            <>
              <H2>Where it hurts</H2>
              <div className="print-avoid">
                <RegionHeatMap map={BODY_MAP} counts={r.painAt} className="sm:grid-cols-[minmax(0,16rem)_1fr]" />
              </div>
            </>
          )}

          {r.bowel.total > 0 && (
            <>
              <H2>Bowel habit (Bristol Stool Scale)</H2>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                <Stat label="Bowel movements logged" value={r.bowel.total} />
                <Stat label="Average per day logged" value={r.bowel.perDay ?? "–"} />
                <Stat label="With urgency" value={r.bowel.urgent} />
                <Stat label="Needed fingers to help" value={r.bowel.fingers} />
                <Stat label="With blood" value={r.bowel.blood} />
              </div>
              <p className="mt-2 text-sm">{r.bowel.counts.filter((c) => c.n).map((c) => `${c.type}: ${c.n}`).join(" · ")}</p>
            </>
          )}

          {r.period.bleedingDays > 0 && (
            <>
              <H2>Periods</H2>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <Stat label="Bleeding days" value={r.period.bleedingDays} />
                <Stat label="Heavy / flooding days" value={r.period.heavyDays} />
                <Stat label="Days with large clots" value={r.period.largeClots} />
                <Stat label="Worst pain" value={`${r.period.maxPain ?? "–"}/10`} />
              </div>
              {r.period.starts.length > 0 && <p className="mt-2 text-sm">Period start dates: {r.period.starts.map(dayLabel).join(", ")}</p>}
            </>
          )}

          {r.drinks.loggedDays > 0 && (
            <>
              <H2>Drinks</H2>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <Stat label="Days with drinks logged" value={r.drinks.loggedDays} />
                <Stat label="Average total a day" value={formatMl(Math.round(r.drinks.avgTotal ?? 0))} />
                <Stat label="Average water a day" value={formatMl(Math.round(r.drinks.avgWater ?? 0))} />
                <Stat label="Tea, coffee or energy drinks a day" value={r.drinks.avgCaffeinated ?? 0} />
              </div>
            </>
          )}

          {(r.naps.count > 0 || r.recapDays > 0) && (
            <>
              <H2>Naps & daily recap</H2>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {r.naps.count > 0 && <Stat label="Naps logged" value={r.naps.count} />}
                {r.naps.count > 0 && <Stat label="Days with a nap" value={r.naps.days} />}
                {r.naps.avgMins !== undefined && <Stat label="Average nap" value={`${r.naps.avgMins} min`} />}
                {r.recapOverall !== undefined && <Stat label={`Average day rating (${r.recapDays} ${r.recapDays === 1 ? "day" : "days"})`} value={`${r.recapOverall}/10`} />}
              </div>
            </>
          )}

          {(r.sleep !== undefined || r.energy !== undefined) && (
            <>
              <H2>Sleep & energy</H2>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {r.sleep !== undefined && <Stat label="Average sleep" value={`${r.sleep} h`} />}
                {r.energy !== undefined && <Stat label="Average energy" value={`${r.energy}/10`} />}
                {r.energy !== undefined && <Stat label="Moderate/severe crashes" value={r.crashes} />}
              </div>
            </>
          )}

          {r.meds.length > 0 && (
            <>
              <H2>Medicines & supplements</H2>
              <div className="overflow-x-auto"><table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-muted-foreground">
                    <th className="py-1.5 font-medium">Name</th>
                    <th className="py-1.5 font-medium">Dates</th>
                    <th className="py-1.5 font-medium">Helped?</th>
                    <th className="py-1.5 font-medium">Side effects</th>
                  </tr>
                </thead>
                <tbody>
                  {r.meds.map((m) => (
                    <tr key={m.name} className="border-t align-top">
                      <td className="py-1.5">
                        {m.name} {m.dose && <span className="text-muted-foreground">{m.dose}</span>}
                      </td>
                      <td className="py-1.5">
                        {m.first === m.last ? m.first : `${m.first} → ${m.last}`} ({m.times}×)
                      </td>
                      <td className="py-1.5">{m.effects.at(-1) ?? "–"}</td>
                      <td className="py-1.5">{[...new Set(m.side)].join("; ") || "–"}</td>
                    </tr>
                  ))}
                </tbody>
              </table></div>
            </>
          )}

          {r.results.length > 0 && (
            <>
              <H2>Test results</H2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-muted-foreground">
                      <th className="py-1.5 font-medium">Test</th>
                      <th className="py-1.5 pl-3 font-medium">Date</th>
                      <th className="py-1.5 pl-3 font-medium">Result</th>
                      <th className="py-1.5 pl-3 font-medium">Lab&apos;s range</th>
                    </tr>
                  </thead>
                  <tbody>
                    {r.results.flatMap((s) =>
                      s.points.map((p) => (
                        <tr key={p.id} className="border-t">
                          <td className="py-1.5">{s.name}</td>
                          <td className="py-1.5 pl-3">{dayLabel(p.day)}</td>
                          <td className="py-1.5 pl-3">{resultText(s, p)}</td>
                          <td className="py-1.5 pl-3">{rangeLabel(p) || "–"}</td>
                        </tr>
                      )),
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {r.appts.length > 0 && (
            <>
              <H2>Appointments & tests</H2>
              <ol className="grid gap-2 text-sm">
                {r.appts.map((a) => (
                  <li key={a.id} className="print-avoid border-l-2 border-primary pl-3">
                    <div className="font-medium">{dayLabel(a.day)}</div>
                    {entryRows(a).map((row) => (
                      <div key={row.label}>
                        <span className="text-muted-foreground">{row.label}:</span> {row.value}
                      </div>
                    ))}
                  </li>
                ))}
              </ol>
            </>
          )}

    </>
  );
}
