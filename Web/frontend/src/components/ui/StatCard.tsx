import * as React from "react";
import { cn } from "./cn";

export interface StatCardProps {
  label: string;
  value: React.ReactNode;
  delta?: string;
  deltaTone?: "positive" | "negative" | "neutral";
  icon?: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}

const DELTA_CLASSES = {
  positive: "text-success-fg bg-success-soft",
  negative: "text-danger-fg bg-danger-soft",
  neutral: "text-fg-muted bg-surface-2",
};

export function StatCard({
  label,
  value,
  delta,
  deltaTone = "neutral",
  icon,
  footer,
  className,
}: StatCardProps) {
  return (
    <div
      className={cn(
        "rounded-xl border border-border bg-surface p-4 md:p-5 shadow-sm flex flex-col justify-between gap-3",
        className
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium text-fg-muted">{label}</span>
        {icon && (
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-fg-muted">
            {icon}
          </span>
        )}
      </div>

      <div className="flex items-baseline justify-between gap-2 flex-wrap">
        <span className="text-2xl font-bold tracking-tight tabular-nums text-fg">
          {value}
        </span>
        {delta && (
          <span
            className={cn(
              "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium tabular-nums",
              DELTA_CLASSES[deltaTone]
            )}
          >
            {delta}
          </span>
        )}
      </div>

      {footer && <div className="text-xs text-fg-subtle">{footer}</div>}
    </div>
  );
}
