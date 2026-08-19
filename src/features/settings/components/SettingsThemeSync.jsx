import { useEffect } from "react";
import { useTheme } from "../../../app/providers/theme.js";
import { useSettingsQuery } from "../settings.queries.js";

export function SettingsThemeSync() {
  const { setTheme } = useTheme();
  const settingsQuery = useSettingsQuery();

  useEffect(() => {
    if (settingsQuery.data?.theme) setTheme(settingsQuery.data.theme);
  }, [setTheme, settingsQuery.data?.theme]);

  return null;
}
