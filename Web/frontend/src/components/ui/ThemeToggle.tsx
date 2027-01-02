import * as React from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "./cn";

export type ThemeMode = "light" | "dark" | "system";

const STORAGE_KEY = "ds-theme";
const THEME_EVENT = "mtdd-theme-change";

function applyTheme(mode: ThemeMode) {
  if (typeof document === "undefined") return;
  const prefersDark =
    window.matchMedia &&
    window.matchMedia("(prefers-color-scheme: dark)").matches;
  const isDark = mode === "dark" || (mode === "system" && prefersDark);
  document.documentElement.classList.toggle("dark", isDark);
}

/** Đồng bộ theme từ PostgreSQL khi đăng nhập/tải phiên mà không gọi lại PUT /api/auth/settings. */
export function syncThemeFromServer(mode?: ThemeMode) {
  if (!mode || (mode !== "light" && mode !== "dark" && mode !== "system")) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // ignore storage errors
  }
  applyTheme(mode);
  window.dispatchEvent(new CustomEvent<ThemeMode>(THEME_EVENT, { detail: mode }));
}

export function useTheme(options?: { onThemeChange?: (mode: ThemeMode) => void }) {
  const [mode, setModeState] = React.useState<ThemeMode>(() => {
    if (typeof window === "undefined") return "light";
    const saved = window.localStorage.getItem(STORAGE_KEY) as ThemeMode | null;
    return saved === "light" || saved === "dark" || saved === "system"
      ? saved
      : "light";
  });
  const onThemeChangeRef = React.useRef(options?.onThemeChange);
  onThemeChangeRef.current = options?.onThemeChange;

  React.useEffect(() => {
    const onThemeEvent = (e: Event) => {
      const next = (e as CustomEvent<ThemeMode>).detail;
      if (next === "light" || next === "dark" || next === "system") {
        setModeState(next);
        applyTheme(next);
      }
    };
    window.addEventListener(THEME_EVENT, onThemeEvent);
    return () => window.removeEventListener(THEME_EVENT, onThemeEvent);
  }, []);

  React.useEffect(() => {
    applyTheme(mode);
    if (mode !== "system" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = () => applyTheme("system");
    mq.addEventListener("change", listener);
    return () => mq.removeEventListener("change", listener);
  }, [mode]);

  const setMode = React.useCallback((next: ThemeMode) => {
    setModeState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
    applyTheme(next);
    window.dispatchEvent(new CustomEvent<ThemeMode>(THEME_EVENT, { detail: next }));
    if (onThemeChangeRef.current) {
      onThemeChangeRef.current(next);
    } else if ((window as unknown as { __mtddAuthed?: boolean }).__mtddAuthed) {
      fetch("/api/auth/settings", {
        method: "PUT",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ theme: next }),
      }).catch(() => {});
    }
  }, []);

  const toggle = React.useCallback(() => {
    const isCurrentlyDark =
      typeof document !== "undefined" &&
      document.documentElement.classList.contains("dark");
    setMode(isCurrentlyDark ? "light" : "dark");
  }, [setMode]);

  return { mode, setMode, toggle };
}

export function ThemeToggle({
  className,
  onThemeChange,
}: {
  className?: string;
  onThemeChange?: (mode: ThemeMode) => void;
}) {
  const { mode, toggle } = useTheme({ onThemeChange });
  const isDark =
    mode === "dark" ||
    (mode === "system" &&
      typeof document !== "undefined" &&
      document.documentElement.classList.contains("dark"));

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"}
      title={isDark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"}
      className={cn(
        "inline-flex size-9 items-center justify-center rounded-lg border border-border bg-surface text-fg-muted hover:bg-surface-2 hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors cursor-pointer",
        className
      )}
    >
      {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </button>
  );
}
