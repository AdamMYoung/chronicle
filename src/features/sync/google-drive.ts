"use client";

/**
 * Google Drive sync – entirely client-side.
 *
 * Uses Google Identity Services (token model) to get a short-lived access
 * token for the `drive.appdata` scope, then talks directly from the browser
 * to the Drive REST API. Data goes to a hidden, app-only folder in the user's
 * own Drive. Chronicle has no backend, so nothing passes through our servers.
 *
 * `drive.appdata` is a non-sensitive scope: the app can only see files it
 * created in that hidden folder, never the rest of the user's Drive.
 *
 * Configure with NEXT_PUBLIC_GOOGLE_CLIENT_ID (an OAuth "Web application"
 * client with your site's origin listed under Authorised JavaScript origins).
 */
import { getSetting, setSetting } from "@/lib/db";
import { buildSnapshot, mergeSnapshot, parse, serialise, type MergeResult, type Snapshot } from "./snapshot";

export const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";
const SCOPE = "https://www.googleapis.com/auth/drive.appdata";
const FILE_NAME = "chronicle-sync.json";

type TokenResponse = { access_token?: string; expires_in?: number; error?: string };
type TokenClient = { requestAccessToken: (o?: { prompt?: string }) => void };
type GoogleOAuth = {
  accounts: {
    oauth2: {
      initTokenClient: (cfg: {
        client_id: string;
        scope: string;
        callback: (r: TokenResponse) => void;
        error_callback?: (e: { type: string; message?: string }) => void;
      }) => TokenClient;
      revoke: (token: string, done?: (r: { successful: boolean }) => void) => void;
      hasGrantedAllScopes: (r: TokenResponse, ...scopes: string[]) => boolean;
    };
  };
};

declare global {
  interface Window {
    google?: GoogleOAuth;
  }
}

let token: { value: string; expires: number } | null = null;
const tokenListeners = new Set<() => void>();

function setToken(next: typeof token) {
  token = next;
  for (const l of tokenListeners) l();
}

/** Subscribe to the token being gained or dropped (for useSyncExternalStore). */
export function subscribeToken(listener: () => void) {
  tokenListeners.add(listener);
  return () => tokenListeners.delete(listener);
}

export const driveConfigured = () => GOOGLE_CLIENT_ID.length > 0;
export const hasValidToken = () => !!token && token.expires > Date.now() + 30_000;
/** When the current token stops being usable, or 0 if there isn't one. */
export const tokenExpiresAt = () => (token ? token.expires - 30_000 : 0);

let gisLoading: Promise<GoogleOAuth> | null = null;

/**
 * Load Google's sign-in script ahead of time. Browsers only allow the sign-in
 * popup straight after a tap, so the script must already be there by then.
 */
export function preloadGis(): Promise<boolean> {
  if (!driveConfigured()) return Promise.resolve(false);
  return loadGis()
    .then((google) => {
      getTokenClient(google);
      return true;
    })
    .catch(() => false);
}

function loadGis(): Promise<GoogleOAuth> {
  if (gisLoading) return gisLoading;
  if (window.google?.accounts?.oauth2) return Promise.resolve(window.google);
  gisLoading = new Promise<GoogleOAuth>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.onload = () => (window.google ? resolve(window.google) : reject(new Error("Google sign-in failed to load")));
    s.onerror = () => reject(new Error("Couldn't reach Google. Check your connection."));
    document.head.appendChild(s);
  }).catch((e) => {
    gisLoading = null;
    throw e;
  }) as Promise<GoogleOAuth>;
  return gisLoading;
}

type Pending = { resolve: (token: string) => void; reject: (e: Error) => void };
let tokenClient: TokenClient | null = null;
let pending: Pending | null = null;

function errorFor(type: string, message?: string) {
  switch (type) {
    case "popup_failed_to_open":
      return "Your browser blocked Google's sign-in window. Allow pop-ups for this site, then try again.";
    case "popup_closed":
      return "The Google sign-in window was closed before it finished.";
    default:
      return message || "Google sign-in didn't finish. Please try again.";
  }
}

/**
 * One token client for the whole visit, created as soon as Google's script is
 * ready. Google's guidance is to create it up front, so a tap can open the
 * sign-in window straight away instead of after a network request, which
 * browsers (Safari especially) treat as an unwanted pop-up and block.
 */
function getTokenClient(google: GoogleOAuth): TokenClient {
  tokenClient ??= google.accounts.oauth2.initTokenClient({
    client_id: GOOGLE_CLIENT_ID,
    scope: SCOPE,
    callback: (r) => {
      const p = pending;
      pending = null;
      if (!p) return;
      if (r.error || !r.access_token) return p.reject(new Error(errorFor(r.error ?? "", "Google didn't give Chronicle access.")));
      // Google lets people untick individual permissions. Without this one,
      // every Drive request fails with 403.
      if (!google.accounts.oauth2.hasGrantedAllScopes(r, SCOPE)) {
        return p.reject(
          new Error("Chronicle needs permission to use its own app folder in your Google Drive. Connect again and leave that box ticked."),
        );
      }
      setToken({ value: r.access_token, expires: Date.now() + (r.expires_in ?? 3600) * 1000 });
      p.resolve(r.access_token);
    },
    error_callback: (e) => {
      const p = pending;
      pending = null;
      p?.reject(new Error(errorFor(e.type, e.message)));
    },
  });
  return tokenClient;
}

