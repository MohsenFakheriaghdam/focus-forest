export { formatUserDate, formatUserTime } from "../../utils/dateTime.js";

export function formatDuration(minutes) {
  const value = Number(minutes);
  if (!Number.isFinite(value) || value < 0) return "Enter minutes";

  const hours = Math.floor(value / 60);
  const remainingMinutes = value % 60;
  if (hours === 0) return `${remainingMinutes} min`;
  if (remainingMinutes === 0) return `${hours} hr`;
  return `${hours} hr ${remainingMinutes} min`;
}
