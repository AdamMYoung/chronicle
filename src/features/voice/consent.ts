/**
 * Some browsers turn speech into text by sending the sound to their maker. The
 * microphone only opens that way after a yes, remembered on this device only.
 */
import { onWipe } from "@/lib/changes";

export const SPEECH_CONSENT_KEY = "chronicle.speech-consent";

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** For when storage is blocked: the yes then lasts until the page is closed. */
let forNow = false;

/** localStorage, or nothing where the browser blocks it. It is read inside a tap, so it can't be async. */
function device(): Store | undefined {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}

export function hasSpeechConsent(store = device()) {
  try {
    return store?.getItem(SPEECH_CONSENT_KEY) === "yes" || (!store && forNow);
  } catch {
    return forNow;
  }
}

export function giveSpeechConsent(store = device()) {
  forNow = true;
  try {
    store?.setItem(SPEECH_CONSENT_KEY, "yes");
  } catch {
    // Storage is full or blocked: remembered for now only.
  }
}

onWipe(() => clearSpeechConsent());

export function clearSpeechConsent(store = device()) {
  forNow = false;
  try {
    store?.removeItem(SPEECH_CONSENT_KEY);
  } catch {
    // Storage blocked: nothing was saved there.
  }
}
