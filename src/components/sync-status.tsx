"use client";

import Link from "next/link";
import { useState } from "react";
import { CloudCheck, HardDrive, Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { useMeta, usePendingChanges } from "@/hooks/use-data";
import { useDriveAccess } from "@/hooks/use-drive";
import { changesLabel } from "./drive-sync";
import { syncNow } from "@/lib/sync/google-drive";
import { skippedNote } from "@/lib/sync/snapshot";
import { Button } from "@/components/ui/button";

function ago(ts: number) {
  const mins = Math.round((Date.now() - ts) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} h ago`;
  return `${Math.round(hrs / 24)} d ago`;
}

export function SyncStatus() {
  const [connected] = useMeta("driveConnected", false);
  const [last] = useMeta<number | null>("driveLastSync", null);
  const [busy, setBusy] = useState(false);
  const pending = usePendingChanges() ?? 0;
  const hasAccess = useDriveAccess();

  if (!connected) {
    return (
      <Link href="/settings/#sync" className="flex items-start gap-2 rounded-lg border border-dashed p-3 text-xs text-muted-foreground hover:bg-accent">
        <HardDrive className="mt-0.5 size-4 shrink-0" />
        <span>
          Saved on this device only. <span className="font-medium text-foreground underline underline-offset-2">Set up backup</span>
        </span>
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-2 rounded-lg border p-2 pl-3 text-xs text-muted-foreground">
      <CloudCheck className="size-4 shrink-0 text-primary" />
      <span className="flex-1">
        <span className="block">Google Drive{last ? ` · ${ago(last)}` : ""}</span>
        <span className={pending > 0 ? "block font-medium text-foreground" : "block"}>
          {pending > 0 ? `${changesLabel(pending)} not synced yet` : hasAccess ? "Syncing as you go" : "Up to date on this device"}
        </span>
      </span>
      <Button
        size="icon-sm"
        variant="ghost"
        aria-label="Sync now"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            const r = await syncNow();
            toast.success(`Synced${r.added + r.updated ? ` · ${r.added + r.updated} entries updated` : ""}.${skippedNote(r)}`);
          } catch (e) {
            toast.error((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? <Loader2 className="animate-spin" /> : <RefreshCw />}
      </Button>
    </div>
  );
}
