import { Button } from "./Button.jsx";
import { Spinner } from "./Spinner.jsx";

function StateFrame({ action, description, symbol, title, tone = "neutral" }) {
  const toneClass = {
    neutral: "bg-surface-muted text-muted",
    success: "bg-success-soft text-success",
    danger: "bg-danger-soft text-danger",
  }[tone];

  return (
    <div className="grid min-h-56 place-items-center rounded-2xl border border-dashed border-border bg-surface px-5 py-10 text-center">
      <div className="max-w-md">
        <div className={`mx-auto grid size-11 place-items-center rounded-2xl font-bold ${toneClass}`} aria-hidden="true">
          {symbol}
        </div>
        <h2 className="mt-4 text-section-title">{title}</h2>
        <p className="mt-2 text-body text-muted">{description}</p>
        {action ? <div className="mt-5">{action}</div> : null}
      </div>
    </div>
  );
}

export function LoadingState({ label = "Loading" }) {
  return (
    <div className="flex min-h-40 items-center justify-center gap-3 rounded-2xl border border-border bg-surface text-sm text-muted" aria-live="polite">
      <Spinner label={label} />
      <span>{label}</span>
    </div>
  );
}

export function EmptyState({ action, description, title }) {
  return <StateFrame action={action} description={description} symbol="—" title={title} />;
}

export function ErrorState({ description = "Please try again.", onRetry, title = "We could not load this" }) {
  const action = onRetry ? (
    <Button onClick={onRetry} variant="secondary">
      Try again
    </Button>
  ) : null;

  return <StateFrame action={action} description={description} symbol="!" title={title} tone="danger" />;
}

export function SuccessState({ description, title }) {
  return <StateFrame description={description} symbol="✓" title={title} tone="success" />;
}
