import { QueryProvider } from "./QueryProvider.jsx";
import { ThemeProvider } from "./ThemeProvider.jsx";

export function AppProviders({ children }) {
  return (
    <ThemeProvider>
      <QueryProvider>{children}</QueryProvider>
    </ThemeProvider>
  );
}
