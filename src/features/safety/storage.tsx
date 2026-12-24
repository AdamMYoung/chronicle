"use client";

import { useEffect, useState } from "react";
import { onDiaryChange } from "@/lib/changes";
import { getSetting, setSetting } from "@/lib/db";

/** Whether the browser has promised not to clear the diary. Undefined where it can't say. */
async function isKept(): Promise<boolean | undefined> {
  try {
    return await navigator.storage?.persisted?.();
  } catch {
    return undefined;
  }
}

export async function askToKeep(): Promise<boolean | undefined> {
  try {
    return await navigator.storage?.persist?.();
  } catch {
    return undefined;
  }
}

/**
 * Asks the browser, once, to keep the diary when space runs low. It waits for
 * the first save, because some browsers show a question and there is nothing
 * to keep before that.
 */
export function KeepStorage() {
  useEffect(
    () =>
      onDiaryChange(() => {
        void (async () => {
          if (await getSetting("storageAsked")) return;
          await setSetting("storageAsked", true);
          await askToKeep();
        })();
      }),
    [],
  );
  return null;
}

export function useStorageKept() {
  const [kept, setKept] = useState<boolean | undefined>();
  useEffect(() => {
    let live = true;
    void isKept().then((k) => live && setKept(k));
    return () => {
      live = false;
    };
  }, []);
  return { kept, ask: async () => setKept(await askToKeep()) };
}
