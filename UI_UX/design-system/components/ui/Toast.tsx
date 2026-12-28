import * as React from "react";
import { createPortal } from "react-dom";
import { cn } from "./cn";

export type ToastTone = "info" | "success" | "warning" | "error";

export interface ToastMessage {
  id: string;
  tone: ToastTone;
  title: string;
  description?: string;
}

interface ToastContextValue {
  push: (tone: ToastTone, title: string, description?: string) => void;
  info: (title: string, description?: string) => void;
  success: (title: string, description?: string) => void;
  warning: (title: string, description?: string) => void;
  error: (title: string, description?: string) => void;
  dismiss: (id: string) => void;
}

const ToastContext = React.createContext<ToastContextValue | null>(null);

const TONE_DOT: Record<ToastTone, string> = {
  info: "bg-info",
  success: "bg-success",
  warning: "bg-warning",
  error: "bg-danger",
};

export function ToastProvider({
  children,
  durationMs = 3600,
}: {
  children: React.ReactNode;
  durationMs?: number;
}) {
  const [toasts, setToasts] = React.useState<ToastMessage[]>([]);

  const dismiss = React.useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = React.useCallback(
    (tone: ToastTone, title: string, description?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-4), { id, tone, title, description }]);
      window.setTimeout(() => dismiss(id), durationMs);
    },
    [dismiss, durationMs]
  );

  const api = React.useMemo<ToastContextValue>(
    () => ({
      push,
      info: (t, d) => push("info", t, d),
      success: (t, d) => push("success", t, d),
      warning: (t, d) => push("warning", t, d),
      error: (t, d) => push("error", t, d),
      dismiss,
    }),
    [push, dismiss]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      {typeof document !== "undefined" &&
        createPortal(
          <div
            aria-live="polite"
            style={{ zIndex: "var(--z-toast)" }}
            className="pointer-events-none fixed inset-x-0 bottom-4 flex flex-col items-center gap-2 px-4 sm:items-end sm:right-4 sm:left-auto"
          >
            {toasts.map((toast) => (
              <div
                key={toast.id}
                role="status"
                className={cn(
                  "anim-toast pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border border-border bg-surface px-4 py-3 text-fg shadow-pop"
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "mt-1.5 size-2 shrink-0 rounded-full",
                    TONE_DOT[toast.tone]
                  )}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-fg">{toast.title}</p>
                  {toast.description && (
                    <p className="mt-0.5 text-xs text-fg-muted">
                      {toast.description}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => dismiss(toast.id)}
                  aria-label="Đóng thông báo"
                  className="text-xs text-fg-subtle hover:text-fg cursor-pointer"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>,
          document.body
        )}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = React.useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within a <ToastProvider>");
  }
  return ctx;
}
