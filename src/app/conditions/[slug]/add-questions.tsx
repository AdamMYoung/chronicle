"use client";

import { ListPlus } from "lucide-react";
import { toast } from "sonner";
import { getMeta, setMeta } from "@/lib/db";
import { Button } from "@/components/ui/button";

export function AddQuestions({ questions }: { questions: string[] }) {
  return (
    <Button
      variant="outline"
      className="justify-self-start"
      onClick={async () => {
        const existing = await getMeta<string>("reportQuestions", "");
        const missing = questions.filter((q) => !existing.includes(q));
        const next = [existing.trim(), ...missing.map((q) => `• ${q}`)].filter(Boolean).join("\n");
        await setMeta("reportQuestions", next);
        toast.success(missing.length ? "Added to your GP report" : "Already in your GP report");
      }}
    >
      <ListPlus /> Add these to my GP report
    </Button>
  );
}
