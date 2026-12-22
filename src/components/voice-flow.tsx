"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Copy, Mic, Pencil, Square, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { TRACKER_MAP, type Field } from "@/lib/trackers";
import { summarise } from "@/lib/format";
import { scheduleAutoSync } from "@/lib/sync/google-drive";
import type { Draft, Question } from "@/lib/voice/engine";
import { db, saveEntry, type Entry, type FieldValue } from "@/lib/db";
import { useSpeech } from "@/hooks/use-speech";
import { SpeechConsent } from "@/components/speech-consent";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { FieldInput, TrackerForm, useRecentSymptoms } from "@/components/tracker-form";
import { SwipeRow } from "@/components/swipe-row";
import { TrackerIcon } from "@/components/tracker-ui";
import { Mail } from "@/components/legal-page";

/** The parser, loaded when the page opens and not with the rest of the app. */
export type Engine = typeof import("@/lib/voice/engine");

/** Where someone is in the pop-ups. Kept by the page, so closing them loses nothing. */
export interface Flow {
  said: string;
  drafts: Draft[];
  /** Entries saved or left out. */
  done: Record<string, "saved" | "skipped">;
  /** Questions passed over, as "entry:field". They are asked again on the form. */
  passed: string[];
  /** The saved entry for each one saved, so a later step can put it right. */
  entries?: Record<string, string>;
  /** The list of what was found has been looked at. */
  started: boolean;
}

export const newFlow = (said: string, drafts: Draft[]): Flow => ({ said, drafts, done: {}, passed: [], started: drafts.length === 1 });
export const remaining = (f: Flow) => f.drafts.filter((d) => !f.done[d.id] && !d.hint?.rejected);

/** What an entry has so far, as a short line (the History row's wording). */
function describe(d: Draft) {
  const fake = { id: d.id, type: d.tracker, at: d.at ?? "", day: "", values: d.values, createdAt: 0, updatedAt: 0, allDay: d.allDay } as Entry;
  return summarise(fake);
}

/** Fields where one tap is a whole answer, so there is no need for Next. */
const ONE_TAP = new Set<Field["type"]>(["scale", "single", "bristol", "boolean"]);

