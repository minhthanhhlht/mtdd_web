import * as React from "react";
import { cn } from "./cn";

export function Table({
  className,
  children,
  ...props
}: React.TableHTMLAttributes<HTMLTableElement>) {
  return (
    <div className="w-full overflow-x-auto rounded-xl border border-border bg-surface shadow-sm">
      <table
        className={cn("w-full border-collapse text-left text-sm", className)}
        {...props}
      >
        {children}
      </table>
    </div>
  );
}

export function TableHead({
  className,
  ...props
}: React.HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <thead
      className={cn(
        "border-b border-border bg-surface-2/60 text-xs font-semibold text-fg-muted",
        className
      )}
      {...props}
    />
  );
}

export function TableBody({
  className,
  ...props
}: React.HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <tbody
      className={cn("divide-y divide-border text-fg", className)}
      {...props}
    />
  );
}

export function TableRow({
  className,
  clickable = false,
  ...props
}: React.HTMLAttributes<HTMLTableRowElement> & { clickable?: boolean }) {
  return (
    <tr
      className={cn(
        "transition-colors hover:bg-surface-2/40",
        clickable && "cursor-pointer",
        className
      )}
      {...props}
    />
  );
}

export function TableTh({
  className,
  numeric = false,
  ...props
}: React.ThHTMLAttributes<HTMLTableCellElement> & { numeric?: boolean }) {
  return (
    <th
      className={cn(
        "px-4 py-3 font-semibold whitespace-nowrap",
        numeric && "text-right",
        className
      )}
      {...props}
    />
  );
}

export function TableTd({
  className,
  numeric = false,
  ...props
}: React.TdHTMLAttributes<HTMLTableCellElement> & { numeric?: boolean }) {
  return (
    <td
      className={cn(
        "px-4 py-3 align-middle",
        numeric && "text-right tabular-nums",
        className
      )}
      {...props}
    />
  );
}

export function TableEmpty({
  colSpan,
  message = "Chưa có dữ liệu hiển thị.",
}: {
  colSpan: number;
  message?: React.ReactNode;
}) {
  return (
    <tr>
      <td
        colSpan={colSpan}
        className="px-4 py-10 text-center text-xs text-fg-muted"
      >
        {message}
      </td>
    </tr>
  );
}
