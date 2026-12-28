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
  const [coords, setCoords] = React.useState<{ top: number; left: number } | null>(null);
  const anchorRef = React.useRef<HTMLSpanElement>(null);
  const tooltipRef = React.useRef<HTMLDivElement>(null);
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
      setCoords({ top: r.top, left: r.left });
      setVisible(true);
    }, delayMs);
  };

  const hide = () => {
    clearTimer();
    setVisible(false);
  };

  React.useEffect(() => clearTimer, []);

  // Tự động đo kích thước tooltip và giữ luôn nằm gọn trong viewport (tránh tràn lề trái/phải/trên trên mobile)
  React.useLayoutEffect(() => {
    if (!visible) return;
    const anchor = anchorRef.current;
    const tip = tooltipRef.current;
    if (!anchor || !tip) return;

    const r = anchor.getBoundingClientRect();
    const tr = tip.getBoundingClientRect();
    const margin = 8;
    const gap = 8;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let top = 0;
    let left = 0;

    if (side === "bottom") {
      top = r.bottom + gap;
      left = r.left + r.width / 2 - tr.width / 2;
      if (top + tr.height > vh - margin && r.top - gap - tr.height >= margin) {
        top = r.top - gap - tr.height;
      }
    } else if (side === "left") {
      top = r.top + r.height / 2 - tr.height / 2;
      left = r.left - gap - tr.width;
      if (left < margin && r.right + gap + tr.width <= vw - margin) {
        left = r.right + gap;
      }
    } else if (side === "right") {
      top = r.top + r.height / 2 - tr.height / 2;
      left = r.right + gap;
      if (left + tr.width > vw - margin && r.left - gap - tr.width >= margin) {
        left = r.left - gap - tr.width;
      }
    } else {
      top = r.top - gap - tr.height;
      left = r.left + r.width / 2 - tr.width / 2;
      if (top < margin && r.bottom + gap + tr.height <= vh - margin) {
        top = r.bottom + gap;
      }
    }

    left = Math.max(margin, Math.min(left, vw - tr.width - margin));
    top = Math.max(margin, Math.min(top, vh - tr.height - margin));

    setCoords({ top, left });
  }, [visible, side, content]);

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
        coords &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={tooltipRef}
            id={tooltipId}
            role="tooltip"
            style={{
              zIndex: "var(--z-popover)",
              top: coords.top,
              left: coords.left,
            }}
            className="anim-fade pointer-events-none fixed max-w-[calc(100vw-16px)] sm:max-w-xs rounded-lg bg-fg px-2.5 py-1.5 text-xs font-medium text-surface shadow-md"
          >
            {content}
          </div>,
          document.body
        )}
    </>
  );
}
