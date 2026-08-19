import { useId } from "react";
import { cn } from "../../lib/cn.js";

export function Input({ className, description, error, id, label, ...props }) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const descriptionId = description ? `${inputId}-description` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;

  return (
    <div className="grid gap-1.5">
      {label ? (
        <label className="text-label text-foreground" htmlFor={inputId}>
          {label}
        </label>
      ) : null}
      <input
        aria-describedby={[descriptionId, errorId].filter(Boolean).join(" ") || undefined}
        aria-invalid={Boolean(error)}
        className={cn(
          "min-h-11 w-full rounded-xl border border-border bg-surface px-3.5 text-sm text-foreground shadow-xs placeholder:text-muted focus:border-primary",
          error && "border-danger",
          className,
        )}
        id={inputId}
        {...props}
      />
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
