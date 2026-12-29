import { useCallback, useEffect, useMemo, useState } from "react";

/** Client-side pagination helper with dynamic pageSize and automatic bounds clamping. */
export function usePagination<T>(items: readonly T[], initialPageSize = 10) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSizeState] = useState(initialPageSize);
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const setPageSize = useCallback((nextSize: number) => {
    const safe = Math.max(1, Math.round(nextSize) || 10);
    setPageSizeState(safe);
    setPage(1);
  }, []);

  const safePage = Math.min(page, totalPages);
  const pagedItems = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return items.slice(start, start + pageSize);
  }, [items, safePage, pageSize]);

  return {
    page: safePage,
    setPage,
    totalPages,
    totalItems,
    pageSize,
    setPageSize,
    pagedItems,
  };
}
