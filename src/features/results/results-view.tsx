"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Plus } from "lucide-react";
import { useEntries } from "@/hooks/use-data";
import { dayLabel } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/tracker-ui";
import { ResultChart } from "./result-chart";
import { rangeLabel, resultSeries, resultText } from "./series";

export function ResultsView() {
  const entries = useEntries({ types: ["result"] });
  const series = useMemo(() => resultSeries(entries ?? []), [entries]);
  const add = (
    <Button className="h-11 px-4 text-base" render={<Link href="/log/result/" />} nativeButton={false}>
      <Plus /> Add a result
    </Button>
  );
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Test results" description="Copied from your letters or the NHS App, with the lab's own range.">
        {series.length > 0 && add}
      </PageHeader>
      {!entries ? null : series.length === 0 ? (
        <div className="grid justify-items-center gap-4 rounded-2xl border border-dashed p-8 text-center text-muted-foreground">
          <p>Add a number from a blood test or scan letter. Once you have two of the same test, you&apos;ll see them on a chart.</p>
          {add}
        </div>
      ) : (
        <div className="grid gap-4">
          {series.map((s) => (
            <section key={s.key} className="grid grid-cols-1 gap-3 rounded-2xl border bg-card p-4">
              <h2 className="font-semibold">
                {s.name} {s.unit && <span className="text-sm font-normal text-muted-foreground">{s.unit}</span>}
              </h2>
              <ResultChart series={s} />
              <ul className="-mx-2">
                {[...s.points].reverse().map((p) => (
                  <li key={p.id}>
                    <Link href={`/log/result/#id=${p.id}`} className="flex min-h-11 items-center justify-between gap-3 rounded-lg px-2 text-sm hover:bg-accent">
                      <span className="text-muted-foreground">{dayLabel(p.day)}</span>
                      <span className="text-right">
                        <span className="font-medium">{resultText(s, p)}</span>
                        {rangeLabel(p) && <span className="block text-xs text-muted-foreground">lab&apos;s range {rangeLabel(p)}</span>}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          <p className="text-sm text-muted-foreground">The shaded band is the most recent range you copied in. Being inside or outside it isn&apos;t an answer by itself: ask your doctor what a result means for you.</p>
        </div>
      )}
    </div>
  );
}
