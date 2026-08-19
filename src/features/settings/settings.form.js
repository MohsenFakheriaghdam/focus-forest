import { settingsIssuesByField, settingsSchema } from "../../../shared/settings.js";

export const NUMERIC_SETTINGS_FIELDS = [
  "dailyStudyGoalMinutes",
  "weeklyStudyGoalMinutes",
  "defaultFocusDurationMinutes",
  "defaultShortBreakMinutes",
  "defaultLongBreakMinutes",
  "longBreakInterval",
];

export function settingsToFormValues(settings) {
  return {
    timezone: settings.timezone,
    theme: settings.theme,
    timeFormat: settings.timeFormat,
    dateFormat: settings.dateFormat,
    dailyStudyGoalMinutes: String(settings.dailyStudyGoalMinutes),
    weeklyStudyGoalMinutes: String(settings.weeklyStudyGoalMinutes),
    defaultTimerMode: settings.defaultTimerMode,
    defaultFocusDurationMinutes: String(settings.defaultFocusDurationMinutes),
    defaultShortBreakMinutes: String(settings.defaultShortBreakMinutes),
    defaultLongBreakMinutes: String(settings.defaultLongBreakMinutes),
    longBreakInterval: String(settings.longBreakInterval),
    autoStartBreaks: settings.autoStartBreaks,
    autoStartFocus: settings.autoStartFocus,
  };
}

export function validateSettingsForm(values) {
  const payload = { ...values };
  const inputErrors = {};

  for (const field of NUMERIC_SETTINGS_FIELDS) {
    const value = values[field]?.trim();
    if (!/^-?\d+$/.test(value ?? "")) {
      inputErrors[field] = "Enter a whole number.";
    } else {
      payload[field] = Number(value);
    }
  }

  if (Object.keys(inputErrors).length > 0) {
    return { success: false, errors: inputErrors };
  }

  const result = settingsSchema.safeParse(payload);
  return result.success
    ? { success: true, data: result.data }
    : { success: false, errors: settingsIssuesByField(result.error) };
}

export function changedSettings(original, next) {
  return Object.fromEntries(
    Object.entries(next).filter(([key, value]) => original[key] !== value),
  );
}
