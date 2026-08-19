import { cn } from "../../lib/cn.js";

export function Card({ children, className, ...props }) {
  return (
    <section
      className={cn("rounded-2xl border border-border bg-surface p-5 shadow-xs sm:p-6", className)}
      {...props}
    >
      {children}
    </section>
  );
}
