import * as React from "react";
import { cn } from "./cn";

export function Kbd({
  className,
  ...props
}: React.HTMLAttributes<HTMLElement>) {
  return (
    <kbd
      className={cn(
        "inline-flex items-center justify-center rounded-md border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] font-medium leading-none text-fg-muted shadow-[0_1px_0_var(--border-strong)]",
        className
      )}
      {...props}
    />
  );
}
