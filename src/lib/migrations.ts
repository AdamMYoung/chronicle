/**
 * Stored-data migrations. Pure functions so they can be tested without a
 * browser database. Nothing here ever throws away something a person logged.
 */
import type { Entry } from "./db";

/**
 * Before naps had their own diary, a night's sleep entry carried a "naps"
 * field: total minutes napped that day. Split it into a sleep entry without
 * the field, plus one nap entry holding the minutes.
 *
 * The nap id comes from the sleep id, so running this twice (or seeing the same
 * old entry again in a backup from another device) gives the same nap, never a
 * duplicate. Pass `bump` (a timestamp) to mark the changed sleep entry as newer
 * so sync spreads the change; leave it out when merging someone else's copy.
 */
export function splitLegacyNaps(entry: Entry, bump?: number): { sleep: Entry; nap?: Entry } | null {
  if (entry.type !== "sleep" || entry.deletedAt || !entry.values || !("naps" in entry.values)) return null;
  const { naps, ...rest } = entry.values;
  const sleep: Entry = { ...entry, values: rest, updatedAt: bump ?? entry.updatedAt };
  const minutes = typeof naps === "number" ? naps : Number(naps);
  if (!Number.isFinite(minutes) || minutes <= 0) return { sleep };
  const nap: Entry = {
    id: `nap-${entry.id}`,
    type: "nap",
    at: entry.at,
    day: entry.day,
    values: { minutes },
    createdAt: entry.createdAt,
    updatedAt: entry.updatedAt,
  };
  return { sleep, nap };
}

/** Bring entries from an older backup or another device up to the current shape. */
export function upgradeEntries(entries: Entry[]): Entry[] {
  return entries.flatMap((e) => {
    const split = splitLegacyNaps(e);
    return split ? [split.sleep, ...(split.nap ? [split.nap] : [])] : [e];
  });
}
