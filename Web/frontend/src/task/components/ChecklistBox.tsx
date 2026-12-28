import { Button, Checkbox, Progress } from '../../components/ui';
import type { ChecklistItem } from '../../api';
import { formatDateTime } from '../constants';

export interface ChecklistBoxProps {
  items: ChecklistItem[];
  onToggleItem: (item: ChecklistItem) => void;
  onToggleAll?: (done: boolean) => void;
  busy?: boolean;
}

export default function ChecklistBox({ items, onToggleItem, onToggleAll, busy }: ChecklistBoxProps) {
  const total = items.length;
  const doneCount = items.filter((i) => i.da_xong).length;
  const allDone = total > 0 && doneCount === total;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex-1 min-w-[200px]">
          <Progress
            value={doneCount}
            max={total || 1}
            tone={allDone ? 'success' : 'primary'}
            label={`Hoàn thành ${doneCount}/${total} mục`}
            showValue
          />
        </div>
        {onToggleAll && total > 0 && (
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={busy}
            onClick={() => onToggleAll(!allDone)}
          >
            {allDone ? 'Bỏ tick tất cả' : 'Tick tất cả'}
          </Button>
        )}
      </div>

      <div className="divide-y divide-border rounded-lg border border-border bg-surface">
        {items.map((item) => (
          <div key={item.id} className="flex items-start justify-between gap-3 px-3 py-2.5">
            <Checkbox
              checked={Boolean(item.da_xong)}
              disabled={busy}
              onChange={() => onToggleItem(item)}
              label={
                <span className={item.da_xong ? 'line-through text-fg-muted' : 'text-fg'}>
                  {item.ten_muc}
                </span>
              }
            />
            {item.xong_luc && (
              <span className="text-[11px] text-fg-muted tabular-nums shrink-0 pt-0.5">
                {formatDateTime(item.xong_luc)}
              </span>
            )}
          </div>
        ))}
        {items.length === 0 && (
          <div className="px-3 py-6 text-center text-sm text-fg-muted">Chưa có mục checklist nào.</div>
        )}
      </div>
    </div>
  );
}
