/**
 * Keeping the browser's speech recognition going. On its own it is fickle: it
 * can fail to start, stop at the first pause, stop without saying why, or
 * refuse because the last one hasn't quite finished. This wraps it so one tap
 * means "listen until I say stop": it retries, restarts after a pause, keeps
 * everything already heard, and always ends in a clear state.
 *
 * No React and no DOM here, so it can be tested with a pretend recogniser.
 */

/** The parts of the browser's SpeechRecognition that we use (it isn't in TypeScript's DOM types). */
export interface Recognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  processLocally?: boolean;
  onstart: (() => void) | null;
  onaudiostart: (() => void) | null;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string; message?: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
export type RecognitionCtor = new () => Recognition;

export type ListenState = "idle" | "starting" | "listening" | "stopping";
/** `speech-off`, `speech-blocked` and `mic-blocked` are device settings, which only Safari tells us about. */
export type ListenError = "blocked" | "mic-blocked" | "speech-off" | "speech-blocked" | "unavailable" | "no-mic" | "nothing-heard" | "network" | "language" | "did-not-start" | "stopped" | "needs-consent";

export interface ListenOptions {
  /** Is recognition on the device ready to use? If not, the browser's usual engine is used from the start. */
  local?: () => boolean;
  /** May the sound leave the device? Asked before any engine that isn't on the device opens the microphone. */
  mayGoOnline?: () => boolean;
  /** "prompt" means the browser is about to ask, so a slow start is the person reading the question. */
  permission?: () => "granted" | "denied" | "prompt" | "unknown";
  /**
   * Safari asks up to three questions (speech, microphone, then this site), and
   * the permission above only covers one of them. So a slow start may still be
   * a question on screen, even when it says "granted".
   */
  asksMore?: () => boolean;
  /** One long session, or a string of short ones (Android repeats itself in long ones). */
  continuous?: boolean;
  /** Finish at the first pause: for a short answer, not a long story. */
  once?: () => boolean;
  onState: (s: ListenState) => void;
  onText: (text: string) => void;
  onError: (e: ListenError) => void;
}

/** How long to wait for the microphone to open before trying again, when nobody is being asked anything. */
export const START_WAIT = 4000;
/** When a question may be on screen, wait once for this long: trying again would throw away the answer. */
export const ASK_WAIT = 60_000;
/** After an error, how long to wait for the browser to say it has ended. Safari doesn't when it refuses to start. */
export const END_WAIT = 400;
const MAX_TRIES = 3;
/** This many silent spells in a row and we stop, rather than leave the microphone open. */
const MAX_SILENT = 2;
const STOP_WAIT = 1500;

const tidyText = (s: string) => s.replace(/\s+/g, " ").trim();
const plain = (s: string) => tidyText(s.toLowerCase().replace(/[.,!?]/g, ""));

/**
 * Join pieces of speech. Some phones send the whole sentence again each time it
 * grows ("had", "had two", "had two coffees"), so a piece that starts with the
 * one before it replaces it.
 */
export function joinPieces(pieces: string[]): string {
  const out: string[] = [];
  for (const p of pieces.map(tidyText).filter(Boolean)) {
    const last = out.at(-1);
    const [a, b] = [last === undefined ? "" : plain(last), plain(p)];
    if (last !== undefined && a && (b === a || b.startsWith(`${a} `)) && b.split(" ").length > 1) out[out.length - 1] = p;
    else out.push(p);
  }
  return out.join(" ");
}

/** Only one microphone session at a time across the whole page. */
let active: Listener | null = null;

export class Listener {
  private rec: Recognition | null = null;
  private state: ListenState = "idle";
  private wanted = false;
  private tries = 0;
  private silent = 0;
  private quickEnds = 0;
  private everListened = false;
  /** The microphone has opened before, so every question has been answered. */
  private openedBefore = false;
  private useLocal = false;
  private lang = "en-GB";
  /** Text from sessions already finished. */
  private kept: string[] = [];
  private current = "";
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor(
    private readonly Ctor: RecognitionCtor,
    private readonly o: ListenOptions,
  ) {}

  get text() {
    return joinPieces([...this.kept, this.current]);
  }

  get isListening() {
    return this.state === "listening";
  }

  /** Call straight from the tap: some browsers only open the microphone then. */
  start(already = "") {
    if (this.state === "starting" || this.state === "listening") return;
    if (active && active !== this) active.cancel();
    // eslint-disable-next-line @typescript-eslint/no-this-alias -- the one session allowed on the page
    active = this;
    this.drop();
    this.kept = already.trim() ? [already.trim()] : [];
    this.current = "";
    this.wanted = true;
    this.tries = this.silent = this.quickEnds = 0;
    this.everListened = false;
    this.lang = "en-GB";
    this.useLocal = !!this.o.local?.();
    this.set("starting");
    this.open();
  }

  /** The browser is taking too long: begin again from a new tap. */
  restart(already = "") {
    this.cancel();
    this.start(already);
  }

  /** Finish and keep what was heard. */
  stop() {
    if (this.state === "idle") return;
    this.wanted = false;
    clearTimeout(this.timer);
    if (!this.rec) return this.finish();
    this.set("stopping");
    // Some browsers never say they have ended.
    this.timer = setTimeout(() => this.finish(), STOP_WAIT);
    try {
      this.rec.stop();
    } catch {
      this.finish();
    }
  }

  /** Close the microphone now, for leaving the page or starting somewhere else. */
  cancel() {
    if (this.state === "idle" && !this.rec) return;
    this.wanted = false;
    this.finish();
  }

