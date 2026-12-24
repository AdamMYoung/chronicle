"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Info, Sparkles } from "lucide-react";
import { useEntries } from "@/hooks/use-data";
import {
  OUTCOMES,
  bristolDistribution,
  dailySeries,
  findPatterns,
  headacheByMonth,
  headacheSides,
  locationCounts,
  napSummary,
  periodSummary,
  symptomStats,
  type OutcomeId,
} from "@/lib/analysis";
import { dayLabel } from "@/lib/format";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { BristolChart, DailyLineChart, DrinksChart, HeadacheMonthChart } from "@/features/insights/charts";
import { dailyDrinks, formatMl } from "@/lib/drinks";
import { RegionHeatMap } from "@/components/region-map";
import { BODY_MAP, HEAD_MAP } from "@/lib/body-map";
import { RangePicker, useRange } from "@/components/range-picker";
import { Chip } from "@/components/fields";
import { PageHeader } from "@/components/tracker-ui";

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

const pct = (x: number) => `${Math.round(x * 100)}%`;

export default function InsightsPage() {
  const [range, setRange] = useRange(28);
  const entries = useEntries(range);
  const all = useEntries();
  const [outcome, setOutcome] = useState<OutcomeId>("bad-day");

  const data = useMemo(() => {
    const list = entries ?? [];
    return {
      series: dailySeries(list, range.from, range.to),
      naps: napSummary(list),
      symptoms: symptomStats(list).slice(0, 10),
      bristol: bristolDistribution(list),
      headache: headacheByMonth(all ?? []).slice(-6),
      period: periodSummary(all ?? []),
      pain: locationCounts(list, "pain"),
      head: locationCounts(list, "headache"),
      sides: headacheSides(list),
      drinks: dailyDrinks(list, range.from, range.to),
    };
  }, [entries, all, range]);

  const patterns = useMemo(() => findPatterns(all ?? [], outcome).slice(0, 6), [all, outcome]);
  const activeDays = new Set((all ?? []).map((e) => e.day)).size;

  if (entries === undefined) return null;

  if ((all ?? []).length === 0) {
    return (
      <>
        <PageHeader title="Insights" />
        <div className="rounded-2xl border border-dashed p-10 text-center text-muted-foreground">
          <p>Charts and patterns appear here once you&apos;ve logged a few days.</p>
          <Button className="mt-4" render={<Link href="/log/" />} nativeButton={false}>
            Start logging
          </Button>
        </div>
      </>
    );
  }

  const headacheFlag = data.headache.filter((m) => m.strongDays >= 10 || m.simpleDays >= 15);

  return (
    <>
      <PageHeader title="Insights" description="Patterns from your diary, worked out on your device. Use them to talk things through with your doctor. They are not a diagnosis." />
      <div className="mb-6">
        <RangePicker value={range} onChange={setRange} />
      </div>

      <div className="grid gap-6">
        <Section title="How bad, day by day" description="Highest score you logged each day (0–10).">
          <DailyLineChart
            data={data.series}
            series={[
              { key: "symptom", name: "Symptoms", color: "var(--series-1)" },
              { key: "pain", name: "Pain", color: "var(--series-2)" },
              { key: "headache", name: "Headache", color: "var(--series-3)" },
            ]}
          />
        </Section>

        <div className="grid gap-6 lg:grid-cols-2">
          <Section title="Energy & mood" description="Daily average (0–10, higher is better).">
            <DailyLineChart
              data={data.series}
              series={[
                { key: "energy", name: "Energy", color: "var(--series-4)" },
                { key: "mood", name: "Mood", color: "var(--series-5)" },
              ]}
            />
          </Section>
          <Section title="Sleep" description="Hours slept each night.">
            <DailyLineChart data={data.series} series={[{ key: "sleep", name: "Sleep (hours)", color: "var(--series-7)" }]} max={12} />
          </Section>
        </div>

        {data.series.some((d) => d.recap !== undefined) && (
          <Section title="How your days felt" description="Your end-of-day recap rating (0–10, higher is better).">
            <DailyLineChart data={data.series} series={[{ key: "recap", name: "Day overall", color: "var(--series-1)" }]} />
          </Section>
        )}

        {data.naps.count > 0 && (
          <Section title="Naps" description="Separate from night sleep.">
            <p className="text-sm">
              {data.naps.count} {data.naps.count === 1 ? "nap" : "naps"} on {data.naps.days} {data.naps.days === 1 ? "day" : "days"}
              {data.naps.avgMins ? `, about ${data.naps.avgMins} minutes each` : ""}
              {data.naps.perDay ? ` (${data.naps.perDay} a day on the days you napped)` : ""}.
            </p>
          </Section>
        )}

        {data.symptoms.length > 0 && (
          <Section title="Most frequent symptoms" description={`${dayLabel(range.from)} – ${dayLabel(range.to)}`}>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-muted-foreground">
                    <th className="py-2 font-medium">Symptom</th>
                    <th className="py-2 text-right font-medium">Days</th>
                    <th className="py-2 text-right font-medium">Average</th>
                    <th className="py-2 text-right font-medium">Worst</th>
                  </tr>
                </thead>
                <tbody>
                  {data.symptoms.map((s) => (
                    <tr key={s.id} className="border-t">
                      <td className="py-2">{s.label}</td>
                      <td className="py-2 text-right tabular-nums">{s.days}</td>
                      <td className="py-2 text-right tabular-nums">{s.avg ?? "–"}</td>
                      <td className="py-2 text-right tabular-nums">{s.max ?? "–"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>
        )}

        {(Object.keys(data.pain).length > 0 || Object.keys(data.head).length > 0) && (
          <div className="grid gap-6 xl:grid-cols-2">
            {Object.keys(data.pain).length > 0 && (
              <Section title="Where it hurts" description="From your pain diary. Darker areas were logged more often.">
                <RegionHeatMap map={BODY_MAP} counts={data.pain} />
              </Section>
            )}
            {Object.keys(data.head).length > 0 && (
              <Section title="Where your headaches are" description="From your headache diary. Darker areas were logged more often.">
                <RegionHeatMap map={HEAD_MAP} counts={data.head} />
                <p className="mt-3 text-sm text-muted-foreground">
                  Left side only: {data.sides.left} · Right side only: {data.sides.right} · Both sides: {data.sides.both} · Middle (forehead, top, all round):{" "}
                  {data.sides.centre}
                </p>
              </Section>
            )}
          </div>
        )}

        {data.drinks.loggedDays > 0 && (
          <Section title="Drinks" description={`Averages over the ${data.drinks.loggedDays} days you logged drinks.`}>
            <dl className="mb-4 grid grid-cols-3 items-end gap-3 text-sm">
              <div>
                <dt className="text-muted-foreground">Total a day</dt>
                <dd className="text-2xl font-semibold">{formatMl(Math.round(data.drinks.avgTotal ?? 0))}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Water a day</dt>
                <dd className="text-2xl font-semibold">{formatMl(Math.round(data.drinks.avgWater ?? 0))}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Caffeine drinks a day</dt>
                <dd className="text-2xl font-semibold">{data.drinks.avgCaffeinated ?? 0}</dd>
              </div>
            </dl>
            <DrinksChart data={data.drinks.days} />
            <p className="mt-3 text-sm text-muted-foreground">
              NICE advice for IBS is at least 8 cups of fluid a day, mostly drinks without caffeine, and no more than 3 cups of tea or coffee. Your own doctor
              may advise something different.
            </p>
          </Section>
        )}

        <Section title="What tends to come before a bad day?" description="How often something was followed (same day or next day) by the outcome you pick, compared with your other logged days.">
          <div className="mb-4 flex flex-wrap gap-2">
            {OUTCOMES.map((o) => (
              <Chip key={o.id} selected={outcome === o.id} onClick={() => setOutcome(o.id)}>
                {o.label}
              </Chip>
            ))}
          </div>
          {activeDays < 7 ? (
            <p className="text-sm text-muted-foreground">Keep logging. Patterns need at least a week of entries. ({activeDays} so far)</p>
          ) : patterns.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nothing to compare yet. Patterns appear once something (like a food in your food diary, short sleep or your period) has happened on at
              least 3 days.
            </p>
          ) : (
            <ul className="grid gap-3">
              {patterns.map((p) => {
                const stronger = p.rateExposed - p.rateOther >= 0.2;
                return (
                  <li key={p.id} className="rounded-xl border p-3">
                    <div className="flex items-start gap-2">
                      {stronger && <Sparkles className="mt-0.5 size-4 shrink-0 text-primary" />}
                      <p className="text-sm">
                        After <strong>{p.label}</strong>, it happened on <strong>{p.hitAfter} of {p.exposedDays} days ({pct(p.rateExposed)})</strong>, compared with{" "}
                        {pct(p.rateOther)} of other days.
                      </p>
                    </div>
                    <div className="mt-2 grid gap-1" aria-hidden>
                      <div className="h-2 rounded-full bg-muted">
                        <div className="h-2 rounded-full bg-primary" style={{ width: pct(p.rateExposed) }} />
                      </div>
                      <div className="h-2 rounded-full bg-muted">
                        <div className="h-2 rounded-full bg-muted-foreground/50" style={{ width: pct(p.rateOther) }} />
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <Alert className="mt-4">
            <Info />
            <AlertDescription>
              These are links found in a small amount of data. They don&apos;t prove that one thing causes another. Talk to a GP or dietitian before cutting foods out. Keep eating
              gluten until any coeliac testing is finished, as NICE and the NHS advise, or the test may be wrong.
            </AlertDescription>
          </Alert>
        </Section>

        <div className="grid gap-6 lg:grid-cols-2">
          {data.bristol.total > 0 && (
            <Section title="Bowel habit" description={`${data.bristol.total} logged · about ${data.bristol.perDay ?? "–"} a day on days you logged`}>
              <BristolChart data={data.bristol.counts} />
              {(data.bristol.blood > 0 || data.bristol.urgent > 0 || data.bristol.fingers > 0) && (
                <p className="mt-2 text-sm text-muted-foreground">
                  {data.bristol.urgent > 0 && `${data.bristol.urgent} with urgency. `}
                  {data.bristol.fingers > 0 && `${data.bristol.fingers} needed fingers to help. `}
                  {data.bristol.blood > 0 && `${data.bristol.blood} with blood. Mention this to your GP.`}
                </p>
              )}
            </Section>
          )}

          {data.period.starts.length > 0 && (
            <Section title="Cycle" description="Based on days you logged bleeding (light or heavier).">
              <dl className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <dt className="text-muted-foreground">Periods recorded</dt>
                  <dd className="text-2xl font-semibold">{data.period.starts.length}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Cycle lengths</dt>
                  <dd className="text-2xl font-semibold">{data.period.cycleLengths.length ? data.period.cycleLengths.join(", ") : "–"}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Heavy / flooding days</dt>
                  <dd className="text-2xl font-semibold">{data.period.heavyDays}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Worst period pain</dt>
                  <dd className="text-2xl font-semibold">{data.period.maxPain ?? "–"}/10</dd>
                </div>
              </dl>
            </Section>
          )}
        </div>

        {data.headache.length > 0 && (
          <Section title="Headache & painkiller days per month" description="Doctors keep an eye on how many days a month painkillers are taken.">
            <HeadacheMonthChart data={data.headache} />
            <p className="mt-3 text-sm text-muted-foreground">
              Taking painkillers too often can itself cause headaches (<em>medication overuse headache</em>). NICE tells doctors to look out for this when triptans, opioids
              or combination painkillers are taken on 10 or more days a month, or paracetamol, aspirin or anti-inflammatories on 15 or more days a month, for 3 months or more.{" "}
              <a className="underline" href="https://www.nice.org.uk/guidance/cg150" target="_blank" rel="noreferrer">
                NICE CG150
              </a>
            </p>
            {headacheFlag.length > 0 && (
              <Alert className="mt-3">
                <Info />
                <AlertDescription>
                  In {headacheFlag.map((m) => m.label).join(", ")} your painkiller days reached that level. Don&apos;t stop prescribed medicine suddenly. Bring this chart
                  to your GP or pharmacist and talk it through.
                </AlertDescription>
              </Alert>
            )}
          </Section>
        )}
      </div>
    </>
  );
}
