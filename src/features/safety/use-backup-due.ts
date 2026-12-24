"use client";

import { useEntryCount, usePendingChanges, useSetting } from "@/hooks/use-data";
import { backupDue } from "./backup-due";

export function useBackupDue(now: number) {
  const count = useEntryCount() ?? 0;
  const [lastBackupAt, , loaded] = useSetting("lastBackupAt");
  const [driveConnected] = useSetting("driveConnected");
  const changedSince = usePendingChanges("lastBackupAt");
  return loaded && changedSince !== undefined && backupDue({ count, changedSince, lastBackupAt, driveConnected, now });
}
