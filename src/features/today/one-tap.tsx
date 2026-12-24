"use client";

import Link from "next/link";
import { useState } from "react";
import { Clock, Plus } from "lucide-react";
import { TRACKER_MAP, type Tracker } from "@/lib/trackers";
import { QUICK_DRINKS, drinkTotals, formatMl } from "@/lib/drinks";
import { shiftDay, todayKey } from "@/lib/format";
import { useEntries, useRecords } from "@/hooks/use-data";
import { useRepeatOptions } from "@/features/diary/use-repeat";
import { logRepeat } from "@/features/diary/entry-actions";
import { logUsual } from "@/features/usuals/log-usual";
import { usualChoices } from "@/features/usuals/usuals";
import { UsualsSheet } from "@/features/usuals/usuals-sheet";
import { useLongPress } from "@/hooks/use-long-press";
import { buzz } from "@/lib/gestures";
import { BottomSheet, sheetRow } from "@/components/ui/bottom-sheet";
import { cn } from "@/lib/utils";

const pill =
  "inline-flex min-h-11 max-w-64 shrink-0 items-center gap-1.5 rounded-full border bg-card px-3.5 text-sm font-medium transition outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-95 active:bg-accent sm:min-h-10";

const EARLIER = [
  { label: "15 minutes ago", mins: 15 },
  { label: "30 minutes ago", mins: 30 },
  { label: "1 hour ago", mins: 60 },
  { label: "2 hours ago", mins: 120 },
  { label: "4 hours ago", mins: 240 },
];

/** Tap to log it now. Hold for something you had earlier and forgot to log. */
function Pill({ label, strong, onLog, children }: { label: string; strong?: boolean; onLog: (minutesAgo: number) => void; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const hold = useLongPress(() => setOpen(true));
  const log = (mins: number) => {
    buzz();
    setOpen(false);
    onLog(mins);
  };
  return (
    <>
      <button type="button" onClick={() => log(0)} className={cn("touch-row", pill, strong && "border-primary/40 bg-secondary/60")} {...hold}>
        <Plus className="size-3.5 shrink-0" />
        {children}
      </button>
      <BottomSheet open={open} onOpenChange={setOpen} title={label} description="When was it?">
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

/** One line of buttons: it scrolls sideways on a phone, so each row stays one row. */
function Row({ title, detail, children }: { title: string; detail?: string; children: React.ReactNode }) {
  return (
    <div className="grid min-w-0 grid-cols-1 gap-1.5">
      <h3 className="text-sm font-medium">
        {title}
        {detail && <span className="font-normal text-muted-foreground"> · {detail}</span>}
      </h3>
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 py-0.5 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">{children}</div>
    </div>
  );
}

function Repeats({ tracker, options }: { tracker: Tracker; options: ReturnType<typeof useRepeatOptions> }) {
  return options.map((o) => (
    <Pill key={o.key} label={o.label} onLog={(mins) => void logRepeat(tracker, o, mins)}>
      <span className="truncate">{o.label}</span>
    </Pill>
  ));
}

function Usuals() {
  const today = todayKey();
  const usuals = useRecords("usual");
  const recent = useEntries({ from: shiftDay(today, -21), to: today, types: ["food", "drink", "medication"] });
  const [open, setOpen] = useState(false);
  if (!usuals || !recent || (!usuals.length && usualChoices(recent, 2).length < 2)) return null;
  return (
    <Row title="My usuals">
      {usuals.map((u) => (
        <Pill key={u.id} strong label={u.data.name} onLog={(mins) => void logUsual(u, mins)}>
          <span className="truncate">{u.data.name}</span>
        </Pill>
      ))}
      <button type="button" className={cn(pill, "text-muted-foreground")} onClick={() => setOpen(true)}>
        {usuals.length ? "Change…" : "Make one, like “Morning tablets”…"}
      </button>
      <UsualsSheet open={open} onOpenChange={setOpen} />
    </Row>
  );
}

function Medicines() {
  const tracker = TRACKER_MAP.medication;
  const options = useRepeatOptions(tracker, 6);
  if (!options.length) return null;
  return (
    <Row title="Medicines">
      <Repeats tracker={tracker} options={options} />
    </Row>
  );
}

function Drinks() {
  const tracker = TRACKER_MAP.drink;
  const today = todayKey();
  const totals = drinkTotals(useEntries({ from: today, to: today, types: ["drink", "bladder"] }) ?? []);
  // Other drinks this person has logged before, beyond the three standard buttons.
  // One button for each, at the size they have most often: the same drink in two sizes looks like a mistake here.
  const extras = useRepeatOptions(tracker, 50)
    .filter((o, i, all) => !QUICK_DRINKS.some((q) => q.type === o.values.type) && all.findIndex((x) => x.values.type === o.values.type) === i)
    .slice(0, 3);
  return (
    <Row title="Drinks" detail={totals.total ? `${formatMl(totals.total)} today${totals.water && totals.water !== totals.total ? `, ${formatMl(totals.water)} of it water` : ""}` : undefined}>
      {QUICK_DRINKS.map((q) => (
        <Pill key={q.type} label={`${q.label} (${q.size}, ${q.amount} ml)`} onLog={(mins) => void logRepeat(tracker, { label: `${q.label} (${q.size}, ${q.amount} ml)`, values: { type: q.type, amount: q.amount } }, mins)}>
          {q.label}
          <span className="font-normal text-muted-foreground">{q.size}</span>
        </Pill>
      ))}
      <Repeats tracker={tracker} options={extras} />
      <Link href="/log/drink/" className={cn(pill, "text-muted-foreground")}>
        Other…
      </Link>
      <Link href="/log/drink/#allDay=1" className={cn(pill, "text-muted-foreground")}>
        Whole-day total
      </Link>
    </Row>
  );
}

function Naps() {
  const tracker = TRACKER_MAP.nap;
  const today = todayKey();
  const naps = useEntries({ from: today, to: today, types: ["nap"] }) ?? [];
  const mins = naps.reduce((a, e) => a + (typeof e.values.minutes === "number" ? e.values.minutes : 0), 0);
  const options = useRepeatOptions(tracker, 3);
  if (!options.length) return null;
  return (
    <Row title="Naps" detail={mins ? `${mins} minutes today` : undefined}>
      <Repeats tracker={tracker} options={options} />
    </Row>
  );
}

/** Things to log with one tap. Only shows what someone uses. */
export function OneTap({ visible }: { visible: string[] }) {
  return (
    <section className="grid gap-4 empty:hidden" aria-label="One-tap logging">
      <Usuals />
      {visible.includes("medication") && <Medicines />}
      {visible.includes("drink") && <Drinks />}
      {visible.includes("nap") && <Naps />}
    </section>
  );
}
