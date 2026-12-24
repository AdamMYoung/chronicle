/**
 * Every setting kept on the device, in one place: its name, what it is when
 * nothing has been saved, and whether it travels with backups and sync.
 *
 * To add one, add a line here and read it with `useSetting("name")`. A setting
 * with a `travels` check goes into backups; the check says what a good value
 * from outside looks like. Secrets and anything about this device never travel.
 */
interface Setting<T> {
  fallback: T;
  travels?: (x: unknown) => boolean;
}
const setting = <T>(fallback: T, travels?: (x: unknown) => boolean): Setting<T> => ({ fallback, travels });

const isStrings = (x: unknown) => Array.isArray(x) && x.every((v) => typeof v === "string");
const isBoolean = (x: unknown) => typeof x === "boolean";

/** A timer that is running: which diary, and when it started. */
export interface RunningTimer {
  type: string;
  startedAt: number;
}

export const SETTINGS = {
  hiddenTrackers: setting<string[]>([], isStrings),
  /** Set once someone drags their diaries about. Until then the most used come first. */
  trackerOrder: setting<string[]>([], isStrings),
  /** The order setup suggested. Only used where someone has no use or order of their own yet. */
  starterOrder: setting<string[]>([], isStrings),
  welcomeDone: setting(false, isBoolean),
  /** Symptoms picked during setup, offered first in the symptom diary. */
  watchedSymptoms: setting<string[]>([], isStrings),
  reportName: setting(""),
  reportQuestions: setting(""),
  runningTimers: setting<RunningTimer[]>([]),
  /** Prompts on Today that were put away, and until when (ms). */
  snoozed: setting<Record<string, number>>({}),
  syncPassphrase: setting(""),
  driveConnected: setting(false),
  driveLastSync: setting<number | null>(null),
  lastBackupAt: setting<number | null>(null),
  storageAsked: setting(false),
} as const;

export type SettingKey = keyof typeof SETTINGS;
export type SettingValue<K extends SettingKey> = (typeof SETTINGS)[K]["fallback"];

/** The settings that go into a backup, with the check for each. */
export const TRAVELLING = Object.entries(SETTINGS).flatMap(([key, s]) => (s.travels ? [[key as SettingKey, s.travels] as const] : []));
