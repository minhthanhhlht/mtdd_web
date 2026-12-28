import * as React from "react";
import { Overlay } from "./Overlay";
import { cn } from "./cn";

export interface CommandItem {
  id: string;
  label: string;
  group?: string;
  keywords?: string[];
  shortcut?: string;
  icon?: React.ReactNode;
  onSelect: () => void;
}

export interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: CommandItem[];
  placeholder?: string;
  emptyText?: string;
  enableGlobalShortcut?: boolean;
}

/**
 * Global Command Palette (Cmd+K / Ctrl+K) rendered on --z-palette layer.
 */
export function CommandPalette({
  open,
  onOpenChange,
  items,
  placeholder = "Tìm trang, hành động hoặc lệnh nhanh...",
  emptyText = "Không tìm thấy lệnh phù hợp.",
  enableGlobalShortcut = true,
}: CommandPaletteProps) {
  const [query, setQuery] = React.useState("");
  const [activeIndex, setActiveIndex] = React.useState(0);
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (!enableGlobalShortcut) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enableGlobalShortcut, open, onOpenChange]);

  React.useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIndex(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => {
      const hay = [item.label, item.group, ...(item.keywords || [])]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [items, query]);

  const grouped = React.useMemo(() => {
    const map = new Map<string, CommandItem[]>();
    for (const item of filtered) {
      const g = item.group || "Chung";
      const list = map.get(g) || [];
      list.push(item);
      map.set(g, list);
    }
    return Array.from(map.entries());
  }, [filtered]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => (filtered.length ? (i + 1) % filtered.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) =>
        filtered.length ? (i - 1 + filtered.length) % filtered.length : 0
      );
    } else if (e.key === "Enter") {
      const item = filtered[activeIndex];
      if (item) {
        e.preventDefault();
        onOpenChange(false);
        item.onSelect();
      }
    }
  };

  let flatIndex = -1;

  return (
    <Overlay
      open={open}
      onClose={() => onOpenChange(false)}
      zIndexVar="var(--z-palette)"
      containerClassName="items-start justify-center p-4 pt-[12vh]"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command Palette"
        onKeyDown={handleKeyDown}
        className="anim-pop relative flex max-h-[70dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-border bg-surface text-fg shadow-pop"
      >
        <div className="flex items-center gap-2.5 border-b border-border px-4 py-3">
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            className="size-4 shrink-0 text-fg-subtle"
          >
            <circle cx="9" cy="9" r="5.5" />
            <path d="M13.5 13.5 17 17" strokeLinecap="round" />
          </svg>
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder={placeholder}
            className="w-full bg-transparent text-sm text-fg placeholder:text-fg-subtle focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          <kbd className="rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] text-fg-muted">
            ESC
          </kbd>
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-xs text-fg-muted">
              {emptyText}
            </div>
          ) : (
            grouped.map(([group, groupItems]) => (
              <div key={group} className="mb-2 last:mb-0">
                <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-fg-subtle">
                  {group}
                </div>
                {groupItems.map((item) => {
                  flatIndex += 1;
                  const idx = flatIndex;
                  const active = idx === activeIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => {
                        onOpenChange(false);
                        item.onSelect();
                      }}
                      className={cn(
                        "flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left text-sm transition-colors cursor-pointer",
                        active ? "bg-primary-soft text-primary-soft-fg" : "text-fg"
                      )}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        {item.icon && (
                          <span className="size-4 shrink-0 flex items-center justify-center opacity-80">
                            {item.icon}
                          </span>
                        )}
                        <span className="truncate font-medium">
                          {item.label}
                        </span>
                      </span>
                      {item.shortcut && (
                        <kbd className="font-mono text-[11px] text-fg-subtle">
                          {item.shortcut}
                        </kbd>
                      )}
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>
      </div>
    </Overlay>
  );
}
