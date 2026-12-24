"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { removeRecord, restoreRecord, saveRecord } from "@/lib/records";
import { shiftDay, todayKey } from "@/lib/format";
import { getTracker } from "@/lib/trackers";
import { useEntries, useRecords } from "@/hooks/use-data";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CheckRow } from "@/components/check-row";
import { TrackerIcon } from "@/components/tracker-ui";
import { loggable, usualChoices } from "./usuals";

function NewUsual({ onDone }: { onDone: () => void }) {
  const today = todayKey();
  const entries = useEntries({ from: shiftDay(today, -21), to: today });
  const [name, setName] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  if (!entries) return null;
  const choices = usualChoices(entries);
  if (!choices.length) return <p className="text-sm text-muted-foreground">Log a meal, drink or medicine once. After that you can put it in a usual here.</p>;
  return (
    <form
      className="grid gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const items = choices.filter((c) => picked.includes(c.key)).map(({ type, values }) => ({ type, values }));
        if (!name.trim() || !items.length) return;
        await saveRecord("usual", { name: name.trim(), items });
        toast.success("Saved. It's now a button on Today.");
        onDone();
      }}
    >
      <div className="grid gap-1.5">
        <Label htmlFor="usual-name">What do you call it?</Label>
        <Input id="usual-name" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="e.g. Morning tablets" className="h-11 text-base" />
      </div>
      <fieldset className="grid gap-2">
        <legend className="mb-1.5 text-sm font-medium">What&apos;s in it? (from what you&apos;ve logged lately)</legend>
        {choices.map((c) => (
          <CheckRow key={c.key} on={picked.includes(c.key)} onChange={(on) => setPicked((p) => (on ? [...p, c.key] : p.filter((x) => x !== c.key)))} icon={<TrackerIcon tracker={getTracker(c.type)!} className="size-9" />} title={c.label} />
        ))}
      </fieldset>
      <Button type="submit" className="sticky bottom-0 h-12 text-base" disabled={!name.trim() || !picked.length}>
        Save
      </Button>
    </form>
  );
}

/** See, make and remove usuals. */
export function UsualsSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const usuals = useRecords("usual") ?? [];
  const [adding, setAdding] = useState(false);
  const showForm = adding || !usuals.length;
  return (
    <BottomSheet
      open={open}
      onOpenChange={(o) => {
        if (!o) setAdding(false);
        onOpenChange(o);
      }}
      title={showForm ? "Make a usual" : "Your usuals"}
      description="Things you often have together, logged with one tap."
    >
      {showForm ? (
        <NewUsual onDone={() => (setAdding(false), onOpenChange(false))} />
      ) : (
        <>
          <ul className="grid gap-2">
            {usuals.map((u) => (
              <li key={u.id} className="flex items-center gap-2 rounded-2xl border p-3">
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{u.data.name}</span>
                  <span className="block truncate text-sm text-muted-foreground">{loggable(u.data).map((i) => String(i.values.name ?? i.values.items ?? i.values.type ?? "")).filter(Boolean).join(", ")}</span>
                </span>
                <Button
                  variant="ghost"
                  className="size-11"
                  aria-label={`Remove ${u.data.name}`}
                  onClick={async () => {
                    await removeRecord(u.id);
                    toast.success(`${u.data.name} removed`, { action: { label: "Undo", onClick: () => void restoreRecord(u) } });
                  }}
                >
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ul>
          <Button variant="outline" className="h-12 text-base" onClick={() => setAdding(true)}>
            <Plus /> Make another
          </Button>
        </>
      )}
    </BottomSheet>
  );
}
