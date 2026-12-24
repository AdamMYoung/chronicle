import { dayGap, dayLabel, plural } from "@/lib/format";
import type { Cut, Summary } from "./summary";

function Block({ title, more, children }: { title: string; more?: number; children: React.ReactNode }) {
  return (
    <section className="print-avoid mt-4 print:mt-2.5">
      <h2 className="mb-1.5 border-b pb-0.5 font-semibold print:mb-1">
        {title}
        {!!more && <span className="text-sm font-normal text-muted-foreground"> (and {more} more, in the detail)</span>}
      </h2>
      {children}
    </section>
  );
}

function Pairs({ list }: { list: Cut<{ name: string; text: string }> }) {
  return (
    <ul className="grid gap-x-6 sm:grid-cols-2 print:grid-cols-2">
      {list.shown.map((x) => (
        <li key={x.name}>
          <strong className="font-medium">{x.name}</strong> <span className="text-muted-foreground">{x.text}</span>
        </li>
      ))}
    </ul>
  );
}

/** One side of A4 that can be read in a minute or two. What goes on it is decided in summary.ts. */
export function FrontPage({ summary: s, name, range }: { summary: Summary; name: string; range: { from: string; to: string } }) {
  const length = dayGap(range.from, range.to) + 1;
  return (
    <div data-front-page className="text-sm leading-snug print:text-[10pt]">
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h1 className="text-2xl font-semibold print:text-xl">Symptom diary summary{name ? `: ${name}` : ""}</h1>
        <p className="text-xs text-muted-foreground">Patient-recorded, printed {new Date().toLocaleDateString("en-GB")}</p>
      </header>
      <p className="text-muted-foreground">
        {dayLabel(range.from)} to {dayLabel(range.to)}. Entries on {s.days} of {length} days{s.addedLater ? `, ${plural(s.addedLater, "entry", "entries")} added on a later day` : ""}.
      </p>

      {s.questions.shown.length > 0 && (
        <section className="print-avoid mt-4 rounded-xl border-2 border-primary/50 p-3 print:mt-2.5 print:p-2">
          <h2 className="mb-1 font-semibold">What I&apos;d like from today{s.questions.more > 0 && <span className="font-normal text-muted-foreground"> (and {s.questions.more} more)</span>}</h2>
          <ol className="ml-5 list-decimal">
            {s.questions.shown.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ol>
        </section>
      )}

      {s.impact.length > 0 && (
        <Block title="How it affects my life">
          <ul className="ml-5 list-disc">
            {s.impact.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </Block>
      )}

      {s.symptoms.shown.length > 0 && (
        <Block title="Main symptoms" more={s.symptoms.more}>
          <table className="w-full">
            <thead>
              <tr className="text-left text-xs text-muted-foreground">
                <th className="font-medium">Symptom</th>
                <th className="pl-3 text-right font-medium">Days</th>
                <th className="pl-3 text-right font-medium">Average</th>
                <th className="pl-3 text-right font-medium">Worst</th>
              </tr>
            </thead>
            <tbody>
              {s.symptoms.shown.map((x) => (
                <tr key={x.id} className="border-t">
                  <td className="py-1 print:py-0.5">{x.label}</td>
                  <td className="pl-3 text-right whitespace-nowrap tabular-nums">{x.days}</td>
                  <td className="pl-3 text-right whitespace-nowrap tabular-nums">{x.avg !== undefined ? `${x.avg}/10` : "–"}</td>
                  <td className="pl-3 text-right whitespace-nowrap tabular-nums">{x.max !== undefined ? `${x.max}/10` : "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Block>
      )}

      {s.lines.length > 0 && (
        <Block title="At a glance">
          <ul className="grid gap-0.5">
            {s.lines.map((l) => (
              <li key={l.title}>
                <strong className="font-medium">{l.title}:</strong> {l.text}
              </li>
            ))}
          </ul>
        </Block>
      )}

      {s.medicines.shown.length > 0 && (
        <Block title="Medicines and supplements" more={s.medicines.more}>
          <Pairs list={s.medicines} />
        </Block>
      )}
      {s.results.shown.length > 0 && (
        <Block title="Latest test results" more={s.results.more}>
          <Pairs list={s.results} />
        </Block>
      )}

      <p className="mt-4 text-xs text-muted-foreground print:mt-2.5">Recorded by the patient using Chronicle, a free symptom diary. A record of what was experienced, not a clinical assessment.</p>
    </div>
  );
}
