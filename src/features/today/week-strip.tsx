"use client";

import Link from "next/link";
import { DOT } from "@/components/tracker-ui";
import { useEntries } from "@/hooks/use-data";
import { dayLabel, plural, severityOf, shiftDay } from "@/lib/format";
import { getTracker } from "@/lib/trackers";

/** The last seven days at a glance. Each opens that day on the calendar. */
export function WeekStrip({ today }: { today: string }) {
  const from = shiftDay(today, -6);
  const entries = useEntries({ from, to: today }) ?? [];
  return (
    <div className="grid grid-cols-7 gap-1.5">
      {Array.from({ length: 7 }, (_, i) => shiftDay(from, i)).map((d) => {
        const list = entries.filter((e) => e.day === d);
        const sev = Math.max(-1, ...list.map((e) => severityOf(e) ?? -1));
        const date = new Date(`${d}T12:00:00`);
        return (
          <Link key={d} href={`/calendar/#day=${d}`} className="flex flex-col items-center gap-1 rounded-xl border bg-card py-2 text-xs hover:bg-accent" aria-label={`${dayLabel(d)}: ${plural(list.length, "entry", "entries")}`}>
            <span className="text-muted-foreground">{date.toLocaleDateString("en-GB", { weekday: "narrow" })}</span>
            <span className="grid size-8 place-items-center rounded-full text-sm font-semibold tabular-nums" style={sev >= 0 ? { background: `oklch(0.8 ${0.04 + sev * 0.012} ${190 - sev * 17} / 0.6)` } : undefined}>
              {date.getDate()}
            </span>
            <span className="flex h-1.5 gap-0.5">
              {[...new Set(list.map((e) => e.type))].slice(0, 4).map((t) => (
                <span key={t} className={`size-1.5 rounded-full ${DOT[getTracker(t)?.color ?? "chart-1"]}`} />
              ))}
            </span>
          </Link>
        );
      })}
    </div>
  );
}
