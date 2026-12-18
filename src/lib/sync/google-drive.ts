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
import { getMeta, setMeta } from "@/lib/db";
import { buildSnapshot, mergeSnapshot, parse, serialise, type MergeResult } from "./snapshot";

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
      revoke: (token: string, done?: () => void) => void;
    };
  };
};

declare global {
  interface Window {
    google?: GoogleOAuth;
  }
}

let token: { value: string; expires: number } | null = null;

export const driveConfigured = () => GOOGLE_CLIENT_ID.length > 0;
export const hasValidToken = () => !!token && token.expires > Date.now() + 30_000;

function loadGis(): Promise<GoogleOAuth> {
  if (window.google?.accounts?.oauth2) return Promise.resolve(window.google);
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.onload = () => (window.google ? resolve(window.google) : reject(new Error("Google sign-in failed to load")));
    s.onerror = () => reject(new Error("Couldn't reach Google. Check your connection."));
    document.head.appendChild(s);
  });
}

/** Must be called from a user gesture the first time (opens Google's popup). */
export async function authorise(prompt: "" | "consent" = ""): Promise<string> {
  if (hasValidToken()) return token!.value;
  if (!driveConfigured()) throw new Error("Google Drive sync isn't configured on this site.");
  const google = await loadGis();
  return new Promise((resolve, reject) => {
    const client = google.accounts.oauth2.initTokenClient({
      client_id: GOOGLE_CLIENT_ID,
      scope: SCOPE,
      callback: (r) => {
        if (r.error || !r.access_token) return reject(new Error(r.error ?? "Google didn't grant access"));
        token = { value: r.access_token, expires: Date.now() + (r.expires_in ?? 3600) * 1000 };
        resolve(r.access_token);
      },
      error_callback: (e) => reject(new Error(e.message ?? e.type)),
    });
    client.requestAccessToken({ prompt });
  });
}

async function api(path: string, init: RequestInit = {}, upload = false) {
  if (!hasValidToken()) throw new Error("Reconnect Google Drive to sync.");
  const base = upload ? "https://www.googleapis.com/upload/drive/v3" : "https://www.googleapis.com/drive/v3";
  const res = await fetch(`${base}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token!.value}`, ...(init.headers ?? {}) },
  });
  if (res.status === 401) {
    token = null;
    throw new Error("Google Drive access expired. Tap sync to reconnect.");
  }
  if (!res.ok) throw new Error(`Google Drive error (${res.status})`);
  return res;
}

async function findFile(): Promise<string | null> {
  const q = encodeURIComponent(`name='${FILE_NAME}'`);
  const res = await api(`/files?spaces=appDataFolder&q=${q}&fields=files(id,modifiedTime)&pageSize=10`);
  const json = (await res.json()) as { files: { id: string }[] };
  return json.files[0]?.id ?? null;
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

/** Pull the cloud copy, merge it locally, then push the merged result back. */
export async function syncWithDrive(): Promise<MergeResult> {
  const passphrase = (await getMeta<string>("syncPassphrase", "")) || undefined;
  const fileId = await findFile();
  let result: MergeResult = { added: 0, updated: 0, unchanged: 0 };
  if (fileId) {
    const res = await api(`/files/${fileId}?alt=media`);
    const text = await res.text();
    if (text.trim()) result = await mergeSnapshot(await parse(text, passphrase));
  }
  const snap = await buildSnapshot();
  await upload(fileId, await serialise(snap, passphrase));
  await setMeta("driveConnected", true);
  await setMeta("driveLastSync", Date.now());
  return result;
}

export async function connectDrive(): Promise<MergeResult> {
  await authorise("consent");
  return syncWithDrive();
}

export async function syncNow(): Promise<MergeResult> {
  await authorise("");
  return syncWithDrive();
}

/** Remove the copy stored in the user's Drive and disconnect. */
export async function deleteCloudCopy() {
  await authorise("");
  const id = await findFile();
  if (id) await api(`/files/${id}`, { method: "DELETE" });
  await disconnectDrive();
}

export async function disconnectDrive() {
  if (token && window.google) window.google.accounts.oauth2.revoke(token.value);
  token = null;
  await setMeta("driveConnected", false);
}

let timer: ReturnType<typeof setTimeout> | null = null;
/** After local changes, quietly push to Drive if we already hold a valid token. */
export function scheduleAutoSync() {
  if (!hasValidToken()) return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(async () => {
    try {
      if (await getMeta("driveConnected", false)) await syncWithDrive();
    } catch {
      /* the status indicator will prompt the user to sync manually */
    }
  }, 4000);
}
