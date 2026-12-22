import { describe, expect, it } from "vitest";
import { axisOf, inOrder, mergeOrder, moveTo, pageTurn, stepAt } from "./gestures";

describe("gestures", () => {
  it("leaves scrolling alone unless a swipe is clearly sideways", () => {
    expect(axisOf(4, 3)).toBeNull();
    expect(axisOf(20, 5)).toBe("x");
    expect(axisOf(12, 11)).toBe("y");
    expect(axisOf(2, 15)).toBe("y");
  });
  it("turns a page on a long drag or a flick, not a nudge", () => {
    expect(pageTurn(-120, 600, 360)).toBe(1);
    expect(pageTurn(120, 600, 360)).toBe(-1);
    expect(pageTurn(-40, 50, 360)).toBe(1);
    expect(pageTurn(-40, 400, 360)).toBe(0);
  });
  it("finds the number under a finger, and stops at the ends", () => {
    const at = (x: number) => stepAt(x, 100, 330, 0, 10);
    expect([at(0), at(101), at(130), at(265), at(429), at(900)]).toEqual([0, 0, 1, 5, 10, 10]);
  });
  it("keeps a saved order, new diaries last and hidden ones in place", () => {
    const ids = (s: string) => [...s].map((id) => ({ id }));
    expect(inOrder(ids("abcd"), ["c", "a"]).map((x) => x.id).join("")).toBe("cabd");
    expect(moveTo([..."abcd"], "d", 1).join("")).toBe("adbc");
    expect(mergeOrder([..."abcd"], [..."dca"]).join("")).toBe("dbca");
  });
});
