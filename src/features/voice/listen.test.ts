import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ASK_WAIT, END_WAIT, Listener, START_WAIT, joinPieces, type ListenError, type ListenOptions, type ListenState, type Recognition } from "./listen";

/** A pretend recogniser. Each test says how each one that gets made should behave. */
class Fake implements Recognition {
  static made: Fake[] = [];
  static onStart: ((f: Fake, n: number) => void) | null = null;
  lang = "";
  interimResults = false;
  continuous = false;
  processLocally = false;
  onstart: Recognition["onstart"] = null;
  onaudiostart: Recognition["onaudiostart"] = null;
  onresult: Recognition["onresult"] = null;
  onerror: Recognition["onerror"] = null;
  onend: Recognition["onend"] = null;
  aborted = false;
  constructor() {
    Fake.made.push(this);
  }
  start() {
    Fake.onStart?.(this, Fake.made.length);
  }
  stop() {
    this.onend?.();
  }
  abort() {
    this.aborted = true;
  }
  hear(...pieces: string[]) {
    this.onresult?.({ results: pieces.map((transcript) => Object.assign([{ transcript }], { isFinal: true })) });
  }
  fail(error: string) {
    this.onerror?.({ error });
    this.onend?.();
  }
}
const opens = (f: Fake) => f.onstart?.();
const last = () => Fake.made.at(-1)!;

function setup(over: Partial<ListenOptions> = {}) {
  const states: ListenState[] = [];
  const errors: ListenError[] = [];
  let text = "";
  const l = new Listener(Fake, { onState: (s) => states.push(s), onText: (t) => (text = t), onError: (e) => errors.push(e), permission: () => "granted", ...over });
  return { l, states, errors, text: () => text };
}

beforeEach(() => {
  vi.useFakeTimers();
  Fake.made = [];
  Fake.onStart = opens;
});
afterEach(() => {
  vi.useRealTimers();
});

describe("starting", () => {
  it("only says it is listening once the microphone is really open", () => {
    Fake.onStart = null;
    const { l, states } = setup();
    l.start();
    expect(states).toEqual(["starting"]);
    last().onstart?.();
    expect(states).toEqual(["starting", "listening"]);
    l.cancel();
  });

  it("tries again by itself when the browser never opens the microphone", () => {
    Fake.onStart = (f, n) => n === 2 && opens(f);
    const { l, states, errors } = setup();
    l.start();
    vi.advanceTimersByTime(START_WAIT + 400);
    expect(Fake.made).toHaveLength(2);
    expect(Fake.made[0].aborted).toBe(true);
    expect(states.at(-1)).toBe("listening");
    expect(errors).toEqual([]);
    l.cancel();
  });

  it("gives up with a clear message after three goes", () => {
    Fake.onStart = null;
    const { l, states, errors } = setup();
    l.start();
    vi.advanceTimersByTime(20_000);
    expect(Fake.made).toHaveLength(3);
    expect(errors).toEqual(["did-not-start"]);
    expect(states.at(-1)).toBe("idle");
  });

  it("waits while the person is reading the permission question", () => {
    Fake.onStart = null;
    const { l, errors } = setup({ permission: () => "prompt" });
    l.start();
    vi.advanceTimersByTime(ASK_WAIT - 1000);
    expect(Fake.made).toHaveLength(1);
    expect(Fake.made[0].aborted).toBe(false);
    expect(errors).toEqual([]);
    last().onstart?.();
    expect(l.isListening).toBe(true);
    l.cancel();
  });

  it("copes when start() throws because the last session is still closing", () => {
    Fake.onStart = (f, n) => {
      if (n === 1) throw new Error("InvalidStateError");
      opens(f);
    };
    const { l, states } = setup();
    l.start();
    vi.advanceTimersByTime(300);
    expect(states.at(-1)).toBe("listening");
    l.cancel();
  });

  it("a double tap starts one session, not two", () => {
    const { l } = setup();
    l.start();
    l.start();
    expect(Fake.made).toHaveLength(1);
    l.cancel();
  });

  it("closes the microphone somewhere else on the page first", () => {
    const a = setup();
    const b = setup();
    a.l.start();
    b.l.start();
    expect(a.states.at(-1)).toBe("idle");
    expect(Fake.made[0].aborted).toBe(true);
    expect(b.states.at(-1)).toBe("listening");
    b.l.cancel();
  });

  it("a new tap can begin again when the browser is stuck", () => {
    Fake.onStart = (f, n) => n === 2 && opens(f);
    const { l, states } = setup({ permission: () => "prompt" });
    l.start("slept 5 hours");
    l.restart("slept 5 hours");
    expect(states.at(-1)).toBe("listening");
    expect(l.text).toBe("slept 5 hours");
    l.cancel();
  });

  it("can start again after an error", () => {
    const { l, states, errors } = setup();
    l.start();
    last().fail("not-allowed");
    expect(errors).toEqual(["blocked"]);
    l.start();
    expect(states.at(-1)).toBe("listening");
    l.cancel();
  });
});

