import * as React from "react";
import { Overlay } from "./Overlay";
import { cn } from "./cn";

export type DialogSize = "sm" | "md" | "lg" | "xl";

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  description?: React.ReactNode;
  footer?: React.ReactNode;
  size?: DialogSize;
  className?: string;
  children: React.ReactNode;
}

const SIZE_CLASSES: Record<DialogSize, string> = {
  sm: "md:max-w-sm",
  md: "md:max-w-lg",
  lg: "md:max-w-2xl",
  xl: "md:max-w-4xl",
};

/**
 * Adaptive Dialog: renders as a Bottom Sheet on mobile (< 768px)
 * and a centered Modal on desktop (md:).
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  footer,
  size = "md",
  className,
  children,
}: DialogProps) {
  const titleId = React.useId();
  const descId = React.useId();
  const panelRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (open) {
      panelRef.current?.focus({ preventScroll: true });
    }
  }, [open]);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      zIndexVar="var(--z-modal)"
      containerClassName="items-end justify-center md:items-center md:p-4"
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        className={cn(
          "relative flex max-h-[92dvh] w-full flex-col bg-surface text-fg shadow-pop outline-none",
          "anim-sheet rounded-t-2xl md:anim-pop md:rounded-2xl md:border md:border-border",
          SIZE_CLASSES[size],
          className
        )}
      >
        {/* Mobile grab handle */}
        <div
          aria-hidden="true"
          className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-border-strong md:hidden"
        />

        {(title || description) && (
          <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
            <div className="min-w-0">
              {title && (
                <h2
                  id={titleId}
                  className="text-base font-semibold tracking-tight text-fg"
                >
                  {title}
                </h2>
              )}
              {description && (
                <p id={descId} className="mt-1 text-sm text-fg-muted">
                  {description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-fg-muted hover:bg-surface-2 hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4">
          {children}
        </div>

        {footer && (
          <div className="flex items-center justify-end gap-2 border-t border-border px-5 py-3.5">
            {footer}
          </div>
        )}
      </div>
    </Overlay>
  );
}
