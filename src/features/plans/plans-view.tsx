"use client";

import Link from "next/link";
import { toast } from "sonner";
import { useRecords } from "@/hooks/use-data";
import { useNow } from "@/hooks/use-now";
import { dayLabel, todayKey } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { RefLink } from "@/components/references";
import { PageHeader } from "@/components/tracker-ui";
import { startPlan } from "./plan-actions";
import { PlanCard, reportHref } from "./plan-card";
import { PROGRAMS, getProgram } from "./programs";

export function PlansView() {
  const plans = useRecords("plan");
  const now = useNow();
  const active = plans?.filter((p) => !p.data.ended) ?? [];
  const done = plans?.filter((p) => p.data.ended && getProgram(p.data.program)) ?? [];
  const today = todayKey();
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Diary plans" description="Been asked to keep a diary? Pick one. It tells you what to log and when you're done." />
      {now && active.length > 0 && (
        <div className="mb-8 grid gap-4">
          {active.map((p) => (
            <PlanCard key={p.id} plan={p} today={today} full />
          ))}
        </div>
      )}
      {plans && (
        <section className="grid gap-3">
          {active.length > 0 && <h2 className="text-sm font-semibold text-muted-foreground">Other plans</h2>}
          {PROGRAMS.filter((p) => !active.some((a) => a.data.program === p.id)).map((p) => (
            <article key={p.id} className="grid gap-3 rounded-2xl border bg-card p-4">
              <div>
                <h3 className="font-medium">{p.title}</h3>
                <p className="text-sm text-muted-foreground">For: {p.forWhom.charAt(0).toLowerCase() + p.forWhom.slice(1)}</p>
              </div>
              <p className="text-sm">{p.daily}</p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <Button
                  className="h-11 px-4 text-base"
                  onClick={async () => {
                    await startPlan(p);
                    toast.success("Started. You'll see it on Today.");
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                >
                  Start today
                </Button>
                <span className="text-sm text-muted-foreground">{p.length}</span>
              </div>
              {p.tip && <p className="rounded-xl bg-muted p-3 text-sm">{p.tip}</p>}
              <div>
                {p.references.map((r) => (
                  <RefLink key={r.url} r={r} />
                ))}
              </div>
            </article>
          ))}
        </section>
      )}
      {done.length > 0 && (
        <section className="mt-8 grid gap-2">
          <h2 className="text-sm font-semibold text-muted-foreground">Finished</h2>
          {done.map((p) => (
            <Link key={p.id} href={reportHref(p.data.start, p.data.ended!)} className="rounded-2xl border bg-card p-4 hover:bg-accent">
              <span className="block font-medium">{getProgram(p.data.program)!.title}</span>
              <span className="block text-sm text-muted-foreground">
                {dayLabel(p.data.start)} to {dayLabel(p.data.ended!)}. See the report
              </span>
            </Link>
          ))}
        </section>
      )}
    </div>
  );
}
