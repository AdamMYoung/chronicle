"use client";

import Link from "next/link";
import { ArrowRight, Mic } from "lucide-react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { TrackerIcon, useVisibleTrackers } from "@/components/tracker-ui";
import { dayLabel, todayKey } from "@/lib/format";

/** Every diary, one tap away. With `day`, the entry starts on that day. */
export function LogSheet({ open, onOpenChange, day }: { open: boolean; onOpenChange: (open: boolean) => void; day?: string }) {
  const { trackers } = useVisibleTrackers();
  const other = day && day !== todayKey() ? day : undefined;
  const close = () => onOpenChange(false);
  return (
    <BottomSheet open={open} onOpenChange={onOpenChange} title={other ? `Log for ${dayLabel(other)}` : "What do you want to log?"}>
      {!other && (
        <Link href="/voice/" onClick={close} className="flex min-h-14 items-center gap-3 rounded-2xl bg-primary px-4 text-base font-medium text-primary-foreground active:opacity-90">
          <Mic className="size-5" />
          <span className="flex-1">Say or type it</span>
          <ArrowRight className="size-4" />
        </Link>
      )}
      <div className="grid grid-cols-3 gap-2">
        {trackers.map((t) => (
          <Link
            key={t.id}
            href={`/log/${t.id}/${other ? `#day=${other}` : ""}`}
            onClick={close}
            className="flex min-h-22 flex-col items-center justify-center gap-1.5 rounded-2xl border bg-card p-2 text-center text-sm leading-tight font-medium transition-colors hover:bg-accent active:bg-accent"
          >
            <TrackerIcon tracker={t} />
            {t.short}
          </Link>
        ))}
      </div>
    </BottomSheet>
  );
}
