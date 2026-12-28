import * as React from "react";
import { cn } from "./cn";

export interface TabItem {
  value: string;
  label: React.ReactNode;
  badge?: React.ReactNode;
  disabled?: boolean;
}

export interface TabsProps {
  value: string;
  onChange: (value: string) => void;
  items: TabItem[];
  variant?: "pill" | "underline";
  className?: string;
}

export function Tabs({
  value,
  onChange,
  items,
  variant = "pill",
  className,
}: TabsProps) {
  return (
    <div
      role="tablist"
      className={cn(
        "no-scrollbar flex items-center overflow-x-auto whitespace-nowrap",
        variant === "pill"
          ? "gap-1 rounded-xl bg-surface-2 p-1"
          : "gap-4 border-b border-border",
        className
      )}
    >
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            disabled={item.disabled}
            onClick={() => onChange(item.value)}
            className={cn(
              "inline-flex items-center gap-1.5 text-sm font-medium transition-colors cursor-pointer",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              "disabled:opacity-45 disabled:pointer-events-none",
              variant === "pill"
                ? cn(
                    "rounded-lg px-3 py-1.5",
                    active
                      ? "bg-surface text-fg shadow-sm"
                      : "text-fg-muted hover:text-fg"
                  )
                : cn(
                    "border-b-2 -mb-px pb-2.5 pt-1",
                    active
                      ? "border-primary text-primary"
                      : "border-transparent text-fg-muted hover:text-fg"
                  )
            )}
          >
            <span>{item.label}</span>
            {item.badge !== undefined && (
              <span className="rounded-full bg-surface-3 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-fg-muted">
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
