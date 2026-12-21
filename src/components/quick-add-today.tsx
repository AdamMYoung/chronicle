"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Plus } from "lucide-react";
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
        <Link href="/log/drink/?allDay=1" className={`${pill} text-muted-foreground`}>
          Whole-day total
        </Link>
      </div>
    </div>
  );
}

function Naps() {
  const tracker = TRACKER_MAP.nap;
  const today = todayKey();
  const entries = useEntries({ from: today, to: today, types: ["nap"] }) ?? [];
  const mins = entries.reduce((a, e) => a + (typeof e.values.minutes === "number" ? e.values.minutes : 0), 0);
  const options = useRepeatOptions(tracker, 3);
  return (
    <div className="grid gap-2">
      <div>
        <RowTitle tracker={tracker}>Naps today</RowTitle>
        <p className="mt-1 text-sm text-muted-foreground">
          {entries.length ? `${entries.length} ${entries.length === 1 ? "nap" : "naps"}, ${mins} minutes in total` : "No naps logged today"}
        </p>
      </div>
      <div className="flex min-w-0 flex-wrap gap-2">
        {options.map((o) => (
          <button key={o.key} type="button" onClick={() => logRepeat(tracker, o)} className={pill}>
            <Plus className="size-3.5 shrink-0" />
            <span className="truncate">{o.label}</span>
          </button>
        ))}
        <Link href="/log/nap/" className={`${pill} text-muted-foreground`}>
          Log a nap…
        </Link>
      </div>
    </div>
  );
}

/** From 5pm, once per day: a nudge to rate the day. */
function RecapPrompt() {
  const tracker = TRACKER_MAP.recap;
  const today = todayKey();
  const done = useEntries({ from: today, to: today, types: ["recap"] });
  // The hour is only known in the browser, so it's read after hydration.
  const [evening, setEvening] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the clock only exists on the client
    setEvening(new Date().getHours() >= 17);
  }, []);
  if (!evening || done === undefined || done.length > 0) return null;
  return (
    <Link href="/log/recap/" className="group flex items-center gap-3 rounded-2xl border-2 border-primary/40 bg-secondary/40 p-4 hover:bg-secondary">
      <TrackerIcon tracker={tracker} />
      <span className="flex-1">
        <span className="block font-medium">How was today?</span>
        <span className="block text-sm text-muted-foreground">Rate your day in a few taps. It only takes a moment.</span>
      </span>
      <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}

/** One-tap logging on Today: the evening recap, drinks, naps and medicines you've logged before. */
export function QuickAddToday({ visible }: { visible: string[] }) {
  const showMeds = visible.includes("medication");
  const showDrinks = visible.includes("drink");
  const showNaps = visible.includes("nap");
  const showRecap = visible.includes("recap");
  if (!showMeds && !showDrinks && !showNaps && !showRecap) return null;
  return (
    <div className="grid gap-4">
      {showRecap && <RecapPrompt />}
      {showDrinks && <Drinks />}
      {showNaps && <Naps />}
      {showMeds && <Medicines />}
    </div>
  );
}
