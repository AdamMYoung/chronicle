/**
 * A repeating reminder as a calendar file. It is made on the device and added
 * to whatever calendar someone already uses, so there is nothing to sign up to
 * and nothing to send. The wording is neutral, because calendars get shared and
 * show on lock screens: no mention of Chronicle, or of health.
 */
export const REMINDER_DAYS = [
  { id: "MO", label: "Mon" },
  { id: "TU", label: "Tue" },
  { id: "WE", label: "Wed" },
  { id: "TH", label: "Thu" },
  { id: "FR", label: "Fri" },
  { id: "SA", label: "Sat" },
  { id: "SU", label: "Sun" },
] as const;

const BY_JS_DAY = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];
const pad = (n: number) => String(n).padStart(2, "0");
const escape = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/** Lines may be 75 bytes at most; longer ones carry on after a space. */
function fold(line: string) {
  const bytes = new TextEncoder();
  const out: string[] = [];
  let cur = "";
  for (const ch of line) {
    if (bytes.encode(cur + ch).length > (out.length ? 74 : 75)) {
      out.push(cur);
      cur = "";
    }
    cur += ch;
  }
  return [...out, cur].join("\r\n ");
}

export function reminderFile({ title, time, days, now, uid }: { title: string; /** HH:mm */ time: string; days: string[]; now: Date; uid: string }): string {
  const [h, m] = time.split(":").map(Number);
  // The first one has to fall on a chosen day, or calendars add an extra.
  const first = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m);
  while (first <= now || (days.length > 0 && !days.includes(BY_JS_DAY[first.getDay()]))) first.setDate(first.getDate() + 1);
  const every = days.length === 0 || days.length === 7;
  // No time zone: "8pm" stays 8pm when the clocks change or someone travels.
  const local = `${first.getFullYear()}${pad(first.getMonth() + 1)}${pad(first.getDate())}T${pad(h)}${pad(m)}00`;
  const stamp = now.toISOString().replace(/[-:]|\.\d+/g, "");
  return (
    [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Reminder//EN",
      "CALSCALE:GREGORIAN",
      "BEGIN:VEVENT",
      `UID:${uid}`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${local}`,
      "DURATION:PT5M",
      every ? "RRULE:FREQ=DAILY" : `RRULE:FREQ=WEEKLY;BYDAY=${REMINDER_DAYS.filter((d) => days.includes(d.id)).map((d) => d.id).join(",")}`,
      `SUMMARY:${escape(title)}`,
      "TRANSP:TRANSPARENT",
      "CLASS:PRIVATE",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${escape(title)}`,
      "TRIGGER:PT0M",
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR",
    ]
      .map(fold)
      .join("\r\n") + "\r\n"
  );
}
