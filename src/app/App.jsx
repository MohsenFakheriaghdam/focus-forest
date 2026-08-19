import { AppErrorBoundary } from "./AppErrorBoundary.jsx";
import { AppProviders } from "./providers/AppProviders.jsx";
import { AppRouter } from "./router/AppRouter.jsx";

export function App() {
  return (
    <AppErrorBoundary>
      <AppProviders>
        <AppRouter />
      </AppProviders>
    </AppErrorBoundary>
  );
}
