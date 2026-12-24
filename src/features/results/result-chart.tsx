"use client";

import { CartesianGrid, Line, LineChart, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { dayLabel } from "@/lib/format";
import { rangeLabel, type ResultSeries } from "./series";

const axis = { stroke: "var(--muted-foreground)", fontSize: 12, tickLine: false, axisLine: false } as const;

/** Results over time, spaced by date, with the lab's latest range shaded behind them. */
export function ResultChart({ series }: { series: ResultSeries }) {
  const data = series.points.filter((p) => p.value !== undefined).map((p) => ({ t: Date.parse(`${p.day}T12:00:00`), value: p.value!, p }));
  if (data.length < 2) return null;
  const latest = series.points.findLast((p) => p.low !== undefined || p.high !== undefined);
  return (
    <div className="h-48" role="img" aria-label={`${series.name} over time. The same numbers are listed below.`}>
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 320, height: 192 }}>
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
          <CartesianGrid stroke="var(--border)" vertical={false} />
          {latest && <ReferenceArea y1={latest.low} y2={latest.high} ifOverflow="extendDomain" fill="var(--series-3)" fillOpacity={0.14} />}
          <XAxis dataKey="t" type="number" scale="time" domain={["dataMin", "dataMax"]} tickFormatter={(t: number) => new Date(t).toLocaleDateString("en-GB", { month: "short", year: "2-digit" })} minTickGap={40} {...axis} />
          <YAxis domain={["auto", "auto"]} width={52} {...axis} />
          <Tooltip
            content={({ active, payload }) => {
              const p = active ? (payload?.[0]?.payload as (typeof data)[number] | undefined)?.p : undefined;
              return p ? (
                <div className="rounded-lg border bg-popover px-3 py-2 text-sm text-popover-foreground">
                  <p className="text-muted-foreground">{dayLabel(p.day)}</p>
                  <p className="font-medium">
                    {p.value} {series.unit}
                  </p>
                  {rangeLabel(p) && <p className="text-muted-foreground">Lab&apos;s range {rangeLabel(p)}</p>}
                </div>
              ) : null;
            }}
          />
          <Line dataKey="value" stroke="var(--series-1)" strokeWidth={2} dot={{ r: 4, fill: "var(--series-1)" }} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
