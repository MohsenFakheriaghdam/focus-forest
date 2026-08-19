import { useCallback, useEffect, useRef } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Brand } from "../../components/Brand.jsx";
import { Badge } from "../../components/ui/Badge.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { authErrorMessage } from "../../features/auth/auth.errors.js";
import { useCurrentUser, useLogout } from "../../features/auth/auth.queries.js";
import { SettingsThemeSync } from "../../features/settings/components/SettingsThemeSync.jsx";
import { useAppShellStore } from "../stores/useAppShellStore.js";

const navigationItems = [
  { to: "/dashboard", label: "Dashboard", shortLabel: "D" },
  { to: "/focus", label: "Focus", shortLabel: "F" },
  { to: "/subjects", label: "Subjects", shortLabel: "S" },
  { to: "/tasks", label: "Tasks", shortLabel: "T" },
  { to: "/activity", label: "Activity", shortLabel: "H" },
  { to: "/analytics", label: "Analytics", shortLabel: "A" },
  { to: "/goals", label: "Goals", shortLabel: "G" },
  { to: "/settings", label: "Settings", shortLabel: "Se" },
];

function AppNavigation({ onNavigate }) {
  return (
    <nav className="space-y-1" aria-label="Application navigation">
      {navigationItems.map((item) => (
        <NavLink
          className={({ isActive }) =>
            `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
              isActive
                ? "bg-primary-soft text-primary-strong"
                : "text-muted hover:bg-surface-muted hover:text-foreground"
            }`
          }
          key={item.to}
          onClick={onNavigate}
          to={item.to}
        >
          <span className="grid size-7 shrink-0 place-items-center rounded-lg border border-current/15 bg-surface text-[0.65rem] font-bold" aria-hidden="true">
            {item.shortLabel}
          </span>
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}

function SidebarContent({
  closeButtonRef,
  currentUser,
  logoutError,
  logoutPending,
  onClose,
  onLogout,
  onNavigate,
  showCloseButton = false,
}) {
  return (
    <>
      <div className="flex items-center justify-between px-2">
        <Brand />
        {showCloseButton ? (
          <button
            aria-label="Close menu"
            className="grid size-10 place-items-center rounded-xl text-xl text-muted hover:bg-surface-muted hover:text-foreground"
            onClick={onClose}
            ref={closeButtonRef}
            type="button"
          >
            ×
          </button>
        ) : null}
      </div>

      <div className="mt-7 px-2">
        <Badge variant="success">Signed in</Badge>
      </div>
      <div className="mt-5 min-h-0 flex-1 overflow-y-auto">
        <AppNavigation onNavigate={onNavigate} />
      </div>
      <div className="border-t border-border px-2 pt-4">
        <p className="truncate text-sm font-semibold text-foreground">{currentUser?.email}</p>
        <Button
          className="mt-2 w-full"
          disabled={logoutPending}
          onClick={onLogout}
          size="sm"
          variant="secondary"
        >
          {logoutPending ? "Logging out…" : "Log out"}
        </Button>
        {logoutError ? (
          <p className="mt-2 text-small text-danger" role="alert">
            {authErrorMessage(logoutError)}
          </p>
        ) : null}
        <p className="mt-3 text-small text-muted">Theme and study preferences are managed in Settings.</p>
      </div>
    </>
  );
}

export function ApplicationLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const closeButtonRef = useRef(null);
  const menuButtonRef = useRef(null);
  const currentUser = useCurrentUser();
  const logoutMutation = useLogout();
  const mobileNavigationOpen = useAppShellStore((state) => state.mobileNavigationOpen);
  const closeMobileNavigation = useAppShellStore((state) => state.closeMobileNavigation);
  const toggleMobileNavigation = useAppShellStore((state) => state.toggleMobileNavigation);

  const handleCloseNavigation = useCallback(() => {
    closeMobileNavigation();
    window.requestAnimationFrame(() => menuButtonRef.current?.focus());
  }, [closeMobileNavigation]);

  const handleLogout = async () => {
    try {
      await logoutMutation.mutateAsync();
      navigate("/login", { replace: true });
    } catch {
      // The authenticated shell keeps the user in place and renders a safe error.
    }
  };

  useEffect(() => {
    closeMobileNavigation();
  }, [closeMobileNavigation, location.pathname]);

  useEffect(() => {
    if (!mobileNavigationOpen) return undefined;

    closeButtonRef.current?.focus();

    const handleEscape = (event) => {
      if (event.key === "Escape") handleCloseNavigation();
    };

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [handleCloseNavigation, mobileNavigationOpen]);

  return (
    <div className="min-h-svh bg-background text-foreground lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
      <SettingsThemeSync />
      {mobileNavigationOpen ? (
        <button
          aria-label="Close navigation"
          className="fixed inset-0 z-40 bg-overlay lg:hidden"
          onClick={handleCloseNavigation}
          type="button"
        />
      ) : null}

      <aside
        aria-hidden={!mobileNavigationOpen}
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-border bg-surface px-4 py-5 shadow-soft transition-transform duration-200 lg:hidden ${
          mobileNavigationOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        id="application-navigation"
        inert={!mobileNavigationOpen}
      >
        <SidebarContent
          closeButtonRef={closeButtonRef}
          currentUser={currentUser.data}
          logoutError={logoutMutation.error}
          logoutPending={logoutMutation.isPending}
          onClose={handleCloseNavigation}
          onLogout={handleLogout}
          onNavigate={handleCloseNavigation}
          showCloseButton
        />
      </aside>

      <aside className="hidden min-h-svh flex-col border-r border-border bg-surface px-4 py-5 lg:flex">
        <SidebarContent
          currentUser={currentUser.data}
          logoutError={logoutMutation.error}
          logoutPending={logoutMutation.isPending}
          onLogout={handleLogout}
        />
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background/90 px-4 backdrop-blur lg:hidden">
          <Button
            aria-controls="application-navigation"
            aria-expanded={mobileNavigationOpen}
            onClick={toggleMobileNavigation}
            ref={menuButtonRef}
            size="sm"
            variant="secondary"
          >
            Menu
          </Button>
          <span className="text-sm font-semibold">Focus Forest</span>
          <span className="grid size-10 place-items-center rounded-xl border border-border bg-surface text-xs font-bold text-primary-strong" aria-hidden="true">FF</span>
        </header>
        <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-10 lg:py-12">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
