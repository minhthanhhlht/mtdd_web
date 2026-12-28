import * as React from "react";
import { createPortal } from "react-dom";
import { cn } from "./cn";

export interface FloatingAssistantProps {
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  triggerLabel?: string;
  triggerIcon?: React.ReactNode;
  unreadCount?: number;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: React.ReactNode;
  className?: string;
}

/**
 * Floating Assistant / Greeter FAB + Pop-up Panel rendered on --z-greeter (50).
 */
export function FloatingAssistant({
  title = "Trợ lý AI",
  subtitle = "Hỏi đáp và thao tác nhanh",
  triggerLabel = "Mở trợ lý",
  triggerIcon = "✦",
  unreadCount = 0,
  open: controlledOpen,
  onOpenChange,
  children,
  className,
}: FloatingAssistantProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(false);
  const open = controlledOpen ?? uncontrolledOpen;
  const setOpen = (v: boolean) => {
    if (onOpenChange) onOpenChange(v);
    else setUncontrolledOpen(v);
  };

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      style={{ zIndex: "var(--z-greeter)" }}
      className={cn(
        "fixed right-4 bottom-[calc(var(--tabbar-h)+12px)] lg:bottom-5 flex flex-col items-end gap-3",
        className
      )}
    >
      {open && (
        <div
          role="dialog"
          aria-label={typeof title === "string" ? title : triggerLabel}
          className="anim-pop flex w-[min(380px,calc(100vw-2rem))] max-h-[min(560px,calc(100dvh-120px))] flex-col overflow-hidden rounded-2xl border border-border bg-surface text-fg shadow-pop"
        >
          <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="ai-orb inline-flex size-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white">
                {triggerIcon}
              </span>
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold">{title}</div>
                {subtitle && (
                  <div className="truncate text-xs text-fg-muted">
                    {subtitle}
                  </div>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Thu gọn"
              className="inline-flex size-7 items-center justify-center rounded-lg text-xs text-fg-muted hover:bg-surface-2 hover:text-fg cursor-pointer"
            >
              ✕
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-4">{children}</div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-label={triggerLabel}
        aria-expanded={open}
        className="ai-orb relative inline-flex size-12 items-center justify-center rounded-full text-base font-bold text-white shadow-pop transition-transform hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
      >
        <span aria-hidden="true">{open ? "✕" : triggerIcon}</span>
        {!open && unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 inline-flex min-w-5 h-5 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white ring-2 ring-surface tabular-nums">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>
    </div>,
    document.body
  );
}