/** Ask Google for a token. Opens Google's window, so call it straight from a tap. */
function requestToken(google: GoogleOAuth, prompt: "" | "consent"): Promise<string> {
  const client = getTokenClient(google);
  pending?.reject(new Error("Google sign-in was restarted."));
  return new Promise<string>((resolve, reject) => {
    pending = { resolve, reject };
    client.requestAccessToken({ prompt });
  });
}

/** Must be called from a user gesture the first time (opens Google's popup). */
export function authorise(prompt: "" | "consent" = ""): Promise<string> {
  if (hasValidToken()) return Promise.resolve(token!.value);
  if (!driveConfigured()) return Promise.reject(new Error("Google Drive sync isn't configured on this site."));
  // Script already loaded: open Google's window now, inside the tap, with no
  // waiting first. This is what makes the first try work.
  const ready = window.google?.accounts?.oauth2;
  if (ready) return requestToken(window.google!, prompt);
  // Not loaded yet (shouldn't happen once Settings has preloaded it). Load it,
  // then try; if the browser blocks the window, the message says what to do.
  return loadGis().then((google) => requestToken(google, prompt));
}

async function api(path: string, init: RequestInit = {}, upload = false) {
  if (!hasValidToken()) throw new Error("Reconnect Google Drive to sync.");
  const base = upload ? "https://www.googleapis.com/upload/drive/v3" : "https://www.googleapis.com/drive/v3";
  const res = await fetch(`${base}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token!.value}`, ...(init.headers ?? {}) },
  });
  if (res.status === 401) {
    setToken(null);
    throw new Error("Google Drive access expired. Tap sync to reconnect.");
  }
  if (!res.ok) throw new Error(await driveErrorMessage(res));
  return res;
}

/** Turn a Drive API error response into something a person can act on. */
async function driveErrorMessage(res: Response): Promise<string> {
  let reason = "";
  let message = "";
  try {
    const body = (await res.json()) as {
      error?: { message?: string; errors?: { reason?: string }[]; details?: { reason?: string }[] };
    };
    reason = body.error?.errors?.[0]?.reason ?? body.error?.details?.find((d) => d.reason)?.reason ?? "";
    message = body.error?.message ?? "";
  } catch {
    /* not JSON */
  }
  console.warn("Google Drive error", res.status, reason, message);
  if (res.status === 403) {
    if (/accessNotConfigured|SERVICE_DISABLED/i.test(reason) || /has not been used|is disabled/i.test(message)) {
      return "Google Drive sync isn't switched on for this site yet (the Drive API is disabled in its Google project). Please try again later.";
    }
    if (/insufficient|scope/i.test(reason) || /insufficient|scope/i.test(message)) {
      setToken(null);
      return "Chronicle doesn't have permission to use its app folder in your Drive. Connect again and leave that box ticked.";
    }
    if (/rateLimit|userRateLimit/i.test(reason)) return "Google Drive is busy. Please wait a minute and try again.";
    if (/storageQuota/i.test(reason)) return "Your Google Drive is full, so the backup couldn't be saved.";
  }
  return `Google Drive error (${res.status})${message ? `: ${message}` : ""}`;
}

/** Every copy, newest first. Two devices connecting at once can each make one. */
async function findFiles(): Promise<string[]> {
  const q = encodeURIComponent(`name='${FILE_NAME}'`);
  const ids: string[] = [];
  let page = "";
  do {
    const res = await api(`/files?spaces=appDataFolder&q=${q}&orderBy=modifiedTime%20desc&fields=nextPageToken,files(id)&pageSize=100${page}`);
    const json = (await res.json()) as { files: { id: string }[]; nextPageToken?: string };
    ids.push(...json.files.map((f) => f.id));
    page = json.nextPageToken ? `&pageToken=${encodeURIComponent(json.nextPageToken)}` : "";
  } while (page);
  return ids;
}

