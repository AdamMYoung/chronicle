"use client";

import Link from "next/link";
import { Bell, HardDriveDownload, ListChecks, ShieldCheck, Smartphone, Trash2, WandSparkles } from "lucide-react";
import { toast } from "sonner";
import { useEntryCount, useSetting } from "@/hooks/use-data";
import { wipeAllData } from "@/lib/db";
import { plural, whenSaved } from "@/lib/format";
import { ConfirmButton } from "@/components/confirm-button";
import { Disclosure } from "@/components/disclosure";
import { LinkRow } from "@/components/link-row";
import { PageHeader, useVisibleTrackers } from "@/components/tracker-ui";
import { Button } from "@/components/ui/button";
import { ReminderForm } from "@/features/reminders/reminder-form";
import { useStorageKept } from "@/features/safety/storage";
import { FileBackup } from "@/features/sync/file-backup";
import { GoogleDrive } from "@/features/sync/drive-settings";
import { Passphrase } from "@/features/sync/passphrase";
import { Diaries } from "./diaries";

function StorageStatus() {
  const { kept, ask } = useStorageKept();
  if (kept === undefined) return null;
  return kept ? (
    <p className="text-sm text-muted-foreground">This browser has agreed not to clear your diary to free up space. A backup still covers a lost or broken device.</p>
  ) : (
    <div className="grid gap-2 text-sm">
      <p>This browser could clear your diary if the device runs low on space.</p>
      <Button
        variant="outline"
        className="h-11 justify-self-start px-4"
        onClick={async () => {
          await ask();
          if (!(await navigator.storage?.persisted?.())) toast.message("The browser said no for now. Adding Chronicle to your home screen can help, and so does a backup.");
        }}
      >
        Ask it to keep my diary
      </Button>
    </div>
  );
}

export function SettingsView() {
  const count = useEntryCount() ?? 0;
  const { trackers } = useVisibleTrackers();
  const [backup] = useSetting("lastBackupAt");
  const [drive] = useSetting("driveConnected");
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Settings" />
      <p className="mb-5 flex gap-2 text-sm text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
        <span>
          {plural(count, "entry", "entries")}, kept only on this device and wherever you choose to back up. We never see them.{" "}
          <Link href="/privacy/" className="underline">
            Privacy
          </Link>
        </span>
      </p>
      <div className="grid gap-3">
        <Disclosure id="sync" icon={HardDriveDownload} title="Backup and sync" text={drive ? "Google Drive is connected" : `Last backup: ${whenSaved(backup)}`}>
          <StorageStatus />
          <FileBackup />
          <GoogleDrive />
          <Passphrase />
        </Disclosure>
        <Disclosure id="diaries" icon={ListChecks} title="My diaries" text={`${trackers.length} showing. Hide, show or reorder them`}>
          <Diaries />
        </Disclosure>
        <LinkRow href="/setup/" icon={WandSparkles} title="Help me choose again" text="Three short questions. Your entries are kept" />
        <Disclosure id="reminders" icon={Bell} title="Reminders" text="From your own calendar, worded privately">
          <ReminderForm />
        </Disclosure>
        <Disclosure id="install" icon={Smartphone} title="Put it on my home screen" text="Opens like an app and works offline">
          <div className="grid gap-2 text-sm">
            <p>
              <strong>iPhone/iPad (Safari):</strong> tap Share, then <em>Add to Home Screen</em>.
            </p>
            <p>
              <strong>Android (Chrome):</strong> tap the ⋮ menu, then <em>Install app</em> or <em>Add to home screen</em>.
            </p>
          </div>
        </Disclosure>
        <Disclosure id="delete" icon={Trash2} title="Delete everything on this device" text="Backups and your Drive copy aren't touched">
          <div>
            <ConfirmButton
              title="Delete everything on this device?"
              description="All your entries and settings will be removed from this browser. This can't be undone, so save a backup first if you might want it."
              confirmLabel="Delete everything"
              onConfirm={async () => {
                await wipeAllData();
                toast.success("All data on this device deleted");
              }}
            >
              <Trash2 /> Delete all data
            </ConfirmButton>
          </div>
        </Disclosure>
      </div>
    </div>
  );
}
