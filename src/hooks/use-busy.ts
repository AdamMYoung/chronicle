"use client";

import { useState } from "react";
import { toast } from "sonner";

/** Run one slow thing at a time, saying which, and show what went wrong if it fails. */
export function useBusy() {
  const [busy, setBusy] = useState<string | null>(null);
  const run = async (key: string, fn: () => Promise<void>) => {
    setBusy(key);
    try {
      await fn();
    } catch (e) {
      if ((e as Error).name !== "AbortError") toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  };
  return { busy, run };
}

