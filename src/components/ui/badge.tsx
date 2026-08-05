import * as React from "react";
import { cn } from "@/lib/utils";

const Badge = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & {
    variant?: "default" | "rent" | "sale" | "muted" | "success" | "warning";
  }
>(({ className, variant = "default", ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cn(
        "inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold tracking-wide",
        variant === "default" &&
          "bg-[var(--primary)] text-[var(--primary-foreground)]",
        variant === "rent" && "bg-[var(--rent-bg)] text-[var(--rent-fg)]",
        variant === "sale" && "bg-[var(--sale-bg)] text-[var(--sale-fg)]",
        variant === "muted" &&
          "bg-[var(--muted)] text-[var(--muted-foreground)]",
        variant === "success" && "bg-emerald-100 text-emerald-800",
        variant === "warning" && "bg-amber-100 text-amber-900",
        className
      )}
      {...props}
    />
  );
});
Badge.displayName = "Badge";

export { Badge };
