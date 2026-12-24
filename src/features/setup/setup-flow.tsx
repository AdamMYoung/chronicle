"use client";

import { useState } from "react";
import { ArrowLeft, Plus, ShieldCheck, X } from "lucide-react";
import { setSetting } from "@/lib/db";
import { TRACKERS, TRACKER_MAP, type TrackerId } from "@/lib/trackers";
import { symptomLabel } from "@/lib/symptoms";
import { useSetting } from "@/hooks/use-data";
import { cn } from "@/lib/utils";
import { CheckRow } from "@/components/check-row";
import { Disclosure } from "@/components/disclosure";
import { Chip } from "@/components/fields";
import { TrackerIcon } from "@/components/tracker-ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Bell } from "lucide-react";
import { ReminderForm } from "@/features/reminders/reminder-form";
import { startPlan } from "@/features/plans/plan-actions";
import { getProgram } from "@/features/plans/programs";
import { REASONS, layoutFor, suggestPrograms, suggestTrackers } from "./reasons";

const STEPS = 3;
const toggle = <T,>(list: T[], x: T) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);

function Heading({ step, title, text }: { step: number; title: string; text: string }) {
  return (
    <div className="mb-5">
      <p className="mb-2 flex items-center gap-1.5" aria-label={`Step ${step} of ${STEPS}`}>
        {Array.from({ length: STEPS }, (_, i) => (
          <span key={i} aria-hidden className={cn("h-1.5 w-8 rounded-full", i < step ? "bg-primary" : "bg-muted-foreground/25")} />
        ))}
      </p>
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
      <p className="mt-1 text-muted-foreground">{text}</p>
    </div>
  );
}

