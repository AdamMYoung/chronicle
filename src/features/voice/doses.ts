/**
 * How much of a medicine was taken, and what to put when nobody said.
 *
 * Only medicines that are sold in the UK in one standard strength for adults
 * are here. Aspirin (75mg or 300mg), co-codamol (8, 15 or 30mg of codeine),
 * Calpol, codeine and everything on prescription are left out on purpose:
 * there is no safe guess, so the dose is left empty.
 *
 * This fills in a diary. It never suggests that anyone takes anything.
 */
export interface Standard {
  /** One tablet, in mg. */
  mg: number;
  /** The most tablets in one adult dose on the pack. */
  tablets: number;
}

/** Checked against the NHS medicines pages in December 2026 (linked from the form, see voice-flow.tsx). */
export const STANDARD: Record<string, Standard> = {
  Paracetamol: { mg: 500, tablets: 2 },
  Ibuprofen: { mg: 200, tablets: 2 },
  Cetirizine: { mg: 10, tablets: 1 },
  Loratadine: { mg: 10, tablets: 1 },
};

/**
 * Where a dose came from when it wasn't all said: `pack` (nothing was said),
 * `strength` (a number of tablets was, but not how strong) or `last` (the same as last time).
 */
export type DoseFrom = "pack" | "strength" | "last";

/** The last dose logged for each medicine (lower-case name), so a usual dose beats the one on the pack. */
let lastDoses: Record<string, string> = {};
export function rememberDoses(doses: Record<string, string>) {
  lastDoses = doses;
}

const UNIT = "(?:mg|mcg|g|ml|units?)";
const TABLETS = "(?:tablets?|tabs?|pills?|caplets?|capsules?|puffs?)";
/** Versions of a brand that aren't the ordinary tablet, or something that isn't a tablet at all. */
const OTHER_KIND = /^ (?:plus|extra|express|max|migraine|cold|night|soluble|gel|cream|liquid|syrup|suspension|for (?:children|kids|the kids))\b/;
/** Said about a whole day or course, so one dose would be wrong. */
const MANY = /\b\d+ times\b|\ball day\b|\bevery \d|\ba day\b|\bdaily\b|\bregularly\b|\bround the clock\b/;

/**
 * The dose of the medicine at `start`..`end` in `t` (already lower case, with
 * numbers as digits). `prev` and `next` are where its neighbours end and start.
 */
export function doseOf(t: string, name: string, start: number, end: number, prev: number, next: number): { dose?: string; from?: DoseFrom } {
  const before = t.slice(prev, start);
  const after = t.slice(end, next);
  // A strength right before the next medicine belongs to that one.
  const nextOwns = next < t.length && new RegExp(`\\d ?${UNIT}(?: ${TABLETS})?(?: of)? $`).test(after);
  const lead = before.match(new RegExp(`(?:(\\d+(?:\\.\\d+)?|an?|half an?) (?:x |lots of |of )?(?:${TABLETS} )?(?:of )?)?(\\d+(?:\\.\\d+)?) ?(${UNIT})(?: ${TABLETS})?(?: of)? $`));
  const trail = nextOwns ? null : after.match(new RegExp(`(\\d+(?:\\.\\d+)?) ?(${UNIT})\\b`));
  const strength = lead ? `${lead[2]}${lead[3]}` : trail ? `${trail[1]}${trail[2]}` : undefined;

  const said =
    lead?.[1] ??
    before.match(new RegExp(`(?:^|\\s)(\\d+(?:\\.\\d+)?|an?|half an?) (?:x |of |more |${TABLETS} (?:of )?)*(?:my |the )?$`))?.[1] ??
    after.match(new RegExp(`^ x ?(\\d+)\\b|^ (\\d+) ${TABLETS}\\b|^ ([12])(?=$|,)|, (\\d+) of them\\b`))?.slice(1).find(Boolean);
  const n = said === undefined ? undefined : /^half/.test(said) ? 0.5 : /^a/.test(said) ? 1 : Number(said);
  const count = n !== undefined && n > 0 && n <= 20 ? n : undefined;

  if (strength) return { dose: count !== undefined && count !== 1 ? `${count} × ${strength}` : strength };

  const std = Object.hasOwn(STANDARD, name) && !/\bcalpol\b/.test(t.slice(start, end)) && !OTHER_KIND.test(after) ? STANDARD[name] : undefined;
  // "ibuprofen 400": too big to be a number of tablets, so it is the strength.
  const bare = after.match(/^ (\d{3,4})(?=$|,| and\b)/);
  if (std && bare) return { dose: `${bare[1]}mg` };
  if (count !== undefined) return std ? { dose: `${count} × ${std.mg}mg`, from: "strength" } : {};
  if (MANY.test(t) || OTHER_KIND.test(after)) return {};
  const last = lastDoses[name.toLowerCase()];
  if (last) return { dose: last, from: "last" };
  return std ? { dose: `${std.tablets} × ${std.mg}mg`, from: "pack" } : {};
}
