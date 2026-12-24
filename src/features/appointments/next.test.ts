import { describe, expect, it } from "vitest";
import { makeEntry } from "@/test/entry";
import { agendaOf, appointmentTitle, formatQuestions, parseQuestions } from "./next";

const now = new Date("2026-03-10T12:00:00.000Z");
const appt = (day: string, values = {}) => makeEntry("appointment", { kind: "gp", ...values }, { id: day, at: `${day}T09:00:00.000Z` });
const agenda = (...list: ReturnType<typeof appt>[]) => agendaOf(list, now, "2026-03-10");

describe("agenda", () => {
  it("splits what's coming from what's been, soonest and newest first", () => {
    const a = agenda(appt("2026-04-01"), appt("2026-03-20"), appt("2026-01-01"), appt("2026-02-01"));
    expect(a.upcoming.map((e) => e.id)).toEqual(["2026-03-20", "2026-04-01"]);
    expect(a.past.map((e) => e.id)).toEqual(["2026-02-01", "2026-01-01"]);
  });
  it("asks about recent ones with nothing written up, but not tests", () => {
    const a = agenda(appt("2026-03-09"), appt("2026-03-08", { outcome: "Bloods" }), appt("2026-03-07", { kind: "test" }), appt("2026-01-01"));
    expect(a.toWriteUp.map((e) => e.id)).toEqual(["2026-03-09"]);
  });
  it("brings up a follow-up date until something is booked for it", () => {
    const from = appt("2026-02-01", { followUp: "2026-03-15" });
    expect(agenda(from).followUps.map((f) => f.day)).toEqual(["2026-03-15"]);
    expect(agenda(from, appt("2026-03-16")).followUps).toEqual([]);
    // One in between was about something else.
    expect(agenda(from, appt("2026-02-10")).followUps).toHaveLength(1);
    expect(agenda(appt("2025-02-01", { followUp: "2025-03-15" })).followUps).toEqual([]);
  });
  it("names an appointment by who it's with, or what kind it is", () => {
    expect(appointmentTitle(appt("2026-03-09", { with: "Dr Patel" }))).toBe("Dr Patel");
    expect(appointmentTitle(appt("2026-03-09"))).toBe("GP appointment");
    expect(appointmentTitle(appt("2026-03-09", { kind: "test" }))).toBe("Test or scan");
  });
});

it("reads questions however they were typed, and writes them back the same way", () => {
  const list = parseQuestions("1. Can I be tested?\n\n• What next?\n- 3 months of this, is it normal?\n2) Referral?");
  expect(list).toEqual(["Can I be tested?", "What next?", "3 months of this, is it normal?", "Referral?"]);
  expect(parseQuestions(formatQuestions(list))).toEqual(list);
});
