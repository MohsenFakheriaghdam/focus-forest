import { Badge } from "../../../components/ui/Badge.jsx";
import { EmptyState } from "../../../components/ui/AsyncStates.jsx";
import { Card } from "../../../components/ui/Card.jsx";

export function AppPlaceholderPage({ description, phase, title }) {
  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-label text-primary">Application foundation</p>
          <h1 className="mt-2 text-page-title">{title}</h1>
          <p className="mt-3 text-body text-muted">{description}</p>
        </div>
        <Badge variant="neutral">Planned for {phase}</Badge>
      </div>

      <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(16rem,0.6fr)]">
        <EmptyState
          description="This route intentionally contains no fake data or inactive product controls. Its real behavior will arrive in its planned phase."
          title={`No ${title.toLowerCase()} functionality yet`}
        />
        <Card>
          <p className="text-label text-primary">Ready now</p>
          <h2 className="mt-2 text-section-title">A stable route boundary</h2>
          <ul className="mt-4 space-y-3 text-sm leading-6 text-muted">
            <li className="flex gap-3"><span className="text-success" aria-hidden="true">✓</span>Responsive application shell</li>
            <li className="flex gap-3"><span className="text-success" aria-hidden="true">✓</span>Persistent theme preference</li>
            <li className="flex gap-3"><span className="text-success" aria-hidden="true">✓</span>Protected-route integration point</li>
            <li className="flex gap-3"><span className="text-success" aria-hidden="true">✓</span>Loading, empty, and error patterns</li>
          </ul>
        </Card>
      </div>
    </div>
  );
}
