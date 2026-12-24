/**
 * Answers to the follow-up questions, said the way people answer: with
 * fillers, words for numbers, typos and second thoughts. `about` makes the
 * entry that is missing something, `field` is what was asked, and `want` is
 * what should be filled in (undefined: not understood, so it asks again).
 */
import type { FieldValue } from "@/lib/db";

export interface AnswerCase {
  about: string;
  field: string;
  answer: string;
  want: FieldValue;
}
const many = (about: string, field: string, answers: [string, FieldValue][]): AnswerCase[] => answers.map(([answer, want]) => ({ about, field, answer, want }));

export const ANSWERS: AnswerCase[] = [
  ...many("ive got a headache", "severity", [
    ["6", 6], ["six", 6], ["about a six", 6], ["erm about a 6 i think", 6], ["id say a 7", 7], ["7 out of 10", 7], ["7/10", 7], ["like a 5 maybe", 5], ["really bad", 9], ["not too bad", 3], ["mild", 3], ["the worst its ever been", 10],
    ["about a 4 no sorry a 5", 5], ["its a 3", 3], ["ten", 10], ["zero", 0], ["dunno", undefined], ["six or seven", 6], ["prety bad", 7], ["horrible", 9], ["its an 8 today", 8], ["um 4", 4],
  ]),
  ...many("i slept", "hours", [
    ["6", 6], ["six hours", 6], ["about 6 and a half", 6.5], ["6.5", 6.5], ["maybe 5 hours", 5], ["7hrs", 7], ["about 4 or 5 hours", 4], ["not long 3 hours", 3], ["eight", 8], ["90 minutes", 1.5], ["an hour", 1], ["half an hour", 0.5], ["erm i think about 7", 7], ["from 11 to 7", 8], ["no idea", undefined], ["hardly any", undefined],
  ]),
  ...many("had a nap", "minutes", [
    ["20", 20], ["20 minutes", 20], ["about twenty mins", 20], ["half an hour", 30], ["an hour", 60], ["an hour and a half", 90], ["1 hour 20 minutes", 80], ["2 hours", 120], ["bout 40 mins", 40], ["quarter of an hour", 15], ["45", 45], ["1hr", 60], ["not sure", undefined],
  ]),
  ...many("my knee hurts about a 6", "location", [
    ["left", ["knee-l"]], ["the left one", ["knee-l"]], ["right", ["knee-r"]], ["my right knee", ["knee-r"]], ["both", ["knee-l", "knee-r"]], ["both of them", ["knee-l", "knee-r"]], ["its the right", ["knee-r"]], ["lft", undefined], ["left and right", ["knee-l", "knee-r"]],
  ]),
  ...many("im in pain about a 7", "location", [
    ["my lower back", ["lower-back"]], ["back", ["lower-back"]], ["left shoulder", ["shoulder-l"]], ["both hips", ["hip-l", "hip-r"]], ["neck and shoulders", ["neck", "shoulder-l", "shoulder-r"]], ["all over", ["all-over"]], ["everywhere", ["all-over"]], ["my tummy", ["tummy-lower"]], ["left knee and right hip", ["hip-r", "knee-l"]], ["hands", ["hand-l", "hand-r"]],
  ]),
  ...many("im anxious", "mood", [["4", 4], ["low", 3], ["really low", 2], ["ok", 5], ["pretty good", 7], ["good", 7], ["bout a 5", 5], ["awful", 1], ["not great", 4], ["not good", 4]]),
  ...many("had a crash", "energy", [["2", 2], ["none", 0], ["no energy", 1], ["knackered", 1], ["a three", 3], ["low", 3], ["not much", 3]]),
  ...many("ate a curry", "meal", [["dinner", "dinner"], ["it was dinner", "dinner"], ["for my tea", "dinner"], ["tea", "dinner"], ["lunch", "lunch"], ["at lunchtime", "lunch"], ["brekkie", "breakfast"], ["breakfast", "breakfast"], ["just a snack", "snack"], ["supper", "dinner"]]),
  ...many("went to the loo", "bristol", [["4", 4], ["type 4", 4], ["type four", 4], ["runny", 7], ["watery", 7], ["really hard", 2], ["normal", 4], ["loose", 6], ["mushy", 6], ["little pellets", 1], ["six", 6], ["hard lumps", 1]]),
  ...many("period cramps 6", "flow", [["heavy", "heavy"], ["really heavy", "heavy"], ["light", "light"], ["quite light", "light"], ["medium", "medium"], ["normal", "medium"], ["just spotting", "spotting"], ["flooding", "flooding"], ["hevy", "heavy"], ["none", "none"], ["no bleeding", "none"]]),
  ...many("took my tablets", "name", [["sertraline", "Sertraline"], ["Sertraline", "Sertraline"], ["it was ibuprofen", "Ibuprofen"], ["my omeprazole", "Omeprazole"], ["yes", undefined], ["dont know", undefined], ["metformin 500mg", "Metformin"], ["nurofen", "Ibuprofen"], ["something new called Zepbound", "something new called Zepbound"]]),
  ...many("feeling dizzy", "severity", [["5", 5], ["a bit", 3], ["very", 8], ["about 6", 6], ["quite bad", 7], ["moderate", 5], ["slight", 3]]),
  ...many("today was a day recap", "overall", [["5", 5], ["alright", 5], ["terrible", 1], ["good", 7], ["bit rubbish", 3], ["great", 9]]),
];
