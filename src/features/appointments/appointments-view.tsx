"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CalendarPlus, ClipboardList, FileText, FlaskConical, Milestone, PenLine, Plus } from "lucide-react";
import { useEntries } from "@/hooks/use-data";
import { useNow } from "@/hooks/use-now";
import { dayLabel, relativeDay, timeLabel, todayKey } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { LinkRow } from "@/components/link-row";
import { PageHeader } from "@/components/tracker-ui";
import { EntryRow } from "@/features/diary/entry-list";
import { AddAppointment } from "./add-appointment";
import { agendaOf, appointmentTitle } from "./next";
import { QuestionList } from "./questions";

/** Everything for seeing a doctor, in the order it's needed. */
export function AppointmentsView() {
  const entries = useEntries({ types: ["appointment"] });
  const now = useNow();
  const [adding, setAdding] = useState(false);
  const [all, setAll] = useState(false);
  const agenda = useMemo(() => (entries && now ? agendaOf(entries, now, todayKey()) : null), [entries, now]);
  if (!agenda) return <PageHeader title="For my doctor" />;
  const [next, ...later] = agenda.upcoming;
  const [after] = agenda.toWriteUp;
  const [follow] = agenda.followUps;
  const past = all ? agenda.past : agenda.past.slice(0, 3);

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="For my doctor" description="Get ready, get heard, and remember what was said." />
      <div className="grid grid-cols-1 gap-8">
        <section className="grid grid-cols-1 gap-3">
          {after && (
            <div className="grid grid-cols-1 gap-3 rounded-2xl border border-primary/30 bg-secondary/50 p-4">
              <p>
                <span className="block font-medium">What did they say?</span>
                <span className="block text-sm text-muted-foreground">
                  {appointmentTitle(after)}, {relativeDay(after.day)}
                </span>
              </p>
              <Button className="h-11 justify-self-start px-4 text-base" render={<Link href={`/log/appointment/#id=${after.id}`} />} nativeButton={false}>
                <PenLine /> Write it down
              </Button>
            </div>
          )}
          {next ? (
            <div className="grid gap-4 rounded-2xl border bg-card p-4">
              <div>
                <p className="text-sm font-medium text-primary first-letter:uppercase">{relativeDay(next.day)}</p>
                <h2 className="text-xl font-semibold">{appointmentTitle(next)}</h2>
                <p className="text-muted-foreground">
                  {dayLabel(next.day)}, {timeLabel(next.at)}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button className="h-11 px-4 text-base" render={<Link href={`/appointments/now/#id=${next.id}`} />} nativeButton={false}>
                  <ClipboardList /> Open in the room
                </Button>
                <Button variant="outline" className="h-11 px-4 text-base" render={<Link href={`/log/appointment/#id=${next.id}`} />} nativeButton={false}>
                  Change
                </Button>
                <Button variant="ghost" className="h-11 px-4 text-base" onClick={() => setAdding(true)}>
                  <Plus /> Another
                </Button>
              </div>
              {later.length > 0 && <p className="text-sm text-muted-foreground">Then: {later.map((e) => `${appointmentTitle(e)}, ${dayLabel(e.day)}`).join("; ")}</p>}
            </div>
          ) : (
            <Button variant="outline" className="h-14 rounded-2xl text-base" onClick={() => setAdding(true)}>
              <CalendarPlus /> Add an appointment
            </Button>
          )}
          {follow && (
            <p className="text-sm text-muted-foreground">
              {appointmentTitle(follow.from)} asked for a follow-up around {dayLabel(follow.day)}, and nothing is booked here yet.
            </p>
          )}
        </section>

        <section className="grid grid-cols-1 gap-3">
          <div>
            <h2 className="font-semibold">What I want to ask</h2>
            <p className="text-sm text-muted-foreground">These go at the top of your report. Condition pages have ideas.</p>
          </div>
          <QuestionList />
        </section>

        <section className="grid grid-cols-1 gap-3">
          <h2 className="font-semibold">To take with you</h2>
          <LinkRow href="/report/" icon={FileText} title="GP report" text="One page for your doctor, with the detail behind it" />
          <LinkRow href="/story/" icon={Milestone} title="My story so far" text="Everything that's happened, in order" />
          <LinkRow href="/results/" icon={FlaskConical} title="Test results" text="Your numbers over time" />
          <LinkRow href="/plans/" icon={ClipboardList} title="Diary plans" text="For when you've been asked to keep a diary" />
        </section>

        {agenda.past.length > 0 && (
          <section className="grid grid-cols-1 gap-2">
            <h2 className="font-semibold">Past appointments</h2>
            <div className="rounded-2xl border min-w-0 bg-card p-2 [--row-bg:var(--card)]">
              {past.map((e) => (
                <EntryRow key={e.id} entry={e} showDay />
              ))}
            </div>
            {agenda.past.length > past.length && (
              <Button variant="ghost" className="h-11 justify-self-start" onClick={() => setAll(true)}>
                Show all {agenda.past.length}
              </Button>
            )}
          </section>
        )}
      </div>
      <AddAppointment open={adding} onOpenChange={setAdding} day={next ? undefined : follow?.day} />
    </div>
  );
}
