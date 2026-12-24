import { expect, it } from "vitest";
import { backupDue } from "./backup-due";

const DAY = 86_400_000;
const due = (over = {}) => backupDue({ count: 40, changedSince: 40, lastBackupAt: null, driveConnected: false, now: 100 * DAY, ...over });

it("speaks up only when there's something to lose", () => {
  expect(due()).toBe(true);
  expect(due({ count: 3 })).toBe(false);
  expect(due({ driveConnected: true })).toBe(false);
  expect(due({ lastBackupAt: 90 * DAY })).toBe(false);
  expect(due({ lastBackupAt: 60 * DAY })).toBe(true);
  expect(due({ lastBackupAt: 60 * DAY, changedSince: 2 })).toBe(false);
});
