import { useCallback, useEffect, useMemo, useState } from "react";
import { THEMES, THEME_STORAGE_KEY, ThemeContext } from "./theme.js";

function isTheme(value) {
  return THEMES.includes(value);
}

function readInitialTheme() {
  const documentPreference = document.documentElement.dataset.themePreference;
  if (isTheme(documentPreference)) {
    return documentPreference;
  }

  try {
    const storedPreference = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isTheme(storedPreference) ? storedPreference : "system";
  } catch {
    return "system";
  }
}

function resolveTheme(preference, mediaQuery) {
  return preference === "system" ? (mediaQuery.matches ? "dark" : "light") : preference;
}

export function ThemeProvider({ children, initialTheme }) {
  const [theme, setThemeState] = useState(() => initialTheme ?? readInitialTheme());
  const [resolvedTheme, setResolvedTheme] = useState(() => {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    return resolveTheme(initialTheme ?? readInitialTheme(), mediaQuery);
  });
  const setTheme = useCallback((nextTheme) => {
    if (isTheme(nextTheme)) setThemeState(nextTheme);
  }, []);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

    const applyTheme = () => {
      const resolved = resolveTheme(theme, mediaQuery);
      setResolvedTheme(resolved);
      document.documentElement.dataset.theme = resolved;
      document.documentElement.dataset.themePreference = theme;
      document.documentElement.style.colorScheme = resolved;
    };

    applyTheme();
    mediaQuery.addEventListener("change", applyTheme);

    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // A blocked storage API should not prevent theme changes for this visit.
    }

    return () => mediaQuery.removeEventListener("change", applyTheme);
  }, [theme]);

  const value = useMemo(
    () => ({
      theme,
      resolvedTheme,
      setTheme,
    }),
    [resolvedTheme, setTheme, theme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
