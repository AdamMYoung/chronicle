"use client";

import { useMemo, useState } from "react";
import { MIN_COMPARE_DAYS, changeDates, compareAround } from "@/lib/analysis";
import type { Entry } from "@/lib/db";
import { dayLabel, shiftDay, todayKey } from "@/lib/format";
import { Chip } from "@/components/fields";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Section } from "./section";

const LENGTHS = [
  { days: 14, label: "2 weeks each side" },
  { days: 28, label: "4 weeks each side" },
  { days: 56, label: "8 weeks each side" },
];

/** The same stretch of time either side of a date, such as starting a medicine. */
export function BeforeAfter({ entries }: { entries: Entry[] }) {
  const today = todayKey();
  const changes = useMemo(() => changeDates(entries.filter((e) => e.day <= today)).slice(0, 8), [entries, today]);
  const [picked, setPicked] = useState<string | null>(null);
  const [length, setLength] = useState(28);
  const date = picked ?? changes[0]?.day ?? shiftDay(today, -14);
  const c = useMemo(() => compareAround(entries, date, length, today), [entries, date, length, today]);
  const enough = Math.min(c.before.logged, c.after.logged) >= MIN_COMPARE_DAYS;
  const show = (v: number | undefined, unit: string) => (v === undefined ? "–" : `${v}${unit === "/10" ? unit : ""}`);

  return (
    <Section title="Before and after" description="Pick a date something changed, such as a new medicine, and see the days either side of it.">
      <div className="grid gap-5">
        {changes.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {changes.map((x) => (
              <Chip key={`${x.day}${x.label}`} selected={date === x.day} onClick={() => setPicked(x.day)}>
                {x.label}, {dayLabel(x.day)}
              </Chip>
            ))}
          </div>
        )}
        <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
          <div className="grid gap-1.5">
            <Label htmlFor="ba-date">{changes.length ? "Or another date" : "Date"}</Label>
            <Input id="ba-date" type="date" value={date} max={today} onChange={(e) => e.target.value && setPicked(e.target.value)} className="h-11 w-44 text-base" />
          </div>
          <div className="flex flex-wrap gap-2">
            {LENGTHS.map((l) => (
              <Chip key={l.days} selected={length === l.days} onClick={() => setLength(l.days)}>
                {l.label}
              </Chip>
            ))}
          </div>
        </div>

        {!enough ? (
          <p className="rounded-xl bg-muted p-4 text-sm">
            Not enough to compare yet. This needs at least {MIN_COMPARE_DAYS} days with something logged on each side. So far there are {c.before.logged} before and {c.after.logged} after.
          </p>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">
              {c.length} days each side: {dayLabel(c.before.from)} to {dayLabel(c.before.to)} ({c.before.logged} with entries), and {dayLabel(c.after.from)} to {dayLabel(c.after.to)} ({c.after.logged} with entries).
            </p>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-muted-foreground">
                  <th className="py-2 font-medium">
                    <span className="sr-only">What was logged</span>
                  </th>
                  <th className="py-2 pl-3 text-right font-medium">Before</th>
                  <th className="py-2 pl-3 text-right font-medium">After</th>
                </tr>
              </thead>
              <tbody>
                {c.rows.map((r) => (
                  <tr key={r.id} className="border-t">
                    <td className="py-2.5">{r.label}</td>
                    <td className="py-2.5 pl-3 text-right text-base font-semibold tabular-nums">{show(r.before, r.unit)}</td>
                    <td className="py-2.5 pl-3 text-right text-base font-semibold tabular-nums">{show(r.after, r.unit)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="text-sm text-muted-foreground">This shows what changed, not why. Symptoms rise and fall by themselves, and other things may have changed too. Don&apos;t stop or start a prescribed medicine because of it. Take it to your doctor or pharmacist.</p>
          </>
        )}
      </div>
    </Section>
  );
}
