import * as React from "react";
import { cn } from "./cn";

export interface FilterChipOption {
  value: string;
  label: React.ReactNode;
  count?: number;
}

export interface FilterBarProps {
  options: FilterChipOption[];
  selected: string[];
  onChange: (selected: string[]) => void;
  multiple?: boolean;
  showClear?: boolean;
  clearLabel?: string;
  left?: React.ReactNode;
  right?: React.ReactNode;
  className?: string;
}

export function FilterBar({
  options,
  selected,
  onChange,
  multiple = true,
  showClear = true,
  clearLabel = "Xóa bộ lọc",
  left,
  right,
  className,
}: FilterBarProps) {
  const toggle = (val: string) => {
    const active = selected.includes(val);
    if (multiple) {
      onChange(active ? selected.filter((v) => v !== val) : [...selected, val]);
    } else {
      onChange(active ? [] : [val]);
    }
  };

  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-2.5",
        className
      )}
    >
      <div className="flex flex-wrap items-center gap-1.5 min-w-0">
        {left}
        {options.map((opt) => {
          const active = selected.includes(opt.value);
          return (
            <button
              key={opt.value}
              type="button"
              aria-pressed={active}
              onClick={() => toggle(opt.value)}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors cursor-pointer",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                active
                  ? "border-primary/40 bg-primary-soft text-primary-soft-fg"
                  : "border-border bg-surface text-fg-muted hover:bg-surface-2 hover:text-fg"
              )}
            >
              <span>{opt.label}</span>
              {opt.count !== undefined && (
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[11px] tabular-nums",
                    active
                      ? "bg-primary/15 text-primary-soft-fg"
                      : "bg-surface-2 text-fg-subtle"
                  )}
                >
                  {opt.count}
                </span>
              )}
            </button>
          );
        })}

        {showClear && selected.length > 0 && (
          <button
            type="button"
            onClick={() => onChange([])}
            className="h-8 px-2 text-xs font-medium text-fg-muted hover:text-fg cursor-pointer"
          >
            {clearLabel}
          </button>
        )}
      </div>

      {right && <div className="flex items-center gap-2 shrink-0">{right}</div>}
    </div>
  );
}
