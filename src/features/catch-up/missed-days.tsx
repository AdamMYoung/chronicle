"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarClock } from "lucide-react";
import { toast } from "sonner";
import { deleteEntry, saveEntry } from "@/lib/db";
import { dayLabel, plural } from "@/lib/format";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { ScalePicker } from "@/components/fields";
import { PromptCard } from "@/components/prompt-card";

/** Go through missed days one at a time: one tap each, or skip. */
function CatchUp({ days, onDone }: { days: string[]; onDone: () => void }) {
  const [i, setI] = useState(0);
  const day = days[i];
  const next = () => (i + 1 < days.length ? setI(i + 1) : onDone());
  return (
    <div className="grid gap-5">
      <p className="text-sm text-muted-foreground">
        {i + 1} of {days.length}
      </p>
      <h3 className="-mt-4 text-xl font-semibold">{dayLabel(day)}</h3>
      <div className="grid gap-2">
        <p className="font-medium">How was that day overall?</p>
        <ScalePicker
          key={day}
          value={undefined}
          lowLabel="Terrible"
          highLabel="Great"
          onChange={async (overall) => {
            if (overall === undefined) return;
            const saved = await saveEntry({ type: "recap", at: new Date(`${day}T12:00`).toISOString(), values: { overall }, allDay: true });
            toast.success(`${dayLabel(day)}: ${overall}/10`, { action: { label: "Undo", onClick: () => void deleteEntry(saved.id) } });
            next();
          }}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" className="h-11 px-4 text-base" onClick={next}>
          I don&apos;t remember
        </Button>
        <Button variant="ghost" className="h-11 px-4 text-base" render={<Link href={`/log/#day=${day}`} />} nativeButton={false}>
          Add more detail
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">These are marked “added later”, so your report stays accurate.</p>
    </div>
  );
}

export function MissedDays({ days, onLater }: { days: string[]; onLater: () => void }) {
  const [going, setGoing] = useState<string[] | null>(null);
  const names = days.slice(0, 2).map((d) => new Date(`${d}T12:00`).toLocaleDateString("en-GB", { weekday: "long" }));
  return (
    <>
      <PromptCard
        icon={CalendarClock}
        title={days.length <= 2 ? `Nothing logged for ${names.reverse().join(" or ")}` : `Nothing logged for ${plural(days.length, "day")} this week`}
        text="That's fine. If you remember how it was, it takes one tap a day."
        action={{ label: "Fill in", onClick: () => setGoing([...days].reverse()) }}
        onLater={onLater}
      />
      <BottomSheet open={!!going} onOpenChange={(o) => !o && setGoing(null)} title="Catch up">
        {going && (
          <CatchUp
            days={going}
            onDone={() => {
              setGoing(null);
              onLater();
            }}
          />
        )}
      </BottomSheet>
    </>
  );
}
