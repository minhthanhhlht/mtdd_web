import * as React from "react";
import { cn } from "./cn";

export interface SeparatorProps {
  orientation?: "horizontal" | "vertical";
  label?: React.ReactNode;
  className?: string;
}

export function Separator({
  orientation = "horizontal",
  label,
  className,
}: SeparatorProps) {
  if (orientation === "vertical") {
    return (
      <div
        role="separator"
        aria-orientation="vertical"
        className={cn("h-5 w-px shrink-0 bg-border", className)}
      />
    );
  }

  if (label) {
    return (
      <div
        role="separator"
        className={cn("flex items-center gap-3 text-xs text-fg-subtle", className)}
      >
        <span className="h-px flex-1 bg-border" />
        <span>{label}</span>
        <span className="h-px flex-1 bg-border" />
      </div>
    );
  }

  return (
    <hr
      role="separator"
      className={cn("my-0 h-px w-full border-0 bg-border", className)}
    />
  );
}