/** Each step's heading takes the focus, so a screen reader reads the new step out. */
function StepTitle({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  return (
    <DialogTitle ref={ref} tabIndex={-1} className="pr-10 text-xl leading-snug font-semibold outline-none">
      {children}
    </DialogTitle>
  );
}

function FromWords({ draft }: { draft: Draft }) {
  const t = TRACKER_MAP[draft.tracker];
  return (
    <div className="flex items-center gap-3">
      <TrackerIcon tracker={t} />
      <div className="min-w-0">
        <p className="font-medium">{t.name}</p>
        <DialogDescription className="line-clamp-2">&ldquo;{draft.source}&rdquo;</DialogDescription>
      </div>
    </div>
  );
}

/* ---------- Steps ---------- */

function Found({ entries, said, onRemove, onStart, onChange }: { entries: Draft[]; said: string; onRemove: (id: string) => void; onStart: () => void; onChange: () => void }) {
  return (
    <>
      <StepTitle>{entries.length === 0 ? "Nothing left to log" : entries.length === 1 ? "I found 1 thing to log" : `I found ${entries.length} things to log`}</StepTitle>
      <DialogDescription className="text-base">
        {entries.length ? "Take out anything that's wrong. Then we'll go through them one at a time. Nothing is saved until you tap Save." : "You took everything out. You can change what you said and try again."}
      </DialogDescription>
      <ul className="grid gap-2">
        {entries.map((d) => {
          const t = TRACKER_MAP[d.tracker];
          return (
            <li key={d.id}>
            <SwipeRow left={{ label: "Take out", icon: Trash2, danger: true, leaves: true, run: () => onRemove(d.id) }} className="border [--row-bg:var(--card)]">
            <div className="flex items-center gap-3 p-3">
              <TrackerIcon tracker={t} />
              <div className="min-w-0 flex-1">
                <p className="font-medium">{t.name}</p>
                <p className="text-sm text-muted-foreground">{describe(d) || "Needs a detail or two"}</p>
              </div>
              <Button type="button" variant="ghost" className="size-11" aria-label={`Take out ${t.name}: ${d.source}`} onClick={() => onRemove(d.id)}>
                <Trash2 />
              </Button>
            </div>
            </SwipeRow>
            </li>
          );
        })}
      </ul>
      <details className="text-sm text-muted-foreground">
        <summary className="flex min-h-11 cursor-pointer items-center font-medium">What you said</summary>
        <p className="whitespace-pre-wrap">{said}</p>
      </details>
      <div className="flex flex-wrap gap-2">
        {entries.length > 0 && (
          <Button type="button" size="lg" className="h-12 flex-1 text-base" onClick={onStart}>
            Go through them <ArrowRight />
          </Button>
        )}
        <Button type="button" size="lg" variant="outline" className="h-12 flex-1 text-base" onClick={onChange}>
          <Pencil /> Change what I said
        </Button>
      </div>
    </>
  );
}

function NothingFound({ said, onChange }: { said: string; onChange: () => void }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(said);
      toast.success("Copied. Nothing has been sent.");
    } catch {
      toast.error("Couldn't copy. You can select the text and copy it yourself.");
    }
  };
  return (
    <>
      <StepTitle>I couldn&apos;t find anything to log</StepTitle>
      <p className="rounded-xl border bg-card p-3 text-base">&ldquo;{said}&rdquo;</p>
      <DialogDescription className="text-base">Try saying what happened and how bad it was, like &ldquo;headache, about a 6&rdquo;.</DialogDescription>
      <Button type="button" size="lg" className="h-12 text-base" onClick={onChange}>
        <Pencil /> Change what I said
      </Button>
      <p className="text-sm text-muted-foreground">
        If you think it should have worked, you can copy what you said and email it to <Mail />. Remove anything you would rather not share first. Nothing is sent unless you send it yourself.
      </p>
      <Button type="button" variant="outline" className="h-11 text-base" onClick={copy}>
        <Copy /> Copy what I said
      </Button>
    </>
  );
}

