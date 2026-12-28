import * as React from "react";
import { createPortal } from "react-dom";
import { cn } from "./cn";

export interface PopoverProps {
  trigger: (props: {
    ref: React.RefObject<HTMLButtonElement | null>;
    open: boolean;
    onClick: () => void;
    "aria-expanded": boolean;
  }) => React.ReactNode;
  children: React.ReactNode | ((close: () => void) => React.ReactNode);
  align?: "left" | "center" | "right";
  className?: string;
}

/**
 * Lightweight Portal Popover rendered on --z-popover with viewport clamping.
 */
export function Popover({
  trigger,
  children,
  align = "left",
  className,
}: PopoverProps) {
  const [open, setOpen] = React.useState(false);
  const [pos, setPos] = React.useState<{ top: number; left: number } | null>(
    null
  );
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);

  const updatePos = React.useCallback(() => {
    const btn = triggerRef.current;
    if (!btn) return;
    const r = btn.getBoundingClientRect();
    const w = panelRef.current?.offsetWidth || 280;
    const h = panelRef.current?.offsetHeight || 180;
    const pad = 8;

    let left =
      align === "right"
        ? r.right - w
        : align === "center"
          ? r.left + r.width / 2 - w / 2
          : r.left;
    left = Math.max(pad, Math.min(left, window.innerWidth - w - pad));

    let top = r.bottom + 8;
    if (top + h > window.innerHeight - pad) {
      top = Math.max(pad, r.top - h - 8);
    }

    setPos({ top, left });
  }, [align]);

  React.useLayoutEffect(() => {
    if (!open) return;
    updatePos();
    window.addEventListener("resize", updatePos);
    window.addEventListener("scroll", updatePos, true);
    return () => {
      window.removeEventListener("resize", updatePos);
      window.removeEventListener("scroll", updatePos, true);
    };
  }, [open, updatePos]);

  React.useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!panelRef.current?.contains(t) && !triggerRef.current?.contains(t)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <>
      {trigger({
        ref: triggerRef,
        open,
        onClick: () => setOpen((v) => !v),
        "aria-expanded": open,
      })}

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={panelRef}
            style={{
              zIndex: "var(--z-popover)",
              top: pos?.top ?? -9999,
              left: pos?.left ?? -9999,
            }}
            className={cn(
              "anim-pop fixed w-72 rounded-xl border border-border bg-surface p-4 text-fg shadow-pop",
              className
            )}
          >
            {typeof children === "function" ? children(close) : children}
          </div>,
          document.body
        )}
    </>
  );
}
