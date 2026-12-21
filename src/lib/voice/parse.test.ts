import { describe, expect, it } from "vitest";
import { CASES, HELD_OUT } from "./cases";
import { EVAL_NOW, runCase } from "./eval";
import { answerAll, answerQuestion, nextQuestion, parseUtterance, questionsFor } from "./parse";
import { durationsMin, findScore, normalise } from "./numbers";

describe.each([
  ["main table", CASES],
  ["second batch", HELD_OUT],
])("spoken cases: %s", (_name, cases) => {
  it.each(cases.map((c) => [c.say || "(silence)", c] as const))("%s", (_say, c) => {
    const r = runCase(c);
    expect(r.matches.filter((m) => !m.ok).map((m) => `${m.expected.tracker}: ${m.why}`)).toEqual([]);
    expect(r.extras.map((d) => `${d.tracker} ${JSON.stringify(d.values)}`)).toEqual([]);
  });
});

describe("numbers", () => {
  it("turns spoken numbers into digits", () => {
    expect(normalise("Twenty five minutes and a couple of naps")).toBe("25 minutes and 2 naps");
    expect(normalise("an hour and a half")).toBe("1.5 hours");
    expect(normalise("six and a half hours")).toBe("6.5 hours");
    expect(normalise("napped twice")).toBe("napped 2 times");
  });
  it("reads lengths of time", () => {
    expect(durationsMin("1 hour 20 minutes")).toEqual([80]);
    expect(durationsMin("20 minutes, 45 mins")).toEqual([20, 45]);
    expect(durationsMin("0.5 hours")).toEqual([30]);
  });
  it("does not mistake times, amounts or durations for a score", () => {
    expect(findScore("slept 6 hours")).toBeUndefined();
    expect(findScore("at 7pm")).toBeUndefined();
    expect(findScore("500 ml")).toBeUndefined();
    expect(findScore("about a 7")).toBe(7);
    expect(findScore("4 out of 10")).toBe(4);
    expect(findScore("a 12")).toBeUndefined();
  });
});

describe("times", () => {
  const now = EVAL_NOW();
  const at = (s: string) => parseUtterance(s, now)[0]?.at;
  it("resolves relative and clock times, never into the future", () => {
    expect(new Date(at("took ibuprofen 2 hours ago")!).getHours()).toBe(13);
    expect(new Date(at("took ibuprofen at 8am")!).getHours()).toBe(8);
    expect(new Date(at("took ibuprofen at 8pm")!).getTime()).toBeLessThanOrEqual(now.getTime());
    const y = new Date(at("took ibuprofen yesterday at 9am")!);
    expect(y.getDate()).toBe(9);
    expect(y.getHours()).toBe(9);
  });
  it("leaves the time out when none was said, so the form uses now", () => {
    expect(at("took ibuprofen")).toBeUndefined();
  });
});

describe("follow-up questions", () => {
  const now = EVAL_NOW();
  it("asks for what the form needs and takes the answer", () => {
    let drafts = parseUtterance("had a nap", now);
    const q = nextQuestion(drafts)!;
    expect(q.question).toEqual({ field: "minutes", ask: "How long was the nap, in minutes?" });
    drafts = answerAll(drafts, q.draft, "minutes", "about twenty minutes");
    expect(drafts[0].values.minutes).toBe(20);
    expect(nextQuestion(drafts)).toBeNull();
  });

  it("one answer fills the same gap in several drafts", () => {
    let drafts = parseUtterance("a couple of naps today", now);
    expect(drafts).toHaveLength(2);
    drafts = answerAll(drafts, drafts[0], "minutes", "half an hour");
    expect(drafts.map((d) => d.values.minutes)).toEqual([30, 30]);
  });

  it("asks which side when only a body part was said, then completes the location", () => {
    const [d] = parseUtterance("my knee hurts, about a 6", now);
    expect(questionsFor(d)[0].ask).toBe("Which side, left or right?");
    expect(answerQuestion(d, "location", "the left one").values.location).toEqual(["knee-l"]);
    expect(answerQuestion(d, "location", "both").values.location).toEqual(["knee-l", "knee-r"]);
  });

  it("understands answers by type: scale, hours, options, text", () => {
    const [sleep] = parseUtterance("I slept", now);
    expect(answerQuestion(sleep, "hours", "seven and a half").values.hours).toBe(7.5);
    expect(answerQuestion(sleep, "hours", "90 minutes").values.hours).toBe(1.5);
    const [head] = parseUtterance("I've got a headache", now);
    expect(answerQuestion(head, "severity", "a six").values.severity).toBe(6);
    expect(answerQuestion(head, "severity", "really bad").values.severity).toBe(9);
    const [food] = parseUtterance("ate a curry last night", now);
    expect(answerQuestion(food, "meal", "it was dinner").values.meal).toBe("dinner");
    const [med] = parseUtterance("took my tablets", now);
    expect(answerQuestion(med, "name", "Sertraline").values.name).toBe("Sertraline");
  });

  it("ignores an answer that doesn't help", () => {
    const [d] = parseUtterance("had a nap", now);
    expect(answerQuestion(d, "minutes", "no idea")).toBe(d);
  });

  it("a recap is for the whole day", () => {
    const [d] = parseUtterance("today was a 4 out of 10 overall", now);
    expect(d.tracker).toBe("recap");
    expect(d.allDay).toBe(true);
    expect(d.at).toBeUndefined();
  });
});

describe("stays on the device", () => {
  it("the parser never uses the network", async () => {
    const { readFileSync, readdirSync } = await import("node:fs");
    const dir = new URL(".", import.meta.url);
    for (const f of readdirSync(dir).filter((n) => /^(parse|numbers|lexicon)\.ts$/.test(n))) {
      const src = readFileSync(new URL(f, dir), "utf8");
      expect(src, f).not.toMatch(/\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|https?:\/\//);
    }
  });
});
