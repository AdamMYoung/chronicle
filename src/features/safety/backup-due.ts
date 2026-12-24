const DAY = 86_400_000;

/** Enough to be sad about losing. */
export const WORTH_KEEPING = 10;

/**
 * Whether to suggest a backup. Never while Drive is connected: that has its own
 * reminder. After that, when there has never been one, or when the last is a
 * month old and enough has changed since.
 */
export function backupDue({ count, changedSince, lastBackupAt, driveConnected, now }: { count: number; changedSince: number; lastBackupAt: number | null; driveConnected: boolean; now: number }) {
  if (driveConnected || count < WORTH_KEEPING) return false;
  if (!lastBackupAt) return true;
  return now - lastBackupAt > 30 * DAY && changedSince >= WORTH_KEEPING;
}
