"use client";

import { useEffect, useReducer, useSyncExternalStore } from "react";
import { hasValidToken, subscribeToken, tokenExpiresAt } from "@/lib/sync/google-drive";

/** Whether Chronicle currently holds a usable Google Drive token. */
export function useDriveAccess() {
  const valid = useSyncExternalStore(subscribeToken, hasValidToken, () => false);
  const [, rerender] = useReducer((n: number) => n + 1, 0);
  // The token expires silently, so re-check when it's due to.
  useEffect(() => {
    if (!valid) return;
    const ms = tokenExpiresAt() - Date.now();
    const t = setTimeout(rerender, Math.max(1000, ms));
    return () => clearTimeout(t);
  }, [valid]);
  return valid && hasValidToken();
}
