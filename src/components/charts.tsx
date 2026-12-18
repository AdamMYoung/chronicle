"use client";

import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { DayPoint, MonthHeadache } from "@/lib/insights";
import { Button } from "@/components/ui/button";

/** Shared, recessive chart chrome. */
const axis = { stroke: "var(--muted-foreground)", fontSize: 12, tickLine: false, axisLine: false } as const;
const grid = <CartesianGrid stroke="var(--border)" vertical={false} />;
const tooltipStyle = {
  contentStyle: {
    background: "var(--popover)",
    border: "1px solid var(--border)",
    borderRadius: 10,
    color: "var(--popover-foreground)",
    fontSize: 13,
  },
  labelStyle: { color: "var(--muted-foreground)", marginBottom: 4 },
  cursor: { stroke: "var(--muted-foreground)", strokeDasharray: "3 3" },
};

export type SeriesDef = { key: keyof DayPoint; name: string; color: string };

export function DailyLineChart({ data, series, max = 10, unit }: { data: DayPoint[]; series: SeriesDef[]; max?: number; unit?: string }) {
  const [table, setTable] = useState(false);
  const present = series.filter((s) => data.some((d) => d[s.key] !== undefined));
  if (!present.length) return <p className="text-sm text-muted-foreground">Nothing logged in this period yet.</p>;
  return (
    <div className="grid gap-2">
      {table ? (
        <div className="max-h-72 overflow-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-muted">
              <tr>
                <th className="p-2 text-left font-medium">Day</th>
                {present.map((s) => (
                  <th key={String(s.key)} className="p-2 text-right font-medium">
                    {s.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data
                .filter((d) => present.some((s) => d[s.key] !== undefined))
                .map((d) => (
                  <tr key={d.day} className="border-t">
                    <td className="p-2">{d.label}</td>
                    {present.map((s) => (
                      <td key={String(s.key)} className="p-2 text-right tabular-nums">
                        {d[s.key] ?? "–"}
                      </td>
                    ))}
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="h-64 w-full">
          <ResponsiveContainer>
            <LineChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              {grid}
              <XAxis dataKey="label" {...axis} minTickGap={24} />
              <YAxis {...axis} domain={[0, max]} ticks={Array.from({ length: Math.floor(max / 2) + 1 }, (_, i) => i * 2)} unit={unit} />
              <Tooltip {...tooltipStyle} />
              {present.length > 1 && <Legend iconType="plainline" wrapperStyle={{ fontSize: 12 }} />}
              {present.map((s) => (
                <Line
                  key={String(s.key)}
                  type="linear"
                  dataKey={s.key as string}
                  name={s.name}
                  stroke={s.color}
                  strokeWidth={2}
                  dot={{ r: 3, strokeWidth: 0, fill: s.color }}
                  activeDot={{ r: 5, stroke: "var(--card)", strokeWidth: 2 }}
                  connectNulls={false}
                  isAnimationActive={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
      <Button variant="ghost" size="sm" className="justify-self-end" onClick={() => setTable((t) => !t)}>
        {table ? "Show chart" : "Show as table"}
      </Button>
    </div>
  );
}

export function BristolChart({ data }: { data: { type: string; n: number }[] }) {
  return (
    <div className="h-56 w-full">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 16, right: 8, left: -20, bottom: 0 }} barCategoryGap={6}>
          {grid}
          <XAxis dataKey="type" {...axis} />
          <YAxis {...axis} allowDecimals={false} />
          <Tooltip {...tooltipStyle} cursor={{ fill: "var(--muted)" }} />
          <Bar dataKey="n" name="Times" fill="var(--series-1)" radius={[4, 4, 0, 0]} isAnimationActive={false} label={{ position: "top", fontSize: 11, fill: "var(--muted-foreground)" }} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function HeadacheMonthChart({ data }: { data: MonthHeadache[] }) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 16, right: 8, left: -20, bottom: 0 }} barGap={2}>
          {grid}
          <XAxis dataKey="label" {...axis} />
          <YAxis {...axis} allowDecimals={false} />
          <Tooltip {...tooltipStyle} cursor={{ fill: "var(--muted)" }} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="headacheDays" name="Headache days" fill="var(--series-3)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
          <Bar dataKey="simpleDays" name="Paracetamol/aspirin/NSAID days" fill="var(--series-4)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
          <Bar dataKey="strongDays" name="Triptan/combination/opioid days" fill="var(--series-5)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DrinksChart({ data }: { data: { label: string; total?: number }[] }) {
  return (
    <div className="h-56 w-full">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 8, left: -4, bottom: 0 }} barCategoryGap={2}>
          {grid}
          <XAxis dataKey="label" {...axis} minTickGap={24} />
          <YAxis {...axis} allowDecimals={false} unit=" ml" width={64} />
          <Tooltip {...tooltipStyle} cursor={{ fill: "var(--muted)" }} formatter={(v) => [`${v} ml`, "Total drinks"]} />
          <Bar dataKey="total" name="Total drinks" fill="var(--primary)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
