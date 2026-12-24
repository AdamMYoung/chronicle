import type { Entry } from "@/lib/db";
import { addedLater, entryRows, timeLabel } from "@/lib/format";
import { CARE_TRACKERS, TRACKERS } from "@/lib/trackers";
import { H2 } from "./details";

/** Every entry, by diary. Appointments and results are already listed in full before this. */
export function FullDiary({ entries }: { entries: Entry[] }) {
  return (
            <section className="print-break">
              <H2>Full diary</H2>
              {TRACKERS.filter((t) => !CARE_TRACKERS.includes(t.id)).map((t) => {
                const list = entries.filter((e) => e.type === t.id).reverse();
                if (!list.length) return null;
                return (
                  <div key={t.id} className="mb-6">
                    <h3 className="mb-1 font-semibold">
                      {t.name} <span className="font-normal text-muted-foreground">({list.length})</span>
                    </h3>
                    <div className="overflow-x-auto"><table className="w-full text-xs">
                      <tbody>
                        {list.map((e) => (
                          <tr key={e.id} className="print-avoid border-t align-top">
                            <td className="w-24 py-1 pr-2 text-muted-foreground sm:w-32 sm:whitespace-nowrap">
                              {e.day} {timeLabel(e.at, e.allDay)}
                            </td>
                            <td className="py-1">{entryRows(e).map((row) => `${row.label}: ${row.value}`).join(" · ")}{addedLater(e) && <em className="text-muted-foreground"> (added later)</em>}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table></div>
                  </div>
                );
              })}
            </section>
  );
}