function Ask({ draft, question, onWords, onValue, onPass }: { draft: Draft; question: Question; onWords: (text: string) => boolean; onValue: (v: FieldValue) => void; onPass: () => void }) {
  const field = TRACKER_MAP[draft.tracker].fields.find((f) => f.id === question.field);
  const [text, setText] = useState("");
  const [value, setValue] = useState<FieldValue>(undefined);
  const [missed, setMissed] = useState(false);
  const recent = useRecentSymptoms();
  const speech = useSpeech(setText, { once: true });
  const side = question.field === "location" ? draft.hint?.region : undefined;

  const answer = (words: string) => {
    if (words.trim() && !onWords(words)) setMissed(true);
  };
  // A spoken answer goes in by itself once the person stops talking.
  const spoke = useRef(false);
  const latest = useRef(answer);
  useEffect(() => {
    latest.current = answer;
  });
  useEffect(() => {
    if (speech.state === "listening") spoke.current = true;
    else if (speech.state === "idle" && spoke.current) {
      spoke.current = false;
      latest.current(text);
    }
  }, [speech.state, text]);

  const typed = !!text.trim();
  const picked = value !== undefined && value !== "" && !(Array.isArray(value) && !value.length);
  return (
    <>
      <StepTitle>{question.suggest ? `Did you mean ${question.suggest}?` : question.ask}</StepTitle>
      <FromWords draft={draft} />

      {question.suggest ? (
        <div className="grid grid-cols-2 gap-2">
          <Button type="button" size="lg" className="h-12 text-base" onClick={() => onWords("yes")}>
            <Check /> Yes, {question.suggest}
          </Button>
          <Button type="button" size="lg" variant="outline" className="h-12 text-base" onClick={() => onWords("no")}>
            <X /> No
          </Button>
        </div>
      ) : side ? (
        <div className="grid grid-cols-3 gap-2">
          {[
            ["Left", [`${side}-l`]],
            ["Right", [`${side}-r`]],
            ["Both", [`${side}-l`, `${side}-r`]],
          ].map(([label, v]) => (
            <Button key={label as string} type="button" size="lg" variant="outline" className="h-14 text-base" onClick={() => onValue(v as string[])}>
              {label as string}
            </Button>
          ))}
        </div>
      ) : (
        field && (
          <FieldInput
            field={field}
            value={value}
            recent={recent}
            onChange={(v) => {
              setMissed(false);
              if (ONE_TAP.has(field.type) && v !== undefined) onValue(v);
              else setValue(v);
            }}
          />
        )
      )}

      {/* A box for words as well, unless the field is a box already. */}
      {field?.type !== "text" && field?.type !== "textarea" && (
        <div className="grid gap-2">
          <label htmlFor="voice-answer" className="text-sm text-muted-foreground">
            {speech.supported ? "Or say or type it in your own words" : "Or type it in your own words"}
          </label>
          <input
            id="voice-answer"
            value={text}
            onChange={(e) => {
              // Typing instead of waiting for the microphone.
              if (speech.state === "starting") speech.cancel();
              setText(e.target.value);
              setMissed(false);
            }}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              e.preventDefault();
              answer(text);
            }}
            className="h-12 min-w-0 rounded-lg border bg-background px-3 text-base"
            enterKeyHint="next"
            autoComplete="off"
          />
        </div>
      )}
      <div aria-live="polite" className="empty:hidden">
        {missed && <p className="text-sm font-medium">I didn&apos;t get that. Try other words, or tap an answer.</p>}
        {speech.error && <p className="text-sm text-destructive">{speech.error}</p>}
      </div>

      {speech.needsConsent && (
        <SpeechConsent
          onYes={() => {
            setText("");
            setMissed(false);
            speech.allow();
          }}
          onNo={() => {
            speech.decline();
            document.getElementById("voice-answer")?.focus();
          }}
        />
      )}
      <div className="flex flex-wrap gap-2">
        {speech.supported && !speech.needsConsent && field?.type !== "text" && field?.type !== "textarea" && (
          <Button type="button" size="lg" variant={speech.listening ? "destructive" : "outline"} className="h-12 flex-1 text-base" disabled={speech.state === "stopping"} onClick={() => (speech.state === "starting" ? speech.cancel() : speech.busy ? speech.stop() : speech.start() && (setText(""), setMissed(false)))}>
            {speech.state === "listening" ? (
              <>
                <Square /> Stop
              </>
            ) : (
              <>
                <Mic /> {speech.state === "starting" ? "Starting… Tap to cancel" : "Speak"}
              </>
            )}
          </Button>
        )}
        {(typed || picked) && (
          <Button type="button" size="lg" className="h-12 flex-1 text-base" onClick={() => (picked ? (typeof value === "string" ? answer(value) : onValue(value)) : answer(text))}>
            Next <ArrowRight />
          </Button>
        )}
      </div>
      <Button type="button" variant="ghost" className="h-11 justify-self-start text-base" onClick={onPass}>
        Not sure, ask me on the form
      </Button>
    </>
  );
}

/** Where each filled-in dose comes from (lib/voice/doses.ts). */
const NHS_DOSES: Record<string, string> = {
  Paracetamol: "https://www.nhs.uk/medicines/paracetamol-for-adults/how-and-when-to-take-paracetamol-for-adults/",
  Ibuprofen: "https://www.nhs.uk/medicines/ibuprofen-for-adults/how-and-when-to-take-ibuprofen/",
  Cetirizine: "https://www.nhs.uk/medicines/cetirizine/how-and-when-to-take-cetirizine/",
  Loratadine: "https://www.nhs.uk/medicines/loratadine/how-and-when-to-take-loratadine/",
};

