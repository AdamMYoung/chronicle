import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { readUrlParams } from "./url-params";

describe("day and entry in the address", () => {
  it("reads them from after the #, and changes nothing", () => {
    const { params, cleaned } = readUrlParams("/calendar/", "", "#day=2026-03-10");
    expect(params.get("day")).toBe("2026-03-10");
    expect(cleaned).toBeNull();
  });

  it("reads an old link once, then moves it after the #", () => {
    const old = readUrlParams("/log/drink/", "?id=abc&allDay=1", "");
    expect([old.params.get("id"), old.params.get("allDay")]).toEqual(["abc", "1"]);
    expect(old.cleaned).toBe("/log/drink/#id=abc&allDay=1");
    // Reload, or back and forward: the same values again.
    const again = readUrlParams("/log/drink/", "", "#id=abc&allDay=1");
    expect(again.params.toString()).toBe(old.params.toString());
    expect(again.cleaned).toBeNull();
  });

  it("leaves other query values alone", () => {
    expect(readUrlParams("/calendar/", "?utm=x&day=2026-03-10", "").cleaned).toBe("/calendar/?utm=x#day=2026-03-10");
  });

  it("no link in the app puts them in a query", () => {
    const src = path.resolve(import.meta.dirname, "..");
    const files = readdirSync(src, { recursive: true, encoding: "utf8" }).filter((f) => /\.tsx?$/.test(f) && !f.includes(".test."));
    const bad = files.filter((f) => /[?&](day|id|like|allDay)=(\$\{|\d)/.test(readFileSync(path.join(src, f), "utf8")));
    expect(bad).toEqual([]);
  });
});
