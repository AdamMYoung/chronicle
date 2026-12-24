"use client";

import { useMemo, useState } from "react";
import { Info, Sparkles } from "lucide-react";
import { OUTCOMES, findPatterns, type OutcomeId } from "@/lib/analysis";
import type { Entry } from "@/lib/db";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Chip } from "@/components/fields";
import { Section } from "./section";

const pct = (x: number) => `${Math.round(x * 100)}%`;

/** What tends to come before a bad day, across the whole diary. */
export function Patterns({ entries }: { entries: Entry[] }) {
  const [outcome, setOutcome] = useState<OutcomeId>("bad-day");
  const patterns = useMemo(() => findPatterns(entries, outcome).slice(0, 6), [entries, outcome]);
  const activeDays = new Set(entries.map((e) => e.day)).size;
  return (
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
  );
}
