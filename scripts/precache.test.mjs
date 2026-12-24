import { expect, it } from "vitest";
import { pagePath, plan } from "./precache.mjs";

it("saves the diary first and the reading later, with what each page needs", () => {
  const pages = new Map([
    ["/", '<script src="/_next/static/a.js"></script>'],
    ["/log/food/", '<script src="/_next/static/b.js"></script>'],
    ["/guides/urgent-help/", '<link href="/_next/static/c.css"/>'],
    ["/guides/food/", '<script src="/_next/static/d.js"></script>'],
    ["/404.html", ""],
  ]);
  const { first, rest } = plan(pages, ["a.js", "b.js", "c.css", "d.js", "lazy.js"].map((f) => `/_next/static/${f}`), ["/icon.svg"]);
  expect(first).toEqual(["/", "/_next/static/a.js", "/_next/static/b.js", "/_next/static/c.css", "/guides/urgent-help/", "/icon.svg", "/log/food/"]);
  expect(rest).toEqual(["/_next/static/d.js", "/_next/static/lazy.js", "/guides/food/"]);
});

it("knows where a file is served", () => {
  expect(["index.html", "log/food/index.html", "404.html"].map(pagePath)).toEqual(["/", "/log/food/", "/404.html"]);
});
