"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, FileText } from "lucide-react";
import { toast } from "sonner";
import { saveEntry } from "@/lib/db";
import { dayLabel, shiftDay, todayKey } from "@/lib/format";
import { summariseForDoctor } from "@/features/report/summary";
import { useEntries } from "@/hooks/use-data";
import { useUrlParams } from "@/hooks/use-url-params";
import { useNow } from "@/hooks/use-now";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { agendaOf, appointmentTitle } from "./next";
import { useQuestions } from "./questions";

/** Big, short and easy to hand over: for reading from while nervous, foggy or in pain. */
export function InTheRoom() {
  const router = useRouter();
  const entries = useEntries();
  const now = useNow();
  const { raw, questions } = useQuestions();
  const [asked, setAsked] = useState<string[]>([]);
  const [said, setSaid] = useState("");
  const today = todayKey();
  const id = useUrlParams()?.get("id");

  // The one it was opened for. Failing that today's, then the next one, then one just gone.
  const appointment = useMemo(() => {
    if (!entries || !now) return undefined;
    const a = agendaOf(entries, now, today);
    const known = [...a.upcoming, ...a.past];
    return known.find((e) => e.id === id) ?? known.find((e) => e.day === today) ?? a.upcoming[0] ?? a.toWriteUp.find((e) => e.day >= shiftDay(today, -1));
  }, [entries, now, today, id]);
  const ahead = !!appointment && appointment.day > today;
  const facts = useMemo(() => {
    const from = shiftDay(today, -55);
    return entries ? summariseForDoctor(entries.filter((e) => e.day >= from && e.day <= today), raw) : null;
  }, [entries, raw, today]);
  if (!entries || !now || !facts) return null;

  const save = async () => {
    const outcome = said.trim();
    // Seen early: a time still to come would keep it in "upcoming".
    if (appointment) await saveEntry({ ...appointment, at: appointment.at > now.toISOString() ? now.toISOString() : appointment.at, values: { ...appointment.values, outcome: [appointment.values.outcome, outcome].filter(Boolean).join("\n") } });
    else await saveEntry({ type: "appointment", at: new Date().toISOString(), values: { kind: "gp", outcome } });
    toast.success("Saved with your appointments");
    router.push("/appointments/");
  };

  return (
    <div className="mx-auto grid max-w-2xl gap-10 text-lg">
      <h1 className="text-2xl font-semibold tracking-tight">{appointment ? appointmentTitle(appointment) : "My appointment"}
        {ahead && <span className="block text-base font-normal text-muted-foreground">{dayLabel(appointment.day)}</span>}
      </h1>

      <section className="grid gap-3">
        <h2 className="text-xl font-semibold">I want to ask</h2>
        {questions.length ? (
          <ul className="grid gap-2">
            {questions.map((q) => {
              const done = asked.includes(q);
              return (
                <li key={q}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={done}
                    onClick={() => setAsked((a) => (done ? a.filter((x) => x !== q) : [...a, q]))}
                    className="flex min-h-16 w-full items-center gap-3 rounded-2xl border bg-card p-4 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    <span aria-hidden className={cn("grid size-7 shrink-0 place-items-center rounded-full border-2", done && "border-primary bg-primary text-primary-foreground")}>
                      {done && <Check className="size-4" />}
                    </span>
                    <span className={cn("text-xl", done && "text-muted-foreground line-through")}>{q}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-muted-foreground">
            No questions yet.{" "}
            <Link href="/appointments/" className="underline">
              Add some
            </Link>
          </p>
        )}
      </section>

      {facts.entries > 0 && (
        <section className="grid gap-3">
          <h2 className="text-xl font-semibold">The last 8 weeks</h2>
          <ul className="ml-5 list-disc space-y-2">
            {facts.impact.map((s) => (
              <li key={s}>{s}</li>
            ))}
            {facts.symptoms.shown.slice(0, 3).map((s) => (
              <li key={s.id}>
                {s.label} on {s.days} days{s.max !== undefined ? `, worst ${s.max}/10` : ""}.
              </li>
            ))}
            {facts.lines.slice(0, 4).map((l) => (
              <li key={l.title}>
                <strong>{l.title}:</strong> {l.text}
              </li>
            ))}
          </ul>
          <Button variant="outline" className="h-12 justify-self-start px-4 text-base" render={<Link href="/report/" />} nativeButton={false}>
            <FileText /> Show the full report
          </Button>
        </section>
      )}

      {!ahead && (
      <section className="grid gap-3">
        <Label htmlFor="said" className="text-xl font-semibold">
          What did they say?
        </Label>
        <Textarea id="said" value={said} onChange={(e) => setSaid(e.target.value)} className="min-h-32 text-lg md:text-lg" placeholder="What was decided, what happens next, and when" />
        <Button className="h-12 text-base" disabled={!said.trim()} onClick={save}>
          Save
        </Button>
      </section>
      )}
    </div>
  );
}
