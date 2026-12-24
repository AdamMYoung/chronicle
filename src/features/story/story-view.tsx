"use client";

import { useMemo, useState } from "react";
import { CalendarHeart, ClipboardCheck, FlaskConical, Milestone, Pencil, Pill, Plus, Printer, Thermometer, Trash2, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { todayKey } from "@/lib/format";
import { removeRecord, restoreRecord, saveRecord, type StoredRecord } from "@/lib/records";
import { useEntries, useRecords } from "@/hooks/use-data";
import { Chip } from "@/components/fields";
import { PageHeader } from "@/components/tracker-ui";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { buildStory, whenLabel, type EventKind } from "./timeline";

const ICONS: Record<EventKind, LucideIcon> = { milestone: Milestone, symptom: Thermometer, appointment: CalendarHeart, result: FlaskConical, medicine: Pill, plan: ClipboardCheck };
const FILTERS: { id: string; label: string; kinds: EventKind[] }[] = [
  { id: "all", label: "Everything", kinds: [] },
  { id: "mine", label: "Added by me", kinds: ["milestone"] },
  { id: "care", label: "Appointments and results", kinds: ["appointment", "result"] },
  { id: "medicine", label: "Medicines", kinds: ["medicine"] },
];
const IDEAS = ["First symptoms", "First saw a GP", "Diagnosed with", "Operation", "Had to stop work", "Referred to a specialist"];

function MilestoneForm({ record, onDone }: { record?: StoredRecord<"milestone">; onDone: () => void }) {
  const [year = "", month = "", day = ""] = record?.data.when.split("-") ?? [];
  const thisYear = todayKey().slice(0, 4);
  const [y, setY] = useState(year || thisYear);
  const [m, setM] = useState(month);
  const [d, setD] = useState(day ? String(Number(day)) : "");
  const [title, setTitle] = useState(record?.data.title ?? "");
  const [detail, setDetail] = useState(record?.data.detail ?? "");
  const yearOk = /^(19|20)\d\d$/.test(y);
  const lastDay = m && yearOk ? new Date(Number(y), Number(m), 0).getDate() : 31;
  const dayOk = !d || (Number(d) >= 1 && Number(d) <= lastDay);
  return (
    <form
      className="grid gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!title.trim() || !yearOk || !dayOk) return;
        const when = [y, m, m && d ? d.padStart(2, "0") : ""].filter(Boolean).join("-");
        await saveRecord("milestone", { when, title: title.trim(), ...(detail.trim() ? { detail: detail.trim() } : {}) }, record?.id);
        toast.success(record ? "Updated" : "Added to your story");
        onDone();
      }}
    >
      <div className="grid gap-1.5">
        <Label htmlFor="ms-title">What happened?</Label>
        <Input id="ms-title" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} className="h-11 text-base" placeholder="e.g. First symptoms" />
        {!title && (
          <div className="mt-1 flex flex-wrap gap-2">
            {IDEAS.map((i) => (
              <Chip key={i} selected={false} onClick={() => setTitle(i)}>
                {i}
              </Chip>
            ))}
          </div>
        )}
      </div>
      <fieldset className="grid gap-1.5">
        <legend className="mb-1.5 text-sm font-medium">When? Only the year is needed.</legend>
        <div className="flex gap-2">
          <Input aria-label="Year" inputMode="numeric" value={y} maxLength={4} onChange={(e) => setY(e.target.value.trim())} className="h-11 w-20 text-base" />
          <select aria-label="Month" value={m} onChange={(e) => (setM(e.target.value), e.target.value || setD(""))} className="h-11 flex-1 rounded-lg border border-input bg-background px-3 text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
            <option value="">Month (if known)</option>
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i} value={String(i + 1).padStart(2, "0")}>
                {new Date(2024, i, 15).toLocaleDateString("en-GB", { month: "long" })}
              </option>
            ))}
          </select>
          {m && <Input aria-label="Day, if known" inputMode="numeric" value={d} maxLength={2} placeholder="Day" onChange={(e) => setD(e.target.value.replace(/\D/g, ""))} className="h-11 w-20 text-base" />}
        </div>
        {!yearOk && <p className="text-sm text-destructive">Please give the year as four numbers.</p>}
        {!dayOk && <p className="text-sm text-destructive">That month has {lastDay} days.</p>}
      </fieldset>
      <div className="grid gap-1.5">
        <Label htmlFor="ms-detail">Anything to add? (optional)</Label>
        <Textarea id="ms-detail" value={detail} onChange={(e) => setDetail(e.target.value)} className="min-h-20 text-base" />
      </div>
      <Button type="submit" className="h-12 text-base" disabled={!title.trim() || !yearOk || !dayOk}>
        Save
      </Button>
      {record && (
        <Button
          type="button"
          variant="ghost"
          className="h-11 text-destructive"
          onClick={async () => {
            await removeRecord(record.id);
            toast.success("Removed from your story", { action: { label: "Undo", onClick: () => void restoreRecord(record) } });
            onDone();
          }}
        >
          <Trash2 /> Remove
        </Button>
      )}
    </form>
  );
}

