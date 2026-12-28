import * as React from "react";
import { createPortal } from "react-dom";
import { Button } from "./Button";

export interface SpotlightStep {
  targetSelector: string;
  title: string;
  description: string;
}

export interface SpotlightProps {
  open: boolean;
  steps: SpotlightStep[];
  onClose: () => void;
}

/**
 * Onboarding Spotlight / Coachmark rendered on --z-focus (45)
 * highlighting target DOM elements with .anim-focus-ring.
 */
export function Spotlight({ open, steps, onClose }: SpotlightProps) {
  const [stepIdx, setStepIdx] = React.useState(0);
  const [rect, setRect] = React.useState<DOMRect | null>(null);

  const step = steps[stepIdx];

  const measure = React.useCallback(() => {
    if (!open || !step) return;
    const el = document.querySelector(step.targetSelector);
    if (!el) {
      setRect(null);
      return;
    }
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    setRect(el.getBoundingClientRect());
  }, [open, step]);

  React.useEffect(() => {
    if (!open) {
      setStepIdx(0);
      return;
    }
    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, measure, onClose]);

  if (!open || !step || typeof document === "undefined") return null;

  const isLast = stepIdx === steps.length - 1;
  const pad = 6;
  const cardTop = rect
    ? rect.bottom + 14 + 170 > window.innerHeight
      ? Math.max(12, rect.top - 170)
      : rect.bottom + 14
    : 80;
  const cardLeft = rect
    ? Math.max(12, Math.min(rect.left, window.innerWidth - 332))
    : Math.max(12, window.innerWidth / 2 - 160);

  return createPortal(
    <div style={{ zIndex: "var(--z-focus)" }} className="fixed inset-0">
      <div
        aria-hidden="true"
        onClick={onClose}
        className="anim-fade absolute inset-0 bg-[var(--overlay)]"
      />

      {rect && (
        <div
          aria-hidden="true"
          style={{
            top: rect.top - pad,
            left: rect.left - pad,
            width: rect.width + pad * 2,
            height: rect.height + pad * 2,
          }}
          className="anim-focus-ring pointer-events-none fixed rounded-xl border-2 border-primary bg-transparent"
        />
      )}

      <div
        role="dialog"
        aria-modal="true"
        style={{ top: cardTop, left: cardLeft }}
        className="anim-pop fixed w-80 rounded-2xl border border-border bg-surface p-4 text-fg shadow-pop"
      >
        <div className="flex items-center justify-between text-[11px] font-medium text-fg-subtle">
          <span className="tabular-nums">
            Bước {stepIdx + 1} / {steps.length}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="hover:text-fg cursor-pointer"
          >
            Bỏ qua
          </button>
        </div>
        <h3 className="mt-1.5 text-sm font-semibold text-fg">{step.title}</h3>
        <p className="mt-1 text-xs leading-relaxed text-fg-muted">
          {step.description}
        </p>
        <div className="mt-4 flex items-center justify-end gap-2">
          {stepIdx > 0 && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setStepIdx((i) => i - 1)}
            >
              Quay lại
            </Button>
          )}
          <Button
            size="sm"
            variant="primary"
            onClick={() => (isLast ? onClose() : setStepIdx((i) => i + 1))}
          >
            {isLast ? "Hoàn tất" : "Tiếp theo"}
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
}
