import * as React from "react";
import { createPortal } from "react-dom";
import { cn } from "./cn";

export interface DatePickerProps {
  /** ISO date string YYYY-MM-DD */
  value: string;
  onChange: (isoDate: string) => void;
  placeholder?: string;
  min?: string;
  max?: string;
  disabled?: boolean;
  className?: string;
  id?: string;
}

const WEEKDAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

function toIso(y: number, m: number, d: number): string {
  return `${y}-${pad2(m + 1)}-${pad2(d)}`;
}

function parseIso(iso: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function formatVi(iso: string): string {
  const dt = parseIso(iso);
  if (!dt) return "";
  return `${pad2(dt.getDate())}/${pad2(dt.getMonth() + 1)}/${dt.getFullYear()}`;
}

/**
 * Zero-dependency Vietnamese DatePicker rendered via Portal on --z-popover.
 */
export function DatePicker({
  value,
  onChange,
  placeholder = "Chọn ngày...",
  min,
  max,
  disabled = false,
  className,
  id,
}: DatePickerProps) {
  const initial = parseIso(value) || new Date();
  const [open, setOpen] = React.useState(false);
  const [viewYear, setViewYear] = React.useState(initial.getFullYear());
  const [viewMonth, setViewMonth] = React.useState(initial.getMonth());
  const [pos, setPos] = React.useState<{ top: number; left: number } | null>(
    null
  );

  const btnRef = React.useRef<HTMLButtonElement>(null);
  const popRef = React.useRef<HTMLDivElement>(null);

  const today = new Date();
  const todayIso = toIso(today.getFullYear(), today.getMonth(), today.getDate());

  const updatePos = React.useCallback(() => {
    const el = btnRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const w = 276;
    const h = 308;
    const pad = 8;
    const left = Math.max(pad, Math.min(r.left, window.innerWidth - w - pad));
    let top = r.bottom + 6;
    if (top + h > window.innerHeight - pad) {
      top = Math.max(pad, r.top - h - 6);
    }
    setPos({ top, left });
  }, []);

  React.useLayoutEffect(() => {
    if (!open) return;
    const dt = parseIso(value);
    if (dt) {
      setViewYear(dt.getFullYear());
      setViewMonth(dt.getMonth());
    }
    updatePos();
    window.addEventListener("resize", updatePos);
    window.addEventListener("scroll", updatePos, true);
    return () => {
      window.removeEventListener("resize", updatePos);
      window.removeEventListener("scroll", updatePos, true);
    };
  }, [open, value, updatePos]);

  React.useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!popRef.current?.contains(t) && !btnRef.current?.contains(t)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        btnRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const firstDay = new Date(viewYear, viewMonth, 1);
  // Monday = 0 ... Sunday = 6
  const startOffset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const shiftMonth = (delta: number) => {
    const dt = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(dt.getFullYear());
    setViewMonth(dt.getMonth());
  };

  return (
    <>
      <button
        ref={btnRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "flex h-9 w-full items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 text-left text-sm transition-colors cursor-pointer",
          "hover:border-border-strong focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          "disabled:cursor-not-allowed disabled:bg-surface-2 disabled:opacity-60",
          className
        )}
      >
        <span className={cn("tabular-nums", !value && "text-fg-subtle")}>
          {value ? formatVi(value) : placeholder}
        </span>
        <span aria-hidden="true" className="text-xs text-fg-subtle">
          📅
        </span>
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={popRef}
            role="dialog"
            aria-label="Chọn ngày"
            style={{
              zIndex: "var(--z-popover)",
              top: pos?.top ?? -9999,
              left: pos?.left ?? -9999,
              width: 276,
            }}
            className="anim-pop fixed rounded-xl border border-border bg-surface p-3 text-fg shadow-pop"
          >
            <div className="mb-2 flex items-center justify-between">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                aria-label="Tháng trước"
                className="inline-flex size-7 items-center justify-center rounded-lg text-xs text-fg-muted hover:bg-surface-2 hover:text-fg cursor-pointer"
              >
                ←
              </button>
              <span className="text-xs font-semibold tabular-nums">
                Tháng {viewMonth + 1}, {viewYear}
              </span>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                aria-label="Tháng sau"
                className="inline-flex size-7 items-center justify-center rounded-lg text-xs text-fg-muted hover:bg-surface-2 hover:text-fg cursor-pointer"
              >
                →
              </button>
            </div>

            <div className="mb-1 grid grid-cols-7 text-center text-[11px] font-medium text-fg-subtle">
              {WEEKDAYS.map((w) => (
                <div key={w} className="py-1">
                  {w}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-0.5 text-center">
              {Array.from({ length: startOffset }).map((_, i) => (
                <div key={`pad-${i}`} />
              ))}
              {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
                const iso = toIso(viewYear, viewMonth, day);
                const isSelected = iso === value;
                const isToday = iso === todayIso;
                const isDisabled =
                  (min ? iso < min : false) || (max ? iso > max : false);

                return (
                  <button
                    key={day}
                    type="button"
                    disabled={isDisabled}
                    onClick={() => {
                      onChange(iso);
                      setOpen(false);
                    }}
                    className={cn(
                      "flex h-8 w-full items-center justify-center rounded-lg text-xs tabular-nums transition-colors cursor-pointer",
                      "disabled:opacity-35 disabled:pointer-events-none",
                      isSelected
                        ? "bg-primary font-semibold text-primary-fg"
                        : isToday
                          ? "border border-primary/50 font-semibold text-primary hover:bg-primary-soft"
                          : "text-fg hover:bg-surface-2"
                    )}
                  >
                    {day}
                  </button>
                );
              })}
            </div>

            <div className="mt-2 flex items-center justify-between border-t border-border pt-2">
              <button
                type="button"
                onClick={() => {
                  onChange(todayIso);
                  setOpen(false);
                }}
                className="text-xs font-medium text-primary hover:underline cursor-pointer"
              >
                Hôm nay
              </button>
              {value && (
                <button
                  type="button"
                  onClick={() => {
                    onChange("");
                    setOpen(false);
                  }}
                  className="text-xs text-fg-muted hover:text-fg cursor-pointer"
                >
                  Xóa
                </button>
              )}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
