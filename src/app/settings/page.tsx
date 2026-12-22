"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp, Cloud, CloudOff, Download, KeyRound, Loader2, RefreshCw, ShieldCheck, Smartphone, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { useEntryCount, useMeta, usePendingChanges, usePersistentState } from "@/hooks/use-data";
import { useDriveAccess } from "@/hooks/use-drive";
import { changesLabel } from "@/components/drive-sync";
import { moveTo } from "@/lib/gestures";
import { wipeAllData } from "@/lib/db";
import { createBackupFile, restoreBackupFile, shareOrDownload } from "@/lib/sync/backup-file";
import { PassphraseRequiredError, skippedNote, type MergeResult } from "@/lib/sync/snapshot";
import { GOOGLE_PERMISSIONS_URL, connectDrive, deleteCloudCopy, disconnectDrive, driveConfigured, preloadGis, syncNow } from "@/lib/sync/google-drive";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { PageHeader, TrackerIcon, useVisibleTrackers } from "@/components/tracker-ui";
import { ConfirmButton } from "@/components/confirm-button";

function when(ts: number | null) {
  return ts ? new Date(ts).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }) : "never";
}

function useBusy() {
  const [busy, setBusy] = useState<string | null>(null);
  const run = async (key: string, fn: () => Promise<void>) => {
    setBusy(key);
    try {
      await fn();
    } catch (e) {
      if ((e as Error).name !== "AbortError") toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  };
  return { busy, run };
}

function Diaries() {
  const [hidden, setHidden] = useMeta<string[]>("hiddenTrackers", []);
  const { all, reorder } = useVisibleTrackers();
  const move = (id: string, by: number) => {
    const ids = all.map((t) => t.id as string);
    void reorder(moveTo(ids, id, ids.indexOf(id) + by));
  };
  return (
    <Card id="diaries" className="scroll-mt-20">
      <CardHeader>
        <CardTitle>Your diaries</CardTitle>
        <CardDescription>Show only the diaries you need. Hidden diaries keep their data and can be switched back on any time. Use the arrows to change the order.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-1">
        {all.map((t, i) => {
          const on = !hidden.includes(t.id);
          return (
            <div key={t.id} className="flex items-center gap-1">
            <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-xl px-2 py-2 hover:bg-accent">
              <TrackerIcon tracker={t} className="size-9" />
              <span className="flex-1">
                <span className="block font-medium">{t.name}</span>
                <span className="block text-sm text-muted-foreground">{t.description}</span>
              </span>
              <Switch checked={on} onCheckedChange={(v) => setHidden(v ? hidden.filter((x) => x !== t.id) : [...hidden, t.id])} aria-label={`Show ${t.name}`} />
            </label>
            <div className="grid shrink-0">
              <Button variant="ghost" size="icon-sm" className="h-8 w-10" disabled={i === 0} aria-label={`Move ${t.name} up`} onClick={() => move(t.id, -1)}>
                <ChevronUp />
              </Button>
              <Button variant="ghost" size="icon-sm" className="h-8 w-10" disabled={i === all.length - 1} aria-label={`Move ${t.name} down`} onClick={() => move(t.id, 1)}>
                <ChevronDown />
              </Button>
            </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

function Passphrase() {
  const [saved, setPass] = usePersistentState("syncPassphrase", "");
  const [show, setShow] = useState(false);
  const [draft, setDraft] = useState("");
  /** A first passphrase saves as it is typed. A new one replaces the old only on Save. */
  const [mode, setMode] = useState<"first" | "replace" | null>(null);
  // A saved passphrase is never put back into the box.
  const hidden = !!saved && mode === null;
  const close = () => {
    setMode(null);
    setDraft("");
    setShow(false);
  };
  return (
    <div className="grid gap-2 rounded-xl border p-4">
      <div className="flex items-center gap-2 font-medium">
        <KeyRound className="size-4" /> Encryption passphrase (optional, recommended)
      </div>
      <p className="text-sm text-muted-foreground">
        If set, backups and Google Drive copies are encrypted on this device before they leave it, so only someone with the passphrase can read them. It&apos;s
        stored only on this device, so use the same one on your other devices. <strong>If you forget it, encrypted copies can&apos;t be recovered.</strong>
      </p>
      <p className="text-sm text-muted-foreground">On a shared phone or computer, anyone using this browser can open your diary.</p>
      {hidden ? (
        <div className="flex flex-wrap items-center gap-2">
          <p className="mr-2 text-sm font-medium">A passphrase is saved.</p>
          <Button variant="outline" className="h-10" onClick={() => setMode("replace")}>
            Replace
          </Button>
          <Button variant="ghost" className="h-10" onClick={() => setPass("")}>
            Remove
          </Button>
        </div>
      ) : (
        <div className="flex max-w-md flex-wrap gap-2">
          <Input
            type={show ? "text" : "password"}
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              if (mode === "replace") return;
              setMode("first");
              setPass(e.target.value);
            }}
            placeholder={mode === "replace" ? "The new phrase" : "A memorable phrase"}
            aria-label="Passphrase"
            className="h-10 min-w-0 flex-1"
            autoComplete="new-password"
          />
          <Button variant="outline" className="h-10" onClick={() => setShow((s) => !s)}>
            {show ? "Hide" : "Show"}
          </Button>
          {mode === "replace" && (
            <>
              <Button
                className="h-10"
                disabled={!draft}
                onClick={() => {
                  setPass(draft);
                  close();
                }}
              >
                Save
              </Button>
              <Button variant="ghost" className="h-10" onClick={close}>
                Cancel
              </Button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function GoogleDrive() {
  const [connected] = useMeta("driveConnected", false);
  const [last] = useMeta<number | null>("driveLastSync", null);
  const pending = usePendingChanges() ?? 0;
  const hasAccess = useDriveAccess();
  const { busy, run } = useBusy();
  /** Disconnected here, but Google still lists Chronicle. */
  const [stillListed, setStillListed] = useState(false);
  // Get Google's sign-in ready before the tap, so the first tap opens it.
  const [gisReady, setGisReady] = useState(false);
  useEffect(() => {
    let live = true;
    preloadGis().then(() => live && setGisReady(true));
    return () => {
      live = false;
    };
  }, []);
  const report = (r: MergeResult) =>
    toast.success((r.added + r.updated ? `Synced – ${r.added} added, ${r.updated} updated from Drive.` : "Synced with Google Drive.") + skippedNote(r));

  return (
    <div className="grid gap-3 rounded-xl border p-4">
      <div className="flex items-center gap-2 font-medium">
        {connected ? <Cloud className="size-4 text-primary" /> : <CloudOff className="size-4" />} Google Drive
      </div>
      <p className="text-sm text-muted-foreground">
        Keeps a copy in a hidden app folder in <em>your</em> Google Drive and keeps your devices in step. Your browser talks to Google directly. Chronicle has no
        server and can only see the one file it creates, not the rest of your Drive.
      </p>
      {!connected && stillListed && (
        <p role="status" className="text-sm">
          Chronicle is disconnected on this device. To remove its access to your Google Drive, visit{" "}
          <a href={GOOGLE_PERMISSIONS_URL} target="_blank" rel="noreferrer" className="font-medium underline">
            your Google Account
          </a>
          .
        </p>
      )}
      {!driveConfigured() ? (
        <Alert>
          <AlertDescription>Google Drive sync isn&apos;t set up on this copy of Chronicle (no Google client ID configured). Use file backup below instead.</AlertDescription>
        </Alert>
      ) : connected ? (
        <>
          <p className="text-sm">
            Last synced: {when(last)}
            {pending > 0 ? ` · ${changesLabel(pending)} not synced yet` : ""}
          </p>
          <p className="text-sm text-muted-foreground">
            {hasAccess
              ? "Changes are being saved to Drive as you go."
              : "Google only lets Chronicle sync for about an hour after you tap Sync. When you next open the app, tap Sync once to carry on."}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button disabled={!!busy} onClick={() => run("sync", async () => { report(await syncNow()); })}>
              {busy === "sync" ? <Loader2 className="animate-spin" /> : <RefreshCw />} Sync now
            </Button>
            <Button variant="outline" disabled={!!busy} onClick={() =>
                run("disc", async () => {
                  setStillListed(!(await disconnectDrive()).revoked);
                  toast.success("Disconnected. Your Drive copy is still there.");
                })
              }>
              Disconnect
            </Button>
            <ConfirmButton
              disabled={!!busy}
              title="Delete your Google Drive copy?"
              description="This removes Chronicle's file from your Google Drive and disconnects it. Your diary on this device is kept."
              confirmLabel="Delete Drive copy"
              onConfirm={() =>
                run("del", async () => {
                  await deleteCloudCopy();
                  toast.success("Deleted from Google Drive");
                })
              }
            >
              <Trash2 /> Delete Drive copy
            </ConfirmButton>
          </div>
        </>
      ) : (
        <Button
          className="justify-self-start"
          disabled={!!busy || !gisReady}
          onClick={() =>
            run("connect", async () => {
              report(await connectDrive());
            })
          }
        >
          {busy === "connect" || !gisReady ? <Loader2 className="animate-spin" /> : <Cloud />} Connect Google Drive
        </Button>
      )}
    </div>
  );
}

function FileBackup() {
  const [pass] = useMeta("syncPassphrase", "");
  const [last] = useMeta<number | null>("lastBackupAt", null);
  const [encrypt, setEncrypt] = useState(true);
  const [restorePass, setRestorePass] = useState("");
  const [pending, setPending] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const { busy, run } = useBusy();

  const restore = (file: File, passphrase?: string) =>
    run("restore", async () => {
      try {
        const r = await restoreBackupFile(file, passphrase ?? (pass || undefined));
        setPending(null);
        setRestorePass("");
        toast.success(`Restored – ${r.added} added, ${r.updated} updated.${skippedNote(r)}`);
      } catch (e) {
        if (e instanceof PassphraseRequiredError) {
          setPending(file);
          toast.message("This backup is encrypted. Enter its passphrase.");
        } else throw e;
      }
    });

  return (
    <div className="grid gap-3 rounded-xl border p-4">
      <div className="flex items-center gap-2 font-medium">
        <Smartphone className="size-4" /> Backup file (iCloud Drive, Files, OneDrive…)
      </div>
      <p className="text-sm text-muted-foreground">
        Save a backup wherever you like. On iPhone or iPad, choose <strong>Save to Files → iCloud Drive</strong> from the share sheet. To move to a new device,
        restore the file there. Entries are merged, never duplicated.
      </p>
      <p className="text-sm">Last backup: {when(last)}</p>
      {pass && (
        <label className="flex items-center gap-3 text-sm">
          <Switch checked={encrypt} onCheckedChange={setEncrypt} /> Encrypt with my passphrase
        </label>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          disabled={!!busy}
          onClick={() =>
            run("backup", async () => {
              const file = await createBackupFile(pass && encrypt ? pass : undefined);
              const how = await shareOrDownload(file);
              toast.success(how === "shared" ? "Backup shared" : "Backup downloaded");
            })
          }
        >
          {busy === "backup" ? <Loader2 className="animate-spin" /> : <Download />} Back up now
        </Button>
        <Button variant="outline" disabled={!!busy} onClick={() => fileRef.current?.click()}>
          <Upload /> Restore from file
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) restore(f);
            e.target.value = "";
          }}
        />
      </div>
      {pending && (
        <div className="flex max-w-md gap-2">
          <Input type="password" value={restorePass} onChange={(e) => setRestorePass(e.target.value)} placeholder="Backup passphrase" className="h-10" />
          <Button className="h-10" onClick={() => restore(pending, restorePass)}>
            Unlock
          </Button>
        </div>
      )}
    </div>
  );
}

export default function SettingsPage() {
  const count = useEntryCount();
  return (
    <>
      <PageHeader title="Settings & sync" />
      <div className="grid gap-6">
        <Alert className="border-primary/30 bg-secondary/50">
          <ShieldCheck className="text-primary" />
          <AlertDescription className="text-foreground/90">
            No account, no tracking. Your {count ?? 0} entries are stored in this browser on this device. Chronicle never receives your health information. Backups go
            only to storage you choose. <Link href="/privacy/" className="underline">Privacy policy</Link> · <Link href="/terms/" className="underline">Terms</Link>
          </AlertDescription>
        </Alert>

        <Diaries />

        <Card id="sync" className="scroll-mt-20">
          <CardHeader>
            <CardTitle>Backup & sync</CardTitle>
            <CardDescription>
              Browsers can clear website data (for example if storage runs low, or after a long time unused on iPhone), so set up at least one backup.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <Passphrase />
            <GoogleDrive />
            <FileBackup />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Install on your phone</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 text-sm">
            <p>
              <strong>iPhone/iPad (Safari):</strong> tap Share, then <em>Add to Home Screen</em>.
            </p>
            <p>
              <strong>Android (Chrome):</strong> tap the ⋮ menu, then <em>Install app</em> or <em>Add to home screen</em>.
            </p>
            <p className="text-muted-foreground">Once installed it opens like an app and works offline.</p>
          </CardContent>
        </Card>

        <Card className="border-destructive/30">
          <CardHeader>
            <CardTitle>Delete everything on this device</CardTitle>
            <CardDescription>Removes all entries and settings from this browser. Backups and your Google Drive copy are not touched.</CardDescription>
          </CardHeader>
          <CardContent>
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
          </CardContent>
        </Card>
      </div>
    </>
  );
}
