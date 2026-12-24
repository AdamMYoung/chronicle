"use client";

import { useState } from "react";
import { toast } from "sonner";
import { saveEntry } from "@/lib/db";
import { shiftDay, todayKey } from "@/lib/format";
import { TRACKER_MAP } from "@/lib/trackers";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SingleSelect } from "@/components/fields";

const KIND = TRACKER_MAP.appointment.fields.find((f) => f.id === "kind")!;

function Form({ day, onDone }: { day?: string; onDone: () => void }) {
  const [kind, setKind] = useState<string | undefined>("gp");
  const [date, setDate] = useState(day && day > todayKey() ? day : shiftDay(todayKey(), 1));
  const [time, setTime] = useState("09:00");
  const [who, setWho] = useState("");
  return (
    <form
      className="grid gap-5"
      onSubmit={async (e) => {
        e.preventDefault();
        await saveEntry({ type: "appointment", at: new Date(`${date}T${time || "09:00"}`).toISOString(), values: { kind: kind ?? "other", ...(who.trim() ? { with: who.trim() } : {}) } });
        toast.success("Appointment added");
        onDone();
      }}
    >
      <fieldset>
        <legend className="mb-2 text-sm font-medium">What kind?</legend>
        <SingleSelect options={"options" in KIND ? KIND.options.filter((o) => o.value !== "urgent") : []} value={kind} onChange={setKind} />
      </fieldset>
      <div className="flex flex-wrap gap-4">
        <div className="grid gap-1.5">
          <Label htmlFor="appt-date">Date</Label>
          <Input id="appt-date" type="date" required value={date} min={todayKey()} onChange={(e) => setDate(e.target.value)} className="h-11 w-44 text-base" />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="appt-time">Time</Label>
          <Input id="appt-time" type="time" required value={time} onChange={(e) => setTime(e.target.value)} className="h-11 w-32 text-base" />
        </div>
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="appt-who">Who with? (optional)</Label>
        <Input id="appt-who" value={who} onChange={(e) => setWho(e.target.value)} placeholder="e.g. Dr Patel, gastroenterology" className="h-11 text-base" />
      </div>
      <Button type="submit" className="h-12 text-base">
        Save
      </Button>
    </form>
  );
}

/** Something coming up. Ones that have been are written up in the appointments diary. */
export function AddAppointment({ open, onOpenChange, day }: { open: boolean; onOpenChange: (open: boolean) => void; day?: string }) {
  return (
    <BottomSheet open={open} onOpenChange={onOpenChange} title="Add an appointment">
      {open && <Form day={day} onDone={() => onOpenChange(false)} />}
    </BottomSheet>
  );
}
