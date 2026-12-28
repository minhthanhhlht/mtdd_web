import * as React from "react";
import { cn } from "./cn";

export interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: React.ReactNode;
  description?: React.ReactNode;
  disabled?: boolean;
  size?: "sm" | "md";
  id?: string;
  className?: string;
}

export function Switch({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  size = "md",
  id,
  className,
}: SwitchProps) {
  const autoId = React.useId();
  const controlId = id || autoId;

  const trackSize = size === "sm" ? "h-5 w-9" : "h-6 w-11";
  const thumbSize = size === "sm" ? "size-3.5" : "size-4.5";
  const thumbShift =
    size === "sm"
      ? checked
        ? "translate-x-4"
        : "translate-x-0.5"
      : checked
        ? "translate-x-5"
        : "translate-x-0.5";

  return (
    <div
      className={cn(
        "inline-flex items-start gap-2.5",
        disabled && "opacity-55",
        className
      )}
    >
      <button
        id={controlId}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative mt-0.5 inline-flex shrink-0 items-center rounded-full border border-transparent transition-colors cursor-pointer",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          "disabled:cursor-not-allowed",
          trackSize,
          checked ? "bg-primary" : "bg-surface-3"
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none inline-block rounded-full bg-white shadow-sm transition-transform duration-150",
            thumbSize,
            thumbShift
          )}
        />
      </button>

      {(label || description) && (
        <label
          htmlFor={controlId}
          className={cn(
            "select-none",
            disabled ? "cursor-not-allowed" : "cursor-pointer"
          )}
        >
          {label && <span className="block text-sm font-medium text-fg">{label}</span>}
          {description && (
            <span className="block text-xs text-fg-muted mt-0.5">
              {description}
            </span>
          )}
        </label>
      )}
    </div>
  );
}
