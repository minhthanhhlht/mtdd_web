import * as React from "react";
import { Overlay } from "./Overlay";
import { cn } from "./cn";

export type DrawerSize = "sm" | "md" | "lg";

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  description?: React.ReactNode;
  footer?: React.ReactNode;
  size?: DrawerSize;
  className?: string;
  children: React.ReactNode;
}

const SIZE_CLASSES: Record<DrawerSize, string> = {
  sm: "md:max-w-sm",
  md: "md:max-w-md",
  lg: "md:max-w-xl",
};

/**
 * Adaptive Drawer: Bottom Sheet on mobile (< 768px), Right Slide-Over Panel on desktop (md:).
 */
export function Drawer({
  open,
  onClose,
  title,
  description,
  footer,
  size = "md",
  className,
  children,
}: DrawerProps) {
  const titleId = React.useId();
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
      zIndexVar="var(--z-drawer)"
      containerClassName="items-end justify-end md:items-stretch"
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        tabIndex={-1}
        className={cn(
          "relative flex w-full flex-col bg-surface text-fg shadow-pop outline-none",
          "anim-sheet h-[92dvh] rounded-t-2xl",
          "md:anim-slide md:h-full md:rounded-none md:border-l md:border-border",
          SIZE_CLASSES[size],
          className
        )}
      >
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
                <p className="mt-0.5 text-sm text-fg-muted">{description}</p>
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
