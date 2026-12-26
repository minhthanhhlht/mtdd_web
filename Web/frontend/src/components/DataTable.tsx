import type { ComponentProps, MouseEvent } from 'react';
import { Table } from '@astryxdesign/core/Table';

const INTERACTIVE =
  'a, button, input, textarea, select, label, [role="menuitem"], [role="combobox"], [role="checkbox"]';

type DataTableProps<T extends Record<string, unknown>> = ComponentProps<typeof Table<T>> & {
  minWidth?: number;
  onRowClick?: (item: T) => void;
  isLoading?: boolean;
};

export default function DataTable<T extends Record<string, unknown>>({
  minWidth = 0,
  onRowClick,
  isLoading = false,
  ...props
}: DataTableProps<T>) {
  const handleClick = (event: MouseEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement | null;
    if (!onRowClick || !target || target.closest(INTERACTIVE)) return;
    const row = target.closest('tbody tr');
    if (!row || !row.parentElement) return;
    if (target.closest('td, th')?.querySelector('input[type="checkbox"]')) return;
    const index = [...row.parentElement.children].indexOf(row);
    const item = props.data?.[index];
    if (item) onRowClick(item);
  };

  return (
    <div
      className={`overflow-hidden rounded-[8px] border border-(--color-border) bg-(--color-background-surface) transition-opacity duration-200 ${
        isLoading ? 'opacity-60' : 'opacity-100'
      }`}
    >
      <div
        className={`overflow-x-auto ${onRowClick ? '[&_tbody_tr]:cursor-pointer' : ''}`}
        onClick={handleClick}
      >
        <div style={{ minWidth }}>
          <Table textOverflow="truncate" {...props} />
        </div>
      </div>
    </div>
  );
}
