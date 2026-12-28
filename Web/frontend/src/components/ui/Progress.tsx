import { cn } from "./cn";

export type ProgressTone = "primary" | "success" | "warning" | "danger" | "info";

export interface ProgressProps {
  value: number;
  max?: number;
  tone?: ProgressTone;
  size?: "sm" | "md";
  label?: string;
  showValue?: boolean;
  className?: string;
}

const BAR_TONES: Record<ProgressTone, string> = {
  primary: "bg-primary",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
  info: "bg-info",
};

export function Progress({
  value,
  max = 100,
  tone = "primary",
  size = "md",
  label,
  showValue = false,
  className,
}: ProgressProps) {
  const clamped = Math.max(0, Math.min(value, max));
  const pct = max > 0 ? Math.round((clamped / max) * 100) : 0;

  return (
    <div className={cn("w-full space-y-1.5", className)}>
      {(label || showValue) && (
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-medium text-fg-muted">{label}</span>
          {showValue && (
            <span className="font-semibold tabular-nums text-fg">{pct}%</span>
          )}
        </div>
      )}
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={clamped}
        className={cn(
          "w-full overflow-hidden rounded-full bg-surface-2",
          size === "sm" ? "h-1.5" : "h-2.5"
        )}
      >
        <div
          style={{ width: `${pct}%` }}
          className={cn(
            "h-full rounded-full transition-[width] duration-300 ease-out",
            BAR_TONES[tone]
          )}
        />
      </div>
    </div>
  );
}
