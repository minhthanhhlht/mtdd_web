import * as React from "react";
import { cn } from "./cn";

export interface SearchInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "onChange"> {
  value: string;
  onChange: (value: string) => void;
  shortcut?: string;
}

export const SearchInput = React.forwardRef<HTMLInputElement, SearchInputProps>(
  function SearchInput(
    { value, onChange, placeholder = "Tìm kiếm...", shortcut, className, ...props },
    ref
  ) {
    return (
      <div className={cn("relative flex items-center", className)}>
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          className="pointer-events-none absolute left-3 size-4 text-fg-subtle"
        >
          <circle cx="9" cy="9" r="5.5" />
          <path d="M13.5 13.5 17 17" strokeLinecap="round" />
        </svg>

        <input
          ref={ref}
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={cn(
            "h-9 w-full rounded-lg border border-border bg-surface pl-9 pr-9 text-sm text-fg placeholder:text-fg-subtle",
            "transition-colors hover:border-border-strong focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            "[&::-webkit-search-cancel-button]:hidden"
          )}
          {...props}
        />

        {value ? (
          <button
            type="button"
            onClick={() => onChange("")}
            aria-label="Xóa từ khóa"
            className="absolute right-1.5 inline-flex size-7 items-center justify-center rounded-md text-xs text-fg-subtle hover:bg-surface-2 hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
          >
            ✕
          </button>
        ) : shortcut ? (
          <kbd className="pointer-events-none absolute right-2 rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] font-medium text-fg-muted">
            {shortcut}
          </kbd>
        ) : null}
      </div>
    );
  }
);
