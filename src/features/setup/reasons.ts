/** What brings people here, and the few diaries that help with each. */
import { TRACKERS, type TrackerId } from "@/lib/trackers";

export interface Reason {
  id: string;
  label: string;
  trackers: TrackerId[];
  /** A diary plan that fits (see plans/programs.ts). */
  program?: string;
}

export const REASONS: Reason[] = [
  { id: "tummy", label: "Tummy or toilet trouble", trackers: ["food", "bowel", "symptom"], program: "tummy" },
  { id: "headaches", label: "Headaches or migraine", trackers: ["headache", "medication"], program: "headache" },
  { id: "tired", label: "Exhaustion or brain fog", trackers: ["energy", "sleep", "daily-life"], program: "sleep" },
  { id: "pain", label: "Pain", trackers: ["pain", "medication", "daily-life"] },
  { id: "periods", label: "Periods or hormones", trackers: ["period", "pain", "mood"], program: "period" },
  { id: "bladder", label: "Bladder", trackers: ["bladder"], program: "bladder" },
  { id: "dizzy", label: "Dizziness or a racing heart", trackers: ["standing", "symptom", "drink"] },
  { id: "sleep", label: "Sleep", trackers: ["sleep", "nap"], program: "sleep" },
  { id: "mood", label: "Mood or stress", trackers: ["mood", "sleep"] },
  { id: "unsure", label: "Something else, or not sure", trackers: ["symptom", "medication"] },
];

/** Useful to everyone, and only takes a moment. */
const ALWAYS: TrackerId[] = ["recap"];

/** The diaries to start with, in the order the reasons were picked, main ones first. */
export function suggestTrackers(reasons: string[]): TrackerId[] {
  const picked = reasons.map((id) => REASONS.find((r) => r.id === id)).filter((r): r is Reason => !!r);
  const out: TrackerId[] = [];
  // One from each reason in turn, so nobody's second reason is buried.
  for (let i = 0; i < 4; i++) for (const r of picked) if (r.trackers[i]) out.push(r.trackers[i]);
  return [...new Set([...out, ...(picked.length ? ALWAYS : [])])];
}

export const suggestPrograms = (reasons: string[]) => [...new Set(reasons.flatMap((id) => REASONS.find((r) => r.id === id)?.program ?? []))];

/** Settings that show exactly these diaries, in this order. */
export function layoutFor(chosen: TrackerId[]) {
  const rest = TRACKERS.map((t) => t.id).filter((id) => !chosen.includes(id));
  return { hiddenTrackers: rest as string[], trackerOrder: [...chosen, ...rest] as string[] };
}
