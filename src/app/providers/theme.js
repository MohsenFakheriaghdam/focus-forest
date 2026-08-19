import { createContext, useContext } from "react";

export const THEME_STORAGE_KEY = "focus-forest.theme";
export const THEMES = ["light", "dark", "system"];
export const ThemeContext = createContext(null);

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within ThemeProvider");
  }

  return context;
}
