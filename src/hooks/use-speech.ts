"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** The parts of the browser's SpeechRecognition that we use (it isn't in TypeScript's DOM types). */
interface Recognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  processLocally?: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type RecognitionCtor = new () => Recognition;

function ctor(): RecognitionCtor | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

const MESSAGES: Record<string, string> = {
  "not-allowed": "Chronicle can't use the microphone. You can allow it in your browser's settings, or type instead.",
  "service-not-allowed": "This browser won't do speech to text here. You can type instead.",
  "no-speech": "I didn't hear anything. Try again, or type instead.",
  "audio-capture": "No microphone was found. You can type instead.",
  network: "Speech to text needs a connection in this browser. You can type instead.",
  "language-not-supported": "This browser can't do speech to text in English here. You can type instead.",
};

/**
 * Speech to text through the browser's own SpeechRecognition. Where it isn't
 * there (`supported` is false) the page offers typing only. The words go
 * straight to `onText`; nothing is sent by Chronicle.
 */
export function useSpeech(onText: (text: string, final: boolean) => void) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rec = useRef<Recognition | null>(null);
  const cb = useRef(onText);

  useEffect(() => {
    cb.current = onText;
  });
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser support is only known after hydration
    setSupported(!!ctor());
    return () => rec.current?.abort();
  }, []);

  const start = useCallback(() => {
    const Ctor = ctor();
    if (!Ctor) return;
    setError(null);
    const run = (local: boolean) => {
      const r = new Ctor();
      r.lang = "en-GB";
      r.interimResults = true;
      r.continuous = false;
      // Ask for on-device recognition where the browser offers it. If the language
      // pack isn't installed it refuses, and we fall back to the browser's usual engine.
      if (local && "processLocally" in r) r.processLocally = true;
      let retry = false;
      r.onresult = (e) => {
        let text = "";
        let final = false;
        for (let i = 0; i < e.results.length; i++) {
          text += e.results[i][0].transcript;
          final = e.results[i].isFinal;
        }
        cb.current(text, final);
      };
      r.onerror = (e) => {
        if (local && e.error === "language-not-supported") retry = true;
        else setError(MESSAGES[e.error] ?? "Speech to text stopped working. You can type instead.");
      };
      r.onend = () => {
        if (retry) run(false);
        else setListening(false);
      };
      rec.current = r;
      try {
        r.start();
        setListening(true);
      } catch {
        setListening(false);
      }
    };
    run(true);
  }, []);

  const stop = useCallback(() => rec.current?.stop(), []);
  return { supported, listening, error, start, stop };
}
