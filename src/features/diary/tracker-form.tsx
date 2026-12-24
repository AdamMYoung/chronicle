"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { AlertTriangle, ChevronDown, ExternalLink, Info, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { db, isLive, saveEntry, type Entry, type FieldValue } from "@/lib/db";
import type { Field, Tracker } from "@/lib/trackers";
import { toLocalInput } from "@/lib/format";
import { readableAll } from "@/lib/entry-shape";
import { removeEntry } from "./entry-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { BristolPicker, Chip, MultiSelect, NumberField, ScalePicker, SingleSelect, SymptomPicker } from "@/components/fields";
import { References } from "@/components/references";
import { RegionMapPicker } from "@/components/region-map";
import { StartTimer } from "@/features/timer/timer-bar";
import { useSetting } from "@/hooks/use-data";
import { QuickRepeat } from "./quick-repeat";
import { BODY_MAP, HEAD_MAP } from "@/lib/body-map";

type Values = Record<string, FieldValue>;

const DAY_SHORTCUTS = [
  { label: "Today", days: 0 },
  { label: "Yesterday", days: 1 },
];

const TIME_SHORTCUTS = [
  { label: "Now", ms: 0 },
  { label: "30 min ago", ms: 30 * 60_000 },
  { label: "1 hour ago", ms: 60 * 60_000 },
  { label: "2 hours ago", ms: 2 * 60 * 60_000 },
  { label: "Yesterday", ms: 24 * 60 * 60_000 },
];

/** Symptoms to offer first: the ones picked during setup, then the most logged. */
export function useRecentSymptoms() {
  const [watched] = useSetting("watchedSymptoms");
  const logged =
    useLiveQuery(async () => {
      const rows = readableAll(await db.entries.where("type").equals("symptom").filter(isLive).reverse().limit(200).toArray());
      const counts = new Map<string, number>();
      for (const r of rows) for (const s of (r.values.symptoms as string[]) ?? []) counts.set(s, (counts.get(s) ?? 0) + 1);
      return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([s]) => s);
    }, []) ?? [];
  return [...new Set([...watched, ...logged])];
}

export function FieldInput({ field, value, onChange, recent }: { field: Field; value: FieldValue; onChange: (v: FieldValue) => void; recent: string[] }) {
  switch (field.type) {
    case "scale":
      return (
        <ScalePicker
          value={typeof value === "number" ? value : undefined}
          onChange={onChange}
          min={field.min}
          max={field.max}
          lowLabel={field.lowLabel}
          highLabel={field.highLabel}
        />
      );
    case "single":
      return <SingleSelect options={field.options} value={value as string | undefined} onChange={onChange} />;
    case "multi":
      return <MultiSelect options={field.options} value={(value as string[]) ?? []} onChange={onChange} allowCustom={field.allowCustom} />;
    case "symptoms":
      return <SymptomPicker value={(value as string[]) ?? []} onChange={onChange} recent={recent} />;
    case "bodymap":
      return <RegionMapPicker map={BODY_MAP} label={field.label} value={(value as string[]) ?? []} onChange={onChange} />;
    case "headmap":
      return <RegionMapPicker map={HEAD_MAP} label={field.label} value={(value as string[]) ?? []} onChange={onChange} />;
    case "bristol":
      return <BristolPicker value={value as number | undefined} onChange={onChange} />;
    case "number":
      return (
        <NumberField
          id={field.id}
          value={value as number | undefined}
          onChange={onChange}
          unit={field.unit}
          min={field.min}
          max={field.max}
          step={field.step}
          presets={field.presets}
        />
      );
    case "boolean":
      return (
        <SingleSelect
          options={[
            { value: "no", label: "No" },
            { value: "yes", label: "Yes" },
          ]}
          value={value === true ? "yes" : value === false ? "no" : undefined}
          onChange={(v) => onChange(v === undefined ? undefined : v === "yes")}
        />
      );
    case "time":
      return <Input id={field.id} type="time" className="h-11 max-w-40 text-base" value={(value as string) ?? ""} onChange={(e) => onChange(e.target.value || undefined)} />;
    case "date":
      return <Input id={field.id} type="date" className="h-11 max-w-48 text-base" value={(value as string) ?? ""} onChange={(e) => onChange(e.target.value || undefined)} />;
    case "text":
      return (
        <>
          <Input id={field.id} className="h-11 text-base" placeholder={field.placeholder} value={(value as string) ?? ""} onChange={(e) => onChange(e.target.value)} />
          {field.suggestions && !value && (
            <div className="flex flex-wrap gap-2">
              {field.suggestions.map((s) => (
                <Chip key={s} selected={false} onClick={() => onChange(s)}>
                  {s}
                </Chip>
              ))}
            </div>
          )}
        </>
      );
    case "textarea":
      return <Textarea id={field.id} className="min-h-20 text-base" placeholder={field.placeholder} value={(value as string) ?? ""} onChange={(e) => onChange(e.target.value)} />;
  }
}

