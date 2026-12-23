import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { addCsp, inlineScriptHashes } from "../../scripts/csp.mjs";

const hash = (s: string) => `'sha256-${createHash("sha256").update(s).digest("base64")}'`;
const page = `<!DOCTYPE html><html><head><meta charSet="utf-8"/><script src="/a.js" async=""></script></head><body><script>theme()</script><script type="application/ld+json">{}</script><script>self.__next_f.push([1,"é"])</script></body></html>`;

describe("script policy for exported pages", () => {
  it("hashes each inline script that runs, and nothing else", () => {
    expect(inlineScriptHashes(page)).toEqual([hash("theme()"), hash('self.__next_f.push([1,"é"])')]);
  });

  it("goes straight after the character set, with no unsafe-inline", () => {
    const out = addCsp(page);
    expect(out).toContain(`<meta charSet="utf-8"/><meta http-equiv="Content-Security-Policy" content="script-src 'self' https://accounts.google.com ${hash("theme()")}`);
    expect(out).not.toContain("unsafe-inline");
  });

  it("fails the build rather than leave a page out", () => {
    expect(() => addCsp("<html></html>")).toThrow();
  });
});
