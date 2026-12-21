"use client";

import { useMemo, useState } from "react";
import { Download, Printer } from "lucide-react";
import { useEntries, usePersistentState } from "@/hooks/use-data";
import type { Entry } from "@/lib/db";
import { TRACKERS, getTracker } from "@/lib/trackers";
import { dayLabel, entryRows, timeLabel } from "@/lib/format";
import {
  bristolDistribution,
  headacheByMonth,
  headacheSides,
  impactStats,
  locationCounts,
  medicationSummary,
  napSummary,
  periodSummary,
  symptomStats,
} from "@/lib/insights";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { RangePicker, useRange } from "@/components/range-picker";
import { PageHeader } from "@/components/tracker-ui";
import { RegionHeatMap } from "@/components/region-map";
import { dailyDrinks, formatMl } from "@/lib/drinks";
import { BODY_MAP, HEAD_MAP } from "@/lib/body-map";

function H2({ children }: { children: React.ReactNode }) {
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

function avgOf(entries: Entry[], type: string, field: string) {
  const xs = entries.filter((e) => e.type === type).map((e) => e.values[field]).filter((v): v is number => typeof v === "number");
  return xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : undefined;
}

function csvEscape(s: string) {
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function downloadCsv(entries: Entry[], from: string, to: string) {
  const rows = [["Date", "Time", "Diary", "Details", "Notes"]];
  for (const e of [...entries].reverse()) {
    rows.push([
      e.day,
      timeLabel(e.at, e.allDay),
      getTracker(e.type)?.name ?? e.type,
      entryRows(e)
        .filter((r) => r.label !== "Notes")
        .map((r) => `${r.label}: ${r.value}`)
        .join("; "),
      e.note ?? "",
    ]);
  }
  const blob = new Blob([rows.map((r) => r.map(csvEscape).join(",")).join("\n")], { type: "text/csv" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `chronicle-diary-${from}-to-${to}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export default function ReportPage() {
  const [range, setRange] = useRange(56);
  const entries = useEntries(range);
  const [name, setName] = usePersistentState("reportName", "");
  const [questions, setQuestions] = usePersistentState("reportQuestions", "");
  const [appendix, setAppendix] = useState(true);

  const r = useMemo(() => {
    const list = entries ?? [];
    return {
      days: new Set(list.map((e) => e.day)).size,
      types: TRACKERS.filter((t) => list.some((e) => e.type === t.id)),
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
      sleep: avgOf(list, "sleep", "hours"),
      naps: napSummary(list),
      recapDays: list.filter((e) => e.type === "recap").length,
      recapOverall: avgOf(list, "recap", "overall"),
      energy: avgOf(list, "energy", "energy"),
      crashes: list.filter((e) => e.type === "energy" && ["moderate", "severe"].includes(String(e.values.crash))).length,
    };
  }, [entries, range.from, range.to]);

  if (entries === undefined) return null;

  return (
    <>
      <div className="no-print">
        <PageHeader
          title="GP report"
          description="A summary of your diary for a chosen period, ready to print, save as PDF or show on your phone. NICE suggests at least 8 weeks for a headache diary."
        >
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => downloadCsv(entries, range.from, range.to)} disabled={!entries.length}>
              <Download /> CSV
            </Button>
            <Button onClick={() => window.print()} disabled={!entries.length}>
              <Printer /> Print / PDF
            </Button>
          </div>
        </PageHeader>
        <div className="mb-6 grid gap-4 rounded-2xl border bg-card p-4">
          <RangePicker value={range} onChange={setRange} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="name">Name on report (optional, saved on this device)</Label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Jane Doe" className="h-10" />
            </div>
            <label className="flex items-center gap-3 self-end text-sm">
              <Switch checked={appendix} onCheckedChange={setAppendix} />
              Include full diary entries
            </label>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="q">What I want to get from this appointment</Label>
            <Textarea
              id="q"
              value={questions}
              onChange={(e) => setQuestions(e.target.value)}
              placeholder={"e.g.\n1. Can we test for coeliac disease?\n2. Could this be endometriosis – can I be referred?\n3. What should I do if it gets worse?"}
              className="min-h-28"
            />
          </div>
        </div>
      </div>

      {entries.length === 0 ? (
        <div className="rounded-2xl border border-dashed p-10 text-center text-muted-foreground">Nothing logged in this period.</div>
      ) : (
        <article className="rounded-2xl border bg-card p-4 sm:p-8 print:border-0 print:p-0">
          <header className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h1 className="text-2xl font-semibold">Symptom diary summary{name ? ` – ${name}` : ""}</h1>
              <p className="text-muted-foreground">
                {dayLabel(range.from)} to {dayLabel(range.to)} · {r.days} days with entries · {entries.length} entries
              </p>
            </div>
            <p className="text-xs text-muted-foreground">Patient-recorded diary · generated {new Date().toLocaleDateString("en-GB")}</p>
          </header>
          <p className="mt-2 text-sm">Diaries kept: {r.types.map((t) => t.name).join(", ")}.</p>

          {questions.trim() && (
            <>
              <H2>What I&apos;d like to discuss</H2>
              <p className="whitespace-pre-wrap text-sm">{questions}</p>
            </>
          )}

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

          {appendix && (
            <section className="print-break">
              <H2>Full diary</H2>
              {TRACKERS.filter((t) => t.id !== "appointment").map((t) => {
                const list = entries.filter((e) => e.type === t.id).reverse();
                if (!list.length) return null;
                return (
                  <div key={t.id} className="mb-6">
                    <h3 className="mb-1 font-semibold">
                      {t.name} <span className="font-normal text-muted-foreground">({list.length})</span>
                    </h3>
                    <div className="overflow-x-auto"><table className="w-full text-xs">
                      <tbody>
                        {list.map((e) => (
                          <tr key={e.id} className="print-avoid border-t align-top">
                            <td className="w-24 py-1 pr-2 text-muted-foreground sm:w-32 sm:whitespace-nowrap">
                              {e.day} {timeLabel(e.at, e.allDay)}
                            </td>
                            <td className="py-1">{entryRows(e).map((row) => `${row.label}: ${row.value}`).join(" · ")}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table></div>
                  </div>
                );
              })}
            </section>
          )}

          <p className="mt-8 text-xs text-muted-foreground">
            Recorded by the patient using Chronicle, a free symptom diary. It is a record of what was experienced, not a clinical assessment.
          </p>
        </article>
      )}
    </>
  );
}
