/**
 * Diary plans: "keep a diary" with a start and an end. Each is data, so a new
 * one is a new entry here. Lengths come from the linked guidance where there is
 * some; the others say in `length` that they are only a usual amount.
 */
import type { Entry } from "@/lib/db";
import type { Reference, TrackerId } from "@/lib/trackers";

export interface Program {
  id: string;
  title: string;
  /** Who it is for, in one line. */
  forWhom: string;
  /** What to do each day, in one line. */
  daily: string;
  /** Where the length comes from. */
  length: string;
  /** How long: a number of days, or of complete periods-to-period cycles. */
  days?: number;
  cycles?: number;
  /** Diaries it needs, the main one first. They're switched on when it starts. */
  trackers: TrackerId[];
  /** Does this day count as kept? */
  kept: (day: Entry[]) => boolean;
  /** For diaries where nothing happening is worth recording too. */
  clear?: string;
  tip?: string;
  references: Reference[];
}

const has = (type: TrackerId) => (day: Entry[]) => day.some((e) => e.type === type);

export const PROGRAMS: Program[] = [
  {
    id: "headache",
    title: "8-week headache diary",
    forWhom: "Headaches or migraines",
    daily: "Log each headache and every painkiller. On other days, tap “No headache today”.",
    length: "NICE asks for at least 8 weeks",
    days: 56,
    trackers: ["headache", "medication"],
    kept: has("headache"),
    clear: "No headache today",
    references: [{ label: "NICE CG150: Headaches in over 12s", url: "https://www.nice.org.uk/guidance/cg150", source: "NICE" }],
  },
  {
    id: "tummy",
    title: "4-week food and tummy diary",
    forWhom: "Bloating, pain, or changes in how you go",
    daily: "Log what you eat, each poo, and any symptoms.",
    length: "Usually 2 to 4 weeks",
    days: 28,
    trackers: ["food", "bowel", "symptom"],
    kept: (day) => day.some((e) => e.type === "food" || e.type === "bowel"),
    tip: "Keep eating normally, gluten included. Cutting foods out before tests can change the results.",
    references: [{ label: "NICE CG61: Irritable bowel syndrome in adults", url: "https://www.nice.org.uk/guidance/cg61", source: "NICE" }],
  },
  {
    id: "bladder",
    title: "3-day bladder diary",
    forWhom: "Leaks, or needing to go often or in a hurry",
    daily: "Log every drink, every wee and any leaks. Mix work and home days if you can.",
    length: "NICE asks for at least 3 days",
    days: 3,
    trackers: ["bladder"],
    kept: has("bladder"),
    references: [{ label: "NICE QS77: bladder diaries", url: "https://www.nice.org.uk/guidance/qs77", source: "NICE" }],
  },
  {
    id: "period",
    title: "2-cycle period diary",
    forWhom: "Heavy, painful or irregular periods, or symptoms that follow your cycle",
    daily: "Log bleeding each day you have it, and pain or mood whenever it changes.",
    length: "At least 2 cycles",
    cycles: 2,
    trackers: ["period", "pain", "mood"],
    kept: (day) => day.some((e) => ["period", "pain", "mood"].includes(e.type)),
    references: [{ label: "NHS: heavy periods", url: "https://www.nhs.uk/conditions/heavy-periods/", source: "NHS" }],
  },
  {
    id: "gluten",
    title: "Getting ready for a coeliac test",
    forWhom: "A coeliac blood test is planned",
    daily: "Log your meals and tick gluten. A day counts when two or more of them had some.",
    length: "NICE asks for at least 6 weeks",
    days: 42,
    trackers: ["food", "symptom"],
    kept: (day) => day.filter((e) => e.type === "food" && Array.isArray(e.values.contains) && e.values.contains.includes("gluten")).length >= 2,
    tip: "If you've already stopped eating gluten, talk to your GP before you start again.",
    references: [{ label: "NICE NG20: Coeliac disease", url: "https://www.nice.org.uk/guidance/ng20", source: "NICE" }],
  },
  {
    id: "sleep",
    title: "2-week sleep diary",
    forWhom: "Trouble sleeping, or waking up tired",
    daily: "Each morning, log roughly how long you slept and how well.",
    length: "Usually 1 to 2 weeks",
    days: 14,
    trackers: ["sleep", "nap"],
    kept: has("sleep"),
    references: [{ label: "NHS: insomnia", url: "https://www.nhs.uk/conditions/insomnia/", source: "NHS" }],
  },
];

export const getProgram = (id: string) => PROGRAMS.find((p) => p.id === id);
