"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { giveSpeechConsent, hasSpeechConsent } from "@/lib/voice/consent";
import { Listener, type ListenError, type ListenState, type RecognitionCtor } from "@/lib/voice/listen";

type LocalCheck = { available?: (o: { langs: string[]; processLocally: boolean }) => Promise<string> };

function ctor(): (RecognitionCtor & LocalCheck) | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

const KEYBOARD = "You can type instead, or use the microphone key on your phone's keyboard.";
/** Where to find a setting on this device. Safari only, so it is an iPhone, an iPad or a Mac. */
function settings(iphone: string, mac: string) {
  if (typeof navigator === "undefined") return iphone;
  // An iPad says it is a Mac, but a Mac has no touch screen.
  return /mac/i.test(navigator.userAgent) && !/iphone|ipad/i.test(navigator.userAgent) && navigator.maxTouchPoints < 2 ? mac : iphone;
}
const MESSAGES: Record<Exclude<ListenError, "needs-consent">, string | (() => string)> = {
  "speech-off": () =>
    `Speech to text is turned off on this device. To turn it on, open ${settings("Settings, then General, then Keyboard, and turn on Enable Dictation", "System Settings, then Keyboard, and turn on Dictation")}. Then come back and try again. You can also type instead.`,
  "speech-blocked": () =>
    `Your browser isn't allowed to use speech recognition. To allow it, open ${settings("Settings", "System Settings")}, then Privacy & Security, then Speech Recognition, and turn it on for your browser. Then reload this page. You can also type instead.`,
  "mic-blocked": () =>
    `Your browser isn't allowed to use the microphone. To allow it, open ${settings("Settings", "System Settings")}, then Privacy & Security, then Microphone, and turn it on for your browser. Then reload this page. You can also type instead.`,
  blocked: `Chronicle isn't allowed to use the microphone. You can allow it in your browser's settings for this site, then reload this page. ${KEYBOARD}`,
  unavailable: `This browser won't do speech to text here. ${KEYBOARD}`,
  "no-mic": `No microphone was found, or another app is using it. ${KEYBOARD}`,
  "nothing-heard": "I didn't hear anything. Tap the microphone to try again, or type instead.",
  network: `Speech to text needs a connection in this browser, and it couldn't get through. ${KEYBOARD}`,
  language: `This browser can't do speech to text in English here. ${KEYBOARD}`,
  "did-not-start": `The microphone didn't start. Tap to try again. ${KEYBOARD}`,
  stopped: `Speech to text stopped working. Tap to try again. ${KEYBOARD}`,
};

/** Found out before anyone taps, so a tap can open the microphone straight away. */
let localReady = false;
let checked = false;
let permission: "granted" | "denied" | "prompt" | "unknown" = "unknown";

function checkAhead() {
  if (checked) return;
  checked = true;
  const C = ctor();
  void C?.available?.({ langs: ["en-GB"], processLocally: true })
    .then((s) => {
      localReady = s === "available";
    })
    .catch(() => {});
  void navigator.permissions
    ?.query({ name: "microphone" as PermissionName })
    .then((p) => {
      permission = p.state;
      p.onchange = () => {
        permission = p.state;
      };
    })
    .catch(() => {});
}

/**
 * Speech to text through the browser's own SpeechRecognition (see
 * lib/voice/listen.ts for the retrying). Where it isn't there (`supported` is
 * false) the page offers typing only. The words go straight to `onText`;
 * nothing is sent by Chronicle.
 */
export function useSpeech(onText: (text: string) => void, { once = false }: { /** Stop at the first pause, for a short answer. */ once?: boolean } = {}) {
  const [supported, setSupported] = useState<boolean | null>(null);
  const [state, setState] = useState<ListenState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const [slow, setSlow] = useState(false);
  /** Waiting for a yes before the sound may leave the device. */
  const [needsConsent, setNeedsConsent] = useState(false);
  const listener = useRef<Listener | null>(null);
  const cb = useRef(onText);

  useEffect(() => {
    cb.current = onText;
  });
  useEffect(() => {
    const C = ctor();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser support is only known after hydration
    setSupported(!!C);
    if (!C) return;
    checkAhead();
    const l = new Listener(C, {
      local: () => localReady,
      mayGoOnline: () => hasSpeechConsent(),
      permission: () => permission,
      // Every browser on an iPhone is Safari underneath, and says Apple here.
      asksMore: () => /apple/i.test(navigator.vendor),
      once: () => once,
      // Android sends the whole sentence again and again in one long session, so use short ones there.
      continuous: !once && !/android/i.test(navigator.userAgent),
      onState: setState,
      onText: (t) => cb.current(t),
      onError: (e) => {
        if (e === "needs-consent") {
          // On-device recognition failed, so go straight to the usual engine once allowed.
          localReady = false;
          setNeedsConsent(true);
          return;
        }
        const m = MESSAGES[e];
        setError(typeof m === "string" ? m : m());
      },
    });
    listener.current = l;
    // Never leave the microphone open in a tab nobody is looking at.
    const hide = () => document.hidden && l.isListening && l.stop();
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      l.cancel();
      listener.current = null;
    };
  }, [once]);

  /** `already` is what is in the box, so talking adds to it. False if it has to ask first. */
  const start = useCallback((already = "") => {
    setError(null);
    const ask = !localReady && !hasSpeechConsent();
    setNeedsConsent(ask);
    if (ask) return false;
    setAsking(permission !== "granted" || /apple/i.test(navigator.vendor));
    listener.current?.start(already);
    return true;
  }, []);
  /** The yes. Call straight from the tap, so the microphone can open. */
  const allow = useCallback(
    (already = "") => {
      giveSpeechConsent();
      start(already);
    },
    [start],
  );
  const decline = useCallback(() => setNeedsConsent(false), []);
  useEffect(() => {
    if (state !== "starting") return;
    const t = setTimeout(() => setSlow(true), 5000);
    return () => {
      clearTimeout(t);
      setSlow(false);
    };
  }, [state]);
  const restart = useCallback((already = "") => listener.current?.restart(already), []);
  const stop = useCallback(() => listener.current?.stop(), []);
  const cancel = useCallback(() => listener.current?.cancel(), []);
  return {
    /** null until the page has loaded. */
    supported,
    state,
    listening: state === "listening",
    busy: state !== "idle",
    /** The browser may be showing its "allow the microphone?" question. */
    asking: asking && state === "starting",
    /** Still not open after a few seconds, so offer another go. */
    slow: slow && state === "starting",
    error,
    needsConsent,
    allow,
    decline,
    start,
    restart,
    stop,
    cancel,
  };
}
