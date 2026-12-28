import * as React from "react";
import { cn } from "./cn";

export interface RadioOption {
  value: string;
  label: React.ReactNode;
  description?: React.ReactNode;
  disabled?: boolean;
}

export interface RadioGroupProps {
  value: string;
  onChange: (value: string) => void;
  options: RadioOption[];
  name?: string;
  variant?: "list" | "card";
  orientation?: "vertical" | "horizontal";
  className?: string;
}

export function RadioGroup({
  value,
  onChange,
  options,
  variant = "list",
  orientation = "vertical",
  className,
}: RadioGroupProps) {
  return (
    <div
      role="radiogroup"
      className={cn(
        "flex",
        orientation === "horizontal" ? "flex-wrap gap-3" : "flex-col gap-2",
        className
      )}
    >
      {options.map((opt) => {
        const checked = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={checked}
            disabled={opt.disabled}
            onClick={() => onChange(opt.value)}
            className={cn(
              "flex items-start gap-2.5 text-left transition-colors cursor-pointer",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              "disabled:cursor-not-allowed disabled:opacity-50",
              variant === "card"
                ? cn(
                    "rounded-xl border p-3.5",
                    checked
                      ? "border-primary bg-primary-soft/50"
                      : "border-border bg-surface hover:border-border-strong"
                  )
                : "rounded-lg py-0.5"
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "mt-0.5 flex size-4.5 shrink-0 items-center justify-center rounded-full border transition-colors",
                checked ? "border-primary" : "border-border-strong bg-surface"
              )}
            >
              {checked && <span className="size-2.5 rounded-full bg-primary" />}
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-medium text-fg">
                {opt.label}
              </span>
              {opt.description && (
                <span className="block text-xs text-fg-muted mt-0.5">
                  {opt.description}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
