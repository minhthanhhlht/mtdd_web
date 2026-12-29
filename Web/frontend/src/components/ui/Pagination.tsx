import { cn } from "./cn";

export interface PaginationProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  totalItems?: number;
  pageSize?: number;
  onPageSizeChange?: (pageSize: number) => void;
  pageSizeOptions?: number[];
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
  onPageSizeChange,
  pageSizeOptions = [10, 20, 50, 100],
  className,
}: PaginationProps) {
  const showSizeSelect = Boolean(onPageSizeChange && pageSize);
  if (totalPages <= 1 && (!showSizeSelect || !totalItems)) return null;

  const pages = buildPages(page, totalPages);
  const from =
    totalItems && pageSize ? Math.min((page - 1) * pageSize + 1, totalItems) : null;
  const to =
    totalItems && pageSize ? Math.min(page * pageSize, totalItems) : null;

  const options = pageSize && !pageSizeOptions.includes(pageSize)
    ? [...pageSizeOptions, pageSize].sort((a, b) => a - b)
    : pageSizeOptions;

  return (
    <nav
      aria-label="Phân trang"
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 text-xs",
        className
      )}
    >
      <div className="flex flex-wrap items-center gap-3">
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

        {showSizeSelect && pageSize && onPageSizeChange && (
          <label className="inline-flex items-center gap-1.5 text-fg-muted">
            <span>Hiển thị</span>
            <select
              aria-label="Số mục mỗi trang"
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="h-7 rounded-md border border-border bg-surface px-1.5 text-xs font-medium text-fg focus:outline-none focus:ring-2 focus:ring-primary/30 cursor-pointer"
            >
              {options.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
            <span>/ trang</span>
          </label>
        )}
      </div>

      {totalPages > 1 && (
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
      )}
    </nav>
  );
}
