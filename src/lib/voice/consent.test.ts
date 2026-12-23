import { afterEach, describe, expect, it, vi } from "vitest";
import { wipeAllData } from "@/lib/db";
import { SPEECH_CONSENT_KEY, clearSpeechConsent, giveSpeechConsent, hasSpeechConsent } from "./consent";

function memory() {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  clearSpeechConsent();
});

describe("speech consent", () => {
  it("is off until given, then remembered on the device", () => {
    const store = memory();
    expect(hasSpeechConsent(store)).toBe(false);
    giveSpeechConsent(store);
    expect(store.getItem(SPEECH_CONSENT_KEY)).toBe("yes");
    expect(hasSpeechConsent(store)).toBe(true);
  });

  it("lasts for the visit when storage is blocked", () => {
    giveSpeechConsent(undefined);
    expect(hasSpeechConsent(undefined)).toBe(true);
  });

  it("is cleared by deleting all data", async () => {
    const store = memory();
    vi.stubGlobal("localStorage", store);
    vi.stubGlobal("window", { localStorage: store });
    const { db } = await import("@/lib/db");
    vi.spyOn(db, "transaction").mockResolvedValue(undefined as never);
    giveSpeechConsent();
    await wipeAllData();
    expect(hasSpeechConsent()).toBe(false);
    expect(store.getItem(SPEECH_CONSENT_KEY)).toBeNull();
  });
});
