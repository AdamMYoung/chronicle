import { describe, expect, it } from "vitest";
import { csvCell } from "./csv";

describe("CSV cells", () => {
  it.each(["=1+1", "+44", "-2+3", "@SUM(A1)", "\tx", "- felt sick"])("stops %j running as a formula", (s) => {
    expect(csvCell(s)).toBe(`'${s}`);
  });
  it("quotes as well where needed", () => {
    expect(csvCell('=HYPERLINK("x","y")')).toBe(`"'=HYPERLINK(""x"",""y"")"`);
    expect(csvCell("\rx")).toBe(`"'\rx"`);
  });
  it.each(["-3", "-2.5", "7", "Nausea; Severity: 4/10", ""])("leaves %j alone", (s) => {
    expect(csvCell(s)).toBe(s);
  });
});
