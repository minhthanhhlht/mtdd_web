import * as React from "react";
import { cn } from "./cn";

export type BadgeTone =
  | "slate"
  | "amber"
  | "orange"
  | "violet"
  | "sky"
  | "emerald"
  | "rose"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "primary";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  dot?: boolean;
}

const TONE_STYLES: Record<BadgeTone, React.CSSProperties> = {
  slate: {
    backgroundColor: "var(--tag-slate-bg)",
    color: "var(--tag-slate-fg)",
    borderColor: "var(--tag-slate-border)",
  },
  amber: {
    backgroundColor: "var(--tag-amber-bg)",
    color: "var(--tag-amber-fg)",
    borderColor: "var(--tag-amber-border)",
  },
  orange: {
    backgroundColor: "var(--tag-orange-bg)",
    color: "var(--tag-orange-fg)",
    borderColor: "var(--tag-orange-border)",
  },
  violet: {
    backgroundColor: "var(--tag-violet-bg)",
    color: "var(--tag-violet-fg)",
    borderColor: "var(--tag-violet-border)",
  },
  sky: {
    backgroundColor: "var(--tag-sky-bg)",
    color: "var(--tag-sky-fg)",
    borderColor: "var(--tag-sky-border)",
  },
  emerald: {
    backgroundColor: "var(--tag-emerald-bg)",
    color: "var(--tag-emerald-fg)",
    borderColor: "var(--tag-emerald-border)",
  },
  rose: {
    backgroundColor: "var(--tag-rose-bg)",
    color: "var(--tag-rose-fg)",
    borderColor: "var(--tag-rose-border)",
  },
  success: {
    backgroundColor: "var(--success-soft)",
    color: "var(--success-fg)",
    borderColor: "color-mix(in srgb, var(--success) 30%, transparent)",
  },
  warning: {
    backgroundColor: "var(--warning-soft)",
    color: "var(--warning-fg)",
    borderColor: "color-mix(in srgb, var(--warning) 30%, transparent)",
  },
  danger: {
    backgroundColor: "var(--danger-soft)",
    color: "var(--danger-fg)",
    borderColor: "color-mix(in srgb, var(--danger) 30%, transparent)",
  },
  info: {
    backgroundColor: "var(--info-soft)",
    color: "var(--info-fg)",
    borderColor: "color-mix(in srgb, var(--info) 30%, transparent)",
  },
  primary: {
    backgroundColor: "var(--primary-soft)",
    color: "var(--primary-soft-fg)",
    borderColor: "color-mix(in srgb, var(--primary) 25%, transparent)",
  },
};

export function Badge({
  tone = "slate",
  dot = false,
  className,
  style,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      style={{ ...TONE_STYLES[tone], ...style }}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium leading-4 whitespace-nowrap",
        className
      )}
      {...props}
    >
      {dot && (
        <span
          aria-hidden="true"
          className="size-1.5 shrink-0 rounded-full bg-current"
        />
      )}
      {children}
    </span>
  );
}
