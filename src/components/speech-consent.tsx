"use client";

import { Mic } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Asked once, before the microphone first opens with speech to text that may not stay on the device. */
export function SpeechConsent({ onYes, onNo }: { onYes: () => void; onNo: () => void }) {
  return (
    <div role="group" aria-label="Before you use the microphone" className="grid gap-3 rounded-2xl border-2 border-primary/40 bg-secondary/40 p-4">
      <p role="status" className="text-base">
        To turn speech into text, your browser may send the sound to its maker (Google, Apple or Microsoft).
      </p>
      <div className="flex flex-wrap gap-2">
        {/* The microphone opens straight from this tap: Safari needs that. */}
        <Button type="button" size="lg" className="h-12 flex-1 text-base" onClick={onYes}>
          <Mic /> Use the microphone
        </Button>
        <Button type="button" size="lg" variant="outline" className="h-12 flex-1 text-base" onClick={onNo}>
          I&apos;ll type instead
        </Button>
      </div>
    </div>
  );
}
