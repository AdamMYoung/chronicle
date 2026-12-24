"use client";

import { useState } from "react";
import { CalendarPlus } from "lucide-react";
import { toast } from "sonner";
import { newId } from "@/lib/db";
import { downloadFile } from "@/lib/download";
import { Chip } from "@/components/fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { REMINDER_DAYS, reminderFile } from "./ics";

/** Make a repeating reminder for someone's own calendar. */
export function ReminderForm() {
  const [time, setTime] = useState("20:00");
  const [title, setTitle] = useState("Check in");
  const [days, setDays] = useState<string[]>([]);
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap gap-4">
        <div className="grid gap-1.5">
          <Label htmlFor="reminder-time">Time</Label>
          <Input id="reminder-time" type="time" value={time} onChange={(e) => e.target.value && setTime(e.target.value)} className="h-11 w-32 text-base" />
        </div>
        <div className="grid min-w-44 flex-1 gap-1.5">
          <Label htmlFor="reminder-title">What it says</Label>
          <Input id="reminder-title" value={title} maxLength={60} onChange={(e) => setTitle(e.target.value)} className="h-11 text-base" />
        </div>
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Which days">
        <Chip selected={!days.length} onClick={() => setDays([])}>
          Every day
        </Chip>
        {REMINDER_DAYS.map((d) => (
          <Chip key={d.id} selected={days.includes(d.id)} onClick={() => setDays((x) => (x.includes(d.id) ? x.filter((y) => y !== d.id) : [...x, d.id]))}>
            {d.label}
          </Chip>
        ))}
      </div>
      <Button
        type="button"
        variant="outline"
        className="h-11 justify-self-start px-4 text-base"
        onClick={() => {
          const text = reminderFile({ title: title.trim() || "Check in", time, days, now: new Date(), uid: newId() });
          downloadFile(new File([text], "reminder.ics", { type: "text/calendar" }));
          toast.success("Open the file to add it to your calendar.");
        }}
      >
        <CalendarPlus /> Add to my calendar
      </Button>
      <p className="text-sm text-muted-foreground">Your own calendar reminds you, so nothing is sent anywhere. The wording doesn&apos;t mention health or Chronicle. To stop it, delete it from your calendar.</p>
    </div>
  );
}
