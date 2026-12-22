import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const meta = new Map<string, unknown>();
vi.mock("@/lib/db", () => ({
  getMeta: async (k: string, fallback: unknown) => meta.get(k) ?? fallback,
  setMeta: async (k: string, v: unknown) => void meta.set(k, v),
}));

/** Google's sign-in, pretend: hands out a token at once and remembers what was revoked. */
function fakeGoogle(revoked: string[]) {
  return {
    accounts: {
      oauth2: {
        initTokenClient: (cfg: { callback: (r: object) => void }) => ({
          requestAccessToken: () => cfg.callback({ access_token: "tok", expires_in: 3600 }),
        }),
        hasGrantedAllScopes: () => true,
        revoke: (t: string, done: (r: { successful: boolean }) => void) => {
          revoked.push(t);
          done({ successful: true });
        },
      },
    },
  };
}

async function load() {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_GOOGLE_CLIENT_ID", "client");
  return import("./google-drive");
}

let revoked: string[];
beforeEach(() => {
  meta.clear();
  revoked = [];
  vi.stubGlobal("window", { google: fakeGoogle(revoked) });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("disconnecting", () => {
  it("takes access away while there is a token", async () => {
    const drive = await load();
    await drive.authorise();
    expect(await drive.disconnectDrive()).toEqual({ revoked: true });
    expect(revoked).toEqual(["tok"]);
    expect(drive.hasValidToken()).toBe(false);
    expect(meta.get("driveConnected")).toBe(false);
  });

  it("says when access couldn't be taken away", async () => {
    const drive = await load();
    expect(await drive.disconnectDrive()).toEqual({ revoked: false });
    expect(revoked).toEqual([]);
    expect(meta.get("driveConnected")).toBe(false);
  });
});
