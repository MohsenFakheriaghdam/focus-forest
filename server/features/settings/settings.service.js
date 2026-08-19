import { eq } from "drizzle-orm";
import { defaultSettings } from "../../../shared/settings.js";
import { userSettings } from "../../db/schema.js";
import { AppError } from "../../utils/errors.js";

const publicSettingsFields = {
  id: userSettings.id,
  timezone: userSettings.timezone,
  theme: userSettings.theme,
  timeFormat: userSettings.timeFormat,
  dateFormat: userSettings.dateFormat,
  dailyStudyGoalMinutes: userSettings.dailyStudyGoalMinutes,
  weeklyStudyGoalMinutes: userSettings.weeklyStudyGoalMinutes,
  defaultTimerMode: userSettings.defaultTimerMode,
  defaultFocusDurationMinutes: userSettings.defaultFocusDurationMinutes,
  defaultShortBreakMinutes: userSettings.defaultShortBreakMinutes,
  defaultLongBreakMinutes: userSettings.defaultLongBreakMinutes,
  longBreakInterval: userSettings.longBreakInterval,
  autoStartBreaks: userSettings.autoStartBreaks,
  autoStartFocus: userSettings.autoStartFocus,
  createdAt: userSettings.createdAt,
  updatedAt: userSettings.updatedAt,
};

function missingSettingsError() {
  return new AppError("User settings could not be loaded.", {
    code: "SETTINGS_NOT_FOUND",
    statusCode: 500,
  });
}

export function createSettingsService({ db }) {
  return {
    async createDefaults(database, userId, timezone) {
      const [settings] = await database
        .insert(userSettings)
        .values({ userId, ...defaultSettings(timezone) })
        .returning(publicSettingsFields);

      return settings;
    },

    async get(userId) {
      const [settings] = await db
        .select(publicSettingsFields)
        .from(userSettings)
        .where(eq(userSettings.userId, userId))
        .limit(1);

      if (!settings) throw missingSettingsError();
      return settings;
    },

    async update(userId, changes) {
      const [settings] = await db
        .update(userSettings)
        .set({ ...changes, updatedAt: new Date() })
        .where(eq(userSettings.userId, userId))
        .returning(publicSettingsFields);

      if (!settings) throw missingSettingsError();
      return settings;
    },
  };
}