/** Everything that's happened, in order: for the "when did this start?" question. */
export function StoryView() {
  const entries = useEntries();
  const milestones = useRecords("milestone");
  const plans = useRecords("plan");
  const [filter, setFilter] = useState("all");
  const [editing, setEditing] = useState<{ record?: StoredRecord<"milestone"> } | null>(null);
  const story = useMemo(() => (entries && milestones && plans ? buildStory({ entries, milestones, plans, today: todayKey() }) : null), [entries, milestones, plans]);
  const kinds = FILTERS.find((f) => f.id === filter)!.kinds;
  const shown = story?.filter((e) => !kinds.length || kinds.includes(e.kind)) ?? [];
  const years = [...new Set(shown.map((e) => e.when.slice(0, 4)))];

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="My story so far" description={<span className="no-print">For when someone asks “when did this start?”. Your diary fills in what it knows. Add the rest yourself.</span>}>
        <div className="no-print flex gap-2">
          <Button className="h-11 px-4 text-base" onClick={() => setEditing({})}>
            <Plus /> Add
          </Button>
          <Button variant="outline" className="h-11 px-4 text-base" disabled={!shown.length} onClick={() => window.print()}>
            <Printer /> Print
          </Button>
        </div>
      </PageHeader>

      {story && story.length > 0 && (
        <div className="no-print -mx-4 mb-6 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          {FILTERS.map((f) => (
            <Chip key={f.id} selected={f.id === filter} onClick={() => setFilter(f.id)} className="shrink-0">
              {f.label}
            </Chip>
          ))}
        </div>
      )}

      {story && shown.length === 0 && (
        <p className="rounded-2xl border border-dashed p-8 text-center text-muted-foreground">{story.length ? "Nothing of that kind yet." : "Start with when it began, even if you only know the year."}</p>
      )}

      <div className="grid gap-8">
        {years.map((year) => (
          <section key={year}>
            <h2 className="mb-3 text-lg font-semibold">{year}</h2>
            <ol className="ml-4 grid gap-5 border-l-2 pl-6">
              {shown
                .filter((e) => e.when.startsWith(year))
                .map((e) => {
                  const Icon = ICONS[e.kind];
                  return (
                    <li key={e.id} className="print-avoid relative flex items-start gap-2">
                      <span className="absolute top-0 -left-6 grid size-8 -translate-x-[calc(50%+1px)] place-items-center rounded-full border bg-card text-primary">
                        <Icon className="size-4" />
                      </span>
                      <div className="min-w-0 flex-1 pl-1">
                        <p className="text-sm text-muted-foreground">{whenLabel(e.when)}</p>
                        <p className="font-medium">{e.title}</p>
                        {e.detail && <p className="text-sm whitespace-pre-line text-muted-foreground">{e.detail}</p>}
                      </div>
                      {e.record && (
                        <Button variant="ghost" className="no-print size-11" aria-label={`Change ${e.title}`} onClick={() => setEditing({ record: e.record })}>
                          <Pencil />
                        </Button>
                      )}
                    </li>
                  );
                })}
            </ol>
          </section>
        ))}
      </div>

      <BottomSheet open={!!editing} onOpenChange={(o) => !o && setEditing(null)} title={editing?.record ? "Change this" : "Add to your story"}>
        {editing && <MilestoneForm key={editing.record?.id ?? "new"} record={editing.record} onDone={() => setEditing(null)} />}
      </BottomSheet>
    </div>
  );
}
