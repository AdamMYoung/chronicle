"use client";

/**
 * File-based backup. This is how iCloud (and any other storage) works today:
 * on iPhone/iPad the share sheet offers "Save to Files → iCloud Drive"; on a
 * Mac or PC the file can be saved into an iCloud Drive, OneDrive or Dropbox
 * folder. Restoring merges the file into this device's diary.
 */
import { setSetting } from "@/lib/db";
import { buildSnapshot, mergeSnapshot, parse, serialise, type MergeResult } from "./snapshot";

export async function createBackupFile(passphrase?: string): Promise<File> {
  const snap = await buildSnapshot();
  const text = await serialise(snap, passphrase || undefined);
  const stamp = new Date().toISOString().slice(0, 10);
  const name = `chronicle-backup-${stamp}${passphrase ? "-encrypted" : ""}.json`;
  return new File([text], name, { type: "application/json" });
}

/** Use the native share sheet where it supports files, else download. */
export async function shareOrDownload(file: File): Promise<"shared" | "downloaded"> {
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.canShare?.({ files: [file] }) && /iPhone|iPad|Android/i.test(navigator.userAgent)) {
    try {
      await nav.share({ files: [file], title: "Chronicle backup" });
      await setSetting("lastBackupAt", Date.now());
      return "shared";
    } catch (e) {
      if ((e as Error).name === "AbortError") throw e;
      // fall through to download
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  await setSetting("lastBackupAt", Date.now());
  return "downloaded";
}

export async function restoreBackupFile(file: File, passphrase?: string): Promise<MergeResult> {
  const text = await file.text();
  const snap = await parse(text, passphrase || undefined);
  return mergeSnapshot(snap);
}
