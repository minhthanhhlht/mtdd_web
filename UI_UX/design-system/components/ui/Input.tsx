import * as React from "react";
import { cn } from "./cn";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  function Input({ className, invalid, ...props }, ref) {
    return (
      <input
        ref={ref}
        aria-invalid={invalid || undefined}
        className={cn(
          "h-9 w-full rounded-lg border bg-surface px-3 text-sm text-fg placeholder:text-fg-subtle",
          "transition-colors focus-visible:outline-none focus-visible:ring-2",
          invalid
            ? "border-danger focus-visible:border-danger focus-visible:ring-danger/30"
            : "border-border hover:border-border-strong focus-visible:border-primary focus-visible:ring-ring",
          "disabled:cursor-not-allowed disabled:bg-surface-2 disabled:opacity-60",
          className
        )}
        {...props}
      />
    );
  }
);

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea({ className, invalid, ...props }, ref) {
    return (
      <textarea
        ref={ref}
        aria-invalid={invalid || undefined}
        className={cn(
          "min-h-[88px] w-full rounded-lg border bg-surface px-3 py-2 text-sm text-fg placeholder:text-fg-subtle",
          "transition-colors focus-visible:outline-none focus-visible:ring-2",
          invalid
            ? "border-danger focus-visible:border-danger focus-visible:ring-danger/30"
            : "border-border hover:border-border-strong focus-visible:border-primary focus-visible:ring-ring",
          "disabled:cursor-not-allowed disabled:bg-surface-2 disabled:opacity-60",
          className
        )}
        {...props}
      />
    );
  }
);

export interface FieldProps {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
}

export function Field({
  label,
  htmlFor,
  hint,
  error,
  required,
  children,
  className,
}: FieldProps) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label
        htmlFor={htmlFor}
        className="text-sm font-medium text-fg flex items-center gap-1"
      >
        <span>{label}</span>
        {required && <span className="text-danger">*</span>}
      </label>
      {children}
      {error ? (
        <p className="text-xs text-danger-fg" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-fg-muted">{hint}</p>
      ) : null}
    </div>
  );
}
