"use client";

import { useEffect, useState } from "react";
import { CloudUpload, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { useSetting, usePendingChanges } from "@/hooks/use-data";
import { useDriveAccess } from "./use-drive";
import { flushAutoSync, preloadGis, scheduleAutoSync, syncNow } from "./google-drive";
import { skippedNote } from "./snapshot";
import { onDiaryChange } from "@/lib/changes";
import { Button } from "@/components/ui/button";

/**
 * Background behaviour for Google Drive sync. Renders nothing.
 * - Pushes changes a few seconds after they are saved.
 * - Loads Google's sign-in script early, so a tap on "Sync" can open the popup.
 * - When the person switches away from or closes the app, pushes any waiting
 *   changes, as long as Chronicle still holds a valid token.
 */
export function DriveAutoSync() {
  const [connected] = useSetting("driveConnected");

  useEffect(() => onDiaryChange(scheduleAutoSync), []);

  useEffect(() => {
    if (!connected) return;
    preloadGis();
    const onHide = () => {
      if (document.visibilityState === "hidden") void flushAutoSync();
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onHide);
    };
  }, [connected]);

  return null;
}

let dismissedThisVisit = false;

export function changesLabel(n: number) {
  return `${n} ${n === 1 ? "change" : "changes"}`;
}

/**
 * Shown when the app opens with Drive connected but no access yet. Google only
 * hands out access after a tap, so this makes syncing a single tap.
 */
export function DriveSyncBanner() {
  const [connected, , loaded] = useSetting("driveConnected");
  const pending = usePendingChanges() ?? 0;
  const hasAccess = useDriveAccess();
  const [dismissed, setDismissed] = useState(dismissedThisVisit);
  const [busy, setBusy] = useState(false);
  const [synced, setSynced] = useState(false);

  if (!loaded || !connected || hasAccess || dismissed || synced) return null;

  const close = () => {
    dismissedThisVisit = true;
    setDismissed(true);
  };

  return (
    <div role="status" className="no-print mb-4 flex items-center gap-3 rounded-2xl border border-primary/30 bg-secondary/60 p-3 pl-4 text-sm">
      <CloudUpload className="size-5 shrink-0 text-primary" />
      <p className="flex-1">
        {pending > 0 ? (
          <>
            <strong>{changesLabel(pending)}</strong> on this device {pending === 1 ? "isn't" : "aren't"} in Google Drive yet.
          </>
        ) : (
          "Sync with Google Drive to get changes from your other devices."
        )}
      </p>
      <Button
        size="sm"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            const r = await syncNow();
            setSynced(true);
            toast.success((r.added + r.updated ? `Synced. ${r.added + r.updated} entries updated from Drive.` : "Synced with Google Drive.") + skippedNote(r));
          } catch (e) {
            toast.error((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy && <Loader2 className="animate-spin" />} Sync
      </Button>
      <Button size="icon-sm" variant="ghost" aria-label="Not now" onClick={close}>
        <X />
      </Button>
    </div>
  );
}
