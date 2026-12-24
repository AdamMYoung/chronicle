"use client";

import { useEffect, useState } from "react";
import { Cloud, CloudOff, Loader2, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useBusy } from "@/hooks/use-busy";
import { usePendingChanges, useSetting } from "@/hooks/use-data";
import { whenSaved } from "@/lib/format";
import { ConfirmButton } from "@/components/confirm-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { changesLabel } from "./drive-sync";
import { GOOGLE_PERMISSIONS_URL, connectDrive, deleteCloudCopy, disconnectDrive, driveConfigured, preloadGis, syncNow } from "./google-drive";
import { skippedNote, type MergeResult } from "./snapshot";
import { useDriveAccess } from "./use-drive";

export function GoogleDrive() {
  const [connected] = useSetting("driveConnected");
  const [last] = useSetting("driveLastSync");
  const pending = usePendingChanges() ?? 0;
  const hasAccess = useDriveAccess();
  const { busy, run } = useBusy();
  /** Disconnected here, but Google still lists Chronicle. */
  const [stillListed, setStillListed] = useState(false);
  // Get Google's sign-in ready before the tap, so the first tap opens it.
  const [gisReady, setGisReady] = useState(false);
  useEffect(() => {
    let live = true;
    preloadGis().then(() => live && setGisReady(true));
    return () => {
      live = false;
    };
  }, []);
  const report = (r: MergeResult) =>
    toast.success((r.added + r.updated ? `Synced – ${r.added} added, ${r.updated} updated from Drive.` : "Synced with Google Drive.") + skippedNote(r));

  return (
    <div className="grid gap-3 rounded-xl border p-4">
      <div className="flex items-center gap-2 font-medium">
        {connected ? <Cloud className="size-4 text-primary" /> : <CloudOff className="size-4" />} Google Drive
      </div>
      <p className="text-sm text-muted-foreground">
        Keeps a copy in a hidden app folder in <em>your</em> Google Drive and keeps your devices in step. Your browser talks to Google directly. Chronicle has no
        server and can only see the one file it creates, not the rest of your Drive.
      </p>
      {!connected && stillListed && (
        <p role="status" className="text-sm">
          Chronicle is disconnected on this device. To remove its access to your Google Drive, visit{" "}
          <a href={GOOGLE_PERMISSIONS_URL} target="_blank" rel="noreferrer" className="font-medium underline">
            your Google Account
          </a>
          .
        </p>
      )}
      {!driveConfigured() ? (
        <Alert>
          <AlertDescription>Google Drive sync isn&apos;t set up on this copy of Chronicle (no Google client ID configured). Use file backup below instead.</AlertDescription>
        </Alert>
      ) : connected ? (
        <>
          <p className="text-sm">
            Last synced: {whenSaved(last)}
            {pending > 0 ? ` · ${changesLabel(pending)} not synced yet` : ""}
          </p>
          <p className="text-sm text-muted-foreground">
            {hasAccess
              ? "Changes are being saved to Drive as you go."
              : "Google only lets Chronicle sync for about an hour after you tap Sync. When you next open the app, tap Sync once to carry on."}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button disabled={!!busy} onClick={() => run("sync", async () => { report(await syncNow()); })}>
              {busy === "sync" ? <Loader2 className="animate-spin" /> : <RefreshCw />} Sync now
            </Button>
            <Button variant="outline" disabled={!!busy} onClick={() =>
                run("disc", async () => {
                  setStillListed(!(await disconnectDrive()).revoked);
                  toast.success("Disconnected. Your Drive copy is still there.");
                })
              }>
              Disconnect
            </Button>
            <ConfirmButton
              disabled={!!busy}
              title="Delete your Google Drive copy?"
              description="This removes Chronicle's file from your Google Drive and disconnects it. Your diary on this device is kept."
              confirmLabel="Delete Drive copy"
              onConfirm={() =>
                run("del", async () => {
                  await deleteCloudCopy();
                  toast.success("Deleted from Google Drive");
                })
              }
            >
              <Trash2 /> Delete Drive copy
            </ConfirmButton>
          </div>
        </>
      ) : (
        <Button
          className="justify-self-start"
          disabled={!!busy || !gisReady}
          onClick={() =>
            run("connect", async () => {
              report(await connectDrive());
            })
          }
        >
          {busy === "connect" || !gisReady ? <Loader2 className="animate-spin" /> : <Cloud />} Connect Google Drive
        </Button>
      )}
    </div>
  );
}

