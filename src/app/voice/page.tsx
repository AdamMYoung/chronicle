"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, Mic, Square } from "lucide-react";
import { db, isLive } from "@/lib/db";
import { readableAll } from "@/lib/entry-shape";
import { useSpeech } from "@/features/voice/use-speech";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { PageHeader } from "@/components/tracker-ui";
import { SpeechConsent } from "@/features/voice/speech-consent";
import { VoiceFlow, newFlow, remaining, type Engine, type Flow } from "@/features/voice/voice-flow";

const EXAMPLES = [
  "Slept 5 hours, headache about a 6, took two paracetamol and had a coffee",
  "Tummy really bloated since lunch, had a cheese sandwich, energy about a 3",
  "Napped twice for 20 minutes, mood 5, left knee's a 7",
];

/** The dose last logged for each medicine, by lower-case name. */
async function lastDoses() {
  const rows = readableAll(await db.entries.where("type").equals("medication").filter(isLive).toArray());
  const out: Record<string, string> = {};
  for (const r of rows.sort((a, b) => a.at.localeCompare(b.at))) if (r.values.name && r.values.dose) out[String(r.values.name).trim().toLowerCase()] = String(r.values.dose);
  return out;
}

/** The parser, fetched when the page opens. A bad connection gets a few goes before anyone has to do anything. */
function useEngine() {
  const [engine, setEngine] = useState<Engine | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    let timer: ReturnType<typeof setTimeout>;
    const load = (go: number) => {
      import("@/features/voice/engine").then(
        (e) => live && setEngine(e),
        () => {
          if (!live) return;
          if (go >= 4) setFailed(true);
          else timer = setTimeout(() => load(go + 1), go * 700);
        },
      );
    };
    load(1);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, []);
  return { engine, failed };
}