/** A dose nobody said has to be plain to see, and easy to change. */
function doseNote(engine: Engine, d: Draft) {
  if (!d.doseFrom) return undefined;
  const std = engine.STANDARD[String(d.values.name)];
  return (
    <p className="rounded-xl bg-muted p-3 text-sm">
      {d.doseFrom === "last" ? (
        "You didn't say how much, so this is the same as last time. Change it if you took a different amount."
      ) : (
        <>
          {d.doseFrom === "strength" ? `You didn't say the strength, so this is the usual ${std?.mg}mg tablet. ` : "You didn't say how much, so this is a full adult dose of ordinary tablets. "}
          Change it if you took something different.{" "}
          {NHS_DOSES[String(d.values.name)] && (
            <a href={NHS_DOSES[String(d.values.name)]} target="_blank" rel="noreferrer" className="font-medium underline">
              NHS: {String(d.values.name).toLowerCase()} doses
            </a>
          )}
        </>
      )}
    </p>
  );
}

/** The dose was changed on the medicine's form after the headache it was for was saved: put the headache right too. */
async function updateHeadache(engine: Engine, flow: Flow, med: Draft, saved: Entry) {
  const head = flow.drafts.find((d) => d.id === med.for && d.tracker === "headache");
  const id = head && flow.entries?.[head.id];
  const [was, now] = [engine.medLine(med.values), engine.medLine(saved.values)];
  if (!id || was === now) return;
  const entry = await db.entries.get(id);
  const line = entry?.values.medName;
  if (!entry || entry.deletedAt || typeof line !== "string" || !line.includes(was)) return;
  await saveEntry({ ...entry, values: { ...entry.values, medName: line.replace(was, () => now) } });
  scheduleAutoSync();
}

/* ---------- The pop-up ---------- */

type Back = Pick<Flow, "drafts" | "passed" | "started">;

/**
 * One pop-up at a time: what was found, then for each entry any missing
 * details as single questions, then its form to check and save.
 */
