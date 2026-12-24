"use client";

import { CalendarHeart, HardDriveDownload, Moon, NotebookPen, Sunrise } from "lucide-react";
import { appointmentTitle } from "@/features/appointments/next";
import { MissedDays } from "@/features/catch-up/missed-days";
import { PromptCard } from "@/components/prompt-card";
import { dayLabel, relativeDay, timeLabel, todayKey } from "@/lib/format";
import { useSnooze } from "@/hooks/use-snooze";
import type { Prompt } from "./choose";

/** How each prompt looks. What gets shown, and in what order, is decided in choose.ts. */
export function Prompts({ prompts }: { prompts: Prompt[] }) {
  const { snooze } = useSnooze();
  if (!prompts.length) return null;
  return (
    <div className="grid grid-cols-1 gap-3">
      {prompts.map((p) => {
        const later = (days: number) => () => void snooze(p.id, days);
        switch (p.kind) {
          case "appointment-soon":
            return (
              <PromptCard
                key={p.id}
                icon={CalendarHeart}
                title={`${appointmentTitle(p.entry)} ${relativeDay(p.entry.day)}`}
                text={`${dayLabel(p.entry.day)}, ${timeLabel(p.entry.at)}`}
                action={{ label: "Get ready", href: "/appointments/" }}
                second={p.entry.day === todayKey() ? { label: "Open in the room", href: `/appointments/now/#id=${p.entry.id}` } : undefined}
                onLater={later(1)}
              />
            );
          case "appointment-after":
            return (
              <PromptCard key={p.id} icon={NotebookPen} title="What did they say?" text={`${appointmentTitle(p.entry)}, ${relativeDay(p.entry.day)}. Easiest while it's fresh.`} action={{ label: "Write it down", href: `/log/appointment/#id=${p.entry.id}` }} onLater={later(14)} />
            );
          case "follow-up":
            return (
              <PromptCard key={p.id} icon={CalendarHeart} title={`Follow-up due ${relativeDay(p.day)}`} text={`From ${appointmentTitle(p.entry)}, ${dayLabel(p.entry.day)}. Nothing booked here yet.`} action={{ label: "Open", href: "/appointments/" }} onLater={later(7)} />
            );
          case "sleep":
            return <PromptCard key={p.id} icon={Sunrise} title="How did you sleep?" action={{ label: "Log last night", href: "/log/sleep/" }} onLater={later(0.5)} />;
          case "recap":
            return <PromptCard key={p.id} icon={Moon} title="How was today?" text="Rate your day in a few taps." action={{ label: "Rate today", href: "/log/recap/" }} onLater={later(0.4)} />;
          case "missed":
            return <MissedDays key={p.id} days={p.days} onLater={later(3)} />;
          case "backup":
            return (
              <PromptCard key={p.id} icon={HardDriveDownload} title="Your diary is only on this device" text="If the browser is cleared or the phone is lost, it's gone. A backup takes a few seconds." action={{ label: "Back up", href: "/settings/#sync" }} onLater={later(14)} />
            );
        }
      })}
    </div>
  );
}
