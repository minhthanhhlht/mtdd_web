import { cn } from "./cn";

export interface PaginationProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  totalItems?: number;
  pageSize?: number;
  className?: string;
}

function buildPages(page: number, total: number): Array<number | "ellipsis"> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const result: Array<number | "ellipsis"> = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(total - 1, page + 1);

  if (start > 2) result.push("ellipsis");
  for (let p = start; p <= end; p++) result.push(p);
  if (end < total - 1) result.push("ellipsis");
  result.push(total);
  return result;
}

export function Pagination({
  page,
  totalPages,
  onChange,
  totalItems,
  pageSize,
  className,
}: PaginationProps) {
  if (totalPages <= 1) return null;
  const pages = buildPages(page, totalPages);

  const from =
    totalItems && pageSize ? Math.min((page - 1) * pageSize + 1, totalItems) : null;
  const to =
    totalItems && pageSize ? Math.min(page * pageSize, totalItems) : null;

  return (
    <nav
      aria-label="Phân trang"
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 text-xs",
        className
      )}
    >
      {from !== null && to !== null && totalItems !== undefined ? (
        <span className="text-fg-muted tabular-nums">
          Hiển thị <strong className="text-fg">{from}–{to}</strong> trong{" "}
          <strong className="text-fg">{totalItems}</strong> mục
        </span>
      ) : (
        <span className="text-fg-muted tabular-nums">
          Trang <strong className="text-fg">{page}</strong> / {totalPages}
        </span>
      )}

      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
          aria-label="Trang trước"
          className="h-8 rounded-lg border border-border bg-surface px-2.5 font-medium text-fg transition-colors hover:bg-surface-2 disabled:opacity-45 disabled:pointer-events-none cursor-pointer"
        >
          ← Trước
        </button>

        {pages.map((p, idx) =>
          p === "ellipsis" ? (
            <span key={`e-${idx}`} className="px-1.5 text-fg-subtle">
              …
            </span>
          ) : (
            <button
              key={p}
              type="button"
              aria-current={p === page ? "page" : undefined}
              onClick={() => onChange(p)}
              className={cn(
                "size-8 rounded-lg font-medium tabular-nums transition-colors cursor-pointer",
                p === page
                  ? "bg-primary text-primary-fg shadow-sm"
                  : "border border-border bg-surface text-fg hover:bg-surface-2"
              )}
            >
              {p}
            </button>
          )
        )}

        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onChange(page + 1)}
          aria-label="Trang sau"
          className="h-8 rounded-lg border border-border bg-surface px-2.5 font-medium text-fg transition-colors hover:bg-surface-2 disabled:opacity-45 disabled:pointer-events-none cursor-pointer"
        >
          Sau →
        </button>
      </div>
    </nav>
  );
}