describe("Safari", () => {
  /** Safari's refusals: an error, and never an end. */
  const refuse = (error: string, message: string) => (f: Fake) => f.onerror?.({ error, message });
  const safari = { asksMore: () => true };

  it.each([
    ["service-not-allowed", "Speech recognition service is not available", "speech-off"],
    ["service-not-allowed", "Speech recognition service permission check has failed", "speech-blocked"],
    ["not-allowed", "Microphone permission check has failed", "mic-blocked"],
    ["not-allowed", "User permission check has failed", "blocked"],
    ["not-allowed", "Page is not visible to user", "did-not-start"],
  ])("says what is wrong at once: %s, %s", (error, message, expected) => {
    Fake.onStart = refuse(error, message);
    const { l, states, errors } = setup(safari);
    l.start();
    vi.advanceTimersByTime(END_WAIT * 2 + 10);
    expect(errors).toEqual([expected]);
    expect(states.at(-1)).toBe("idle");
  });

  it("uses American English when British English isn't on the device", () => {
    Fake.onStart = (f) => (f.lang === "en-GB" ? refuse("service-not-allowed", "Speech recognition service is not available")(f) : opens(f));
    const { l, errors } = setup(safari);
    l.start();
    vi.advanceTimersByTime(END_WAIT);
    expect(l.isListening).toBe(true);
    expect(errors).toEqual([]);
    l.cancel();
  });

  it("leaves a question on screen alone, even if the microphone itself is allowed", () => {
    Fake.onStart = null;
    const { l } = setup(safari);
    l.start();
    vi.advanceTimersByTime(30_000);
    expect(Fake.made).toHaveLength(1);
    expect(Fake.made[0].aborted).toBe(false);
    last().onstart?.();
    expect(l.isListening).toBe(true);
    l.cancel();
  });

  it("does not wait for ever", () => {
    Fake.onStart = null;
    const { l, states, errors } = setup(safari);
    l.start();
    vi.advanceTimersByTime(ASK_WAIT);
    expect(errors).toEqual(["did-not-start"]);
    expect(states.at(-1)).toBe("idle");
  });
});

describe("on-device recognition", () => {
  it("is only asked for when it is ready", () => {
    const { l } = setup({ local: () => false });
    l.start();
    expect(last().processLocally).toBe(false);
    l.cancel();
  });
  it("falls back to the usual engine if it fails", () => {
    const { l, errors, states } = setup({ local: () => true });
    l.start();
    expect(last().processLocally).toBe(true);
    last().fail("language-not-supported");
    expect(last().processLocally).toBe(false);
    expect(states.at(-1)).toBe("listening");
    expect(errors).toEqual([]);
    l.cancel();
  });
});

describe("sound leaving the device", () => {
  it("does not open the microphone with the usual engine without a yes", () => {
    let started = 0;
    Fake.onStart = () => started++;
    const { l, states, errors } = setup({ mayGoOnline: () => false });
    l.start();
    expect(started).toBe(0);
    expect(errors).toEqual(["needs-consent"]);
    expect(states.at(-1)).toBe("idle");
  });

  it("needs no yes on the device", () => {
    const { l, states, errors } = setup({ local: () => true, mayGoOnline: () => false });
    l.start();
    expect(last().processLocally).toBe(true);
    expect(states.at(-1)).toBe("listening");
    expect(errors).toEqual([]);
    l.cancel();
  });

  it("does not fall back from the device to the usual engine without a yes", () => {
    let started = 0;
    Fake.onStart = (f) => (started++, opens(f));
    const { l, errors, states } = setup({ local: () => true, mayGoOnline: () => false });
    l.start();
    last().fail("language-not-supported");
    expect(started).toBe(1);
    expect(errors).toEqual(["needs-consent"]);
    expect(states.at(-1)).toBe("idle");
  });

  it("opens from the tap that gave the yes", () => {
    let yes = false;
    let started = 0;
    Fake.onStart = (f) => (started++, opens(f));
    const { l } = setup({ mayGoOnline: () => yes });
    l.start();
    yes = true;
    l.start();
    // No timers have run: start() was called inside start itself.
    expect(started).toBe(1);
    expect(l.isListening).toBe(true);
    l.cancel();
  });

  it("asks when the device can't be told to keep the sound to itself", () => {
    class Old extends Fake {
      constructor() {
        super();
        delete (this as { processLocally?: boolean }).processLocally;
      }
    }
    const errors: ListenError[] = [];
    const l = new Listener(Old, { local: () => true, mayGoOnline: () => false, onState: () => {}, onText: () => {}, onError: (e) => errors.push(e) });
    l.start();
    expect(errors).toEqual(["needs-consent"]);
  });
});

