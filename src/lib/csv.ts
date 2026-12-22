const NUMBER = /^-?\d+(\.\d+)?$/;

/** One CSV cell. Text a spreadsheet would run as a formula gets a leading quote mark. */
export function csvCell(s: string) {
  const safe = /^[=+\-@\t\r]/.test(s) && !NUMBER.test(s) ? `'${s}` : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}
