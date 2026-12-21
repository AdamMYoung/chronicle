"use client";

import { useEffect, useState } from "react";
import { Check, CircleHelp, Copy, Loader2, Mic, Square, X } from "lucide-react";
import { toast } from "sonner";
import { TRACKER_MAP } from "@/lib/trackers";
import { summarise } from "@/lib/format";
import type { Draft } from "@/lib/voice/engine";
import type { Entry } from "@/lib/db";
import { useSpeech } from "@/hooks/use-speech";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { TrackerForm } from "@/components/tracker-form";
import { PageHeader, TrackerIcon } from "@/components/tracker-ui";
import { Mail } from "@/components/legal-page";

/** The parser is loaded when the page opens, not with the rest of the app. */
type Engine = typeof import("@/lib/voice/engine");

const EXAMPLES = [
  "Had two coffees and a glass of water this morning",
  "Bad headache on the left side, about a 7, took ibuprofen",
  "Slept 6 hours, napped twice for 20 minutes",
  "Energy was low today, about a 3",
];

/** What the draft has so far, as a short line (reusing the History row's wording). */
function describe(d: Draft) {
  const t = TRACKER_MAP[d.tracker];
  const fake = { id: d.id, type: d.tracker, at: d.at ?? "", day: "", values: d.values, createdAt: 0, updatedAt: 0, allDay: d.allDay } as Entry;
  return summarise(fake) || t.description;
}

function Question({ engine, drafts, onAnswer }: { engine: Engine; drafts: Draft[]; onAnswer: (draft: Draft, field: string, text: string) => void }) {
  const next = engine.nextQuestion(drafts);
  const [text, setText] = useState("");
  const speech = useSpeech((t) => setText(t));
  if (!next) return null;
  const { draft, question } = next;
  const submit = () => {
    if (!text.trim()) return;
    onAnswer(draft, question.field, text);
    setText("");
  };
  return (
    <section className="grid gap-3 rounded-2xl border-2 border-primary/40 bg-secondary/40 p-4" aria-live="polite">
      <p className="flex items-start gap-2 font-medium">
        <CircleHelp className="mt-0.5 size-5 shrink-0 text-primary" />
        <span>
          {question.ask}
          <span className="block text-sm font-normal text-muted-foreground">For your {TRACKER_MAP[draft.tracker].short.toLowerCase()} entry. You can also fill it in on the form below.</span>
        </span>
      </p>
      {question.suggest && (
        <div>
          <Button type="button" size="lg" className="h-11 text-base" onClick={() => onAnswer(draft, question.field, "yes")}>
            Yes, {question.suggest}
          </Button>
        </div>
      )}
      <div className="flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), submit())}
          className="h-11 min-w-0 flex-1 rounded-lg border bg-background px-3 text-base"
          aria-label="Your answer"
          placeholder={question.suggest ? "Or type what it was" : "Type your answer"}
        />
        {speech.supported && (
          <Button type="button" variant="outline" size="lg" className="h-11" onClick={speech.listening ? speech.stop : speech.start} aria-label={speech.listening ? "Stop listening" : "Answer by voice"}>
            {speech.listening ? <Square /> : <Mic />}
          </Button>
        )}
        <Button type="button" size="lg" className="h-11" onClick={submit}>
          Answer
        </Button>
      </div>
      {speech.error && <p className="text-sm text-destructive">{speech.error}</p>}
    </section>
  );
}

