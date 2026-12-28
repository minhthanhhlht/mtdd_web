import * as React from "react";
import { createPortal } from "react-dom";
import { cn } from "./cn";

export interface OverlayProps {
  open: boolean;
  onClose: () => void;
  zIndexVar?: string;
  backdropClassName?: string;
  containerClassName?: string;
  closeOnBackdrop?: boolean;
  closeOnEsc?: boolean;
  children: React.ReactNode;
}

/**
 * Shared Portal overlay handling scroll lock, Escape dismissal, and focus restoration.
 */
export function Overlay({
  open,
  onClose,
  zIndexVar = "var(--z-modal)",
  backdropClassName,
  containerClassName,
  closeOnBackdrop = true,
  closeOnEsc = true,
  children,
}: OverlayProps) {
  const onCloseRef = React.useRef(onClose);
  onCloseRef.current = onClose;

  React.useEffect(() => {
    if (!open) return;

    const prevFocused = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (closeOnEsc && e.key === "Escape") {
        e.stopPropagation();
        onCloseRef.current();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
      prevFocused?.focus?.();
    };
  }, [open, closeOnEsc]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      style={{ zIndex: zIndexVar }}
      className={cn("fixed inset-0 flex", containerClassName)}
    >
      <div
        aria-hidden="true"
        onClick={() => closeOnBackdrop && onCloseRef.current()}
        className={cn(
          "anim-fade absolute inset-0 bg-[var(--overlay)]",
          backdropClassName
        )}
      />
      {children}
    </div>,
    document.body
  );
}
