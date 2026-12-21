"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { Entry } from "@/lib/db";
import { getTracker } from "@/lib/trackers";
import { dayLabel, summarise, timeLabel, todayKey, shiftDay } from "@/lib/format";
import { TrackerIcon } from "./tracker-ui";

export function EntryRow({ entry }: { entry: Entry }) {
  const tracker = getTracker(entry.type);
  if (!tracker) return null;
  return (
    <Link
      href={`/log/${entry.type}/?id=${entry.id}`}
      className="flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-accent"
    >
      <TrackerIcon tracker={tracker} className="size-9" />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <span className="font-medium">{tracker.short}</span>
          <span className="text-xs text-muted-foreground tabular-nums">{timeLabel(entry.at, entry.allDay)}</span>
        </div>
        <p className="truncate text-sm text-muted-foreground">{summarise(entry) || entry.note || "—"}</p>
      </div>
      <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
    </Link>
  );
}

function friendlyDay(day: string) {
  const today = todayKey();
  if (day === today) return "Today";
  if (day === shiftDay(today, -1)) return "Yesterday";
  return dayLabel(day);
}

export function EntriesByDay({ entries }: { entries: Entry[] }) {
  const groups = new Map<string, Entry[]>();
  for (const e of entries) groups.set(e.day, [...(groups.get(e.day) ?? []), e]);
  return (
    <div className="grid grid-cols-1 gap-6">
      {[...groups.entries()].map(([day, list]) => (
        <section key={day} className="min-w-0">
          <h2 className="sticky top-14 z-10 mb-1 bg-background/90 py-1 text-sm font-semibold text-muted-foreground backdrop-blur lg:top-0">
            {friendlyDay(day)} <span className="font-normal">· {list.length}</span>
          </h2>
          <div className="grid grid-cols-1 gap-0.5">
            {list.map((e) => (
              <EntryRow key={e.id} entry={e} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