export default function VoicePage() {
  const [text, setText] = useState("");
  const [drafts, setDrafts] = useState<Draft[] | null>(null);
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [version, setVersion] = useState<Record<string, number>>({});
  const [said, setSaid] = useState("");
  const [engine, setEngine] = useState<Engine | null>(null);
  const speech = useSpeech((t) => setText(t));

  useEffect(() => {
    let live = true;
    void import("@/lib/voice/engine").then((e) => live && setEngine(e));
    return () => {
      live = false;
    };
  }, []);

  const run = () => {
    if (!engine) return;
    setDone({});
    setVersion({});
    setSaid(text);
    setDrafts(engine.parseUtterance(text));
  };
  const copySaid = async () => {
    try {
      await navigator.clipboard.writeText(said);
      toast.success("Copied. Nothing has been sent.");
    } catch {
      toast.error("Couldn't copy. You can select the text above and copy it yourself.");
    }
  };
  const open = (drafts ?? []).filter((d) => !done[d.id] && !d.hint?.rejected);

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Say or type what to log"
        description="Tell Chronicle what happened in your own words. It finds the diaries, fills in the forms and asks about anything missing. You check each one and tap Save."
      />

      <div className="grid gap-3">
        <label htmlFor="say" className="text-base font-medium">
          What do you want to log?
        </label>
        <Textarea
          id="say"
          className="min-h-24 text-base"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={`For example: "${EXAMPLES[0]}"`}
        />
        <div className="flex flex-wrap gap-2">
          {speech.supported && (
            <Button type="button" size="lg" variant={speech.listening ? "destructive" : "outline"} className="h-11 text-base" onClick={speech.listening ? speech.stop : speech.start}>
              {speech.listening ? (
                <>
                  <Loader2 className="animate-spin" /> Listening… tap to stop
                </>
              ) : (
                <>
                  <Mic /> Start talking
                </>
              )}
            </Button>
          )}
          <Button type="button" size="lg" className="h-11 text-base" onClick={run} disabled={!engine || !text.trim() || speech.listening}>
            {engine ? "Fill in the forms" : "Getting ready…"}
          </Button>
        </div>
        {speech.error && <p className="text-sm text-destructive">{speech.error}</p>}
        <p className="text-sm text-muted-foreground">
          {speech.supported
            ? "Chronicle works out what you mean on your device, with simple rules, not AI. Your browser turns speech into text: Chrome and Edge may send the sound to their own speech service to do that. Typing never leaves your device."
            : "Your browser can't turn speech into text here, so type instead. Chronicle works out what you mean on your device, with simple rules, not AI."}
        </p>
        <div className="flex flex-wrap gap-2" aria-label="Examples">
          {EXAMPLES.map((x) => (
            <button key={x} type="button" onClick={() => setText(x)} className="min-h-9 rounded-full border bg-card px-3 text-left text-sm hover:bg-accent">
              {x}
            </button>
          ))}
        </div>
      </div>

      {drafts && (
        <div className="mt-8 grid gap-6">
          {drafts.length === 0 ? (
            <div className="grid gap-3 rounded-2xl border border-dashed p-6 text-muted-foreground">
              <p>
                I couldn&apos;t find anything to log in that. Try saying what happened and how bad it was, like &ldquo;headache, about a 6&rdquo;, or pick a diary from the Log page.
              </p>
              <p className="text-sm">
                If you think it should have worked, you can copy what you said and email it to <Mail />. Remove anything you would rather not share first. Nothing is sent or stored unless you send it yourself.
              </p>
              <div>
                <Button type="button" variant="outline" className="h-11 text-base" onClick={copySaid}>
                  <Copy /> Copy what I said
                </Button>
              </div>
            </div>
          ) : (
            <>
              <h2 className="text-lg font-semibold">
                {drafts.length === 1 ? "Found 1 entry" : `Found ${drafts.length} entries`}
                {open.length !== drafts.length && <span className="font-normal text-muted-foreground"> · {drafts.length - open.length} saved or skipped</span>}
              </h2>
              <Question
                key={engine?.nextQuestion(open)?.question.field + (engine?.nextQuestion(open)?.draft.id ?? "")}
                engine={engine!}
                drafts={open}
                onAnswer={(draft, field, answer) => {
                  const updated = engine!.answerAll(drafts, draft, field, answer);
                  setDrafts(updated);
                  setVersion((v) => Object.fromEntries(updated.map((d) => [d.id, (v[d.id] ?? 0) + (d !== drafts.find((x) => x.id === d.id) ? 1 : 0)])));
                }}
              />
              {drafts.map((d) => {
                const tracker = TRACKER_MAP[d.tracker];
                if (d.hint?.rejected) return null;
                if (done[d.id]) {
                  return (
                    <p key={d.id} className="flex items-center gap-2 rounded-xl border bg-card p-3 text-sm">
                      <Check className="size-4 text-primary" /> {tracker.name} saved
                    </p>
                  );
                }
                return (
                  <section key={`${d.id}-${version[d.id] ?? 0}`} className="grid gap-4 rounded-2xl border bg-card p-4">
                    <header className="flex items-start gap-3">
                      <TrackerIcon tracker={tracker} />
                      <div className="min-w-0 flex-1">
                        <h3 className="font-semibold">{tracker.name}</h3>
                        <p className="text-sm text-muted-foreground">&ldquo;{d.source}&rdquo;</p>
                        <p className="text-sm">{describe(d)}</p>
                      </div>
                      <Button type="button" variant="ghost" size="sm" aria-label={`Skip ${tracker.name}`} onClick={() => setDone((x) => ({ ...x, [d.id]: true }))}>
                        <X /> Skip
                      </Button>
                    </header>
                    <TrackerForm
                      tracker={tracker}
                      start={{ values: d.values, at: d.at, allDay: d.allDay }}
                      onSaved={() => setDone((x) => ({ ...x, [d.id]: true }))}
                    />
                  </section>
                );
              })}
            </>
          )}
        </div>
      )}
    </div>
  );
}
