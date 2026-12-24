"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, LayoutGrid, Mic } from "lucide-react";
import { useEntries, useRecords } from "@/hooks/use-data";
import { useNow } from "@/hooks/use-now";
import { useSnooze } from "@/hooks/use-snooze";
import { shiftDay, todayKey } from "@/lib/format";
import { getTracker } from "@/lib/trackers";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TrackerTile, useVisibleTrackers } from "@/components/tracker-ui";
import { agendaOf } from "@/features/appointments/next";
import { missedDays } from "@/features/catch-up/days";
import { SameAsYesterday } from "@/features/catch-up/same-as-yesterday";
import { EntryRow } from "@/features/diary/entry-list";
import { LogSheet } from "@/features/diary/log-sheet";
import { ActivePlans } from "@/features/plans/plan-card";
import { useBackupDue } from "@/features/safety/use-backup-due";
import { TimerBar } from "@/features/timer/timer-bar";
import { choosePrompts, rankByUse } from "./choose";
import { OneTap } from "./one-tap";
import { Prompts } from "./prompts";
import { ReorderGrid } from "./reorder-grid";
import { WeekStrip } from "./week-strip";

/** Enough for most days. The rest are behind "All diaries". */
const TILES = 6;

export function TodayView() {
  const now = useNow();
  const today = todayKey();
  const hour = now?.getHours() ?? 0;
  const { trackers, reorder, ownOrder, loaded } = useVisibleTrackers();
  const recent = useEntries({ from: shiftDay(today, -28), to: today });
  const appointments = useEntries({ types: ["appointment"] });
  const plans = useRecords("plan");
  const { snoozed } = useSnooze();
  const backupDue = useBackupDue(now?.getTime() ?? 0);
  const [all, setAll] = useState(false);

  // Everything waits for everything, so the page appears once instead of jumping about.
  if (!now || !loaded || !recent || !appointments || !plans) return null;

  const logged = recent.filter((e) => e.day === today);
  const ranked = ownOrder ? trackers : rankByUse(trackers, recent, today, hour);
  const ids = ranked.map((t) => t.id as string);
  const prompts = choosePrompts({
    hour,
    today,
    now: now.getTime(),
    visible: ids,
    loggedToday: logged.map((e) => e.type),
    agenda: agendaOf(appointments, now, today),
    missed: missedDays(recent, today),
    backupDue,
    snoozed,
  });

  return (
    <div className="grid grid-cols-1 gap-7">
      <div className="grid grid-cols-1 gap-3 empty:hidden">
        <TimerBar />
        <Prompts prompts={prompts} />
        <ActivePlans plans={plans} today={today} />
      </div>

      <section className="grid grid-cols-1 gap-3">
        <div className="flex min-h-11 items-center justify-between gap-2">
          <h2 className="font-semibold">Log something</h2>
          <SameAsYesterday today={today} logged={logged} />
        </div>
        <Link href="/voice/" className="group flex min-h-14 items-center gap-3 rounded-2xl border bg-card px-4 hover:bg-accent">
          <Mic className="size-5 shrink-0 text-primary" />
          <span className="flex-1">
            <span className="font-medium">Say or type it</span> <span className="text-sm text-muted-foreground max-sm:hidden">“Slept 6 hours, headache since lunch”</span>
          </span>
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
        <ReorderGrid
          ids={ids.slice(0, TILES)}
          onReorder={(top) => void reorder([...top, ...ids.slice(TILES)])}
          className="grid grid-cols-3 gap-2"
          render={(id) => <TrackerTile tracker={getTracker(id)!} compact />}
        />
        {ids.length > TILES && (
          <Button variant="ghost" className="h-11 text-primary" onClick={() => setAll(true)}>
            <LayoutGrid /> All {ids.length} diaries
          </Button>
        )}
        <LogSheet open={all} onOpenChange={setAll} />
      </section>

      <OneTap visible={ids} />

      <div className="grid grid-cols-1 gap-7 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section>
          <h2 className="mb-2 font-semibold">Logged today</h2>
          {logged.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing yet. One quick entry is enough.</p>
          ) : (
            <Card className="p-2 [--row-bg:var(--card)]">
              <div className="grid grid-cols-1 gap-0.5">
                {logged.map((e) => (
                  <EntryRow key={e.id} entry={e} />
                ))}
              </div>
            </Card>
          )}
        </section>
        <section>
          <h2 className="mb-2 font-semibold">Last 7 days</h2>
          <WeekStrip today={today} />
        </section>
      </div>
    </div>
  );
}
