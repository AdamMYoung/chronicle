"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Ellipsis, Pencil, RotateCw, Trash2 } from "lucide-react";
import { againFor, removeEntry } from "./entry-actions";
import { cn } from "@/lib/utils";
import { BottomSheet, sheetRow } from "@/components/ui/bottom-sheet";
import { SwipeRow } from "./swipe-row";
import type { Entry } from "@/lib/db";
import { getTracker } from "@/lib/trackers";
import { addedLater, dayLabel, summarise, timeLabel, todayKey, shiftDay } from "@/lib/format";
import { TrackerIcon } from "@/components/tracker-ui";

/** Everything that can be done to an entry, for a hold or the "more" button. */
function EntryMenu({ entry, open, onOpenChange }: { entry: Entry; open: boolean; onOpenChange: (open: boolean) => void }) {
  const router = useRouter();
  const tracker = getTracker(entry.type)!;
  const again = againFor(entry);
  const then = (fn: () => void) => () => {
    onOpenChange(false);
    fn();
  };
  return (
    <BottomSheet open={open} onOpenChange={onOpenChange} title={tracker.name} description={`${dayLabel(entry.day)}, ${timeLabel(entry.at, entry.allDay).toLowerCase()}`}>
      <p className="rounded-2xl bg-muted p-3 text-sm">
        {summarise(entry) || "No details"}
        {entry.note && <span className="mt-1 block text-muted-foreground">{entry.note}</span>}
      </p>
      <div className="-mx-2 grid gap-0.5">
        <button type="button" className={sheetRow} onClick={then(() => router.push(`/log/${entry.type}/#id=${entry.id}`))}>
          <Pencil className="text-primary" /> Edit
        </button>
        {again && (
          <button type="button" className={sheetRow} onClick={then(() => again.run(router.push))}>
            <RotateCw className="text-primary" /> {again.label}
          </button>
        )}
        {/* Once the sheet has gone: deleting takes this row, and the sheet with it. */}
        <button type="button" className={cn(sheetRow, "text-destructive")} onClick={then(() => setTimeout(() => void removeEntry(entry), 250))}>
          <Trash2 /> Delete
        </button>
      </div>
    </BottomSheet>
  );
}

/** Tap to edit, swipe left to delete, swipe right to log again, hold (or the dots) for all of them. */
export function EntryRow({ entry, showDay }: { entry: Entry; showDay?: boolean }) {
  const router = useRouter();
  const [menu, setMenu] = useState(false);
  const tracker = getTracker(entry.type);
  if (!tracker) return null;
  const again = againFor(entry);
  return (
    <>
      <SwipeRow
        left={{ label: "Delete", icon: Trash2, danger: true, leaves: true, run: () => void removeEntry(entry) }}
        right={again ? { label: again.now ? "Log again" : "Another", icon: RotateCw, run: () => again.run(router.push) } : undefined}
        onHold={() => setMenu(true)}
      >
        <div className="flex items-center rounded-xl transition-colors hover:bg-accent has-[a:active]:bg-accent">
          <Link href={`/log/${entry.type}/#id=${entry.id}`} draggable={false} className="flex min-w-0 flex-1 items-center gap-3 rounded-xl py-2.5 pl-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset">
            <TrackerIcon tracker={tracker} className="size-9" />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline gap-2">
                <span className="font-medium">{tracker.short}</span>
                <span className="truncate text-xs text-muted-foreground tabular-nums">
                  {showDay ? dayLabel(entry.day) : timeLabel(entry.at, entry.allDay)}
                  {addedLater(entry) && " · added later"}
                </span>
              </div>
              <p className="truncate text-sm text-muted-foreground">{summarise(entry) || entry.note || "—"}</p>
            </div>
          </Link>
          <button type="button" aria-label={`More for ${tracker.short}, ${timeLabel(entry.at, entry.allDay)}`} onClick={() => setMenu(true)} className="grid size-11 shrink-0 place-items-center rounded-xl text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset">
            <Ellipsis className="size-5" />
          </button>
        </div>
      </SwipeRow>
      <EntryMenu entry={entry} open={menu} onOpenChange={setMenu} />
    </>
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
