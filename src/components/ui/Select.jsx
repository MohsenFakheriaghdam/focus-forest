import { useId } from "react";
import { cn } from "../../lib/cn.js";

export function Select({ children, className, description, error, id, label, ...props }) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const descriptionId = description ? `${selectId}-description` : undefined;
  const errorId = error ? `${selectId}-error` : undefined;

  return (
    <div className="grid gap-1.5">
      {label ? (
        <label className="text-label text-foreground" htmlFor={selectId}>
          {label}
        </label>
      ) : null}
      <select
        aria-describedby={[descriptionId, errorId].filter(Boolean).join(" ") || undefined}
        aria-invalid={Boolean(error)}
        className={cn(
          "min-h-11 w-full rounded-xl border border-border bg-surface px-3.5 text-sm text-foreground shadow-xs focus:border-primary",
          error && "border-danger",
          className,
        )}
        id={selectId}
        {...props}
      >
        {children}
      </select>
      {description ? (
        <p className="text-small text-muted" id={descriptionId}>
          {description}
        </p>
      ) : null}
      {error ? (
        <p className="text-small text-danger" id={errorId}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
