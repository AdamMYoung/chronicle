"use client";

import Link from "next/link";
import { Square, Timer, X } from "lucide-react";
import { toast } from "sonner";
import { setSetting } from "@/lib/db";
import { getTracker, type Tracker } from "@/lib/trackers";
import { Button } from "@/components/ui/button";
import { useNow } from "@/hooks/use-now";
import { elapsed } from "./duration";
import { useTimers } from "./use-timers";

/** Every timer that's running, each with one obvious way to stop it. */
export function TimerBar() {
  const { timers, clear } = useTimers();
  const now = useNow();
  if (!now || !timers.length) return null;
  return (
    <div className="grid grid-cols-1 gap-2">
      {timers.map((t) => {
        const tracker = getTracker(t.type);
        if (!tracker) return null;
        return (
          <section key={t.type} aria-label={`${tracker.short} timer`} className="flex items-center gap-2 rounded-2xl border-2 border-primary/50 bg-card p-3 pl-4">
            <Timer className="size-5 shrink-0 text-primary max-[360px]:hidden" />
            <p className="min-w-0 flex-1">
              <span className="block text-sm text-muted-foreground">{tracker.short}</span>
              <span className="block text-lg leading-tight font-semibold tabular-nums">{elapsed(now.getTime() - t.startedAt)}</span>
            </p>
            <Button className="h-11 px-4 text-base" render={<Link href={`/log/${t.type}/#timer=1`} />} nativeButton={false}>
              <Square /> It&apos;s over
            </Button>
            <Button
              variant="ghost"
              className="size-11"
              aria-label={`Cancel the ${tracker.short.toLowerCase()} timer`}
              onClick={async () => {
                await clear(t.type);
                toast.success("Timer cancelled", { action: { label: "Undo", onClick: () => void setSetting("runningTimers", timers) } });
              }}
            >
              <X />
            </Button>
          </section>
        );
      })}
    </div>
  );
}

/** Offered on forms that ask how long something lasted. */
export function StartTimer({ tracker, onStarted }: { tracker: Tracker; onStarted: () => void }) {
  const { timerFor, start } = useTimers();
  const running = timerFor(tracker.id);
  const now = useNow();
  if (!tracker.timer || !now) return null;
  if (running) return <TimerBar />;
  return (
    <button
      type="button"
      onClick={async () => {
        await start(tracker.id);
        toast.success("Timer started. Tap “It's over” on Today when it ends.");
        onStarted();
      }}
      className="flex min-h-12 items-center gap-3 rounded-2xl border border-dashed px-4 text-left hover:bg-accent"
    >
      <Timer className="size-5 shrink-0 text-primary" />
      <span>
        <span className="font-medium">Just starting?</span> <span className="text-muted-foreground">Start a timer and fill this in when it ends.</span>
      </span>
    </button>
  );
}
