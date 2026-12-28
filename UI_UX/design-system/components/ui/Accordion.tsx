import * as React from "react";
import { cn } from "./cn";

export interface AccordionItem {
  id: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  badge?: React.ReactNode;
  content: React.ReactNode;
  disabled?: boolean;
}

export interface AccordionProps {
  items: AccordionItem[];
  multiple?: boolean;
  defaultOpenIds?: string[];
  className?: string;
}

export function Accordion({
  items,
  multiple = false,
  defaultOpenIds = [],
  className,
}: AccordionProps) {
  const [openIds, setOpenIds] = React.useState<string[]>(defaultOpenIds);

  const toggle = (id: string) => {
    setOpenIds((prev) => {
      const exists = prev.includes(id);
      if (exists) return prev.filter((x) => x !== id);
      return multiple ? [...prev, id] : [id];
    });
  };

  return (
    <div
      className={cn(
        "divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface shadow-sm",
        className
      )}
    >
      {items.map((item) => {
        const isOpen = openIds.includes(item.id);
        const panelId = `acc-panel-${item.id}`;
        return (
          <div key={item.id}>
            <button
              type="button"
              disabled={item.disabled}
              aria-expanded={isOpen}
              aria-controls={panelId}
              onClick={() => toggle(item.id)}
              className={cn(
                "flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors cursor-pointer",
                "hover:bg-surface-2/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                "disabled:opacity-50 disabled:pointer-events-none"
              )}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-fg">
                    {item.title}
                  </span>
                  {item.badge}
                </div>
                {item.subtitle && (
                  <p className="mt-0.5 text-xs text-fg-muted">{item.subtitle}</p>
                )}
              </div>
              <span
                aria-hidden="true"
                className={cn(
                  "text-xs text-fg-subtle transition-transform duration-150",
                  isOpen && "rotate-180"
                )}
              >
                ▾
              </span>
            </button>
            {isOpen && (
              <div
                id={panelId}
                role="region"
                className="anim-reveal border-t border-border/60 bg-bg/40 px-4 py-3.5 text-sm text-fg-muted"
              >
                {item.content}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