  private set(s: ListenState) {
    if (this.state === s) return;
    this.state = s;
    this.o.onState(s);
  }

  /** Let go of the current recogniser so nothing it says later is listened to. */
  private drop() {
    clearTimeout(this.timer);
    const r = this.rec;
    this.rec = null;
    if (!r) return;
    r.onstart = r.onaudiostart = r.onresult = r.onerror = r.onend = null;
    try {
      r.abort();
    } catch {
      /* it had already gone */
    }
  }

  private keep() {
    if (this.current) this.kept.push(this.current);
    this.current = "";
  }

  private finish(error?: ListenError) {
    this.wanted = false;
    this.drop();
    this.keep();
    if (active === this) active = null;
    this.set("idle");
    if (error) this.o.onError(error);
  }

  /** Try again after a moment, or give up with this error after a few goes. */
  private again(error: ListenError, wait = 300) {
    this.drop();
    this.keep();
    if (!this.wanted) return this.finish();
    if (++this.tries >= MAX_TRIES) return this.finish(error);
    this.timer = setTimeout(() => this.open(), wait * this.tries);
  }

  private opened() {
    if (this.state !== "starting" && this.state !== "listening") return;
    clearTimeout(this.timer);
    this.everListened = this.openedBefore = true;
    this.set("listening");
  }

  private open() {
    if (!this.wanted) return this.finish();
    let r: Recognition;
    try {
      r = new this.Ctor();
    } catch {
      return this.finish("unavailable");
    }
    this.rec = r;
    r.lang = this.lang;
    r.interimResults = true;
    r.continuous = this.o.continuous ?? true;
    if (this.useLocal && "processLocally" in r) r.processLocally = true;
    // Every way into the usual engine comes through here, including falling back from the device.
    else if (this.o.mayGoOnline && !this.o.mayGoOnline()) return this.finish("needs-consent");
    const openedAt = Date.now();
    let heard = false;
    let problem: string | null = null;
    let detail = "";
    const over = () => {
      if (this.rec !== r) return;
      this.drop();
      this.keep();
      if (!this.wanted) return this.finish();
      this.ended(problem, heard, Date.now() - openedAt, detail);
    };

    r.onstart = r.onaudiostart = () => this.opened();
    r.onresult = (e) => {
      this.opened();
      heard = true;
      this.tries = this.silent = this.quickEnds = 0;
      const pieces: string[] = [];
      for (let i = 0; i < e.results.length; i++) pieces.push(e.results[i][0].transcript);
      this.current = joinPieces(pieces);
      this.o.onText(this.text);
    };
    r.onerror = (e) => {
      if (this.rec !== r) return;
      problem = e.error;
      detail = e.message ?? "";
      // Safari sends an error and nothing else when it won't start, so don't count on onend.
      clearTimeout(this.timer);
      this.timer = setTimeout(over, END_WAIT);
    };
    r.onend = over;

    clearTimeout(this.timer);
    const asking = !this.openedBefore && (this.o.permission?.() !== "granted" || !!this.o.asksMore?.());
    this.timer = asking ? setTimeout(() => this.finish("did-not-start"), ASK_WAIT) : setTimeout(() => this.again("did-not-start"), START_WAIT);
    try {
      r.start();
    } catch {
      // The last session is still closing.
      this.again("did-not-start", 250);
    }
  }

  /** The browser stopped listening without being asked to. */
  private ended(problem: string | null, heard: boolean, lasted: number, detail: string) {
    if (this.useLocal && problem && problem !== "no-speech" && problem !== "aborted" && problem !== "not-allowed") {
      // On-device recognition let us down: use the browser's usual engine, if that is allowed.
      this.useLocal = false;
      return this.open();
    }
    switch (problem) {
      case "not-allowed":
      case "service-not-allowed":
        // After a pause some phones want a new tap. Keep what was heard and stop, with no scare.
        if (this.everListened && this.kept.length) return this.finish();
        // Safari's own wording says which setting is in the way (SpeechRecognitionPermissionManager.cpp in WebKit).
        if (/not visible/i.test(detail)) return this.finish("did-not-start");
        if (/microphone permission/i.test(detail)) return this.finish("mic-blocked");
        if (/service permission/i.test(detail)) return this.finish("speech-blocked");
        if (/service is not available/i.test(detail)) {
          // Either Dictation is off, or it is only missing British English.
          if (this.lang === "en-GB") {
            this.lang = "en-US";
            return this.open();
          }
          return this.finish("speech-off");
        }
        return this.finish(problem === "not-allowed" ? "blocked" : "unavailable");
      case "audio-capture":
        return this.again("no-mic");
      case "language-not-supported":
        if (this.lang === "en-GB") {
          this.lang = "en-US";
          return this.open();
        }
        return this.finish("language");
      case "network":
        return this.again("network", 600);
      case "no-speech":
        if (++this.silent >= MAX_SILENT) return this.finish(this.kept.length ? undefined : "nothing-heard");
        return this.open();
      case null:
      case "aborted":
        break;
      default:
        return this.again("stopped");
    }
    if (heard && this.o.once?.()) return this.finish();
    // A pause for breath: carry on. Ending at once, over and over, is a fault.
    if (!heard && lasted < 1000) {
      if (++this.quickEnds >= MAX_TRIES) return this.finish(this.kept.length ? undefined : "stopped");
      this.timer = setTimeout(() => this.open(), 250 * this.quickEnds);
      return;
    }
    if (!heard && ++this.silent >= MAX_SILENT) return this.finish(this.kept.length ? undefined : "nothing-heard");
    this.timer = setTimeout(() => this.open(), 100);
  }
}
