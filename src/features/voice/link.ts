/** Joining a medicine to what it was taken for: "had a headache and took some paracetamol". */
import { BODY_MAP, regionLabel } from "@/lib/body-map";
import type { FieldValue } from "@/lib/db";
import { symptomLabel } from "@/lib/symptoms";
import { DRUGS } from "./lexicon";
import type { Draft } from "./parse";

/** Medicines bought for one kind of thing, and the symptoms (by id) they are for. Painkillers are handled apart. */
const FOR_SYMPTOM: [RegExp, string[]][] = [
  [/^(?:gaviscon|rennie|antacid|pepto bismol)s?$/i, ["reflux"]],
  [/^(?:imodium|loperamide|dioralyte)s?$/i, ["diarrhoea"]],
  [/^(?:senna|dulcolax|fybogel|laxido|laxative)s?$/i, ["constipation"]],
  [/^(?:buscopan|peppermint oil)s?$/i, ["abdominal-pain", "cramping", "bloating"]],
  [/^(?:cetirizine|loratadine|fexofenadine|piriton|antihistamine)s?$/i, ["rash"]],
];

const painkiller = (name: string) => DRUGS.find((d) => d.headacheClass && (d.name.toLowerCase() === name.toLowerCase() || new RegExp(`^(?:${d.re})$`, "i").test(name)))?.headacheClass;

/** What this entry is called on the medicine's form, if this medicine could have been for it. */
function reasonFor(d: Draft, name: string, isPainkiller: boolean): string | undefined {
  if (d.hint?.rejected || d.hint?.suggestField) return undefined;
  if (isPainkiller) {
    if (d.tracker === "headache") return /\bmigraine/.test(d.source) ? "Migraine" : "Headache";
    if (d.tracker === "period" && typeof d.values.pain === "number" && d.values.pain > 0) return "Period pain";
    if (d.tracker === "pain") {
      // "Neck is stiff" next to a headache is not what the painkiller was for.
      if (String(d.values.character) === "stiffness" && d.values.severity === undefined) return undefined;
      const at = (d.values.location as string[] | undefined) ?? [];
      return at.length ? `Pain: ${at.map((x) => regionLabel(BODY_MAP, x).toLowerCase()).join(", ")}` : d.hint?.region ? `Pain: ${d.hint.region}` : "Pain";
    }
    if (d.tracker !== "symptom") return undefined;
  }
  const ids = isPainkiller ? ["fever", "joint-pain", "muscle-pain", "abdominal-pain", "cramping"] : (FOR_SYMPTOM.find(([re]) => re.test(name))?.[1] ?? []);
  if (d.tracker === "bowel") {
    if (ids.includes("diarrhoea") && Number(d.values.bristol) >= 6) return "Diarrhoea";
    if (ids.includes("constipation") && Number(d.values.bristol) <= 2) return "Constipation";
  }
  const hit = d.tracker === "symptom" ? (d.values.symptoms as string[] | undefined)?.find((s) => ids.includes(s)) : undefined;
  return hit && symptomLabel(hit);
}

/** Taken on another day, or before the thing started, is not taken for it. */
function timesFit(med: Draft, d: Draft, now: Date): boolean {
  const day = (x: Draft) => (x.at ? new Date(x.at) : now).toDateString();
  if (med.at && d.at) return new Date(med.at) >= new Date(d.at) && day(med) === day(d);
  // No time on the medicine means it goes with whatever was being talked about.
  return !med.at || day(med) === day(d);
}

export const medLine = (values: Record<string, FieldValue>) => [values.name, values.dose].filter(Boolean).join(" ");

/** Fill in "What was it for?" on each medicine, and the painkillers on the headache it was for. Safe to run again. */
export function link(drafts: Draft[], now = new Date()): Draft[] {
  const meds = drafts.filter((d) => d.tracker === "medication" && d.values.name && !d.hint?.suggestField);
  if (!meds.length) return drafts;
  const target = new Map<string, { id: string; reason: string }>();
  for (const med of meds) {
    const name = String(med.values.name);
    const kind = painkiller(name);
    const here = drafts.indexOf(med);
    const near = drafts
      .map((d, i) => ({ d, i, reason: d === med ? undefined : reasonFor(d, name, !!kind) }))
      .filter((x) => x.reason && timesFit(med, x.d, now))
      // The last one said before the medicine, or else the first one after it.
      .sort((a, b) => Number(a.i > here) - Number(b.i > here) || Math.abs(a.i - here) - Math.abs(b.i - here))[0];
    if (near) target.set(med.id, { id: near.d.id, reason: near.reason! });
  }
  return drafts.map((d) => {
    const t = target.get(d.id);
    if (t) return d.for === t.id && d.values.takenFor === t.reason ? d : { ...d, for: t.id, values: { ...d.values, takenFor: t.reason } };
    if (d.tracker !== "headache") return d;
    const mine = meds.filter((m) => target.get(m.id)?.id === d.id);
    if (!mine.length) return d;
    const medClass = [...new Set([...((d.values.medClass as string[]) ?? []), ...mine.map((m) => painkiller(String(m.values.name))!)])];
    const medName = mine.map((m) => medLine(m.values)).join(", ");
    return d.values.medName === medName && medClass.length === ((d.values.medClass as string[]) ?? []).length ? d : { ...d, values: { ...d.values, medClass, medName } };
  });
}
