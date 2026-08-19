import { endOfDay, format, isValid, parseISO, startOfDay } from "date-fns";

/**
 * Date objects represent instants. Calendar grouping currently uses the browser's
 * local timezone; later user-timezone work must stay behind this utility boundary.
 */
export function toDate(value) {
  const date = typeof value === "string" ? parseISO(value) : new Date(value);
  if (!isValid(date)) throw new RangeError("Invalid date value");
  return date;
}

export function toLocalDateKey(value) {
  return format(toDate(value), "yyyy-MM-dd");
}

export function formatDisplayDate(value) {
  return format(toDate(value), "MMM d, yyyy");
}

export function getLocalDayRange(value) {
  const date = toDate(value);
  return { start: startOfDay(date), end: endOfDay(date) };
}
