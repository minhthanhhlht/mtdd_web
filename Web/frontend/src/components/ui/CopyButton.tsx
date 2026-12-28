import * as React from "react";
import { cn } from "./cn";

export interface CopyButtonProps {
  value: string;
  label?: string;
  copiedLabel?: string;
  resetMs?: number;
  className?: string;
  onCopied?: () => void;
}

export function CopyButton({
  value,
  label = "Sao chép",
  copiedLabel = "Đã sao chép",
  resetMs = 1800,
  className,
  onCopied,
}: CopyButtonProps) {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      onCopied?.();
      window.setTimeout(() => setCopied(false), resetMs);
    } catch {
      // ignore clipboard errors in restricted contexts
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-live="polite"
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors cursor-pointer",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        copied
          ? "border-success/40 bg-success-soft text-success-fg"
          : "border-border bg-surface text-fg-muted hover:bg-surface-2 hover:text-fg",
        className
      )}
    >
      <span aria-hidden="true">{copied ? "✓" : "⧉"}</span>
      <span>{copied ? copiedLabel : label}</span>
    </button>
  );
}
