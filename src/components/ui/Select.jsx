import { useId } from "react";
import { cn } from "../../lib/cn.js";

export function Select({ children, className, id, label, ...props }) {
  const generatedId = useId();
  const selectId = id ?? generatedId;

  return (
    <div className="grid gap-1.5">
      {label ? (
        <label className="text-label text-foreground" htmlFor={selectId}>
          {label}
        </label>
      ) : null}
      <select
        className={cn(
          "min-h-11 w-full rounded-xl border border-border bg-surface px-3.5 text-sm text-foreground shadow-xs focus:border-primary",
          className,
        )}
        id={selectId}
        {...props}
      >
        {children}
      </select>
    </div>
  );
}
