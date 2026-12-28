import * as React from "react";
import { createPortal } from "react-dom";
import { cn } from "./cn";

export interface SelectOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface SelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  disabled?: boolean;
  invalid?: boolean;
  className?: string;
  id?: string;
}

/**
 * Custom accessible Select (role="listbox") using createPortal with optional search
 * and full keyboard navigation (ArrowUp/Down, Enter, Escape).
 */
export function Select({
  value,
  onChange,
  options,
  placeholder = "Chọn một mục...",
  searchable = false,
  searchPlaceholder = "Tìm kiếm...",
  disabled = false,
  invalid = false,
  className,
  id,
}: SelectProps) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [pos, setPos] = React.useState<{
    top: number;
    left: number;
    width: number;
  } | null>(null);

  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const listRef = React.useRef<HTMLDivElement>(null);
  const searchRef = React.useRef<HTMLInputElement>(null);
  const listboxId = React.useId();

  const selected = options.find((o) => o.value === value);
  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        o.description?.toLowerCase().includes(q)
    );
  }, [options, query]);

  const updatePosition = React.useCallback(() => {
    const btn = triggerRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const listHeight = Math.min(280, listRef.current?.offsetHeight || 240);
    const pad = 8;
    let top = rect.bottom + 6;
    if (top + listHeight > window.innerHeight - pad) {
      top = Math.max(pad, rect.top - listHeight - 6);
    }
    const width = Math.max(rect.width, 180);
    const left = Math.max(
      pad,
      Math.min(rect.left, window.innerWidth - width - pad)
    );
    setPos({ top, left, width });
  }, []);

  React.useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
    const idx = filtered.findIndex((o) => o.value === value && !o.disabled);
    setActiveIndex(idx >= 0 ? idx : 0);
    if (searchable) {
      requestAnimationFrame(() => searchRef.current?.focus());
    }
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open, updatePosition, searchable]);

  React.useEffect(() => {
    if (!open) {
      setQuery("");
      return;
    }
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        !listRef.current?.contains(target) &&
        !triggerRef.current?.contains(target)
      ) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((i) => (filtered.length ? (i + 1) % filtered.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((i) =>
          filtered.length ? (i - 1 + filtered.length) % filtered.length : 0
        );
      } else if (e.key === "Enter") {
        const opt = filtered[activeIndex];
        if (opt && !opt.disabled) {
          e.preventDefault();
          onChange(opt.value);
          setOpen(false);
          triggerRef.current?.focus();
        }
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, filtered, activeIndex, onChange]);

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-invalid={invalid || undefined}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "flex h-9 w-full items-center justify-between gap-2 rounded-lg border bg-surface px-3 text-left text-sm transition-colors cursor-pointer",
          "focus-visible:outline-none focus-visible:ring-2",
          invalid
            ? "border-danger focus-visible:border-danger focus-visible:ring-danger/30"
            : "border-border hover:border-border-strong focus-visible:border-primary focus-visible:ring-ring",
          "disabled:cursor-not-allowed disabled:bg-surface-2 disabled:opacity-60",
          className
        )}
      >
        <span className={cn("truncate", !selected && "text-fg-subtle")}>
          {selected ? selected.label : placeholder}
        </span>
        <span
          aria-hidden="true"
          className={cn(
            "text-xs text-fg-subtle transition-transform",
            open && "rotate-180"
          )}
        >
          ▾
        </span>
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={listRef}
            id={listboxId}
            role="listbox"
            style={{
              zIndex: "var(--z-dropdown)",
              top: pos?.top ?? -9999,
              left: pos?.left ?? -9999,
              width: pos?.width,
            }}
            className="anim-pop fixed overflow-hidden rounded-xl border border-border bg-surface text-fg shadow-pop"
          >
            {searchable && (
              <div className="border-b border-border p-1.5">
                <input
                  ref={searchRef}
                  type="search"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActiveIndex(0);
                  }}
                  placeholder={searchPlaceholder}
                  className="h-8 w-full rounded-lg bg-surface-2 px-2.5 text-xs text-fg placeholder:text-fg-subtle focus:outline-none"
                />
              </div>
            )}
            <div className="max-h-60 overflow-y-auto p-1">
              {filtered.length === 0 ? (
                <div className="px-3 py-4 text-center text-xs text-fg-muted">
                  Không tìm thấy kết quả phù hợp
                </div>
              ) : (
                filtered.map((opt, idx) => {
                  const isSelected = opt.value === value;
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      disabled={opt.disabled}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => {
                        onChange(opt.value);
                        setOpen(false);
                        triggerRef.current?.focus();
                      }}
                      className={cn(
                        "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition-colors cursor-pointer",
                        "disabled:opacity-45 disabled:pointer-events-none",
                        isActive && "bg-surface-2",
                        isSelected && "font-medium text-primary"
                      )}
                    >
                      <span className="min-w-0">
                        <span className="block truncate">{opt.label}</span>
                        {opt.description && (
                          <span className="block truncate text-xs font-normal text-fg-muted">
                            {opt.description}
                          </span>
                        )}
                      </span>
                      {isSelected && (
                        <span aria-hidden="true" className="text-xs shrink-0">
                          ✓
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