export function VoiceFlow({ engine, flow, open, onFlow, onClose, onAgain }: { engine: Engine; flow: Flow; open: boolean; onFlow: (f: Flow) => void; onClose: () => void; /** Back to the words, to change them (`fresh`: start with an empty box). */ onAgain: (fresh: boolean) => void }) {
  const [trail, setTrail] = useState<Back[]>([]);
  const body = useRef<HTMLDivElement>(null);

  const left = remaining(flow);
  const total = flow.drafts.filter((d) => !d.hint?.rejected && flow.done[d.id] !== "skipped").length;
  const saved = Object.values(flow.done).filter((x) => x === "saved").length;
  const current = flow.started ? left[0] : undefined;
  const question = current && engine.questionsFor(current).find((q) => !flow.passed.includes(`${current.id}:${q.field}`));

  /** Move on, remembering this step so Back can return to it. */
  const go = (next: Partial<Flow>) => {
    setTrail((t) => [...t, { drafts: flow.drafts, passed: flow.passed, started: flow.started }]);
    onFlow({ ...flow, ...next });
  };
  /** Once something is saved or left out, the steps before it can't be gone back to. */
  const finish = (id: string, how: "saved" | "skipped", entry?: Entry) => {
    setTrail([]);
    onFlow({ ...flow, done: { ...flow.done, [id]: how }, ...(entry ? { entries: { ...flow.entries, [id]: entry.id } } : {}) });
  };
  const back = () => {
    const last = trail.at(-1);
    if (!last) return;
    setTrail(trail.slice(0, -1));
    onFlow({ ...flow, ...last });
  };

  const step = flow.drafts.length === 0 ? "none" : !flow.started ? "found" : !current ? "end" : question ? `q:${current.id}:${question.field}:${question.ask}` : `form:${current.id}`;
  useEffect(() => {
    body.current?.scrollTo({ top: 0 });
  }, [step]);

  const place = current ? saved + 1 : 0;

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()} disablePointerDismissal>
      <DialogContent className="top-0 left-0 flex h-dvh max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none p-0 text-base sm:top-1/2 sm:left-1/2 sm:h-auto sm:max-h-[90dvh] sm:max-w-xl sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl [&>[data-slot=dialog-close]]:top-[max(0.5rem,env(safe-area-inset-top))] [&>[data-slot=dialog-close]]:size-11">
        <div className="flex min-h-14 shrink-0 items-center gap-2 border-b px-4 pt-[env(safe-area-inset-top)] pr-14">
          {trail.length > 0 && (
            <Button type="button" variant="ghost" className="-ml-2 h-11 px-2 text-base" onClick={back}>
              <ArrowLeft /> Back
            </Button>
          )}
          {current && total > 1 && (
            <div className="grid flex-1 gap-1.5">
              <p className="text-sm text-muted-foreground">
                Entry {place} of {total}
              </p>
              <div className="flex gap-1" aria-hidden>
                {Array.from({ length: total }, (_, i) => (
                  <span key={i} className={`h-1.5 flex-1 rounded-full ${i < saved ? "bg-primary" : i === saved ? "bg-primary/50" : "bg-muted"}`} />
                ))}
              </div>
            </div>
          )}
        </div>

        <div ref={body} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div key={step} className={`grid content-start gap-5 px-4 pt-5 ${step.startsWith("form") ? "" : "pb-[max(1.25rem,env(safe-area-inset-bottom))]"}`}>
            {step === "none" && <NothingFound said={flow.said} onChange={() => onAgain(false)} />}
            {step === "found" && (
              <Found
                entries={left}
                said={flow.said}
                onRemove={(id) => onFlow({ ...flow, done: { ...flow.done, [id]: "skipped" } })}
                onStart={() => go({ started: true })}
                onChange={() => onAgain(false)}
              />
            )}
            {current && question && (
              <Ask
                draft={current}
                question={question}
                onWords={(words) => {
                  const drafts = engine.answerAll(flow.drafts, current, question.field, words);
                  if (drafts.every((d, i) => d === flow.drafts[i])) return false;
                  go({ drafts });
                  return true;
                }}
                onValue={(v) => go({ drafts: engine.fillAll(flow.drafts, current, question.field, v) })}
                onPass={() => go({ passed: [...flow.passed, `${current.id}:${question.field}`] })}
              />
            )}
            {current && !question && (
              <>
                <StepTitle>Check and save</StepTitle>
                <div className="flex items-start justify-between gap-2">
                  <FromWords draft={current} />
                  <Button type="button" variant="ghost" className="h-11 shrink-0" onClick={() => finish(current.id, "skipped")}>
                    <X /> Leave out
                  </Button>
                </div>
                <TrackerForm
                  tracker={TRACKER_MAP[current.tracker]}
                  start={{ values: current.values, at: current.at, allDay: current.allDay, notes: { dose: doseNote(engine, current) } }}
                  onSaved={(entry) => {
                    if (current.for) void updateHeadache(engine, flow, current, entry);
                    finish(current.id, "saved", entry);
                  }}
                  inDialog
                  saveLabel={left.length > 1 ? "Save and go to the next" : "Save"}
                />
              </>
            )}
            {step === "end" && (
              <>
                <span className="grid size-14 place-items-center rounded-full bg-primary/15 text-primary">
                  <Check className="size-7" />
                </span>
                <StepTitle>{saved === 0 ? "Nothing was saved" : saved === 1 ? "Done. 1 entry saved" : `Done. ${saved} entries saved`}</StepTitle>
                <DialogDescription className="text-base">{saved ? "You can see them on Today and in History, and change them there." : "You left everything out."}</DialogDescription>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" size="lg" className="h-12 flex-1 text-base" onClick={onClose}>
                    Finish
                  </Button>
                  <Button type="button" size="lg" variant="outline" className="h-12 flex-1 text-base" onClick={() => onAgain(true)}>
                    <Mic /> Log something else
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
