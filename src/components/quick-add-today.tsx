"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { TRACKER_MAP, fieldOptionLabel, type Tracker } from "@/lib/trackers";
import { QUICK_DRINKS, drinkTotals, formatMl } from "@/lib/drinks";
import { todayKey } from "@/lib/format";
import { useEntries } from "@/hooks/use-data";
import { useRepeatOptions } from "@/hooks/use-repeat";
import { logRepeat } from "./quick-repeat";
import { TrackerIcon } from "./tracker-ui";

const pill =
  "inline-flex min-h-10 max-w-full items-center gap-1.5 rounded-full border bg-card px-3.5 text-sm font-medium transition-colors hover:bg-accent";

function RowTitle({ tracker, children }: { tracker: Tracker; children: React.ReactNode }) {
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium">
      <TrackerIcon tracker={tracker} className="size-7 rounded-lg [&_svg]:size-4" />
      {children}
    </p>
  );
}

function Medicines() {
  const tracker = TRACKER_MAP.medication;
  const options = useRepeatOptions(tracker, 6);
  if (!options.length) return null;
  return (
    <div className="grid gap-2">
      <RowTitle tracker={tracker}>Took a medicine?</RowTitle>
      <div className="flex min-w-0 flex-wrap gap-2">
        {options.map((o) => (
          <button key={o.key} type="button" onClick={() => logRepeat(tracker, o)} className={pill}>
            <Plus className="size-3.5 shrink-0" />
            <span className="truncate">{o.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function Drinks() {
  const tracker = TRACKER_MAP.drink;
  const typeField = tracker.fields[0];
  const today = todayKey();
  const entries = useEntries({ from: today, to: today, types: ["drink", "bladder"] }) ?? [];
  const totals = drinkTotals(entries);
  // Other drinks this person has logged before, beyond the three standard buttons.
  const extras = useRepeatOptions(tracker, 12)
    .filter((o) => !QUICK_DRINKS.some((q) => q.type === o.values.type))
    .slice(0, 3);

  const parts: string[] = [];
  if (totals.water) parts.push(`Water ${formatMl(totals.water)}`);
  for (const [type, n] of Object.entries(totals.counts)) {
    if (type === "water") continue;
    parts.push(`${fieldOptionLabel(typeField, type)} ×${n}`);
  }

  return (
    <div className="grid gap-2">
      <div>
        <RowTitle tracker={tracker}>Drinks today</RowTitle>
        <p className="mt-1 text-sm text-muted-foreground">
          {totals.total ? `${formatMl(totals.total)} in total · ${parts.join(" · ")}` : "Nothing logged yet today"}
        </p>
      </div>
      <div className="flex min-w-0 flex-wrap gap-2">
        {QUICK_DRINKS.map((q) => (
          <button
            key={q.type}
            type="button"
            onClick={() =>
              logRepeat(tracker, {
                key: q.type,
                label: `${q.label} (${q.size}, ${q.amount} ml)`,
                values: { type: q.type, amount: q.amount },
                count: 0,
                lastAt: "",
              })
            }
            className={pill}
          >
            <Plus className="size-3.5 shrink-0" />
            {q.label}
            <span className="font-normal text-muted-foreground">{q.size}</span>
          </button>
        ))}
        {extras.map((o) => (
          <button key={o.key} type="button" onClick={() => logRepeat(tracker, o)} className={pill}>
            <Plus className="size-3.5 shrink-0" />
            <span className="truncate">{o.label}</span>
          </button>
        ))}
        <Link href="/log/drink/" className={`${pill} text-muted-foreground`}>
          Other…
        </Link>
      </div>
    </div>
  );
}

/** One-tap logging on Today: medicines you've logged before, and drinks. */
export function QuickAddToday({ visible }: { visible: string[] }) {
  const showMeds = visible.includes("medication");
  const showDrinks = visible.includes("drink");
  if (!showMeds && !showDrinks) return null;
  return (
    <div className="grid gap-4">
      {showDrinks && <Drinks />}
      {showMeds && <Medicines />}
    </div>
  );
}
