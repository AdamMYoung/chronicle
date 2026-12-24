import { describe, expect, it } from "vitest";
import { CASES } from "./cases";
import { ANSWERS } from "./cases.answers";
import { BRAINDUMP, BRAINDUMP_2, BRAINDUMP_3 } from "./cases.braindump.all";
import { EVAL_NOW, runCase } from "./eval";
import { answerAll, answerQuestion, nextQuestion, parseUtterance, questionsFor } from "./parse";
import { TRACKER_MAP } from "@/lib/trackers";
import { durationsMin, findScore, normalise } from "./numbers";

describe("spoken cases: main table", () => {
  it.each([...CASES, ...BRAINDUMP, ...BRAINDUMP_2, ...BRAINDUMP_3].map((c) => [c.say || "(silence)", c] as const))("%s", (_say, c) => {
    const r = runCase(c);
    expect(r.matches.filter((m) => !m.ok).map((m) => `${m.expected.tracker}: ${m.why}`)).toEqual([]);
    expect(r.extras.map((d) => `${d.tracker} ${JSON.stringify(d.values)}`)).toEqual([]);
  });
});

describe("answers to the follow-up questions", () => {
  it.each(ANSWERS.map((a) => [`${a.about} / ${a.field}: ${a.answer}`, a] as const))("%s", (_n, a) => {
    const [d] = parseUtterance(a.about, EVAL_NOW());
    expect(questionsFor(d).map((q) => q.field)).toContain(a.field);
    expect(answerQuestion(d, a.field, a.answer).values[a.field]).toEqual(a.want);
  });
});

