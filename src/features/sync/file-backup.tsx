"use client";

import { useRef, useState } from "react";
import { Download, Loader2, Smartphone, Upload } from "lucide-react";
import { toast } from "sonner";
import { useBusy } from "@/hooks/use-busy";
import { useSetting } from "@/hooks/use-data";
import { whenSaved } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { createBackupFile, restoreBackupFile, shareOrDownload } from "./backup-file";
import { PassphraseRequiredError, skippedNote } from "./snapshot";

export function FileBackup() {
  const [pass] = useSetting("syncPassphrase");
  const [last] = useSetting("lastBackupAt");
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
      <p className="text-sm">Last backup: {whenSaved(last)}</p>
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

