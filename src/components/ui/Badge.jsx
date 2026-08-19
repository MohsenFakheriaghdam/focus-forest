import { cn } from "../../lib/cn.js";

const variants = {
  neutral: "border-border bg-surface-muted text-muted",
  primary: "border-primary/20 bg-primary-soft text-primary-strong",
  success: "border-success/20 bg-success-soft text-success",
  warning: "border-warning/20 bg-warning-soft text-warning",
  danger: "border-danger/20 bg-danger-soft text-danger",
};

export function Badge({ children, className, variant = "primary" }) {
  return (
    <span className={cn("inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold", variants[variant], className)}>
      {children}
    </span>
  );
}