describe("times nobody said", () => {
  const now = EVAL_NOW();
  const TIME_WORDS = /\b(?:now|am|pm|oclock|o'clock|ago|earlier|morning|mornin|afternoon|evening|night|nite|tonight|yesterday|breakfast|breakfst|brekkie|lunch|lunchtime|dinner|tea|\w+day|at \d|half past|quarter)\b|\d(?:am|pm)|:\d\d|midnight|noon|last week/i;
  it("an entry only gets a time when one was said", () => {
    for (const c of [...CASES, ...BRAINDUMP, ...BRAINDUMP_2, ...BRAINDUMP_3].filter((x) => !TIME_WORDS.test(x.say)))
      for (const d of parseUtterance(c.say, now)) expect(d.at, `${c.say} -> ${d.tracker}`).toBeUndefined();
  });
  it("how long something lasted is not when it was", () => {
    for (const s of ["napped for 20 minutes", "dozed for half an hour", "headache for 3 hours about a 5", "blacked out for a second", "slept 6 hours napped twice for 20 minutes energy a 3"])
      for (const d of parseUtterance(s, now)) expect(d.at, `${s} -> ${d.tracker}`).toBeUndefined();
  });
  it("no entry is ever put in the future", () => {
    for (const c of [...CASES, ...BRAINDUMP, ...BRAINDUMP_2, ...BRAINDUMP_3]) for (const d of parseUtterance(c.say, now)) if (d.at) expect(new Date(d.at).getTime(), c.say).toBeLessThanOrEqual(now.getTime());
  });
  it("last night's tablets do not drag today's pain back to last night", () => {
    const d = parseUtterance("joints are sore today 5 out of 10 took methotrexate last night", now);
    expect(d.find((x) => x.tracker === "pain")?.at).toBeUndefined();
    expect(new Date(d.find((x) => x.tracker === "medication")!.at!).getHours()).toBe(22);
  });
  it("a time said first carries on until the next one", () => {
    const d = parseUtterance("last night had a takeaway pizza and two beers this morning feel sick 5", now);
    expect(d.map((x) => [x.tracker, new Date(x.at!).getHours()])).toEqual([["food", 22], ["drink", 22], ["symptom", 9]]);
  });
  it("yesterday's recap is for yesterday", () => {
    expect(new Date(parseUtterance("yesterday was a good day", now)[0].at!).getDate()).toBe(9);
  });
  it("does not make up a wake-up time from how long someone slept", () => {
    expect(parseUtterance("slept about four hours", now)[0].values).toEqual({ hours: 4 });
  });
});

describe("impossible values are never filled in", () => {
  const now = EVAL_NOW();
  it.each(["slept 40 hours", "drank 90000 ml of water", "napped for 900 minutes", "headache 14 out of 10", "had a wee 99999 ml"])("%s", (say) => {
    for (const d of parseUtterance(say, now))
      for (const [k, v] of Object.entries(d.values)) {
        const f = TRACKER_MAP[d.tracker].fields.find((x) => x.id === k);
        if (typeof v === "number" && f && "max" in f && f.max !== undefined) expect(v, `${d.tracker}.${k}`).toBeLessThanOrEqual(f.max * (k === "amount" ? 3 : 1));
      }
  });
  it("keeps 500ml as 500 ml", () => {
    for (const s of ["add 500ml of water", "500ml water", "water 500ml", "drank 500 ml of water"]) expect(parseUtterance(s, now)[0].values.amount, s).toBe(500);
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
  it("keeps Chronicle's meanings for part-of-day words", () => {
    const hm = (s: string) => {
      const a = at(s);
      return a ? `${new Date(a).getDate()} ${String(new Date(a).getHours()).padStart(2, "0")}:${String(new Date(a).getMinutes()).padStart(2, "0")}` : a;
    };
    expect(hm("took ibuprofen this morning")).toBe("10 09:00");
    expect(hm("took ibuprofen yesterday afternoon")).toBe("9 15:00");
    expect(hm("took ibuprofen yesterday morning")).toBe("9 09:00");
    expect(hm("took ibuprofen last night")).toBe("9 22:00");
    expect(hm("took ibuprofen this evening")).toBe("10 15:30");
    expect(hm("took ibuprofen for breakfast")).toBe("10 08:00");
    expect(hm("took ibuprofen yesterday")).toBe("9 12:00");
    expect(hm("took ibuprofen 2 days ago")).toBe("8 12:00");
    expect(hm("took ibuprofen on monday")).toBe("9 12:00");
    expect(hm("took ibuprofen on friday")).toBe("6 12:00");
  });
  it("settles a bare hour as the most recent one that is not in the future", () => {
    const h = (s: string) => new Date(at(s)!).getHours();
    expect(h("took ibuprofen at half past 8")).toBe(8);
    expect(h("took ibuprofen at quarter to 3")).toBe(14);
    expect(h("took ibuprofen at 8 oclock this evening")).toBe(20);
    expect(h("took ibuprofen this morning at 7 oclock")).toBe(7);
  });
  it("does not take a stray number or a word like may or sat for a time", () => {
    expect(at("took ibuprofen at 7 out of 10")).toBeUndefined();
    expect(at("I may have had a headache, I sat down")).toBeUndefined();
    expect(at("took ibuprofen tomorrow")).toBeUndefined();
    expect(at("took ibuprofen in 2 hours")).toBeUndefined();
  });
  it("one stated time applies to the whole utterance, two apply per clause", () => {
    const [a, b] = parseUtterance("took ibuprofen and had a coffee at 8am", now);
    expect(a.at).toBe(b.at);
    const [c, d] = parseUtterance("took ibuprofen at 8am and had a coffee at 2pm", now);
    expect(new Date(c.at!).getHours()).toBe(8);
    expect(new Date(d.at!).getHours()).toBe(14);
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

describe("did you mean", () => {
  const now = EVAL_NOW();
  it("never fills in a guessed medicine: it asks, and a yes fills it in", () => {
    let drafts = parseUtterance("took coco damol", now);
    expect(drafts[0].values.name).toBeUndefined();
    const q = nextQuestion(drafts)!;
    expect(q.question).toEqual({ field: "name", ask: "Did you mean co-codamol? Say yes, or tell me what it was.", suggest: "co-codamol" });
    drafts = answerAll(drafts, q.draft, "name", "yes please");
    expect(drafts[0].values.name).toBe("Co-codamol");
    expect(drafts[0].hint).toBeUndefined();
    expect(nextQuestion(drafts)).toBeNull();
  });
  it("a guessed medicine is not put on the headache either", () => {
    const drafts = parseUtterance("headache about a 6 took coco damol", now);
    expect(drafts.find((d) => d.tracker === "headache")?.values.medClass).toBeUndefined();
    expect(drafts.find((d) => d.tracker === "medication")?.hint?.suggestLabel).toBe("co-codamol");
  });
  it("takes a different answer as typed, and a no as a plain question again", () => {
    const [d] = parseUtterance("took ibuprophen", now);
    expect(answerQuestion(d, "name", "Naproxen").values.name).toBe("Naproxen");
    const no = answerQuestion(d, "name", "no");
    expect(no.values.name).toBeUndefined();
    expect(questionsFor(no)[0].ask).toBe("Which medicine was it?");
  });
  it("a bare yes or no is not the name of a medicine", () => {
    const [d] = parseUtterance("took my tablets", now);
    expect(answerQuestion(d, "name", "yes")).toBe(d);
  });
  it("confirms a symptom guess into the symptom list", () => {
    let drafts = parseUtterance("dizzyness when I stand up, 5", now);
    expect(drafts[0].values.symptoms).toBeUndefined();
    drafts = answerAll(drafts, drafts[0], "symptoms", "yes");
    expect(drafts[0].values.symptoms).toEqual(["dizziness"]);
    expect(drafts[0].values.severity).toBe(5);
  });
  it("confirms or refuses a headache heard as migrane", () => {
    const [d] = parseUtterance("I've got a migrane, about a 6", now);
    expect(questionsFor(d)).toEqual([{ field: "confirm", ask: "Did you mean a migraine? Say yes or no.", suggest: "migraine" }]);
    expect(questionsFor(answerQuestion(d, "confirm", "yes"))).toEqual([]);
    expect(questionsFor(answerQuestion(d, "confirm", "no"))).toEqual([]);
    expect(answerQuestion(d, "confirm", "no").hint?.rejected).toBe("1");
  });
  it("leaves words alone that only look a little like a medicine", () => {
    for (const s of ["mornings are my worst time", "the nap rocks in the sun", "took the dog out", "feeling a bit sore after the gym"]) {
      expect(parseUtterance(s, now).filter((d) => d.hint?.suggestField), s).toEqual([]);
    }
  });
});

describe("stays on the device", () => {
  it("the parser never uses the network", async () => {
    const { readFileSync, readdirSync } = await import("node:fs");
    const dir = new URL(".", import.meta.url);
    for (const f of readdirSync(dir).filter((n) => n.endsWith(".ts") && !/\.test\.ts$|^cases/.test(n))) {
      const src = readFileSync(new URL(f, dir), "utf8");
      expect(src, f).not.toMatch(/\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|https?:\/\//);
    }
  });
});
