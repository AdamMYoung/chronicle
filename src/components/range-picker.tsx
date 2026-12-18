"use client";

import { useState } from "react";
import { shiftDay, todayKey } from "@/lib/format";
import { Input } from "@/components/ui/input";
import { Chip } from "./fields";

const PRESETS = [
  { days: 14, label: "2 weeks" },
  { days: 28, label: "4 weeks" },
  { days: 56, label: "8 weeks" },
  { days: 91, label: "3 months" },
  { days: 182, label: "6 months" },
];

export function useRange(defaultDays = 28) {
  const [range, setRange] = useState(() => ({ from: shiftDay(todayKey(), -(defaultDays - 1)), to: todayKey() }));
  return [range, setRange] as const;
}

export function RangePicker({ value, onChange }: { value: { from: string; to: string }; onChange: (r: { from: string; to: string }) => void }) {
  const today = todayKey();
  return (
    <div className="no-print grid gap-3">
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => {
          const from = shiftDay(today, -(p.days - 1));
          return (
            <Chip key={p.days} selected={value.from === from && value.to === today} onClick={() => onChange({ from, to: today })}>
              {p.label}
            </Chip>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <label className="flex items-center gap-2">
          From
          <Input type="date" className="h-10 w-auto" value={value.from} max={value.to} onChange={(e) => e.target.value && onChange({ ...value, from: e.target.value })} />
        </label>
        <label className="flex items-center gap-2">
          to
          <Input type="date" className="h-10 w-auto" value={value.to} min={value.from} onChange={(e) => e.target.value && onChange({ ...value, to: e.target.value })} />
        </label>
      </div>
    </div>
  );
}
