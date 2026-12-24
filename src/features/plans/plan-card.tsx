"use client";

import Link from "next/link";
import { Check, FileText, Plus } from "lucide-react";
import { useEntries } from "@/hooks/use-data";
import type { StoredRecord } from "@/lib/records";
import { dayLabel, plural } from "@/lib/format";
import { TRACKER_MAP } from "@/lib/trackers";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { deletePlan, endPlan, markClear } from "./plan-actions";
import { getProgram } from "./programs";
import { progressOf, type DayState } from "./progress";

const DOTS: Record<DayState, string> = {
  kept: "bg-primary",
  clear: "border-2 border-primary bg-primary/20",
  missed: "bg-muted-foreground/25",
  today: "ring-2 ring-primary ring-offset-2 ring-offset-card",
  ahead: "border",
};
const STATE: Record<DayState, string> = { kept: "logged", clear: "nothing to log", missed: "nothing logged", today: "today", ahead: "to come" };

export const reportHref = (from: string, to: string) => `/report/#from=${from}&to=${to}`;

/** How a plan is going, and the next thing to do. `full` adds the day-by-day dots and a way to stop. */
export function PlanCard({ plan, today, full }: { plan: StoredRecord<"plan">; today: string; full?: boolean }) {
  const program = getProgram(plan.data.program);
  const entries = useEntries({ from: plan.data.start, to: today });
  if (!program || !entries) return null;
  const p = progressOf(plan.data, program, entries, today);
  const main = TRACKER_MAP[program.trackers[0]];

  return (
    <section className="grid gap-3 rounded-2xl border bg-card p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-medium">
          {full ? (
            program.title
          ) : (
            <Link href="/plans/" className="hover:underline">
              {program.title}
            </Link>
          )}
        </h2>
        <span className="shrink-0 text-sm text-muted-foreground tabular-nums">{p.finished ? "Finished" : p.label}</span>
      </div>
      <div role="progressbar" aria-label={program.title} aria-valuenow={Math.round(p.part * 100)} aria-valuemin={0} aria-valuemax={100} className="h-2 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-primary" style={{ width: `${p.part * 100}%` }} />
      </div>

      {p.finished ? (
        <>
          <p className="text-sm">
            Well done. You have {plural(p.kept, "day")} recorded, ready to show your doctor.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button className="h-11 px-4 text-base" render={<Link href={reportHref(plan.data.start, p.to)} />} nativeButton={false}>
              <FileText /> See the report
            </Button>
            <Button variant="outline" className="h-11 px-4 text-base" onClick={() => void endPlan(plan, p.to)}>
              Put away
            </Button>
          </div>
        </>
      ) : (
        <>
          {full && <p className="text-sm text-muted-foreground">{program.daily}</p>}
          {p.todayDone ? (
            <p className="flex items-center gap-2 text-sm">
              <Check className="size-4 text-primary" /> Today is done{p.soFar > 1 ? `. ${p.kept} of ${p.soFar} days so far` : ""}.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              <Button variant={program.clear ? "outline" : "default"} className="h-11 px-4" render={<Link href={`/log/${main.id}/`} />} nativeButton={false}>
                <Plus /> {main.short}
              </Button>
              {program.clear && (
                <Button className="h-11 px-4" onClick={() => void markClear(plan, [today], program.clear!)}>
                  <Check /> {program.clear}
                </Button>
              )}
            </div>
          )}
          {full && (
            <>
              {program.days && (
                <ol className="flex flex-wrap gap-1.5 py-1" aria-label="Day by day">
                  {p.days.map((d) => (
                    <li key={d.day}>
                      <span className={cn("block size-3 rounded-full", DOTS[d.state])} title={`${dayLabel(d.day)}: ${STATE[d.state]}`}>
                        <span className="sr-only">
                          {dayLabel(d.day)}: {STATE[d.state]}
                        </span>
                      </span>
                    </li>
                  ))}
                </ol>
              )}
              {p.missed.length > 0 && (
                <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
                  {plural(p.missed.length, "day")} with nothing logged.
                  {program.clear && (
                    <button type="button" className="min-h-9 font-medium text-primary underline-offset-2 hover:underline" onClick={() => void markClear(plan, p.missed, `Marked ${plural(p.missed.length, "day")} as ${program.id}-free`)}>
                      They were all {program.id}-free
                    </button>
                  )}
                </p>
              )}
              {program.tip && <p className="rounded-xl bg-muted p-3 text-sm">{program.tip}</p>}
              <button type="button" onClick={() => void deletePlan(plan)} className="min-h-9 justify-self-start text-sm text-muted-foreground underline-offset-2 hover:underline">
                Stop this plan
              </button>
            </>
          )}
        </>
      )}
    </section>
  );
}

/** Plans still going, for Today. */
export function ActivePlans({ plans, today }: { plans: StoredRecord<"plan">[]; today: string }) {
  const active = plans.filter((p) => !p.data.ended);
  if (!active.length) return null;
  return (
    <div className="grid grid-cols-1 gap-3">
      {active.map((p) => (
        <PlanCard key={p.id} plan={p} today={today} />
      ))}
    </div>
  );
}