function isEmpty(v: FieldValue) {
  return v === undefined || v === null || v === "" || (Array.isArray(v) && v.length === 0);
}

function visible(field: Field, values: Values) {
  if (!field.showIf) return true;
  const v = values[field.showIf.field];
  if (Array.isArray(v)) return v.some((x) => field.showIf!.in.includes(x));
  return typeof v === "string" && field.showIf.in.includes(v);
}

/** Context-specific safety prompts. These signpost to NHS guidance; they never diagnose. */
function SafetyNotes({ tracker, values }: { tracker: Tracker; values: Values }) {
  const notes: { title: string; body: string; href: string; link: string }[] = [];
  if (tracker.id === "bowel" && values.blood && values.blood !== "none") {
    notes.push({
      title: "Blood in your poo should be checked",
      body: "Please mention this to a GP. The NHS page explains when to see a GP and when to get urgent help.",
      href: "https://www.nhs.uk/symptoms/bleeding-from-the-bottom-rectal-bleeding/",
      link: "NHS: bleeding from the bottom",
    });
  }
  const syms = (values.symptoms as string[]) ?? [];
  if (tracker.id === "symptom" && (syms.includes("chest-pain") || syms.includes("fainting"))) {
    notes.push({
      title: "Sudden chest pain or collapse is an emergency",
      body: "If this is happening now and is severe or sudden, call 999. Otherwise, NHS 111 can tell you where to go.",
      href: "https://www.nhs.uk/nhs-services/urgent-and-emergency-care-services/when-to-call-999/",
      link: "NHS: when to call 999",
    });
  }
  if (!notes.length) return null;
  return (
    <div className="grid gap-3">
      {notes.map((n) => (
        <Alert key={n.title} variant="destructive">
          <AlertTriangle />
          <AlertTitle>{n.title}</AlertTitle>
          <AlertDescription>
            {n.body}{" "}
            <a href={n.href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium underline">
              {n.link} <ExternalLink className="size-3" />
            </a>
          </AlertDescription>
        </Alert>
      ))}
    </div>
  );
}

function StandingSummary({ values }: { values: Values }) {
  const lying = values.lying as number | undefined;
  const standing = ["stand1", "stand3", "stand5", "stand10"].map((k) => values[k]).filter((v): v is number => typeof v === "number");
  if (!lying || !standing.length) return null;
  const peak = Math.max(...standing);
  return (
    <Alert>
      <Info />
      <AlertTitle>
        Biggest rise after standing: {peak - lying > 0 ? "+" : ""}
        {peak - lying} bpm (peak {peak} bpm)
      </AlertTitle>
      <AlertDescription>
        Share these readings with your GP rather than reading too much into one test. They&apos;ll look at them alongside your
        symptoms. If you feel faint, sit or lie down straight away.
      </AlertDescription>
    </Alert>
  );
}

const hasValue = (v: FieldValue) => !isEmpty(v);

function FieldBlock({ field, values, set, recent, note, tried }: { note?: React.ReactNode; tried?: boolean; field: Field; values: Values; set: (id: string, v: FieldValue) => void; recent: string[] }) {
  return (
    <fieldset className="grid min-w-0 gap-2" data-missing={field.required && isEmpty(values[field.id]) ? "" : undefined}>
      <legend className="mb-2 text-base font-medium">
        {field.label}
        {field.required && <span className="text-destructive"> *{tried && isEmpty(values[field.id]) && <span className="text-sm font-normal"> Needed</span>}</span>}
      </legend>
      {field.help && <p className="-mt-1 mb-1 text-sm text-muted-foreground">{field.help}</p>}
      <FieldInput field={field} value={values[field.id]} onChange={(v) => set(field.id, v)} recent={recent} />
      {note}
    </fieldset>
  );
}

export interface FormStart {
  values: Values;
  at?: string;
  allDay?: boolean;
  /** Things to know about a filled-in field, by field id. Each goes once that field is changed. */
  notes?: Record<string, React.ReactNode>;
}

/**
 * `start` pre-fills a new entry (the voice logger uses it). With `onSaved`, the
 * form stays where it is after saving instead of going back to Today.
 */
export function TrackerForm({
  tracker,
  entry,
  initialAllDay,
  start,
  onSaved,
  inDialog,
  saveLabel,
}: {
  tracker: Tracker;
  entry?: Entry;
  initialAllDay?: boolean;
  start?: FormStart;
  onSaved?: (saved: Entry) => void;
  /** Inside a pop-up: the save bar sits at its bottom edge, and the reading links are left out. */
  inDialog?: boolean;
  saveLabel?: string;
}) {
  const router = useRouter();
  const [values, setValues] = useState<Values>(entry?.values ?? start?.values ?? {});
  const [at, setAt] = useState(() => toLocalInput(entry?.at ?? start?.at ?? new Date().toISOString()));
  const [allDay, setAllDay] = useState(() => tracker.allDay === "always" || (tracker.allDay === "optional" && (entry ? !!entry.allDay : !!(initialAllDay ?? start?.allDay))));
  const [note, setNote] = useState(entry?.note ?? "");
  const [saving, setSaving] = useState(false);
  /** Save was tapped with something missing, so point at what. */
  const [tried, setTried] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  // Progressive disclosure: the time, optional details and the note stay
  // tucked away until wanted, unless an entry being edited already uses them.
  const [whenOpen, setWhenOpen] = useState(!!entry || !!start?.at);
  const moreFields = tracker.fields.filter((f) => f.more);
  const [moreOpen, setMoreOpen] = useState(() => moreFields.some((f) => hasValue((entry?.values ?? start?.values)?.[f.id])));
  const [noteOpen, setNoteOpen] = useState(!!entry?.note);
  const recent = useRecentSymptoms();

  const missing = useMemo(
    () => tracker.fields.filter((f) => f.required && visible(f, values) && isEmpty(values[f.id])).map((f) => f.label),
    [tracker, values],
  );

  const set = (id: string, v: FieldValue) => setValues((prev) => ({ ...prev, [id]: v }));

  async function save(another = false) {
    if (missing.length) {
      setTried(true);
      toast.error(`Please fill in: ${missing.join(", ")}`, { position: "top-center" });
      form.current?.querySelector("[data-missing]")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setSaving(true);
    try {
      const clean: Values = {};
      for (const f of tracker.fields) if (visible(f, values) && !isEmpty(values[f.id])) clean[f.id] = values[f.id];
      // An all-day entry sits at midday, so it stays on the right day in any timezone.
      const when = allDay ? new Date(`${at.slice(0, 10)}T12:00`) : new Date(at);
      const saved = await saveEntry({ id: entry?.id, type: tracker.id, at: when.toISOString(), values: clean, allDay, note });
      // In a pop-up the next step already shows it was saved, and a toast would cover it.
      if (!inDialog) toast.success(entry ? "Entry updated" : `${tracker.short} logged`);
      if (onSaved) {
        onSaved(saved);
      } else if (another) {
        setValues({});
        setNote("");
        setNoteOpen(false);
        setMoreOpen(false);
        setWhenOpen(false);
        setAt(toLocalInput(new Date().toISOString()));
        setTried(false);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        router.push(entry ? "/history/" : "/");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      ref={form}
      className="grid grid-cols-1 gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      {!entry && !start && !inDialog && <StartTimer tracker={tracker} onStarted={() => router.push("/")} />}
      {!entry && !start && (
        <QuickRepeat
          tracker={tracker}
          onFill={(v) => {
            setValues((prev) => ({ ...prev, ...v }));
            if (moreFields.some((f) => hasValue(v[f.id]))) setMoreOpen(true);
          }}
        />
      )}

      <div className="grid gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Label htmlFor="at" className="text-base">
            {tracker.allDay === "always" || allDay ? "Which day" : "When"}
          </Label>
          {tracker.allDay === "optional" && (
            <Chip selected={allDay} onClick={() => setAllDay((a) => !a)} className="min-h-9 px-3">
              All day
            </Chip>
          )}
        </div>
        {allDay ? (
          <>
            <Input id="at" type="date" className="h-11 max-w-48 text-base" value={at.slice(0, 10)} onChange={(e) => e.target.value && setAt(`${e.target.value}T12:00`)} />
            <div className="flex flex-wrap gap-2" role="group" aria-label="Quick days">
              {DAY_SHORTCUTS.map((d) => (
                <Chip
                  key={d.label}
                  selected={false}
                  onClick={() => setAt(toLocalInput(new Date(Date.now() - d.days * 24 * 60 * 60_000).toISOString()))}
                  className="min-h-9 px-3"
                >
                  {d.label}
                </Chip>
              ))}
            </div>
            {tracker.allDay === "optional" && <p className="text-sm text-muted-foreground">Counts towards the whole day, not a particular time.</p>}
          </>
        ) : whenOpen ? (
          <>
            <Input id="at" type="datetime-local" className="h-11 max-w-64 text-base" value={at} onChange={(e) => setAt(e.target.value)} />
            <div className="flex flex-wrap gap-2" role="group" aria-label="Quick times">
              {TIME_SHORTCUTS.map((t) => (
                <Chip key={t.label} selected={false} onClick={() => setAt(toLocalInput(new Date(Date.now() - t.ms).toISOString()))} className="min-h-9 px-3">
                  {t.label}
                </Chip>
              ))}
            </div>
          </>
        ) : (
          <p className="flex items-center gap-3 text-sm">
            <span>Now</span>
            <button type="button" onClick={() => setWhenOpen(true)} className="min-h-9 font-medium text-primary underline-offset-2 hover:underline">
              Change time
            </button>
          </p>
        )}
      </div>

      {tracker.fields.map((field) =>
        !field.more && visible(field, values) ? <FieldBlock key={field.id} field={field} values={values} set={set} recent={recent} tried={tried} note={values[field.id] === start?.values[field.id] ? start?.notes?.[field.id] : undefined} /> : null,
      )}

      {moreFields.length > 0 && (
        <div className="grid gap-6">
          <button
            type="button"
            onClick={() => setMoreOpen((o) => !o)}
            aria-expanded={moreOpen}
            className="flex min-h-11 items-center justify-between gap-2 rounded-xl border bg-card px-4 text-left text-base font-medium hover:bg-accent"
          >
            More details (optional)
            <ChevronDown className={`size-4 shrink-0 transition-transform ${moreOpen ? "rotate-180" : ""}`} />
          </button>
          {moreOpen && moreFields.map((field) => (visible(field, values) ? <FieldBlock key={field.id} field={field} values={values} set={set} recent={recent} /> : null))}
        </div>
      )}

      {noteOpen ? (
        <div className="grid gap-2">
          <Label htmlFor="note" className="text-base">
            Notes
          </Label>
          <Textarea id="note" className="min-h-20 text-base" placeholder="Anything else worth remembering" value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
      ) : (
        <button type="button" onClick={() => setNoteOpen(true)} className="min-h-11 justify-self-start text-base font-medium text-primary underline-offset-2 hover:underline">
          Add a note
        </button>
      )}

      <SafetyNotes tracker={tracker} values={values} />
      {tracker.id === "standing" && <StandingSummary values={values} />}

      <div className={`sticky z-10 -mx-4 flex flex-wrap gap-2 border-t px-4 py-3 ${inDialog ? "bottom-0 bg-popover pb-[max(0.75rem,env(safe-area-inset-bottom))]" : "bottom-[calc(3.5rem+env(safe-area-inset-bottom))] bg-background pb-7 lg:bottom-0 lg:pb-3"}`}>
        <Button type="submit" size="lg" className="h-12 flex-1 px-6 text-base active:scale-[0.98] sm:flex-none" disabled={saving}>
          {entry ? "Save changes" : (saveLabel ?? "Save")}
        </Button>
        {!entry && !onSaved && (
          <Button type="button" size="lg" variant="outline" className="h-12 px-4 text-base active:scale-[0.98]" disabled={saving} onClick={() => save(true)}>
            Save & add another
          </Button>
        )}
        {entry && (
          <Button
            type="button"
            size="lg"
            variant="destructive"
            className="ml-auto h-11"
            onClick={async () => {
              await removeEntry(entry);
              router.push("/history/");
            }}
          >
            <Trash2 /> Delete
          </Button>
        )}
      </div>

      {!inDialog && <References tracker={tracker} />}
    </form>
  );
}
