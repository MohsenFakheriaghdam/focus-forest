import { DEFAULT_SETTINGS } from "../../shared/settings.js";

/**
 * Date objects represent instants. User-facing formatting must pass through this
 * boundary so the persisted timezone and controlled formats remain authoritative.
 */
export function toDate(value) {
  const date = value instanceof Date ? new Date(value) : new Date(value);
  if (Number.isNaN(date.getTime())) throw new RangeError("Invalid date value");
  return date;
}

function dateParts(value, timezone) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(toDate(value));

  return Object.fromEntries(parts.map((part) => [part.type, part.value]));
}

export function toDateKey(value, timezone = DEFAULT_SETTINGS.timezone) {
  const { day, month, year } = dateParts(value, timezone);
  return `${year}-${month}-${day}`;
}

export function formatUserDate(value, settings = DEFAULT_SETTINGS) {
  const { day, month, year } = dateParts(value, settings.timezone);
  const formats = {
    "YYYY-MM-DD": `${year}-${month}-${day}`,
    "DD/MM/YYYY": `${day}/${month}/${year}`,
    "MM/DD/YYYY": `${month}/${day}/${year}`,
  };
  return formats[settings.dateFormat];
}

export function formatUserTime(value, settings = DEFAULT_SETTINGS) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: settings.timezone,
    hour: "2-digit",
    minute: "2-digit",
    ...(settings.timeFormat === "12h" ? { hour12: true } : { hourCycle: "h23" }),
  }).format(toDate(value));
}

export function formatCalendarDate(value, dateFormat = DEFAULT_SETTINGS.dateFormat) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) throw new RangeError("Invalid calendar date value");
  const [, year, month, day] = match;
  const formats = {
    "YYYY-MM-DD": `${year}-${month}-${day}`,
    "DD/MM/YYYY": `${day}/${month}/${year}`,
    "MM/DD/YYYY": `${month}/${day}/${year}`,
  };
  return formats[dateFormat];
}
