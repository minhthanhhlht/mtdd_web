import * as React from "react";
import { type BadgeTone } from "./Badge";
import { cn } from "./cn";

export interface CalendarEvent {
  id: string;
  /** ISO date YYYY-MM-DD */
  date: string;
  title: string;
  time?: string;
  tone?: BadgeTone;
}

export interface CalendarViewProps {
  year: number;
  month: number; // 0-11
  events: CalendarEvent[];
  onMonthChange: (year: number, month: number) => void;
  onEventClick?: (event: CalendarEvent) => void;
  onDayClick?: (isoDate: string) => void;
  className?: string;
}

const WEEKDAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

const PILL_STYLES: Record<string, React.CSSProperties> = {
  amber: { backgroundColor: "var(--tag-amber-bg)", color: "var(--tag-amber-fg)" },
  orange: { backgroundColor: "var(--tag-orange-bg)", color: "var(--tag-orange-fg)" },
  violet: { backgroundColor: "var(--tag-violet-bg)", color: "var(--tag-violet-fg)" },
  sky: { backgroundColor: "var(--tag-sky-bg)", color: "var(--tag-sky-fg)" },
  emerald: { backgroundColor: "var(--tag-emerald-bg)", color: "var(--tag-emerald-fg)" },
  rose: { backgroundColor: "var(--tag-rose-bg)", color: "var(--tag-rose-fg)" },
  slate: { backgroundColor: "var(--tag-slate-bg)", color: "var(--tag-slate-fg)" },
  primary: { backgroundColor: "var(--primary-soft)", color: "var(--primary-soft-fg)" },
};

function pad2(n: number) {
  return n < 10 ? `0${n}` : `${n}`;
}

/**
 * Zero-dependency Vietnamese Monthly Content Calendar (T2-CN).
 */
export function CalendarView({
  year,
  month,
  events,
  onMonthChange,
  onEventClick,
  onDayClick,
  className,
}: CalendarViewProps) {
  const today = new Date();
  const todayIso = `${today.getFullYear()}-${pad2(today.getMonth() + 1)}-${pad2(today.getDate())}`;

  const firstDay = new Date(year, month, 1);
  const startOffset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;

  const eventsByDate = React.useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const ev of events) {
      const list = map.get(ev.date) || [];
      list.push(ev);
      map.set(ev.date, list);
    }
    return map;
  }, [events]);

  const shift = (delta: number) => {
    const dt = new Date(year, month + delta, 1);
    onMonthChange(dt.getFullYear(), dt.getMonth());
  };

  return (
    <div
      className={cn(
        "overflow-hidden rounded-2xl border border-border bg-surface shadow-sm",
        className
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
        <h3 className="text-sm font-semibold text-fg tabular-nums">
          Tháng {month + 1}, {year}
        </h3>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onMonthChange(today.getFullYear(), today.getMonth())}
            className="h-8 rounded-lg border border-border bg-surface px-2.5 text-xs font-medium text-fg hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
          >
            Hôm nay
          </button>
          <button
            type="button"
            onClick={() => shift(-1)}
            aria-label="Tháng trước"
            className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-surface text-xs text-fg hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
          >
            ←
          </button>
          <button
            type="button"
            onClick={() => shift(1)}
            aria-label="Tháng sau"
            className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-surface text-xs text-fg hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
          >
            →
          </button>
        </div>
      </div>

      {/* Weekday headers */}
      <div className="overflow-x-auto">
        <div className="min-w-[640px]">
          <div className="grid grid-cols-7 border-b border-border bg-surface-2/60 text-center text-xs font-semibold text-fg-muted">
            {WEEKDAYS.map((w) => (
              <div key={w} className="py-2">
                {w}
              </div>
            ))}
          </div>

          {/* Grid cells */}
          <div className="grid grid-cols-7 divide-x divide-y divide-border">
            {Array.from({ length: totalCells }).map((_, idx) => {
              const dayNum = idx - startOffset + 1;
              const inMonth = dayNum >= 1 && dayNum <= daysInMonth;
              const iso = inMonth
                ? `${year}-${pad2(month + 1)}-${pad2(dayNum)}`
                : "";
              const dayEvents = inMonth ? eventsByDate.get(iso) || [] : [];
              const isToday = iso === todayIso;

              return (
                <div
                  key={idx}
                  onClick={() => inMonth && onDayClick?.(iso)}
                  className={cn(
                    "min-h-[96px] p-2 transition-colors",
                    inMonth
                      ? "bg-surface hover:bg-surface-2/30"
                      : "bg-bg/60 text-fg-subtle",
                    inMonth && onDayClick && "cursor-pointer"
                  )}
                >
                  {inMonth && (
                    <>
                      <div className="mb-1.5 flex items-center justify-between">
                        <span
                          className={cn(
                            "inline-flex size-6 items-center justify-center rounded-full text-xs font-medium tabular-nums",
                            isToday
                              ? "bg-primary font-semibold text-primary-fg"
                              : "text-fg-muted"
                          )}
                        >
                          {dayNum}
                        </span>
                      </div>
                      <div className="space-y-1">
                        {dayEvents.slice(0, 3).map((ev) => (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onEventClick?.(ev);
                            }}
                            style={
                              PILL_STYLES[ev.tone || "primary"] ||
                              PILL_STYLES.primary
                            }
                            className="block w-full truncate rounded-md px-1.5 py-0.5 text-left text-[11px] font-medium cursor-pointer hover:opacity-85"
                          >
                            {ev.time && (
                              <span className="mr-1 opacity-75 tabular-nums">
                                {ev.time}
                              </span>
                            )}
                            {ev.title}
                          </button>
                        ))}
                        {dayEvents.length > 3 && (
                          <div className="px-1 text-[11px] font-medium text-fg-subtle tabular-nums">
                            +{dayEvents.length - 3} mục khác
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
