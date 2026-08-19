import { isIanaTimeZone } from "../../../shared/settings.js";

const CURATED_TIMEZONES = [
  "UTC",
  "Pacific/Auckland",
  "Australia/Sydney",
  "Australia/Perth",
  "Asia/Tokyo",
  "Asia/Seoul",
  "Asia/Shanghai",
  "Asia/Singapore",
  "Asia/Bangkok",
  "Asia/Kolkata",
  "Asia/Dubai",
  "Asia/Tehran",
  "Europe/Istanbul",
  "Europe/Berlin",
  "Europe/Paris",
  "Europe/London",
  "Africa/Johannesburg",
  "Africa/Cairo",
  "America/Sao_Paulo",
  "America/Toronto",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
];

export function detectBrowserTimezone() {
  try {
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return isIanaTimeZone(timezone) ? timezone : undefined;
  } catch {
    return undefined;
  }
}

export function availableTimezones(currentTimezone) {
  const values = new Set(CURATED_TIMEZONES);
  const browserTimezone = detectBrowserTimezone();
  if (browserTimezone) values.add(browserTimezone);
  if (isIanaTimeZone(currentTimezone)) values.add(currentTimezone);
  return [...values].sort((left, right) => left.localeCompare(right));
}

export function timezoneLabel(timezone) {
  return timezone === "UTC" ? "UTC" : timezone.replaceAll("_", " ");
}
