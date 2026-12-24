import { csvCell } from "@/lib/csv";
import type { Entry } from "@/lib/db";
import { downloadFile } from "@/lib/download";
import { addedLater, entryRows, timeLabel } from "@/lib/format";
import { getTracker } from "@/lib/trackers";

/** The diary as a spreadsheet, oldest first. */
export function downloadCsv(entries: Entry[], from: string, to: string) {
  const rows = [["Date", "Time", "Diary", "Details", "Notes", "Added later"]];
  for (const e of [...entries].reverse()) {
    rows.push([
      e.day,
      timeLabel(e.at, e.allDay),
      getTracker(e.type)?.name ?? e.type,
      entryRows(e)
        .filter((r) => r.label !== "Notes")
        .map((r) => `${r.label}: ${r.value}`)
        .join("; "),
      e.note ?? "",
      addedLater(e) ? "Yes" : "",
    ]);
  }
  downloadFile(new File([rows.map((r) => r.map(csvCell).join(",")).join("\n")], `chronicle-diary-${from}-to-${to}.csv`, { type: "text/csv" }));
}
