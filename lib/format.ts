/**
 * Display locale for dates, times and numbers.
 *
 * Pinned on purpose. These used to be called with `undefined`, which means
 * "use the browser's locale", so the same screen rendered English labels
 * beside French dates for anyone whose machine is set to French, and money
 * appeared as "1 234,56" in one panel and "1,234.78" in the next.
 *
 * For a system people reconcile against their books, a number that changes
 * shape depending on whose laptop is open is worse than a number in the
 * "wrong" format. The interface is written in English, so its data is
 * formatted in English too.
 *
 * This is the display language, not the organisation's currency or timezone,
 * which are stored per organisation and passed in separately.
 */
export const DISPLAY_LOCALE = "en-GB";

export function formatDate(
  value: string | number | Date,
  options: Intl.DateTimeFormatOptions = { day: "2-digit", month: "short", year: "numeric" }
): string {
  return new Date(value).toLocaleDateString(DISPLAY_LOCALE, options);
}

export function formatDateTime(
  value: string | number | Date,
  options: Intl.DateTimeFormatOptions = {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  }
): string {
  return new Date(value).toLocaleString(DISPLAY_LOCALE, options);
}

export function formatTime(
  value: string | number | Date,
  options: Intl.DateTimeFormatOptions = { hour: "2-digit", minute: "2-digit" }
): string {
  return new Date(value).toLocaleTimeString(DISPLAY_LOCALE, options);
}

export function formatNumber(value: number, options: Intl.NumberFormatOptions = {}): string {
  return value.toLocaleString(DISPLAY_LOCALE, options);
}

/** Money, with the organisation's own currency code in front of it. */
export function formatMoney(value: number, currency = ""): string {
  const n = value.toLocaleString(DISPLAY_LOCALE, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return currency ? `${currency} ${n}` : n;
}
