"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Clock, Plus } from "lucide-react";
import type { FieldValue } from "@/lib/db";
import { TRACKER_MAP, fieldOptionLabel, type Tracker } from "@/lib/trackers";
import { QUICK_DRINKS, drinkTotals, formatMl } from "@/lib/drinks";
import { todayKey } from "@/lib/format";
import { useEntries } from "@/hooks/use-data";
import { useRepeatOptions } from "@/features/diary/use-repeat";
import { logRepeat } from "@/features/diary/entry-actions";
import { useLongPress } from "@/hooks/use-long-press";
import { buzz } from "@/lib/gestures";
import { BottomSheet, sheetRow } from "@/components/ui/bottom-sheet";
import { TrackerIcon } from "@/components/tracker-ui";

const pill =
  "inline-flex min-h-10 max-w-full items-center gap-1.5 rounded-full border bg-card px-3.5 text-sm font-medium transition hover:bg-accent active:scale-95 active:bg-accent";

const EARLIER = [
  { label: "15 minutes ago", mins: 15 },
  { label: "30 minutes ago", mins: 30 },
  { label: "1 hour ago", mins: 60 },
  { label: "2 hours ago", mins: 120 },
  { label: "4 hours ago", mins: 240 },
];

/** Tap to log it now. Hold for something you had earlier and forgot to log. */
function QuickPill({ tracker, option, children }: { tracker: Tracker; option: { label: string; values: Record<string, FieldValue> }; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const hold = useLongPress(() => setOpen(true));
  const log = (mins: number) => {
    buzz();
    setOpen(false);
    void logRepeat(tracker, option, mins);
  };
  return (
    <>
      <button type="button" onClick={() => log(0)} className={`touch-row ${pill}`} {...hold}>
        <Plus className="size-3.5 shrink-0" />
        {children}
      </button>
      <BottomSheet open={open} onOpenChange={setOpen} title={option.label} description="When was it?">
        <div className="-mx-2 grid gap-0.5">
          <button type="button" className={sheetRow} onClick={() => log(0)}>
            <Plus className="text-primary" /> Now
          </button>
          {EARLIER.map((e) => (
            <button key={e.mins} type="button" className={sheetRow} onClick={() => log(e.mins)}>
              <Clock className="text-primary" /> {e.label}
            </button>
          ))}
        </div>
      </BottomSheet>
    </>
  );
}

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
          <QuickPill key={o.key} tracker={tracker} option={o}>
            <span className="truncate">{o.label}</span>
          </QuickPill>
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
  // One button for each, at the size they have most often: the same drink in two sizes looks like a mistake here.
  const extras = useRepeatOptions(tracker, 50)
    .filter((o, i, all) => !QUICK_DRINKS.some((q) => q.type === o.values.type) && all.findIndex((x) => x.values.type === o.values.type) === i)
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
          <QuickPill key={q.type} tracker={tracker} option={{ label: `${q.label} (${q.size}, ${q.amount} ml)`, values: { type: q.type, amount: q.amount } }}>
            {q.label}
            <span className="font-normal text-muted-foreground">{q.size}</span>
          </QuickPill>
        ))}
        {extras.map((o) => (
          <QuickPill key={o.key} tracker={tracker} option={o}>
            <span className="truncate">{o.label}</span>
          </QuickPill>
        ))}
        <Link href="/log/drink/" className={`${pill} text-muted-foreground`}>
          Other…
        </Link>
        <Link href="/log/drink/#allDay=1" className={`${pill} text-muted-foreground`}>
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
          <QuickPill key={o.key} tracker={tracker} option={o}>
            <span className="truncate">{o.label}</span>
          </QuickPill>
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
      {(showDrinks || showNaps || showMeds) && <p className="text-xs text-muted-foreground">Had it earlier? Press and hold a button to pick a time.</p>}
    </div>
  );
}
