import { afterEach, describe, expect, it } from "vitest";
import { rememberDoses } from "./doses";
import { EVAL_NOW } from "./eval";
import { answerAll, fillAll, parseUtterance, type Draft } from "./parse";

const read = (s: string) => parseUtterance(s, EVAL_NOW());
const meds = (d: Draft[]) => d.filter((x) => x.tracker === "medication");
const doses = (s: string) => meds(read(s)).map((d) => `${d.values.name}: ${d.values.dose ?? "-"}${d.doseFrom ? ` (${d.doseFrom})` : ""}`);
const reasons = (s: string) => meds(read(s)).map((d) => d.values.takenFor);
const head = (d: Draft[]) => d.find((x) => x.tracker === "headache")!;

afterEach(() => rememberDoses({}));

describe("doses", () => {
  it.each([
    // Nothing said: the full adult dose on the pack.
    ["took some paracetamol", ["Paracetamol: 2 × 500mg (pack)"]],
    ["took ibuprofen", ["Ibuprofen: 2 × 200mg (pack)"]],
    ["had some nurofen", ["Ibuprofen: 2 × 200mg (pack)"]],
    ["took cetirizine", ["Cetirizine: 1 × 10mg (pack)"]],
    // How many, but not how strong.
    ["took one paracetamol", ["Paracetamol: 1 × 500mg (strength)"]],
    ["popped a paracetamol", ["Paracetamol: 1 × 500mg (strength)"]],
    ["took a couple of ibuprofen", ["Ibuprofen: 2 × 200mg (strength)"]],
    ["paracetamol x2", ["Paracetamol: 2 × 500mg (strength)"]],
    ["took 2 tablets of paracetamol", ["Paracetamol: 2 × 500mg (strength)"]],
    ["i take paracetamol two", ["Paracetamol: 2 × 500mg (strength)"]],
    ["took half a paracetamol", ["Paracetamol: 0.5 × 500mg (strength)"]],
    ["took one ibuprofen and two paracetamol", ["Ibuprofen: 1 × 200mg (strength)", "Paracetamol: 2 × 500mg (strength)"]],
    // Said in full: never touched.
    ["took ibuprofen 400mg", ["Ibuprofen: 400mg"]],
    ["took ibuprofen 400", ["Ibuprofen: 400mg"]],
    ["took two 400mg ibuprofen", ["Ibuprofen: 2 × 400mg"]],
    ["took 1000mg of paracetamol", ["Paracetamol: 1000mg"]],
    ["took paracetamol 500mg and ibuprofen", ["Paracetamol: 500mg", "Ibuprofen: 2 × 200mg (pack)"]],
    // No single strength or no safe guess: left empty.
    ["took aspirin", ["Aspirin: -"]],
    ["took some co-codamol", ["Co-codamol: -"]],
    ["had some calpol", ["Paracetamol: -"]],
    ["took nurofen plus", ["Nurofen Plus: -"]],
    ["took nurofen plus a coffee", ["Ibuprofen: 2 × 200mg (pack)"]],
    ["took my gabapentin", ["Gabapentin: -"]],
    ["took two codeine", ["Codeine: -"]],
    ["took paracetamol three times today", ["Paracetamol: -"]],
  ])("%s", (say, want) => expect(doses(say)).toEqual(want));

  it("uses your own last dose before the one on the pack, but not over what was said", () => {
    rememberDoses({ paracetamol: "1 × 500mg", gabapentin: "300mg" });
    expect(doses("took some paracetamol")).toEqual(["Paracetamol: 1 × 500mg (last)"]);
    expect(doses("took two paracetamol")).toEqual(["Paracetamol: 2 × 500mg (strength)"]);
    expect(doses("took my gabapentin")).toEqual(["Gabapentin: 300mg (last)"]);
  });

  it("goes with the medicine when a guess at the name was wrong", () => {
    const d = read("took ibuprophen");
    const no = answerAll(d, d[0], "name", "no");
    expect([no[0].values.dose, no[0].doseFrom]).toEqual([undefined, undefined]);
    const other = answerAll(d, d[0], "name", "it was gabapentin");
    expect([other[0].values.name, other[0].values.dose, other[0].doseFrom]).toEqual(["Gabapentin", undefined, undefined]);
    const yes = answerAll(d, d[0], "name", "yes");
    expect([yes[0].values.name, yes[0].values.dose, yes[0].doseFrom]).toEqual(["Ibuprofen", "2 × 200mg", "pack"]);
  });
});

describe("what it was for", () => {
  it("joins a painkiller and a headache, both ways", () => {
    const d = read("had a headache and took some paracetamol");
    expect(head(d).values).toMatchObject({ medClass: ["simple"], medName: "Paracetamol 2 × 500mg" });
    expect(meds(d)[0]).toMatchObject({ for: head(d).id, values: { takenFor: "Headache" } });
  });
  it("lists every painkiller on the headache", () => {
    const d = read("bad headache about an 8 took two paracetamol and a sumatriptan");
    expect(head(d).values.medName).toBe("Paracetamol 2 × 500mg, Sumatriptan");
    expect(head(d).values.medClass).toEqual(["simple", "triptan"]);
  });
  it.each([
    ["took ibuprofen for my migraine", ["Migraine"]],
    ["heartburn so had some gaviscon", ["Heartburn / reflux"]],
    ["left knee pain about a 6 took ibuprofen", ["Pain: left knee"]],
    ["period pain an eight took ibuprofen", ["Period pain"]],
    // Nothing to do with each other.
    ["had a headache and took my omeprazole", [undefined]],
    ["headache at 2pm took ibuprofen at 8am", [undefined]],
    ["felt dizzy and took some paracetamol", [undefined]],
    ["took some paracetamol", [undefined]],
  ])("%s", (say, want) => expect(reasons(say)).toEqual(want));

  it("a stiff neck doesn't take the painkiller from the headache", () => {
    const d = read("headache since this morning about a 4 neck is stiff had a paracetamol at 11am");
    expect(meds(d)[0].values.takenFor).toBe("Headache");
    expect(head(d).values.medName).toBe("Paracetamol 1 × 500mg");
  });
  it("counts Nurofen Plus as a combination painkiller, because of the codeine", () => {
    expect(head(read("headache about a 6 took nurofen plus")).values).toMatchObject({ medClass: ["combination"], medName: "Nurofen Plus" });
  });
  it("picks the one said just before when there are two", () => {
    const d = read("headache about a 5. left knee pain about a 6 so took ibuprofen");
    expect(meds(d)[0].values.takenFor).toBe("Pain: left knee");
    expect(head(d).values.medName).toBeUndefined();
  });
  it("catches up when a question is answered", () => {
    const d = read("headache about a 6 took ibuprophen");
    expect(head(d).values.medName).toBeUndefined();
    const med = meds(d)[0];
    const after = answerAll(d, med, "name", "yes");
    expect(head(after).values.medName).toBe("Ibuprofen 2 × 200mg");
    expect(meds(after)[0].values.takenFor).toBe("Headache");
    const knee = read("knee pain 6 took ibuprofen");
    expect(meds(fillAll(knee, knee[0], "location", ["knee-r"]))[0].values.takenFor).toBe("Pain: right knee");
  });
});
