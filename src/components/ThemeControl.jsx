import { useTheme } from "../app/providers/theme.js";
import { Select } from "./ui/Select.jsx";

export function ThemeControl({ compact = false }) {
  const { theme, setTheme } = useTheme();

  if (compact) {
    return (
      <label className="grid size-10 place-items-center rounded-xl border border-border bg-surface text-muted hover:text-foreground">
        <span className="sr-only">Theme</span>
        <span aria-hidden="true" className="text-sm font-semibold">
          {theme === "system" ? "S" : theme === "dark" ? "D" : "L"}
        </span>
        <select
          aria-label="Theme"
          className="absolute size-10 cursor-pointer opacity-0"
          onChange={(event) => setTheme(event.target.value)}
          value={theme}
        >
          <option value="light">Light</option>
          <option value="dark">Dark</option>
          <option value="system">System</option>
        </select>
      </label>
    );
  }

  return (
    <Select label="Theme" onChange={(event) => setTheme(event.target.value)} value={theme}>
      <option value="light">Light</option>
      <option value="dark">Dark</option>
      <option value="system">System</option>
    </Select>
  );
}
