import { Link, Outlet, useLocation } from "react-router-dom";
import { Brand } from "../../components/Brand.jsx";
import { ThemeControl } from "../../components/ThemeControl.jsx";

export function PublicLayout() {
  const location = useLocation();

  return (
    <div className="min-h-svh bg-background text-foreground">
      <header className="border-b border-border/80 bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Brand />
          <nav className="flex items-center gap-2" aria-label="Public navigation">
            <ThemeControl compact />
            <Link className="hidden rounded-xl px-3 py-2 text-sm font-medium text-muted hover:text-foreground sm:block" state={location.state} to="/login">
              Log in
            </Link>
            <Link className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary-strong" state={location.state} to="/register">
              Create account
            </Link>
          </nav>
        </div>
      </header>
      <Outlet />
    </div>
  );
}
