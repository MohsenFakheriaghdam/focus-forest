import { Link } from "react-router-dom";
import { Badge } from "../../../components/ui/Badge.jsx";
import { Card } from "../../../components/ui/Card.jsx";

const foundationPoints = [
  ["Focus", "A reliable timer boundary comes before visual complexity."],
  ["Track", "Focus sessions will become the single source of historical truth."],
  ["Understand", "Goals and analytics will derive from recorded sessions."],
];

export function HomePage() {
  return (
    <main>
      <section className="relative overflow-hidden border-b border-border">
        <div className="pointer-events-none absolute inset-0 bg-hero-grid opacity-60" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-[minmax(0,1fr)_26rem] lg:items-center lg:px-8 lg:py-28">
          <div className="max-w-2xl">
            <Badge>Secure account foundation</Badge>
            <h1 className="mt-6 text-balance text-4xl font-bold tracking-[-0.04em] text-foreground sm:text-5xl lg:text-6xl">
              A calmer place to turn attention into progress.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-muted">
              Focus Forest is being built as a reliable study and personal productivity system—focused work first, honest insights second.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link className="inline-flex min-h-12 items-center rounded-xl bg-primary px-5 text-base font-semibold text-primary-foreground shadow-sm hover:bg-primary-strong" to="/dashboard">
                Open your workspace
              </Link>
              <Link className="inline-flex min-h-12 items-center rounded-xl border border-border bg-surface px-5 text-base font-semibold text-foreground hover:bg-surface-muted" to="/login">
                Log in securely
              </Link>
            </div>
            <p className="mt-4 text-small text-muted">Secure accounts are live. Focus and analytics features remain intentionally absent.</p>
          </div>

          <Card className="relative overflow-hidden p-0 shadow-soft" aria-label="Focus Forest architecture preview">
            <div className="border-b border-border bg-surface-muted px-5 py-4">
              <p className="text-label text-muted">Product loop</p>
            </div>
            <ol className="divide-y divide-border">
              {foundationPoints.map(([title, description], index) => (
                <li className="flex gap-4 px-5 py-5" key={title}>
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary-soft text-sm font-bold text-primary-strong">
                    {index + 1}
                  </span>
                  <div>
                    <h2 className="font-semibold text-foreground">{title}</h2>
                    <p className="mt-1 text-sm leading-6 text-muted">{description}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="border-t border-border bg-primary-soft px-5 py-4 text-sm font-medium text-primary-strong">
              Focus → Track → Understand → Improve
            </div>
          </Card>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8" aria-labelledby="foundation-heading">
        <div className="max-w-2xl">
          <p className="text-label text-primary">Built deliberately</p>
          <h2 className="mt-2 text-page-title" id="foundation-heading">The groundwork is visible, the features are not invented.</h2>
          <p className="mt-3 text-body text-muted">
            Routing, themes, secure cookie sessions, responsive layouts, and accessible interface primitives are ready for the product phases that follow.
          </p>
        </div>
      </section>
    </main>
  );
}
