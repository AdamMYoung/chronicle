"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";
import { TRACKERS, type Tracker } from "@/lib/trackers";
import { inOrder, mergeOrder } from "@/lib/gestures";
import { useSetting } from "@/hooks/use-data";

/** Static class maps so Tailwind can see every colour class at build time. */
export const DOT: Record<string, string> = {
  "chart-1": "bg-chart-1",
  "chart-2": "bg-chart-2",
  "chart-3": "bg-chart-3",
  "chart-4": "bg-chart-4",
  "chart-5": "bg-chart-5",
};
export const SOFT: Record<string, string> = {
  "chart-1": "bg-chart-1/15 text-chart-1",
  "chart-2": "bg-chart-2/20 text-amber-700 dark:text-chart-2",
  "chart-3": "bg-chart-3/15 text-chart-3",
  "chart-4": "bg-chart-4/15 text-chart-4",
  "chart-5": "bg-chart-5/15 text-chart-5",
};

export function TrackerIcon({ tracker, className }: { tracker: Tracker; className?: string }) {
  const Icon = tracker.icon;
  return (
    <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", SOFT[tracker.color], className)}>
      <Icon className="size-5" />
    </span>
  );
}

export function useVisibleTrackers() {
  const [hidden, , loaded] = useSetting("hiddenTrackers");
  const [order, setOrder] = useSetting("trackerOrder");
  const [starter] = useSetting("starterOrder");
  const all = inOrder(TRACKERS, order.length ? order : starter);
  return {
    /** Every diary in this person's order, hidden ones included. */
    all,
    trackers: all.filter((t) => !hidden.includes(t.id)),
    /** Save a new order for some or all of them. */
    reorder: (ids: string[]) => setOrder(mergeOrder(all.map((t) => t.id), ids)),
    /** Someone has put them in an order themselves, so nothing should move them. */
    ownOrder: order.length > 0,
    loaded,
  };
}

export function TrackerTile({ tracker, compact }: { tracker: Tracker; compact?: boolean }) {
  return (
    <Link
      href={`/log/${tracker.id}/`}
      draggable={false}
      className={cn(
        "group flex items-center gap-3 rounded-2xl border bg-card p-3 transition-all outline-none active:scale-[0.97] active:bg-accent [@media(hover:hover)]:hover:-translate-y-0.5 [@media(hover:hover)]:hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50",
        compact ? "min-h-20 flex-col justify-center gap-1.5 p-2 text-center sm:min-h-16 sm:flex-row sm:justify-start sm:gap-3 sm:p-3 sm:text-left" : "min-h-20 p-4",
      )}
    >
      <TrackerIcon tracker={tracker} />
      <span className="min-w-0">
        <span className={cn("block leading-tight font-medium", compact && "text-sm sm:text-base")}>{compact ? tracker.short : tracker.name}</span>
        {!compact && <span className="mt-0.5 line-clamp-2 block text-sm text-muted-foreground">{tracker.description}</span>}
      </span>
    </Link>
  );
}

export function PageHeader({ title, description, children }: { title: string; description?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-muted-foreground">{description}</p>}
      </div>
      {children}
    </div>
  );
}
