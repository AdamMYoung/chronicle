"use client";

import { ChevronDown, ChevronUp } from "lucide-react";
import { useSetting } from "@/hooks/use-data";
import { moveTo } from "@/lib/gestures";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { TrackerIcon, useVisibleTrackers } from "@/components/tracker-ui";

/** Which diaries show, and in what order. */
export function Diaries() {
  const [hidden, setHidden] = useSetting("hiddenTrackers");
  const { all, reorder } = useVisibleTrackers();
  const move = (id: string, by: number) => {
    const ids = all.map((t) => t.id as string);
    void reorder(moveTo(ids, id, ids.indexOf(id) + by));
  };
  return (
    <div className="grid gap-1">
      <p className="text-sm text-muted-foreground">Hidden diaries keep their entries and can be switched back on any time. Use the arrows to change the order.</p>
      {all.map((t, i) => {
        const on = !hidden.includes(t.id);
        return (
          <div key={t.id} className="flex items-center gap-1">
          <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-xl px-2 py-2 hover:bg-accent">
            <TrackerIcon tracker={t} className="size-9" />
            <span className="flex-1">
              <span className="block font-medium">{t.name}</span>
              <span className="block text-sm text-muted-foreground max-sm:hidden">{t.description}</span>
            </span>
            <Switch checked={on} onCheckedChange={(v) => setHidden(v ? hidden.filter((x) => x !== t.id) : [...hidden, t.id])} aria-label={`Show ${t.name}`} />
          </label>
          <div className="grid shrink-0">
            <Button variant="ghost" size="icon-sm" className="h-8 w-10" disabled={i === 0} aria-label={`Move ${t.name} up`} onClick={() => move(t.id, -1)}>
              <ChevronUp />
            </Button>
            <Button variant="ghost" size="icon-sm" className="h-8 w-10" disabled={i === all.length - 1} aria-label={`Move ${t.name} down`} onClick={() => move(t.id, 1)}>
              <ChevronDown />
            </Button>
          </div>
          </div>
        );
      })}
    </div>
  );
}
