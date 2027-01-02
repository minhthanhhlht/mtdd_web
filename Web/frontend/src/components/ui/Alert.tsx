import * as React from "react";
import { createPortal } from "react-dom";
import { cn } from "./cn";

export type AlertTone = "info" | "success" | "warning" | "danger";

export interface AlertProps {
  tone?: AlertTone;
  title?: React.ReactNode;
  children: React.ReactNode;
  action?: React.ReactNode;
  onDismiss?: () => void;
  className?: string;
}

const ALERT_STYLES: Record<
  AlertTone,
  { bg: string; fg: string; border: string; dot: string }
> = {
  info: {
    bg: "var(--info-soft)",
    fg: "var(--info-fg)",
    border: "color-mix(in srgb, var(--info) 30%, transparent)",
    dot: "bg-info",
  },
  success: {
    bg: "var(--success-soft)",
    fg: "var(--success-fg)",
    border: "color-mix(in srgb, var(--success) 30%, transparent)",
    dot: "bg-success",
  },
  warning: {
    bg: "var(--warning-soft)",
    fg: "var(--warning-fg)",
    border: "color-mix(in srgb, var(--warning) 30%, transparent)",
    dot: "bg-warning",
  },
  danger: {
    bg: "var(--danger-soft)",
    fg: "var(--danger-fg)",
    border: "color-mix(in srgb, var(--danger) 30%, transparent)",
    dot: "bg-danger",
  },
};

export function Alert({
  tone = "info",
  title,
  children,
  action,
  onDismiss,
  className,
}: AlertProps) {
  const s = ALERT_STYLES[tone];
  return (
    <div
      role={tone === "danger" || tone === "warning" ? "alert" : "note"}
      style={{
        backgroundColor: s.bg,
        color: s.fg,
        borderColor: s.border,
      }}
      className={cn(
        "flex items-start gap-3 rounded-xl border px-4 py-3 text-sm",
        className
      )}
    >
      <span
        aria-hidden="true"
        className={cn("mt-1.5 size-2 shrink-0 rounded-full", s.dot)}
      />
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold leading-5">{title}</p>}
        <div className={cn("text-xs leading-relaxed", Boolean(title) && "mt-0.5")}>
          {children}
        </div>
        {action && <div className="mt-2">{action}</div>}
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Đóng"
          className="rounded text-xs opacity-70 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
        >
          ✕
        </button>
      )}
    </div>
  );
}

/**
 * Floating top-center system banner (e.g. offline notice or maintenance alert)
 * rendered on the --z-banner layer.
 */
export function SystemBanner({
  open,
  tone = "warning",
  children,
  action,
}: {
  open: boolean;
  tone?: AlertTone;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  if (!open || typeof document === "undefined") return null;
  const s = ALERT_STYLES[tone];

  return createPortal(
    <div
      role="status"
      aria-live="polite"
      style={{ zIndex: "var(--z-banner)" }}
      className="pointer-events-none fixed inset-x-0 top-3 flex justify-center px-4"
    >
      <div
        className="anim-toast pointer-events-auto flex max-w-md items-center gap-2.5 rounded-full border border-border bg-surface px-4 py-2 text-xs font-medium text-fg shadow-pop"
      >
        <span
          aria-hidden="true"
          className={cn("size-2 shrink-0 rounded-full", s.dot)}
        />
        <span>{children}</span>
        {action && <span className="ml-1">{action}</span>}
      </div>
    </div>,
    document.body
  );
}