async function upload(fileId: string | null, body: string) {
  if (fileId) {
    await api(`/files/${fileId}?uploadType=media`, { method: "PATCH", body, headers: { "Content-Type": "application/json" } }, true);
    return fileId;
  }
  const boundary = `chronicle${Math.random().toString(36).slice(2)}`;
  const meta = JSON.stringify({ name: FILE_NAME, parents: ["appDataFolder"], mimeType: "application/json" });
  const multipart =
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n` +
    `--${boundary}\r\nContent-Type: application/json\r\n\r\n${body}\r\n--${boundary}--`;
  const res = await api(
    `/files?uploadType=multipart&fields=id`,
    { method: "POST", body: multipart, headers: { "Content-Type": `multipart/related; boundary=${boundary}` } },
    true,
  );
  return ((await res.json()) as { id: string }).id;
}

/**
 * What Drive held that this version couldn't read goes back up as it was, so
 * syncing never loses it: a newer version of Chronicle may understand it.
 */
function keepUnread(snap: Snapshot, { skipped, skippedRecords }: MergeResult): Snapshot {
  if (!skipped.length && !skippedRecords.length) return snap;
  return { ...snap, entries: withUnread(snap.entries, skipped), records: withUnread(snap.records ?? [], skippedRecords) };
}

function withUnread<T extends { id: string }>(have: T[], unread: unknown[]): T[] {
  type Loose = { id?: unknown; updatedAt?: unknown } | null;
  const time = (e: unknown) => Number((e as Loose)?.updatedAt) || 0;
  const key = (e: unknown) => (typeof (e as Loose)?.id === "string" ? (e as { id: string }).id : JSON.stringify(e));
  const all = new Map<string, unknown>(have.map((e) => [e.id, e]));
  for (const e of unread) {
    const mine = all.get(key(e));
    if (mine === undefined || time(e) > time(mine)) all.set(key(e), e);
  }
  return [...all.values()] as T[];
}

/** Pull the cloud copy, merge it locally, then push the merged result back. */
export async function syncWithDrive(): Promise<MergeResult> {
  // Anything saved after this moment counts as not yet synced.
  const startedAt = Date.now();
  const passphrase = (await getSetting("syncPassphrase")) || undefined;
  const [fileId = null, ...extras] = await findFiles();
  const result: MergeResult = { added: 0, updated: 0, unchanged: 0, skipped: [], skippedRecords: [] };
  const merge = async (id: string) => {
    const text = await (await api(`/files/${id}?alt=media`)).text();
    if (!text.trim()) return;
    const r = await mergeSnapshot(await parse(text, passphrase));
    result.added += r.added;
    result.updated += r.updated;
    result.unchanged += r.unchanged;
    result.skipped.push(...r.skipped);
    result.skippedRecords.push(...r.skippedRecords);
  };
  if (fileId) await merge(fileId);
  // Spare copies are merged in too. One that can't be read is left alone.
  const merged: string[] = [];
  for (const id of extras) {
    try {
      await merge(id);
      merged.push(id);
    } catch (e) {
      console.warn("Couldn't merge a spare Drive copy", e);
    }
  }
  const snap = keepUnread(await buildSnapshot(), result);
  await upload(fileId, await serialise(snap, passphrase));
  // Only now that everything in them is in the main copy. A failed delete is tried again next time.
  for (const id of merged) await api(`/files/${id}`, { method: "DELETE" }).catch(() => {});
  await setSetting("driveConnected", true);
  await setSetting("driveLastSync", startedAt);
  return result;
}

export async function connectDrive(): Promise<MergeResult> {
  await authorise("consent");
  return syncWithDrive();
}

export async function syncNow(): Promise<MergeResult> {
  await authorise("");
  return (await syncOnce()) as MergeResult;
}

/** Remove the copy stored in the user's Drive and disconnect. */
export async function deleteCloudCopy() {
  await authorise("");
  for (const id of await findFiles()) await api(`/files/${id}`, { method: "DELETE" });
  await disconnectDrive();
}

/** Where people can take Chronicle's access away themselves. */
export const GOOGLE_PERMISSIONS_URL = "https://myaccount.google.com/permissions";

/** Ask Google to end Chronicle's access. Only possible while we hold a token. */
function revokeAccess(): Promise<boolean> {
  const oauth = window.google?.accounts?.oauth2;
  if (!oauth || !token || token.expires <= Date.now()) return Promise.resolve(false);
  const value = token.value;
  return new Promise((resolve) => {
    // Google may never answer, offline for example.
    const giveUp = setTimeout(() => resolve(false), 5000);
    oauth.revoke(value, (r) => {
      clearTimeout(giveUp);
      resolve(!!r?.successful);
    });
  });
}

/** Disconnect this device. `revoked` is false if Google still lists Chronicle as having access. */
export async function disconnectDrive(): Promise<{ revoked: boolean }> {
  const revoked = await revokeAccess();
  setToken(null);
  await setSetting("driveConnected", false);
  return { revoked };
}

let timer: ReturnType<typeof setTimeout> | null = null;
let running: Promise<unknown> | null = null;

/** Run one sync at a time; a request while one is running waits for it. */
function syncOnce() {
  running ??= syncWithDrive().finally(() => {
    running = null;
  });
  return running;
}

/** After local changes, quietly push to Drive if we already hold a valid token. */
export function scheduleAutoSync() {
  if (!hasValidToken()) return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = null;
    void flushAutoSync();
  }, 4000);
}

/**
 * Push now if there's anything waiting and we still have access. Used when the
 * person switches away from or closes the app. Never opens a Google popup.
 */
export async function flushAutoSync(): Promise<boolean> {
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
  if (!hasValidToken()) return false;
  try {
    if (!(await getSetting("driveConnected"))) return false;
    await syncOnce();
    return true;
  } catch {
    return false; // the sync status will show the changes as not synced yet
  }
}
