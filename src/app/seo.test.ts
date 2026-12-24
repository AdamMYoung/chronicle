import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import sitemap from "@/app/sitemap";
import robots from "@/app/robots";
import { CONDITIONS } from "@/features/learn/conditions";
import { GUIDES } from "@/features/learn/guides";
import { pageMetadata, shorten } from "@/lib/seo";
import { SITE_URL, THEME_COLOR } from "@/lib/site";

describe("SEO", () => {
  it("lists every condition and guide once, with trailing slashes, and no private screens", () => {
    const urls = sitemap().map((s) => s.url);
    expect(new Set(urls).size).toBe(urls.length);
    for (const c of CONDITIONS) expect(urls).toContain(`${SITE_URL}/conditions/${c.slug}/`);
    for (const g of GUIDES) expect(urls).toContain(`${SITE_URL}/guides/${g.slug}/`);
    for (const u of urls) expect(u.endsWith("/")).toBe(true);
    for (const p of ["/log/", "/history/", "/settings/", "/report/", "/insights/", "/calendar/"]) expect(urls).not.toContain(`${SITE_URL}${p}`);
  });

  it("robots.txt points at the sitemap", () => {
    expect(robots().sitemap).toBe(`${SITE_URL}/sitemap.xml`);
  });

  it("gives every page a canonical address and matching social tags", () => {
    const m = pageMetadata({ title: "IBS", description: "About IBS", path: "/conditions/ibs/", type: "article" });
    expect(m.alternates?.canonical).toBe("/conditions/ibs/");
    expect(m.openGraph).toMatchObject({ type: "article", url: "/conditions/ibs/", siteName: "Chronicle" });
    expect(m.twitter).toMatchObject({ card: "summary_large_image" });
  });

  it("opens the installed app in the page's own colour", () => {
    expect(JSON.parse(readFileSync("public/manifest.webmanifest", "utf8"))).toMatchObject({ theme_color: THEME_COLOR.light, background_color: THEME_COLOR.light });
  });

  it("cuts long descriptions at a whole word", () => {
    expect(shorten("short")).toBe("short");
    const long = "word ".repeat(60).trim();
    const out = shorten(long)!;
    expect(out.length).toBeLessThanOrEqual(160);
    expect(out.endsWith("word…")).toBe(true);
  });

  it("keeps condition and guide descriptions a sensible length for search results", () => {
    for (const c of CONDITIONS) expect(c.summary.length, c.slug).toBeGreaterThan(40);
    for (const g of GUIDES) expect(g.description.length, g.slug).toBeGreaterThan(30);
  });
});
