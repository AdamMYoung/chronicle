"use client";

import { useState } from "react";
import { KeyRound } from "lucide-react";
import { useSettingInput } from "@/hooks/use-data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function Passphrase() {
  const [saved, setPass] = useSettingInput("syncPassphrase");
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

