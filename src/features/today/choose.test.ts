import { describe, expect, it } from "vitest";
import { makeEntry } from "@/test/entry";
import { TRACKER_MAP, type TrackerId } from "@/lib/trackers";
import { MAX_PROMPTS, choosePrompts, rankByUse, type TodayFacts } from "./choose";

const today = "2026-03-10";
const appt = (day: string) => makeEntry("appointment", { kind: "gp" }, { id: "a", at: `${day}T09:00:00.000Z` });
const none = { upcoming: [], toWriteUp: [], followUps: [], past: [] };
const facts = (over: Partial<TodayFacts> = {}): TodayFacts => ({ hour: 9, today, now: 1000, visible: ["sleep", "recap"], loggedToday: [], agenda: none, missed: [], backupDue: false, snoozed: {}, ...over });
const kinds = (over?: Partial<TodayFacts>) => choosePrompts(facts(over)).map((p) => p.kind);

describe("prompts on Today", () => {
  it("ask about sleep in the morning and the day in the evening, once each", () => {
    expect(kinds()).toEqual(["sleep"]);
    expect(kinds({ hour: 14 })).toEqual([]);
    expect(kinds({ hour: 18 })).toEqual(["recap"]);
    expect(kinds({ loggedToday: ["sleep"] })).toEqual([]);
    expect(kinds({ visible: [] })).toEqual([]);
  });
  it("come one at a time, an appointment tomorrow before anything else", () => {
    const all = { agenda: { ...none, upcoming: [appt("2026-03-11")], toWriteUp: [appt("2026-03-09")] }, missed: ["2026-03-08"], backupDue: true };
    expect(kinds(all)).toEqual(["appointment-soon"]);
    expect(choosePrompts(facts(all))).toHaveLength(MAX_PROMPTS);
    // Two days off can wait until yesterday's has been written up.
    expect(kinds({ agenda: { ...all.agenda, upcoming: [appt("2026-03-12")] } })).toEqual(["appointment-after"]);
    expect(kinds({ agenda: { ...none, upcoming: [appt("2026-04-20")] } })).toEqual(["sleep"]);
  });
  it("stay away once put off, making room for the next", () => {
    const base = { hour: 14, missed: ["2026-03-08"], backupDue: true };
    expect(kinds({ ...base, snoozed: { missed: 2000 } })).toEqual(["backup"]);
    expect(kinds({ ...base, snoozed: { missed: 500 } })).toEqual(["missed"]);
  });
});

describe("most used first", () => {
  const trackers = (["symptom", "food", "sleep", "appointment"] as TrackerId[]).map((id) => TRACKER_MAP[id]);
  const used = (type: TrackerId, day: string, hour: number) => makeEntry(type, {}, { at: new Date(`${day}T${String(hour).padStart(2, "0")}:00`).toISOString(), day });
  const order = (entries: ReturnType<typeof used>[], hour = 9) => rankByUse(trackers, entries, today, hour).map((t) => t.id);

  it("goes by days used and time of day, and keeps care at the end", () => {
    const entries = [used("sleep", "2026-03-08", 8), used("sleep", "2026-03-09", 8), used("food", "2026-03-08", 18), used("food", "2026-03-09", 18), used("appointment", "2026-03-09", 9)];
    expect(order(entries, 9)).toEqual(["sleep", "food", "symptom", "appointment"]);
    expect(order(entries, 18)).toEqual(["food", "sleep", "symptom", "appointment"]);
  });
  it("doesn't move while someone is logging today, or remember for ever", () => {
    expect(order([used("sleep", today, 9), used("food", "2025-12-01", 9)])).toEqual(["symptom", "food", "sleep", "appointment"]);
  });
});
