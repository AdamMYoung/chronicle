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
 * Both keep the sleep entry's own updatedAt: a migrated copy must never look
 * newer than a real edit or deletion made elsewhere, or sync would let it
 * overwrite them. The nap id comes from the sleep id, so running this twice (or
 * seeing the same old entry again in a backup) gives the same nap, never a
 * duplicate.
 */
export function splitLegacyNaps(entry: Entry): { sleep: Entry; nap?: Entry } | null {
  if (entry.type !== "sleep" || entry.deletedAt || !entry.values || !("naps" in entry.values)) return null;
  const { naps, ...rest } = entry.values;
  const sleep: Entry = { ...entry, values: rest };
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

/**
 * The on-device upgrade: what to write for the stored sleep entries.
 * `existingNaps` lines up with `sleeps` (undefined where no nap exists yet).
 * A nap that already exists is never overwritten, so a nap the person has since
 * edited or deleted stays as it is.
 */
export function migrateSleepNaps(sleeps: Entry[], existingNaps: (Entry | undefined)[]): Entry[] {
  const out: Entry[] = [];
  sleeps.forEach((e, i) => {
    const split = splitLegacyNaps(e);
    if (!split) return;
    if (split.nap && !existingNaps[i]) out.push(split.nap);
    out.push(split.sleep);
  });
  return out;
}

/**
 * Last-write-wins for one entry arriving from a backup or another device:
 * what to write locally. Anything derived from an old-format entry (its nap)
 * is kept only if that entry itself wins, so a local deletion (a tombstone) at
 * least as new is never undone by a nap coming back from its old parent.
 */
export function resolveRemote(remote: Entry, local: Entry | undefined, localNap?: Entry): Entry[] {
  const parentWins = !local || (remote.updatedAt ?? 0) > (local.updatedAt ?? 0);
  if (!parentWins) return [];
  const split = splitLegacyNaps(remote);
  if (!split) return [remote];
  const out = [split.sleep];
  if (split.nap && (!localNap || split.nap.updatedAt > localNap.updatedAt)) out.push(split.nap);
  return out;
}
