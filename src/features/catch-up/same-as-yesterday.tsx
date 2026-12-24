"use client";

import { useState } from "react";
import { Copy } from "lucide-react";
import { toast } from "sonner";
import { deleteEntry, saveEntry, type Entry } from "@/lib/db";
import { plural, shiftDay, summarise, timeLabel } from "@/lib/format";
import { getTracker } from "@/lib/trackers";
import { useEntries } from "@/hooks/use-data";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { CheckRow } from "@/components/check-row";
import { TrackerIcon } from "@/components/tracker-ui";
import { sameAgain, type Copy as DayCopy } from "./days";

function Choose({ copies, onDone }: { copies: DayCopy[]; onDone: () => void }) {
  const [on, setOn] = useState(() => new Set(copies.filter((c) => c.on).map((c) => c.entry.id)));
  const save = async () => {
    const saved = await Promise.all(copies.filter((c) => on.has(c.entry.id)).map(({ entry, at }) => saveEntry({ type: entry.type, at, values: { ...entry.values }, allDay: entry.allDay })));
    toast.success(`${plural(saved.length, "entry", "entries")} added to today`, { action: { label: "Undo", onClick: () => void Promise.all(saved.map((e) => deleteEntry(e.id))) } });
    onDone();
  };
  return (
    <>
      <div className="grid gap-2">
        {copies.map(({ entry }) => (
          <CheckRow
            key={entry.id}
            on={on.has(entry.id)}
            onChange={(yes) =>
              setOn((prev) => {
                const next = new Set(prev);
                if (yes) next.add(entry.id);
                else next.delete(entry.id);
                return next;
              })
            }
            icon={<TrackerIcon tracker={getTracker(entry.type)!} className="size-9" />}
            title={
              <>
                {getTracker(entry.type)!.short} <span className="text-xs font-normal text-muted-foreground">{timeLabel(entry.at, entry.allDay)}</span>
              </>
            }
            text={summarise(entry)}
          />
        ))}
      </div>
      <Button className="sticky bottom-0 h-12 text-base" disabled={!on.size} onClick={save}>
        {on.size ? `Add ${plural(on.size, "entry", "entries")} to today` : "Nothing ticked"}
      </Button>
    </>
  );
}

/** Log yesterday again, minus whatever was different. Hidden when there was nothing yesterday. */
export function SameAsYesterday({ today, logged }: { today: string; logged: Entry[] }) {
  const yesterday = shiftDay(today, -1);
  const entries = useEntries({ from: yesterday, to: yesterday });
  const [open, setOpen] = useState(false);
  // Worked out when opened, so ticks don't change underneath someone.
  const [copies, setCopies] = useState<DayCopy[]>([]);
  if (!entries || !sameAgain(entries, logged, new Date()).length) return null;
  return (
    <>
      <Button
        variant="ghost"
        className="-mr-3 h-11 text-primary"
        onClick={() => {
          setCopies(sameAgain(entries, logged, new Date()));
          setOpen(true);
        }}
      >
        <Copy /> Same as yesterday
      </Button>
      <BottomSheet open={open} onOpenChange={setOpen} title="Same as yesterday?" description="Untick anything that was different. You can still change an entry afterwards.">
        <Choose copies={copies} onDone={() => setOpen(false)} />
      </BottomSheet>
    </>
  );
}
