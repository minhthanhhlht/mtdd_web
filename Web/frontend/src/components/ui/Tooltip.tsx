import * as React from "react";
import { createPortal } from "react-dom";
import { cn } from "./cn";

export interface TooltipProps {
  content: React.ReactNode;
  side?: "top" | "bottom" | "left" | "right";
  delayMs?: number;
  className?: string;
  children: React.ReactElement<React.HTMLAttributes<HTMLElement>>;
}

export function Tooltip({
  content,
  side = "top",
  delayMs = 250,
  className,
  children,
}: TooltipProps) {
  const [visible, setVisible] = React.useState(false);
  const [pos, setPos] = React.useState<{ top: number; left: number } | null>(
    null
  );
  const anchorRef = React.useRef<HTMLSpanElement>(null);
  const timerRef = React.useRef<number | null>(null);
  const tooltipId = React.useId();

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const show = () => {
    clearTimer();
    timerRef.current = window.setTimeout(() => {
      const r = anchorRef.current?.getBoundingClientRect();
      if (!r) return;
      const gap = 8;
      if (side === "bottom") {
        setPos({ top: r.bottom + gap, left: r.left + r.width / 2 });
      } else if (side === "left") {
        setPos({ top: r.top + r.height / 2, left: r.left - gap });
      } else if (side === "right") {
        setPos({ top: r.top + r.height / 2, left: r.right + gap });
      } else {
        setPos({ top: r.top - gap, left: r.left + r.width / 2 });
      }
      setVisible(true);
    }, delayMs);
  };

  const hide = () => {
    clearTimer();
    setVisible(false);
  };

  React.useEffect(() => clearTimer, []);

  const transformClass =
    side === "bottom"
      ? "-translate-x-1/2"
      : side === "left"
        ? "-translate-x-full -translate-y-1/2"
        : side === "right"
          ? "-translate-y-1/2"
          : "-translate-x-1/2 -translate-y-full";

  return (
    <>
      <span
        ref={anchorRef}
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
        aria-describedby={visible ? tooltipId : undefined}
        className={cn("inline-flex", className)}
      >
        {children}
      </span>

      {visible &&
        pos &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            id={tooltipId}
            role="tooltip"
            style={{
              zIndex: "var(--z-popover)",
              top: pos.top,
              left: pos.left,
            }}
            className={cn(
              "anim-fade pointer-events-none fixed max-w-xs rounded-lg bg-fg px-2.5 py-1.5 text-xs font-medium text-surface shadow-md",
              transformClass
            )}
          >
            {content}
          </div>,
          document.body
        )}
    </>
  );
}
