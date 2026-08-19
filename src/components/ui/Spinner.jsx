import { cn } from "../../lib/cn.js";

export function Spinner({ className, label = "Loading" }) {
  return (
    <span aria-label={label} className={cn("inline-flex", className)} role="status">
      <span className="size-5 animate-spin rounded-full border-2 border-border border-t-primary motion-reduce:animate-none" aria-hidden="true" />
    </span>
  );
}
