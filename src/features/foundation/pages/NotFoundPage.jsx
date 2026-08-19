import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <main className="grid min-h-svh place-items-center bg-background px-6 text-center text-foreground">
      <div>
        <p className="text-label text-primary">404</p>
        <h1 className="mt-2 text-page-title">This path has not been planted.</h1>
        <p className="mt-3 text-body text-muted">The page you requested does not exist.</p>
        <Link className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-strong" to="/">
          Return home
        </Link>
      </div>
    </main>
  );
}
