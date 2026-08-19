import { z } from "zod";

export const THEMES = ["light", "dark", "system"];
export const TIME_FORMATS = ["12h", "24h"];
export const DATE_FORMATS = ["YYYY-MM-DD", "DD/MM/YYYY", "MM/DD/YYYY"];
export const TIMER_MODES = ["pomodoro"];

export const DEFAULT_SETTINGS = Object.freeze({
  timezone: "UTC",
  theme: "system",
  timeFormat: "24h",
  dateFormat: "YYYY-MM-DD",
  dailyStudyGoalMinutes: 180,
  weeklyStudyGoalMinutes: 900,
  defaultTimerMode: "pomodoro",
  defaultFocusDurationMinutes: 25,
  defaultShortBreakMinutes: 5,
  defaultLongBreakMinutes: 15,
  longBreakInterval: 4,
  autoStartBreaks: false,
  autoStartFocus: false,
});

export function isIanaTimeZone(value) {
  if (
    typeof value !== "string" ||
    value.length > 64 ||
    /^[+-]\d/.test(value) ||
    /^(?:Etc\/)?GMT[+-]\d/i.test(value)
  ) return false;

  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value }).format();
    return true;
  } catch {
    return false;
  }
}

export const timezoneSchema = z
  .string()
  .min(1, "Choose a timezone.")
  .max(64, "Timezone is too long.")
  .refine(isIanaTimeZone, "Choose a valid IANA timezone.");

const settingsFields = {
  timezone: timezoneSchema,
  theme: z.enum(THEMES, { error: "Choose light, dark, or system." }),
  timeFormat: z.enum(TIME_FORMATS, { error: "Choose a 12-hour or 24-hour clock." }),
  dateFormat: z.enum(DATE_FORMATS, { error: "Choose a supported date format." }),
  dailyStudyGoalMinutes: z
    .number()
    .int("Daily study goal must be a whole number of minutes.")
    .min(0, "Daily study goal cannot be negative.")
    .max(1440, "Daily study goal cannot exceed 24 hours."),
  weeklyStudyGoalMinutes: z
    .number()
    .int("Weekly study goal must be a whole number of minutes.")
    .min(0, "Weekly study goal cannot be negative.")
    .max(10080, "Weekly study goal cannot exceed seven days."),
  defaultTimerMode: z.enum(TIMER_MODES, { error: "Choose a supported timer mode." }),
  defaultFocusDurationMinutes: z
    .number()
    .int("Focus duration must be a whole number of minutes.")
    .min(1, "Focus duration must be at least 1 minute.")
    .max(180, "Focus duration cannot exceed 180 minutes."),
  defaultShortBreakMinutes: z
    .number()
    .int("Short break must be a whole number of minutes.")
    .min(1, "Short break must be at least 1 minute.")
    .max(60, "Short break cannot exceed 60 minutes."),
  defaultLongBreakMinutes: z
    .number()
    .int("Long break must be a whole number of minutes.")
    .min(1, "Long break must be at least 1 minute.")
    .max(120, "Long break cannot exceed 120 minutes."),
  longBreakInterval: z
    .number()
    .int("Long break interval must be a whole number.")
    .min(1, "Long break interval must be at least 1.")
    .max(12, "Long break interval cannot exceed 12."),
  autoStartBreaks: z.boolean(),
  autoStartFocus: z.boolean(),
};

export const settingsSchema = z.object(settingsFields).strict();

export const settingsPatchSchema = z
  .object(settingsFields)
  .partial()
  .strict()
  .refine((settings) => Object.keys(settings).length > 0, {
    message: "Provide at least one setting to update.",
  });

export function defaultSettings(timezone = DEFAULT_SETTINGS.timezone) {
  const validTimezone = timezoneSchema.safeParse(timezone);
  return {
    ...DEFAULT_SETTINGS,
    timezone: validTimezone.success ? validTimezone.data : DEFAULT_SETTINGS.timezone,
  };
}

export function settingsIssuesByField(error) {
  return error.issues.reduce((fields, issue) => {
    const field = issue.path[0];
    if (typeof field === "string" && !fields[field]) fields[field] = issue.message;
    return fields;
  }, {});
}
