import * as React from "react";
import { cn } from "./cn";

export interface CheckboxProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "onChange"> {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: React.ReactNode;
  description?: React.ReactNode;
}

export function Checkbox({
  checked,
  onChange,
  label,
  description,
  disabled,
  id,
  className,
  ...props
}: CheckboxProps) {
  const autoId = React.useId();
  const controlId = id || autoId;

  return (
    <label
      htmlFor={controlId}
      className={cn(
        "inline-flex items-start gap-2.5 select-none",
        disabled ? "cursor-not-allowed opacity-55" : "cursor-pointer",
        className
      )}
    >
      <span className="relative mt-0.5 flex size-4.5 shrink-0 items-center justify-center">
        <input
          id={controlId}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
          className="peer sr-only"
          {...props}
        />
        <span
          aria-hidden="true"
          className={cn(
            "flex size-4.5 items-center justify-center rounded-md border transition-colors",
            "peer-focus-visible:ring-2 peer-focus-visible:ring-ring",
            checked
              ? "border-primary bg-primary text-primary-fg"
              : "border-border-strong bg-surface hover:border-primary"
          )}
        >
          {checked && (
            <svg
              viewBox="0 0 12 12"
              fill="none"
              className="size-3"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M2.5 6.2 5 8.7 9.5 3.5" />
            </svg>
          )}
        </span>
      </span>

      {(label || description) && (
        <span>
          {label && <span className="block text-sm font-medium text-fg">{label}</span>}
          {description && (
            <span className="block text-xs text-fg-muted mt-0.5">
              {description}
            </span>
          )}
        </span>
      )}
    </label>
  );
}