export default function VoicePage() {
  const [text, setText] = useState("");
  const [flow, setFlow] = useState<Flow | null>(null);
  const [open, setOpen] = useState(false);
  /** The listening pop-up is up. */
  const [talking, setTalking] = useState(false);
  /** The words are ready and waiting to be read, for when the parser is still on its way. */
  const [wanted, setWanted] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);
  const { engine, failed } = useEngine();
  const speech = useSpeech(setText);

  // The pop-up only opens once the microphone has. Until then the page stays usable, so a browser that is slow, or asking a question, never locks anyone out.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- waits for the browser's microphone to open
    if (speech.listening) setTalking(true);
  }, [speech.listening]);
  const starting = speech.state === "starting";
  /** Typing instead of waiting: call off the microphone, or it would write over the words. */
  const write = (words: string) => {
    if (starting) speech.cancel();
    setText(words);
  };

  const read = useCallback(() => {
    setTalking(false);
    setWanted(true);
  }, []);
  useEffect(() => {
    if (!wanted || !engine) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the parser may arrive after the words do
    setWanted(false);
    if (!text.trim()) return;
    void lastDoses()
      .catch(() => ({}))
      .then((doses) => {
        engine.rememberDoses(doses);
        setFlow(newFlow(text, engine.parseUtterance(text)));
        setOpen(true);
      });
  }, [wanted, engine, text]);

  // "I'm done" closes the microphone; the words are read once it has shut, so the last few aren't lost.
  const finishing = useRef(false);
  useEffect(() => {
    if (speech.state !== "idle" || !finishing.current) return;
    finishing.current = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- waits for the browser's microphone to close
    if (text.trim()) read();
  }, [speech.state, text, read]);

  const talk = () => {
    finishing.current = false;
    // Straight from the tap: some phones only open the microphone then.
    speech.start(text);
  };
  const doneTalking = () => {
    if (speech.busy) {
      finishing.current = true;
      speech.stop();
    } else if (text.trim()) read();
  };
  const closeTalking = () => {
    finishing.current = false;
    speech.cancel();
    speech.decline();
    setTalking(false);
  };
  const waiting = flow && !open ? remaining(flow).length : 0;

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Say or type what to log"
        description="Get it all out in one go, in any order. Chronicle finds the diaries, asks about anything missing, then takes you through each entry to check and save."
      />

      <div className="grid gap-4">
        {waiting > 0 && (
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border-2 border-primary/40 bg-secondary/40 p-4">
            <p className="min-w-0 flex-1 font-medium">{waiting === 1 ? "1 entry still to check" : `${waiting} entries still to check`}</p>
            <Button type="button" className="h-11 text-base" onClick={() => setOpen(true)}>
              Carry on
            </Button>
            <Button type="button" variant="ghost" className="h-11 text-base" onClick={() => setFlow(null)}>
              Discard
            </Button>
          </div>
        )}

        {speech.supported && (
          <div className="grid gap-2">
            {speech.needsConsent && !talking ? (
              <SpeechConsent
                onYes={() => speech.allow(text)}
                onNo={() => {
                  speech.decline();
                  box.current?.focus();
                }}
              />
            ) : (
            <Button type="button" size="lg" variant={starting && !talking ? "outline" : "default"} className="h-16 w-full rounded-2xl text-lg" onClick={() => (starting ? speech.cancel() : talk())}>
              {starting && !talking ? (
                <>
                  <Loader2 className="size-6 animate-spin" /> Starting… Tap to cancel
                </>
              ) : (
                <>
                  <Mic className="size-6" /> Start talking
                </>
              )}
            </Button>
            )}
            <div aria-live="polite" className="grid gap-2 empty:hidden">
              {starting && !talking && speech.asking && <p className="text-sm text-muted-foreground">If your browser asks, choose Allow. It may ask more than once. You can type below instead at any time.</p>}
              {starting && !talking && speech.slow && (
                <Button type="button" variant="outline" className="h-11 text-base" onClick={() => speech.restart(text)}>
                  Nothing happening? Try again
                </Button>
              )}
              {!talking && speech.error && <p className="rounded-xl border border-destructive/40 p-3 text-base">{speech.error}</p>}
            </div>
          </div>
        )}

        <div className="grid gap-2">
          <label htmlFor="say" className="text-base font-medium">
            {speech.supported ? "Or type it" : "What do you want to log?"}
          </label>
          <Textarea ref={box} id="say" className="min-h-32 text-base" value={text} onChange={(e) => write(e.target.value)} placeholder={`For example: ${EXAMPLES[0]}`} />
          <Button type="button" size="lg" variant={speech.supported ? "outline" : "default"} className="h-12 text-base" onClick={() => (speech.cancel(), read())} disabled={!text.trim() || wanted}>
            {wanted ? (
              <>
                <Loader2 className="animate-spin" /> Getting ready…
              </>
            ) : (
              "Continue"
            )}
          </Button>
        </div>

        {failed && !engine && (
          <div role="alert" className="flex flex-wrap items-center gap-2 rounded-xl border border-destructive/40 p-3 text-sm">
            <p className="min-w-0 flex-1">Part of this page didn&apos;t load. Check your connection and reload. Copy anything you&apos;ve typed first.</p>
            <Button type="button" variant="outline" className="h-11" onClick={() => window.location.reload()}>
              Reload
            </Button>
          </div>
        )}

        <div className="grid gap-2">
          <p className="text-sm font-medium text-muted-foreground">Try an example</p>
          {EXAMPLES.map((x) => (
            <button key={x} type="button" onClick={() => write(x)} className="min-h-11 rounded-xl border bg-card px-3 py-2 text-left text-sm hover:bg-accent">
              {x}
            </button>
          ))}
        </div>

        <p className="text-sm text-muted-foreground">
          {speech.supported === false
            ? "Your browser can't turn speech into text here, so type instead, or use the microphone key on your phone's keyboard. Chronicle works out what you mean on your device, with simple rules, not AI."
            : "Chronicle works out what you mean on your device, with simple rules, not AI. Your browser turns speech into text, and may send the sound to its maker (Google, Apple or Microsoft) to do that. Typed words stay on your device."}
        </p>
      </div>

      <BottomSheet
        open={talking}
        onOpenChange={(o) => !o && closeTalking()}
        keepOnOutsideTap
        title={
          <span className="flex items-center gap-3">
            <span className={`grid size-12 shrink-0 place-items-center rounded-full ${speech.listening ? "bg-destructive/15 text-destructive motion-safe:animate-pulse" : "bg-muted text-muted-foreground"}`}>
              {speech.state === "starting" || speech.state === "stopping" ? <Loader2 className="size-6 animate-spin" /> : <Mic className="size-6" />}
            </span>
            <span className="text-xl" aria-live="polite">
              {!talking ? "Finishing…" : speech.state === "listening" ? "Listening" : speech.state === "starting" ? "Starting the microphone…" : speech.state === "stopping" ? "Finishing…" : speech.error ? "The microphone stopped" : "Paused"}
            </span>
          </span>
        }
        description={
          <span className="mt-2 block text-base empty:hidden">
            {speech.slow
              ? "This is taking a while. If your browser is asking, choose Allow. If not, tap Try again."
              : speech.asking
                ? "If your browser asks, choose Allow."
                : speech.state === "listening"
                  ? "Say everything that happened, in any order. Pauses are fine."
                  : talking && speech.state === "idle" && !speech.error
                    ? "Tap Keep talking to add more, or I'm done to carry on."
                    : ""}
          </span>
        }
      >
          {speech.error && (
            <p role="alert" className="text-sm text-destructive">
              {speech.error}
            </p>
          )}
          {speech.busy && !starting ? (
            <p className="max-h-[40dvh] min-h-24 overflow-y-auto rounded-xl border bg-card p-3 text-lg">{text || <span className="text-muted-foreground">Your words will show here.</span>}</p>
          ) : (
            <Textarea aria-label="What you said" className="max-h-[40dvh] min-h-24 text-lg" value={text} onChange={(e) => write(e.target.value)} placeholder="You can type here too." />
          )}
          {speech.needsConsent && talking && <SpeechConsent onYes={() => speech.allow(text)} onNo={speech.decline} />}
          <div className={`flex flex-wrap gap-2 ${talking ? "" : "invisible"}`}>
            {speech.slow && (
              <Button type="button" size="lg" variant="outline" className="h-12 flex-1 text-base" onClick={() => speech.restart(text)}>
                <Mic /> Try again
              </Button>
            )}
            {!speech.busy && !speech.needsConsent && (
              <Button type="button" size="lg" variant="outline" className="h-12 flex-1 text-base" onClick={() => speech.start(text)}>
                <Mic /> {speech.error ? "Try again" : "Keep talking"}
              </Button>
            )}
            <Button type="button" size="lg" className="h-12 flex-1 text-base" disabled={speech.state === "stopping" || (!text.trim() && !speech.busy)} onClick={doneTalking}>
              {speech.busy && <Square />} I&apos;m done
            </Button>
          </div>
      </BottomSheet>

      {flow && engine && (
        <VoiceFlow
          engine={engine}
          flow={flow}
          open={open}
          onFlow={setFlow}
          onClose={() => {
            setOpen(false);
            // Everything dealt with: clear the words, ready for next time.
            if (flow.drafts.length && !remaining(flow).length) {
              setText("");
              setFlow(null);
            }
          }}
          onAgain={(fresh) => {
            setOpen(false);
            setFlow(null);
            if (fresh) setText("");
            setTimeout(() => box.current?.focus(), 50);
          }}
        />
      )}
    </div>
  );
}
