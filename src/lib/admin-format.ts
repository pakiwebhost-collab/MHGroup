/** Formats a date as yyyy-MM-ddTHH:mm in Pakistan time (UTC+5), for datetime-local inputs. */
export function toPktInput(d: Date | string | null | undefined) {
  if (!d) return "";
  const t = new Date(new Date(d).getTime() + 5 * 3600_000);
  return t.toISOString().slice(0, 16);
}