/** Something of someone's own to watch, kept as a custom symptom. */
function OwnSymptoms({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const [text, setText] = useState("");
  const add = () => {
    const id = `custom:${text.trim()}`;
    if (text.trim() && !value.includes(id)) onChange([...value, id]);
    setText("");
  };
  return (
    <div className="grid gap-2">
      <h2 className="font-medium">Anything of your own to watch?</h2>
      <p className="text-sm text-muted-foreground">Name it and it will be first in your symptom list.</p>
      <div className="flex max-w-md gap-2">
        <Input
          aria-label="Something of your own to watch"
          value={text}
          maxLength={60}
          placeholder="e.g. tingling hands"
          className="h-11 text-base"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault();
            add();
          }}
        />
        <Button type="button" variant="outline" className="h-11 px-4" onClick={add} disabled={!text.trim()}>
          <Plus /> Add
        </Button>
      </div>
      {value.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {value.map((id) => (
            <button key={id} type="button" onClick={() => onChange(value.filter((x) => x !== id))} className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-primary px-3.5 text-sm font-medium text-primary-foreground">
              {symptomLabel(id)} <X className="size-3.5" aria-label="remove" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Three short steps that leave someone with a handful of diaries instead of all of them. */
export function SetupFlow({ intro, onDone }: { /** Shown on the first step only. */ intro?: React.ReactNode; onDone: () => void }) {
  const [watched] = useSetting("watchedSymptoms");
  const [step, setStep] = useState(1);
  const [reasons, setReasons] = useState<string[]>([]);
  const [chosen, setChosen] = useState<TrackerId[]>([]);
  /** What step 2 opened with, so unticking a row doesn't make it jump into the extras. */
  const [suggested, setSuggested] = useState<TrackerId[]>([]);
  const [own, setOwn] = useState<string[] | null>(null);
  const [plans, setPlans] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const mine = own ?? watched;

  const go = (n: number) => {
    setStep(n);
    window.scrollTo({ top: 0 });
  };
  const finish = async () => {
    setSaving(true);
    const all = [...new Set<TrackerId>([...chosen, ...(mine.length ? (["symptom"] as const) : [])])];
    const layout = layoutFor(all);
    await setSetting("hiddenTrackers", layout.hiddenTrackers);
    await setSetting("starterOrder", layout.trackerOrder);
    // Someone who had dragged their diaries about is starting again.
    await setSetting("trackerOrder", []);
    await setSetting("watchedSymptoms", mine);
    for (const id of plans) {
      const program = getProgram(id);
      if (program) await startPlan(program);
    }
    await setSetting("welcomeDone", true);
    onDone();
  };
  const back = (
    <Button variant="ghost" className="h-12 px-4 text-base" onClick={() => go(step - 1)}>
      <ArrowLeft /> Back
    </Button>
  );
  const bar = "sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-10 -mx-4 mt-8 flex gap-2 border-t bg-background px-4 pt-3 pb-7 lg:bottom-0 lg:pb-3";

  if (step === 1)
    return (
      <div className="mx-auto max-w-2xl">
        {intro}
        <Heading step={1} title="What would you like help with?" text="Pick any that fit. Chronicle will show just the diaries that help." />
        <div className="flex flex-wrap gap-2">
          {REASONS.map((r) => (
            <Chip key={r.id} selected={reasons.includes(r.id)} onClick={() => setReasons(toggle(reasons, r.id))} className="min-h-12 px-4 text-base">
              {r.label}
            </Chip>
          ))}
        </div>
        <p className="mt-6 flex gap-2 text-sm text-muted-foreground">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" /> No account and no tracking. What you log stays on this device, and we never see it.
        </p>
        <div className={bar}>
          <Button
            className="h-12 flex-1 text-base sm:flex-none sm:px-8"
            disabled={!reasons.length}
            onClick={() => {
              const next = suggestTrackers(reasons);
              setSuggested(next);
              setChosen(next);
              setPlans([]);
              go(2);
            }}
          >
            Next
          </Button>
          <Button
            variant="ghost"
            className="h-12 px-4 text-base"
            onClick={async () => {
              await setSetting("welcomeDone", true);
              onDone();
            }}
          >
            Skip
          </Button>
        </div>
      </div>
    );

  if (step === 2)
    return (
      <div className="mx-auto max-w-2xl">
        <Heading step={2} title="Your diaries" text="A good place to start. You can change these at any time." />
        <div className="grid gap-2">
          {suggested.map((id) => {
            const t = TRACKER_MAP[id];
            return <CheckRow key={id} on={chosen.includes(id)} onChange={() => setChosen(toggle(chosen, id))} icon={<TrackerIcon tracker={t} />} title={t.name} text={t.description} />;
          })}
        </div>
        <div className="mt-8 grid gap-8">
          <div className="grid gap-2">
            <h2 className="font-medium">Want to log anything else?</h2>
            <div className="flex flex-wrap gap-2">
              {TRACKERS.filter((t) => !suggested.includes(t.id)).map((t) => (
                <Chip key={t.id} selected={chosen.includes(t.id)} onClick={() => setChosen(toggle(chosen, t.id))} className="min-h-11">
                  <t.icon className="size-4" /> {t.name}
                </Chip>
              ))}
            </div>
          </div>
          <OwnSymptoms value={mine} onChange={setOwn} />
        </div>
        <div className={bar}>
          {back}
          <Button className="h-12 flex-1 text-base sm:flex-none sm:px-8" disabled={!chosen.length && !mine.length} onClick={() => go(3)}>
            Next
          </Button>
        </div>
      </div>
    );

  const programs = suggestPrograms(reasons).flatMap((id) => getProgram(id) ?? []);
  return (
    <div className="mx-auto max-w-2xl">
      <Heading step={3} title="Nearly done" text="Both of these are optional." />
      <div className="grid gap-6">
        {programs.length > 0 && (
          <div className="grid gap-2">
            <h2 className="font-medium">Has a doctor asked for a diary?</h2>
            <p className="text-sm text-muted-foreground">A plan shows how far you&apos;ve got and tells you when you&apos;re done.</p>
            {programs.map((p) => (
              <CheckRow key={p.id} on={plans.includes(p.id)} onChange={() => setPlans(toggle(plans, p.id))} title={p.title} text={p.length} />
            ))}
          </div>
        )}
        <Disclosure id="setup-reminder" icon={Bell} title="Remind me" text="Add a daily nudge to your own calendar">
          <ReminderForm />
        </Disclosure>
      </div>
      <div className={bar}>
        {back}
        <Button className="h-12 flex-1 text-base sm:flex-none sm:px-8" disabled={saving} onClick={finish}>
          Start my diary
        </Button>
      </div>
    </div>
  );
}
