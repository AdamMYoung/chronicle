import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const meta = new Map<string, unknown>();
const local: string[] = [];
vi.mock("./snapshot", () => ({
  parse: async (text: string) => {
    if (text === "unreadable") throw new Error("no");
    return JSON.parse(text);
  },
  mergeSnapshot: async (s: { entries: string[] }) => {
    const skipped = s.entries.filter((e) => typeof e !== "string");
    const read = s.entries.filter((e) => typeof e === "string");
    local.push(...read);
    return { added: read.length, updated: 0, unchanged: 0, skipped };
  },
  buildSnapshot: async () => ({ entries: local.map((e) => e) }),
  serialise: async (s: object) => JSON.stringify(s),
}));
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
  local.length = 0;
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

/** A pretend app folder holding files by id, newest first. */
function fakeDrive(files: Map<string, string>) {
  const log: string[] = [];
  vi.stubGlobal("fetch", async (url: string, init: RequestInit = {}) => {
    const method = init.method ?? "GET";
    const id = /\/files\/([^?]+)/.exec(url)?.[1];
    if (method === "DELETE") files.delete(id!);
    if (method === "PATCH") files.set(id!, init.body as string);
    if (method !== "GET") log.push(`${method} ${id}`);
    return new Response(method === "GET" && id ? files.get(id) : JSON.stringify({ files: [...files.keys()].map((f) => ({ id: f })) }));
  });
  return log;
}
const copy = (...entries: string[]) => JSON.stringify({ entries });

describe("more than one copy in Drive", () => {
  it("merges them all into one before removing the spares", async () => {
    const files = new Map([["a", copy("1")], ["b", copy("2")], ["c", copy("3")]]);
    const log = fakeDrive(files);
    const drive = await load();
    await drive.authorise();
    expect((await drive.syncNow()).added).toBe(3);
    expect(log).toEqual(["PATCH a", "DELETE b", "DELETE c"]);
    expect([...files]).toEqual([["a", copy("1", "2", "3")]]);
  });

  it("keeps entries it couldn't read in the merged copy", async () => {
    const files = new Map([["a", copy("1")], ["b", JSON.stringify({ entries: [{ id: "new" }] })]]);
    fakeDrive(files);
    const drive = await load();
    await drive.authorise();
    await drive.syncNow();
    expect(JSON.parse(files.get("a")!).entries).toContainEqual({ id: "new" });
  });

  it("keeps a spare it can't read", async () => {
    const files = new Map([["a", copy("1")], ["b", "unreadable"]]);
    fakeDrive(files);
    const drive = await load();
    await drive.authorise();
    await drive.syncNow();
    expect(files.get("b")).toBe("unreadable");
  });

  it("deleting the Drive copy removes every one", async () => {
    const files = new Map([["a", copy("1")], ["b", copy("2")]]);
    fakeDrive(files);
    const drive = await load();
    await drive.authorise();
    await drive.deleteCloudCopy();
    expect(files.size).toBe(0);
  });
});