describe("carrying on", () => {
  it("keeps listening through pauses and keeps everything said", () => {
    const { l, text, errors } = setup();
    l.start();
    last().hear("slept 5 hours");
    last().onend?.();
    vi.advanceTimersByTime(200);
    last().hear("headache about a 6");
    last().onend?.();
    vi.advanceTimersByTime(200);
    last().hear("took paracetamol");
    l.stop();
    expect(text()).toBe("slept 5 hours headache about a 6 took paracetamol");
    expect(errors).toEqual([]);
  });

  it("adds to what was already typed", () => {
    const { l, text } = setup();
    l.start("slept 5 hours,");
    last().hear("and a headache");
    expect(text()).toBe("slept 5 hours, and a headache");
    l.cancel();
  });

  it("keeps words that were heard but never marked final", () => {
    const { l } = setup();
    l.start();
    last().onresult?.({ results: [Object.assign([{ transcript: "two coffees" }], { isFinal: false })] });
    l.stop();
    expect(l.text).toBe("two coffees");
  });

  it("stops quietly after a long silence when something was heard", () => {
    const { l, states, errors } = setup();
    l.start();
    last().hear("two coffees");
    last().fail("no-speech");
    last().fail("no-speech");
    expect(states.at(-1)).toBe("idle");
    expect(errors).toEqual([]);
  });

  it("says so when nothing was heard at all", () => {
    const { l, errors } = setup();
    l.start();
    last().fail("no-speech");
    last().fail("no-speech");
    expect(errors).toEqual(["nothing-heard"]);
  });

  it("retries a network blip, then says what is wrong", () => {
    const { l, errors } = setup();
    l.start();
    last().fail("network");
    vi.advanceTimersByTime(700);
    expect(Fake.made).toHaveLength(2);
    last().fail("network");
    vi.advanceTimersByTime(1300);
    last().fail("network");
    expect(errors).toEqual(["network"]);
  });

  it("does not loop for ever when the browser ends at once each time", () => {
    Fake.onStart = (f) => {
      opens(f);
      f.onend?.();
    };
    const { l, states, errors } = setup();
    l.start();
    vi.advanceTimersByTime(10_000);
    expect(Fake.made.length).toBeLessThanOrEqual(4);
    expect(errors).toEqual(["stopped"]);
    expect(states.at(-1)).toBe("idle");
  });

  it("a phone that wants a new tap after a pause keeps the words and shows no error", () => {
    const { l, errors } = setup();
    l.start();
    last().hear("slept 5 hours");
    Fake.onStart = null;
    last().onend?.();
    vi.advanceTimersByTime(200);
    last().fail("not-allowed");
    expect(l.text).toBe("slept 5 hours");
    expect(errors).toEqual([]);
  });
});

describe("a short answer", () => {
  it("finishes at the first pause", () => {
    const { l, states, text } = setup({ once: () => true });
    l.start();
    last().hear("about a six");
    last().onend?.();
    expect(states.at(-1)).toBe("idle");
    expect(text()).toBe("about a six");
  });
});

describe("stopping", () => {
  it("ends even if the browser never says it has", () => {
    const { l, states } = setup();
    l.start();
    last().stop = () => {};
    l.stop();
    expect(states.at(-1)).toBe("stopping");
    vi.advanceTimersByTime(2000);
    expect(states.at(-1)).toBe("idle");
  });
  it("ignores anything a dropped recogniser says later", () => {
    const { l, text } = setup();
    l.start();
    const old = last();
    const late = old.onresult;
    l.cancel();
    expect(old.onresult).toBeNull();
    expect(late).not.toBeNull();
    expect(text()).toBe("");
  });
});

describe("joining pieces", () => {
  it("does not repeat a sentence the phone sends again as it grows", () => {
    expect(joinPieces(["had", "had two", "had two coffees"])).toBe("had two coffees");
    expect(joinPieces(["had two coffees", "and a tea"])).toBe("had two coffees and a tea");
    expect(joinPieces(["Slept 5 hours.", "Slept 5 hours and a nap"])).toBe("Slept 5 hours and a nap");
  });
});
