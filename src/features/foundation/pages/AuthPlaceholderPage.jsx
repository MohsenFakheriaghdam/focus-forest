import { Link } from "react-router-dom";
import { Badge } from "../../../components/ui/Badge.jsx";
import { Card } from "../../../components/ui/Card.jsx";

export function AuthPlaceholderPage({ mode }) {
  const isLogin = mode === "login";

  return (
    <main className="grid min-h-[calc(100svh-4.5rem)] place-items-center px-4 py-12 sm:px-6">
      <Card className="w-full max-w-md p-7 sm:p-8">
        <Badge>Authentication boundary</Badge>
        <h1 className="mt-5 text-page-title">{isLogin ? "Log in" : "Create account"}</h1>
        <p className="mt-3 text-body text-muted">
          {isLogin ? "Secure login" : "Account registration"} will be implemented in Phase 2. This route exists now so authentication can be added without restructuring the application.
        </p>
        <div className="mt-6 rounded-xl border border-border bg-surface-muted p-4 text-sm leading-6 text-muted">
          No credentials are collected or stored during the foundation phase.
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <Link className="font-semibold text-primary-strong hover:underline" to="/">
            Return home
          </Link>
          <Link className="text-sm text-muted hover:text-foreground" to={isLogin ? "/register" : "/login"}>
            View {isLogin ? "registration" : "login"} route
          </Link>
        </div>
      </Card>
    </main>
  );
}
